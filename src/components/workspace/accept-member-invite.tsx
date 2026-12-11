"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { accountButton } from "@/components/auth/account-shell";

export function AcceptMemberInvite({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function accept() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/member-invitations/${token}/accept`, { method: "POST" });
      if (response.ok) {
        router.replace("/app/dashboard");
        return;
      }

      const body = await response.json().catch(() => null);
      setError(body?.error?.message ?? "We couldn’t accept the invitation. Please try again.");
    } catch {
      setError("We couldn’t reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-3">
      {error && <p role="alert" className="rounded-xl border border-border bg-bg-muted p-3 text-sm text-primary">{error}</p>}
      <button type="button" onClick={accept} disabled={busy} className={accountButton}>
        {busy ? "Joining the wedding…" : "Accept invitation"}
      </button>
    </div>
  );
}
