import Image from "next/image";
import Link from "next/link";
import qrcode from "qrcode-generator";
import {
  ArrowDown, ArrowUp, CalendarCheck, CalendarDays, Check, ChevronDown, Circle,
  Download, Heart, Images, IndianRupee, MapPin,
  Play, Store, Users,
} from "lucide-react";
import { DemoCountdown, RsvpPreview, ThemeCard } from "@/components/home/landing-interactions";
import { showcaseCouple, themeShowcase, weddingThemes } from "@/config/themes";
import { getSession } from "@/server/auth/session";
import sangeetPhoto from "../../public/images/sangeet-preview.webp";
import weddingPhoto from "../../public/images/wedding-preview.webp";

const navigation = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Themes", href: "#themes" },
];

const legalNavigation = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Service", href: "/terms-of-service" },
  { label: "Contact Support", href: "/support" },
];


const metrics = [
  { label: "Events", value: "5", context: "Roka to reception" },
  { label: "Tasks completed", value: "32 / 48", context: "16 still to do" },
  { label: "Guests invited", value: "342", context: "287 confirmed" },
  { label: "Total expenses", value: "₹12,45,000", context: "8 vendors tracked" },
];

const weddingDate = "2027-02-20";
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const ceremonies = [
  { name: "Roka", date: "2027-01-16", venue: "The family home", guests: 46 },
  { name: "Mehendi", date: "2027-02-18", venue: "The Courtyard", guests: 95, dress: "Marigold & garden colours" },
  { name: "Sangeet", date: "2027-02-19", venue: "The Lake Terrace", guests: 180, dress: "Festive Indian wear" },
  { name: "Wedding", date: weddingDate, time: "10 AM", venue: "The Palace Lawn", guests: 240, dress: "Traditional Indian wear" },
  { name: "Reception", date: weddingDate, time: "7 PM", venue: "The Grand Ballroom", guests: 287 },
];

