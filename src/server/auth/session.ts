import "server-only";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { findSession } from "@/modules/auth/auth.repository";
import { AppError } from "@/server/http/errors";

const sessionCookie = "mmm_session";
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

export async function getSession() {
  const token = (await cookies()).get(sessionCookie)?.value;
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? findSession(token) : null;
}

export async function requireSession() {
  const session = await getSession();
  if (!session) throw new AppError("UNAUTHENTICATED", 401, "Log in to continue.");
  return session;
}

export function setSessionCookie(response: NextResponse, token: string, expires: Date) {
  response.cookies.set(sessionCookie, token, { ...cookieOptions, expires });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(sessionCookie, "", { ...cookieOptions, maxAge: 0 });
}
