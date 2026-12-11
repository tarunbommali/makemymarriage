import "server-only";
import { getServerEnv } from "@/server/env";
import { AppError } from "@/server/http/errors";

export function requireSameOrigin(request: Request) {
  const expected = new URL(getServerEnv("NEXT_PUBLIC_APP_URL"));
  if (
    request.headers.get("origin") !== expected.origin ||
    request.headers.get("host")?.toLowerCase() !== expected.host
  ) {
    throw new AppError("FORBIDDEN", 403, "This request must come from Make My Marriage.");
  }
}
