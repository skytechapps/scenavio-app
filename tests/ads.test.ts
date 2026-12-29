import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ANDROID_AD_UNITS, releaseAdUnits } from "@/ads/adUnits";
import {
  INTERSTITIAL_COOLDOWN_MS,
  INTERSTITIAL_EPISODE_GAP,
  canShowInterstitial,
} from "@/ads/policy";

test("Android release ships the Scenavio AdMob app ID and production units", () => {
  const manifest = readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
  assert.match(manifest, /ca-app-pub-6144672774920928~8917627836/);
  assert.doesNotMatch(manifest, /ca-app-pub-3940256099942544~3347511713/);
  assert.deepEqual(ANDROID_AD_UNITS, {
    native: "ca-app-pub-6144672774920928/9397186161",
    interstitial: "ca-app-pub-6144672774920928/7804902897",
    rewarded: "ca-app-pub-6144672774920928/5258630607",
    rewardedInterstitial: "ca-app-pub-6144672774920928/4987167863",
    banner: "ca-app-pub-6144672774920928/3841395124",
  });
  for (const id of Object.values(ANDROID_AD_UNITS)) assert.match(id, /^ca-app-pub-6144672774920928\/\d+$/);
});

test("Android release uses the configured AdMob units and supports env overrides", () => {
  assert.deepEqual(releaseAdUnits("android", {}), ANDROID_AD_UNITS);
  assert.equal(releaseAdUnits("android", { banner: " custom-banner " }).banner, "custom-banner");
  assert.equal(releaseAdUnits("android", { native: "  " }).native, ANDROID_AD_UNITS.native);
  assert.equal(releaseAdUnits("ios", {}).native, undefined);
  assert.equal(releaseAdUnits("ios", { rewarded: "ios-rewarded" }).rewarded, "ios-rewarded");
});

test("interstitial frequency respects episode gap and cooldown", () => {
  const now = 10_000_000;
  assert.equal(
    canShowInterstitial({ completed: INTERSTITIAL_EPISODE_GAP - 1, now }),
    false,
  );
  assert.equal(
    canShowInterstitial({ completed: INTERSTITIAL_EPISODE_GAP, now }),
    true,
  );
  assert.equal(
    canShowInterstitial({ completed: 5, shownAtCompleted: 3, now }),
    false,
  );
  assert.equal(
    canShowInterstitial({
      completed: 6,
      shownAtCompleted: 3,
      lastShownAt: now - INTERSTITIAL_COOLDOWN_MS + 1,
      now,
    }),
    false,
  );
  assert.equal(
    canShowInterstitial({
      completed: 6,
      shownAtCompleted: 3,
      lastShownAt: now - INTERSTITIAL_COOLDOWN_MS,
      now,
    }),
    true,
  );
});
