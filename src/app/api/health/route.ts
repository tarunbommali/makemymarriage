import { connectToDatabase } from "@/server/db/connect";
import { AppError } from "@/server/http/errors";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const responseOptions = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  try {
    const { connection } = await connectToDatabase();

    if (!connection.db) {
      throw new Error("MongoDB connection did not provide a database");
    }

    await connection.db.command({ ping: 1 }, { timeoutMS: 5_000 });
    return dataResponse({ status: "ok", database: "connected" }, responseOptions);
  } catch {
    return errorResponse(
      new AppError("DATABASE_UNAVAILABLE", 503, "Database unavailable"),
      responseOptions,
    );
  }
}
