import { Asset } from "expo-asset";
import { useEffect, useState } from "react";
import { images } from "@/content/images";
import type { Episode } from "@/story/schema";
import { Button, color, T } from "@/ui/kit";
import { clips } from "./clips";
import { sounds } from "./sounds";
import { installedReelSource, reelSource } from "./remoteReel";
import { pack } from "@/content/pack";
import { isOfflineEpisode } from "./offlineDownload";

// Production Expo exports use content-hashed URLs. Never cache the Metro dev bundle.
export function Offline({ ep }: { ep: Episode }) {
  const [status, set] = useState<"ready" | "downloading" | "saved" | "failed">("ready");
  const pilot = reelSource(ep.id, 0, process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE,
    process.env.EXPO_PUBLIC_REEL_PILOT_URL, __DEV__);
  const remote = typeof (pilot || installedReelSource(ep.id,
    pack.animations.find((asset) => asset.id === ep.conversation?.video)?.path,
    1, process.env.EXPO_PUBLIC_CONTENT_BASE_URL, __DEV__)) === "string";
  const enabled =
    !remote && !__DEV__ && typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator;
  const route = `/play?id=${encodeURIComponent(ep.id)}`;
  const reel = ep.conversation!;
  const movie = !remote && clips[reel.video] ? Asset.fromModule(clips[reel.video]).uri : "";
  const name = `scenavio-conversation-v1-${ep.id}`;
  useEffect(() => {
    if (enabled)
      void caches
        .open(name)
        .then(async (cache) => {
          if ((await cache.match(movie)) && (await cache.match(route))) set("saved");
        })
        .catch(() => set("failed"));
  }, [enabled, name, movie, route]);
  if (isOfflineEpisode(ep.id)) return <T tint={color.green} size={13}>Ready offline</T>;
  if (remote) return <T tint={color.muted} size={13}>Streaming · internet connection required</T>;
  if (!enabled) return null;
  async function save() {
    set("downloading");
    try {
      await navigator.serviceWorker.register("/conversation-worker.js", { scope: "/play" });
      const cache = await caches.open(name);
      const sources = [
        ...reel.cast.map((c) => images[c.portrait]),
        images[ep.image],
        ...ep.vocabulary.map((w) => w.audio && sounds[w.audio]).filter((a): a is number => !!a),
      ];
      const urls = [
        movie,
        ...sources.map((source) => Asset.fromModule(source).uri),
        ...Array.from(document.scripts, (s) => s.src),
        ...performance
          .getEntriesByType("resource")
          .map((r) => r.name)
          .filter((url) => /\.(woff2?|ttf|css|js)(\?|$)/.test(url)),
      ];
      const local = [
        ...new Set(urls.filter((url) => url && new URL(url, location.href).origin === location.origin)),
      ];
      await cache.addAll([...local, route]);
      set("saved");
    } catch {
      set("failed");
    }
  }
  if (status === "saved") return <T tint={color.green}>Available offline · reopen this episode link</T>;
  return (
    <Button
      secondary
      full
      disabled={status === "downloading"}
      onPress={save}
      text={
        status === "failed"
          ? "Retry download"
          : status === "downloading"
            ? "Downloading…"
            : "Download for offline playback"
      }
    />
  );
}
