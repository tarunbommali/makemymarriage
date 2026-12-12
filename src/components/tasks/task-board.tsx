"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Circle, Pencil, Plus, Trash2 } from "lucide-react";
import { accountButton, accountFocus, accountLink } from "@/components/auth/account-shell";
import { Drawer, drawerActions, drawerSecondaryButton } from "@/components/ui/drawer";
import { eventInputTime } from "@/modules/events/event-time";
import { createTaskSchema, taskPriorities, taskStatuses, updateTaskSchema } from "@/modules/tasks/task.schemas";
import type { TaskDetails } from "@/modules/tasks/task.service";

type Option = { id: string; name: string; archived?: boolean };
const field = "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-control-border bg-bg-surface px-3 py-2 text-base font-normal text-text-primary focus:outline-2 focus:outline-primary";
const secondary = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-bg-surface px-3 text-sm font-semibold text-primary hover:bg-bg-selected disabled:opacity-60 ${accountFocus}`;

export function TaskBoard({ tasks, members, events, timeZone, eventId, today, draftOwnerId }: {
  tasks: TaskDetails[]; members: Option[]; events: Option[]; timeZone: string; eventId?: string; today: string; draftOwnerId: string;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [task, setTask] = useState<TaskDetails | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [deleteRequested, setDeleteRequested] = useState(false);
  const formatDate = new Intl.DateTimeFormat("en-IN", { timeZone, dateStyle: "medium" });
  const localDate = (value: string | null) => value ? eventInputTime(value, timeZone).slice(0, 10) : "";

  function open(row: TaskDetails | null) {
    form.current?.reset();
    setTask(row);
    setFormError("");
    setDeleteRequested(false);
    dialog.current?.showModal();
  }

  async function mutate(method: string, row: TaskDetails | null, body?: object, fromDialog = false) {
    if (pending) return;
    setPending(true);
    setError("");
    setFormError("");
    try {
      const res = await fetch(row ? `/api/tasks/${row.id}` : "/api/tasks", {
        method,
        headers: {
          ...(body && { "Content-Type": "application/json" }),
          ...(row ? { "If-Match": `"${row.revision}"` } : { "X-Expected-User-Id": draftOwnerId }),
        },
        ...(body && { body: JSON.stringify(body) }),
      });
      if (!res.ok) {
        const result = await res.json().catch(() => null);
        throw new Error(result?.error?.message ?? "The task couldn’t be saved. Please try again.");
      }
      if (fromDialog) dialog.current?.close();
      router.refresh();
    } catch (issue) {
      const message = issue instanceof Error ? issue.message : "Please try again.";
      if (fromDialog) setFormError(message);
      else setError(message);
    } finally {
      setPending(false);
    }
  }

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || deleteRequested) return;
    const fields = new FormData(e.currentTarget);
    const value = (name: string) => String(fields.get(name) ?? "").trim();
    const input = {
      title: value("title"), description: value("description"), priority: value("priority"), status: value("status"),
      dueDate: value("dueDate") || null, eventId: value("eventId") || null, assignedMembershipId: value("assignedMembershipId") || null,
    };
    const initial = task ? { ...task, dueDate: localDate(task.dueDate) || null } : null;
    const body = initial ? Object.fromEntries(Object.entries(input)
      .filter(([key, entry]) => entry !== initial[key as keyof typeof input])) : input;
    if (initial && !Object.keys(body).length) {
      dialog.current?.close();
      return;
    }
    const parsed = (task ? updateTaskSchema : createTaskSchema).safeParse(body);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check the task details.");
      return;
    }
    void mutate(task ? "PATCH" : "POST", task, parsed.data, true);
  }

  return (
    <div className="grid gap-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => open(null)} className={accountButton}><Plus size={17} aria-hidden="true" /> Add task</button>
      </div>
      {error && <p role="alert" className="rounded-xl border border-border bg-bg-muted p-3 text-sm text-primary">{error}</p>}
      {tasks.length ? <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-bg-surface">
        {tasks.map((row) => {
          const completed = row.status === "COMPLETED";
          const due = row.dueDate ? formatDate.format(new Date(row.dueDate)) : null;
          const overdue = !completed && row.dueDate && localDate(row.dueDate) < today;
          const shareText = [
            `Wedding task: ${row.title}`, row.event && `Event: ${row.event.name}`,
            due && `Due: ${due}`, row.description,
          ].filter(Boolean).join("\n");
          return (
            <li key={row.id} className="grid min-w-0 grid-cols-[2.75rem_minmax(0,1fr)] gap-3 p-4 sm:grid-cols-[2.75rem_minmax(0,1fr)_auto] sm:items-start">
              <button type="button" disabled={pending} aria-label={`${completed ? "Reopen" : "Complete"} ${row.title}`} className={`grid size-11 place-items-center rounded-full text-primary hover:bg-bg-selected ${accountFocus}`}
                onClick={() => void mutate("PATCH", row, { status: completed ? "TODO" : "COMPLETED" })}>
                {completed ? <CheckCircle2 size={22} aria-hidden="true" /> : <Circle size={22} aria-hidden="true" />}
              </button>
              <div className="min-w-0 pt-1">
                <h2 className="font-serif text-lg font-semibold wrap-anywhere text-primary">{row.title}</h2>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-secondary">
                  <span className="font-semibold">{taskStatuses[row.status]}</span>
                  <span>{taskPriorities[row.priority]} priority</span>
                  <span>{row.assignee?.name ?? (row.assignedMembershipId ? "Former member" : "Unassigned")}</span>
                  {due && <span className={overdue ? "font-semibold text-error" : ""}>{overdue ? "Overdue · " : "Due · "}{due}</span>}
                </div>
                {row.event && <Link href={`/app/events/${row.event.id}`} className={`mt-2 inline-block text-sm wrap-anywhere ${accountLink}`}>{row.event.name}{row.event.archivedAt && " · Archived"}</Link>}
                {row.description && <p className="mt-2 text-sm wrap-anywhere whitespace-pre-wrap text-text-secondary">{row.description}</p>}
              </div>
              <div className="col-start-2 flex flex-wrap gap-2 sm:col-start-3">
                <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className={secondary}
                  aria-label={`Share ${row.title} on WhatsApp`}>WhatsApp</a>
                <button type="button" onClick={() => open(row)} className={secondary} aria-label={`Edit ${row.title}`}><Pencil size={15} aria-hidden="true" /> Edit</button>
              </div>
            </li>
          );
        })}
      </ul> : <p className="rounded-2xl border border-border bg-bg-surface p-7 text-center text-sm text-text-secondary">No tasks match this view.</p>}

      <Drawer dialogRef={dialog} title={task ? "Edit task" : "Add a task"} busy={pending}>
        <form key={task ? `${task.id}:${task.revision}` : "new"} ref={form} method="dialog" onSubmit={save} className="grid gap-4" aria-busy={pending}>
          {formError && <p role="alert" className="rounded-xl border border-border bg-bg-muted p-3 text-sm text-primary">{formError}</p>}
          <label className="text-sm font-semibold">Title<input required name="title" maxLength={200} defaultValue={task?.title} disabled={pending} className={field} /></label>
          <label className="text-sm font-semibold">Notes (optional)<textarea name="description" rows={3} maxLength={2000} defaultValue={task?.description} disabled={pending} className={field} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">Assigned member
              <select name="assignedMembershipId" defaultValue={task?.assignedMembershipId ?? ""} disabled={pending} className={field}>
                <option value="">Unassigned</option>
                {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                {task?.assignedMembershipId && !task.assignee && <option value={task.assignedMembershipId}>Former member</option>}
              </select>
            </label>
            <label className="text-sm font-semibold">Event
              <select name="eventId" defaultValue={task ? task.eventId ?? "" : eventId ?? ""} disabled={pending} className={field}>
                <option value="">No event</option>
                {events.filter((event) => !event.archived || event.id === task?.eventId).map((event) => (
                  <option key={event.id} value={event.id}>{event.name}{event.archived && " (archived)"}</option>
                ))}
                {task?.eventId && !task.event && <option value={task.eventId}>Unavailable event</option>}
              </select>
            </label>
            <label className="text-sm font-semibold">Due date<input name="dueDate" type="date" defaultValue={task ? localDate(task.dueDate) : ""} disabled={pending} className={field} /></label>
            <label className="text-sm font-semibold">Priority
              <select name="priority" defaultValue={task?.priority ?? "MEDIUM"} disabled={pending} className={field}>
                {Object.entries(taskPriorities).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Status
              <select name="status" defaultValue={task?.status ?? "TODO"} disabled={pending} className={field}>
                {Object.entries(taskStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          <div className={drawerActions}>
            <button type="submit" disabled={pending || deleteRequested} className={accountButton}>{pending ? "Saving…" : task ? "Save changes" : "Create task"}</button>
            <button type="button" disabled={pending} className={drawerSecondaryButton} onClick={() => dialog.current?.close()}>Cancel</button>
            {task && !deleteRequested && <button type="button" disabled={pending} className={drawerSecondaryButton} onClick={() => setDeleteRequested(true)}><Trash2 size={15} aria-hidden="true" /> Delete task</button>}
          </div>
          {task && deleteRequested && (
            <div className="rounded-xl border border-border bg-bg-muted p-3">
              <p className="text-sm font-semibold">Permanently delete this task?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" disabled={pending} className={accountButton} onClick={() => void mutate("DELETE", task, undefined, true)}>Delete permanently</button>
                <button type="button" disabled={pending} className={drawerSecondaryButton} onClick={() => setDeleteRequested(false)}>Keep task</button>
              </div>
            </div>
          )}
        </form>
      </Drawer>
    </div>
  );
}
