import { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import Constants from "expo-constants";
import { create } from "zustand";
import type { NativeAd } from "react-native-google-mobile-ads";
import { usePlayer } from "@/player/store";
import { storage } from "@/player/storage";
import { Button, color, panel, row, T } from "@/ui/kit";
import { fonts, layout, size, space, type } from "@/ui/theme";

type SDK = typeof import("react-native-google-mobile-ads");
const sdk: SDK | null =
  Constants.executionEnvironment === "storeClient" ? null : require("react-native-google-mobile-ads");
const units = {
  native: __DEV__ ? sdk?.TestIds.NATIVE : process.env.EXPO_PUBLIC_ADMOB_NATIVE,
  interstitial: __DEV__ ? sdk?.TestIds.INTERSTITIAL : process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL,
  rewarded: __DEV__ ? sdk?.TestIds.REWARDED : process.env.EXPO_PUBLIC_ADMOB_REWARDED,
};
type Status = "idle" | "loading" | "ready" | "error";
const state = create<{ status: Status; privacy: boolean; reward: Status }>()(() => ({
  status: "idle",
  privacy: false,
  reward: "idle",
}));
let transition: ReturnType<SDK["InterstitialAd"]["createForAdRequest"]> | undefined;
let reward: ReturnType<SDK["RewardedAd"]["createForAdRequest"]> | undefined;
let busy = false;
const stats = JSON.parse(String(storage.getItem("ad_stats") || "{}")) as Record<string, number>;
function log(key: string) {
  stats[key] = (stats[key] || 0) + 1;
  storage.setItem("ad_stats", JSON.stringify(stats));
}
function loadTransition(api: SDK) {
  if (!units.interstitial || state.getState().status !== "ready") return;
  const ad = api.InterstitialAd.createForAdRequest(units.interstitial);
  transition = ad;
  ad.addAdEventListener(api.AdEventType.OPENED, () => {
    stats.last = Date.now();
    stats.count = usePlayer.getState().completed;
    log("interstitial_opened");
  });
  ad.addAdEventListener(api.AdEventType.ERROR, () => {
    transition = undefined;
    log("interstitial_error");
  });
  ad.load();
}
async function consent(privacy = false) {
  if (!sdk || !Object.values(units).some(Boolean) || state.getState().status === "loading") return;
  state.setState({ status: "loading" });
  try {
    const info = privacy
      ? await sdk.AdsConsent.showPrivacyOptionsForm()
      : await sdk.AdsConsent.gatherConsent();
    state.setState({ privacy: info.privacyOptionsRequirementStatus === "REQUIRED" });
    if (!info.canRequestAds) {
      state.setState({ status: "error" });
      return;
    }
    await sdk.default().initialize();
    state.setState({ status: "ready" });
    loadTransition(sdk);
  } catch {
    state.setState({ status: "error" });
  }
}
export function betweenEpisodes(next: () => void) {
  const ad = transition;
  if (busy) return;
  if (sdk && !ad && state.getState().status === "ready") loadTransition(sdk);
  if (
    !sdk ||
    state.getState().status !== "ready" ||
    !ad?.loaded ||
    Date.now() - (stats.last || 0) < 300000 ||
    usePlayer.getState().completed - (stats.count || 0) < 3
  ) {
    next();
    return;
  }
  busy = true;
  const done = () => {
    if (!busy) return;
    busy = false;
    ad.removeAllListeners();
    next();
    loadTransition(sdk);
  };
  ad.addAdEventListener(sdk.AdEventType.CLOSED, done);
  ad.addAdEventListener(sdk.AdEventType.ERROR, done);
  void ad.show().catch(done);
}
export function PrivacyOptions() {
  return state((s) => s.privacy) ? (
    <Button text="Ad privacy options" secondary onPress={() => void consent(true)} />
  ) : null;
}
export function Sponsored() {
  const status = state((s) => s.status);
  const [native, setNative] = useState<NativeAd>();
  useEffect(() => {
    if (status === "idle") void consent();
    if (status !== "ready" || !sdk || !units.native) return;
    let active = true,
      current: NativeAd | undefined;
    sdk.NativeAd.createForAdRequest(units.native)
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
      current?.destroy();
      setNative(undefined);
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

export async function watchOfflineAdSlot(): Promise<boolean> {
  if (!sdk || !units.rewarded || state.getState().status !== "ready") return false;
  const ad = sdk.RewardedAd.createForAdRequest(units.rewarded);
  try {
    await ad.load();
  } catch {
    return false;
  }
  return await new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    ad.addAdEventListener(sdk.RewardedAdEventType.EARNED_REWARD, () => finish(true));
    ad.addAdEventListener(sdk.AdEventType.ERROR, () => finish(false));
    ad.addAdEventListener(sdk.AdEventType.CLOSED, () => finish(false));
    ad.show().catch(() => finish(false));
  });
}
export function Bonus() {
  const { status, reward: ready } = state();
  const result = usePlayer((p) => p.result);
  useEffect(() => {
    if (!sdk || status !== "ready" || !units.rewarded || !result || result.bonus) return;
    state.setState({ reward: "loading" });
    const ad = sdk.RewardedAd.createForAdRequest(units.rewarded);
    reward = ad;
    ad.addAdEventListener(sdk.RewardedAdEventType.LOADED, () => state.setState({ reward: "ready" }));
    ad.addAdEventListener(sdk.AdEventType.OPENED, () => {
      stats.last = Date.now();
      log("rewarded_opened");
    });
    ad.addAdEventListener(sdk.RewardedAdEventType.EARNED_REWARD, () => {
      const p = usePlayer.getState();
      if (p.result !== result || result.bonus) return;
      p.update({ xp: p.xp + 10, result: { ...result, bonus: 10 } });
      log("rewarded_complete");
    });
    ad.addAdEventListener(sdk.AdEventType.ERROR, () => {
      busy = false;
      state.setState({ reward: "error" });
    });
    ad.addAdEventListener(sdk.AdEventType.CLOSED, () => {
      busy = false;
      state.setState({ reward: "idle" });
    });
    ad.load();
    return () => {
      busy = false;
      ad.removeAllListeners();
      reward = undefined;
    };
  }, [result, status]);
  if (result?.bonus || ready !== "ready" || status !== "ready") return null;
  return (
    <Button
      text="Watch an ad for 10 bonus XP"
      secondary
      onPress={() => {
        if (!reward?.loaded || busy) return;
        busy = true;
        void reward.show().catch(() => {
          busy = false;
          state.setState({ reward: "error" });
        });
      }}
    />
  );
}
