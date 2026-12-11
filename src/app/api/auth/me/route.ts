import { privateResponse } from "@/modules/auth/auth.http";
import { getWeddingContext } from "@/modules/auth/auth.repository";
import { requireSession } from "@/server/auth/session";
import { dataResponse, errorResponse } from "@/server/http/responses";

export async function GET() {
  try {
    const { user, userId } = await requireSession();
    const weddingContext = await getWeddingContext(userId);
    return dataResponse({ user, ...weddingContext }, privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}
