import "server-only";
import { Types, type ClientSession } from "mongoose";
import { findWeddingEvent, listWeddingEvents } from "@/modules/events/event.repository";
import { eventDayStart } from "@/modules/events/event-time";
import { findMember, listMembers } from "@/modules/members/members.repository";
import { findWedding, findWeddingMembership, lockActiveWedding } from "@/modules/weddings/wedding.repository";
import { connectToDatabase } from "@/server/db/connect";
import { AppError } from "@/server/http/errors";
import { TaskModel } from "./task.model";
import * as repo from "./task.repository";
import { taskRecordId, type CreateTaskInput, type TaskListQuery, type UpdateTaskInput } from "./task.schemas";

type TaskRow = NonNullable<Awaited<ReturnType<typeof repo.findTask>>>;

function notFound() {
  return new AppError("NOT_FOUND", 404, "Task or wedding workspace not found.");
}

function conflict() {
  return new AppError("CONFLICT", 409, "This task changed. Refresh the page and try again.");
}

async function taskMembership(userId: Types.ObjectId, session?: ClientSession) {
  await connectToDatabase();
  const member = await findWeddingMembership(userId, session);
  if (!member) throw notFound();
  if (member.role !== "ADMIN" && member.role !== "MANAGER") {
    throw new AppError("FORBIDDEN", 403, "Wedding membership is required.");
  }
  return member;
}

async function taskAccess(userId: Types.ObjectId) {
  const member = await taskMembership(userId);
  const wedding = await findWedding(member.weddingId);
  if (!wedding) throw notFound();
  return member;
}

async function mutation<T>(
  userId: Types.ObjectId, work: (weddingId: Types.ObjectId, timeZone: string, session: ClientSession) => Promise<T>,
) {
  const { connection } = await connectToDatabase();
  await TaskModel.init();
  return connection.transaction(async (session) => {
    const member = await taskMembership(userId, session);
    const wedding = await lockActiveWedding(member.weddingId, session);
    if (!wedding) throw notFound();
    return work(wedding._id, wedding.timeZone, session);
  });
}

async function taskRelations(weddingId: Types.ObjectId) {
  const [members, events] = await Promise.all([listMembers(weddingId), listWeddingEvents(weddingId, true)]);
  return {
    members: new Map(members.map(({ membershipId, user, role }) => [membershipId, { membershipId, name: user.name, role }])),
    events: new Map(events.map(({ _id, name, archivedAt }) => [_id.toString(), {
      id: _id.toString(), name, archivedAt: archivedAt?.toISOString() ?? null,
    }])),
  };
}

function taskDetails(row: TaskRow, relations: Awaited<ReturnType<typeof taskRelations>>) {
  const eventId = row.eventId?.toString() ?? null;
  const assignedMembershipId = row.assignedMembershipId?.toString() ?? null;
  return {
    id: row._id.toString(), title: row.title, description: row.description ?? "",
    status: row.status as CreateTaskInput["status"], priority: row.priority as CreateTaskInput["priority"],
    revision: row.revision ?? 0,
    assignedMembershipId, eventId,
    assignee: assignedMembershipId ? relations.members.get(assignedMembershipId) ?? null : null,
    event: eventId ? relations.events.get(eventId) ?? null : null,
    dueDate: row.dueDate?.toISOString() ?? null,
    completedAt: row.completedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
  };
}

export type TaskDetails = ReturnType<typeof taskDetails>;

function objectId(value: string | null | undefined) {
  return typeof value === "string" ? new Types.ObjectId(value) : value;
}

function filterId(value: string) {
  return value === "none" ? null : new Types.ObjectId(value);
}

