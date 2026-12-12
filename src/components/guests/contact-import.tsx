"use client";

import { ContactRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { accountButton } from "@/components/auth/account-shell";
import { Drawer, drawerActions, drawerSecondaryButton } from "@/components/ui/drawer";
import { contactGuestSchema, contactImportLimit, csvContactImportLimit, importContactsSchema, type ContactGuest } from "@/modules/guests/guest.schemas";
import { parseGoogleContactsCsv } from "@/modules/guests/google-contacts-csv";

type PickedContact = { name?: string[]; tel?: string[] };
type ContactsNavigator = Navigator & {
  contacts?: { select(fields: ("name" | "tel")[], options: { multiple: boolean }): Promise<PickedContact[]> };
};
type Draft = ContactGuest & { id: number; numbers: string[] };

const input = "mt-1 min-h-11 w-full min-w-0 rounded-xl border border-control-border bg-bg-surface px-3 py-2 text-base focus:outline-2 focus:outline-primary aria-invalid:border-error";
const maxCsvBytes = 2 * 1024 * 1024;
const reviewPageSize = 50;

function draftContact(name: string, phones: string[], id: number): Draft {
  const numbers = Array.from(new Set(phones.map((value) => value.trim()).filter(Boolean)));
  return {
    id,
    name,
    phone: numbers.find((value) => contactGuestSchema.shape.phone.safeParse(value).success) ?? numbers[0] ?? "",
    numbers,
  };
}

export function ContactImport({ draftOwnerId }: { draftOwnerId: string }) {
  const router = useRouter();
  const editor = useRef<HTMLDialogElement>(null);
  const formId = useId();
  const [supported, setSupported] = useState(false);
  const [draft, setDraft] = useState<Draft[]>([]);
  const [reviewPage, setReviewPage] = useState(0);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [opening, setOpening] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [outcome, setOutcome] = useState("");
  const reviewStart = reviewPage * reviewPageSize;
  const reviewEnd = Math.min(reviewStart + reviewPageSize, draft.length);

  function clearDraft() {
    setDraft([]);
    setReviewPage(0);
    setIssues({});
    setMessage("");
  }

  function open() {
    clearDraft();
    setOutcome("");
    setSupported(window.isSecureContext && window.top === window &&
      typeof (navigator as ContactsNavigator).contacts?.select === "function");
    editor.current?.showModal();
  }

  async function pick() {
    const picker = (navigator as ContactsNavigator).contacts;
    if (!picker || opening || saving) return;
    setMessage("");
    setOpening(true);
    try {
      const contacts = await picker.select(["name", "tel"], { multiple: true });
      if (contacts.length === 0) return;
      if (contacts.length > contactImportLimit) {
        setMessage(`Select up to ${contactImportLimit} contacts at a time.`);
        return;
      }
      setIssues({});
      setReviewPage(0);
      setDraft(contacts.map(({ name, tel }, index) =>
        draftContact(name?.find((value) => value.trim())?.trim() ?? "", tel ?? [], index),
      ));
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setMessage("Couldn’t open your contacts. Try again or add guests manually.");
      }
    } finally {
      setOpening(false);
    }
  }

  async function readCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || opening || saving) return;
    if (!file.name.toLowerCase().endsWith(".csv") || file.size > maxCsvBytes) {
      setMessage("Choose a Google Contacts CSV no larger than 2 MB.");
      return;
    }

    setOpening(true);
    setMessage("");
    try {
      const contacts = parseGoogleContactsCsv(await file.text(), csvContactImportLimit);
      setIssues({});
      setReviewPage(0);
      setDraft(contacts.map(({ name, numbers }, index) => draftContact(name, numbers, index)));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Couldn’t read the CSV file.");
    } finally {
      setOpening(false);
    }
  }

  function change(id: number, field: keyof ContactGuest, value: string) {
    setDraft((current) => current.map((row) => row.id === id ? { ...row, [field]: value } : row));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (opening || saving) return;

    setMessage("");
    setIssues({});
    const parsed = importContactsSchema.safeParse({
      contacts: draft.map(({ name, phone }) => ({ name, phone })),
    });
    if (!parsed.success) {
      setIssues(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."), issue.message])));
      const firstInvalidRow = parsed.error.issues[0]?.path[1];
      if (typeof firstInvalidRow === "number") setReviewPage(Math.floor(firstInvalidRow / reviewPageSize));
      setMessage("Check the highlighted contacts before importing.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/guests/import-contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Expected-User-Id": draftOwnerId },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error?.message ?? "Couldn’t import those contacts. Please try again.");
        setIssues(result.error?.details ?? {});
        return;
      }

      const { imported, skippedDuplicates } = result.data;
      setOutcome(`${imported} ${imported === 1 ? "guest" : "guests"} added.${skippedDuplicates ? ` Skipped ${skippedDuplicates} ${skippedDuplicates === 1 ? "duplicate phone number" : "duplicate phone numbers"}.` : ""}`);
      editor.current?.close();
      router.refresh();
    } catch {
      setMessage("Couldn’t reach the server. Check the guest list before retrying.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button type="button" className={drawerSecondaryButton} onClick={open}>
        <ContactRound size={17} aria-hidden="true" /> Import contacts
      </button>
      <p role="status" className={outcome ? "basis-full text-sm font-medium text-primary" : "sr-only"}>{outcome}</p>
      <Drawer dialogRef={editor} title="Import contacts" busy={opening || saving} onClose={clearDraft}>
        <p className="text-sm leading-6 text-text-secondary">Upload a Google Contacts CSV, then review the names and phone numbers before saving. Duplicate phone numbers in this wedding are skipped.</p>
        <div className="mt-4">
          <label htmlFor={`${formId}-csv`} className="text-sm font-semibold">Google Contacts CSV</label>
          <input id={`${formId}-csv`} type="file" accept=".csv,text/csv" className={`${input} file:mr-3 file:font-semibold file:text-primary`}
            onChange={(event) => void readCsv(event)} disabled={opening || saving} aria-describedby={`${formId}-csv-help`} />
          <p id={`${formId}-csv-help`} className="mt-1 text-xs text-text-secondary">Up to {csvContactImportLimit.toLocaleString("en-IN")} contacts per file (2 MB). Only names and phone numbers are imported.</p>
        </div>
        {message && <p role="alert" className="mt-3 rounded-xl bg-bg-muted p-3 text-sm text-primary">{message}</p>}
        {supported && (
          <button className={`mt-4 ${drawerSecondaryButton}`} type="button" onClick={() => void pick()} disabled={opening || saving}>
            Choose from this device
          </button>
        )}
        {draft.length > 0 && (
          <form onSubmit={save} noValidate className="mt-4 grid gap-4" aria-busy={saving}>
            {draft.length > reviewPageSize && (
              <nav aria-label="Contact preview pages" className="flex flex-wrap items-center gap-2">
                <button type="button" className={drawerSecondaryButton} disabled={opening || saving || reviewPage === 0}
                  onClick={() => setReviewPage(reviewPage - 1)}>Previous</button>
                <button type="button" className={drawerSecondaryButton} disabled={opening || saving || reviewEnd === draft.length}
                  onClick={() => setReviewPage(reviewPage + 1)}>Next</button>
                <p aria-live="polite" className="text-sm text-text-secondary">Showing {reviewStart + 1}–{reviewEnd} of {draft.length.toLocaleString("en-IN")} contacts</p>
              </nav>
            )}
            <ul className="divide-y divide-border rounded-xl border border-border">
              {draft.slice(reviewStart, reviewEnd).map((row, offset) => {
                const index = reviewStart + offset;
                return (
                  <li key={row.id} className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
                    {(["name", "phone"] as const).map((field) => {
                      const id = `${formId}-${row.id}-${field}`;
                      const error = issues[`contacts.${index}.${field}`];
                      return (
                        <div key={field}>
                          <label htmlFor={id} className="text-sm font-semibold">{field === "name" ? "Name" : "Phone"}</label>
                          <input id={id} type={field === "phone" ? "tel" : "text"} value={row[field]} className={input}
                            maxLength={field === "phone" ? 40 : 160} disabled={saving} aria-invalid={Boolean(error)}
                            aria-describedby={error ? `${id}-error` : undefined}
                            onChange={(event) => change(row.id, field, event.target.value)} />
                          {field === "phone" && row.numbers.length > 1 && (
                            <select value={row.numbers.includes(row.phone) ? row.phone : ""} aria-label={`Choose a saved number for contact ${index + 1}`}
                              disabled={saving} className={`${input} text-sm`} onChange={(event) => change(row.id, "phone", event.target.value)}>
                              <option value="" disabled>Choose a saved number</option>
                              {row.numbers.map((number) => <option key={number} value={number}>{number}</option>)}
                            </select>
                          )}
                          {error && <p id={`${id}-error`} className="mt-1 text-xs text-primary">{error}</p>}
                        </div>
                      );
                    })}
                    <button type="button" className={`w-fit sm:mt-6 ${drawerSecondaryButton}`} disabled={saving}
                      aria-label={`Remove contact ${index + 1}`} onClick={() => {
                        setIssues({});
                        if (reviewStart === draft.length - 1 && reviewPage > 0) setReviewPage(reviewPage - 1);
                        setDraft((current) => current.filter(({ id }) => id !== row.id));
                      }}>Remove</button>
                  </li>
                );
              })}
            </ul>
            <div className={drawerActions}>
              <p className="basis-full text-sm text-text-secondary">Each contact starts with an allowance of one guest.</p>
              <button type="submit" disabled={opening || saving} className={accountButton}>{saving ? "Importing…" : `Import ${draft.length.toLocaleString("en-IN")} ${draft.length === 1 ? "contact" : "contacts"}`}</button>
            </div>
          </form>
        )}
      </Drawer>
    </>
  );
}
