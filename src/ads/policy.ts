export type OfflineRewardOutcome = "earned" | "dismissed" | "unavailable";

/** Interstitials only appear between episodes, never during playback or practice. */
export const INTERSTITIAL_EPISODE_GAP = 3;
export const INTERSTITIAL_COOLDOWN_MS = 5 * 60 * 1000;

/** Keep full-screen ads infrequent so a learning session remains uninterrupted. */
export function canShowInterstitial(input: {
  completed: number;
  shownAtCompleted?: number;
  lastShownAt?: number;
  now: number;
}) {
  const { completed, shownAtCompleted = 0, lastShownAt = 0, now } = input;
  if (completed - shownAtCompleted < INTERSTITIAL_EPISODE_GAP) return false;
  if (now - lastShownAt < INTERSTITIAL_COOLDOWN_MS) return false;
  return true;
}
