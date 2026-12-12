import { z } from "zod";
import { getGuestRsvpSummary } from "@/modules/guests/guest.service";
import { requireSession } from "@/server/auth/session";
import { privateResponse } from "@/server/http/private";
import { parseQuery } from "@/server/http/record-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

const emptyQuery = z.strictObject({});

export async function GET(request: Request) {
  try {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    return dataResponse(await getGuestRsvpSummary(userId), privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}
