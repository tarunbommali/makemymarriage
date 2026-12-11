import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const schema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
  email: { type: String, required: true },
  emailNormalized: { type: String, required: true },
  role: { type: String, enum: ["ADMIN", "MANAGER"], required: true },
  tokenHash: { type: String, required: true, select: false },
  status: { type: String, enum: ["PENDING", "ACCEPTED", "REVOKED"], required: true },
  invitedByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  acceptedByUserId: { type: Schema.Types.ObjectId, ref: "User" },
  expiresAt: { type: Date, required: true },
  acceptedAt: Date,
}, { collection: "wedding_member_invitations", timestamps: true, versionKey: false });

schema.index({ tokenHash: 1 }, { unique: true });
schema.index({ weddingId: 1, status: 1 });
schema.index({ emailNormalized: 1 });
schema.index({ expiresAt: 1 });
schema.index({ weddingId: 1, emailNormalized: 1 }, {
  unique: true, partialFilterExpression: { status: "PENDING" },
});

type MemberInvitation = InferSchemaType<typeof schema>;
export const MemberInvitationModel =
  (mongoose.models.MemberInvitation as Model<MemberInvitation> | undefined) ??
  mongoose.model<MemberInvitation>("MemberInvitation", schema);
