import { CalendarDays, Heart, MapPin, Shirt } from "lucide-react";
import { notFound } from "next/navigation";
import { accountLink } from "@/components/auth/account-shell";
import { PublicRsvpForm } from "@/components/guests/public-rsvp-form";
import { getPublicGuestInvitation } from "@/modules/guests/guest.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Wedding Invitation · Make My Marriage", robots: { index: false }, referrer: "no-referrer" as const };

export default async function GuestInvitation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invitation = await getPublicGuestInvitation(token);
  if (!invitation) notFound();
  const { guest, wedding, events } = invitation;
  const coupleNames = `${wedding.groomName} & ${wedding.brideName}`;
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" });
  const schedule = new Intl.DateTimeFormat("en-IN", { timeZone: wedding.timeZone, dateStyle: "long", timeStyle: "short" });

  return (
    <main className="mx-auto grid w-full max-w-3xl gap-7 px-4 py-8 sm:px-6 sm:py-14">
      <header className="grid justify-items-center gap-4 rounded-3xl bg-primary px-6 py-10 text-center text-on-primary sm:py-16">
        <Heart size={27} aria-hidden="true" />
        <p className="text-xs font-semibold tracking-widest uppercase">You’re invited</p>
        <div className="grid min-w-0 gap-2">
          <h1 className="font-serif text-4xl wrap-anywhere sm:text-6xl">{coupleNames}</h1>
          {wedding.title !== coupleNames && <p className="text-lg wrap-anywhere">{wedding.title}</p>}
        </div>
        <p className="text-sm"><time dateTime={wedding.weddingDate}>{date.format(new Date(wedding.weddingDate))}</time>{wedding.location && <> · {wedding.location}</>}</p>
        <div className="mt-2 rounded-2xl bg-bg-surface px-5 py-3 text-primary">
          <p className="font-semibold wrap-anywhere">Dear {guest.name}</p>
          <p className="text-sm">Up to {guest.maxGuests.toLocaleString("en-IN")} {guest.maxGuests === 1 ? "guest" : "guests"}</p>
        </div>
      </header>
      <section aria-labelledby="invited-ceremonies" className="grid gap-3">
        <h2 id="invited-ceremonies" className="font-serif text-2xl font-semibold text-primary sm:text-3xl">Your ceremonies</h2>
        {events.length === 0 && <p className="rounded-2xl border border-border bg-bg-surface p-5 text-text-secondary">Ceremony details will appear here when your hosts add them.</p>}
        {events.length > 0 && <PublicRsvpForm token={token} revision={guest.revision} maxGuests={guest.maxGuests}
          savedResponses={guest.eventRsvps} ceremonies={events.map((event) => ({
            id: event.id, name: event.name, details: <>
            <p className="flex items-start gap-2 text-sm"><CalendarDays size={17} className="shrink-0" aria-hidden="true" />
              <time dateTime={event.startsAt}>{event.endsAt ? schedule.formatRange(new Date(event.startsAt), new Date(event.endsAt)) : schedule.format(new Date(event.startsAt))}</time>
            </p>
            {(event.venueName || event.address) && <p className="flex items-start gap-2 text-sm"><MapPin size={17} className="shrink-0" aria-hidden="true" /><span className="wrap-anywhere">{[event.venueName, event.address].filter(Boolean).join(" · ")}</span></p>}
            {event.mapUrl && <a href={event.mapUrl} target="_blank" rel="noreferrer" className={`w-fit text-sm ${accountLink}`}>Open map for {event.name}</a>}
            {event.dressCode && <p className="flex items-start gap-2 text-sm"><Shirt size={17} className="shrink-0" aria-hidden="true" /><span className="wrap-anywhere">Dress code: {event.dressCode}</span></p>}
            {event.description && <p className="text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-text-secondary">{event.description}</p>}
            </>,
          }))} />}
      </section>
    </main>
  );
}
