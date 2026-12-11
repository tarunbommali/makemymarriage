import { z } from "zod";
import { createWeddingSchema } from "@/modules/weddings/wedding.schemas";
import { createWedding, getWeddingAccess } from "@/modules/weddings/wedding.service";
import { requireSession } from "@/server/auth/session";
import { AppError } from "@/server/http/errors";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { dataResponse, errorResponse } from "@/server/http/responses";

export async function POST(request: Request) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    const input = await parseJsonBody(request, createWeddingSchema);
    const wedding = await createWedding(input, userId);
    return dataResponse(wedding, { ...privateResponse, status: 201 });
  });
}

const emptyQuery = z.strictObject({});

export async function GET(request: Request) {
  try {
    const { userId } = await requireSession();
    const query = Object.fromEntries(new URL(request.url).searchParams);
    if (!emptyQuery.safeParse(query).success) {
      throw new AppError("VALIDATION_ERROR", 400, "This endpoint does not accept query parameters.");
    }
    const { wedding } = await getWeddingAccess(userId);
    if (!wedding) throw new AppError("NOT_FOUND", 404, "Wedding workspace not found.");
    return dataResponse(wedding, privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}
