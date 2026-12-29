export type AdUnitKey =
  | "native"
  | "interstitial"
  | "rewarded"
  | "rewardedInterstitial"
  | "banner";

export type AdUnits = Record<AdUnitKey, string | undefined>;
export type AdUnitEnv = Partial<Record<AdUnitKey, string | undefined>>;

/**
 * Production Android AdMob units for Scenavio.
 * Keep in sync with the Android App ID in app.config.ts and
 * android/app/src/main/AndroidManifest.xml. EXPO_PUBLIC_ADMOB_* build-time
 * variables can override individual units for a specific build.
 */
export const ANDROID_AD_UNITS: Record<AdUnitKey, string> = {
  native: "ca-app-pub-6144672774920928/9397186161",
  interstitial: "ca-app-pub-6144672774920928/7804902897",
  rewarded: "ca-app-pub-6144672774920928/5258630607",
  rewardedInterstitial: "ca-app-pub-6144672774920928/4987167863",
  banner: "ca-app-pub-6144672774920928/3841395124",
};

function clean(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Resolve release ad units. Android falls back to the configured production
 * units; other platforms stay disabled unless explicit env IDs are supplied.
 */
export function releaseAdUnits(platform: string, env: AdUnitEnv = {}): AdUnits {
  const configured: AdUnits = {
    native: clean(env.native),
    interstitial: clean(env.interstitial),
    rewarded: clean(env.rewarded),
    rewardedInterstitial: clean(env.rewardedInterstitial),
    banner: clean(env.banner),
  };
  if (platform !== "android") return configured;
  return {
    native: configured.native ?? ANDROID_AD_UNITS.native,
    interstitial: configured.interstitial ?? ANDROID_AD_UNITS.interstitial,
    rewarded: configured.rewarded ?? ANDROID_AD_UNITS.rewarded,
    rewardedInterstitial: configured.rewardedInterstitial ?? ANDROID_AD_UNITS.rewardedInterstitial,
    banner: configured.banner ?? ANDROID_AD_UNITS.banner,
  };
}
