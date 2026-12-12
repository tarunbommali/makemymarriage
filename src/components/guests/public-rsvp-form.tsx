"use client";

import { CheckCircle2, LoaderCircle, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { accountButton, accountFocus } from "@/components/auth/account-shell";
import type { SubmitRsvpInput } from "@/modules/guests/guest.schemas";

type Choice = SubmitRsvpInput["eventRsvps"][number];
type Ceremony = { id: string; name: string; details: ReactNode };
type SavedResponse = { eventId: string; status: string; attendingCount: number | null };

function sameResponse(first?: SavedResponse, second?: SavedResponse) {
  return (first?.status ?? "PENDING") === (second?.status ?? "PENDING") &&
    (first?.attendingCount ?? null) === (second?.attendingCount ?? null);
}

function describeResponse(response?: SavedResponse) {
  if (response?.status === "ATTENDING") {
    return `Attending · ${response.attendingCount} ${response.attendingCount === 1 ? "guest" : "guests"}`;
  }
  return response?.status === "NOT_ATTENDING" ? "Not attending" : "Pending";
}

export function PublicRsvpForm({ ceremonies, savedResponses, maxGuests, token, revision }: {
  ceremonies: Ceremony[]; savedResponses: SavedResponse[]; maxGuests: number; token: string; revision: number;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(() => Object.fromEntries(savedResponses.map((row) => [row.eventId, row])));
  const [allowance, setAllowance] = useState(maxGuests);
  const [draft, setDraft] = useState<Record<string, Choice>>({});
  const [version, setVersion] = useState(revision);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsReload, setNeedsReload] = useState(false);
  const [conflicts, setConflicts] = useState<string[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const receipt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (justSaved) {
      receipt.current?.focus({ preventScroll: true });
      receipt.current?.scrollIntoView({ block: "nearest" });
    }
  }, [justSaved]);

  const changes = Object.values(draft).filter((response) => !sameResponse(saved[response.eventId], response));
  const hasResponse = Object.values(saved).some(({ status }) => status === "ATTENDING" || status === "NOT_ATTENDING");

  function choose(eventId: string, status: Choice["status"], attendingCount: number) {
    setDraft((current) => ({ ...current, [eventId]: { eventId, status, attendingCount } }));
    setJustSaved(false);
    if (!needsReload) setError("");
  }

  async function refreshInvitation() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/public/invitations/${token}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error?.message ?? "We couldn’t refresh the invitation.");
        return;
      }
      const activeIds = new Set(result.data.events.map(({ id }: { id: string }) => id));
      const latest: Record<string, SavedResponse> = Object.fromEntries(
        result.data.guest.eventRsvps.map((row: SavedResponse) => [row.eventId, row]),
      );
      const remainingDraft = changes.filter(({ eventId }) => activeIds.has(eventId));
      setConflicts(remainingDraft.filter((response) => {
        const id = response.eventId;
        return !sameResponse(latest[id], response) && (conflicts.includes(id) || !sameResponse(saved[id], latest[id]));
      }).map(({ eventId }) => eventId));
      setDraft(Object.fromEntries(remainingDraft.map((response) => [response.eventId, response])));
      setSaved(latest);
      setVersion(result.data.guest.revision);
      setAllowance(result.data.guest.maxGuests);
      setNeedsReload(false);
      router.refresh();
    } catch {
      setError("We couldn’t refresh the invitation. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function resolveConflict(id: string, useSaved: boolean) {
    if (useSaved) {
      setDraft((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    }
    setConflicts((current) => current.filter((eventId) => eventId !== id));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changes.length || busy || needsReload || conflicts.length) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/public/invitations/${token}/rsvp`, {
        method: "POST",
        signal: AbortSignal.timeout(15_000),
        headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
        body: JSON.stringify({ eventRsvps: changes }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error?.message ?? "We couldn’t save your RSVP. Please try again.");
        setNeedsReload([400, 404, 409].includes(response.status));
        return;
      }
      setVersion(result.data.revision);
      setSaved((current) => ({ ...current, ...Object.fromEntries(result.data.eventRsvps.map((row: SavedResponse) => [row.eventId, row])) }));
      setDraft({});
      setJustSaved(true);
    } catch {
      setError("We couldn't confirm whether your RSVP was saved. Refresh the invitation to check your responses.");
      setNeedsReload(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3" aria-busy={busy}>
      <p className="text-sm leading-6 text-text-secondary">You can reply to one or more ceremonies and return to this link to update your RSVP.</p>
      {ceremonies.map(({ id, name, details }) => {
        const choice = Object.hasOwn(draft, id) ? draft[id] : saved[id];
        const count = choice?.attendingCount ?? 1;
        const invalidCount = !Number.isInteger(count) || count < 1 || count > allowance;
        return (
          <article key={id} className="grid min-w-0 gap-3 rounded-2xl border border-border bg-bg-surface p-5 sm:p-6">
            <h3 className="font-serif text-xl font-semibold wrap-anywhere text-primary">{name}</h3>
            {details}
            {conflicts.includes(id) && (
              <div className="grid gap-2 rounded-xl border border-border bg-bg-muted p-3 text-sm">
                <p role="status"><strong>Latest saved RSVP for {name}</strong> · {describeResponse(saved[id])}</p>
                <p className="text-text-secondary">Your draft is shown below. Choose which response to use before confirming.</p>
                <div className="flex flex-wrap gap-x-4">
                  <button type="button" disabled={busy || needsReload}
                    className={`min-h-11 font-semibold text-primary ${accountFocus}`} onClick={() => resolveConflict(id, true)}>Use saved RSVP</button>
                  <button type="button" disabled={busy || needsReload}
                    className={`min-h-11 font-semibold text-primary ${accountFocus}`} onClick={() => resolveConflict(id, false)}>Keep my draft</button>
                </div>
              </div>
            )}
            <fieldset disabled={busy || needsReload} className="min-w-0 border-t border-border pt-3">
              <legend className="pr-2 text-sm font-semibold">RSVP for {name}
                {(!choice || choice.status === "PENDING") && <span className="ml-2 text-xs text-text-secondary">Pending</span>}
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {(["ATTENDING", "NOT_ATTENDING"] as const).map((status) => (
                  <label key={status} className="relative min-w-0">
                    <input className="peer sr-only" type="radio" name={`attendance-${id}`} value={status}
                      checked={choice?.status === status}
                      onChange={() => choose(id, status, status === "ATTENDING" ? Math.max(1, saved[id]?.attendingCount ?? 1) : 0)} />
                    <span className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-control-border px-2 text-center text-sm peer-checked:border-primary peer-checked:bg-bg-selected peer-checked:font-semibold peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-primary peer-disabled:cursor-default">
                      {status === "ATTENDING" ? "Attending" : "Not attending"}
                    </span>
                  </label>
                ))}
              </div>
              {choice?.status === "ATTENDING" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <label htmlFor={`headcount-${id}`} className="text-sm font-semibold">
                    Guests for {name}<span className="block text-xs font-normal text-text-secondary">Up to {allowance.toLocaleString("en-IN")}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={count <= 1} aria-label={`Remove a guest for ${name}`}
                      className={`grid size-11 place-items-center rounded-full border border-control-border text-primary disabled:opacity-50 ${accountFocus}`}
                      onClick={() => choose(id, "ATTENDING", count - 1)}><Minus size={16} aria-hidden="true" /></button>
                    <input id={`headcount-${id}`} className={`min-h-11 w-20 rounded-xl border border-control-border text-center ${accountFocus}`}
                      type="number" min={1} max={allowance} step={1} required value={count || ""}
                      aria-invalid={invalidCount} aria-describedby={invalidCount ? "count-error-" + id : undefined}
                      onChange={(event) => choose(id, "ATTENDING", event.target.valueAsNumber || 0)} />
                    <button type="button" disabled={count >= allowance} aria-label={`Add a guest for ${name}`}
                      className={`grid size-11 place-items-center rounded-full border border-control-border text-primary disabled:opacity-50 ${accountFocus}`}
                      onClick={() => choose(id, "ATTENDING", count + 1)}><Plus size={16} aria-hidden="true" /></button>
                  </div>
                  {invalidCount && <p id={"count-error-" + id} role="alert" className="w-full text-sm text-primary">
                    Enter a whole number from 1 to {allowance} for {name}.
                  </p>}
                </div>
              )}
            </fieldset>
          </article>
        );
      })}
      <div className="grid gap-3 rounded-2xl border border-border bg-bg-surface p-4 sm:p-5">
        {error && <p role="alert" className="text-sm text-primary">{error}</p>}
        {needsReload ? (
          <button type="button" className={accountButton} disabled={busy} onClick={() => void refreshInvitation()}>
            {busy ? "Refreshing invitation..." : "Refresh invitation"}
          </button>
        ) : hasResponse && !changes.length && !busy ? (
          <div ref={receipt} tabIndex={-1} role="status" className="grid gap-3 rounded-xl bg-bg-selected p-4 text-primary focus:outline-none">
            <h3 className="flex items-center gap-2 text-xl font-semibold">
              <CheckCircle2 aria-hidden="true" />{justSaved ? "RSVP confirmed" : "Your saved RSVP"}
            </h3>
            <ul className="grid gap-2 text-sm">
              {ceremonies.map(({ id, name }) => {
                const response = saved[id];
                return (
                  <li key={id} className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold wrap-anywhere">{name}</span>
                    <span>{describeResponse(response)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="text-sm text-text-secondary">Your responses are saved. You can change them above or return to this link later.</p>
          </div>
        ) : (
          <button type="submit" className={busy ? accountButton : `${accountButton} disabled:cursor-default!`} disabled={busy || !changes.length || Boolean(conflicts.length)}>
            {busy ? <><LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" size={18} /> Saving RSVP...</>
              : hasResponse ? "Update RSVP" : "Confirm RSVP"}
          </button>
        )}
      </div>
    </form>
  );
}
