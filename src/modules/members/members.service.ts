import "server-only";
import { Types, type ClientSession } from "mongoose";
import { generateToken, hashToken } from "@/server/auth/tokens";
import { sendMemberInvitationEmail } from "@/server/email/resend";
import { connectToDatabase } from "@/server/db/connect";
import { getServerEnv } from "@/server/env";
import { AppError } from "@/server/http/errors";
import { consumeRateLimit } from "@/server/rate-limit";
import * as repository from "./members.repository";
import { invitePath, type MemberRole } from "./members.schemas";
import type { PendingMemberInvite } from "./members.types";

type WeddingSummary = NonNullable<Awaited<ReturnType<typeof repository.findActiveWedding>>>;
type Invitation = NonNullable<Awaited<ReturnType<typeof repository.findInvitationByToken>>>;

const day = 86_400_000;
const inviteLifetime = 7 * day;

function notFound() {
  return new AppError("NOT_FOUND", 404, "The requested wedding record was not found.");
}

function adminRequired() {
  return new AppError("FORBIDDEN", 403, "Admin access is required.");
}

function invalidToken(message = "This invitation link is invalid.") {
  return new AppError("INVALID_TOKEN", 400, message);
}

export async function getMemberAccess(userId: Types.ObjectId) {
  await connectToDatabase();
  const membership = await repository.findWeddingMembership(userId);
  if (!membership) return null;
  const wedding = await repository.findActiveWedding(membership.weddingId);
  return wedding ? membership : null;
}

async function requireMemberAccess(userId: Types.ObjectId, adminOnly = false) {
  const membership = await getMemberAccess(userId);
  if (!membership) throw notFound();
  if (adminOnly && membership.role !== "ADMIN") throw adminRequired();
  return membership;
}

async function adminTransaction<T>(
  userId: Types.ObjectId,
  work: (wedding: WeddingSummary, session: ClientSession) => Promise<T>,
) {
  const connection = await repository.prepareMemberTransaction();
  return connection.transaction(async (session) => {
    const membership = await repository.findWeddingMembership(userId, session);
    if (!membership) throw notFound();
    if (membership.role !== "ADMIN") throw adminRequired();
    // All writes affecting a wedding's membership serialize on this root document.
    const wedding = await repository.lockActiveWedding(membership.weddingId, session);
    if (!wedding) throw notFound();
    return work(wedding, session);
  });
}

export async function getMembers(userId: Types.ObjectId) {
  const { weddingId } = await requireMemberAccess(userId);
  return repository.listMembers(weddingId);
}

function publicPendingInvite(invite: Invitation): PendingMemberInvite {
  return {
    invitationId: invite._id.toString(), email: invite.email, role: invite.role,
    createdAt: invite.createdAt.toISOString(), expiresAt: invite.expiresAt.toISOString(),
  };
}

export async function getPendingInvites(userId: Types.ObjectId) {
  const { weddingId } = await requireMemberAccess(userId, true);
  return (await repository.listPendingInvites(weddingId)).map(publicPendingInvite);
}

function newInviteToken() {
  const token = generateToken();
  return {
    tokenHash: hashToken(token), expiresAt: new Date(Date.now() + inviteLifetime),
    url: new URL(invitePath(token), getServerEnv("NEXT_PUBLIC_APP_URL")).toString(),
  };
}

export async function inviteMember(
  userId: Types.ObjectId, { email, role }: { email: string; role: MemberRole },
) {
  await requireMemberAccess(userId, true);
  await consumeRateLimit("members:send", userId.toString(), 30, 3600);
  const emailNormalized = email.toLowerCase();

  const { invitation, wedding, link } = await adminTransaction(userId, async (wedding, session) => {
    const weddingId = wedding._id;
    if (await repository.isMemberEmail(weddingId, emailNormalized, session)) {
      throw new AppError("ALREADY_A_MEMBER", 409, "This person already belongs to your wedding.");
    }
    const pending = await repository.findPendingInviteByEmail(weddingId, emailNormalized, session);
    if (pending) {
      if (pending.expiresAt > new Date()) {
        throw new AppError("INVITATION_ALREADY_PENDING", 409, "An invitation is already pending for this email.");
      }
      await repository.revokeInvitation(weddingId, pending._id, session);
    }
    const link = newInviteToken();
    const invitation = await repository.insertInvitation({
      weddingId, email, emailNormalized, role, invitedByUserId: userId, tokenHash: link.tokenHash,
      expiresAt: link.expiresAt,
    }, session);
    return { invitation, wedding, link: link.url };
  });

  try {
    await sendMemberInvitationEmail(
      invitation.email, link, `${wedding.groomName} & ${wedding.brideName}`,
      invitation.role === "ADMIN" ? "wedding Admin" : "wedding Manager",
    );
  } catch {
    await repository.revokeInvitation(wedding._id, invitation._id);
    throw new AppError("EMAIL_DELIVERY_FAILED", 503, "The invite email couldn’t be delivered. Please try again.");
  }
  return publicPendingInvite(invitation);
}

