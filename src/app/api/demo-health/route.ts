import { connection } from "next/server";
import { headers } from "next/headers";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";

function classify(error: unknown) {
  const err = error as { name?: unknown; code?: unknown; message?: unknown; cause?: unknown };
  const msg = String(err?.message ?? "");
  const cause = String(err?.cause ?? "");
  const text = msg + " " + cause;
  if (/P1000|authentication failed|password authentication/i.test(text)) return "database-authentication";
  if (/P1001|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|connect timeout|can't reach database/i.test(text)) return "database-connectivity";
  if (/TLS|SSL|certificate|channel.binding/i.test(text)) return "database-tls";
  if (/different request|outside.*request|I\/O objects|AsyncLocalStorage/i.test(text)) return "request-scope";
  if (/WASM|WebAssembly|query engine|driver adapter/i.test(text)) return "prisma-runtime";
  if (/P2021|P2022|does not exist/i.test(text)) return "database-schema";
  return "unclassified";
}

export async function GET() {
  await connection();
  const expected = Buffer.from(process.env.DEMO_ACCESS_PASSWORD || "");
  const actual = Buffer.from((await headers()).get("x-stolos-demo-gate") || "");
  if (!expected.length || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return new Response(null, { status: 404 });
  }
  try {
    const user = await prisma.user.findUnique({
      where: { email: "none@example.com" },
      select: { accounts: { where: { providerId: "credential" }, select: { id: true } } },
    });
    return Response.json({ database: true, seededAccount: !!user?.accounts.length, category: null }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const category = classify(error);
    console.error("Stolos database diagnostic:", category);
    return Response.json({ database: false, seededAccount: false, category }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
