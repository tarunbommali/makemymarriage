import "server-only";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { getServerEnv } from "@/server/env";

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  if (!process.env.RESEND_API_KEY?.trim() && process.env.NODE_ENV === "development") {
    const url = new URL(resetUrl);
    const recipient = to.toLowerCase();
    if (recipient.endsWith("@example.test") &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
      const outbox = join(process.platform === "win32" ? tmpdir() : homedir(), ".make-my-marriage", "qa-mail");
      await mkdir(outbox, { recursive: true, mode: 0o700 });
      const key = createHash("sha256").update(JSON.stringify([url.origin, recipient])).digest("hex");
      await writeFile(join(outbox, key + ".txt"), resetUrl, { mode: 0o600 });
      return;
    }
    console.info("Password-reset email skipped because Resend is not configured in development.");
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getServerEnv("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: getServerEnv("EMAIL_FROM"),
      to: [to],
      subject: "Reset your Make My Marriage password",
      text: `Reset your password using this link: ${resetUrl}\n\nIf you didn't request this, you can ignore this email.`,
    }),
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) throw new Error("Password-reset email delivery failed.");
}
