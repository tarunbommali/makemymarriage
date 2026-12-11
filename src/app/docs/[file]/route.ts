import { readFile } from "node:fs/promises";
import path from "node:path";
import { documentFileSchema, documents } from "@/server/documentation";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return documents.map(({ file }) => ({ file }));
}

export async function GET(_request: Request, { params }: RouteContext<"/docs/[file]">) {
  const file = documentFileSchema.safeParse((await params).file);
  if (!file.success) {
    return new Response("Document not found", { status: 404 });
  }

  const markdown = await readFile(path.join(process.cwd(), "docs", file.data), "utf8");
  return new Response(markdown, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
