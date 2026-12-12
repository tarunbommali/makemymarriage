import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/server/auth/session";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { parseQuery, requireDraftOwner } from "@/server/http/record-request";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { createGuestSchema, guestListQuery } from "@/modules/guests/guest.schemas";
import { createGuest, getGuests } from "@/modules/guests/guest.service";

const emptyQuery = z.strictObject({});

export async function GET(request: Request) {
  try {
    const { userId } = await requireSession();
    return NextResponse.json(await getGuests(userId, parseQuery(request, guestListQuery)), privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}

export async function POST(request: Request) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    requireDraftOwner(request, userId.toString());
    const input = await parseJsonBody(request, createGuestSchema);
    return dataResponse(await createGuest(userId, input), { ...privateResponse, status: 201 });
  });
}
