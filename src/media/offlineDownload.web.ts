import { Asset } from "expo-asset";
import { images } from "@/content/images";
import { clips } from "./clips";
import { sounds } from "./sounds";
import { episodeAssetRefs, episodeAssets, maxOfflineSlots } from "./offlinePlan";
import { remoteAsset } from "./remoteAssets";
import { installedReelSource, reelSource } from "./remoteReel";
import { usePlayer } from "@/player/store";
import type { Episode } from "@/story/schema";
import { measureDownloadSizes } from "./downloadSizes";
import { forEachConcurrent } from "./concurrent";

const cacheName = (id: string) => `scenavio-episode-${id}`;
const markerUrl = (id: string) => new URL(`/__scenavio_offline__/${encodeURIComponent(id)}`, location.origin).href;

function sources(ep: Episode) {
  const refs = episodeAssets(ep);
  if (!refs.length || refs.length !== new Set(episodeAssetRefs(ep).map(ref => `${ref.kind}:${ref.id}`)).size) {
    throw new Error("Episode media metadata is incomplete");
  }
  return refs.map(ref => {
    const remote = ref.kind === "clip"
      ? installedReelSource(ep.id, ref.path, 0, process.env.EXPO_PUBLIC_CONTENT_BASE_URL, __DEV__) ||
        reelSource(ep.id, 0, process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE, process.env.EXPO_PUBLIC_REEL_PILOT_URL, __DEV__)
      : remoteAsset(ref.kind, ref.id);
    if (typeof remote === "string") return new URL(remote, location.href).href;
    const module = ref.kind === "clip" ? clips[ref.id] : ref.kind === "voice" ? sounds[ref.id] : images[ref.id];
    if (!module) throw new Error(`Missing ${ref.kind} ${ref.id}`);
    return new URL(Asset.fromModule(module).uri, location.href).href;
  });
}

async function complete(id: string) {
  try {
    const cache = await caches.open(cacheName(id));
    const marker = await cache.match(markerUrl(id));
    if (!marker) return false;
    const urls: unknown = await marker.json();
    if (!Array.isArray(urls) || !urls.length || !urls.every(url => typeof url === "string")) return false;
    for (const url of urls) if (!await cache.match(url)) return false;
    return true;
  } catch { return false; }
}

export async function initializeOfflineDownloads() {
  const state = usePlayer.getState();
  if (typeof window === "undefined" || !("caches" in window) || !("serviceWorker" in navigator)) {
    if (state.offline.length) state.update({ offline: [] });
    return;
  }
  const valid: string[] = [];
  for (const id of state.offline) if (await complete(id)) valid.push(id);
  if (valid.length !== state.offline.length) state.update({ offline: valid });
}

let downloading = false;
export async function downloadEpisode(ep: Episode, onProgress?: (value: number | null) => void) {
  if (downloading) throw new Error("Another download is in progress");
  if (typeof window === "undefined" || !("caches" in window) || !("serviceWorker" in navigator) || __DEV__) {
    throw new Error("Browser offline downloads require a production build and service worker");
  }
  downloading = true;
  try {
    const state = usePlayer.getState();
    if (state.offline.includes(ep.id) && await complete(ep.id)) return;
    if (state.offline.length >= maxOfflineSlots(state.offlineAdSlot)) throw new Error("Offline slots are full");
    await navigator.serviceWorker.register("/conversation-worker.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    const media = sources(ep);
    const shell = [
      `/play?id=${encodeURIComponent(ep.id)}`,
      ...Array.from(document.scripts, script => script.src),
      ...Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'), link => link.href),
      ...performance.getEntriesByType("resource").map(entry => entry.name).filter(url => /\.(woff2?|ttf|css|js)(\?|$)/i.test(url)),
    ];
    const urls = [...new Set([...media, ...shell.filter(Boolean)].map(url => new URL(url, location.href).href))];
    const cache = await caches.open(cacheName(ep.id));
    await cache.delete(markerUrl(ep.id));
    const sizes = await measureDownloadSizes(urls);
    const total = sizes.every(size => size > 0) ? sizes.reduce((sum, size) => sum + size, 0) : 0;
    const transferred = sizes.map(() => 0);
    const report = () => {
      if (total) onProgress?.(transferred.reduce((sum, value) => sum + value, 0) / total);
    };
    onProgress?.(total ? 0 : null);
    await forEachConcurrent(urls, 4, async (url, index) => {
      let response: Response | undefined;
      for (let attempt = 0; attempt < 3 && !response; attempt++) {
        try {
          const candidate = await fetch(url);
          if (candidate.ok) response = candidate;
        } catch {
          // Retry transient connection failures.
        }
      }
      if (!response) throw new Error("Media download failed");
      if (total && response.body) {
        const copy = response.clone();
        const reader = response.body.getReader();
        let received = 0;
        await Promise.all([
          cache.put(url, copy),
          (async () => {
            while (true) {
              const part = await reader.read();
              if (part.done) break;
              received += part.value.byteLength;
              transferred[index] = Math.min(received, sizes[index]);
              report();
            }
          })(),
        ]);
      } else {
        await cache.put(url, response);
      }
      transferred[index] = sizes[index];
      report();
    });
    await cache.put(markerUrl(ep.id), new Response(JSON.stringify(urls), { headers: { "Content-Type": "application/json" } }));
    if (!await complete(ep.id)) throw new Error("Downloaded media could not be verified");
    const current = usePlayer.getState();
    current.update({ offline: [...new Set([...current.offline, ep.id])] });
  } finally { downloading = false; }
}

export async function episodeSize(ep: Episode) {
  try {
    let total = 0;
    for (const url of new Set(sources(ep))) {
      const response = await fetch(url, { method: "HEAD" });
      const header = response.headers.get("content-length");
      const length = Number(header);
      if (!response.ok || !header || !Number.isFinite(length) || length <= 0) return undefined;
      total += length;
    }
    return total || undefined;
  } catch { return undefined; }
}
export function isOfflineEpisode(id: string) {
  return usePlayer.getState().offline.includes(id);
}
export function removeOfflineEpisode(id: string) {
  if (typeof window !== "undefined" && "caches" in window) void caches.delete(cacheName(id));
  usePlayer.getState().update({ offline: usePlayer.getState().offline.filter(item => item !== id) });
}
