import { requireSession } from "@/server/auth/session";
import { browserMutation } from "@/server/http/private";
import { checkEmptyMemberBody, checkMemberQuery, memberAction, parseInviteToken } from "@/modules/members/members.http";
import { acceptMemberInvite } from "@/modules/members/members.service";

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  return browserMutation(request, async () => {
    const { userId, user } = await requireSession();
    checkMemberQuery(request);
    await checkEmptyMemberBody(request);
    await acceptMemberInvite({ userId, email: user.email }, parseInviteToken((await params).token));
    return memberAction();
  });
}
