import { requireSession } from "@/server/auth/session";
import { browserMutation } from "@/server/http/private";
import { checkEmptyMemberBody, checkMemberQuery, memberAction, parseMemberId } from "@/modules/members/members.http";
import { revokeMemberInvite } from "@/modules/members/members.service";

export async function DELETE(request: Request, { params }: { params: Promise<{ invitationId: string }> }) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    checkMemberQuery(request);
    await checkEmptyMemberBody(request);
    await revokeMemberInvite(userId, parseMemberId((await params).invitationId));
    return memberAction();
  });
}
