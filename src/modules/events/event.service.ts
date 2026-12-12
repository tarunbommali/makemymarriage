import "server-only";
import { Types, type ClientSession } from "mongoose";
import { findWedding, findWeddingMembership, lockActiveWedding } from "@/modules/weddings/wedding.repository";
import { connectToDatabase } from "@/server/db/connect";
import { AppError } from "@/server/http/errors";
import { EventModel } from "./event.model";
import * as repository from "./event.repository";
import { eventIdSchema, type CreateEventInput, type EventListQuery, type EventType, type UpdateEventInput } from "./event.schemas";
import { eventDayStart } from "./event-time";

type EventRecord = NonNullable<Awaited<ReturnType<typeof repository.findWeddingEvent>>>;

function notFound() {
  return new AppError("NOT_FOUND", 404, "Event not found.");
}

function conflict() {
  return new AppError("CONFLICT", 409, "This event changed. Refresh the page and try again.");
}

function eventDetails(event: EventRecord) {
  return {
    id: event._id.toString(),
    name: event.name,
    type: event.type as EventType,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt?.toISOString() ?? null,
    venueName: event.venueName ?? "",
    address: event.address ?? "",
    mapUrl: event.mapUrl ?? "",
    description: event.description ?? "",
    dressCode: event.dressCode ?? "",
    isPublic: event.isPublic,
    archivedAt: event.archivedAt?.toISOString() ?? null,
    revision: event.revision ?? 0,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export type EventDetails = ReturnType<typeof eventDetails>;

async function eventAccess(userId: Types.ObjectId, session?: ClientSession) {
  await connectToDatabase();
  const membership = await findWeddingMembership(userId, session);
  if (!membership) throw notFound();
  if (membership.role !== "ADMIN" && membership.role !== "MANAGER") {
    throw new AppError("FORBIDDEN", 403, "Wedding membership is required.");
  }
  return membership.weddingId;
}

async function mutateEvent<T>(
  userId: Types.ObjectId,
  work: (weddingId: Types.ObjectId, session: ClientSession) => Promise<T>,
) {
  const { connection } = await connectToDatabase();
  await EventModel.init();
  return connection.transaction(async (session) => {
    const weddingId = await eventAccess(userId, session);
    // Serialize with membership changes before writing a tenant-owned event.
    if (!await lockActiveWedding(weddingId, session)) throw notFound();
    return work(weddingId, session);
  });
}

function rangeDate(value: string | undefined, timeZone: string) {
  if (!value) return undefined;
  if (value.includes("T")) return new Date(value);
  const instant = eventDayStart(value, timeZone);
  if (!instant) throw new AppError("VALIDATION_ERROR", 400, "Enter a valid date range.");
  return instant;
}

export async function getEvents(userId: Types.ObjectId, input: EventListQuery = { includeArchived: false }) {
  const weddingId = await eventAccess(userId);
  const wedding = await findWedding(weddingId);
  if (!wedding) throw notFound();
  const from = rangeDate(input.from, wedding.timeZone);
  const to = rangeDate(input.to, wedding.timeZone);
  if (from && to && from >= to) {
    throw new AppError("VALIDATION_ERROR", 400, "The date range must end after it starts.");
  }
  return (await repository.listWeddingEvents(weddingId, input.includeArchived, from, to)).map(eventDetails);
}

export async function getEvent(userId: Types.ObjectId, eventId: string) {
  if (!eventIdSchema.safeParse(eventId).success) throw notFound();
  const weddingId = await eventAccess(userId);
  if (!await findWedding(weddingId)) throw notFound();
  const event = await repository.findWeddingEvent(weddingId, new Types.ObjectId(eventId));
  if (!event) throw notFound();
  return eventDetails(event);
}

function validateTimeOrder(startsAt: Date, endsAt?: Date | null) {
  if (endsAt && endsAt <= startsAt) {
    throw new AppError("VALIDATION_ERROR", 400, "Check the event times.", {
      endsAt: "End time must be after the start time.",
    });
  }
}

export async function createEvent(userId: Types.ObjectId, input: CreateEventInput) {
  const { startsAt, endsAt, ...details } = input;
  delete details.includeStarterTasks;
  const start = new Date(startsAt);
  const end = endsAt ? new Date(endsAt) : undefined;
  validateTimeOrder(start, end);

  return mutateEvent(userId, async (weddingId, session) => {
    const event = await repository.insertEvent(weddingId, { ...details, startsAt: start, endsAt: end }, session);
    return { ...eventDetails(event), starterTasksCreated: 0 };
  });
}

export async function updateEvent(userId: Types.ObjectId, eventId: string, input: UpdateEventInput, expectedRevision?: number) {
  const snapshot = await getEvent(userId, eventId);
  if (snapshot.archivedAt) throw new AppError("CONFLICT", 409, "Archived events are read-only.");
  if (expectedRevision !== undefined && expectedRevision !== snapshot.revision) throw conflict();

  const { startsAt, endsAt, ...details } = input;
  const start = startsAt ? new Date(startsAt) : undefined;
  const end = typeof endsAt === "string" ? new Date(endsAt) : endsAt;
  validateTimeOrder(start ?? new Date(snapshot.startsAt), end === undefined && snapshot.endsAt ? new Date(snapshot.endsAt) : end);

  return mutateEvent(userId, async (weddingId, session) => {
    const event = await repository.updateWeddingEvent(
      weddingId, new Types.ObjectId(snapshot.id), snapshot.revision, { ...details, startsAt: start, endsAt: end }, session,
    );
    if (!event) throw conflict();
    return eventDetails(event);
  });
}

export async function archiveEvent(userId: Types.ObjectId, eventId: string, expectedRevision?: number) {
  const snapshot = await getEvent(userId, eventId);
  if (snapshot.archivedAt) return;
  if (expectedRevision !== undefined && expectedRevision !== snapshot.revision) throw conflict();

  await mutateEvent(userId, async (weddingId, session) => {
    if (!await repository.archiveWeddingEvent(weddingId, new Types.ObjectId(snapshot.id), snapshot.revision, session)) {
      throw conflict();
    }
  });
}
