import { Directory, File, Paths } from "expo-file-system";
import { Asset } from "expo-asset";
import { createDownloadResumable } from "expo-file-system/legacy";
import { episodeAssetRefs, episodeAssets, maxOfflineSlots } from "./offlinePlan";
import { removeOfflineAssets, setOfflineAsset } from "./offlineRegistry";
import { installedReelSource, reelSource } from "./remoteReel";
import { remoteAsset } from "./remoteAssets";
import { clips } from "./clips";
import { sounds } from "./sounds";
import { images } from "@/content/images";
import { usePlayer } from "@/player/store";
import type { Episode } from "@/story/schema";
import { episodeById } from "@/content/pack";
import { measureDownloadSizes } from "./downloadSizes";
import { forEachConcurrent } from "./concurrent";

function assetKey(ref: ReturnType<typeof episodeAssets>[number]) {
  return String(ref.path ?? `${ref.kind}/${ref.id}`);
}

function downloadDir(id: string) {
  return new Directory(Paths.document, "offline", id);
}

function filename(ref: ReturnType<typeof episodeAssets>[number]) {
  const extension = ref.path?.match(/\.[a-z0-9]+$/i)?.[0] ?? (ref.kind === "art" ? ".jpg" : "");
  return `${ref.kind}-${encodeURIComponent(ref.id)}${extension}`;
}

function completeAssets(ep: Episode) {
  const assets = episodeAssets(ep);
  const refs = new Set(episodeAssetRefs(ep).map(ref => `${ref.kind}:${ref.id}`));
  if (!assets.length || assets.length !== refs.size) throw new Error("Episode media metadata is incomplete");
  return assets;
}

function restoreEpisode(ep: Episode) {
  try {
    const dir = downloadDir(ep.id);
    const marker = new File(dir, "complete.json");
    if (!marker.exists) return false;
    const assets = completeAssets(ep);
    const entries: { key: string; size: number }[] = JSON.parse(marker.textSync());
    if (!Array.isArray(entries) || entries.length !== assets.length) return false;
    for (const ref of assets) {
      const file = new File(dir, filename(ref));
      const entry = entries.find(item => item.key === assetKey(ref));
      if (!entry || !file.exists || file.size !== entry.size || entry.size <= 0) return false;
    }
    for (const ref of assets) {
      const path = ref.path ?? (ref.kind === "art" ? `art/${ref.id}.jpg` : undefined);
      if (path) setOfflineAsset(path, new File(dir, filename(ref)).uri, ep.id);
    }
    return true;
  } catch {
    return false;
  }
}

export async function initializeOfflineDownloads() {
  const state = usePlayer.getState();
  for (const id of state.offline) removeOfflineAssets(id);
  const valid = state.offline.filter(id => {
    const ep = episodeById(id);
    // An episode may be temporarily absent while its remote catalog is loading.
    // Keep its slot and files rather than silently discarding offline state.
    return !ep || restoreEpisode(ep);
  });
  if (valid.length !== state.offline.length) state.update({ offline: valid });
}

async function assetUrl(ep: Episode, ref: ReturnType<typeof episodeAssets>[number]) {
  if (ref.kind === "clip") {
    const source =
      installedReelSource(ep.id, ref.path, 0, process.env.EXPO_PUBLIC_CONTENT_BASE_URL, __DEV__) ||
      reelSource(
        ep.id,
        0,
        process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE,
        process.env.EXPO_PUBLIC_REEL_PILOT_URL,
        __DEV__,
      );
    if (typeof source === "string") return source;
    const module = clips[ref.id];
    if (!module) return undefined;
    const asset = Asset.fromModule(module);
    await asset.downloadAsync();
    return asset.localUri ?? asset.uri;
  }
  if (ref.kind === "voice") {
    const remote = remoteAsset("voice", ref.id);
    if (remote) return remote;
    const module = sounds[ref.id];
    if (!module) return undefined;
    const asset = Asset.fromModule(module);
    await asset.downloadAsync();
    return asset.localUri ?? asset.uri;
  }
  const remote = remoteAsset("art", ref.id);
  if (remote) return remote;
  const module = images[ref.id];
  if (!module) return undefined;
  const asset = Asset.fromModule(module);
  await asset.downloadAsync();
  return asset.localUri ?? asset.uri;
}

