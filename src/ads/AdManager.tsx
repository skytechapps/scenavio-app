// Web and other platforms without Google Mobile Ads.
import type { OfflineRewardOutcome } from "./policy";

export function initializeAds(): Promise<void> {
  return Promise.resolve();
}
export function useAdsReady() {
  return false;
}
export function preloadOfflineAdSlot() {}
export function Sponsored() {
  return null;
}
export function VocabularyBanner() {
  return null;
}
export function Bonus() {
  return null;
}
export function PrivacyOptions() {
  return null;
}
export function betweenEpisodes(next: () => void) {
  next();
}

export async function watchOfflineAdSlot(): Promise<OfflineRewardOutcome> {
  return "unavailable";
}
