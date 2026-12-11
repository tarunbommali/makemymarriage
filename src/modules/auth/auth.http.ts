import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/server/http/errors";
import { errorResponse } from "@/server/http/responses";
import { requireSameOrigin } from "@/server/http/same-origin";

export const privateResponse = { headers: { "Cache-Control": "no-store" } };

export function authAction() {
  return NextResponse.json({ success: true }, privateResponse);
}

export async function authMutation(request: Request, handler: () => Promise<NextResponse>) {
  try {
    requireSameOrigin(request);
    return await handler();
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}

export async function parseAuthBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  invalidInput?: () => AppError,
) {
  const validationError = () => new AppError("VALIDATION_ERROR", 400, "Check the information you entered.");
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    throw validationError();
  }

  const body: unknown = await request.json().catch(() => { throw validationError(); });
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  if (invalidInput) throw invalidInput();

  const details: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !Object.hasOwn(details, field)) details[field] = issue.message;
  }

  throw new AppError("VALIDATION_ERROR", 400, "Check the information you entered.", details);
}
