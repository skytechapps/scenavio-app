import test from "node:test";
import assert from "node:assert/strict";
import { loadMatchingManifest } from "../src/media/remoteManifest";
import type { StudioBundle } from "../src/content/installed";

test("remote manifests must match the installed episode version exactly", async () => {
  const bundle = { episode: { id: "test" }, audio: [], animations: [] } as unknown as StudioBundle;
  const reply = (value: unknown) => (async () => new Response(JSON.stringify(value))) as typeof fetch;
  assert.deepEqual(await loadMatchingManifest("https://example.test/manifest.json", bundle, reply(bundle)), bundle);
  assert.equal(await loadMatchingManifest("https://example.test/manifest.json", bundle, reply({ ...bundle, audio: [{ id: "changed" }] })), null);
  assert.equal(await loadMatchingManifest("http://example.test/manifest.json", bundle, reply(bundle)), null);
  assert.equal(await loadMatchingManifest("https://example.test/manifest.json", bundle,
    (async () => { throw new Error("offline"); }) as typeof fetch), null);
});
