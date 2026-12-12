import { redirect } from "next/navigation";
import Link from "next/link";
import { accountButton } from "@/components/auth/account-shell";
import { LogoutButton } from "@/components/auth/logout-button";
import { SessionRecheck } from "@/components/auth/session-recheck";
import { getSession } from "@/server/auth/session";

export const metadata = { title: "Your account · Make My Marriage" };

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <>
      <SessionRecheck userId={session.user.id} />
      <h1 className="font-serif text-3xl leading-tight font-semibold tracking-tight break-words text-primary sm:text-4xl">
        Welcome, {session.user.name}
      </h1>
      <p className="mt-3 text-sm leading-6 text-text-secondary">You’re signed in to Make My Marriage.</p>
      <dl className="my-6 rounded-xl border border-border bg-bg-muted px-4 py-3">
        <dt className="text-xs font-semibold text-text-secondary">Account email</dt>
        <dd className="mt-1 text-sm break-all">{session.user.email}</dd>
      </dl>
      <div className="space-y-3">
        <Link href="/welcome" className={`w-full ${accountButton}`}>Open wedding workspace</Link>
        <LogoutButton />
      </div>
    </>
  );
}
