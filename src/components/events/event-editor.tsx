"use client";

import { useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { accountButton } from "@/components/auth/account-shell";
import { Drawer, drawerActions, drawerSecondaryButton } from "@/components/ui/drawer";
import { createEventSchema, eventTypes, updateEventSchema } from "@/modules/events/event.schemas";
import type { EventDetails } from "@/modules/events/event.service";
import { eventInputTime, eventLocalTimeOptions } from "@/modules/events/event-time";

const control = "mt-1.5 block min-h-11 w-full min-w-0 rounded-xl border border-control-border bg-bg-surface px-3 py-2 text-base font-normal text-text-primary focus:outline-2 focus:outline-primary aria-invalid:border-error";

type TimeField = "startsAt" | "endsAt";

export function EventEditor({ timeZone, event, draftOwnerId }: { timeZone: string; event?: EventDetails; draftOwnerId: string }) {
  const router = useRouter();
  const fieldId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const title = event ? "Edit event" : "Create a celebration";
  const startLocal = event ? eventInputTime(event.startsAt, timeZone) : "";
  const endLocal = event?.endsAt ? eventInputTime(event.endsAt, timeZone) : "";
  const [localTimes, setLocalTimes] = useState({ startsAt: startLocal, endsAt: endLocal });

  async function save(submission: FormEvent<HTMLFormElement>) {
    submission.preventDefault();
    if (busy) return;

    const values = Object.fromEntries(new FormData(submission.currentTarget));
    const value = (key: string) => String(values[key] ?? "").trim();
    const timeErrors: Record<string, string> = {};

    function readTime(name: TimeField, label: "start" | "end") {
      const localTime = value(name);
      if (!localTime && name === "endsAt") return null;
      const options = eventLocalTimeOptions(localTime, timeZone);
      if (options.length > 1) {
        const selected = value(`${name}Occurrence`);
        if (options.includes(selected)) return selected;
        timeErrors[name] = `Choose which occurrence to use for the ${label} time.`;
        return null;
      }
      if (!options.length) timeErrors[name] = `Enter a valid ${label} time in the wedding timezone.`;
      return options[0] ?? null;
    }

    const startsAt = readTime("startsAt", "start");
    const endsAt = readTime("endsAt", "end");

    setError("");
    setFields({});
    if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
      timeErrors.endsAt = "End time must be after the start time.";
    }
    if (Object.keys(timeErrors).length) {
      setFields(timeErrors);
      setError("Check the highlighted fields.");
      return;
    }

    const input = {
      type: value("type"), name: value("name"), startsAt, endsAt,
      venueName: value("venueName"), address: value("address"), mapUrl: value("mapUrl"),
      description: value("description"), dressCode: value("dressCode"),
    };
    const body = event ? Object.fromEntries(Object.entries(input)
      .filter(([key, field]) => field !== event[key as keyof typeof input]))
      : input;
    if (event && !Object.keys(body).length) {
      dialog.current?.close();
      return;
    }

    const parsed = (event ? updateEventSchema : createEventSchema).safeParse(body);
    if (!parsed.success) {
      setFields(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."), issue.message])));
      setError("Check the highlighted fields.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(event ? `/api/events/${event.id}` : "/api/events", {
        method: event ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          ...(event ? { "If-Match": `"${event.revision}"` } : { "X-Expected-User-Id": draftOwnerId }),
        },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.error?.message ?? "The event couldn’t be saved. Please try again.");
        setFields(result?.error?.details ?? {});
        return;
      }
      dialog.current?.close();
      if (event) router.refresh();
      else router.push(`/app/events/${result.data.id}`);
    } catch {
      setError("We couldn’t reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function input(name: "name" | "startsAt" | "endsAt" | "venueName" | "address" | "mapUrl" | "dressCode", label: string, maxLength?: number) {
    const isTime = name === "startsAt" || name === "endsAt";
    const id = `${fieldId}-${name}`;
    const fieldValue = isTime ? {
      value: localTimes[name],
      onChange: (change: ChangeEvent<HTMLInputElement>) => {
        const value = change.currentTarget.value;
        setLocalTimes((previous) => ({ ...previous, [name]: value }));
      },
      step: "0.001",
    } : { defaultValue: event?.[name] };
    return (
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
        <input id={id} className={control} name={name} {...fieldValue} maxLength={maxLength} disabled={busy}
          required={name === "name" || name === "startsAt"}
          type={isTime ? "datetime-local" : name === "mapUrl" ? "url" : "text"}
          aria-invalid={Boolean(fields[name])} aria-describedby={fields[name] ? `${id}-error` : undefined} />
        {isTime && occurrencePicker(name, id)}
        {fields[name] && <span id={`${id}-error`} className="mt-1 block text-xs text-primary">{fields[name]}</span>}
      </div>
    );
  }

  function occurrencePicker(name: TimeField, id: string) {
    const options = eventLocalTimeOptions(localTimes[name], timeZone);
    if (options.length <= 1) return null;
    const original = event?.[name] ?? "";
    const offsetFormat = new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "shortOffset" });
    return (
      <label className="mt-2 block text-sm font-semibold">
        {name === "startsAt" ? "Start time occurrence" : "End time occurrence"}
        <select key={localTimes[name]} name={`${name}Occurrence`} className={control}
          defaultValue={options.includes(original) ? original : ""}
          aria-invalid={Boolean(fields[name])} aria-describedby={fields[name] ? `${id}-error` : undefined}>
          <option value="">Choose an occurrence</option>
          {options.map((instant, index) => {
            const offset = offsetFormat.formatToParts(new Date(instant)).find(({ type }) => type === "timeZoneName")?.value;
            return <option key={instant} value={instant}>Occurrence {index + 1}{offset && ` (${offset})`}</option>;
          })}
        </select>
      </label>
    );
  }

  return (
    <>
      <button type="button" ref={trigger} className={event ? drawerSecondaryButton : accountButton}
        onClick={() => {
          setError("");
          setFields({});
          form.current?.reset();
          setLocalTimes({ startsAt: startLocal, endsAt: endLocal });
          dialog.current?.showModal();
        }}>
        {event ? <Pencil size={16} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
        {event ? "Edit event" : "Add event"}
      </button>
      <Drawer dialogRef={dialog} title={title} busy={busy} onClose={() => trigger.current?.focus()}>
        <form method="dialog" ref={form} onSubmit={save} noValidate aria-busy={busy} className="space-y-6">
          {error && <p role="alert" className="rounded-xl border border-border bg-bg-muted p-3 text-sm text-primary">{error}</p>}
          <fieldset disabled={busy} className="min-w-0">
            <legend className="mb-3 text-sm font-semibold">Ceremony type</legend>
            <div className="flex flex-wrap gap-2">
              {Object.entries(eventTypes).map(([type, label]) => (
                <label key={type} className="relative cursor-pointer">
                  <input type="radio" name="type" value={type} defaultChecked={type === (event?.type ?? "CUSTOM")} className="peer sr-only" />
                  <span className="flex min-h-11 items-center rounded-full border border-border px-3 text-sm peer-checked:border-primary peer-checked:bg-bg-selected peer-checked:font-semibold peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {input("name", "Event name", 120)}
          <fieldset disabled={busy} className="min-w-0">
            <legend className="mb-2 font-serif text-lg font-semibold">Schedule</legend>
            <p className="mb-3 text-xs text-text-secondary">Times use the wedding timezone, {timeZone}.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {input("startsAt", "Start")}
              {input("endsAt", "End (optional)")}
            </div>
          </fieldset>
          <fieldset disabled={busy} className="grid min-w-0 gap-4 border-t border-border pt-3">
            <legend className="pr-3 font-serif text-lg font-semibold">Venue &amp; details</legend>
            {input("venueName", "Venue name (optional)", 160)}
            {input("address", "Address (optional)", 400)}
            {input("mapUrl", "Map link (optional)", 2048)}
            {input("dressCode", "Dress code (optional)", 160)}
            <div>
              <label htmlFor={`${fieldId}-description`} className="block text-sm font-semibold">Description (optional)</label>
              <textarea id={`${fieldId}-description`} name="description" rows={3} maxLength={2500} defaultValue={event?.description} className={control}
                aria-invalid={Boolean(fields.description)} aria-describedby={fields.description ? `${fieldId}-description-error` : undefined} />
              {fields.description && <span id={`${fieldId}-description-error`} className="mt-1 block text-xs text-primary">{fields.description}</span>}
            </div>
          </fieldset>
          <div className={drawerActions}>
            <button type="submit" disabled={busy} className={accountButton}>{busy ? "Saving…" : event ? "Save changes" : "Create event"}</button>
            <button type="button" disabled={busy} className={drawerSecondaryButton} onClick={() => dialog.current?.close()}>Cancel</button>
          </div>
        </form>
      </Drawer>
    </>
  );
}
