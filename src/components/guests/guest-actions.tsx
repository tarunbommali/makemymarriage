"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { accountButton } from "@/components/auth/account-shell";
import { Drawer, drawerActions, drawerSecondaryButton } from "@/components/ui/drawer";
import { CeremonyCheckboxes, type CeremonyOption } from "./ceremony-checkboxes";
import { createGuestSchema, updateGuestSchema } from "@/modules/guests/guest.schemas";
import type { GuestDetails } from "@/modules/guests/guest.service";

const inputStyle = "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-control-border bg-bg-surface px-3 py-2 text-base text-text-primary focus:outline-2 focus:outline-primary aria-invalid:border-error";

export function GuestActions({ guest, draftOwnerId, ceremonyOptions }: {
  guest?: GuestDetails;
  draftOwnerId: string;
  ceremonyOptions: { ceremonies: CeremonyOption[]; timeZone: string };
}) {
  const router = useRouter();
  const fieldPrefix = useId();
  const editor = useRef<HTMLDialogElement>(null);
  const remove = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const original = useRef(guest);
  const [stale, setStale] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const dialog = editor.current?.open ? editor.current : remove.current;
    const target = dialog?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? dialog?.querySelector<HTMLElement>('[role="alert"]');
    if (dialog?.open && target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "center" });
    }
  }, [errors, message]);

  function open(dialog: HTMLDialogElement | null) {
    original.current = guest;
    setStale(false);
    setMessage("");
    setErrors({});
    form.current?.reset();
    dialog?.showModal();
  }

  function handleLostAccess(response: Response) {
    if (response.status !== 401 && (response.status !== 404 || !guest)) return false;
    editor.current?.close();
    remove.current?.close();
    router.replace(response.status === 401 ? "/login" : "/app/guests");
    router.refresh();
    return true;
  }

  async function reviewLatest() {
    const previous = original.current;
    if (!previous || pending) return;
    setPending(true);
    try {
      const response = await fetch(`/api/guests/${previous.id}`, { cache: "no-store" });
      if (handleLostAccess(response)) return;
      if (!response.ok) throw new Error();
      const { data: latest }: { data: GuestDetails } = await response.json();
      if (remove.current?.open) {
        remove.current.close();
        router.refresh();
        return;
      }
      const differences: string[] = [];
      for (const key of ["name", "email", "phone", "maxGuests", "notes"] as const) {
        const field = form.current?.elements.namedItem(key);
        if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) continue;
        const saved = String(latest[key]);
        if (field.value.trim() === String(previous[key])) field.value = saved;
        else if (saved !== String(previous[key]) && saved !== field.value.trim()) {
          differences.push(`${field.labels?.[0]?.textContent ?? key}: ${saved || "(empty)"}`);
        }
      }
      const previousCeremonies = new Set(previous.invitedEventIds);
      const latestCeremonies = new Set(latest.invitedEventIds);
      for (const checkbox of form.current?.querySelectorAll<HTMLInputElement>('input[name="invitedEventIds"]') ?? []) {
        if (checkbox.checked === previousCeremonies.has(checkbox.value)) {
          checkbox.checked = latestCeremonies.has(checkbox.value);
        }
      }
      original.current = latest;
      setStale(false);
      setMessage(["Latest changes loaded. Review your draft before saving.", ...differences].join("\n"));
    } catch {
      setMessage("Couldn't load the latest guest details. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function mutate(method: "POST" | "PATCH" | "DELETE", body?: object) {
    if (pending || stale) return;
    setPending(true);
    setErrors({});
    setMessage("");
    try {
      const response = await fetch(guest ? `/api/guests/${guest.id}` : "/api/guests", {
        method,
        headers: {
          ...(body && { "Content-Type": "application/json" }),
          ...(original.current ? { "If-Match": `"${original.current.revision}"` } : { "X-Expected-User-Id": draftOwnerId }),
        },
        ...(body && { body: JSON.stringify(body) }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const ceremonyUnavailable = response.status === 404 && Boolean(result?.error?.details?.invitedEventIds);
        if (!ceremonyUnavailable && handleLostAccess(response)) return;
        setStale(response.status === 409 && result?.error?.code === "CONFLICT");
        setMessage(result?.error?.message ?? "Couldn’t save the change. Please try again.");
        setErrors(result?.error?.details ?? {});
        if (ceremonyUnavailable || (method === "POST" && response.status === 404)) router.refresh();
        return;
      }
      if (method === "DELETE") {
        remove.current?.close();
        router.replace("/app/guests");
        router.refresh();
      } else {
        editor.current?.close();
        if (guest) router.refresh();
        else router.push(`/app/guests/${result.data.id}`);
      }
    } catch {
      setMessage("Couldn’t reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  function save(submission: FormEvent<HTMLFormElement>) {
    submission.preventDefault();
    if (pending || stale) return;
    const form = new FormData(submission.currentTarget);
    const value = (field: string) => String(form.get(field) ?? "").trim();
    const details = {
      name: value("name"), email: value("email"), phone: value("phone"),
      maxGuests: Number(value("maxGuests")), notes: value("notes"),
    };
    const baseline = original.current;
    const invitedEventIds = form.getAll("invitedEventIds").map(String);
    const assignedActiveIds = ceremonyOptions.ceremonies
      .filter(({ id }) => baseline?.invitedEventIds.includes(id)).map(({ id }) => id);
    const ceremoniesChanged = invitedEventIds.length !== assignedActiveIds.length ||
      invitedEventIds.some((id) => !assignedActiveIds.includes(id));
    const input = baseline ? Object.fromEntries(Object.entries(details)
      .filter(([key, val]) => val !== baseline[key as keyof typeof details])) : details;
    const payload = baseline && !ceremoniesChanged ? input : { ...input, invitedEventIds };
    if (guest && !Object.keys(payload).length) {
      editor.current?.close();
      return;
    }

    const parsed = (guest ? updateGuestSchema : createGuestSchema).safeParse(payload);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."), issue.message])));
      setMessage("Check the highlighted fields.");
      return;
    }
    void mutate(guest ? "PATCH" : "POST", parsed.data);
  }

  function input(name: "name" | "email" | "phone" | "maxGuests", label: string) {
    const id = `${fieldPrefix}-${name}`;
    return (
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
        <input id={id} name={name} defaultValue={guest?.[name] ?? (name === "maxGuests" ? 1 : "")} className={inputStyle}
          disabled={pending}
          type={name === "maxGuests" ? "number" : name === "name" ? "text" : name === "phone" ? "tel" : "email"}
          {...(name === "maxGuests" ? { min: 1, max: 10_000, step: 1 } : { maxLength: name === "email" ? 254 : name === "phone" ? 40 : 160 })}
          required={name === "name" || name === "maxGuests"}
          aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${id}-error` : undefined} />
        {errors[name] && <p id={`${id}-error`} className="mt-1 text-xs text-primary">{errors[name]}</p>}
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={accountButton} onClick={() => open(editor.current)}>
          {guest ? <Pencil size={16} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
          {guest ? "Edit guest" : "Add guest"}
        </button>
        {guest && <button type="button" className={drawerSecondaryButton} onClick={() => open(remove.current)}><Trash2 size={16} aria-hidden="true" /> Delete</button>}
      </div>
      <Drawer dialogRef={editor} title={guest ? "Edit guest" : "Add a guest"} busy={pending}>
        <form ref={form} method="dialog" onSubmit={save} noValidate aria-busy={pending} className="grid gap-4">
          {message && <p role="alert" tabIndex={-1} className="rounded-lg bg-bg-muted p-3 text-sm whitespace-pre-wrap wrap-anywhere text-primary">{message}</p>}
          {stale && <button type="button" disabled={pending} className={drawerSecondaryButton} onClick={reviewLatest}>Review latest changes</button>}
          {input("name", "Guest or family name")}
          <div className="grid gap-4 sm:grid-cols-2">
            {input("email", "Email (optional)")}
            {input("phone", "Phone (optional)")}
          </div>
          {input("maxGuests", "Maximum guests on this invitation")}
          <CeremonyCheckboxes {...ceremonyOptions} legend="Ceremonies (optional)" disabled={pending}
            defaultSelected={guest?.invitedEventIds} error={errors.invitedEventIds} />
          <div>
            <label htmlFor={`${fieldPrefix}-notes`} className="block text-sm font-semibold">Private notes (optional)</label>
            <textarea id={`${fieldPrefix}-notes`} name="notes" rows={4} maxLength={2000} defaultValue={guest?.notes}
              disabled={pending} className={inputStyle} aria-invalid={Boolean(errors.notes)} aria-describedby={errors.notes ? `${fieldPrefix}-notes-error` : undefined} />
            {errors.notes && <p id={`${fieldPrefix}-notes-error`} className="mt-1 text-xs text-primary">{errors.notes}</p>}
          </div>
          <div className={drawerActions}>
            <button type="submit" disabled={pending || stale} className={accountButton}>{pending ? "Saving…" : guest ? "Save changes" : "Add guest"}</button>
            <button type="button" disabled={pending} className={drawerSecondaryButton} onClick={() => editor.current?.close()}>Cancel</button>
          </div>
        </form>
      </Drawer>
      {guest && <Drawer dialogRef={remove} title="Delete this guest?" busy={pending}>
        <div className="grid gap-4">
          <p className="text-sm leading-6 wrap-anywhere text-text-secondary">{guest.name} will be permanently removed from the guest list.</p>
          {message && <p role="alert" tabIndex={-1} className="text-sm text-primary">{message}</p>}
          {stale && <button type="button" disabled={pending} className={drawerSecondaryButton} onClick={reviewLatest}>Review latest guest details</button>}
          <div className={drawerActions}>
            <button type="button" disabled={pending || stale} className={accountButton} onClick={() => void mutate("DELETE")}>{pending ? "Deleting…" : "Delete guest"}</button>
            <button type="button" disabled={pending} className={drawerSecondaryButton} onClick={() => remove.current?.close()} autoFocus>Cancel</button>
          </div>
        </div>
      </Drawer>}
    </>
  );
}
