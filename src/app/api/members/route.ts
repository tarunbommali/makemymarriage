import { requireSession } from "@/server/auth/session";
import { privateResponse } from "@/server/http/private";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { checkMemberQuery } from "@/modules/members/members.http";
import { getMembers } from "@/modules/members/members.service";

export async function GET(request: Request) {
  try {
    const { userId } = await requireSession();
    checkMemberQuery(request);
    return dataResponse(await getMembers(userId), privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}
