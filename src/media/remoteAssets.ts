import { installed } from "@/content/installed";
import breakfast from "@/content/breakfast.json";
import type { StudioBundle } from "@/content/installed";
import { offlineAssetUri } from "./offlineRegistry";
import { contentBaseUrl, remoteArt, remoteVoice } from "./remoteSources";

const bundles: StudioBundle[] = [...installed, breakfast as unknown as StudioBundle];

function baseForEpisode(episodeId: string): URL | undefined {
  const pilot = process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE;
  const pilotManifest = process.env.EXPO_PUBLIC_MANIFEST_PILOT_URL;
  if (pilot && pilotManifest && pilot === episodeId) {
    try {
      const manifest = new URL(pilotManifest);
      if (manifest.protocol !== "https:" || manifest.username || manifest.password || manifest.search || manifest.hash || !manifest.pathname.endsWith("/manifest.json")) return;
      return manifest;
    } catch { return; }
  }
  const base = (process.env.EXPO_PUBLIC_CONTENT_BASE_URL || "").trim().replace(/\/+$/, "");
  const enabled = process.env.EXPO_PUBLIC_REMOTE_ASSETS === "1" || process.env.EXPO_PUBLIC_REMOTE_ASSETS === "true";
  if (!enabled || !base || !/^[A-Za-z][\w-]*$/.test(episodeId)) return;
  try {
    const parsed = new URL(`${base}/packs/${episodeId}/v1/manifest.json`);
    const devLocal = typeof __DEV__ !== "undefined" && __DEV__ &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
    if ((parsed.protocol !== "https:" && !(devLocal && parsed.protocol === "http:")) || parsed.username || parsed.password || parsed.search || parsed.hash) return;
    return parsed;
  } catch { return; }
}

function owner(kind: "art" | "voice", id: string): { episodeId: string; path: string } | undefined {
  if (!/^[\w-]+$/.test(id)) return;
  const matches = bundles.flatMap((bundle) => {
    if (!bundle.episode.conversation) return [];
    if (kind === "art") {
      const names = [bundle.episode.image, ...bundle.episode.conversation.cast.map((actor) => actor.portrait)];
      return names.includes(id) ? [{ episodeId: bundle.episode.id, path: `art/${id}.jpg` }] : [];
    }
    const candidate = bundle.audio.find((asset) => asset.id === id)?.path;
    return candidate && /^voice\/[\w-]+\.(wav|mp3|m4a)$/.test(candidate) ? [{ episodeId: bundle.episode.id, path: candidate }] : [];
  });
  // A legacy manifest can be present twice with the same episode ID. The
  // versioned R2 path is identical, so do not make an otherwise valid word
  // unavailable merely because metadata was duplicated locally.
  return matches[0];
}

/** Resolve media declared by an installed episode manifest when remote content is configured. */
export function remoteAsset(kind: "art" | "voice", id: string): string | undefined {
  const registered = kind === "art" ? remoteArt(id) : remoteVoice(id);
  if (registered) {
    const localPath = kind === "art" ? `art/${id}.jpg` : remoteVoice(id)!.offlinePath;
    const offline = offlineAssetUri(localPath);
    if (offline) return offline;
    return `${contentBaseUrl()}/packs/${registered.episode}/v1/${registered.path}`;
  }
  if (!process.env.EXPO_PUBLIC_MANIFEST_PILOT_URL &&
      !(process.env.EXPO_PUBLIC_CONTENT_BASE_URL && ["1", "true"].includes(process.env.EXPO_PUBLIC_REMOTE_ASSETS ?? ""))) return;
  const found = owner(kind, id);
  if (!found) return;
  const offline = offlineAssetUri(found.path);
  if (offline) return offline;
  const manifest = baseForEpisode(found.episodeId);
  if (!manifest) return;
  try { return new URL(found.path, manifest.href).href; } catch { return; }
}

/** Back-compat for existing call sites. */
export function remotePilotAsset(kind: "art" | "voice", id: string): string | undefined {
  return remoteAsset(kind, id);
}
