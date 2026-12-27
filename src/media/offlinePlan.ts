import { pack } from "@/content/pack";
import type { Episode } from "@/story/schema";

export type OfflineAssetRef =
  { kind: "clip"; id: string } | { kind: "voice"; id: string } | { kind: "art"; id: string };

export type OfflineAsset = OfflineAssetRef & { path?: string };

/** Collect every media id an episode needs: the reel, dialogue and reaction clips,
 *  all pronunciation audio, and the episode/cast artwork. */
export function episodeAssetRefs(ep: Episode): OfflineAssetRef[] {
  const refs: OfflineAssetRef[] = [];
  const push = (kind: OfflineAssetRef["kind"], id?: string) => {
    if (id) refs.push({ kind, id });
  };
  push("art", ep.image);
  push("art", ep.character.portrait);
  for (const actor of ep.conversation?.cast ?? []) push("art", actor.portrait);
  if (ep.intro?.animation) push("clip", ep.intro.animation);
  if (ep.conversation?.video) push("clip", ep.conversation.video);
  for (const scene of ep.scenes) {
    push("voice", scene.dialogue.audio);
    if (scene.reaction?.animation) push("clip", scene.reaction.animation);
    if (scene.reaction?.audio) push("voice", scene.reaction.audio);
    for (const choice of scene.choices ?? []) {
      if (choice.reaction?.animation) push("clip", choice.reaction.animation);
      if (choice.reaction?.audio) push("voice", choice.reaction.audio);
    }
  }
  for (const word of ep.vocabulary) {
    push("voice", word.audio);
    push("voice", word.example.audio);
  }
  for (const clip of Object.values(ep.character.animations)) push("clip", clip);
  return refs;
}

/** Turn the collected refs into download descriptors, with local pack paths. */
export function episodeAssets(ep: Episode): OfflineAsset[] {
  const result: OfflineAsset[] = [];
  const seen = new Set<string>();
  for (const ref of episodeAssetRefs(ep)) {
    const key = `${ref.kind}:${ref.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (ref.kind === "clip") {
      const asset = pack.animations.find((item) => item.id === ref.id);
      if (asset) result.push({ ...ref, path: asset.path });
    } else if (ref.kind === "voice") {
      const asset = pack.audio.find((item) => item.id === ref.id);
      if (asset) result.push({ ...ref, path: asset.path });
    } else {
      result.push({ ...ref });
    }
  }
  return result;
}

export function maxOfflineSlots(offlineAdSlot?: boolean) {
  return offlineAdSlot ? 3 : 2;
}
