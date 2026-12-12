"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Save } from "lucide-react";
import { createWeddingSchema, updateWeddingSchema } from "@/modules/weddings/wedding.schemas";
import { accountButton, accountLink } from "@/components/auth/account-shell";
import { useSessionRecheck } from "@/components/auth/session-recheck";

const control = "mt-1.5 block min-h-11 w-full rounded-xl border border-control-border bg-bg-surface px-3 py-2 text-base text-text-primary focus:outline-2 focus:outline-primary aria-invalid:border-error";

function Field({ id, label, error, children }: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-primary">{error}</p>}
    </div>
  );
}

type FormValues = {
  groomName: string;
  brideName: string;
  weddingDate: string;
  timeZone: string;
  title: string;
  description: string;
  "location.city": string;
  "location.state": string;
};

const timeZones = [
  ["Asia/Kolkata", "India (Asia/Kolkata)"], ["Asia/Dubai", "Dubai (Asia/Dubai)"],
  ["Asia/Singapore", "Singapore (Asia/Singapore)"], ["Europe/London", "London (Europe/London)"],
  ["America/New_York", "New York (America/New_York)"], ["America/Los_Angeles", "Los Angeles (America/Los_Angeles)"],
  ["Australia/Sydney", "Sydney (Australia/Sydney)"], ["UTC", "UTC"],
];

const fieldLabels: Record<keyof FormValues, string> = {
  groomName: "Groom's name", brideName: "Bride's name", title: "Wedding title",
  description: "Description", weddingDate: "Wedding date", timeZone: "Timezone",
  "location.city": "Wedding city", "location.state": "State or region",
};

