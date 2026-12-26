import { Asset } from "expo-asset";
import { useEffect, useState } from "react";
import { images } from "@/content/images";
import type { Episode } from "@/story/schema";
import { Button, color, T } from "@/ui/kit";
import { clips } from "./clips";
import { sounds } from "./sounds";

// Production Expo exports use content-hashed URLs. Never cache the Metro dev bundle.
export function Offline({ ep }: { ep: Episode }) {
  const [status, set] = useState<"ready" | "downloading" | "saved" | "failed">("ready");
  const enabled =
    !__DEV__ && typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator;
  const route = `/play?id=${encodeURIComponent(ep.id)}`;
  const reel = ep.conversation!;
  const movie = Asset.fromModule(clips[reel.video]).uri;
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
