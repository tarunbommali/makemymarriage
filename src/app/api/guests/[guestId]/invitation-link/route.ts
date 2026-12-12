import { z } from "zod";
import { getGuestInvitationLink } from "@/modules/guests/guest.service";
import { requireSession } from "@/server/auth/session";
import { privateResponse } from "@/server/http/private";
import { parseQuery } from "@/server/http/record-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

const emptyQuery = z.strictObject({});

export async function GET(request: Request, { params }: { params: Promise<{ guestId: string }> }) {
  try {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    return dataResponse(await getGuestInvitationLink(userId, (await params).guestId), privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}
