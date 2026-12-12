import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Heart } from "lucide-react";
import { accountLink } from "@/components/auth/account-shell";
import { SessionRecheck } from "@/components/auth/session-recheck";
import { WeddingDetailsForm } from "@/components/workspace/wedding-details-form";
import { getWeddingAccess } from "@/modules/weddings/wedding.service";
import { getSession } from "@/server/auth/session";
import weddingImage from "../../../../../public/images/wedding-preview.webp";

export const metadata = { title: "Create Wedding · Make My Marriage", robots: { index: false } };

export default async function CreateWeddingPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const { wedding, membership } = await getWeddingAccess(session.userId);
  if (wedding) redirect("/app/dashboard");

  return (
    <div className="min-h-dvh bg-bg-canvas">
      <header className="border-b border-border bg-bg-muted">
        <div className="page-shell page-header-space mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3">
          <Link href="/" className={`inline-flex min-h-11 items-center gap-2 font-serif text-lg ${accountLink}`}>
            <Heart size={17} aria-hidden="true" /> Make My Marriage
          </Link>
          <Link href="/account" className={`inline-flex min-h-11 items-center gap-2 text-sm ${accountLink}`}>
            <ArrowLeft size={16} aria-hidden="true" /> Account
          </Link>
        </div>
      </header>
      <main className="page-shell page-section mx-auto grid max-w-7xl items-stretch gap-7 lg:grid-cols-[0.78fr_1.22fr]">
        <div className="relative min-h-48 overflow-hidden rounded-3xl bg-family-quote sm:min-h-60 lg:min-h-full">
          <Image src={weddingImage} alt="" fill sizes="(min-width: 1024px) 40vw, 90vw"
            className="object-cover object-[center_42%] lg:object-[center_48%]" />
        </div>
        <div className="min-w-0 rounded-3xl border border-border bg-bg-surface p-5 sm:p-8 lg:p-9">
          <h1 className="font-serif text-3xl leading-tight font-semibold tracking-tight text-primary sm:text-4xl">
            {membership ? "Wedding workspace unavailable" : "Create your wedding workspace"}
          </h1>
          {membership ? (
            <>
              <SessionRecheck userId={session.user.id} />
              <p className="mt-3 text-sm leading-6 text-text-secondary">
                Your account already has a wedding membership. <Link href="/account" className={accountLink}>Back to account</Link>
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm leading-6 text-text-secondary">Tell us who’s getting married, when, and where.</p>
              <WeddingDetailsForm draftOwnerId={session.user.id} />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
