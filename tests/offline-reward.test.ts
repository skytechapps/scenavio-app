import { test } from "node:test";
import assert from "node:assert/strict";
import { runOfflineReward, type OfflineAdAdapter } from "@/ads/offlineReward";

function fakeAd(initiallyLoaded = false) {
  let events!: Parameters<OfflineAdAdapter["subscribe"]>[0];
  let shows = 0;
  let cleanups = 0;
  const adapter: OfflineAdAdapter = {
    isLoaded: () => initiallyLoaded,
    subscribe: (handlers) => { events = handlers; },
    show: async () => { shows++; },
    cleanup: () => { cleanups++; },
  };
  return { adapter, get events() { return events; }, get shows() { return shows; }, get cleanups() { return cleanups; } };
}

test("offline reward waits for close after earning and shows only once", async () => {
  const ad = fakeAd();
  let resolved = false;
  const result = runOfflineReward(ad.adapter).then(value => { resolved = true; return value; });
  ad.events.loaded();
  ad.events.loaded();
  ad.events.reward();
  await Promise.resolve();
  assert.equal(ad.shows, 1);
  assert.equal(resolved, false);
  ad.events.closed();
  assert.equal(await result, "earned");
  assert.equal(ad.cleanups, 1);
});

test("offline reward requires a reward event", async () => {
  const ad = fakeAd(true);
  const result = runOfflineReward(ad.adapter);
  assert.equal(ad.shows, 1);
  ad.events.closed();
  assert.equal(await result, "dismissed");
});

test("offline reward times out loading and allows cleanup", async () => {
  const ad = fakeAd();
  const result = runOfflineReward(ad.adapter, 10);
  assert.equal(await result, "unavailable");
  ad.events.loaded();
  assert.equal(ad.shows, 0);
  assert.equal(ad.cleanups, 1);
});

test("offline reward handles load and show failures", async () => {
  const ad = fakeAd();
  const result = runOfflineReward(ad.adapter);
  ad.events.error();
  assert.equal(await result, "unavailable");
  const failing = fakeAd(true);
  failing.adapter.show = async () => { throw new Error("show failed"); };
  assert.equal(await runOfflineReward(failing.adapter), "unavailable");
});

test("earned reward survives a subsequent ad error", async () => {
  const ad = fakeAd(true);
  const result = runOfflineReward(ad.adapter);
  ad.events.reward();
  ad.events.error();
  assert.equal(await result, "earned");
});
