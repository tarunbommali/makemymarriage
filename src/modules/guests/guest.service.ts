import "server-only";
import { Types, type ClientSession } from "mongoose";
import { findActiveWeddingEvents, listWeddingEvents } from "@/modules/events/event.repository";
import { findWedding, findWeddingMembership, lockActiveWedding } from "@/modules/weddings/wedding.repository";
import { connectToDatabase } from "@/server/db/connect";
import { generateToken } from "@/server/auth/tokens";
import { getServerEnv } from "@/server/env";
import { AppError } from "@/server/http/errors";
import { consumeRateLimit } from "@/server/rate-limit";
import { GuestModel } from "./guest.model";
import * as repo from "./guest.repository";
import { guestIdSchema, guestInviteTokenSchema, type ContactGuest, type CreateGuestInput, type GuestListQuery, type SubmitRsvpInput, type UpdateGuestInput } from "./guest.schemas";

type GuestRow = NonNullable<Awaited<ReturnType<typeof repo.findGuest>>>;

function notFound() {
  return new AppError("NOT_FOUND", 404, "Guest or wedding workspace not found.");
}

function conflict() {
  return new AppError("CONFLICT", 409, "This guest record changed. Refresh the page and try again.");
}

function guestDetails(row: GuestRow) {
  return {
    id: row._id.toString(),
    name: row.name,
    email: row.email ?? "",
    phone: row.phone ?? "",
    maxGuests: row.maxGuests,
    notes: row.notes ?? "",
    invitedEventIds: (row.invitedEventIds ?? []).map(String),
    eventRsvps: serializeRsvps(row.eventRsvps),
    revision: row.__v ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeRsvps(rows: NonNullable<repo.GuestFields["eventRsvps"]> = []) {
  return rows.map(({ eventId, status, attendingCount }) => ({ eventId: String(eventId), status, attendingCount: attendingCount ?? null }));
}

function overallRsvp(rows: NonNullable<repo.GuestFields["eventRsvps"]>): NonNullable<repo.GuestFields["rsvpStatus"]> {
  if (rows.some(({ status }) => status === "ATTENDING")) return "ATTENDING";
  return rows.length && rows.every(({ status }) => status === "NOT_ATTENDING") ? "NOT_ATTENDING" : "PENDING";
}

export type GuestDetails = ReturnType<typeof guestDetails>;

async function membership(userId: Types.ObjectId, session?: ClientSession) {
  await connectToDatabase();
  const member = await findWeddingMembership(userId, session);
  if (!member) throw notFound();
  if (member.role !== "ADMIN" && member.role !== "MANAGER") {
    throw new AppError("FORBIDDEN", 403, "Wedding membership is required.");
  }
  return member.weddingId;
}

async function weddingAccess(userId: Types.ObjectId) {
  const weddingId = await membership(userId);
  if (!await findWedding(weddingId)) throw notFound();
  return weddingId;
}

async function writeGuest<T>(userId: Types.ObjectId, action: (weddingId: Types.ObjectId, session: ClientSession) => Promise<T>) {
  const { connection } = await connectToDatabase();
  await GuestModel.init();
  return connection.transaction(async (session) => {
    const weddingId = await membership(userId, session);
    // A write to the wedding root serializes guest mutations with changes to member access.
    if (!await lockActiveWedding(weddingId, session)) throw notFound();
    return action(weddingId, session);
  });
}

function phoneDigits(phone: string) {
  return phone.replace(/\D/g, "");
}

function normalize(input: Omit<UpdateGuestInput, "invitedEventIds">): repo.GuestFields {
  const { email, phone, notes, ...details } = input;
  return {
    ...details,
    ...(email !== undefined && { email: email || null, emailNormalized: email?.toLowerCase() || null }),
    ...(phone !== undefined && { phone: phone || null, phoneNormalized: phone ? phoneDigits(phone) : null }),
    ...(notes !== undefined && { notes: notes || null }),
  };
}

async function invitationFields(weddingId: Types.ObjectId, session: ClientSession, ids?: string[], guest?: GuestRow): Promise<repo.GuestFields> {
  if (ids === undefined) return {};
  const invitedEventIds = ids.map((id) => new Types.ObjectId(id));
  const events = invitedEventIds.length ? await findActiveWeddingEvents(weddingId, invitedEventIds, session) : [];
  if (events.length !== ids.length) {
    const message = "One or more ceremonies are unavailable. Review the ceremony selection and try again.";
    throw new AppError("NOT_FOUND", 404, message, { invitedEventIds: message });
  }

  const previous = new Map(guest?.eventRsvps?.map((response) => [String(response.eventId), response]));
  const eventRsvps = invitedEventIds.map((eventId) => previous.get(String(eventId)) ?? {
    eventId, status: "PENDING" as const, attendingCount: null,
  });
  return { invitedEventIds, eventRsvps, rsvpStatus: overallRsvp(eventRsvps) };
}

export async function getGuests(userId: Types.ObjectId, { search = "", page, limit }: GuestListQuery) {
  const weddingId = await weddingAccess(userId);
  const { rows, total } = await repo.findGuests(weddingId, search, page, limit);
  return { data: rows.map(guestDetails), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getGuestCount(userId: Types.ObjectId) {
  return repo.countGuests(await weddingAccess(userId));
}

async function guestSnapshot(userId: Types.ObjectId, guestId: string, revision?: number) {
  if (!guestIdSchema.safeParse(guestId).success) throw notFound();
  const weddingId = await weddingAccess(userId);
  const guest = await repo.findGuest(weddingId, new Types.ObjectId(guestId));
  if (!guest) throw notFound();
  if (revision !== undefined && (guest.__v ?? 0) !== revision) throw conflict();
  return { weddingId, guest };
}

export async function getGuest(userId: Types.ObjectId, guestId: string) {
  return guestDetails((await guestSnapshot(userId, guestId)).guest);
}

export async function getGuestInvitationLink(userId: Types.ObjectId, guestId: string) {
  if (!guestIdSchema.safeParse(guestId).success) throw notFound();
  const weddingId = await weddingAccess(userId);
  const guest = await repo.findSharingToken(weddingId, new Types.ObjectId(guestId));
  if (!guest?.invitationToken) throw notFound();
  return { url: new URL(`/invite/${guest.invitationToken}`, getServerEnv("NEXT_PUBLIC_APP_URL")).href };
}

export async function getPublicGuestInvitation(token: string) {
  if (!guestInviteTokenSchema.safeParse(token).success) return null;
  await connectToDatabase();
  const guest = await repo.findInvitedHousehold(token);
  if (!guest) return null;
  const wedding = await findWedding(guest.weddingId);
  if (!wedding) return null;
  const events = await findActiveWeddingEvents(guest.weddingId, guest.invitedEventIds ?? []);
  const activeIds = new Set(events.map(({ _id }) => String(_id)));
  const responses = (guest.eventRsvps ?? []).filter(({ eventId }) => activeIds.has(String(eventId)));
  return {
    guest: {
      name: guest.name,
      maxGuests: guest.maxGuests,
      revision: guest.__v ?? 0,
      rsvpStatus: overallRsvp(responses),
      eventRsvps: serializeRsvps(responses),
    },
    wedding: {
      brideName: wedding.brideName,
      groomName: wedding.groomName,
      title: wedding.title || `${wedding.groomName} & ${wedding.brideName}`,
      weddingDate: wedding.weddingDate,
      timeZone: wedding.timeZone,
      location: wedding.location?.formattedAddress || [wedding.location?.city, wedding.location?.state, wedding.location?.country].filter(Boolean).join(", "),
    },
    events: events.map((event) => ({
      id: String(event._id), name: event.name, startsAt: event.startsAt.toISOString(), endsAt: event.endsAt?.toISOString() ?? null,
      venueName: event.venueName ?? "", address: event.address ?? "", mapUrl: event.mapUrl ?? "",
      dressCode: event.dressCode ?? "", description: event.description ?? "",
    })),
  };
}

function unavailableInvitation() {
  return new AppError("NOT_FOUND", 404, "This invitation is unavailable.");
}

function checkPartySize(input: SubmitRsvpInput, maxGuests: number) {
  if (input.eventRsvps.some(({ attendingCount }) => attendingCount > maxGuests)) {
    throw new AppError("PARTY_SIZE_CHANGED", 400, `This invitation allows up to ${maxGuests} guests per ceremony. Reload the invitation to check your allowance.`);
  }
}

export async function submitPublicGuestRsvp(token: string, input: SubmitRsvpInput, revision?: number) {
  if (!guestInviteTokenSchema.safeParse(token).success) throw unavailableInvitation();
  const { connection } = await connectToDatabase();
  const guest = await repo.findInvitedHousehold(token);
  if (!guest || !await findWedding(guest.weddingId)) throw unavailableInvitation();
  checkPartySize(input, guest.maxGuests);

  const ids = input.eventRsvps.map(({ eventId }) => new Types.ObjectId(eventId));
  const invited = new Set((guest.invitedEventIds ?? []).map(String));
  if (ids.some((id) => !invited.has(String(id))) ||
      (await findActiveWeddingEvents(guest.weddingId, ids)).length !== ids.length) {
    throw new AppError("VALIDATION_ERROR", 400, "One or more ceremonies are unavailable for this invitation. Reload to see your ceremonies.");
  }
  const expected = revision ?? guest.__v ?? 0;
  if (expected !== (guest.__v ?? 0)) throw conflict();
  await consumeRateLimit("guest-rsvp:invitation", token, 20);
  await consumeRateLimit("guest-rsvp:global", "all", 300, 60);

  return connection.transaction(async (session) => {
    if (!await lockActiveWedding(guest.weddingId, session)) throw unavailableInvitation();
    const current = await repo.findGuest(guest.weddingId, guest._id, session);
    if (!current) throw unavailableInvitation();
    checkPartySize(input, current.maxGuests);
    if ((current.__v ?? 0) !== expected ||
        (await findActiveWeddingEvents(guest.weddingId, ids, session)).length !== ids.length) throw conflict();

    const changed = new Map(input.eventRsvps.map((row) => [row.eventId, row]));
    const previous = new Map((current.eventRsvps ?? []).map((row) => [String(row.eventId), row]));
    const now = new Date();
    const eventRsvps = (current.invitedEventIds ?? []).map((eventId) => {
      const response = changed.get(String(eventId));
      if (response) return { ...response, eventId, updatedAt: now };
      return previous.get(String(eventId)) ?? { eventId, status: "PENDING" as const, attendingCount: null };
    });
    const saved = await repo.updateGuest(guest.weddingId, guest._id, expected, {
      eventRsvps, rsvpStatus: overallRsvp(eventRsvps), rsvpUpdatedAt: now,
    }, session, { token, maxGuests: current.maxGuests });
    if (!saved) throw conflict();
    return { revision: saved.__v ?? 0, eventRsvps: serializeRsvps(saved.eventRsvps).filter(({ eventId }) => changed.has(eventId)) };
  });
}

export async function getGuestRsvpSummary(userId: Types.ObjectId) {
  const weddingId = await weddingAccess(userId);
  const events = await listWeddingEvents(weddingId, false);
  const summary = await repo.summarizeRsvps(weddingId, events.map(({ _id }) => _id));
  const groups = new Map(summary?.households.map(({ _id, count }) => [_id, count]));
  const pendingInvitations = groups.get("PENDING") ?? 0;
  const attendingInvitations = groups.get("ATTENDING") ?? 0;
  const notAttendingInvitations = groups.get("NOT_ATTENDING") ?? 0;
  const totals = new Map(summary?.totals.map(({ _id, ...counts }) => [String(_id), counts]));
  return {
    totalGuests: pendingInvitations + attendingInvitations + notAttendingInvitations,
    pendingInvitations, attendingInvitations, notAttendingInvitations,
    byEvent: events.map(({ _id, name }) => ({
      eventId: String(_id), eventName: name,
      ...(totals.get(String(_id)) ?? { attendingGroups: 0, totalPeopleAttending: 0 }),
    })),
  };
}

export async function createGuest(userId: Types.ObjectId, input: CreateGuestInput) {
  const { invitedEventIds, ...details } = input;
  return writeGuest(userId, async (weddingId, session) => {
    const fields = { ...normalize(details), ...await invitationFields(weddingId, session, invitedEventIds) };
    return guestDetails(await repo.insertGuest(weddingId, fields, generateToken(), session));
  });
}

export async function importContacts(userId: Types.ObjectId, contacts: ContactGuest[]) {
  const numbered = contacts.map((contact) => ({ ...contact, phoneNormalized: phoneDigits(contact.phone) }));
  return writeGuest(userId, async (weddingId, session) => {
    const phones = Array.from(new Set(numbered.map(({ phoneNormalized }) => phoneNormalized)));
    const seen = new Set(await repo.existingGuestPhones(weddingId, phones, session));
    const pending = [];
    for (const contact of numbered) {
      if (seen.has(contact.phoneNormalized)) continue;
      seen.add(contact.phoneNormalized);
      pending.push({ ...contact, invitationToken: generateToken() });
    }
    const imported = pending.length ? await repo.insertContactGuests(weddingId, pending, session) : 0;
    return { imported, skippedDuplicates: contacts.length - imported };
  });
}

export async function updateGuest(userId: Types.ObjectId, guestId: string, input: UpdateGuestInput, revision?: number) {
  const snapshot = await guestSnapshot(userId, guestId, revision);
  const { invitedEventIds, ...details } = input;
  const { maxGuests } = details;
  if (maxGuests !== undefined && snapshot.guest.eventRsvps?.some(({ attendingCount }) =>
    (attendingCount ?? 0) > maxGuests,
  )) {
    throw new AppError("VALIDATION_ERROR", 400, "The guest allowance is below an existing confirmed headcount.", {
      maxGuests: "Set an allowance that covers the existing confirmed headcount.",
    });
  }
  return writeGuest(userId, async (weddingId, session) => {
    if (!weddingId.equals(snapshot.weddingId)) throw notFound();
    const fields = { ...normalize(details), ...await invitationFields(weddingId, session, invitedEventIds, snapshot.guest) };
    const guest = await repo.updateGuest(weddingId, snapshot.guest._id, snapshot.guest.__v ?? 0, fields, session);
    if (!guest) throw conflict();
    return guestDetails(guest);
  });
}

export async function deleteGuest(userId: Types.ObjectId, guestId: string, revision?: number) {
  const snapshot = await guestSnapshot(userId, guestId, revision);
  await writeGuest(userId, async (weddingId, session) => {
    if (!weddingId.equals(snapshot.weddingId)) throw notFound();
    const result = await repo.deleteGuest(weddingId, snapshot.guest._id, snapshot.guest.__v ?? 0, session);
    if (!result.deletedCount) throw conflict();
  });
}
