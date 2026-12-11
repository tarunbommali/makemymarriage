import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
  role: { type: String, enum: ["ADMIN", "MANAGER"], required: true },
  joinedAt: { type: Date, required: true, default: Date.now },
}, { collection: "wedding_memberships", timestamps: true, versionKey: false });

schema.index({ userId: 1 }, { unique: true });
schema.index({ weddingId: 1, userId: 1 }, { unique: true });
schema.index({ weddingId: 1, role: 1 });

type WeddingMembership = InferSchemaType<typeof schema>;
export const WeddingMembershipModel =
  (mongoose.models.WeddingMembership as Model<WeddingMembership> | undefined) ??
  mongoose.model<WeddingMembership>("WeddingMembership", schema);
