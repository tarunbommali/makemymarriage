import { ArrowLeft, Mail, Notebook, Phone, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { accountLink } from "@/components/auth/account-shell";
import { GuestActions } from "@/components/guests/guest-actions";
import { GuestInvitationPanel } from "@/components/guests/guest-invitation";
import { getEvents } from "@/modules/events/event.service";
import { getGuest } from "@/modules/guests/guest.service";
import { requireWorkspace } from "@/server/auth/workspace";
import { AppError } from "@/server/http/errors";

export const metadata = { title: "Guest Details · Make My Marriage", robots: { index: false } };

export default async function GuestPage({ params }: { params: Promise<{ guestId: string }> }) {
  const { session, wedding } = await requireWorkspace();
  const guest = await getGuest(session.userId, (await params).guestId).catch((error: unknown) => {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  });
  const ceremonies = (await getEvents(session.userId)).map(({ id, name, startsAt }) => ({ id, name, startsAt }));
  const allowance = new Intl.NumberFormat("en-IN").format(guest.maxGuests);

  return (
    <div className="grid gap-5 sm:gap-7">
      <Link href="/app/guests" className={`inline-flex min-h-11 w-fit items-center gap-2 text-sm ${accountLink}`}>
        <ArrowLeft size={17} aria-hidden="true" /> Back to guests
      </Link>
      <header className="flex min-w-0 flex-wrap items-end justify-between gap-4 rounded-3xl border border-border bg-bg-surface p-5 sm:p-8">
        <div className="min-w-0">
          <h1 className="font-serif text-3xl font-semibold wrap-anywhere text-primary sm:text-4xl">{guest.name}</h1>
          <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-text-secondary">
            <Users size={17} aria-hidden="true" /> Up to {allowance} {guest.maxGuests === 1 ? "guest" : "guests"}
          </p>
        </div>
        <GuestActions guest={guest} draftOwnerId={session.user.id} ceremonyOptions={{ ceremonies, timeZone: wedding.timeZone }} />
      </header>
      <GuestInvitationPanel guest={guest} ceremonies={ceremonies} timeZone={wedding.timeZone}
        weddingTitle={wedding.title || `${wedding.groomName} & ${wedding.brideName}`} />
      <div className="grid gap-4 md:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
          <h2 className="font-serif text-xl font-semibold text-primary">Contact information</h2>
          <dl className="mt-4 grid gap-4 text-sm">
            <div>
              <dt className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><Mail size={15} aria-hidden="true" /> Email</dt>
              <dd className="mt-1 wrap-anywhere">{guest.email || "No email added"}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><Phone size={15} aria-hidden="true" /> Phone</dt>
              <dd className="mt-1 wrap-anywhere">{guest.phone || "No phone added"}</dd>
            </div>
          </dl>
        </section>
        <section className="min-w-0 rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-primary"><Notebook size={19} aria-hidden="true" /> Private notes</h2>
          <p className="mt-4 text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-text-secondary">{guest.notes || "No notes added."}</p>
        </section>
      </div>
    </div>
  );
}
