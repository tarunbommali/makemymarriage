import { ArrowLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { accountLink } from "@/components/auth/account-shell";

export function ComingSoon({ title, description, icon: Icon }: {
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <section className="mx-auto grid max-w-xl justify-items-center gap-4 rounded-3xl border border-border bg-bg-surface px-5 py-10 text-center sm:px-10 sm:py-14">
      <span className="grid size-12 place-items-center rounded-2xl bg-bg-selected text-primary">
        <Icon size={22} aria-hidden="true" />
      </span>
      <div>
        <h1 className="font-serif text-3xl font-semibold text-primary sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm font-semibold text-primary">Coming soon</p>
      </div>
      <p className="max-w-sm text-sm leading-6 text-text-secondary">{description}</p>
      <Link href="/app/dashboard" className={`inline-flex min-h-11 items-center gap-2 text-sm ${accountLink}`}>
        <ArrowLeft size={16} aria-hidden="true" /> Back to dashboard
      </Link>
    </section>
  );
}
