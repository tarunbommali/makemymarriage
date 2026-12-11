import "server-only";
import type { ClientSession, Types } from "mongoose";
import { UserModel } from "@/modules/auth/user.model";
import { WeddingModel } from "@/modules/weddings/wedding.model";
import { findWeddingMembership } from "@/modules/weddings/wedding.repository";
import { connectToDatabase } from "@/server/db/connect";
import { MemberInvitationModel } from "./models/member-invitation.model";
import { WeddingMembershipModel } from "./models/wedding-membership.model";
import type { MemberRole } from "./members.schemas";
import type { WeddingMember } from "./members.types";

export { findWeddingMembership };

export async function prepareMemberTransaction() {
  const { connection } = await connectToDatabase();
  await Promise.all([WeddingMembershipModel.init(), MemberInvitationModel.init(), WeddingModel.init()]);
  return connection;
}

export function findActiveWedding(weddingId: Types.ObjectId) {
  return WeddingModel.findOne({ _id: weddingId, deletedAt: null })
    .select("groomName brideName weddingDate").lean();
}

export function lockActiveWedding(weddingId: Types.ObjectId, session: ClientSession) {
  return WeddingModel.findOneAndUpdate(
    { _id: weddingId, deletedAt: null }, { $inc: { membershipRevision: 1 } }, { session, timestamps: false },
  ).select("brideName groomName weddingDate").lean();
}

export async function listMembers(weddingId: Types.ObjectId): Promise<WeddingMember[]> {
  const members = await WeddingMembershipModel.aggregate<{
    _id: Types.ObjectId;
    role: MemberRole;
    joinedAt: Date;
    user: { _id: Types.ObjectId; name: string; email: string };
  }>([
    { $match: { weddingId } },
    { $sort: { joinedAt: 1, _id: 1 } },
    { $lookup: {
      from: UserModel.collection.name,
      localField: "userId",
      foreignField: "_id",
      pipeline: [{ $project: { name: 1, email: 1 } }],
      as: "user",
    } },
    { $unwind: "$user" },
  ]);
  return members.map(({ _id, user, role, joinedAt }) => ({
    membershipId: _id.toString(), user: { id: user._id.toString(), name: user.name, email: user.email },
    role, joinedAt: joinedAt.toISOString(),
  }));
}

export function findMember(weddingId: Types.ObjectId, id: Types.ObjectId, session: ClientSession) {
  return WeddingMembershipModel.findOne({ weddingId, _id: id }).session(session).lean();
}

export async function isMemberEmail(weddingId: Types.ObjectId, emailNormalized: string, session: ClientSession) {
  const user = await UserModel.exists({ emailNormalized }).session(session);
  return user ? WeddingMembershipModel.exists({ weddingId, userId: user._id }).session(session) : null;
}

export function countAdmins(weddingId: Types.ObjectId, session: ClientSession) {
  return WeddingMembershipModel.countDocuments({ weddingId, role: "ADMIN" }).session(session);
}

export function setMemberRole(weddingId: Types.ObjectId, id: Types.ObjectId, role: MemberRole, session: ClientSession) {
  return WeddingMembershipModel.updateOne({ weddingId, _id: id }, { role }, { session });
}

export function removeMember(weddingId: Types.ObjectId, id: Types.ObjectId, session: ClientSession) {
  return WeddingMembershipModel.deleteOne({ weddingId, _id: id }, { session });
}

export function insertMember(weddingId: Types.ObjectId, userId: Types.ObjectId, role: MemberRole, session: ClientSession) {
  return WeddingMembershipModel.create([{ weddingId, userId, role }], { session });
}

export function listPendingInvites(weddingId: Types.ObjectId) {
  return MemberInvitationModel.find({ weddingId, status: "PENDING", expiresAt: { $gt: new Date() } })
    .sort({ createdAt: -1 }).lean();
}

export function findPendingInviteByEmail(weddingId: Types.ObjectId, emailNormalized: string, session: ClientSession) {
  return MemberInvitationModel.findOne({ weddingId, emailNormalized, status: "PENDING" }).session(session).lean();
}

export function findInvitationByToken(tokenHash: string) {
  return MemberInvitationModel.findOne({ tokenHash }).lean();
}

export function findInvitation(weddingId: Types.ObjectId, id: Types.ObjectId, session: ClientSession) {
  return MemberInvitationModel.findOne({ weddingId, _id: id }).select("+tokenHash").session(session).lean();
}

export async function insertInvitation(
  input: { weddingId: Types.ObjectId; email: string; emailNormalized: string; role: MemberRole;
    tokenHash: string; expiresAt: Date; invitedByUserId: Types.ObjectId },
  session: ClientSession,
) {
  const [invitation] = await MemberInvitationModel.create([{ ...input, status: "PENDING" }], { session });
  return invitation.toObject();
}

export function revokeInvitation(weddingId: Types.ObjectId, id: Types.ObjectId, session?: ClientSession) {
  return MemberInvitationModel.updateOne({ weddingId, _id: id, status: "PENDING" }, { status: "REVOKED" }, { session });
}

export function acceptInvitation(weddingId: Types.ObjectId, id: Types.ObjectId, userId: Types.ObjectId, session: ClientSession) {
  return MemberInvitationModel.updateOne(
    { weddingId, _id: id, status: "PENDING" },
    { status: "ACCEPTED", acceptedByUserId: userId, acceptedAt: new Date() }, { session },
  );
}
