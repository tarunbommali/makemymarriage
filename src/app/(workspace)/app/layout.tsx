import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { requireWorkspace } from "@/server/auth/workspace";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { membership } = await requireWorkspace();
  return <WorkspaceShell isAdmin={membership.role === "ADMIN"}>{children}</WorkspaceShell>;
}
