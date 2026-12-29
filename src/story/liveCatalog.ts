import { useSyncExternalStore } from "react";
import { storage } from "@/player/storage";
import { orderEpisodes } from "@/story/sequence";
import { buildSeries, catalog, series } from "@/content/catalog";
import { installed, type StudioBundle } from "@/content/installed";
import { glossary, pack } from "@/content/pack";
import { isConversationBundle, mergeRemoteBundles, sameStory } from "./remoteCatalog";
import { contentBaseUrl, registerRemoteSources } from "@/media/remoteSources";
import { applyLearningSnapshot, parseLearningSnapshot } from "./learningMetadata";

type Entry = { id: string; publishedAt: string };
type Snapshot = { bundles: StudioBundle[]; entries: Entry[] };
const CACHE = "scenavio-remote-catalog-v1";
const LEARNING_CACHE = "scenavio-learning-catalog-v1";
const listeners = new Set<() => void>();
let revision = 0;
let entries: Entry[] = [];
let saved: StudioBundle[] = [];
let pending: Promise<void> | undefined;

export function useCatalogRevision() {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    () => revision,
    () => 0,
  );
}
function notify() {
  revision++;
  listeners.forEach((listener) => listener());
}
export function recentlyPublished() {
  const ids = new Set(catalog.map((episode) => episode.id));
  return entries.filter((entry) => ids.has(entry.id))
    .map((entry) => catalog.find((episode) => episode.id === entry.id)!)
    .slice(0, 12);
}

function apply(bundles: StudioBundle[], nextEntries: Entry[]) {
  const valid = bundles.filter(isConversationBundle);
  const { accepted } = mergeRemoteBundles(pack, valid);
  for (const bundle of accepted) {
    installed.push(bundle);
    pack.episodes.push(bundle.episode);
    pack.audio.push(...bundle.audio);
    pack.animations.push(...bundle.animations);
    bundle.episode.vocabulary.forEach((word) => glossary.set(word.id, word));
    catalog.push({ ...bundle.episode, language: bundle.episode.language ?? bundle.episode.conversation?.language });
  }
  if (accepted.length) {
    pack.episodes.splice(0, pack.episodes.length, ...orderEpisodes(pack.episodes));
    catalog.splice(0, catalog.length, ...orderEpisodes(catalog));
    for (const group of buildSeries(catalog)) {
      if (!series.some((item) => item.world === group.world && item.id === group.id)) series.push(group);
    }
  }
  for (const remote of valid) {
    const local = installed.find((item) => item.episode.id === remote.episode.id);
    if (local && sameStory(local, remote)) registerRemoteSources(local, remote);
  }
  entries = nextEntries;
  notify();
}

function parseEntries(value: unknown): Entry[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.slice(0, 500).filter((entry): entry is Entry => {
    if (!entry || typeof entry.id !== "string" || !/^[a-z][a-z0-9-]{0,79}$/.test(entry.id) ||
        typeof entry.publishedAt !== "string" || !Number.isFinite(Date.parse(entry.publishedAt)) || seen.has(entry.id)) return false;
    seen.add(entry.id);
    return true;
  });
}

export async function restoreRemoteCatalog() {
  try {
    const metadata = await storage.getItem(LEARNING_CACHE);
    if (metadata && metadata.length <= 1_000_000 && applyLearningSnapshot(JSON.parse(metadata))) notify();
  } catch { /* Keep the bundled metadata when the cache is invalid. */ }
  try {
    const text = await storage.getItem(CACHE);
    if (!text || text.length > 20_000_000) return;
    const snapshot = JSON.parse(text) as Snapshot;
    if (!Array.isArray(snapshot.bundles)) return;
    saved = snapshot.bundles.slice(0, 500).filter(isConversationBundle);
    apply(saved, parseEntries(snapshot.entries));
  } catch { /* Keep bundled content available if cached metadata is unavailable. */ }
}

async function getJson(url: string, limit: number): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
    if (!response.ok || Number(response.headers.get("content-length") || 0) > limit) throw Error("Invalid response");
    const text = await response.text();
    if (text.length > limit) throw Error("Response too large");
    return JSON.parse(text);
  } finally { clearTimeout(timeout); }
}

export function refreshRemoteCatalog(): Promise<void> {
  if (pending) return pending;
  pending = (async () => {
    const base = contentBaseUrl();
    const parsed = new URL(base);
    const local = typeof __DEV__ !== "undefined" && __DEV__ && ["localhost", "127.0.0.1"].includes(parsed.hostname);
    if ((parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) ||
        parsed.username || parsed.password || parsed.search || parsed.hash) return;
    const metadataRefresh = (async () => {
      try {
        const metadata = await getJson(`${base}/catalog/learning-v1.json`, 1_000_000);
        if (parseLearningSnapshot(metadata)) {
          await storage.setItem(LEARNING_CACHE, JSON.stringify(metadata));
          if (applyLearningSnapshot(metadata)) notify();
        }
      } catch { /* Preserve last known metadata when offline or before the API is deployed. */ }
    })();
    const index = await getJson(`${base}/catalog/v1.json`, 1_000_000) as { version?: number; episodes?: unknown };
    if (index.version !== 1 || !Array.isArray(index.episodes)) return;
    const newEntries = parseEntries(index.episodes);
    const known = new Map(saved.map((bundle) => [bundle.episode.id, bundle]));
    // Bounded concurrent fetches, so large catalogs do not flood a mobile connection.
    let cursor = 0;
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (cursor < newEntries.length) {
        const entry = newEntries[cursor++];
        if (known.has(entry.id)) continue;
        try {
          const data = await getJson(`${base}/packs/${entry.id}/v1/manifest.json`, 2_000_000);
          if (isConversationBundle(data) && data.episode.id === entry.id) known.set(entry.id, data);
        } catch { /* Keep cached and bundled content when one pack is unavailable. */ }
      }
    }));
    const candidates = [...known.values()].slice(0, 500).filter(isConversationBundle);
    const accepted = new Set(mergeRemoteBundles(pack, candidates).accepted.map((item) => item.episode.id));
    const next = candidates.filter((remote) => accepted.has(remote.episode.id) ||
      installed.some((local) => local.episode.id === remote.episode.id && sameStory(local, remote)));
    // Do not expose new metadata until it is durable for offline restarts.
    await storage.setItem(CACHE, JSON.stringify({ bundles: next, entries: newEntries }));
    saved = next;
    apply(saved, newEntries);
    await metadataRefresh;
  })().catch(() => {}).finally(() => { pending = undefined; });
  return pending;
}
