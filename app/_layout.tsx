import React, { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { color } from "@/ui/kit";
import { View } from "react-native";
import { MotionProvider, useMotionPreference } from "@/ui/Motion";
import { motion } from "@/ui/theme";
import * as SplashScreen from "expo-splash-screen";
import { prepareVideoCache } from "@/media/videoCache";
import { initializeOfflineDownloads } from "@/media/offlineDownload";
import { usePlayer } from "@/player/store";

void SplashScreen.preventAutoHideAsync().catch(() => {});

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
    void Promise.all([prepareVideoCache(), hydrated.then(initializeOfflineDownloads)])
      .catch(() => {})
      .finally(() => { if (active) setCacheReady(true); });
    return () => { active = false; };
  }, []);
  const [loaded, error] = useFonts({
    Jakarta: require("@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf"),
    Medium: require("@expo-google-fonts/plus-jakarta-sans/500Medium/PlusJakartaSans_500Medium.ttf"),
    Semi: require("@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf"),
    Bold: require("@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf"),
    Heavy: require("@expo-google-fonts/plus-jakarta-sans/800ExtraBold/PlusJakartaSans_800ExtraBold.ttf"),
  });
  if ((!loaded && !error) || !cacheReady) return <View style={{ flex: 1, backgroundColor: color.bg }} />;
  return (
    <View key="ready" style={{ flex: 1, backgroundColor: color.bg }} onLayout={() => { void SplashScreen.hideAsync().catch(() => {}); }}>
      <StatusBar style="light" />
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
  );
}
