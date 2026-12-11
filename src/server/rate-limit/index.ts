import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { connectToDatabase } from "@/server/db/connect";
import { getServerEnv } from "@/server/env";
import { AppError } from "@/server/http/errors";
import { RateLimitModel } from "./rate-limit.model";

export function authClientKey(request: Request) {
  const header = process.env.VERCEL === "1"
    ? "x-vercel-forwarded-for"
    : process.env.AUTH_TRUSTED_CLIENT_IP_HEADER?.trim();
  const ip = header ? request.headers.get(header)?.trim() : undefined;
  return ip && isIP(ip) ? ip : undefined;
}

export async function consumeAuthClientRateLimit(
  action: string,
  client: string | undefined,
  limit: number,
  windowSeconds?: number,
) {
  if (client) await consumeRateLimit(`${action}:client`, client, limit, windowSeconds);
}

export async function consumeRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds = 900,
) {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const expiresAt = new Date((Math.floor(now / windowMs) + 1) * windowMs);
  const keyHash = createHmac("sha256", getServerEnv("SECURITY_HMAC_SECRET"))
    .update(JSON.stringify([scope, identifier, expiresAt.getTime()]))
    .digest("hex");

  await connectToDatabase();
  await RateLimitModel.init();

  const counter = await RateLimitModel.findOneAndUpdate(
    { keyHash },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { returnDocument: "after", upsert: true },
  ).lean().catch((error: unknown) => {
    if (!(error instanceof Error && "code" in error && error.code === 11000)) throw error;
    return RateLimitModel.findOneAndUpdate(
      { keyHash },
      { $inc: { count: 1 } },
      { returnDocument: "after" },
    ).lean();
  });

  if (!counter || counter.count > limit) {
    throw new AppError("RATE_LIMITED", 429, "Too many attempts. Please try again later.");
  }
}
