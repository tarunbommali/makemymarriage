import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { z } from "zod";
import { accountFocus } from "@/components/auth/account-shell";
import { EventEditor } from "@/components/events/event-editor";
import { eventTypes } from "@/modules/events/event.schemas";
import { getEvents } from "@/modules/events/event.service";
import { requireWorkspace } from "@/server/auth/workspace";

export const metadata = { title: "Events · Make My Marriage", robots: { index: false } };

const views = [
  ["all", "All events"], ["upcoming", "Upcoming"], ["past", "Past"], ["archived", "Archived"],
] as const;
const viewSchema = z.enum(["all", "upcoming", "past", "archived"]);

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const { session, wedding } = await requireWorkspace();
  const { view: requested } = await searchParams;
  const view = viewSchema.safeParse(requested).data ?? "all";
  const events = await getEvents(session.userId, { includeArchived: view === "archived" });
  const now = new Date().getTime();
  const results = events.filter((event) => {
    if (view === "archived") return event.archivedAt;
    if (view === "all") return true;
    const upcoming = Date.parse(event.endsAt ?? event.startsAt) >= now;
    return view === "upcoming" ? upcoming : !upcoming;
  });
  const schedule = new Intl.DateTimeFormat("en-IN", {
    timeZone: wedding.timeZone, weekday: "short", day: "numeric", month: "short",
    year: "numeric", hour: "numeric", minute: "2-digit",
  });
  const dateBadge = new Intl.DateTimeFormat("en-IN", { timeZone: wedding.timeZone, day: "2-digit", month: "short" });

  return (
    <div className="grid gap-6 sm:gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-primary sm:text-4xl">Events &amp; ceremonies</h1>
          <p className="mt-2 text-sm text-text-secondary">Plan your wedding schedule in {wedding.timeZone}.</p>
        </div>
        <EventEditor key={session.user.id} draftOwnerId={session.user.id} timeZone={wedding.timeZone} />
      </header>
      <nav aria-label="Filter events" className="flex flex-wrap gap-2">
        {views.map(([key, label]) => (
          <Link key={key} href={key === "all" ? "/app/events" : `/app/events?view=${key}`}
            aria-current={key === view ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold hover:bg-bg-selected ${accountFocus} ${key === view ? "border-primary bg-bg-selected text-primary" : "border-border bg-bg-surface text-text-secondary"}`}>
            {label}
          </Link>
        ))}
      </nav>

      {results.length ? (
        <ul className="grid gap-3">
          {results.map((event) => (
            <li key={event.id} className="min-w-0">
              <Link href={`/app/events/${event.id}`} className={`flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-bg-surface p-4 transition-colors hover:border-control-border sm:gap-5 sm:p-5 ${accountFocus}`}>
                <span className="grid min-h-14 w-16 shrink-0 place-items-center rounded-xl bg-bg-selected p-2 text-center text-sm font-semibold text-primary">
                  {dateBadge.format(new Date(event.startsAt))}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-text-secondary">{event.archivedAt ? "Archived" : eventTypes[event.type]}</p>
                  <h2 className="mt-1 font-serif text-xl font-semibold [overflow-wrap:anywhere] text-primary sm:text-2xl">{event.name}</h2>
                  <p className="mt-2 text-sm text-text-secondary"><time dateTime={event.startsAt}>{schedule.format(new Date(event.startsAt))}</time></p>
                  {event.venueName && <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary"><MapPin size={15} className="shrink-0" aria-hidden="true" /><span className="[overflow-wrap:anywhere]">{event.venueName}</span></p>}
                  {event.dressCode && <p className="mt-2 text-xs [overflow-wrap:anywhere] text-text-secondary">Dress code · {event.dressCode}</p>}
                </div>
                <ArrowUpRight size={19} className="shrink-0 text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className="rounded-2xl border border-border bg-bg-surface px-6 py-10 text-center">
          <CalendarDays size={26} className="mx-auto text-primary" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-2xl font-semibold text-primary">
            {view === "all" ? "No events yet" : `No ${view} events`}
          </h2>
          {view === "all" && <p className="mt-2 text-sm text-text-secondary">Add your first ceremony to start the schedule.</p>}
        </section>
      )}
    </div>
  );
}
