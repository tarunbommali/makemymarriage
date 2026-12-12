"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Mail, UserPlus, Users } from "lucide-react";
import { accountButton, accountFocus } from "@/components/auth/account-shell";
import { Drawer, drawerActions, drawerSecondaryButton } from "@/components/ui/drawer";
import type { MemberRole } from "@/modules/members/members.schemas";
import type { PendingMemberInvite, WeddingMember } from "@/modules/members/members.types";

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });
const field = "min-h-11 w-full rounded-xl border border-control-border bg-bg-surface px-3 text-text-primary focus:outline-2 focus:outline-primary disabled:bg-bg-muted";
const rowButton = `inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-primary hover:bg-bg-selected disabled:cursor-not-allowed disabled:opacity-50 ${accountFocus}`;

type Change = { path: string; method: string; message: string; body?: object; drawer?: HTMLDialogElement | null };

export function MembersPanel({ members, invites, viewerId }: {
  members: WeddingMember[];
  invites: PendingMemberInvite[];
  viewerId: string;
}) {
  const router = useRouter();
  const inviteDialog = useRef<HTMLDialogElement>(null);
  const removeDialog = useRef<HTMLDialogElement>(null);
  const inviteForm = useRef<HTMLFormElement>(null);
  const notice = useRef<HTMLParagraphElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [drawerError, setDrawerError] = useState("");
  const [removeTarget, setRemoveTarget] = useState<{ name: string; path: string } | null>(null);
  const adminCount = members.filter(({ role }) => role === "ADMIN").length;

  async function change({ path, method, body, message, drawer }: Change) {
    if (busy) return;
    setBusy(true);
    setStatus("");
    setError("");
    setDrawerError("");

    try {
      const response = await fetch(path, {
        method,
        ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error?.message ?? "The change could not be saved. Please try again.");
      }

      if (drawer === inviteDialog.current) inviteForm.current?.reset();
      drawer?.close();
      setStatus(message);
      router.refresh();
    } catch (issue) {
      const message = issue instanceof Error ? issue.message : "Please try again.";
      if (drawer) setDrawerError(message);
      else {
        setError(message);
        notice.current?.focus();
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function sendInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void change({
      path: "/api/members/invitations", method: "POST", body: Object.fromEntries(values),
      message: "Invitation sent.", drawer: inviteDialog.current,
    });
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-primary sm:text-4xl">Wedding members</h1>
          <p className="mt-2 text-sm leading-6 text-text-secondary">Invite family to help plan and manage who can change access.</p>
        </div>
        <button type="button" className={`cursor-pointer ${accountButton}`} onClick={() => {
          setDrawerError("");
          inviteDialog.current?.showModal();
        }}>
          <UserPlus size={17} aria-hidden="true" /> Invite member
        </button>
      </div>
      <p ref={notice} tabIndex={-1} role="alert" hidden={!error} className="rounded-xl border border-border bg-bg-muted p-3 text-sm text-primary">{error}</p>
      <p role="status" className={status ? "rounded-xl border border-border bg-bg-muted p-3 text-sm text-primary" : "sr-only"}>{status}</p>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-bg-surface">
        <h2 className="flex items-center gap-2 border-b border-border px-4 py-4 font-serif text-xl font-semibold text-primary sm:px-6">
          <Users size={18} aria-hidden="true" /> Active members ({members.length})
        </h2>
        <ul className="divide-y divide-border">
          {members.map(({ membershipId, user, role, joinedAt }) => {
            const lastAdmin = role === "ADMIN" && adminCount === 1;
            const endpoint = `/api/members/${membershipId}`;
            return (
              <li key={membershipId} className="grid min-w-0 gap-3 px-4 py-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_8rem_9rem_5rem] md:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-bg-selected text-sm font-semibold text-primary" aria-hidden="true">
                    {Array.from(user.name.trim())[0]?.toUpperCase() || "?"}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold break-words">{user.name}{user.id === viewerId && <span className="ml-1 text-xs text-text-secondary">(you)</span>}</p>
                    <p className="text-sm break-all text-text-secondary">{user.email}</p>
                  </div>
                </div>
                <p className="text-xs text-text-secondary">Joined <time dateTime={joinedAt}>{dateFormat.format(new Date(joinedAt))}</time></p>
                <div>
                  <select value={role} disabled={busy || lastAdmin} aria-label={`Role for ${user.name}`}
                    title={lastAdmin ? "Keep at least one Admin" : undefined} className={`${field} text-sm`}
                    onChange={(event) => {
                      const role = event.target.value as MemberRole;
                      void change({ path: endpoint, method: "PATCH", body: { role }, message: "Role updated." });
                    }}>
                    <option value="ADMIN">Admin</option>
                    <option value="MANAGER">Manager</option>
                  </select>
                  {lastAdmin && <p className="mt-1 text-xs text-text-secondary">Last Admin</p>}
                </div>
                <button type="button" disabled={busy || lastAdmin} className={`${rowButton} justify-self-start`}
                  aria-label={`Remove ${user.name}`} title={lastAdmin ? "Keep at least one Admin" : undefined}
                  onClick={() => {
                    setDrawerError("");
                    setRemoveTarget({ name: user.name, path: endpoint });
                    removeDialog.current?.showModal();
                  }}>
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-bg-surface">
        <h2 className="flex items-center gap-2 border-b border-border px-4 py-4 font-serif text-xl font-semibold text-primary sm:px-6">
          <Mail size={18} aria-hidden="true" /> Pending email invitations
        </h2>
        {invites.length === 0 ? <p className="px-4 py-5 text-sm text-text-secondary sm:px-6">No invitations are pending.</p> : (
          <ul className="divide-y divide-border">
            {invites.map(({ invitationId, email, role, expiresAt }) => {
              const endpoint = `/api/members/invitations/${invitationId}`;
              return (
                <li key={invitationId} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 px-4 py-3 sm:px-6">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold break-all">{email}</p>
                    <p className="mt-1 text-xs text-text-secondary">
                      {role === "ADMIN" ? "Admin" : "Manager"} · Expires <time dateTime={expiresAt}>{dateFormat.format(new Date(expiresAt))}</time>
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button type="button" className={rowButton} disabled={busy} aria-label={`Revoke invitation to ${email}`}
                      onClick={() => void change({ path: endpoint, method: "DELETE", message: "Invitation revoked." })}>Revoke</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Drawer dialogRef={inviteDialog} title="Invite a member" busy={busy}>
        <form ref={inviteForm} method="dialog" onSubmit={sendInvite} className="grid gap-4" aria-busy={busy}>
          {drawerError && <p role="alert" className="rounded-xl bg-bg-muted p-3 text-sm text-primary">{drawerError}</p>}
          <label className="grid gap-1.5 text-sm font-semibold">
            Email address
            <input name="email" type="email" autoComplete="email" maxLength={254} required className={field} />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">
            Role
            <select name="role" defaultValue="MANAGER" className={field} aria-describedby="role-description">
              <option value="MANAGER">Manager</option>
              <option value="ADMIN">Admin</option>
            </select>
          </label>
          <p id="role-description" className="text-xs leading-5 text-text-secondary">Managers can help plan. Admins can also invite people and manage access.</p>
          <div className={drawerActions}>
            <button type="submit" disabled={busy} className={accountButton}>{busy ? "Sending invitation…" : "Send invitation"}</button>
            <button type="button" disabled={busy} className={drawerSecondaryButton} onClick={() => inviteDialog.current?.close()}>Cancel</button>
          </div>
        </form>
      </Drawer>
      <Drawer dialogRef={removeDialog} title="Remove this member?" busy={busy}>
        <div className="grid gap-4">
          <p className="text-sm leading-6 wrap-anywhere text-text-secondary">{removeTarget?.name} will lose access to this wedding workspace.</p>
          {drawerError && <p role="alert" className="text-sm text-primary">{drawerError}</p>}
          <div className={drawerActions}>
            <button type="button" disabled={busy || !removeTarget} className={accountButton} onClick={() => {
              if (removeTarget) {
                void change({ path: removeTarget.path, method: "DELETE", message: "Member removed.", drawer: removeDialog.current });
              }
            }}>{busy ? "Removing…" : "Remove member"}</button>
            <button type="button" disabled={busy} className={drawerSecondaryButton} onClick={() => removeDialog.current?.close()} autoFocus>Cancel</button>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
