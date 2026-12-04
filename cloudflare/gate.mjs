import { AsyncLocalStorage } from "node:async_hooks";
import { timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

// Shared by the Worker entry point and the bundled Next.js server.
const scope = globalThis.__stolosRequestScope ??= new AsyncLocalStorage();

function matches(actual, expected) {
  const a = Buffer.from(actual || "");
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function withDemoGate(worker) {
  return {
    ...worker,
    async fetch(request, env, ctx) {
      // Fail closed: the exercise mailbox contains reset links and MFA secrets.
      if (!env.DEMO_ACCESS_PASSWORD || !env.DATABASE_URL || !env.BETTER_AUTH_SECRET) {
        return new Response("Demonstration is not configured.", {
          status: 503, headers: { "Cache-Control": "no-store" },
        });
      }
      const expected = "Basic " + btoa("reviewer:" + env.DEMO_ACCESS_PASSWORD);
      if (!matches(request.headers.get("Authorization"), expected)) {
        return new Response("Private Stolos demonstration", {
          status: 401,
          headers: {
            "WWW-Authenticate": 'Basic realm="Stolos demo", charset="UTF-8"',
            "Cache-Control": "no-store",
          },
        });
      }
      const headers = new Headers(request.headers);
      headers.delete("Authorization");
      headers.set("x-stolos-demo-gate", env.DEMO_ACCESS_PASSWORD);
      const forwarded = new Request(request, { headers });
      const requestScope = { connectionString: env.DATABASE_URL };
      return scope.run(requestScope, async () => {
        let cleaned = false;
        const cleanup = async () => {
          if (cleaned) return;
          cleaned = true;
          if (requestScope.prisma) await requestScope.prisma.$disconnect();
        };
        try {
          const response = await worker.fetch(forwarded, env, ctx);
          const responseHeaders = new Headers(response.headers);
          responseHeaders.set("Cache-Control", "private, no-store");
          // Preserve streamed Next.js responses; close the per-request database
          // connection only once the response is consumed.
          const body = response.body?.pipeThrough(new TransformStream({
            async flush() { await cleanup(); },
          })) ?? null;
          if (!body) ctx.waitUntil(cleanup());
          return new Response(body, {
            status: response.status, statusText: response.statusText, headers: responseHeaders,
          });
        } catch (error) {
          ctx.waitUntil(cleanup());
          throw error;
        }
      });
    },
  };
}
