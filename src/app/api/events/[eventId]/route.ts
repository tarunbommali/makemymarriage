import { z } from "zod";
import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { AppError } from "@/server/http/errors";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { parseQuery, parseRevision } from "@/server/http/record-request";
import { updateEventSchema } from "@/modules/events/event.schemas";
import { archiveEvent, getEvent, updateEvent } from "@/modules/events/event.service";

const emptyQuery = z.strictObject({});
type Context = { params: Promise<{ eventId: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    const event = await getEvent(userId, (await params).eventId);
    return dataResponse(event, { headers: { ...privateResponse.headers, ETag: `"${event.revision}"` } });
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    const input = await parseJsonBody(request, updateEventSchema);
    const event = await updateEvent(userId, (await params).eventId, input, parseRevision(request));
    return dataResponse(event, privateResponse);
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    if (await request.text()) throw new AppError("VALIDATION_ERROR", 400, "This endpoint does not accept a request body.");
    await archiveEvent(userId, (await params).eventId, parseRevision(request));
    return NextResponse.json({ success: true }, privateResponse);
  });
}
