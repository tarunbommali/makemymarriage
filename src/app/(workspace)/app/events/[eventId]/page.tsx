import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CheckSquare, ExternalLink, MapPin, Shirt } from "lucide-react";
import { accountLink } from "@/components/auth/account-shell";
import { ArchiveEventButton } from "@/components/events/archive-event-button";
import { EventEditor } from "@/components/events/event-editor";
import { eventTypes } from "@/modules/events/event.schemas";
import { getEvent } from "@/modules/events/event.service";
import { requireWorkspace } from "@/server/auth/workspace";
import { AppError } from "@/server/http/errors";

export const metadata = { title: "Wedding Event · Make My Marriage", robots: { index: false } };

export default async function EventPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { session, wedding } = await requireWorkspace();
  const { eventId } = await params;
  const event = await getEvent(session.userId, eventId).catch((error: unknown) => {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  });
  const schedule = new Intl.DateTimeFormat("en-IN", {
    timeZone: wedding.timeZone, dateStyle: "long", timeStyle: "short",
  });

  return (
    <div className="grid gap-5 sm:gap-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href={event.archivedAt ? "/app/events?view=archived" : "/app/events"} className={`inline-flex min-h-11 items-center gap-2 text-sm ${accountLink}`}>
          <ArrowLeft size={17} aria-hidden="true" /> Back to events
        </Link>
        {!event.archivedAt && (
          <div className="flex flex-wrap gap-2">
            <EventEditor event={event} draftOwnerId={session.user.id} timeZone={wedding.timeZone} />
            <ArchiveEventButton id={event.id} revision={event.revision} name={event.name} />
          </div>
        )}
      </header>
      <section className="min-w-0 rounded-3xl bg-primary p-5 text-on-primary sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-bg-selected px-3 py-1 text-xs font-semibold text-primary">{eventTypes[event.type]}</span>
          {event.archivedAt && <span className="rounded-full border border-on-primary/60 px-3 py-1 text-xs font-semibold">Archived</span>}
        </div>
        <h1 className="mt-4 font-serif text-3xl font-semibold wrap-anywhere sm:text-5xl">{event.name}</h1>
        {event.venueName && <p className="mt-3 flex items-center gap-2 text-sm text-on-primary/90"><MapPin size={17} className="shrink-0" aria-hidden="true" /><span className="wrap-anywhere">{event.venueName}</span></p>}
      </section>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-primary"><CalendarDays size={19} aria-hidden="true" /> Schedule</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div><dt className="text-xs font-semibold text-text-secondary">Start</dt><dd className="mt-1"><time dateTime={event.startsAt}>{schedule.format(new Date(event.startsAt))}</time></dd></div>
            {event.endsAt && <div><dt className="text-xs font-semibold text-text-secondary">End</dt><dd className="mt-1"><time dateTime={event.endsAt}>{schedule.format(new Date(event.endsAt))}</time></dd></div>}
            <div><dt className="text-xs font-semibold text-text-secondary">Timezone</dt><dd className="mt-1 wrap-anywhere">{wedding.timeZone}</dd></div>
          </dl>
        </section>
        {(event.venueName || event.address || event.mapUrl || event.dressCode) && (
          <section className="min-w-0 rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-primary"><MapPin size={19} aria-hidden="true" /> Venue &amp; dress code</h2>
            {event.venueName && <p className="mt-4 text-sm font-semibold wrap-anywhere">{event.venueName}</p>}
            {event.address && <p className="mt-2 text-sm wrap-anywhere whitespace-pre-wrap text-text-secondary">{event.address}</p>}
            {event.mapUrl && <a href={event.mapUrl} target="_blank" rel="noreferrer" className={`mt-1 inline-flex min-h-11 items-center gap-2 text-sm ${accountLink}`}>Open map <ExternalLink size={15} aria-hidden="true" /></a>}
            {event.dressCode && <p className="mt-3 flex items-start gap-2 text-sm"><Shirt size={17} className="shrink-0 text-primary" aria-hidden="true" /><span className="wrap-anywhere">{event.dressCode}</span></p>}
          </section>
        )}
      </div>
      {event.description && (
        <section className="rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
          <h2 className="font-serif text-xl font-semibold text-primary">About this event</h2>
          <p className="mt-3 text-sm leading-7 wrap-anywhere whitespace-pre-wrap text-text-secondary">{event.description}</p>
        </section>
      )}
      <Link href={`/app/tasks?eventId=${event.id}`} className={`flex min-h-11 items-center gap-2 rounded-xl border border-border bg-bg-surface px-5 py-3 text-sm ${accountLink}`}>
        <CheckSquare size={19} aria-hidden="true" /> View tasks for this event
      </Link>
    </div>
  );
}
