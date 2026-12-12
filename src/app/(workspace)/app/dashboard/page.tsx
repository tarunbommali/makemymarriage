import { CalendarDays, CheckSquare, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { accountLink } from "@/components/auth/account-shell";
import { getEvents } from "@/modules/events/event.service";
import { getGuestCount } from "@/modules/guests/guest.service";
import { taskSummary } from "@/modules/tasks/task.service";
import { requireWorkspace } from "@/server/auth/workspace";

export const metadata = { title: "Wedding Dashboard · Make My Marriage", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" });

function countdownLabel(weddingDate: string, timeZone: string) {
  const dateParts = new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts();
  const today = (part: Intl.DateTimeFormatPartTypes) => Number(dateParts.find(({ type }) => type === part)?.value);
  const localDay = Date.UTC(today("year"), today("month") - 1, today("day"));
  const days = (new Date(weddingDate).getTime() - localDay) / 86_400_000;

  if (days < 0) return "Wedding date passed";
  if (days === 0) return "It’s your wedding day!";
  return `${days} ${days === 1 ? "day" : "days"} to go`;
}

export default async function WeddingDashboardPage() {
  const { session, wedding } = await requireWorkspace();
  const now = new Date().toISOString();
  const [events, tasks, guestCount] = await Promise.all([
    getEvents(session.userId, { includeArchived: false, from: now }),
    taskSummary(session.userId),
    getGuestCount(session.userId),
  ]);
  const upcoming = events.slice(0, 3);
  const ceremonyTime = new Intl.DateTimeFormat("en-IN", { timeZone: wedding.timeZone, dateStyle: "medium", timeStyle: "short" });
  const title = wedding.title || `${wedding.groomName} & ${wedding.brideName}`;
  const weddingDate = dateFormat.format(new Date(wedding.weddingDate));
  const location = [wedding.location?.city, wedding.location?.state].filter(Boolean).join(", ");

  return (
    <div className="grid gap-6 sm:gap-8">
      <section className="overflow-hidden rounded-3xl bg-primary p-5 text-on-primary sm:p-8 lg:p-10">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <p className="text-sm leading-6 break-words text-on-primary/85">Welcome back, {session.user.name}</p>
            <h1 className="mt-2 font-serif text-3xl leading-tight font-semibold break-words sm:text-5xl">{title}</h1>
          </div>
          <p className="rounded-full bg-bg-selected px-4 py-2 text-sm font-semibold text-primary">
            {countdownLabel(wedding.weddingDate, wedding.timeZone)}
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm leading-6">
          <span className="inline-flex items-center gap-2"><CalendarDays size={17} aria-hidden="true" /><time dateTime={wedding.weddingDate}>{weddingDate}</time></span>
          {location && (
            <span className="inline-flex min-w-0 items-center gap-2">
              <MapPin size={17} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{location}</span>
            </span>
          )}
        </div>
      </section>

      <section id="wedding-details" className="scroll-mt-20 rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
        <h2 className="font-serif text-2xl font-semibold text-primary">Wedding details</h2>
        {wedding.description && <p className="mt-3 text-sm leading-6 break-words whitespace-pre-wrap text-text-secondary">{wedding.description}</p>}
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
          {[
            ["The couple", `${wedding.groomName} & ${wedding.brideName}`],
            ["Wedding date", weddingDate],
            ["Timezone", wedding.timeZone],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0 rounded-xl bg-bg-muted p-3 sm:p-4">
              <dt className="text-xs font-medium text-text-secondary">{label}</dt>
              <dd className="mt-1 font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <section className="min-w-0 rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-primary">
                <CalendarDays size={19} aria-hidden="true" /> Upcoming events
              </h2>
              {upcoming.length ? (
                <ul className="mt-3 divide-y divide-border">
                  {upcoming.map((event) => (
                    <li key={event.id} className="py-2 text-sm">
                      <Link href={`/app/events/${event.id}`} className={`wrap-anywhere ${accountLink}`}>{event.name}</Link>
                      <time dateTime={event.startsAt} className="mt-1 block text-xs text-text-secondary">{ceremonyTime.format(new Date(event.startsAt))}</time>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-sm leading-6 text-text-secondary">No upcoming ceremonies.</p>}
              <Link href="/app/events" className={`mt-2 inline-flex min-h-11 items-center text-sm ${accountLink}`}>View events</Link>
            </section>
            <section className="rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-primary">
                <CheckSquare size={19} aria-hidden="true" /> Task progress
              </h2>
              <p className="mt-3 text-sm leading-6 text-text-secondary">{tasks.total ? `${tasks.completed} of ${tasks.total} tasks complete` : "No planning tasks yet."}</p>
              {tasks.total > 0 && <progress className="mt-2 block h-2 w-full accent-primary" aria-label="Completed tasks" value={tasks.completed} max={tasks.total} />}
              <Link href="/app/tasks" className={`mt-2 inline-flex min-h-11 items-center text-sm ${accountLink}`}>View tasks</Link>
            </section>
            <section className="rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-primary">
                <Users size={19} aria-hidden="true" /> Guest list
              </h2>
              <p className="mt-3 text-sm leading-6 text-text-secondary">
                {guestCount ? `${new Intl.NumberFormat("en-IN").format(guestCount)} ${guestCount === 1 ? "household" : "households"}` : "No guests yet."}
              </p>
              <Link href="/app/guests" className={`mt-2 inline-flex min-h-11 items-center text-sm ${accountLink}`}>View guests</Link>
            </section>
          </div>
    </div>
  );
}
