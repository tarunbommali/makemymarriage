import "server-only";
import type { ClientSession, Types } from "mongoose";
import { GuestModel } from "./guest.model";
import { guestRsvpStatuses } from "./guest.schemas";

type RsvpStatus = typeof guestRsvpStatuses[number];

export type GuestFields = {
  name?: string;
  maxGuests?: number;
  email?: string | null;
  emailNormalized?: string | null;
  phone?: string | null;
  phoneNormalized?: string | null;
  notes?: string | null;
  invitedEventIds?: Types.ObjectId[];
  eventRsvps?: { eventId: Types.ObjectId; status: RsvpStatus; attendingCount?: number | null; updatedAt?: Date | null }[];
  rsvpStatus?: RsvpStatus;
  rsvpUpdatedAt?: Date;
};

export function findGuest(weddingId: Types.ObjectId, id: Types.ObjectId, session?: ClientSession) {
  return GuestModel.findOne({ weddingId, _id: id }).session(session ?? null).lean();
}

export function findSharingToken(weddingId: Types.ObjectId, id: Types.ObjectId) {
  return GuestModel.findOne({ weddingId, _id: id }).select("invitationToken").lean();
}

export function findInvitedHousehold(token: string) {
  return GuestModel.findOne({ invitationToken: token })
    .select("weddingId name maxGuests invitedEventIds rsvpStatus eventRsvps __v").lean();
}

export async function findGuests(weddingId: Types.ObjectId, search: string, page: number, limit: number) {
  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const literal = new RegExp(escaped, "i");
  const digits = search.replace(/\D/g, "");
  const match = {
    weddingId,
    ...(search ? { $or: [
      { name: literal }, { email: literal }, { phone: literal },
      ...(/^\+?[0-9 ().-]+$/.test(search) && digits ? [{ phoneNormalized: new RegExp(digits) }] : []),
    ] } : {}),
  };
  const [rows, total] = await Promise.all([
    GuestModel.find(match).sort({ name: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    GuestModel.countDocuments(match),
  ]);
  return { rows, total };
}

export function countGuests(weddingId: Types.ObjectId) {
  return GuestModel.countDocuments({ weddingId });
}

export async function insertGuest(
  weddingId: Types.ObjectId, fields: GuestFields, invitationToken: string, session: ClientSession,
) {
  const [guest] = await GuestModel.create([{ ...fields, weddingId, invitationToken }], { session });
  return guest.toObject();
}

export function existingGuestPhones(weddingId: Types.ObjectId, numbers: string[], session: ClientSession) {
  return GuestModel.distinct("phoneNormalized", { weddingId, phoneNormalized: { $in: numbers } }).session(session);
}

export async function insertContactGuests(
  weddingId: Types.ObjectId,
  contacts: { name: string; phone: string; phoneNormalized: string; invitationToken: string }[],
  session: ClientSession,
) {
  const inserted = await GuestModel.insertMany(
    contacts.map((contact) => ({ ...contact, weddingId, maxGuests: 1 })),
    { session },
  );
  return inserted.length;
}

function guestRevision(weddingId: Types.ObjectId, id: Types.ObjectId, revision: number) {
  return { weddingId, _id: id, ...(revision === 0 ? { __v: { $in: [0, null] } } : { __v: revision }) };
}

export function updateGuest(
  weddingId: Types.ObjectId, id: Types.ObjectId, revision: number, fields: GuestFields, session: ClientSession,
  invitation?: { token: string; maxGuests: number },
) {
  const entries = Object.entries(fields);
  const set = Object.fromEntries(entries.filter(([, value]) => value != null));
  const unset = Object.fromEntries(entries.filter(([, value]) => value === null).map(([key]) => [key, 1]));
  return GuestModel.findOneAndUpdate({
    ...guestRevision(weddingId, id, revision),
    ...(invitation && { invitationToken: invitation.token, maxGuests: invitation.maxGuests }),
  },
    { $set: set, $unset: unset, $inc: { __v: 1 } }, { session, runValidators: true, returnDocument: "after" }).lean();
}

export async function summarizeRsvps(weddingId: Types.ObjectId, eventIds: Types.ObjectId[]) {
  const [summary] = await GuestModel.aggregate<{
    households: { _id: RsvpStatus; count: number }[];
    totals: { _id: Types.ObjectId; attendingGroups: number; totalPeopleAttending: number }[];
  }>([
    { $match: { weddingId } },
    { $project: {
      activeInvites: { $setIntersection: [{ $ifNull: ["$invitedEventIds", []] }, eventIds] },
      eventRsvps: 1,
    } },
    { $set: {
      responses: { $filter: {
        input: { $ifNull: ["$eventRsvps", []] }, as: "response", cond: { $in: ["$$response.eventId", "$activeInvites"] },
      } },
    } },
    { $facet: {
      households: [
        { $set: { statuses: "$responses.status" } },
        { $group: { _id: { $switch: {
          branches: [
            { case: { $in: ["ATTENDING", "$statuses"] }, then: "ATTENDING" },
            { case: { $and: [
              { $gt: [{ $size: "$activeInvites" }, 0] },
              { $eq: [{ $size: "$activeInvites" }, { $size: "$responses" }] },
              { $setEquals: ["$statuses", ["NOT_ATTENDING"]] },
            ] }, then: "NOT_ATTENDING" },
          ], default: "PENDING",
        } }, count: { $sum: 1 } } },
      ],
      totals: [
        { $unwind: "$responses" },
        { $match: { "responses.status": "ATTENDING" } },
        { $group: {
          _id: "$responses.eventId", attendingGroups: { $sum: 1 }, totalPeopleAttending: { $sum: "$responses.attendingCount" },
        } },
      ],
    } },
  ]);
  return summary;
}

export function deleteGuest(weddingId: Types.ObjectId, id: Types.ObjectId, revision: number, session: ClientSession) {
  return GuestModel.deleteOne(guestRevision(weddingId, id, revision), { session });
}
