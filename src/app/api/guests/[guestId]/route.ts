import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/server/auth/session";
import { AppError } from "@/server/http/errors";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { parseQuery, parseRevision } from "@/server/http/record-request";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { updateGuestSchema } from "@/modules/guests/guest.schemas";
import { deleteGuest, getGuest, updateGuest } from "@/modules/guests/guest.service";

const emptyQuery = z.strictObject({});
type Context = { params: Promise<{ guestId: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    const guest = await getGuest(userId, (await params).guestId);
    return dataResponse(guest, { headers: { ...privateResponse.headers, ETag: `"${guest.revision}"` } });
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    const input = await parseJsonBody(request, updateGuestSchema);
    const guest = await updateGuest(userId, (await params).guestId, input, parseRevision(request));
    return dataResponse(guest, privateResponse);
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    if (await request.text()) throw new AppError("VALIDATION_ERROR", 400, "This endpoint does not accept a request body.");
    await deleteGuest(userId, (await params).guestId, parseRevision(request));
    return NextResponse.json({ success: true }, privateResponse);
  });
}
