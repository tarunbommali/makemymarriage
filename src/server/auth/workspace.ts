import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getWeddingAccess } from "@/modules/weddings/wedding.service";
import { getSession } from "./session";

export const requireWorkspace = cache(async () => {
  const session = await getSession();
  if (!session) redirect("/login");

  const { wedding, membership } = await getWeddingAccess(session.userId);
  if (!wedding || !membership) redirect("/onboarding/create-wedding");

  return { session, wedding, membership };
});
