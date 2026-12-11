import { signup } from "@/modules/auth/auth.service";
import { signupSchema } from "@/modules/auth/auth.schemas";
import { authMutation, parseAuthBody, privateResponse } from "@/modules/auth/auth.http";
import { setSessionCookie } from "@/server/auth/session";
import { dataResponse } from "@/server/http/responses";
import { authClientKey } from "@/server/rate-limit";

export async function POST(request: Request) {
  return authMutation(request, async () => {
    const input = await parseAuthBody(request, signupSchema);
    const { user, hasWedding, token, expiresAt } = await signup(input, authClientKey(request));
    const response = dataResponse({ user, hasWedding }, { ...privateResponse, status: 201 });
    setSessionCookie(response, token, expiresAt);
    return response;
  });
}
