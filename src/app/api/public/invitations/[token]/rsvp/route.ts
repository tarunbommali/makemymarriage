import { z } from "zod";
import { submitRsvpSchema } from "@/modules/guests/guest.schemas";
import { submitPublicGuestRsvp } from "@/modules/guests/guest.service";
import { parseJsonBody } from "@/server/http/private";
import { parseQuery, parseRevision } from "@/server/http/record-request";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { requireSameOrigin } from "@/server/http/same-origin";

const emptyQuery = z.strictObject({});
const response = { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" } };

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    requireSameOrigin(request);
    parseQuery(request, emptyQuery);
    const input = await parseJsonBody(request, submitRsvpSchema);
    return dataResponse(await submitPublicGuestRsvp((await params).token, input, parseRevision(request)), response);
  } catch (error) {
    return errorResponse(error, response);
  }
}
