"use client";

import { CalendarDays, Copy, Link2, MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { accountButton, accountFocus } from "@/components/auth/account-shell";
import { Drawer, drawerActions, drawerSecondaryButton } from "@/components/ui/drawer";
import { CeremonyCheckboxes, type CeremonyOption } from "./ceremony-checkboxes";
import type { GuestDetails } from "@/modules/guests/guest.service";

function ceremonyAssignment(guest: GuestDetails, ceremonies: CeremonyOption[]) {
  const assignedIds = ceremonies.filter(({ id }) => guest.invitedEventIds.includes(id)).map(({ id }) => id);
  return { revision: guest.revision, ceremonies, assignedIds, selectedIds: assignedIds };
}

export function GuestInvitationPanel({ guest, ceremonies, weddingTitle, timeZone }: {
  guest: GuestDetails; ceremonies: CeremonyOption[]; weddingTitle: string; timeZone: string;
}) {
  const router = useRouter();
  const drawer = useRef<HTMLDialogElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const [invitationUrl, setInvitationUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingLink, setLoadingLink] = useState(false);
  const [assignmentError, setAssignmentError] = useState("");
  const [needsAssignmentReview, setNeedsAssignmentReview] = useState(false);
  const [assignmentNotice, setAssignmentNotice] = useState("");
  const [sharingError, setSharingError] = useState("");
  const [notice, setNotice] = useState("");
  const [assignment, setAssignment] = useState(() => ceremonyAssignment(guest, ceremonies));
  const assigned = ceremonies.filter(({ id }) => guest.invitedEventIds.includes(id));
  const endpoint = `/api/guests/${guest.id}`;
  const directNumber = guest.phone.startsWith("+") ? guest.phone.replace(/\D/g, "") : "";
  const message = `Hello ${guest.name}! You’re invited to celebrate ${weddingTitle}. Here’s your personal invitation with your ceremony details: ${invitationUrl}`;

  function editCeremonies() {
    setAssignment(ceremonyAssignment(guest, ceremonies));
    setAssignmentError("");
    setNeedsAssignmentReview(false);
    setAssignmentNotice("");
    setNotice("");
    drawer.current?.showModal();
  }

  function selectCeremony(id: string, checked: boolean) {
    setAssignment((current) => ({
      ...current,
      selectedIds: checked ? [...current.selectedIds, id] : current.selectedIds.filter((selected) => selected !== id),
    }));
  }

  async function reviewAssignments() {
    if (saving) return;
    setSaving(true);
    setAssignmentError("");
    try {
      const options = { cache: "no-store" as const, signal: AbortSignal.timeout(15_000) };
      const [guestResponse, eventsResponse] = await Promise.all([fetch(endpoint, options), fetch("/api/events", options)]);
      const [{ data: latestGuest, error }, { data: latestCeremonies }] = await Promise.all([
        guestResponse.json(), eventsResponse.json(),
      ]);
      if (!guestResponse.ok || !eventsResponse.ok) {
        setAssignmentError(error?.message ?? "Couldn’t reload the latest ceremony selections. Try again.");
        return;
      }
      const latest = ceremonyAssignment(latestGuest, latestCeremonies);
      const selectedIds = latest.ceremonies.filter(({ id }) => {
        const selected = assignment.selectedIds.includes(id);
        return selected !== assignment.assignedIds.includes(id) ? selected : latest.assignedIds.includes(id);
      }).map(({ id }) => id);
      setAssignment({ ...latest, selectedIds });
      setNeedsAssignmentReview(false);
      setAssignmentNotice("Latest selections loaded. Review the ceremonies before saving.");
      router.refresh();
    } catch {
      setAssignmentError("Couldn’t reload the latest ceremony selections. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function saveCeremonies(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || needsAssignmentReview) return;
    setSaving(true);
    setAssignmentError("");
    setAssignmentNotice("");
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "If-Match": `"${assignment.revision}"` },
        body: JSON.stringify({ invitedEventIds: assignment.selectedIds }),
      });
      const result = await response.json();
      if (!response.ok) {
        setAssignmentError(result.error?.message ?? "Couldn’t save your ceremony selection.");
        if (response.status === 409 || result.error?.details?.invitedEventIds) setNeedsAssignmentReview(true);
        return;
      }
      drawer.current?.close();
      setNotice("Ceremonies saved.");
      router.refresh();
    } catch {
      setAssignmentError("Couldn’t save your ceremony selection. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function showLink() {
    setSharingError("");
    setLoadingLink(true);
    try {
      const response = await fetch(`${endpoint}/invitation-link`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) {
        setSharingError(result.error?.message ?? "Couldn’t load the invitation link.");
        return;
      }
      setInvitationUrl(result.data.url);
    } catch {
      setSharingError("Couldn’t load the invitation link. Try again.");
    } finally {
      setLoadingLink(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(invitationUrl);
      setNotice("Invitation link copied.");
    } catch {
      linkInput.current?.select();
      setNotice("The link is selected. Copy it using your browser or keyboard.");
    }
  }

  return (
    <section className="grid min-w-0 gap-5 rounded-2xl border border-border bg-bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-primary">Guest invitation</h2>
          <p className="mt-1 text-sm text-text-secondary">Choose the ceremonies this household can see on its personal invitation.</p>
        </div>
        <button type="button" className={drawerSecondaryButton} onClick={editCeremonies}>
          <CalendarDays size={17} aria-hidden="true" /> Assign ceremonies
        </button>
      </div>
      {assigned.length ? (
        <ul aria-label="Invited ceremonies" className="flex flex-wrap gap-2">
          {assigned.map(({ id, name }) => {
            const response = guest.eventRsvps.find(({ eventId }) => eventId === id);
            const status = response?.status === "ATTENDING" ? `${response.attendingCount} confirmed` :
              response?.status === "NOT_ATTENDING" ? "Declined" : "Pending";
            return <li className="rounded-full bg-bg-selected px-3 py-1.5 text-sm wrap-anywhere text-primary" key={id}><strong>{name}</strong> · {status}</li>;
          })}
        </ul>
      ) : <p className="text-sm text-text-secondary">No ceremonies assigned.</p>}
      <div className="grid gap-3 border-t border-border pt-4">
        <h3 className="font-semibold text-primary">Personal invitation link</h3>
        {invitationUrl ? (
          <>
            <input ref={linkInput} aria-label="Personal invitation link" readOnly value={invitationUrl}
              className={`min-h-11 w-full min-w-0 rounded-xl border border-control-border bg-bg-muted px-3 text-sm ${accountFocus}`} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={drawerSecondaryButton} onClick={() => void copyLink()}>
                <Copy size={16} aria-hidden="true" /> Copy link
              </button>
              <a className={`${drawerSecondaryButton} border-whatsapp`} href={`https://wa.me/${directNumber}?text=${encodeURIComponent(message)}`}
                target="_blank" rel="noopener noreferrer">
                <MessageCircle size={17} aria-hidden="true" /> Share on WhatsApp
              </a>
            </div>
          </>
        ) : (
          <button type="button" className={`${drawerSecondaryButton} w-fit`} disabled={loadingLink} onClick={() => void showLink()}>
            <Link2 size={17} aria-hidden="true" /> {loadingLink ? "Loading link…" : "Show invitation link"}
          </button>
        )}
        {sharingError && <p role="alert" className="text-sm text-primary">{sharingError}</p>}
        <p role="status" className={notice ? "text-sm font-medium text-primary" : "sr-only"}>{notice}</p>
      </div>
      <Drawer dialogRef={drawer} title="Assign ceremonies" busy={saving}>
        <form className="grid gap-4" onSubmit={saveCeremonies}>
          <CeremonyCheckboxes ceremonies={assignment.ceremonies} timeZone={timeZone} legend={`Ceremonies for ${guest.name}`}
            disabled={saving || needsAssignmentReview} selection={{ ids: assignment.selectedIds, onChange: selectCeremony }} />
          {assignmentError && <p role="alert" className="rounded-xl bg-bg-muted p-3 text-sm text-primary">{assignmentError}</p>}
          {assignmentNotice && <p role="status" className="text-sm text-text-secondary">{assignmentNotice}</p>}
          <div className={drawerActions}>
            {needsAssignmentReview ? (
              <button className={accountButton} type="button" disabled={saving} onClick={() => void reviewAssignments()}>
                {saving ? "Refreshing…" : "Review latest assignments"}
              </button>
            ) : (
              <button className={accountButton} type="submit" disabled={saving || assignment.ceremonies.length === 0}>
                {saving ? "Saving…" : "Save ceremonies"}
              </button>
            )}
            <button className={drawerSecondaryButton} type="button" disabled={saving} onClick={() => drawer.current?.close()}>Cancel</button>
          </div>
        </form>
      </Drawer>
    </section>
  );
}
