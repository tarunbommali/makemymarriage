import { z } from "zod";
import { requireSession } from "@/server/auth/session";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { parseQuery, requireDraftOwner } from "@/server/http/record-request";
import { dataResponse } from "@/server/http/responses";
import { importContactsSchema } from "@/modules/guests/guest.schemas";
import { importContacts } from "@/modules/guests/guest.service";

const emptyQuery = z.strictObject({});

export async function POST(request: Request) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    requireDraftOwner(request, userId.toString());
    const { contacts } = await parseJsonBody(request, importContactsSchema);
    return dataResponse(await importContacts(userId, contacts), privateResponse);
  });
}
