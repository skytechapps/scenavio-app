import React, { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { initializeAds } from "@/ads/AdManager";
import { color } from "@/ui/kit";
import { AppState, View } from "react-native";
import { MotionProvider, useMotionPreference } from "@/ui/Motion";
import { VioLaunch } from "@/ui/VioLaunch";
import { motion } from "@/ui/theme";
import * as SplashScreen from "expo-splash-screen";
import { prepareVideoCache } from "@/media/videoCache";
import { initializeOfflineDownloads } from "@/media/offlineDownload";
import { usePlayer } from "@/player/store";
import { refreshRemoteCatalog, restoreRemoteCatalog } from "@/story/liveCatalog";

void SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 0 });

export default function Layout() {
  return <MotionProvider><Routes /></MotionProvider>;
}
function Routes() {
  const reduced = useMotionPreference();
  const [cacheReady, setCacheReady] = useState(false);
  useEffect(() => {
    let active = true;
    const hydrated = usePlayer.persist.hasHydrated()
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          const unsubscribe = usePlayer.persist.onFinishHydration(() => { unsubscribe(); resolve(); });
        });
    void Promise.all([prepareVideoCache(), hydrated.then(async () => {
      await restoreRemoteCatalog();
      await initializeOfflineDownloads();
    })])
      .catch(() => {})
      .finally(() => { if (active) setCacheReady(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!cacheReady) return;
    void refreshRemoteCatalog();
    const timer = setInterval(() => { void refreshRemoteCatalog(); }, 5 * 60 * 1000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void refreshRemoteCatalog();
        void initializeAds();
      }
    });
    return () => { clearInterval(timer); subscription.remove(); };
  }, [cacheReady]);
  const [loaded, error] = useFonts({
    Jakarta: require("@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf"),
    Medium: require("@expo-google-fonts/plus-jakarta-sans/500Medium/PlusJakartaSans_500Medium.ttf"),
    Semi: require("@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf"),
    Bold: require("@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf"),
    Heavy: require("@expo-google-fonts/plus-jakarta-sans/800ExtraBold/PlusJakartaSans_800ExtraBold.ttf"),
  });
  useEffect(() => {
    if (!cacheReady || (!loaded && !error)) return;
    const timer = setTimeout(() => { void initializeAds(); }, 400);
    return () => clearTimeout(timer);
  }, [cacheReady, loaded, error]);
  const [screenReady, setScreenReady] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <StatusBar style="light" />
      {cacheReady && (loaded || error) && (
        <View style={{ flex: 1 }} onLayout={() => setScreenReady(true)}>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: reduced ? "none" : "fade",
              animationDuration: motion.screen,
              contentStyle: { backgroundColor: color.bg },
              title: "Scenavio",
            }}
          />
        </View>
      )}
      <VioLaunch screenReady={screenReady} />
    </View>
  );
}