function venueQrImages(origin: string) {
  const qr = qrcode(0, "M");
  qr.addData(new URL("/#photo-sharing", origin).href);
  qr.make();

  const quietZone = 4;
  const graphic = qr.createSvgTag({ cellSize: 1, margin: quietZone });
  const printScale = 360 / (qr.getModuleCount() + 2 * quietZone);
  const printCard = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
    <rect width="600" height="800" fill="#f6efe9"/>
    <rect x="28" y="28" width="544" height="744" rx="28" fill="none" stroke="#e4d8cf" stroke-width="3"/>
    <text x="300" y="175" text-anchor="middle" font-family="Georgia,serif" font-size="43" fill="#671e35">Share the memories</text>
    <g transform="translate(120 230) scale(${printScale})">${graphic}</g>
    <text x="300" y="654" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#671e35">Scan for the photo-sharing preview</text>
  </svg>`;

  return {
    preview: `data:image/svg+xml,${encodeURIComponent(graphic)}`,
    download: `data:image/svg+xml,${encodeURIComponent(printCard)}`,
  };
}

const invitationEvents = ceremonies.slice(1, 4);

const tasks = [
  { title: "Confirm the Mehendi flowers", owner: "Rajesh Sharma", initials: "RS", color: "bg-bg-selected text-primary", done: false },
  { title: "Send Sangeet reminders", owner: "Ananya Sharma", initials: "AS", color: "bg-avatar-sand text-avatar-umber", done: false },
  { title: "Pay the caterer’s advance", owner: "Meera Sharma", initials: "MS", color: "bg-avatar-sage text-avatar-forest", done: true },
];

const features = [
  { icon: CalendarCheck, label: "Events & tasks", title: "Every detail, in its place", copy: "Organize venues, dates and dress codes, then assign each task to the right person." },
  { icon: Users, label: "Guests & invitations", title: "Your guests, thoughtfully invited", copy: "Send personal invitations and collect a separate headcount for each ceremony." },
  { icon: IndianRupee, label: "Expenses", title: "Know what you’ve spent", copy: "Record wedding expenses and see your running total in rupees." },
  { icon: Store, label: "Vendors", title: "Your wedding team, on hand", copy: "Keep vendor contacts, agreed costs, payments, and balances together." },
  { icon: Images, label: "Photo gallery", title: "Memories from every angle", copy: "Collect guest uploads in private albums organized by ceremony." },
  { icon: Play, label: "Website & livestream", title: "Bring loved ones closer", copy: "Share your wedding website and stream the ceremony on YouTube." },
];

const familyRoles = [
  {
    icon: Heart,
    title: "Admins",
    iconColor: "bg-editorial-icon text-primary",
    headline: ["You, your partner.", "Your trusted circle."],
    copy: "Plan every detail and invite the people who’ll help make it happen. Admins also manage members and their roles.",
    closing: "Plan together. Bring everyone in.",
  },
  {
    icon: Users,
    title: "Managers",
    iconColor: "bg-editorial-gold-icon text-editorial-detail",
    headline: ["Parents, cousins.", "Your behind-the-scenes stars."],
    copy: "Manage events, tasks, guests, expenses and more. Everyone works with the same wedding information.",
    closing: "A full view of the plan. A shared sense of joy.",
  },
];

const familyInitials = [
  { initials: "A", color: "bg-avatar-sand text-avatar-umber" },
  { initials: "P", color: "bg-avatar-rose text-primary" },
  { initials: "M", color: "bg-avatar-olive text-editorial-detail" },
  { initials: "R", color: "bg-avatar-sand text-avatar-umber" },
];

const editorialHeading = "font-serif text-[clamp(2.15rem,4.6vw,3.75rem)] leading-[1.18] font-medium tracking-[-0.045em]";
const editorialEyebrow = "text-xs font-semibold tracking-[0.17em] text-primary uppercase sm:text-sm";
const editorialCardTitle = "font-serif text-[clamp(1.4rem,2.1vw,1.85rem)] leading-[1.32] font-medium tracking-[-0.035em]";
const heading = "font-serif text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-5xl";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
const primary = `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover ${focus}`;
const secondary = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-control-border bg-bg-surface px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-bg-selected ${focus}`;

function Wordmark() {
  return (
    <a href="#top" className={`inline-flex w-fit items-center gap-2 rounded-sm font-serif text-lg font-semibold tracking-tight sm:text-xl ${focus}`}>
      <span className="grid size-8 shrink-0 place-items-center rounded-full border border-primary/20 bg-bg-selected text-primary"><Heart size={15} strokeWidth={1.7} aria-hidden="true" /></span>
      Make My Marriage
    </a>
  );
}

function WorkspacePreview() {
  return (
    <figure id="workspace-preview" className="page-anchor min-w-0 rounded-3xl border border-workspace-border bg-bg-surface p-4 shadow-workspace sm:p-5">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Image src={weddingPhoto} alt="" width={52} height={52} className="size-12 shrink-0 rounded-full border border-workspace-border object-cover object-[50%_35%] sm:size-[3.25rem]" />
          <div>
            <p className="font-serif text-xl font-semibold sm:text-2xl">{showcaseCouple.name}</p>
            <p className="text-xs text-text-secondary">Udaipur · Destination Wedding</p>
          </div>
        </div>
        <DemoCountdown weddingDate={weddingDate} />
      </figcaption>

      <dl className="my-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
        {metrics.map(({ label, value, context }) => (
          <div key={label} className="min-w-0 rounded-xl border border-workspace-stat-border bg-workspace-stat p-2.5">
            <dt className="text-xs font-medium text-text-secondary">{label}</dt>
            <dd className="mt-0.5 font-sans text-[clamp(1rem,5vw,1.125rem)] leading-snug font-bold tracking-[-0.045em] whitespace-nowrap text-primary tabular-nums sm:text-[clamp(1.125rem,1.6vw,1.375rem)]">{value}</dd>
            <dd className="text-[11px] text-text-secondary">{context}</dd>
          </div>
        ))}
      </dl>
      <div className="border-y border-border py-3">
        <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold"><CalendarDays size={14} className="text-primary" aria-hidden="true" /> Sample ceremonies</h2>
        <ul className="grid grid-cols-3 gap-1.5">
          {invitationEvents.map(({ name, date }) => (
            <li key={name} className="rounded-lg bg-bg-muted p-2 text-[11px] leading-tight">
              <time dateTime={date} className="block font-semibold text-primary">{shortDate.format(new Date(date))}</time>
              <span className="mt-0.5 block">{name === "Wedding" ? "Wedding & pheras" : name}</span>
            </li>
          ))}
        </ul>
      </div>
      <h2 className="mt-3 mb-1 text-xs font-semibold">Family tasks</h2>
      <ul className="divide-y divide-border">
        {tasks.map(({ title, owner, initials, color, done }) => (
          <li key={title} className="flex items-center gap-2 py-2">
            {done ? <Check size={15} className="shrink-0 text-success" aria-label="Completed" /> : <Circle size={14} className="shrink-0 text-primary/70" aria-label="Pending" />}
            <p className="min-w-0 flex-1 text-xs font-medium">{title}</p>
            <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-text-secondary">
              <span aria-hidden="true" className={`grid size-6 place-items-center rounded-full text-[9px] font-semibold ${color}`}>{initials}</span>
              <span className="max-[390px]:sr-only">{owner}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export default async function HomePage() {
  const session = await getSession().catch(() => null);
  const startHref = session ? "/welcome" : "/signup";
  const appUrl = URL.parse(process.env.NEXT_PUBLIC_APP_URL ?? "");
  const venueQr = appUrl?.protocol === "https:" || appUrl?.protocol === "http:" ? venueQrImages(appUrl.origin) : null;

  return (
    <div id="top" className="font-sans">
      <a href="#main-content" className="sr-only z-10 bg-bg-surface p-3 text-primary focus:not-sr-only focus:absolute focus:top-2 focus:left-2">Skip to content</a>
      <header className="border-b border-border bg-bg-canvas">
        <div className="page-shell page-header-space flex min-h-17 flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <Wordmark />
          <nav aria-label="Main navigation" className="order-last flex w-full flex-wrap items-center gap-x-6 border-t border-border pt-1 text-sm text-text-secondary md:order-none md:w-auto md:border-none md:pt-0">
            {navigation.map(({ label, href }) => <a key={href} href={href} className={`inline-flex min-h-10 items-center rounded-sm hover:text-primary ${focus}`}>{label}</a>)}
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            {session ? (
              <>
                <Link href="/account" className={`inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-primary hover:underline ${focus}`}>Account</Link>
                <Link href={startHref} className={`${primary} max-sm:px-3`}>Workspace</Link>
              </>
            ) : (
              <>
                <Link href="/login" className={`inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-primary hover:underline ${focus}`}>Log in</Link>
                <Link href="/signup" className={`${primary} max-sm:px-3`}>Create an account</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content">
        <section aria-labelledby="hero-title" className="border-b border-border bg-[radial-gradient(ellipse_at_88%_40%,var(--btn-soft-bg),transparent_62%)]">
          <div className="page-shell page-section grid items-center gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-[clamp(3rem,5vw,6rem)]">
            <div className="min-w-0">
              <p className="mb-5 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.17em] text-primary uppercase">
                <span aria-hidden="true" className="h-px w-6 bg-accent" /> Planning for Indian weddings
              </p>
              <h1 id="hero-title" className="font-serif text-[clamp(2rem,10.6vw,4.125rem)] leading-[0.99] font-semibold tracking-[-0.055em] lg:text-[clamp(3rem,calc(5.25vw-4px),4.125rem)]">
                Your wedding.<span className="mt-1.5 block text-primary">One workspace.</span>
              </h1>
              <p className="mt-6 max-w-md text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">Plan every ceremony, coordinate with family, and keep RSVPs, vendor balances, and wedding photos together.</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href={startHref} className={primary}>{session ? "Open Workspace" : "Create an account"}</Link>
                <a href="#how-it-works" className={secondary}>See How It Works <ArrowDown size={15} aria-hidden="true" /></a>
              </div>
            </div>
            <WorkspacePreview />
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="family-title" className="page-anchor border-b border-border bg-family-canvas">
          <div id="family-roles" className="page-shell page-section page-anchor">
            <div className="grid items-end gap-5 lg:grid-cols-[1fr_0.55fr] lg:gap-6 xl:grid-cols-[1fr_1fr_0.85fr] xl:gap-7">
              <div className="xl:col-span-2">
                <p className={editorialEyebrow}>A family affair</p>
                <h2 id="family-title" className={`mt-5 ${editorialHeading} sm:mt-6`}>
                  <span className="block">One shared plan.</span>
                  <span className="block">Many helping hands.</span>
                </h2>
              </div>
              <p className="max-w-sm text-base leading-8 text-text-secondary sm:text-lg lg:pb-1">
                Your wedding brings everyone together.<br className="hidden sm:inline" /> Planning it should do the same.
              </p>
            </div>
            <ol aria-label="How it works" className="mt-6 grid gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold sm:grid-cols-3 sm:gap-4 sm:px-6">
              {["Create your wedding", "Invite your planning team", "Share invitations and updates"].map((step, index) => (
                <li key={step} className="flex items-center gap-2"><span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-bg-selected text-xs text-primary">{index + 1}</span>{step}</li>
              ))}
            </ol>
            <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-[1fr_1fr_0.85fr] xl:gap-7">
              {familyRoles.map(({ icon: Icon, title, iconColor, headline, copy, closing }) => (
                <article key={title} className="flex flex-col rounded-[10px] border border-border bg-bg-surface p-5 sm:p-7 xl:p-8">
                  <h3 className="flex items-center gap-3.5 text-sm font-semibold tracking-[0.1em] text-editorial-detail uppercase">
                    <span className={`grid size-[3.375rem] shrink-0 place-items-center rounded-[9px] ${iconColor}`}><Icon size={24} strokeWidth={1.6} aria-hidden="true" /></span>
                    {title}
                  </h3>
                  <p className={`mt-6 ${editorialCardTitle} sm:mt-8`}>
                    {headline.map((line) => <span key={line} className="block">{line}</span>)}
                  </p>
                  <p className="mt-4 mb-6 text-base leading-[1.85] text-text-secondary sm:mb-8 xl:text-lg">{copy}</p>
                  <p className="mt-auto border-t border-border pt-5 text-sm leading-6 text-editorial-detail">{closing}</p>
                </article>
              ))}
              <figure className="flex flex-col items-center justify-center rounded-[10px] bg-family-quote px-6 py-9 text-center text-editorial-detail md:col-span-2 xl:col-span-1 xl:px-8">
                <div aria-hidden="true" className="mb-6 flex -space-x-1">
                  {familyInitials.map(({ initials, color }) => (
                    <span key={initials} className={`grid size-11 place-items-center rounded-full border border-family-quote text-sm font-semibold ${color}`}>{initials}</span>
                  ))}
                </div>
                <Heart size={34} strokeWidth={1.45} aria-hidden="true" />
                <blockquote className="mt-5 max-w-[18rem] font-serif text-[clamp(1.5rem,2.2vw,1.85rem)] leading-[1.5] text-quote-ink italic">
                  “You bring the people. We’ll help you bring the plans together.”
                </blockquote>
                <figcaption className="mt-6 text-[10px] font-medium tracking-[0.12em] uppercase">Made for your whole family</figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section id="features" aria-labelledby="features-title" className="page-anchor bg-bg-canvas">
          <div className="page-shell page-section">
            <header className="mx-auto max-w-[65rem] text-center">
              <p className={editorialEyebrow}>The details, taken care of</p>
              <h2 id="features-title" className={`mt-5 text-balance ${editorialHeading} sm:mt-6`}>Everything your wedding needs. One lovely place.</h2>
              <p className="mt-5 text-base leading-7 text-text-secondary sm:mt-6 sm:text-lg">Simple tools for the big decisions and the thousand little things.</p>
            </header>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:mt-10 lg:auto-rows-fr lg:grid-cols-3 lg:gap-6">
              {features.map(({ icon: Icon, label, title, copy }) => (
                <article key={label} className="min-w-0 rounded-[10px] border border-border bg-bg-surface p-4 sm:p-6 lg:p-7">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-editorial-icon text-primary"><Icon size={19} strokeWidth={1.65} aria-hidden="true" /></span>
                    <p className="text-xs font-semibold tracking-[0.075em] text-editorial-detail uppercase">{label}</p>
                  </div>
                  <h3 className={`mt-3 ${editorialCardTitle}`}>{title}</h3>
                  <p className="mt-1.5 max-w-prose text-sm leading-6 text-text-secondary sm:text-base sm:leading-7">{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="guest-experience" aria-labelledby="guest-title" className="page-anchor border-y border-border bg-bg-muted">
          <div className="page-shell page-section">
            <h2 id="guest-title" className={heading}>Your guests don’t need a login.</h2>
            <p className="mt-3 max-w-xl leading-7 text-text-secondary">One personal link for ceremony details and RSVPs.</p>

            <div className="mt-6 grid gap-3 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-6">
              <article className="overflow-hidden rounded-2xl border border-border bg-bg-surface">
                <div className="relative aspect-[3.15] max-h-80">
                  <Image src={weddingPhoto} alt="Shiva and Hasvi under their floral mandap" fill sizes="(min-width: 1024px) 56vw, 94vw" className="object-cover object-[50%_31%]" />
                </div>
                <div className="p-4 sm:p-5">
                  <h3 className="font-serif text-2xl font-semibold text-primary">{showcaseCouple.name}</h3>
                  <p className="mt-1 text-xs font-medium text-text-secondary">The Sharma family · Up to 4 guests</p>
                  <ul className="mt-3 divide-y divide-border border-t border-border">
                    {invitationEvents.map(({ name, date, venue, dress }) => (
                      <li key={name} className="py-2 last:pb-0">
                        <p className="text-sm font-semibold">{name === "Wedding" ? "Wedding & pheras" : name} <time dateTime={date} className="ml-2 text-xs font-medium text-primary">{shortDate.format(new Date(date))}</time></p>
                        <p className="mt-0.5 text-xs leading-5 text-text-secondary">{venue} · {dress}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
              <article id="rsvp-preview" className="page-anchor rounded-2xl border border-border bg-bg-surface p-4 sm:p-5">
                <h3 className="mb-4 font-serif text-xl font-semibold">Try the RSVP</h3>
                <RsvpPreview />
              </article>
            </div>

            <details id="timeline" className="page-anchor group mt-3 overflow-hidden rounded-2xl border border-border bg-bg-surface">
              <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-primary [&::-webkit-details-marker]:hidden ${focus}`}>
                <span className="flex items-center gap-2"><CalendarDays size={16} aria-hidden="true" /> From Roka to Reception</span>
                <span className="flex items-center gap-3">
                  <span className="hidden text-xs font-normal text-text-secondary sm:inline">5 events · Separate guest lists</span>
                  <ChevronDown size={16} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                </span>
              </summary>
              <ol className="relative grid border-t border-border sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-border">
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-[1.35rem] hidden h-px bg-border lg:block" />
                {ceremonies.map(({ name, date, time, venue, guests }) => (
                  <li key={name} className="relative border-b border-border p-4 last:border-b-0 sm:odd:border-r lg:border-b-0 lg:odd:border-r-0">
                    <span aria-hidden="true" className="mb-2.5 hidden size-2 rounded-full bg-primary ring-4 ring-bg-surface lg:block" />
                    <time dateTime={date} className="block text-xs font-semibold tracking-wider text-primary uppercase">
                      {time ? `${shortDate.format(new Date(date))} · ${time}` : fullDate.format(new Date(date))}
                    </time>
                    <h3 className="mt-1 font-serif text-xl font-semibold">{name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary"><MapPin size={14} className="shrink-0" aria-hidden="true" />{venue}</p>
                    <p className="mt-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-bg-selected px-2.5 py-0.5 text-xs font-medium text-primary">
                        <Users size={12} aria-hidden="true" />
                        {guests} guests
                      </span>
                    </p>
                  </li>
                ))}
              </ol>
              <p className="border-t border-border px-4 py-2.5 text-xs text-text-secondary">
                Guests only see the ceremonies they’re invited to—never the ones they aren’t.
              </p>
            </details>

            <aside id="photo-sharing" aria-labelledby="photo-title" className="mt-6 grid items-center gap-6 rounded-2xl border border-border bg-soft-button p-5 sm:p-8 lg:grid-cols-[0.45fr_0.55fr] lg:gap-8">
              <div>
                <h3 id="photo-title" className="font-serif text-2xl leading-tight font-semibold sm:text-3xl">A gallery everyone can add to.</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">Put a QR card at the venue so guests can share photos straight from their phones.</p>
                {venueQr && (
                  <a href={venueQr.download} download="venue-qr-card.svg" className={`mt-5 ${secondary}`}>
                    <Download size={16} aria-hidden="true" /> Download printable QR card
                  </a>
                )}
              </div>
              <div className="relative pb-3 pl-3 sm:pb-5 sm:pl-5">
                <figure className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-bg-selected">
                  <Image src={sangeetPhoto} alt="Guests dancing at Shiva and Hasvi’s Sangeet" fill sizes="(min-width: 1024px) 560px, 90vw" className="object-cover object-[50%_22%]" />
                </figure>
                {venueQr && (
                  <figure className="absolute bottom-0 left-0 flex w-28 -rotate-2 flex-col items-center gap-1 rounded-xl border border-photo-card-border bg-white p-2.5 text-center shadow-lg sm:w-36 sm:p-3.5">
                    <span className="flex items-center gap-1 font-serif text-[10px] font-semibold tracking-wide text-primary sm:text-xs">
                      <Heart size={10} className="fill-primary/15 text-primary" aria-hidden="true" />
                      {showcaseCouple.initials[0]} &amp; {showcaseCouple.initials[1]}
                    </span>
                    <Image src={venueQr.preview} alt="" width={116} height={116} unoptimized className="h-auto w-full" />
                    <figcaption className="text-[9px] font-medium leading-tight text-text-secondary sm:text-[11px]">
                      Scan for the photo-sharing preview
                    </figcaption>
                  </figure>
                )}
              </div>
            </aside>
          </div>
        </section>

        <section id="themes" aria-labelledby="themes-title" className="page-shell page-section page-anchor">
          <h2 id="themes-title" className={heading}>A wedding website that feels like you</h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {weddingThemes.map((theme) => <ThemeCard key={theme.id} theme={theme} />)}
          </div>
          <p className="mt-6 text-center text-sm leading-6 text-text-secondary">{themeShowcase.livestreamNote}</p>
        </section>

        <section aria-labelledby="closing-title" className="page-shell page-section-end">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-primary px-6 py-9 text-on-primary sm:px-10 sm:py-12">
            <div>
              <h2 id="closing-title" className={heading}>Plan together. Celebrate without the chaos.</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-on-primary/85">{session ? "Open your wedding workspace to continue." : "Plan privately with your family and planner—guests only see what you share."}</p>
            </div>
            <Link href={startHref} className="inline-flex min-h-11 items-center rounded-full bg-bg-canvas px-5 py-2.5 text-sm font-semibold text-primary hover:bg-bg-selected focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-on-primary">{session ? "Open Workspace" : "Create an account"}</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-bg-muted">
        <div className="page-shell page-footer-space grid gap-7 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_1fr]">
          <div>
            <Wordmark />
            <p className="mt-3 max-w-xs text-sm leading-6 text-text-secondary">One workspace for planning your Indian wedding with the people you love.</p>
          </div>
          <nav aria-label="Explore" className="text-sm">
            <h2 className="font-semibold">Explore</h2>
            <ul className="mt-2">
              {navigation.map(({ label, href }) => <li key={href}><a href={href} className={`inline-flex min-h-9 items-center rounded-sm text-text-secondary hover:text-primary ${focus}`}>{label}</a></li>)}
            </ul>
          </nav>
          <nav aria-label="Celebrate" className="text-sm">
            <h2 className="font-semibold">Celebrate</h2>
            <ul className="mt-2">
              {[{ label: "Wedding timeline", href: "#timeline" }, { label: "Guest experience", href: "#guest-experience" }, { label: "Photo sharing", href: "#photo-sharing" }].map(({ label, href }) => (
                <li key={href}><a href={href} className={`inline-flex min-h-9 items-center rounded-sm text-text-secondary hover:text-primary ${focus}`}>{label}</a></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Legal and support" className="text-sm">
            <h2 className="font-semibold">Legal / Support</h2>
            <ul className="mt-2">
              {legalNavigation.map(({ label, href }) => <li key={href}><Link href={href} className={`inline-flex min-h-9 items-center rounded-sm text-text-secondary hover:text-primary ${focus}`}>{label}</Link></li>)}
            </ul>
          </nav>
        </div>
        <div className="page-shell page-footer-bar-space flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border">
          <p className="text-sm text-text-secondary">© 2026 Make My Marriage</p>
          <a href="#top" className={`inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-primary hover:underline ${focus}`}>Back to the beginning <ArrowUp size={15} aria-hidden="true" /></a>
        </div>
      </footer>
    </div>
  );
}
