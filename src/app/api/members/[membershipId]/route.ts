import { requireSession } from "@/server/auth/session";
import { browserMutation, parseJsonBody } from "@/server/http/private";
import { changeRoleSchema } from "@/modules/members/members.schemas";
import { changeWeddingMember } from "@/modules/members/members.service";
import { checkEmptyMemberBody, checkMemberQuery, memberAction, parseMemberId } from "@/modules/members/members.http";

type Context = { params: Promise<{ membershipId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    checkMemberQuery(request);
    const id = parseMemberId((await params).membershipId);
    const { role } = await parseJsonBody(request, changeRoleSchema);
    await changeWeddingMember(userId, id, role);
    return memberAction();
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    checkMemberQuery(request);
    await checkEmptyMemberBody(request);
    await changeWeddingMember(userId, parseMemberId((await params).membershipId));
    return memberAction();
  });
}
