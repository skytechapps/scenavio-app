import { offlineAssetUri } from "./offlineRegistry";
import { contentBaseUrl, remoteReelPath } from "./remoteSources";

/**
 * Optional one-episode streaming pilot. The remote MP4 must be byte-identical
 * to the bundled reel because scene timings and saved branches refer to it.
 */
export function reelSource(
  episodeId: string,
  bundled: number,
  configuredEpisode: string | undefined,
  configuredUrl: string | undefined,
  allowLocalHttp = false,
): number | string {
  if (!configuredEpisode || configuredEpisode !== episodeId || !configuredUrl) return bundled;
  try {
    const url = new URL(configuredUrl);
    const local = allowLocalHttp && url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]");
    if ((url.protocol !== "https:" && !local) || url.username || url.password || url.hash) return bundled;
    return url.href;
  } catch {
    return bundled;
  }
}

/**
 * Optional streaming for reels whose metadata is already installed. Each
 * object must be the exact file referenced by that version's manifest.
 */
export function installedReelSource(
  episodeId: string,
  assetPath: string | undefined,
  bundled: number,
  baseUrl: string | undefined,
  allowLocalHttp = false,
): number | string {
  if (assetPath && offlineAssetUri(assetPath)) return offlineAssetUri(assetPath)!;
  const registered = remoteReelPath(episodeId);
  if (registered) {
    baseUrl = contentBaseUrl();
    assetPath = registered;
  }
  if (!baseUrl || !/^[A-Za-z0-9_-]+$/.test(episodeId) ||
      !assetPath || !/^clips\/[A-Za-z0-9_-]+\.mp4$/.test(assetPath)) return bundled;
  try {
    const base = new URL(baseUrl);
    const local = allowLocalHttp && base.protocol === "http:" &&
      (base.hostname === "localhost" || base.hostname === "127.0.0.1" || base.hostname === "[::1]");
    if ((base.protocol !== "https:" && !local) || base.username || base.password || base.search || base.hash) return bundled;
    const prefix = base.href.endsWith("/") ? base.href : `${base.href}/`;
    return new URL(`packs/${episodeId}/v1/${assetPath}`, prefix).href;
  } catch {
    return bundled;
  }
}
