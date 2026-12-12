import { z } from "zod";
import { createWeddingSchema, updateWeddingSchema } from "@/modules/weddings/wedding.schemas";
import { createWedding, getWeddingAccess, updateWedding } from "@/modules/weddings/wedding.service";
import { requireSession } from "@/server/auth/session";
import { AppError } from "@/server/http/errors";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { dataResponse, errorResponse } from "@/server/http/responses";

const expectedUserIdSchema = z.string().regex(/^[a-f0-9]{24}$/);

function requireExpectedUser(request: Request, userId: string) {
  const expectedUserId = request.headers.get("X-Expected-User-Id");
  if (expectedUserId === null) return;
  if (!expectedUserIdSchema.safeParse(expectedUserId).success) {
    throw new AppError("VALIDATION_ERROR", 400, "The expected account ID is invalid.");
  }
  if (expectedUserId !== userId) {
    throw new AppError("ACCOUNT_CHANGED", 409, "The signed-in account changed.");
  }
}

export async function POST(request: Request) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    requireEmptyQuery(request);
    requireExpectedUser(request, userId.toString());
    const input = await parseJsonBody(request, createWeddingSchema);
    const wedding = await createWedding(input, userId);
    return dataResponse(wedding, { ...privateResponse, status: 201 });
  });
}

const emptyQuery = z.strictObject({});

function requireEmptyQuery(request: Request) {
  if (!emptyQuery.safeParse(Object.fromEntries(new URL(request.url).searchParams)).success) {
    throw new AppError("VALIDATION_ERROR", 400, "This endpoint does not accept query parameters.");
  }
}

export async function PATCH(request: Request) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    requireEmptyQuery(request);
    requireExpectedUser(request, userId.toString());
    const input = await parseJsonBody(request, updateWeddingSchema);
    return dataResponse(await updateWedding(input, userId), privateResponse);
  });
}

export async function GET(request: Request) {
  try {
    const { userId } = await requireSession();
    requireEmptyQuery(request);
    const { wedding } = await getWeddingAccess(userId);
    if (!wedding) throw new AppError("NOT_FOUND", 404, "Wedding workspace not found.");
    return dataResponse(wedding, privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}
