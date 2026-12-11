import "server-only";
import { NextResponse } from "next/server";
import { privateResponse } from "@/server/http/private";

export {
  browserMutation as authMutation,
  parseJsonBody as parseAuthBody,
  privateResponse,
} from "@/server/http/private";

export function authAction() {
  return NextResponse.json({ success: true }, privateResponse);
}
