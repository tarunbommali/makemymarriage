import { z } from "zod";
import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { AppError } from "@/server/http/errors";
import { browserMutation, parseJsonBody, privateResponse } from "@/server/http/private";
import { dataResponse, errorResponse } from "@/server/http/responses";
import { parseQuery, parseRevision } from "@/server/http/record-request";
import { updateTaskSchema } from "@/modules/tasks/task.schemas";
import { deleteTask, getTask, updateTask } from "@/modules/tasks/task.service";

const emptyQuery = z.strictObject({});
type Context = { params: Promise<{ taskId: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    const task = await getTask(userId, (await params).taskId);
    return dataResponse(task, { headers: { ...privateResponse.headers, ETag: `"${task.revision}"` } });
  } catch (error) {
    return errorResponse(error, privateResponse);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    const input = await parseJsonBody(request, updateTaskSchema);
    return dataResponse(await updateTask(userId, (await params).taskId, input, parseRevision(request)), privateResponse);
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return browserMutation(request, async () => {
    const { userId } = await requireSession();
    parseQuery(request, emptyQuery);
    if (await request.text()) throw new AppError("VALIDATION_ERROR", 400, "This endpoint does not accept a request body.");
    await deleteTask(userId, (await params).taskId, parseRevision(request));
    return NextResponse.json({ success: true }, privateResponse);
  });
}
