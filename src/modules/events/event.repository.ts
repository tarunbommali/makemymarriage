import "server-only";
import type { ClientSession, Types } from "mongoose";
import { EventModel } from "./event.model";
import type { CreateEventInput, UpdateEventInput } from "./event.schemas";

type EventFields = Omit<UpdateEventInput, "startsAt" | "endsAt"> & { startsAt?: Date; endsAt?: Date | null };
type NewEvent = Omit<CreateEventInput, "includeStarterTasks" | "startsAt" | "endsAt"> & {
  startsAt: Date; endsAt?: Date;
};

export function listWeddingEvents(weddingId: Types.ObjectId, includeArchived: boolean, from?: Date, to?: Date) {
  return EventModel.find({
    weddingId,
    ...(!includeArchived && { archivedAt: null }),
    ...((from || to) && { startsAt: { ...(from && { $gte: from }), ...(to && { $lt: to }) } }),
  }).sort({ startsAt: 1, _id: 1 }).lean();
}

export function findWeddingEvent(weddingId: Types.ObjectId, id: Types.ObjectId, session?: ClientSession) {
  return EventModel.findOne({ _id: id, weddingId }).session(session ?? null).lean();
}

export function findActiveWeddingEvents(weddingId: Types.ObjectId, ids: Types.ObjectId[], session?: ClientSession) {
  return EventModel.find({ weddingId, _id: { $in: ids }, archivedAt: null })
    .sort({ startsAt: 1, _id: 1 }).session(session ?? null).lean();
}

function activeEventRevision(weddingId: Types.ObjectId, id: Types.ObjectId, revision: number) {
  return {
    _id: id,
    weddingId,
    archivedAt: null,
    ...(revision === 0 ? { $or: [{ revision: 0 }, { revision: { $exists: false } }] } : { revision }),
  };
}

export async function insertEvent(weddingId: Types.ObjectId, event: NewEvent, session: ClientSession) {
  const [created] = await EventModel.create([{ weddingId, ...event }], { session });
  return created.toObject();
}

export function updateWeddingEvent(
  weddingId: Types.ObjectId, id: Types.ObjectId, revision: number, fields: EventFields, session: ClientSession,
) {
  const { endsAt, ...rest } = fields;
  return EventModel.findOneAndUpdate(
    activeEventRevision(weddingId, id, revision),
    {
      $set: { ...rest, ...(endsAt && { endsAt }) },
      ...(endsAt === null && { $unset: { endsAt: 1 } }),
      $inc: { revision: 1 },
    },
    { session, returnDocument: "after", runValidators: true },
  ).lean();
}

export function archiveWeddingEvent(weddingId: Types.ObjectId, id: Types.ObjectId, revision: number, session: ClientSession) {
  return EventModel.findOneAndUpdate(
    activeEventRevision(weddingId, id, revision), { $set: { archivedAt: new Date() }, $inc: { revision: 1 } },
    { session, returnDocument: "after" },
  ).lean();
}
