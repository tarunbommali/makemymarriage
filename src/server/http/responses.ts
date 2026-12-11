import { NextResponse } from "next/server";
import { AppError } from "@/server/http/errors";

export function dataResponse<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init);
}

export function errorResponse(error: unknown, init?: ResponseInit) {
  const appError = error instanceof AppError
    ? error
    : new AppError("INTERNAL_ERROR", 500, "Internal server error");

  return NextResponse.json(
    {
      error: {
        code: appError.code,
        message: appError.message,
        details: appError.details,
      },
    },
    { ...init, status: appError.status },
  );
}
