import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { taskPriorities, taskStatuses } from "./task.schemas";

const schema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
  title: { type: String, required: true, maxlength: 200 },
  description: { type: String, maxlength: 2000 },
  assignedMembershipId: { type: Schema.Types.ObjectId, ref: "WeddingMembership" },
  eventId: { type: Schema.Types.ObjectId, ref: "WeddingEvent" },
  dueDate: Date,
  priority: { type: String, enum: Object.keys(taskPriorities), default: "MEDIUM", required: true },
  status: { type: String, enum: Object.keys(taskStatuses), default: "TODO", required: true },
  completedAt: Date,
  revision: { type: Number, default: 0 },
}, { collection: "tasks", timestamps: true, versionKey: false });
schema.index({ weddingId: 1, status: 1 });
schema.index({ weddingId: 1, dueDate: 1 });
schema.index({ weddingId: 1, assignedMembershipId: 1, status: 1 });
schema.index({ weddingId: 1, eventId: 1 });

type Task = InferSchemaType<typeof schema>;
export const TaskModel = (mongoose.models.Task as Model<Task> | undefined) ?? mongoose.model<Task>("Task", schema);
