import { useEffect, useRef, useState } from "react";
import { Alert, Image, Platform, Text, View } from "react-native";
import Constants from "expo-constants";
import { create } from "zustand";
import type { AdsConsentInfo, NativeAd, RewardedAd } from "react-native-google-mobile-ads";
import { usePlayer } from "@/player/store";
import { storage } from "@/player/storage";
import { releaseAdUnits, type AdUnits } from "./adUnits";
import { canShowInterstitial, type OfflineRewardOutcome } from "./policy";
import { runOfflineReward } from "./offlineReward";
import { Button, color, panel, row, T, useLayout } from "@/ui/kit";
import { fonts, layout, size, space, type } from "@/ui/theme";

type SDK = typeof import("react-native-google-mobile-ads");
function loadSdk(): SDK | null {
  if (Constants.executionEnvironment === "storeClient") return null;
  try {
    return require("react-native-google-mobile-ads") as SDK;
  } catch {
    return null;
  }
}
const sdk = loadSdk();

const units: AdUnits = !sdk
  ? { native: undefined, interstitial: undefined, rewarded: undefined, rewardedInterstitial: undefined, banner: undefined }
  : __DEV__
    ? {
        native: sdk.TestIds.NATIVE,
        interstitial: sdk.TestIds.INTERSTITIAL,
        rewarded: sdk.TestIds.REWARDED,
        rewardedInterstitial: sdk.TestIds.REWARDED_INTERSTITIAL,
        banner: sdk.TestIds.ADAPTIVE_BANNER,
      }
    : releaseAdUnits(Platform.OS, {
        native: process.env.EXPO_PUBLIC_ADMOB_NATIVE,
        interstitial: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL,
        rewarded: process.env.EXPO_PUBLIC_ADMOB_REWARDED,
        rewardedInterstitial: process.env.EXPO_PUBLIC_ADMOB_REWARDED_INTERSTITIAL,
        banner: process.env.EXPO_PUBLIC_ADMOB_BANNER,
      });

type Status = "idle" | "loading" | "ready" | "error";
const state = create<{ status: Status; privacy: boolean }>()(() => ({
  status: "idle",
  privacy: false,
}));

let transition: ReturnType<SDK["InterstitialAd"]["createForAdRequest"]> | undefined;
let offlineReward: ReturnType<SDK["RewardedInterstitialAd"]["createForAdRequest"]> | undefined;
let offlineRewardPending: Promise<OfflineRewardOutcome> | undefined;
let busy = false;
let sdkInitialized = false;
let initializing: Promise<void> | null = null;

let stats: Record<string, number> = {};
try {
  const saved = storage.getItem("ad_stats");
  const parsed = saved ? JSON.parse(String(saved)) : null;
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "number" && Number.isFinite(value)) stats[key] = value;
    }
  }
} catch {
  stats = {};
}
function log(key: string) {
  stats[key] = (stats[key] || 0) + 1;
  try {
    storage.setItem("ad_stats", JSON.stringify(stats));
  } catch {
    // Ad event logging must never interrupt playback or rewards.
  }
}

function loadTransition(api: SDK) {
  if (!units.interstitial || state.getState().status !== "ready" || transition) return;
  const ad = api.InterstitialAd.createForAdRequest(units.interstitial);
  transition = ad;
  ad.addAdEventListener(api.AdEventType.OPENED, () => {
    stats.last = Date.now();
    stats.count = usePlayer.getState().completed;
    log("interstitial_opened");
  });
  ad.addAdEventListener(api.AdEventType.ERROR, () => {
    if (transition === ad) transition = undefined;
    ad.removeAllListeners();
    log("interstitial_error");
  });
  ad.load();
}

async function applyConsent(api: SDK, info: AdsConsentInfo) {
  state.setState({ privacy: info.privacyOptionsRequirementStatus === "REQUIRED" });
  if (!info.canRequestAds) {
    transition?.removeAllListeners();
    transition = undefined;
    offlineReward?.removeAllListeners();
    offlineReward = undefined;
    state.setState({ status: "error" });
    return;
  }
  if (!sdkInitialized) {
    await api.default().setRequestConfiguration({ maxAdContentRating: api.MaxAdContentRating.PG });
    await api.default().initialize();
    sdkInitialized = true;
  }
  state.setState({ status: "ready" });
  loadTransition(api);
}

/** Gather consent once per app start before any ad request is made. */
export function initializeAds(): Promise<void> {
  if (!sdk || !Object.values(units).some(Boolean)) return Promise.resolve();
  if (state.getState().status === "ready") return Promise.resolve();
  if (initializing) return initializing;
  initializing = (async () => {
    state.setState({ status: "loading" });
    try {
      const info = await sdk.AdsConsent.gatherConsent();
      await applyConsent(sdk, info);
    } catch {
      state.setState({ status: "error" });
    } finally {
      initializing = null;
    }
  })();
  return initializing;
}

