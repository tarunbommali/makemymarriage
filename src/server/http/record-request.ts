import "server-only";
import { z } from "zod";
import { AppError } from "@/server/http/errors";

const revisionHeader = z.string().regex(/^"\d+"$/).transform((value) => Number(value.slice(1, -1)))
  .refine(Number.isSafeInteger);
const expectedUserIdSchema = z.string().regex(/^[a-f0-9]{24}$/);

export function requireDraftOwner(request: Request, userId: string) {
  const expectedUser = expectedUserIdSchema.safeParse(request.headers.get("X-Expected-User-Id"));
  if (!expectedUser.success) {
    throw new AppError("VALIDATION_ERROR", 400, "The expected account ID is missing or invalid.");
  }
  if (expectedUser.data !== userId) {
    throw new AppError("ACCOUNT_CHANGED", 409, "Your account changed. Reload this page under the correct account before starting a new draft.");
  }
}

export function parseRevision(request: Request) {
  const value = request.headers.get("if-match");
  if (value === null) return undefined;
  const parsed = revisionHeader.safeParse(value);
  if (!parsed.success) throw new AppError("VALIDATION_ERROR", 400, "Invalid record revision.");
  return parsed.data;
}

export function parseQuery<T>(request: Request, schema: z.ZodType<T>) {
  const parsed = schema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) throw new AppError("VALIDATION_ERROR", 400, "Invalid query parameters.");
  return parsed.data;
}
