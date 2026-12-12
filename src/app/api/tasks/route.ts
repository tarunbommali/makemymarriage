import { z } from "zod";
import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { parseQuery, requireDraftOwner } from "@/server/http/record-request";
import { createTaskSchema, taskListQuery } from "@/modules/tasks/task.schemas";
import { createTask, getTasks } from "@/modules/tasks/task.service";

const emptyQuery = z.strictObject({});

export async function GET(request: Request) {
  try {
    const { userId } = await requireSession();
    return NextResponse.json(await getTasks(userId, parseQuery(request, taskListQuery)), privateResponse);
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}

export async function POST(request: Request) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    requireDraftOwner(request, userId.toString());
    const input = await parseJsonBody(request, createTaskSchema);
    return dataResponse(await createTask(userId, input), { ...privateResponse, status: 201 });
  });
}
