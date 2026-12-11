import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Heart } from "lucide-react";

export const accountFocus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
export const accountLink = `rounded-sm font-semibold text-primary underline-offset-4 hover:underline ${accountFocus}`;
export const accountButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-70 ${accountFocus}`;

export function AccountShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-[radial-gradient(ellipse_at_top,var(--btn-soft-bg),transparent_70%)]">
      <header className="border-b border-border bg-bg-muted">
        <div className="page-shell page-header-space flex min-h-17 flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <Link href="/" className={`inline-flex min-h-11 items-center gap-2 rounded-sm font-serif text-lg font-semibold text-primary ${accountFocus}`}>
            <Heart className="size-4" aria-hidden="true" />
            Make My Marriage
          </Link>
          <Link href="/" className={`inline-flex min-h-11 items-center gap-1.5 text-sm ${accountLink}`}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Home
          </Link>
        </div>
      </header>
      <main className="page-shell page-narrow page-section grid grow items-center">
        <div className="mx-auto w-full max-w-[26.25rem] rounded-3xl border border-border bg-bg-surface p-5 shadow-sm min-[400px]:p-7 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
