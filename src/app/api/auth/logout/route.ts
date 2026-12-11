import { authAction, authMutation, privateResponse } from "@/modules/auth/auth.http";
import { deleteSession } from "@/modules/auth/auth.repository";
import { clearSessionCookie, getSession } from "@/server/auth/session";
import { AppError } from "@/server/http/errors";
import { errorResponse } from "@/server/http/responses";

export async function POST(request: Request) {
  return authMutation(request, async () => {
    const session = await getSession();
    if (session) await deleteSession(session.sessionId);
    const response = session
      ? authAction()
      : errorResponse(new AppError("UNAUTHENTICATED", 401, "Log in to continue."), privateResponse);
    clearSessionCookie(response);
    return response;
  });
}
