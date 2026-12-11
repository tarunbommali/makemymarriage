import { authAction, authMutation, parseAuthBody } from "@/modules/auth/auth.http";
import { resetPasswordSchema } from "@/modules/auth/auth.schemas";
import { resetPassword } from "@/modules/auth/auth.service";
import { authClientKey } from "@/server/rate-limit";

export async function POST(request: Request) {
  return authMutation(request, async () => {
    const input = await parseAuthBody(request, resetPasswordSchema);
    await resetPassword(input, authClientKey(request));
    return authAction();
  });
}
