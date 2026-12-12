import type { getGuestRsvpSummary } from "@/modules/guests/guest.service";

export function RsvpSummary({ summary }: { summary: Awaited<ReturnType<typeof getGuestRsvpSummary>> }) {
  const number = new Intl.NumberFormat("en-IN");
  const groups = [
    ["Total guest entries", summary.totalGuests],
    ["Attending", summary.attendingInvitations],
    ["Pending", summary.pendingInvitations],
    ["Declined", summary.notAttendingInvitations],
  ] as const;

  return (
    <section aria-labelledby="rsvp-summary" className="grid gap-5 rounded-2xl border border-border bg-bg-surface p-5 sm:p-6">
      <div>
        <h2 id="rsvp-summary" className="font-serif text-xl font-semibold text-primary">RSVP summary</h2>
        <p className="mt-1 text-sm text-text-secondary">Each guest entry can cover one person or a group.</p>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {groups.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-bg-muted p-3">
            <dt className="text-sm text-text-secondary">{label}</dt>
            <dd className="mt-1 text-xl font-semibold text-primary tabular-nums">{number.format(value)}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-2">
        <h3 className="text-sm font-semibold text-primary">Confirmed headcounts by ceremony</h3>
        {summary.byEvent.length ? (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {summary.byEvent.map(({ eventId, eventName, attendingGroups, totalPeopleAttending }) => (
              <li key={eventId} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2.5 text-sm">
                <span className="min-w-0 font-semibold wrap-anywhere">{eventName}</span>
                <span className="text-text-secondary tabular-nums">
                  <strong className="text-primary">{number.format(totalPeopleAttending)} confirmed</strong>
                  {" · "}{number.format(attendingGroups)} {attendingGroups === 1 ? "invitation" : "invitations"}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-text-secondary">Confirmed headcounts will appear here when you add ceremonies.</p>}
      </div>
    </section>
  );
}
