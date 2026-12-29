// Runtime registry of downloaded asset paths -> local file URIs.
// Populated by the offline download manager; source resolvers check it first.
const registry = new Map<string, string>();
const pathsByEpisode = new Map<string, Set<string>>();
const owners = new Map<string, Map<string, string>>();

export function setOfflineAsset(path: string, uri: string, episodeId?: string) {
  registry.set(path, uri);
  if (episodeId) {
    let entries = owners.get(path);
    if (!entries) {
      entries = new Map();
      owners.set(path, entries);
    }
    entries.set(episodeId, uri);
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

export function clearOfflineAssets() {
  registry.clear();
  pathsByEpisode.clear();
  owners.clear();
}

export function removeOfflineAssets(episodeId: string) {
  const paths = pathsByEpisode.get(episodeId);
  if (!paths) return;
  for (const path of paths) {
    const entries = owners.get(path);
    entries?.delete(episodeId);
    const remaining = entries && Array.from(entries.values()).at(-1);
    if (remaining) registry.set(path, remaining);
    else {
      owners.delete(path);
      registry.delete(path);
    }
  }
  pathsByEpisode.delete(episodeId);
}
