import { test } from "node:test";
import { strict as assert } from "node:assert";
import { pack } from "../src/content/pack";
import { installed } from "../src/content/installed";
import { isConversationBundle, mergeRemoteBundles, sameStory } from "../src/story/remoteCatalog";
import type { StudioBundle } from "../src/content/installed";
import { registerRemoteSources, remoteArt, remoteReelPath, remoteVoice } from "../src/media/remoteSources";

test("remote catalog rejects invalid bundles and cannot replace an installed episode", () => {
  const original = installed[0];
  const changed = { ...original, episode: { ...original.episode, title: "Replacement" } };
  const result = mergeRemoteBundles(pack, [null, {}, changed]);
  assert.equal(result.pack, pack);
  assert.deepEqual(result.accepted, []);
});

test("a valid new bundle is added without mutating the existing pack", () => {
  const candidate = installed.find((item) => item.episode.id === "our-weekend-plan")!;
  assert.ok(candidate);
  const audioIds = new Set(candidate.audio.map((asset) => asset.id));
  const clipIds = new Set(candidate.animations.map((asset) => asset.id));
  const base = {
    ...pack,
    episodes: pack.episodes.filter((episode) => episode.id !== candidate.episode.id),
    audio: pack.audio.filter((asset) => !audioIds.has(asset.id)),
    animations: pack.animations.filter((asset) => !clipIds.has(asset.id)),
  };
  const result = mergeRemoteBundles(base, [candidate]);
  assert.equal(result.accepted.length, 1);
  assert.equal(result.pack.episodes.at(-1)?.id, candidate.episode.id);
  assert.equal(base.episodes.some((episode) => episode.id === candidate.episode.id), false);
});

test("remote media names can differ only when all story and timing data match", () => {
  const local = installed.find((item) => item.episode.id === "mochis-favorite-things")!;
  const remote = JSON.parse(JSON.stringify(local)) as StudioBundle;
  const id = remote.episode.id;
  remote.episode.image = id;
  for (const actor of remote.episode.conversation!.cast) actor.portrait = `${id}-${actor.id}`;
  remote.episode.character = remote.episode.conversation!.cast.find((actor) => actor.id === remote.episode.character.id)!;
  for (const asset of remote.audio) asset.path = `voice/${asset.id}.wav`;
  for (const asset of remote.animations) asset.path = `clips/${asset.id}.mp4`;
  assert.equal(isConversationBundle(remote), true);
  assert.equal(sameStory(local, remote), true);
  registerRemoteSources(local, remote);
  assert.equal(remoteArt(local.episode.image)?.path, `art/${id}.jpg`);
  assert.equal(remoteReelPath(id), `clips/${id}.mp4`);
  assert.equal(remoteVoice(local.audio[0].id)?.path, `voice/${local.audio[0].id}.wav`);
  assert.equal(remoteVoice(local.audio[0].id)?.offlinePath, local.audio[0].path);
  remote.episode.scenes[0].timing!.endMs++;
  assert.equal(sameStory(local, remote), false);
  remote.audio[0].path = "../secret";
  assert.equal(isConversationBundle(remote), false);
});
