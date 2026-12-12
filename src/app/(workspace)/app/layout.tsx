import type { ReactNode } from "react";
import { SessionRecheck } from "@/components/auth/session-recheck";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { requireWorkspace } from "@/server/auth/workspace";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { membership, session } = await requireWorkspace();
  return (
    <WorkspaceShell isAdmin={membership.role === "ADMIN"}>
      <SessionRecheck userId={session.user.id} />
      {children}
    </WorkspaceShell>
  );
}
