import { Directory, File, Paths } from "expo-file-system";
import { episodeAssets, maxOfflineSlots } from "./offlinePlan";
import { removeOfflineAssets, setOfflineAsset } from "./offlineRegistry";
import { installedReelSource, reelSource } from "./remoteReel";
import { remoteAsset } from "./remoteAssets";
import { usePlayer } from "@/player/store";
import type { Episode } from "@/story/schema";

function assetKey(ref: ReturnType<typeof episodeAssets>[number]) {
  return String(ref.path ?? `${ref.kind}/${ref.id}`);
}

function assetUrl(ep: Episode, ref: ReturnType<typeof episodeAssets>[number]) {
  if (!ref.path) return undefined;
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
    return typeof source === "string" ? source : undefined;
  }
  if (ref.kind === "voice") return remoteAsset("voice", ref.id);
  return remoteAsset("art", ref.id);
}

export async function downloadEpisode(ep: Episode) {
  const state = usePlayer.getState();
  if (state.offline.includes(ep.id)) return;
  const max = maxOfflineSlots(state.offlineAdSlot);
  if (state.offline.length >= max) throw new Error("Offline slots are full");
  const assets = episodeAssets(ep);
  const urls = new Map<string, string>();
  for (const ref of assets) {
    const url = assetUrl(ep, ref);
    if (!url) throw new Error(`No remote source for ${ref.kind} ${ref.id}`);
    const key: string = assetKey(ref);
    urls.set(key, url);
  }
  const dir = new Directory(Paths.cache, ep.id);
  dir.create({ idempotent: true });
  for (const ref of assets) {
    const url = urls.get(assetKey(ref));
    if (!url) continue;
    const name = assetKey(ref).split("/").pop() ?? ref.id;
    const file = new File(dir, name);
    const downloaded = await File.downloadFileAsync(url, file, { idempotent: true });
    const offlinePath = ref.path ?? (ref.kind === "art" ? `art/${ref.id}.jpg` : undefined);
    if (offlinePath) setOfflineAsset(offlinePath, downloaded.uri, ep.id);
  }
  const current = usePlayer.getState();
  if (!current.offline.includes(ep.id)) {
    current.update({ offline: [...current.offline, ep.id] });
  }
}

/** Estimate total download size from HEAD requests when online. */
export async function episodeSize(ep: Episode): Promise<number | undefined> {
  const assets = episodeAssets(ep);
  let total = 0;
  for (const ref of assets) {
    const url = assetUrl(ep, ref);
    if (!url) continue;
    try {
      const response = await fetch(url, { method: "HEAD" });
      if (!response.ok) continue;
      const length = Number(response.headers.get("content-length"));
      if (Number.isFinite(length)) total += length;
    } catch {
      // Ignore unreachable objects; the download itself will report errors.
    }
  }
  return total > 0 ? total : undefined;
}
export function isOfflineEpisode(id: string) {
  return usePlayer.getState().offline.includes(id);
}

export function removeOfflineEpisode(id: string) {
  const state = usePlayer.getState();
  state.update({ offline: state.offline.filter((item) => item !== id) });
  removeOfflineAssets(id);
  try {
    new Directory(Paths.cache, id).delete();
  } catch {
    // The download may already be gone.
  }
}
