import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Search, Users } from "lucide-react";
import { accountFocus, accountLink } from "@/components/auth/account-shell";
import { GuestActions } from "@/components/guests/guest-actions";
import { ContactImport } from "@/components/guests/contact-import";
import { RsvpSummary } from "@/components/guests/rsvp-summary";
import { getEvents } from "@/modules/events/event.service";
import { guestListQuery } from "@/modules/guests/guest.schemas";
import { getGuestRsvpSummary, getGuests } from "@/modules/guests/guest.service";
import { requireWorkspace } from "@/server/auth/workspace";

export const metadata = { title: "Guests · Make My Marriage", robots: { index: false } };

export default async function GuestListPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { session, wedding } = await requireWorkspace();
  const { page, search } = await searchParams;
  const query = guestListQuery.parse({
    page: guestListQuery.shape.page.safeParse(page).success ? page : undefined,
    search: guestListQuery.shape.search.safeParse(search).success ? search : undefined,
  });
  const [{ data: guests, pagination }, summary, events] = await Promise.all([
    getGuests(session.userId, query),
    getGuestRsvpSummary(session.userId),
    getEvents(session.userId),
  ]);
  const ceremonies = events.map(({ id, name, startsAt }) => ({ id, name, startsAt }));
  const numbers = new Intl.NumberFormat("en-IN");
  const total = `${numbers.format(pagination.total)} ${pagination.total === 1 ? "guest entry" : "guest entries"}`;

  function pageLink(page: number) {
    const params = new URLSearchParams({ page: String(page) });
    if (query.search) params.set("search", query.search);
    return `/app/guests?${params}`;
  }

  const lastPage = Math.max(1, pagination.totalPages);
  if (query.page > lastPage) redirect(pageLink(lastPage));

  return (
    <div className="grid gap-5 sm:gap-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-primary sm:text-4xl">Guests</h1>
          <p className="mt-2 text-sm leading-6 text-text-secondary">Manage guest details, ceremony invitations, and RSVPs.</p>
        </div>
        <div key={session.user.id} className="flex flex-wrap items-start gap-2">
          <GuestActions draftOwnerId={session.user.id} ceremonyOptions={{ ceremonies, timeZone: wedding.timeZone }} />
          <ContactImport draftOwnerId={session.user.id} />
        </div>
      </header>

      <RsvpSummary summary={summary} />

      <form action="/app/guests" method="get" className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-bg-surface p-3 sm:p-4">
        <label htmlFor="guest-search" className="sr-only">Search guests</label>
        <div className="relative min-w-[12rem] flex-1">
          <Search size={17} aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 text-text-secondary" />
          <input id="guest-search" name="search" type="search" defaultValue={query.search} maxLength={160}
            placeholder="Search by name, email, or phone" className="min-h-11 w-full rounded-xl border border-control-border bg-bg-surface py-2 pr-3 pl-9 text-base focus:outline-2 focus:outline-primary" />
        </div>
        <button className={`min-h-11 rounded-xl border border-control-border px-4 text-sm font-semibold text-primary hover:bg-bg-selected ${accountFocus}`}>Search</button>
        {query.search && <Link href="/app/guests" className={`inline-flex min-h-11 items-center px-2 text-sm ${accountLink}`}>Clear search</Link>}
      </form>

      <section aria-labelledby="guest-list-title" className="min-w-0 overflow-hidden rounded-2xl border border-border bg-bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-4 sm:px-6">
          <h2 id="guest-list-title" className="font-serif text-xl font-semibold text-primary">{query.search ? "Search results" : "Guest list"}</h2>
          <p className="text-sm text-text-secondary">{total}</p>
        </div>
        {guests.length ? (
          <ul className="divide-y divide-border">
            {guests.map((guest) => {
              const assignedIds = new Set(guest.invitedEventIds);
              const assignedCeremonies = ceremonies.filter(({ id }) => assignedIds.has(id));

              return (
                <li key={guest.id}>
                  <Link href={`/app/guests/${guest.id}`} className={`grid min-h-16 min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 hover:bg-bg-muted focus-visible:outline-offset-[-3px] sm:grid-cols-[auto_minmax(0,1.25fr)_minmax(0,1fr)_auto_auto] sm:gap-5 sm:px-6 ${accountFocus}`}>
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-bg-selected font-semibold text-primary">{Array.from(guest.name)[0]?.toUpperCase()}</span>
                    <div className="min-w-0">
                      <h3 className="font-semibold wrap-anywhere text-primary">{guest.name}</h3>
                      <p className="mt-1 text-xs wrap-anywhere text-text-secondary sm:hidden">{guest.email || guest.phone || "No contact details"}</p>
                      {assignedCeremonies.length ? (
                        <ul aria-label="Assigned ceremonies" className="mt-2 flex flex-wrap gap-1.5">
                          {assignedCeremonies.map(({ id, name }) => (
                            <li key={id} className="max-w-full rounded-full bg-bg-selected px-2.5 py-1 text-xs font-medium wrap-anywhere text-primary">{name}</li>
                          ))}
                        </ul>
                      ) : <p className="mt-1 text-xs text-text-secondary">No ceremonies assigned</p>}
                    </div>
                    <div className="hidden min-w-0 text-sm text-text-secondary sm:block">
                      {guest.email && <p className="wrap-anywhere">{guest.email}</p>}
                      {guest.phone && <p className="wrap-anywhere">{guest.phone}</p>}
                      {!guest.email && !guest.phone && <p>No contact details</p>}
                    </div>
                    <div className="flex items-center gap-2 sm:contents">
                      <span className="rounded-full bg-bg-selected px-2.5 py-1.5 text-center text-xs font-semibold text-primary">
                        {numbers.format(guest.maxGuests)} {guest.maxGuests === 1 ? "guest" : "guests"}
                      </span>
                      <ArrowUpRight size={16} className="shrink-0 text-primary" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-5 py-10 text-center">
            <Users size={26} className="mx-auto text-primary" aria-hidden="true" />
            <h3 className="mt-3 font-serif text-xl font-semibold text-primary">{query.search ? "No matching guests" : "No guests yet"}</h3>
            <p className="mt-2 text-sm text-text-secondary">{query.search ? "Try another name, email, or phone number." : "Add a person or family to start your guest list."}</p>
          </div>
        )}
      </section>

      {(pagination.totalPages > 1 || query.page > 1) && (
        <nav aria-label="Guest list pages" className="flex items-center justify-between gap-3 text-sm text-text-secondary">
          {query.page > 1 ? <Link href={pageLink(query.page - 1)} className={`inline-flex min-h-11 items-center ${accountLink}`}>Previous</Link> : <span />}
          <span className="text-center">Page {numbers.format(query.page)}{pagination.totalPages > 0 && ` of ${numbers.format(pagination.totalPages)}`}</span>
          {query.page < pagination.totalPages ? <Link href={pageLink(query.page + 1)} className={`inline-flex min-h-11 items-center ${accountLink}`}>Next</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