async function openPrivacyOptions() {
  if (!sdk) return;
  const wasReady = state.getState().status === "ready";
  if (!wasReady) state.setState({ status: "loading" });
  try {
    const info = await sdk.AdsConsent.showPrivacyOptionsForm();
    await applyConsent(sdk, info);
  } catch {
    state.setState({ status: sdkInitialized ? "ready" : "error" });
    Alert.alert(
      "Couldn’t open ad privacy options",
      "Check your connection and try again.",
    );
  }
}

export function useAdsReady() {
  return state((select) => select.status === "ready");
}

export function PrivacyOptions() {
  const required = state((select) => select.privacy);
  return required ? (
    <Button text="Ad privacy options" secondary onPress={() => void openPrivacyOptions()} />
  ) : null;
}

export function betweenEpisodes(next: () => void) {
  if (busy) return;
  if (!sdk || state.getState().status !== "ready") {
    next();
    return;
  }
  const api = sdk;
  const ad = transition;
  if (
    !ad ||
    !ad.loaded ||
    !canShowInterstitial({
      completed: usePlayer.getState().completed,
      lastShownAt: stats.last,
      shownAtCompleted: stats.count,
      now: Date.now(),
    })
  ) {
    if (!ad) loadTransition(api);
    next();
    return;
  }
  busy = true;
  transition = undefined;
  const done = () => {
    if (!busy) return;
    busy = false;
    ad.removeAllListeners();
    next();
    loadTransition(api);
  };
  ad.addAdEventListener(api.AdEventType.CLOSED, done);
  ad.addAdEventListener(api.AdEventType.ERROR, done);
  void ad.show().catch(done);
}

/** Native advanced card on Home, rendered below the learning content. */
export function Sponsored() {
  const status = state((select) => select.status);
  const [native, setNative] = useState<NativeAd | null>(null);
  useEffect(() => {
    if (status === "idle") void initializeAds();
  }, [status]);
  useEffect(() => {
    if (status !== "ready" || !sdk || !units.native) return;
    let active = true;
    let current: NativeAd | undefined;
    void sdk.NativeAd.createForAdRequest(units.native, {
      aspectRatio: sdk.NativeMediaAspectRatio.LANDSCAPE,
      adChoicesPlacement: sdk.NativeAdChoicesPlacement.TOP_RIGHT,
      startVideoMuted: true,
    })
      .then((ad) => {
        if (!active) {
          ad.destroy();
          return;
        }
        current = ad;
        ad.addAdEventListener(sdk.NativeAdEventType.IMPRESSION, () => log("native_impression"));
        setNative(ad);
      })
      .catch(() => log("native_error"));
    return () => {
      active = false;
      current?.removeAllAdEventListeners();
      current?.destroy();
      setNative(null);
    };
  }, [status]);
  if (!native || !sdk || status !== "ready") return null;
  const { NativeAdView, NativeMediaView, NativeAsset, NativeAssetType: Type } = sdk;
  return (
    <NativeAdView nativeAd={native} style={[panel, { width: "100%", maxWidth: layout.sheet, alignSelf: "center" }]}>
      <T tint={color.muted} variant="label">
        Advertisement
      </T>
      <View style={[row, { gap: 12 }]}>
        {native.icon && (
          <NativeAsset assetType={Type.ICON}>
            <Image source={{ uri: native.icon.url }} style={{ width: 44, height: 44 }} />
          </NativeAsset>
        )}
        <NativeAsset assetType={Type.HEADLINE}>
          <Text style={{ color: color.text, fontFamily: fonts.semi, fontSize: type.card.size, lineHeight: type.card.line, flex: 1 }}>{native.headline}</Text>
        </NativeAsset>
      </View>
      {!!native.mediaContent && <NativeMediaView style={{ width: "100%", aspectRatio: native.mediaContent.aspectRatio || size.artwork }} />}
      {!!native.body && <NativeAsset assetType={Type.BODY}>
        <Text style={{ color: color.muted, fontFamily: fonts.regular, fontSize: type.secondary.size }}>{native.body}</Text>
      </NativeAsset>}
      {!!native.callToAction && <NativeAsset assetType={Type.CALL_TO_ACTION}>
        <Text style={{ color: color.accent, minHeight: size.target, paddingVertical: space.sm, fontFamily: fonts.semi }}>{native.callToAction}</Text>
      </NativeAsset>}
    </NativeAdView>
  );
}

