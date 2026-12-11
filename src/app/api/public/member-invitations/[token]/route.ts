import { getSession } from "@/server/auth/session";
import { privateResponse } from "@/server/http/private";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { checkMemberQuery, parseInviteToken } from "@/modules/members/members.http";
import { getPublicInvite } from "@/modules/members/members.service";

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    checkMemberQuery(request);
    const invitation = await getPublicInvite(parseInviteToken((await params).token));
    const session = await getSession();
    return dataResponse({ ...invitation, requiresLogin: !session }, privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}
