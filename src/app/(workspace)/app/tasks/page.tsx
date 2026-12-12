import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { accountFocus } from "@/components/auth/account-shell";
import { TaskBoard } from "@/components/tasks/task-board";
import { getEvents } from "@/modules/events/event.service";
import { eventInputTime } from "@/modules/events/event-time";
import { getMembers } from "@/modules/members/members.service";
import { taskListQuery, taskPriorities, taskStatuses } from "@/modules/tasks/task.schemas";
import { getTasks } from "@/modules/tasks/task.service";
import { requireWorkspace } from "@/server/auth/workspace";

export const metadata = { title: "Wedding Tasks · Make My Marriage", robots: { index: false } };

const views = [["all", "All tasks"], ["mine", "My tasks"], ["completed", "Completed"]] as const;
const viewSchema = z.enum(["all", "mine", "completed"]);
const selectStyle = "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-control-border bg-bg-surface px-3 text-sm focus:outline-2 focus:outline-primary";

export default async function TasksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { session, wedding } = await requireWorkspace();
  const { view: requested, page: requestedPage, ...fields } = await searchParams;
  const view = viewSchema.safeParse(requested).data ?? "all";
  const filters = taskListQuery.safeParse(Object.fromEntries(Object.entries(fields).filter(([, value]) => value)));
  const query = {
    ...(filters.data ?? taskListQuery.parse({})),
    page: taskListQuery.shape.page.safeParse(requestedPage).data ?? 1,
  };
  if (view === "completed") query.status = "COMPLETED";
  if (view === "mine") query.mine = true;
  const [tasks, members, events] = await Promise.all([
    getTasks(session.userId, query), getMembers(session.userId), getEvents(session.userId, { includeArchived: true }),
  ]);
  const { page, totalPages } = tasks.pagination;

  function pageUrl(page: number) {
    const params = new URLSearchParams({ view, page: String(page) });
    for (const key of ["status", "priority", "eventId", "assignedMembershipId"] as const) {
      if (query[key]) params.set(key, query[key]);
    }
    if (filters.success && fields.limit !== undefined) params.set("limit", String(query.limit));
    if (view !== "mine" && query.mine) params.set("mine", "true");
    return `/app/tasks?${params}`;
  }

  const lastPage = Math.max(1, totalPages);
  if (page > lastPage) redirect(pageUrl(lastPage));

  const today = eventInputTime(new Date().toISOString(), wedding.timeZone).slice(0, 10);
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-primary sm:text-4xl">Wedding tasks</h1>
        <p className="mt-2 text-sm text-text-secondary">Assign jobs, set due dates, and see what’s done.</p>
      </div>
      <nav aria-label="Task views" className="flex flex-wrap gap-2">
        {views.map(([key, label]) => <Link key={key} href={key === "all" ? "/app/tasks" : `/app/tasks?view=${key}`} aria-current={key === view ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${accountFocus} ${key === view ? "border-primary bg-bg-selected text-primary" : "border-border bg-bg-surface text-text-secondary"}`}>{label}</Link>)}
      </nav>
      <form method="get" className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-bg-muted p-4 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end">
        <input type="hidden" name="view" value={view} />
        {view !== "completed" && <label className="min-w-0 text-xs font-semibold">Status<select name="status" defaultValue={query.status ?? ""} className={selectStyle}>
          <option value="">Any status</option>{Object.entries(taskStatuses).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
        <label className="min-w-0 text-xs font-semibold">Priority<select name="priority" defaultValue={query.priority ?? ""} className={selectStyle}>
          <option value="">Any priority</option>{Object.entries(taskPriorities).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="min-w-0 text-xs font-semibold">Event<select name="eventId" defaultValue={query.eventId ?? ""} className={selectStyle}>
          <option value="">Any event</option><option value="none">No event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}</select></label>
        {view !== "mine" && <label className="min-w-0 text-xs font-semibold">Assigned member<select name="assignedMembershipId" defaultValue={query.assignedMembershipId ?? ""} className={selectStyle}>
          <option value="">Anyone</option><option value="none">Unassigned</option>{members.map((member) => <option key={member.membershipId} value={member.membershipId}>{member.user.name}</option>)}</select></label>}
        <button className={`min-h-11 rounded-xl border border-control-border bg-bg-surface px-4 text-sm font-semibold text-primary ${accountFocus}`}>Apply filters</button>
      </form>
      <TaskBoard key={session.user.id} draftOwnerId={session.user.id} tasks={tasks.data}
        members={members.map((member) => ({ id: member.membershipId, name: member.user.name }))}
        eventId={events.find((event) => event.id === query.eventId && !event.archivedAt)?.id}
        events={events.map((event) => ({ id: event.id, name: event.name, archived: Boolean(event.archivedAt) }))}
        timeZone={wedding.timeZone} today={today} />
      {totalPages > 1 && <nav aria-label="Task pages" className="flex items-center justify-between gap-3 text-sm text-primary">
        {page > 1 ? <Link href={pageUrl(page - 1)} className={accountFocus}>Previous</Link> : <span />}
        <span>Page {page} of {totalPages}</span>
        {page < totalPages ? <Link href={pageUrl(page + 1)} className={accountFocus}>Next</Link> : <span />}
      </nav>}
    </div>
  );
}
