import { after } from "next/server";
import { authAction, authMutation, parseAuthBody } from "@/modules/auth/auth.http";
import { forgotPasswordSchema } from "@/modules/auth/auth.schemas";
import { sendPasswordReset } from "@/modules/auth/auth.service";
import { authClientKey, consumeAuthClientRateLimit, consumeRateLimit } from "@/server/rate-limit";

export async function POST(request: Request) {
  return authMutation(request, async () => {
    const { email } = await parseAuthBody(request, forgotPasswordSchema);
    await consumeAuthClientRateLimit("forgot", authClientKey(request), 30);
    await consumeRateLimit("forgot:email", email.toLowerCase(), 5);

    after(async () => {
      try {
        await sendPasswordReset(email);
      } catch {
        console.error("Unable to send a password-reset email.");
      }
    });

    return authAction();
  });
}
