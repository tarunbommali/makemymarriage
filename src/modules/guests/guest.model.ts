import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { guestRsvpStatuses } from "./guest.schemas";

const rsvpSchema = new Schema({
  eventId: { type: Schema.Types.ObjectId, required: true, ref: "WeddingEvent" },
  status: { type: String, enum: guestRsvpStatuses, required: true },
  attendingCount: Number,
  updatedAt: Date,
}, { _id: false });

const schema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding" },
  name: { type: String, required: true, maxlength: 160 },
  email: String,
  emailNormalized: { type: String, select: false },
  phone: String,
  phoneNormalized: { type: String, select: false },
  maxGuests: { type: Number, required: true, min: 1, max: 10_000 },
  notes: String,
  invitationToken: { type: String, required: true, immutable: true, select: false },
  invitedEventIds: [{ type: Schema.Types.ObjectId, ref: "WeddingEvent" }],
  eventRsvps: [rsvpSchema],
  rsvpStatus: { type: String, enum: guestRsvpStatuses, default: "PENDING", required: true },
  invitationSentAt: Date,
  lastReminderSentAt: Date,
  reminderCount: { type: Number, default: 0 },
  rsvpUpdatedAt: Date,
}, { collection: "guests", timestamps: true });

schema.index({ invitationToken: 1 }, { unique: true });
schema.index({ weddingId: 1, rsvpStatus: 1 });
schema.index({ weddingId: 1, name: 1 });
schema.index({ weddingId: 1, emailNormalized: 1 });
schema.index({ weddingId: 1, phoneNormalized: 1 });
schema.index({ weddingId: 1, invitedEventIds: 1 });

type GuestRecord = InferSchemaType<typeof schema> & { __v?: number };
export const GuestModel = (mongoose.models.Guest as Model<GuestRecord> | undefined) ??
  mongoose.model<GuestRecord>("Guest", schema);
