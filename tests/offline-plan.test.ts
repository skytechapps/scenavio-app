import test from "node:test";
import assert from "node:assert/strict";
import { pack } from "../src/content/pack";
import { episodeAssets, maxOfflineSlots } from "../src/media/offlinePlan";
import { offlineAssetUri, removeOfflineAssets, setOfflineAsset } from "../src/media/offlineRegistry";

test("episodeAssets collects the reel, all dialogue audio and cast artwork once", () => {
  const ep = pack.episodes.find((item) => item.conversation)!;
  assert.ok(ep);
  const assets = episodeAssets(ep);
  const keys = new Set(assets.map((item) => `${item.kind}:${item.id}`));
  assert.equal(keys.size, assets.length);
  assert.ok(assets.some((item) => item.kind === "clip" && !!item.path));
  assert.ok(assets.some((item) => item.kind === "voice" && !!item.path));
  assert.ok(assets.some((item) => item.kind === "art"));
  for (const item of assets) {
    if (item.kind === "clip" || item.kind === "voice") assert.ok(item.path);
  }
});

test("offline slots are two by default and three after the rewarded slot", () => {
  assert.equal(maxOfflineSlots(false), 2);
  assert.equal(maxOfflineSlots(undefined), 2);
  assert.equal(maxOfflineSlots(true), 3);
});

test("offline registry maps paths and clears them with the episode", () => {
  setOfflineAsset("voice/example.wav", "file:///cache/voice/example.wav", "episode-1");
  assert.equal(offlineAssetUri("voice/example.wav"), "file:///cache/voice/example.wav");
  removeOfflineAssets("episode-1");
  assert.equal(offlineAssetUri("voice/example.wav"), undefined);
});
