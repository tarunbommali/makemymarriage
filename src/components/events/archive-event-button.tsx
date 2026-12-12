"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive } from "lucide-react";
import { accountButton, accountLink } from "@/components/auth/account-shell";
import { Drawer, drawerActions, drawerSecondaryButton } from "@/components/ui/drawer";

export function ArchiveEventButton({ id, revision, name }: { id: string; revision: number; name: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function archive() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/events/${id}`, { method: "DELETE", headers: { "If-Match": `"${revision}"` } });
      if (response.ok) {
        dialog.current?.close();
        router.refresh();
        return;
      }
      const output = await response.json().catch(() => null);
      setError(output?.error?.message ?? "The event couldn’t be archived. Please try again.");
    } catch {
      setError("We couldn’t reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" ref={trigger} className={`inline-flex min-h-11 items-center gap-2 px-3 text-sm ${accountLink}`}
        onClick={() => { setError(""); dialog.current?.showModal(); }}>
        <Archive size={16} aria-hidden="true" /> Archive
      </button>
      <Drawer dialogRef={dialog} title="Archive this event?" busy={busy} onClose={() => trigger.current?.focus()}>
        <div className="grid gap-4">
          <p className="text-sm leading-6 wrap-anywhere text-text-secondary">{name} will move to Archived and remain available to view.</p>
          {error && <p role="alert" className="text-sm text-primary">{error}</p>}
          <div className={drawerActions}>
            <button type="button" disabled={busy} className={accountButton} onClick={() => void archive()}>
              {busy ? "Archiving…" : "Archive event"}
            </button>
            <button type="button" disabled={busy} className={drawerSecondaryButton} onClick={() => dialog.current?.close()} autoFocus>Cancel</button>
          </div>
        </div>
      </Drawer>
    </>
  );
}
