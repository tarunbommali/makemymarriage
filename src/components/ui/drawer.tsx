"use client";

import { X } from "lucide-react";
import { useId, type ReactNode, type RefObject } from "react";
import { accountFocus } from "@/components/auth/account-shell";

export const drawerActions = "flex flex-wrap items-center gap-3 border-t border-border pt-4";
export const drawerSecondaryButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-control-border bg-bg-surface px-4 text-sm font-semibold text-primary hover:bg-bg-selected disabled:opacity-60 ${accountFocus}`;

export function Drawer({ dialogRef, title, busy = false, onClose, children }: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  title: string;
  busy?: boolean;
  onClose?: () => void;
  children: ReactNode;
}) {
  const titleId = useId();

  return (
    <dialog
      ref={dialogRef}
      data-drawer=""
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => { if (busy) event.preventDefault(); }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-xl flex-col overflow-hidden bg-bg-surface text-text-primary shadow-xl backdrop:bg-text-primary/45 open:flex sm:border-l sm:border-border"
    >
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-7">
        <h2 id={titleId} className="min-w-0 font-serif text-2xl font-semibold wrap-anywhere text-primary">{title}</h2>
        <button
          type="button"
          disabled={busy}
          aria-label="Close drawer"
          className={`grid size-11 shrink-0 place-items-center rounded-full border border-border text-primary hover:bg-bg-selected disabled:opacity-60 ${accountFocus}`}
          onClick={() => dialogRef.current?.close()}
        >
          <X size={19} aria-hidden="true" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-7 sm:pt-7 sm:pb-7">
        {children}
      </div>
    </dialog>
  );
}
