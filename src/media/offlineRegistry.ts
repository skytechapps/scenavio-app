// Runtime registry of downloaded asset paths -> local file URIs.
// Populated by the offline download manager; source resolvers check it first.
const registry = new Map<string, string>();
const pathsByEpisode = new Map<string, Set<string>>();

export function setOfflineAsset(path: string, uri: string, episodeId?: string) {
  registry.set(path, uri);
  if (episodeId) {
    let paths = pathsByEpisode.get(episodeId);
    if (!paths) {
      paths = new Set();
      pathsByEpisode.set(episodeId, paths);
    }
    paths.add(path);
  }
}

export function offlineAssetUri(path: string) {
  return registry.get(path);
}

export function removeOfflineAssets(episodeId: string) {
  const paths = pathsByEpisode.get(episodeId);
  if (!paths) return;
  for (const path of paths) registry.delete(path);
  pathsByEpisode.delete(episodeId);
}
