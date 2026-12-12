import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { eventTypes } from "./event.schemas";

const schema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
  name: { type: String, required: true },
  type: { type: String, enum: Object.keys(eventTypes), required: true },
  startsAt: { type: Date, required: true },
  endsAt: Date,
  venueName: String,
  address: String,
  mapUrl: String,
  description: String,
  dressCode: String,
  coverImageObjectKey: String,
  isPublic: { type: Boolean, required: true, default: false },
  archivedAt: Date,
  revision: { type: Number, required: true, default: 0 },
}, { collection: "events", timestamps: true, versionKey: false });

schema.index({ weddingId: 1, startsAt: 1 });
schema.index({ weddingId: 1, archivedAt: 1 });

type WeddingEvent = InferSchemaType<typeof schema>;
export const EventModel = (mongoose.models.WeddingEvent as Model<WeddingEvent> | undefined) ??
  mongoose.model<WeddingEvent>("WeddingEvent", schema);
