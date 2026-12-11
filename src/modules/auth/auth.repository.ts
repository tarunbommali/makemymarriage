import "server-only";
import type { ClientSession, Types } from "mongoose";
import { connectToDatabase } from "@/server/db/connect";
import { hashToken } from "@/server/auth/tokens";
import { UserModel } from "./user.model";
import { SessionModel } from "./session.model";
import { PasswordResetTokenModel } from "./password-reset-token.model";

export type AccountUser = { id: string; name: string; email: string };

export function publicUser(user: { _id: Types.ObjectId; name: string; email: string }): AccountUser {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

export function findUserByEmail(emailNormalized: string) {
  return UserModel.findOne({ emailNormalized }).select("+passwordHash").lean();
}

export function lockUserWithPassword(userId: Types.ObjectId, passwordHash: string, session: ClientSession) {
  return UserModel.updateOne({ _id: userId, passwordHash }, { $currentDate: { updatedAt: true } }, { session });
}

export async function createUser(
  data: { name: string; email: string; emailNormalized: string; passwordHash: string },
  session: ClientSession,
) {
  const [user] = await UserModel.create([data], { session });
  return user;
}

export async function createSession(
  userId: Types.ObjectId, tokenHash: string, expiresAt: Date, session: ClientSession,
) {
  await SessionModel.create([{ userId, tokenHash, expiresAt }], { session });
}

export async function findSession(token: string) {
  await connectToDatabase();
  const session = await SessionModel.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!session) return null;
  const user = await UserModel.findById(session.userId).select("name email").lean();
  return user ? { sessionId: session._id, userId: session.userId, user: publicUser(user) } : null;
}

export function deleteSession(sessionId: Types.ObjectId) {
  return SessionModel.deleteOne({ _id: sessionId });
}

export async function getWeddingContext(userId: Types.ObjectId) {
  const { connection } = await connectToDatabase();
  const membership = await connection.collection<{
    userId: Types.ObjectId;
    weddingId: Types.ObjectId;
    role: "ADMIN" | "MANAGER";
  }>("wedding_memberships").findOne({ userId });

  if (!membership) return { membership: null, wedding: null };

  const wedding = await connection.collection<{
    _id: Types.ObjectId;
    brideName: string;
    groomName: string;
    weddingDate: string;
    deletedAt?: Date | null;
  }>("weddings").findOne(
    { _id: membership.weddingId, deletedAt: null },
    { projection: { brideName: 1, groomName: 1, weddingDate: 1 } },
  );

  return {
    membership: { role: membership.role },
    wedding: wedding ? {
      id: wedding._id.toString(),
      brideName: wedding.brideName,
      groomName: wedding.groomName,
      weddingDate: wedding.weddingDate,
    } : null,
  };
}

export function createResetToken(userId: Types.ObjectId, tokenHash: string, expiresAt: Date) {
  return PasswordResetTokenModel.create({ userId, tokenHash, expiresAt });
}

export function findResetToken(tokenHash: string, session?: ClientSession) {
  return PasswordResetTokenModel.findOne({ tokenHash }).session(session ?? null).lean();
}

export async function changePassword(
  userId: Types.ObjectId, passwordHash: string, usedAt: Date, session: ClientSession,
) {
  const updated = await UserModel.updateOne({ _id: userId }, { passwordHash }, { session });
  if (updated.matchedCount === 0) return false;

  await PasswordResetTokenModel.updateMany({ userId, usedAt: null }, { usedAt }, { session });
  await SessionModel.deleteMany({ userId }, { session });
  return true;
}

export async function prepareAuthTransaction() {
  const { connection } = await connectToDatabase();
  await Promise.all([UserModel.init(), SessionModel.init(), PasswordResetTokenModel.init()]);
  return connection;
}
