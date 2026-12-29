const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");
const fs = require("fs");

const config = getDefaultConfig(__dirname);
if (process.env.SCENAVIO_REMOTE_ONLY === "1") {
  const remoteInstalled = path.join(__dirname, "src/content/installed-remote.ts");
  const remoteBreakfast = path.join(__dirname, "src/content/breakfastAssets-remote.ts");
  const remoteLearning = path.join(__dirname, "src/content/learning-metadata-remote.json");
  if (![remoteInstalled, remoteBreakfast, remoteLearning].every(file => fs.existsSync(file)) ||
      process.env.EXPO_PUBLIC_REMOTE_ASSETS !== "1") {
    throw new Error("Prepare the remote-only registries and enable EXPO_PUBLIC_REMOTE_ASSETS=1 before building.");
  }
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (moduleName === "@/content/learning-metadata.json") {
      return context.resolveRequest(context, remoteLearning, platform);
    }
    if (moduleName === "@/content/installed" ||
        (path.dirname(context.originModulePath) === path.join(__dirname, "src/content") && moduleName === "./installed")) {
      return context.resolveRequest(context, remoteInstalled, platform);
    }
    if (moduleName === "@/content/breakfastAssets" ||
        (path.dirname(context.originModulePath) === path.join(__dirname, "src/content") && moduleName === "./breakfastAssets")) {
      return context.resolveRequest(context, remoteBreakfast, platform);
    }
    return context.resolveRequest(context, moduleName, platform);
  };
}
if (process.env.SCENAVIO_PILOT_NO_BUNDLE === "1") {
  const pilot = path.join(__dirname, "src/content/installed-pilot.ts");
  if (!fs.existsSync(pilot) || !process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE ||
      !process.env.EXPO_PUBLIC_REEL_PILOT_URL || !process.env.EXPO_PUBLIC_MANIFEST_PILOT_URL) {
    throw new Error("Prepare the remote pilot registry and configure both pilot URLs before building.");
  }
  if (!fs.readFileSync(pilot, "utf8").startsWith(
    `// Streaming pilot: ${process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE}\n`
  )) throw new Error("The prepared registry does not match the configured pilot episode.");
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    const fromContent = path.dirname(context.originModulePath) === path.join(__dirname, "src/content");
    if (moduleName === "@/content/installed" || (fromContent && moduleName === "./installed")) {
      return context.resolveRequest(context, pilot, platform);
    }
    return context.resolveRequest(context, moduleName, platform);
  };
}
module.exports = config;
