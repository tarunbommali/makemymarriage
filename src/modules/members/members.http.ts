import "server-only";
import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/server/http/errors";
import { privateResponse } from "@/server/http/private";
import { memberInviteToken, memberRecordId } from "./members.schemas";

const emptyQuery = z.strictObject({});

export function checkMemberQuery(request: Request) {
  if (!emptyQuery.safeParse(Object.fromEntries(new URL(request.url).searchParams)).success) {
    throw new AppError("VALIDATION_ERROR", 400, "This endpoint does not accept query parameters.");
  }
}

export async function checkEmptyMemberBody(request: Request) {
  if (await request.text()) {
    throw new AppError("VALIDATION_ERROR", 400, "This endpoint does not accept a request body.");
  }
}

export function parseMemberId(value: string) {
  const id = memberRecordId.safeParse(value);
  if (!id.success) throw new AppError("VALIDATION_ERROR", 400, "Enter a valid member or invitation ID.");
  return new Types.ObjectId(id.data);
}

export function parseInviteToken(value: string) {
  const token = memberInviteToken.safeParse(value);
  if (!token.success) throw new AppError("INVALID_TOKEN", 400, "This invitation link is invalid.");
  return token.data;
}

export function memberAction() {
  return NextResponse.json({ success: true }, privateResponse);
}