let downloading = false;
export async function downloadEpisode(ep: Episode, onProgress?: (value: number | null) => void) {
  if (downloading) throw new Error("Another download is in progress");
  downloading = true;
  try {
  const state = usePlayer.getState();
  if (state.offline.includes(ep.id) && restoreEpisode(ep)) return;
  const max = maxOfflineSlots(state.offlineAdSlot);
  if (state.offline.length >= max) throw new Error("Offline slots are full");
  const assets = completeAssets(ep);
  const urls = new Map<string, string>();
  for (const ref of assets) {
    const url = await assetUrl(ep, ref);
    if (!url) throw new Error(`No remote source for ${ref.kind} ${ref.id}`);
    const key: string = assetKey(ref);
    urls.set(key, url);
  }
  const sizes = await measureDownloadSizes(
    assets.map(ref => urls.get(assetKey(ref))!),
    url => url.startsWith("file://") ? new File(url).size || 0 : undefined,
  );
  const total = sizes.every(size => size > 0) ? sizes.reduce((sum, size) => sum + size, 0) : 0;
  const transferred = sizes.map(() => 0);
  const report = () => {
    if (total) onProgress?.(transferred.reduce((sum, value) => sum + value, 0) / total);
  };
  onProgress?.(total ? 0 : null);
  const dir = downloadDir(ep.id);
  dir.create({ idempotent: true, intermediates: true });
  const marker = new File(dir, "complete.json");
  if (marker.exists) marker.delete();
  const entries: { key: string; size: number }[] = new Array(assets.length);
  await forEachConcurrent(assets, 4, async (ref, index) => {
    const url = urls.get(assetKey(ref));
    if (!url) throw new Error("Media source unavailable");
    const file = new File(dir, filename(ref));
    if (file.exists) file.delete();
    const downloaded = url.startsWith("file://")
      ? (() => {
          new File(url).copy(file);
          return file;
        })()
      : await (async () => {
          let lastError: unknown;
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              if (file.exists) file.delete();
              const task = createDownloadResumable(url, file.uri, {}, (event) => {
                if (total) {
                  transferred[index] = Math.min(event.totalBytesWritten, sizes[index]);
                  report();
                }
              });
              const result = await task.downloadAsync();
              if (!result || result.status < 200 || result.status >= 300) throw new Error("Media download failed");
              return file;
            } catch (error) { lastError = error; }
          }
          throw lastError;
        })();
    if (!downloaded.exists || !downloaded.size) throw new Error("Downloaded media is empty");
    entries[index] = { key: assetKey(ref), size: downloaded.size };
    transferred[index] = sizes[index];
    report();
  });
  marker.create({ overwrite: true });
  marker.write(JSON.stringify(entries));
  if (!restoreEpisode(ep)) throw new Error("Downloaded media could not be verified");
  const current = usePlayer.getState();
  if (!current.offline.includes(ep.id)) {
    current.update({ offline: [...current.offline, ep.id] });
  }
  } finally {
    downloading = false;
  }
}

/** Estimate total download size from HEAD requests when online. */
export async function episodeSize(ep: Episode): Promise<number | undefined> {
  let assets: ReturnType<typeof episodeAssets>;
  try { assets = completeAssets(ep); } catch { return undefined; }
  let total = 0;
  for (const ref of assets) {
    try {
      const url = await assetUrl(ep, ref);
      if (!url) return undefined;
      if (url.startsWith("file://")) {
        const file = new File(url);
        if (!file.exists || !file.size) return undefined;
        total += file.size;
        continue;
      }
      const response = await fetch(url, { method: "HEAD" });
      const header = response.headers.get("content-length");
      const length = Number(header);
      if (!response.ok || !header || !Number.isFinite(length) || length <= 0) return undefined;
      total += length;
    } catch {
      return undefined;
    }
  }
  return total > 0 ? total : undefined;
}
export function isOfflineEpisode(id: string) {
  const ep = episodeById(id);
  return !!ep && usePlayer.getState().offline.includes(id) && restoreEpisode(ep);
}

export function removeOfflineEpisode(id: string) {
  const state = usePlayer.getState();
  state.update({ offline: state.offline.filter((item) => item !== id) });
  removeOfflineAssets(id);
  try {
    downloadDir(id).delete();
  } catch {
    // The download may already be gone.
  }
}
