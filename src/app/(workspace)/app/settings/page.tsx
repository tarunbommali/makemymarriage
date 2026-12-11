import Link from "next/link";
import { ArrowLeft, Link2, Users } from "lucide-react";
import { accountLink } from "@/components/auth/account-shell";
import { WeddingDetailsForm } from "@/components/workspace/wedding-details-form";
import { requireWorkspace } from "@/server/auth/workspace";

export const metadata = { title: "Wedding Settings · Make My Marriage", robots: { index: false } };

export default async function WeddingSettingsPage() {
  const { wedding, membership } = await requireWorkspace();

  return (
    <div className="grid gap-6 sm:gap-8">
      <div>
        <Link href="/app/dashboard" className={`mb-3 inline-flex min-h-11 items-center gap-2 text-sm ${accountLink}`}>
          <ArrowLeft size={16} aria-hidden="true" /> Back to dashboard
        </Link>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-primary sm:text-4xl">Wedding Settings</h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">Update the wedding details your planning team sees on the dashboard.</p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="min-w-0 rounded-2xl border border-border bg-bg-surface p-5 sm:p-7" aria-labelledby="settings-details">
          <h2 id="settings-details" className="font-serif text-xl font-semibold text-primary">Wedding details</h2>
          <WeddingDetailsForm initial={{
            groomName: wedding.groomName,
            brideName: wedding.brideName,
            title: wedding.title ?? "",
            description: wedding.description ?? "",
            weddingDate: wedding.weddingDate,
            timeZone: wedding.timeZone,
            "location.city": wedding.location?.city ?? "",
            "location.state": wedding.location?.state ?? "",
          }} />
        </section>

        <div className="grid gap-4">
          <section className="min-w-0 rounded-2xl border border-border bg-bg-surface p-5 sm:p-6" aria-labelledby="website-address">
            <h2 id="website-address" className="flex items-center gap-2 font-serif text-xl font-semibold text-primary">
              <Link2 size={18} aria-hidden="true" /> Wedding website address
            </h2>
            <p className="mt-2 text-sm leading-6 text-text-secondary">This address stays the same when you edit your wedding details.</p>
            <code className="mt-3 block rounded-lg bg-bg-muted p-3 text-sm break-all">/w/{wedding.website?.slug}</code>
          </section>
          {membership.role === "ADMIN" && (
            <Link href="/app/settings/members" className={`flex min-h-11 items-center gap-2 rounded-xl border border-border bg-bg-surface px-5 py-3 text-sm ${accountLink}`}>
              <Users size={18} aria-hidden="true" /> Manage wedding members
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
