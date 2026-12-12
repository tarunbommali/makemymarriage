import { z } from "zod";
import { getPublicGuestInvitation } from "@/modules/guests/guest.service";
import { AppError } from "@/server/http/errors";
import { parseQuery } from "@/server/http/record-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

const emptyQuery = z.strictObject({});
const response = { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" } };

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    parseQuery(request, emptyQuery);
    const invitation = await getPublicGuestInvitation((await params).token);
    if (!invitation) throw new AppError("NOT_FOUND", 404, "This invitation is unavailable.");
    return dataResponse(invitation, response);
  } catch (error) {
    return errorResponse(error, response);
  }
}
