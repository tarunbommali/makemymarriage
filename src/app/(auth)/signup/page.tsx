import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getSession } from "@/server/auth/session";
import { invitePath, memberInviteToken } from "@/modules/members/members.schemas";

export const metadata = { title: "Sign up · Make My Marriage" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ invite?: string | string[] }> }) {
  const { data: inviteToken } = memberInviteToken.safeParse((await searchParams).invite);
  if (await getSession()) redirect(inviteToken ? invitePath(inviteToken) : "/welcome");
  return <AuthForm mode="signup" inviteToken={inviteToken} />;
}