/** Adaptive banner shown at the end of the Vocabulary list, hidden while reviewing. */
export function VocabularyBanner() {
  const status = state((select) => select.status);
  const { inner } = useLayout();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (status === "idle") void initializeAds();
  }, [status]);
  if (!sdk || status !== "ready" || !units.banner || failed) return null;
  const { BannerAd, BannerAdSize } = sdk;
  const width = Math.max(0, Math.floor(Math.min(inner, layout.reading)));
  if (width <= 0) return null;
  return (
    <View style={{ alignItems: "center", paddingTop: space.xs }}>
      <BannerAd
        unitId={units.banner}
        size={BannerAdSize.INLINE_ADAPTIVE_BANNER}
        width={width}
        onAdFailedToLoad={() => {
          log("banner_error");
          setFailed(true);
        }}
        onAdImpression={() => log("banner_impression")}
      />
    </View>
  );
}

/** Preload the opt-in rewarded interstitial while the extra-slot action is visible. */
export function preloadOfflineAdSlot() {
  if (!sdk || !units.rewardedInterstitial || state.getState().status !== "ready" || offlineReward) return;
  const ad = sdk.RewardedInterstitialAd.createForAdRequest(units.rewardedInterstitial);
  offlineReward = ad;
  ad.addAdEventListener(sdk.AdEventType.ERROR, () => {
    if (offlineReward === ad) offlineReward = undefined;
    ad.removeAllListeners();
    log("rewarded_interstitial_error");
  });
  ad.load();
}

export async function watchOfflineAdSlot(): Promise<OfflineRewardOutcome> {
  if (offlineRewardPending) return "unavailable";
  if (!sdk || !units.rewardedInterstitial || state.getState().status !== "ready") return "unavailable";
  if (!offlineReward) preloadOfflineAdSlot();
  const ad = offlineReward;
  if (!ad) return "unavailable";
  const api = sdk;
  const pending = runOfflineReward({
    isLoaded: () => ad.loaded,
    subscribe: (events) => {
      ad.removeAllListeners();
      ad.addAdEventListener(api.RewardedAdEventType.LOADED, () => {
        log("rewarded_interstitial_loaded");
        events.loaded();
      });
      ad.addAdEventListener(api.RewardedAdEventType.EARNED_REWARD, () => {
        log("rewarded_interstitial_complete");
        events.reward();
      });
      ad.addAdEventListener(api.AdEventType.ERROR, () => {
        log("rewarded_interstitial_error");
        events.error();
      });
      ad.addAdEventListener(api.AdEventType.CLOSED, () => {
        log("rewarded_interstitial_closed");
        events.closed();
      });
      ad.addAdEventListener(api.AdEventType.OPENED, () => log("rewarded_interstitial_opened"));
    },
    show: () => ad.show(),
    cleanup: () => {
      ad.removeAllListeners();
      if (offlineReward === ad) offlineReward = undefined;
    },
  });
  offlineRewardPending = pending;
  try {
    return await pending;
  } finally {
    if (offlineRewardPending === pending) offlineRewardPending = undefined;
  }
}

/** Optional rewarded ad on Results for 10 bonus XP. */
export function Bonus() {
  const status = state((select) => select.status);
  const result = usePlayer((select) => select.result);
  const [loaded, setLoaded] = useState<RewardedAd | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const showing = useRef(false);
  const canOffer = status === "ready" && !!sdk && !!units.rewarded && !!result && !result.bonus;

  useEffect(() => {
    if (!canOffer || !sdk || !units.rewarded || !result) return;
    let active = true;
    let earned = false;
    const rewarded = sdk.RewardedAd.createForAdRequest(units.rewarded);
    rewarded.addAdEventListener(sdk.RewardedAdEventType.LOADED, () => {
      if (active) setLoaded(rewarded);
    });
    rewarded.addAdEventListener(sdk.AdEventType.ERROR, () => {
      if (!active) return;
      showing.current = false;
      log("rewarded_error");
      setLoaded(null);
    });
    rewarded.addAdEventListener(sdk.RewardedAdEventType.EARNED_REWARD, () => {
      earned = true;
      const p = usePlayer.getState();
      if (p.result !== result || result.bonus) return;
      p.update({ xp: p.xp + 10, result: { ...result, bonus: 10 } });
      log("rewarded_complete");
    });
    rewarded.addAdEventListener(sdk.AdEventType.OPENED, () => log("rewarded_opened"));
    rewarded.addAdEventListener(sdk.AdEventType.CLOSED, () => {
      showing.current = false;
      if (!active) return;
      setLoaded(null);
      if (!earned) setReloadKey((key) => key + 1);
    });
    rewarded.load();
    return () => {
      active = false;
      showing.current = false;
      rewarded.removeAllListeners();
    };
  }, [canOffer, reloadKey, result]);

  if (!canOffer || !loaded || status !== "ready") return null;
  return (
    <Button
      text="Watch an ad for 10 bonus XP"
      secondary
      onPress={() => {
        if (!loaded.loaded || showing.current) return;
        showing.current = true;
        void loaded.show().catch(() => {
          showing.current = false;
          setLoaded(null);
          setReloadKey((key) => key + 1);
        });
      }}
    />
  );
}
