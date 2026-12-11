import { requireSession } from "@/server/auth/session";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { checkMemberQuery } from "@/modules/members/members.http";
import { inviteMemberSchema } from "@/modules/members/members.schemas";
import { getPendingInvites, inviteMember } from "@/modules/members/members.service";

export async function GET(request: Request) {
  try {
    const { userId } = await requireSession();
    checkMemberQuery(request);
    return dataResponse(await getPendingInvites(userId), privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}

export async function POST(request: Request) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    checkMemberQuery(request);
    const input = await parseJsonBody(request, inviteMemberSchema);
    return dataResponse(await inviteMember(userId, input), { ...privateResponse, status: 201 });
  });
}
