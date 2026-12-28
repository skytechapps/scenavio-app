import type { StudioBundle } from "@/content/installed";

export const DEFAULT_CONTENT_URL = "https://scenavio-studio-upload.skytechapps-ai.workers.dev";
export const contentBaseUrl = () => (process.env.EXPO_PUBLIC_CATALOG_BASE_URL || DEFAULT_CONTENT_URL).replace(/\/+$/, "");

const art = new Map<string, { episode: string; path: string }>();
const voice = new Map<string, { episode: string; path: string; offlinePath: string }>();
const reels = new Map<string, string>();

/** Called only after validating the remote manifest against the installed metadata. */
export function registerRemoteSources(local: StudioBundle, remote: StudioBundle) {
  const episode = local.episode.id;
  art.set(local.episode.image, { episode, path: `art/${remote.episode.image}.jpg` });
  for (const actor of local.episode.conversation?.cast ?? []) {
    const original = remote.episode.conversation?.cast.find((item) => item.id === actor.id);
    if (original) art.set(actor.portrait, { episode, path: `art/${original.portrait}.jpg` });
  }
  for (const item of local.audio) {
    const original = remote.audio.find((entry) => entry.id === item.id);
    if (original) voice.set(item.id, { episode, path: original.path, offlinePath: item.path });
  }
  const reel = local.episode.conversation?.video;
  const original = remote.animations.find((item) => item.id === reel);
  if (original) reels.set(episode, original.path);
}

export const remoteArt = (id: string) => art.get(id);
export const remoteVoice = (id: string) => voice.get(id);
export const remoteReelPath = (episode: string) => reels.get(episode);