export async function getTasks(userId: Types.ObjectId, query: TaskListQuery) {
  const member = await taskAccess(userId);
  const { page, limit, status, priority, eventId, assignedMembershipId, mine } = query;
  const filter = {
    ...(status && { status }), ...(priority && { priority }),
    ...(eventId && { eventId: filterId(eventId) }),
    ...(assignedMembershipId && { assignedMembershipId: filterId(assignedMembershipId) }),
    ...(mine && { $and: [{ assignedMembershipId: member._id }] }),
  };
  const [{ rows, total }, relations] = await Promise.all([
    repo.findTasks(member.weddingId, filter, page, limit), taskRelations(member.weddingId),
  ]);
  return {
    data: rows.map((row) => taskDetails(row, relations)),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function taskSummary(userId: Types.ObjectId) {
  const { weddingId } = await taskAccess(userId);
  return repo.summarizeTasks(weddingId);
}

async function taskSnapshot(userId: Types.ObjectId, taskId: string, expected?: number) {
  if (!taskRecordId.safeParse(taskId).success) throw notFound();
  const { weddingId } = await taskAccess(userId);
  const row = await repo.findTask(weddingId, new Types.ObjectId(taskId));
  if (!row) throw notFound();
  if (expected !== undefined && (row.revision ?? 0) !== expected) throw conflict();
  return { weddingId, row };
}

export async function getTask(userId: Types.ObjectId, taskId: string) {
  const { weddingId, row } = await taskSnapshot(userId, taskId);
  return taskDetails(row, await taskRelations(weddingId));
}

function dueDate(value: string | null | undefined, timeZone: string) {
  if (value == null) return value;
  if (value.includes("T")) return new Date(value);
  const instant = eventDayStart(value, timeZone);
  if (!instant) throw new AppError("VALIDATION_ERROR", 400, "Enter a valid due date.", { dueDate: "Choose a valid date." });
  return instant;
}

async function prepareFields(input: UpdateTaskInput, weddingId: Types.ObjectId, timeZone: string, session: ClientSession) {
  const { eventId, assignedMembershipId, dueDate: due, ...fields } = input;
  const event = objectId(eventId);
  const assignee = objectId(assignedMembershipId);
  if (event) {
    const record = await findWeddingEvent(weddingId, event, session);
    if (!record || record.archivedAt) {
      throw new AppError("VALIDATION_ERROR", 400, "Choose an active event in this wedding.", { eventId: "Choose an active event." });
    }
  }
  if (assignee && !await findMember(weddingId, assignee, session)) {
    throw new AppError("VALIDATION_ERROR", 400, "Choose a current wedding member.", { assignedMembershipId: "Choose a current wedding member." });
  }
  return { ...fields, eventId: event, assignedMembershipId: assignee, dueDate: dueDate(due, timeZone) };
}

export async function createTask(userId: Types.ObjectId, input: CreateTaskInput) {
  const result = await mutation(userId, async (weddingId, timeZone, session) => {
    const fields = await prepareFields(input, weddingId, timeZone, session);
    const row = await repo.insertTask(weddingId, {
      ...fields, completedAt: input.status === "COMPLETED" ? new Date() : null,
    }, session);
    return { weddingId, row };
  });
  return taskDetails(result.row, await taskRelations(result.weddingId));
}

export async function updateTask(userId: Types.ObjectId, id: string, input: UpdateTaskInput, expected?: number) {
  const snapshot = await taskSnapshot(userId, id, expected);
  const result = await mutation(userId, async (weddingId, timeZone, session) => {
    if (!snapshot.weddingId.equals(weddingId)) throw notFound();
    const fields = await prepareFields(input, weddingId, timeZone, session);
    const statusChanged = input.status !== undefined && snapshot.row.status !== input.status;
    const completedAt = statusChanged ? (input.status === "COMPLETED" ? new Date() : null) : undefined;
    const row = await repo.updateTask(weddingId, snapshot.row._id, snapshot.row.revision ?? 0, { ...fields, completedAt }, session);
    if (!row) throw conflict();
    return row;
  });
  return taskDetails(result, await taskRelations(snapshot.weddingId));
}

export async function deleteTask(userId: Types.ObjectId, id: string, expected?: number) {
  const snapshot = await taskSnapshot(userId, id, expected);
  await mutation(userId, async (weddingId, _timeZone, session) => {
    if (!snapshot.weddingId.equals(weddingId)) throw notFound();
    const result = await repo.deleteTask(weddingId, snapshot.row._id, snapshot.row.revision ?? 0, session);
    if (!result.deletedCount) throw conflict();
  });
}
