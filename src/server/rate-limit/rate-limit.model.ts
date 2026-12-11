import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const schema = new Schema({
  keyHash: { type: String, required: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
}, { collection: "rate_limits", versionKey: false });

schema.index({ keyHash: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

type RateLimit = InferSchemaType<typeof schema>;
export const RateLimitModel = (mongoose.models.RateLimit as Model<RateLimit> | undefined) ??
  mongoose.model<RateLimit>("RateLimit", schema);
