import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { AccountShell, accountButton, accountLink } from "@/components/auth/account-shell";
import { LogoutButton } from "@/components/auth/logout-button";
import { AcceptMemberInvite } from "@/components/workspace/accept-member-invite";
import { inviteAuthPath, invitePath, memberInviteToken } from "@/modules/members/members.schemas";
import { getMemberAccess, getPublicInvite } from "@/modules/members/members.service";
import { getSession } from "@/server/auth/session";
import { AppError } from "@/server/http/errors";

export const metadata = { title: "Wedding Member Invitation · Make My Marriage", robots: { index: false }, referrer: "no-referrer" };

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" });

export default async function MemberInvitePage({ params }: { params: Promise<{ token: string }> }) {
  return <AccountShell><InvitationDetails token={(await params).token} /></AccountShell>;
}

async function InvitationDetails({ token }: { token: string }) {
  const invitation = memberInviteToken.safeParse(token).success
    ? await getPublicInvite(token).catch((error: unknown) => {
        if (error instanceof AppError) return error;
        throw error;
      })
    : new AppError("INVALID_TOKEN", 400, "This invitation link is invalid.");

  if (invitation instanceof AppError) {
    const used = invitation.code === "INVITATION_ALREADY_ACCEPTED";
    return (
      <>
        <h1 className="font-serif text-3xl leading-tight font-semibold text-primary">Wedding invitation</h1>
        <p className="mt-3 text-sm leading-6 text-text-secondary">{invitation.message}</p>
        <Link href={used ? "/welcome" : "/"} className={`mt-5 ${accountButton}`}>
          {used ? "Open your workspace" : "Back to home"}
        </Link>
      </>
    );
  }

  const session = await getSession();
  const emailMatches = session?.user.email.trim().toLowerCase() === invitation.email.toLowerCase();
  const membership = session && emailMatches ? await getMemberAccess(session.userId) : null;
  const { groomName, brideName, weddingDate } = invitation.wedding;

  return (
    <>
        <HeartHandshake size={25} className="mb-3 text-primary" aria-hidden="true" />
        <h1 className="font-serif text-3xl leading-tight font-semibold break-words text-primary">Join {groomName} &amp; {brideName}’s wedding</h1>
        <p className="mt-2 text-sm text-text-secondary"><time dateTime={weddingDate}>{dateFormat.format(new Date(weddingDate))}</time></p>
        <dl className="my-5 grid gap-3 rounded-xl bg-bg-muted p-4 text-sm">
          <div><dt className="text-xs font-semibold text-text-secondary">Invited email</dt><dd className="mt-1 break-all">{invitation.email}</dd></div>
          <div><dt className="text-xs font-semibold text-text-secondary">Role</dt><dd className="mt-1">{invitation.role === "ADMIN" ? "Admin" : "Manager"}</dd></div>
        </dl>
        {!session ? (
          <div className="grid gap-3 text-center text-sm">
            <p className="text-text-secondary">Sign in or create an account using the invited email address.</p>
            <Link href={inviteAuthPath("login", token)} prefetch={false} className={accountButton}>Log in to accept</Link>
            <Link href={inviteAuthPath("signup", token)} prefetch={false} className={accountLink}>Create an account</Link>
          </div>
        ) : !emailMatches ? (
          <div className="grid gap-3">
            <p className="text-sm text-primary">Sign in with {invitation.email} to accept this invitation.</p>
            <LogoutButton redirectTo={invitePath(token)} label="Log out to switch accounts" />
          </div>
        ) : membership ? (
          <div className="grid gap-3">
            <p className="text-sm text-primary">Your account already belongs to a wedding workspace.</p>
            <Link href="/app/dashboard" className={accountButton}>Open your dashboard</Link>
          </div>
        ) : <AcceptMemberInvite token={token} />}
    </>
  );
}
