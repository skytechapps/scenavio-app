import type { StudioBundle } from "@/content/installed";
import type { Pack } from "@/story/schema";
import { validate } from "@/story/engine";

/** Check the constrained conversation asset layout before considering a manifest. */
export function isConversationBundle(value: unknown): value is StudioBundle {
  try {
    const item = value as StudioBundle;
    const id = item.episode.id;
    if (!/^[a-z][a-z0-9-]{0,79}$/.test(id) || !item.episode.conversation ||
        item.episode.image !== id || !Array.isArray(item.audio) || !Array.isArray(item.animations)) return false;
    if (item.episode.conversation.cast.some((actor) => actor.portrait !== `${id}-${actor.id}`)) return false;
    if (item.audio.some((asset) => !/^[a-zA-Z0-9_-]+$/.test(asset.id) || !asset.id.startsWith(`${id}-`) ||
        !["wav", "mp3", "m4a"].some((ext) => asset.path === `voice/${asset.id}.${ext}`))) return false;
    return !item.animations.some((asset) => asset.id !== id || asset.path !== `clips/${id}.mp4`);
  } catch { return false; }
}

/** Importing a draft changes only file paths, not the story or reel timing. */
export function sameStory(local: StudioBundle, remote: StudioBundle): boolean {
  try {
    const copy = JSON.parse(JSON.stringify(local)) as StudioBundle;
    if (copy.episode.id !== remote.episode.id || !copy.episode.conversation || !remote.episode.conversation) return false;
    copy.episode.image = remote.episode.image;
    for (const actor of copy.episode.conversation.cast) {
      const original = remote.episode.conversation.cast.find((item) => item.id === actor.id);
      if (!original) return false;
      actor.portrait = original.portrait;
    }
    const character = copy.episode.conversation.cast.find((item) => item.id === copy.episode.character.id);
    if (!character) return false;
    copy.episode.character = character;
    for (const key of ["audio", "animations"] as const) {
      for (const asset of copy[key]) {
        const original = remote[key].find((item) => item.id === asset.id);
        if (!original) return false;
        asset.path = original.path;
      }
    }
    return JSON.stringify(copy) === JSON.stringify(remote);
  } catch { return false; }
}

/**
 * Accept only additive, fully valid bundles. Existing IDs are immutable: replacing
 * one could invalidate a saved run or point old timing data at a different reel.
 * The caller must persist accepted metadata before offering offline downloads.
 */
export function mergeRemoteBundles(base: Pack, candidates: unknown[]): {
  pack: Pack;
  accepted: StudioBundle[];
} {
  let pack = base;
  const accepted: StudioBundle[] = [];
  const ordered = candidates.slice(0, 500).sort((a, b) => {
    const episode = (item: unknown) => (item as StudioBundle | null)?.episode?.episode_number ?? 0;
    return episode(a) - episode(b);
  });
  for (const candidate of ordered) {
    try {
      if (!candidate || typeof candidate !== "object") continue;
      const bundle = candidate as StudioBundle;
      if (!bundle.episode || !Array.isArray(bundle.audio) || !Array.isArray(bundle.animations)) continue;
      if (pack.episodes.some((episode) => episode.id === bundle.episode.id)) continue;
      if (bundle.episode.publicationStatus === "draft" ||
          !pack.worlds.some((world) => world.id === bundle.episode.world && world.publicationStatus !== "draft" &&
            world.publicationStatus !== "coming-soon")) continue;
      const next: Pack = {
        ...pack,
        episodes: [...pack.episodes, bundle.episode],
        audio: [...pack.audio, ...bundle.audio],
        animations: [...pack.animations, ...bundle.animations],
      };
      validate(next);
      pack = next;
      accepted.push(bundle);
    } catch {
      // A malformed or incompatible remote entry cannot break the local catalog.
    }
  }
  return { pack, accepted };
}
