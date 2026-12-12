import "server-only";
import type { ClientSession, Types } from "mongoose";
import { TaskModel } from "./task.model";

type TaskRecord = NonNullable<Awaited<ReturnType<typeof findTask>>>;
export type TaskWrite = Partial<Pick<TaskRecord, "title" | "description" | "status" | "priority">> & {
  eventId?: Types.ObjectId | null;
  assignedMembershipId?: Types.ObjectId | null;
  dueDate?: Date | null;
  completedAt?: Date | null;
};

export function findTask(weddingId: Types.ObjectId, id: Types.ObjectId) {
  return TaskModel.findOne({ _id: id, weddingId }).lean();
}

export async function findTasks(weddingId: Types.ObjectId, filter: object, page: number, limit: number) {
  const match = { ...filter, weddingId };
  const [rows, total] = await Promise.all([
    TaskModel.find(match).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    TaskModel.countDocuments(match),
  ]);
  return { rows, total };
}

export async function summarizeTasks(weddingId: Types.ObjectId, eventId?: Types.ObjectId) {
  const [counts] = await TaskModel.aggregate<{ total: number; completed: number }>([
    { $match: { weddingId, ...(eventId && { eventId }) } },
    { $group: { _id: null, total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] } } } },
  ]);
  return { total: counts?.total ?? 0, completed: counts?.completed ?? 0 };
}

export async function insertTask(weddingId: Types.ObjectId, data: TaskWrite, session: ClientSession) {
  const [task] = await TaskModel.create([{ ...data, weddingId }], { session });
  return task.toObject();
}

function matchRevision(weddingId: Types.ObjectId, id: Types.ObjectId, revision: number) {
  return { _id: id, weddingId, ...(revision === 0 ? { revision: { $in: [0, null] } } : { revision }) };
}

export function updateTask(weddingId: Types.ObjectId, id: Types.ObjectId, revision: number, data: TaskWrite, session: ClientSession) {
  return TaskModel.findOneAndUpdate(matchRevision(weddingId, id, revision),
    { $set: data, $inc: { revision: 1 } }, { session, returnDocument: "after", runValidators: true }).lean();
}

export function deleteTask(weddingId: Types.ObjectId, id: Types.ObjectId, revision: number, session: ClientSession) {
  return TaskModel.deleteOne(matchRevision(weddingId, id, revision), { session });
}

export async function insertStarterTasks(weddingId: Types.ObjectId, eventId: Types.ObjectId, titles: readonly string[], session: ClientSession) {
  const rows = await TaskModel.insertMany(titles.map((title) => ({ weddingId, eventId, title })), { session });
  return rows.length;
}
