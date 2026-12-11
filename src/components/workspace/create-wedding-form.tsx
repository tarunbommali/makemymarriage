"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { createWeddingSchema } from "@/modules/weddings/wedding.schemas";
import { accountButton } from "@/components/auth/account-shell";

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

export function CreateWeddingForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function input(name: string, label: string, options: {
    maxLength?: number;
    type?: "date";
    required?: boolean;
    autoComplete?: string;
  } = {}) {
    const message = errors[name];
    return (
      <Field id={name} label={label} error={message}>
        <input id={name} name={name} className={control} {...options}
          aria-invalid={Boolean(message)} aria-describedby={message ? `${name}-error` : undefined} />
      </Field>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    const parsed = createWeddingSchema.safeParse({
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
    if (!parsed.success) {
      const fields = Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."), issue.message]));
      setErrors(fields);
      setError("Check the highlighted fields.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/wedding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = await response.json().catch(() => null);
      if (response.ok || body?.error?.code === "ALREADY_HAS_WEDDING") {
        router.replace("/app/dashboard");
        return;
      }
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      setError(body?.error?.message ?? "We couldn’t create your workspace. Please try again.");
      setErrors(body?.error?.details ?? {});
    } catch {
      setError("We couldn’t reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form action="/api/wedding" method="post" noValidate onSubmit={submit} aria-busy={pending} className="mt-7 space-y-6">
      {error && <p role="alert" className="rounded-xl border border-border bg-bg-muted p-3 text-sm text-primary">{error}</p>}
      <fieldset className="min-w-0">
        <legend className="font-serif text-xl font-semibold">The couple</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {input("groomName", "Groom’s name", { maxLength: 100, required: true })}
          {input("brideName", "Bride’s name", { maxLength: 100, required: true })}
        </div>
      </fieldset>
      <fieldset className="min-w-0 border-t border-border pt-4">
        <legend className="pr-3 font-serif text-xl font-semibold">Dates &amp; location</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {input("weddingDate", "Wedding date", { type: "date", required: true })}
          <Field id="timeZone" label="Timezone" error={errors.timeZone}>
            <select id="timeZone" name="timeZone" defaultValue="Asia/Kolkata" className={control}
              aria-invalid={Boolean(errors.timeZone)} aria-describedby={errors.timeZone ? "timeZone-error" : undefined}>
              <option value="Asia/Kolkata">India (Asia/Kolkata)</option>
              <option value="Asia/Dubai">Dubai (Asia/Dubai)</option>
              <option value="Asia/Singapore">Singapore (Asia/Singapore)</option>
              <option value="Europe/London">London (Europe/London)</option>
              <option value="America/New_York">New York (America/New_York)</option>
              <option value="America/Los_Angeles">Los Angeles (America/Los_Angeles)</option>
              <option value="Australia/Sydney">Sydney (Australia/Sydney)</option>
              <option value="UTC">UTC</option>
            </select>
          </Field>
          {input("location.city", "Wedding city", { required: true, maxLength: 120, autoComplete: "address-level2" })}
          {input("location.state", "State or region (optional)", { maxLength: 120, autoComplete: "address-level1" })}
        </div>
      </fieldset>
      <fieldset className="min-w-0 space-y-4 border-t border-border pt-4">
        <legend className="pr-3 font-serif text-xl font-semibold">Personal touches</legend>
        {input("title", "Wedding title (optional)", { maxLength: 160 })}
        <Field id="description" label="Description (optional)" error={errors.description}>
          <textarea id="description" name="description" rows={3} maxLength={1000} className={control}
            aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? "description-error" : undefined} />
        </Field>
      </fieldset>
      <button type="submit" disabled={pending} className={`w-full cursor-pointer sm:w-auto ${accountButton}`}>
        {pending ? "Creating your workspace…" : "Create Wedding Workspace"}
        <ArrowRight size={16} aria-hidden="true" />
      </button>
    </form>
  );
}
