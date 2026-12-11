import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, CheckSquare, Heart, LayoutDashboard, MapPin, UserRound } from "lucide-react";
import { accountLink } from "@/components/auth/account-shell";
import { getWeddingAccess } from "@/modules/weddings/wedding.service";
import { getSession } from "@/server/auth/session";

export const metadata = { title: "Wedding Dashboard · Make My Marriage", robots: { index: false } };

const nav = [
  { label: "Dashboard", href: "/app/dashboard", icon: LayoutDashboard },
  { label: "Wedding details", href: "#wedding-details", icon: CalendarDays },
  { label: "Account", href: "/account", icon: UserRound },
];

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
  const session = await getSession();
  if (!session) redirect("/login");
  const { wedding, membership } = await getWeddingAccess(session.userId);
  if (!wedding || !membership) redirect("/onboarding/create-wedding");

  const title = wedding.title || `${wedding.groomName} & ${wedding.brideName}`;
  const weddingDate = dateFormat.format(new Date(wedding.weddingDate));
  const location = [wedding.location?.city, wedding.location?.state].filter(Boolean).join(", ");
  const role = membership.role === "ADMIN" ? "Admin" : "Manager";

  return (
    <div className="grid min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="hidden border-r border-border bg-bg-muted px-4 pt-7 lg:block">
        <div className="sticky top-7">
          <Link href="/" className={`flex min-h-11 items-center gap-2 px-2 font-serif text-lg ${accountLink}`}>
            <Heart size={18} aria-hidden="true" /> Make My Marriage
          </Link>
          <nav aria-label="Wedding workspace" className="mt-7 grid gap-1.5">
            {nav.map(({ label, href, icon: Icon }, index) => (
              <Link key={href} href={href} aria-current={index === 0 ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm hover:bg-bg-selected focus-visible:outline-2 focus-visible:outline-primary ${index === 0 ? "bg-bg-selected font-semibold text-primary" : "text-text-secondary"}`}>
                <Icon size={18} aria-hidden="true" /> {label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-10 border-b border-border bg-bg-muted">
          <div className="page-shell mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3">
            <Link href="/" className={`flex min-h-11 items-center gap-2 font-serif text-base lg:hidden ${accountLink}`}>
              <Heart size={16} aria-hidden="true" /> Make My Marriage
            </Link>
            <span className="hidden text-sm font-semibold lg:inline">Dashboard</span>
            <span className="rounded-full bg-bg-selected px-3 py-1 text-xs font-semibold text-primary">{role}</span>
          </div>
        </header>

        <main className="page-shell mx-auto grid max-w-7xl gap-6 pt-6 pb-28 sm:gap-8 sm:pt-8 lg:pb-12">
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

          <div className="grid gap-4 md:grid-cols-2">
            {[
              { title: "Upcoming events", empty: "No ceremonies on the calendar yet.", icon: CalendarDays },
              { title: "Task progress", empty: "No planning tasks yet.", icon: CheckSquare },
            ].map(({ title, empty, icon: Icon }) => (
              <section key={title} className="rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
                <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-primary">
                  <Icon size={19} aria-hidden="true" /> {title}
                </h2>
                <p className="mt-3 text-sm leading-6 text-text-secondary">{empty}</p>
              </section>
            ))}
          </div>
        </main>

        <nav aria-label="Wedding workspace" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-border bg-bg-surface px-2 pt-1 pb-[max(.25rem,env(safe-area-inset-bottom))] lg:hidden">
          {nav.map(({ label, href, icon: Icon }, index) => (
            <Link key={href} href={href} aria-current={index === 0 ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 text-center text-xs focus-visible:outline-2 focus-visible:outline-primary ${index === 0 ? "font-semibold text-primary" : "text-text-secondary"}`}>
              <Icon size={18} aria-hidden="true" /> {label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
