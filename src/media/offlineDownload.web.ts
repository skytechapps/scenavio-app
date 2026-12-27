// Web stub: offline downloads are handled by the service worker path.
export async function downloadEpisode() {
  throw new Error("Offline downloads are not available on web");
}
export async function episodeSize() {
  return undefined;
}
export function isOfflineEpisode() {
  return false;
}
export function removeOfflineEpisode() {
  // Web offline state is managed by the service worker cache.
}
