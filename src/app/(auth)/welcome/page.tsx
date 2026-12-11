import { redirect } from "next/navigation";
import { getWeddingAccess } from "@/modules/weddings/wedding.service";
import { getSession } from "@/server/auth/session";

export default async function WelcomePage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const { wedding } = await getWeddingAccess(session.userId);
  redirect(wedding ? "/app/dashboard" : "/onboarding/create-wedding");
}