export async function revokeMemberInvite(userId: Types.ObjectId, id: Types.ObjectId) {
  await adminTransaction(userId, async (wedding, session) => {
    const updated = await repository.revokeInvitation(wedding._id, id, session);
    if (updated.matchedCount === 0) throw notFound();
  });
}

function requirePendingInvite(invite: Invitation | null) {
  if (!invite) throw invalidToken();
  if (invite.status === "REVOKED") throw invalidToken("This invitation was revoked.");
  if (invite.status === "ACCEPTED") {
    throw new AppError("INVITATION_ALREADY_ACCEPTED", 409, "This invitation has already been accepted.");
  }
  if (invite.expiresAt <= new Date()) {
    throw new AppError("TOKEN_EXPIRED", 410, "This invitation has expired. Ask a wedding Admin for a new one.");
  }
  return invite;
}

export async function getPublicInvite(token: string) {
  await connectToDatabase();
  const invitation = requirePendingInvite(await repository.findInvitationByToken(hashToken(token)));
  const wedding = await repository.findActiveWedding(invitation.weddingId);
  if (!wedding) throw invalidToken();
  return {
    email: invitation.email, role: invitation.role,
    wedding: { groomName: wedding.groomName, brideName: wedding.brideName, weddingDate: wedding.weddingDate },
  };
}

function alreadyHasWedding() {
  return new AppError("ALREADY_HAS_WEDDING", 409, "You already belong to a wedding workspace.");
}

export async function acceptMemberInvite(user: { userId: Types.ObjectId; email: string }, token: string) {
  const tokenHash = hashToken(token);
  const connection = await repository.prepareMemberTransaction();
  const link = requirePendingInvite(await repository.findInvitationByToken(tokenHash));

  try {
    await connection.transaction(async (session) => {
      const wedding = await repository.lockActiveWedding(link.weddingId, session);
      if (!wedding) throw invalidToken();
      const current = await repository.findInvitation(wedding._id, link._id, session);
      const invitation = requirePendingInvite(current?.tokenHash === tokenHash ? current : null);
      if (invitation.emailNormalized !== user.email.trim().toLowerCase()) {
        throw new AppError("INVITATION_EMAIL_MISMATCH", 403, "Sign in with the email address on this invitation.");
      }
      if (await repository.findWeddingMembership(user.userId, session)) throw alreadyHasWedding();

      await repository.insertMember(wedding._id, user.userId, invitation.role, session);
      await repository.acceptInvitation(wedding._id, invitation._id, user.userId, session);
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000 &&
      "keyPattern" in error && typeof error.keyPattern === "object" &&
      error.keyPattern !== null && Object.hasOwn(error.keyPattern, "userId")) throw alreadyHasWedding();
    throw error;
  }
}

export async function changeWeddingMember(userId: Types.ObjectId, targetId: Types.ObjectId, role?: MemberRole) {
  await adminTransaction(userId, async (wedding, session) => {
    const target = await repository.findMember(wedding._id, targetId, session);
    if (!target) throw notFound();
    if (target.role === role) return;

    if (target.role === "ADMIN" && await repository.countAdmins(wedding._id, session) <= 1) {
      throw new AppError("LAST_ADMIN", 409, "Keep at least one Admin in the wedding workspace.");
    }

    if (role) await repository.setMemberRole(wedding._id, targetId, role, session);
    else await repository.removeMember(wedding._id, targetId, session);
  });
}
