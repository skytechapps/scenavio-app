import type { ExpoConfig } from "expo/config";

// Keep in sync with palette.bg in src/ui/theme.ts. Native config can't require a .ts module.
const background = "#101114";

const config: ExpoConfig = {
  name: "Scenavio",
  slug: "scenavio",
  scheme: "scenavio",
  version: "1.0.6",
  icon: "./assets/icon.png",
  orientation: "default",
  userInterfaceStyle: "dark",
  backgroundColor: background,
  android: { package: "app.scenavio.mobile",
    adaptiveIcon: { foregroundImage: "./assets/adaptive-foreground.png", backgroundColor: background } },
  ios: { bundleIdentifier: "app.scenavio.mobile", supportsTablet: true },
  web: { bundler: "metro", favicon: "./assets/icon.png" },
  plugins: [
    "expo-router",
    "expo-font",
    "expo-asset",
    "expo-image",
    "expo-video",
    "expo-sqlite",
    ["expo-audio", { microphonePermission: false, recordAudioAndroid: false }],
    ["expo-speech-recognition", {
      microphonePermission: "Allow Scenavio to listen when you practice speaking.",
      speechRecognitionPermission: "Allow Scenavio to recognize your spoken practice.",
    }],
    ["expo-splash-screen", { backgroundColor: background, image: "./assets/icon.png", imageWidth: 115 }],
    [
      "react-native-google-mobile-ads",
      {
        androidAppId: process.env.ADMOB_ANDROID_APP_ID || "ca-app-pub-3940256099942544~3347511713",
        iosAppId: process.env.ADMOB_IOS_APP_ID || "ca-app-pub-3940256099942544~1458002511",
      },
    ],
  ],
};
export default config;
