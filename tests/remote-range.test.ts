import test from "node:test";
import assert from "node:assert/strict";
import { byteRange } from "../worker/range";

test("streaming byte ranges cover bounded, open, suffix and invalid requests", () => {
  assert.deepEqual(byteRange("bytes=10-19", 100), { offset: 10, length: 10 });
  assert.deepEqual(byteRange("bytes=90-", 100), { offset: 90, length: 10 });
  assert.deepEqual(byteRange("bytes=-20", 100), { offset: 80, length: 20 });
  assert.deepEqual(byteRange("bytes=90-999", 100), { offset: 90, length: 10 });
  assert.equal(byteRange("bytes=100-", 100), null);
  assert.equal(byteRange("bytes=-0", 100), null);
  assert.equal(byteRange("bytes=20-10", 100), null);
  assert.equal(byteRange("bytes=1-2,4-5", 100), undefined);
});

test("content worker serves seekable video, HEAD, and rejects invalid paths", async () => {
  // The Worker has its own Cloudflare-specific TypeScript configuration.
  const workerModule = "../worker/index";
  const { default: app } = await import(workerModule);
  const bytes = new TextEncoder().encode("0123456789");
  const metadata = { size: bytes.length, httpEtag: '"test"', writeHttpMetadata() {} };
  const bucket = {
    async head(key: string) { return key === "packs/demo/v1/clips/demo.mp4" ? metadata : null; },
    async get(_key: string, options?: { range?: { offset: number; length: number } }) {
      const r = options?.range;
      return { body: new Blob([r ? bytes.slice(r.offset, r.offset + r.length) : bytes]).stream() };
    },
  };
  const request = (path: string, init?: RequestInit) =>
    app.fetch(new Request(`https://example.test${path}`, init), { CONTENT: bucket } as never);
  const partial = await request("/packs/demo/v1/clips/demo.mp4", { headers: { Range: "bytes=2-5" } });
  assert.equal(partial.status, 206);
  assert.equal(partial.headers.get("content-range"), "bytes 2-5/10");
  assert.equal(partial.headers.get("content-type"), "video/mp4");
  assert.equal(await partial.text(), "2345");
  const head = await request("/packs/demo/v1/clips/demo.mp4", { method: "HEAD" });
  assert.equal(head.headers.get("content-length"), "10");
  assert.equal(await head.text(), "");
  const cached = await request("/packs/demo/v1/clips/demo.mp4", { headers: { "If-None-Match": '"test"' } });
  assert.equal(cached.status, 304);
  const invalid = await request("/packs/demo/v1/clips/demo.mp4", { headers: { Range: "bytes=10-" } });
  assert.equal(invalid.status, 416);
  assert.equal(invalid.headers.get("content-range"), "bytes */10");
  const full = await request("/packs/demo/v1/clips/demo.mp4", { headers: { Range: "bytes=2-5", "If-Range": '"old"' } });
  assert.equal(full.status, 200);
  assert.equal(await full.text(), "0123456789");
  assert.equal((await request("/packs/demo/v1/secret.txt")).status, 404);
});