export function WeddingDetailsForm({ initial, draftOwnerId }: { initial?: FormValues; draftOwnerId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [navigating, startNavigation] = useTransition();
  const busy = pending || navigating;
  const savingSettings = Boolean(initial) && busy;
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [baseline, setBaseline] = useState(initial);
  const [conflicts, setConflicts] = useState<Partial<FormValues> | null>(null);
  const [sessionIssue, setSessionIssue] = useState<"expired" | "changed" | null>(null);
  const sessionNotice = useRef<HTMLDivElement>(null);
  const onSession = useCallback((activeUserId: string | null) => {
    setSessionIssue(activeUserId === null ? "expired" : activeUserId === draftOwnerId ? null : "changed");
  }, [draftOwnerId]);
  const recheckSession = useSessionRecheck(onSession, !initial || sessionIssue !== null);

  useEffect(() => {
    if (sessionIssue) sessionNotice.current?.focus();
  }, [sessionIssue]);

  useEffect(() => {
    const target = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-conflict]');
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "center" });
    }
  }, [errors, conflicts]);

  function reviewChanges(useSaved: boolean) {
    if (!baseline || !conflicts) return;
    if (useSaved) {
      for (const [key, saved] of Object.entries(conflicts)) {
        const field = formRef.current?.elements.namedItem(key);
        if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) {
          if (field instanceof HTMLSelectElement && !Array.from(field.options).some(option => option.value === saved)) {
            field.add(new Option(saved, saved));
          }
          field.value = saved;
        }
      }
    }
    setBaseline({ ...baseline, ...conflicts });
    setConflicts(null);
    setError("");
    setStatus(useSaved ? "Loaded the saved values for the conflicting fields." : "Your draft is ready to save.");
  }
  const selectedZone = initial?.timeZone ?? "Asia/Kolkata";

  function input(name: keyof FormValues, label: string, options: {
    maxLength?: number;
    type?: "date";
    required?: boolean;
    autoComplete?: string;
  } = {}) {
    const message = errors[name];
    return (
      <Field id={name} label={label} error={message}>
        <input id={name} name={name} defaultValue={initial?.[name]} className={control} {...options}
          aria-invalid={Boolean(message)} aria-describedby={message ? `${name}-error` : undefined} />
      </Field>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || conflicts || sessionIssue) return;

    const form = new FormData(event.currentTarget);
    const value = (key: keyof FormValues) => String(form.get(key) ?? "").trim();
    const changed = (key: keyof FormValues) => value(key) !== baseline?.[key]?.trim() ? value(key) : undefined;
    const parsed = initial ? updateWeddingSchema.safeParse({
      expected: baseline,
      groomName: changed("groomName"),
      brideName: changed("brideName"),
      title: changed("title"),
      description: changed("description"),
      weddingDate: changed("weddingDate"),
      timeZone: changed("timeZone"),
      location: { city: changed("location.city"), state: changed("location.state") },
    }) : createWeddingSchema.safeParse({
      groomName: value("groomName"),
      brideName: value("brideName"),
      title: value("title") || undefined,
      description: value("description") || undefined,
      weddingDate: value("weddingDate"),
      timeZone: value("timeZone"),
      location: { city: value("location.city"), state: value("location.state") || undefined },
    });

    setError("");
    setErrors({});
    setStatus("");
    if (!parsed.success) {
      const fields = Object.fromEntries(parsed.error.issues.filter((issue) => issue.path.length)
        .map((issue) => [issue.path.join("."), issue.message]));
      if (initial && !Object.keys(fields).length) {
        setStatus("No changes to save.");
      } else {
        setErrors(fields);
        setError("Check the highlighted fields.");
      }
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/wedding", {
        method: initial ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Expected-User-Id": draftOwnerId,
        },
        body: JSON.stringify(parsed.data),
      });
      const body = await response.json().catch(() => null);
      if (response.ok || (!initial && body?.error?.code === "ALREADY_HAS_WEDDING")) {
        if (initial) {
          startNavigation(() => {
            router.replace("/app/dashboard");
            router.refresh();
          });
        } else {
          router.replace("/app/dashboard");
        }
        return;
      }
      if (response.status === 401) {
        if (!initial) setSessionIssue("expired");
        else router.replace("/login");
        return;
      }
      if (response.status === 409 && body?.error?.code === "ACCOUNT_CHANGED") {
        setSessionIssue("changed");
        return;
      }
      if (response.status === 409 && body?.error?.code === "CONFLICT") {
        setError(body.error.message);
        setConflicts(body.error.details);
        return;
      }
      setError(body?.error?.message ?? (initial ? "We couldn’t save your wedding details. Please try again." : "We couldn’t create your workspace. Please try again."));
      setErrors(body?.error?.details ?? {});
    } catch {
      setError("We couldn’t reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} action="/api/wedding" method="post" noValidate onSubmit={submit} aria-busy={busy} className="mt-7 space-y-6">
      {sessionIssue && (
        <div ref={sessionNotice} tabIndex={-1} role="alert" className="rounded-xl border border-border bg-bg-muted p-4 text-sm leading-6">
          <p className="font-semibold text-primary">{sessionIssue === "expired" ? "Your session ended" : "A different account is signed in"}</p>
          <p className="mt-1 text-text-secondary">
            {sessionIssue === "expired"
              ? "Your draft is still in this tab. Log in with the same account in a new tab, then come back here to finish."
              : "Your draft belongs to the original account. Open your account in a new tab, log out there, then log back in with the original account and return here."}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
            <a href={sessionIssue === "expired" ? "/login" : "/account"} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center ${accountLink}`}>
              {sessionIssue === "expired" ? "Log in (opens in a new tab)" : "Open account (opens in a new tab)"}
            </a>
            <button type="button" onClick={() => void recheckSession()} className={`min-h-11 ${accountLink}`}>Check session</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="rounded-xl border border-border bg-bg-muted p-3 text-sm text-primary">{error}</p>}
      {conflicts && <section data-conflict tabIndex={-1} aria-label="Review conflicting changes" className="space-y-3 rounded-xl border border-border p-4">
        <h3 className="font-semibold">Review the latest saved values</h3>
        <dl>{Object.entries(conflicts).map(([key, saved]) => (
          <div key={key}><dt className="font-medium">{fieldLabels[key as keyof FormValues]}</dt>
            <dd className="break-words whitespace-pre-wrap">{saved || "(empty)"}</dd></div>
        ))}</dl>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={accountButton} onClick={() => reviewChanges(true)}>Use latest values</button>
          <button type="button" className={accountButton} onClick={() => reviewChanges(false)}>Keep my draft</button>
        </div>
      </section>}
      {status && <p role="status" className="rounded-xl border border-border bg-bg-muted p-3 text-sm text-text-secondary">{status}</p>}
      <fieldset disabled={savingSettings} className="min-w-0">
        <legend className="font-serif text-xl font-semibold">The couple</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {input("groomName", "Groom’s name", { maxLength: 100, required: true })}
          {input("brideName", "Bride’s name", { maxLength: 100, required: true })}
        </div>
      </fieldset>
      <fieldset disabled={savingSettings} className="min-w-0 border-t border-border pt-4">
        <legend className="pr-3 font-serif text-xl font-semibold">Dates &amp; location</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {input("weddingDate", "Wedding date", { type: "date", required: true })}
          <Field id="timeZone" label="Timezone" error={errors.timeZone}>
            <select id="timeZone" name="timeZone" defaultValue={selectedZone} className={control}
              aria-invalid={Boolean(errors.timeZone)} aria-describedby={errors.timeZone ? "timeZone-error" : undefined}>
              {timeZones.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              {!timeZones.some(([value]) => value === selectedZone) && <option value={selectedZone}>{selectedZone}</option>}
            </select>
          </Field>
          {input("location.city", "Wedding city", { required: true, maxLength: 120, autoComplete: "address-level2" })}
          {input("location.state", "State or region (optional)", { maxLength: 120, autoComplete: "address-level1" })}
        </div>
      </fieldset>
      <fieldset disabled={savingSettings} className="min-w-0 space-y-4 border-t border-border pt-4">
        <legend className="pr-3 font-serif text-xl font-semibold">Personal touches</legend>
        {input("title", "Wedding title (optional)", { maxLength: 160 })}
        <Field id="description" label="Description (optional)" error={errors.description}>
          <textarea id="description" name="description" defaultValue={initial?.description} rows={3} maxLength={1000} className={control}
            aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? "description-error" : undefined} />
        </Field>
      </fieldset>
      <button type="submit" disabled={busy || Boolean(conflicts) || Boolean(sessionIssue)} className={`w-full cursor-pointer sm:w-auto ${accountButton}`}>
        {initial ? (savingSettings ? "Saving settings…" : "Save settings") : (pending ? "Creating your workspace…" : "Create Wedding Workspace")}
        {initial ? <Save size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
      </button>
    </form>
  );
}
