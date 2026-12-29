import type { OfflineRewardOutcome } from "./policy";

export const OFFLINE_AD_LOAD_TIMEOUT_MS = 15_000;

type OfflineAdEvents = {
  loaded: () => void;
  reward: () => void;
  closed: () => void;
  error: () => void;
};

export type OfflineAdAdapter = {
  isLoaded: () => boolean;
  subscribe: (events: OfflineAdEvents) => void;
  show: () => Promise<unknown>;
  cleanup: () => void;
};

/** Wait for a loaded ad, then grant the reward only after the ad closes. */
export function runOfflineReward(
  ad: OfflineAdAdapter,
  timeoutMs = OFFLINE_AD_LOAD_TIMEOUT_MS,
): Promise<OfflineRewardOutcome> {
  return new Promise((resolve) => {
    let settled = false;
    let showing = false;
    let earned = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (outcome: OfflineRewardOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      ad.cleanup();
      resolve(outcome);
    };
    const show = () => {
      if (settled || showing) return;
      showing = true;
      clearTimeout(timer);
      try {
        void ad.show().catch(() => finish(earned ? "earned" : "unavailable"));
      } catch {
        finish(earned ? "earned" : "unavailable");
      }
    };
    ad.subscribe({
      loaded: show,
      reward: () => { earned = true; },
      closed: () => finish(earned ? "earned" : "dismissed"),
      error: () => finish(earned ? "earned" : "unavailable"),
    });
    if (settled) return;
    if (ad.isLoaded()) show();
    else if (!showing) timer = setTimeout(() => finish("unavailable"), timeoutMs);
  });
}
