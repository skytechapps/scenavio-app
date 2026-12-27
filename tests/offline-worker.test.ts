import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("offline worker serves episode cache and remote byte ranges", async () => {
  const handlers: Record<string, (event: any) => void> = {};
  const url = "https://content.example/reel.mp4";
  const cache = { match: async (key: string) => key === url ? new Response("abcdef", { headers: { "Content-Type": "video/mp4" } }) : undefined };
  let networkCalls = 0;
  runInNewContext(readFileSync("public/conversation-worker.js", "utf8"), {
    self: { addEventListener: (name: string, handler: (event: any) => void) => { handlers[name] = handler; }, location: { origin: "https://app.example" } },
    caches: { keys: async () => ["scenavio-episode-one"], open: async () => cache },
    fetch: async () => { networkCalls++; throw new Error("offline"); },
    URL, Response,
  });
  let result: Promise<Response> | undefined;
  handlers.fetch({ request: new Request(url, { headers: { Range: "bytes=1-3" } }), respondWith: (response: Promise<Response>) => { result = response; } });
  assert.ok(result);
  const response = await result;
  assert.equal(response.status, 206);
  assert.equal(response.headers.get("content-range"), "bytes 1-3/6");
  assert.equal(await response.text(), "bcd");
  assert.equal(networkCalls, 0);
});
