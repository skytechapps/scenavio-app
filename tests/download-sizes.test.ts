import test from "node:test";
import assert from "node:assert/strict";
import { measureDownloadSizes } from "../src/media/downloadSizes";
import { offlineAssetUri, removeOfflineAssets, setOfflineAsset } from "../src/media/offlineRegistry";

test("download sizing tolerates missing headers and limits concurrent requests", async () => {
  let active = 0;
  let peak = 0;
  const request: typeof fetch = async (input) => {
    active++;
    peak = Math.max(peak, active);
    await Promise.resolve();
    active--;
    return new Response(null, { status: 200, headers: String(input) === "unknown" ? {} : { "content-length": "12" } });
  };
  const result = await measureDownloadSizes(["local", "a", "b", "c", "d", "unknown"], url => url === "local" ? 7 : undefined, request);
  assert.deepEqual(result, [7, 12, 12, 12, 12, 0]);
  assert.ok(peak <= 4);
});

test("removing one downloaded episode keeps shared media registered for the other", () => {
  setOfflineAsset("art/shared.jpg", "file:///one.jpg", "one");
  setOfflineAsset("art/shared.jpg", "file:///two.jpg", "two");
  removeOfflineAssets("two");
  assert.equal(offlineAssetUri("art/shared.jpg"), "file:///one.jpg");
  removeOfflineAssets("one");
  assert.equal(offlineAssetUri("art/shared.jpg"), undefined);
});

test("parallel download work is bounded and settles in-flight tasks before failure", async () => {
  const { forEachConcurrent } = await import("../src/media/concurrent");
  let active = 0;
  let peak = 0;
  let finished = 0;
  await assert.rejects(forEachConcurrent([0, 1, 2, 3, 4], 2, async (item) => {
    active++;
    peak = Math.max(peak, active);
    await Promise.resolve();
    active--;
    finished++;
    if (item === 1) throw new Error("failed");
  }));
  assert.ok(peak <= 2);
  assert.equal(active, 0);
  assert.ok(finished >= 2);
});

test("card size estimates are deduplicated and run one episode at a time", async () => {
  const { estimateEpisodeSize } = await import("../src/media/sizeEstimates");
  let calls = 0;
  let active = 0;
  let peak = 0;
  const measure = async () => {
    calls++;
    active++;
    peak = Math.max(peak, active);
    await Promise.resolve();
    active--;
    return 42;
  };
  const [a, b, c] = await Promise.all([
    estimateEpisodeSize("test-a", measure),
    estimateEpisodeSize("test-a", measure),
    estimateEpisodeSize("test-b", measure),
  ]);
  assert.deepEqual([a, b, c], [42, 42, 42]);
  assert.equal(calls, 2);
  assert.equal(peak, 1);
});
