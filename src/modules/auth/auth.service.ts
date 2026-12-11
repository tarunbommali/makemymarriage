import "server-only";
import type { ClientSession } from "mongoose";
import type { z } from "zod";
import type { Types } from "mongoose";
import { getWeddingAccess } from "@/modules/weddings/wedding.service";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { generateToken, hashToken } from "@/server/auth/tokens";
import { connectToDatabase } from "@/server/db/connect";
import { getServerEnv } from "@/server/env";
import { sendPasswordResetEmail } from "@/server/email/resend";
import { AppError } from "@/server/http/errors";
import { consumeAuthClientRateLimit, consumeRateLimit } from "@/server/rate-limit";
import * as repository from "./auth.repository";
import type { signupSchema, loginSchema, resetPasswordSchema } from "./auth.schemas";

const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const resetLifetime = 30 * 60 * 1000;
const unknownUserHash = "$2b$12$edYS5fRC9OjpqPsTtkREeeKiFJkt8sVglADTd7Rjhtna8QruM8OOu";

function newSession() {
  const token = generateToken();
  return { token, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + sessionLifetime) };
}

export function invalidCredentials() {
  return new AppError("INVALID_CREDENTIALS", 401, "Invalid email or password.");
}

export async function getWeddingContext(userId: Types.ObjectId) {
  const { membership, wedding } = await getWeddingAccess(userId);
  return {
    membership,
    wedding: wedding ? {
      id: wedding.id,
      brideName: wedding.brideName,
      groomName: wedding.groomName,
      weddingDate: wedding.weddingDate,
    } : null,
  };
}

export async function signup(input: z.infer<typeof signupSchema>, client: string | undefined) {
  const emailNormalized = input.email.toLowerCase();
  await consumeAuthClientRateLimit("signup", client, 25, 3600);
  await consumeRateLimit("signup:email", emailNormalized, 5, 3600);
  const connection = await repository.prepareAuthTransaction();
  const passwordHash = await hashPassword(input.password);
  const { token, tokenHash, expiresAt } = newSession();

  try {
    const user = await connection.transaction(async (transaction) => {
      const created = await repository.createUser({
        name: input.name,
        email: input.email,
        emailNormalized,
        passwordHash,
      }, transaction);
      await repository.createSession(created._id, tokenHash, expiresAt, transaction);
      return repository.publicUser(created);
    });

    return { user, hasWedding: false, token, expiresAt };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000 &&
      "keyPattern" in error && (error.keyPattern as { emailNormalized?: number })?.emailNormalized) {
      throw new AppError("EMAIL_ALREADY_EXISTS", 409, "An account already exists for this email.");
    }

    throw error;
  }
}

export async function login(input: z.infer<typeof loginSchema>, client: string | undefined) {
  const emailNormalized = input.email.toLowerCase();
  await consumeAuthClientRateLimit("login", client, 100);
  await consumeRateLimit("login:email", emailNormalized, 8);
  const connection = await repository.prepareAuthTransaction();
  const user = await repository.findUserByEmail(emailNormalized);
  const matched = await verifyPassword(input.password, user?.passwordHash ?? unknownUserHash);
  if (!user || !matched) throw invalidCredentials();

  const { wedding } = await getWeddingAccess(user._id);
  const { token, tokenHash, expiresAt } = newSession();
  await connection.transaction(async (transaction) => {
    // Serialize session creation with a concurrent reset of this password.
    const locked = await repository.lockUserWithPassword(user._id, user.passwordHash, transaction);
    if (locked.matchedCount === 0) throw invalidCredentials();
    await repository.createSession(user._id, tokenHash, expiresAt, transaction);
  });

  return { user: repository.publicUser(user), hasWedding: Boolean(wedding), token, expiresAt };
}

export async function sendPasswordReset(email: string) {
  await connectToDatabase();
  const user = await repository.findUserByEmail(email.toLowerCase());
  if (!user) return;

  const token = generateToken();
  const url = new URL("/reset-password", getServerEnv("NEXT_PUBLIC_APP_URL"));
  url.searchParams.set("token", token);
  const reset = await repository.createResetToken(user._id, hashToken(token), new Date(Date.now() + resetLifetime));
  try {
    await sendPasswordResetEmail(user.email, url.toString());
  } catch (error) {
    await reset.deleteOne();
    throw error;
  }
}

async function requireUsableResetToken(tokenHash: string, session?: ClientSession) {
  const reset = await repository.findResetToken(tokenHash, session);
  if (!reset || reset.usedAt) throw new AppError("INVALID_TOKEN", 400, "This reset link is invalid or already used.");
  const checkedAt = new Date();
  if (reset.expiresAt <= checkedAt) throw new AppError("TOKEN_EXPIRED", 400, "This reset link has expired.");
  return { userId: reset.userId, checkedAt };
}

export async function resetPassword(input: z.infer<typeof resetPasswordSchema>, client: string | undefined) {
  const tokenHash = hashToken(input.token);
  await consumeAuthClientRateLimit("reset", client, 50);
  await consumeRateLimit("reset:token", tokenHash, 8);

  const connection = await repository.prepareAuthTransaction();
  await requireUsableResetToken(tokenHash);
  const passwordHash = await hashPassword(input.password);
  await connection.transaction(async (transaction) => {
    const { userId, checkedAt } = await requireUsableResetToken(tokenHash, transaction);
    if (!await repository.changePassword(userId, passwordHash, checkedAt, transaction)) {
      throw new AppError("INVALID_TOKEN", 400, "This reset link is invalid.");
    }
  });
}
