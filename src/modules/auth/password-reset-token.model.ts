import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  usedAt: Date,
}, { collection: "password_reset_tokens", timestamps: { createdAt: true, updatedAt: false }, versionKey: false });

schema.index({ tokenHash: 1 }, { unique: true });
schema.index({ userId: 1 });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

type PasswordResetToken = InferSchemaType<typeof schema>;
export const PasswordResetTokenModel =
  (mongoose.models.PasswordResetToken as Model<PasswordResetToken> | undefined) ??
  mongoose.model<PasswordResetToken>("PasswordResetToken", schema);
