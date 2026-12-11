import "server-only";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { getServerEnv } from "@/server/env";

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  await sendTransactionalEmail({
    to,
    link: resetUrl,
    subject: "Reset your Make My Marriage password",
    text: `Reset your password using this link: ${resetUrl}\n\nIf you didn't request this, you can ignore this email.`,
    kind: "password-reset",
  });
}

export async function sendMemberInvitationEmail(to: string, inviteUrl: string, couple: string, role: string) {
  await sendTransactionalEmail({
    to,
    link: inviteUrl,
    subject: "You’re invited to help plan a wedding",
    text: `Join ${couple}’s wedding workspace as a ${role}: ${inviteUrl}\n\nUse this email address to sign in or create an account. This invitation expires in seven days.`,
    kind: "member-invitation",
  });
}

async function sendTransactionalEmail({ to, link, subject, text, kind }: {
  to: string; link: string; subject: string; text: string; kind: "password-reset" | "member-invitation";
}) {
  if (!process.env.RESEND_API_KEY?.trim() && process.env.NODE_ENV === "development") {
    const url = new URL(link);
    const recipient = to.toLowerCase();
    if (recipient.endsWith("@example.test") &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
      const outbox = join(process.platform === "win32" ? tmpdir() : homedir(), ".make-my-marriage", "qa-mail");
      await mkdir(outbox, { recursive: true, mode: 0o700 });
      const keyParts = [url.origin, recipient];
      if (kind === "member-invitation") keyParts.push(kind);
      const key = createHash("sha256").update(JSON.stringify(keyParts)).digest("hex");
      await writeFile(join(outbox, key + ".txt"), link, { mode: 0o600 });
      return;
    }
    if (kind === "member-invitation") throw new Error("Invitation email delivery is unavailable.");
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
      subject,
      text,
    }),
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) throw new Error("Email delivery failed.");
}
