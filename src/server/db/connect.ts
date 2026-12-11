import "server-only";
import mongoose from "mongoose";
import { getServerEnv } from "@/server/env";
import { AppError } from "@/server/http/errors";

declare global {
  var makeMyMarriageMongoConnect: Promise<typeof mongoose> | undefined;
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  globalThis.makeMyMarriageMongoConnect ??= mongoose
    .connect(getServerEnv("MONGODB_URI"), { serverSelectionTimeoutMS: 5_000 })
    .finally(() => {
      globalThis.makeMyMarriageMongoConnect = undefined;
    });

  // DNS discovery for an SRV URI can outlast the driver's selection timeout.
  // Keep the shared connection attempt alive so later requests can reuse it.
  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      globalThis.makeMyMarriageMongoConnect,
      new Promise<never>((_, reject) => {
        deadline = setTimeout(reject, 6_000);
      }),
    ]);
  } catch {
    throw new AppError("DATABASE_UNAVAILABLE", 503, "The database is temporarily unavailable. Please try again.");
  } finally {
    clearTimeout(deadline);
  }
}
