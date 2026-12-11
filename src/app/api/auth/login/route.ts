import { invalidCredentials, login } from "@/modules/auth/auth.service";
import { loginSchema } from "@/modules/auth/auth.schemas";
import { authMutation, parseAuthBody, privateResponse } from "@/modules/auth/auth.http";
import { setSessionCookie } from "@/server/auth/session";
import { dataResponse } from "@/server/http/responses";
import { authClientKey } from "@/server/rate-limit";

export async function POST(request: Request) {
  return authMutation(request, async () => {
    const input = await parseAuthBody(request, loginSchema, invalidCredentials);
    const { user, hasWedding, token, expiresAt } = await login(input, authClientKey(request));
    const response = dataResponse({ user, hasWedding }, privateResponse);
    setSessionCookie(response, token, expiresAt);
    return response;
  });
}
