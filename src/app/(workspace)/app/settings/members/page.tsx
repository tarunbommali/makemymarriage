import { LockKeyhole } from "lucide-react";
import { MembersPanel } from "@/components/workspace/members-panel";
import { getMembers, getPendingInvites } from "@/modules/members/members.service";
import { requireWorkspace } from "@/server/auth/workspace";

export const metadata = { title: "Wedding Members · Make My Marriage", robots: { index: false } };

export default async function WeddingMembersPage() {
  const { session, membership } = await requireWorkspace();
  if (membership.role === "ADMIN") return <AdminMembers userId={session.userId} />;

  return (
    <section className="rounded-2xl border border-border bg-bg-surface p-6">
      <LockKeyhole size={22} className="text-primary" aria-hidden="true" />
      <h1 className="mt-3 font-serif text-3xl font-semibold text-primary">Admin access required</h1>
      <p className="mt-2 text-sm leading-6 text-text-secondary">Ask a wedding Admin to invite someone or change their access.</p>
    </section>
  );
}

async function AdminMembers({ userId }: { userId: Parameters<typeof getMembers>[0] }) {
  const [members, invites] = await Promise.all([getMembers(userId), getPendingInvites(userId)]);
  return <MembersPanel members={members} invites={invites} viewerId={userId.toString()} />;
}
