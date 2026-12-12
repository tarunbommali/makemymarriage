import { z } from "zod";
import { requireSession } from "@/server/auth/session";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { parseQuery, requireDraftOwner } from "@/server/http/record-request";
import { createEventSchema, eventListQuery } from "@/modules/events/event.schemas";
import { createEvent, getEvents } from "@/modules/events/event.service";

const emptyQuery = z.strictObject({});

export async function GET(request: Request) {
  try {
    const { userId } = await requireSession();
    return dataResponse(await getEvents(userId, parseQuery(request, eventListQuery)), privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}

export async function POST(request: Request) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    requireDraftOwner(request, userId.toString());
    const input = await parseJsonBody(request, createEventSchema);
    const event = await createEvent(userId, input);
    return dataResponse(event, { ...privateResponse, status: 201 });
  });
}
