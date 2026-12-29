import type { Episode, Pack, Run, Scene } from "./schema";

function sceneAt(ep: Episode, id: string) {
  const scene = ep.scenes.find((s) => s.id === id);
  if (!scene) throw Error(`${ep.id}: missing scene ${id}`);
  return scene;
}
export function current(ep: Episode, run: Run) {
  if (run.episode !== ep.id) throw Error("Episode mismatch");
  return sceneAt(ep, run.scene);
}
export function start(ep: Episode, entry = ep.start): Run {
  return {
    episode: ep.id,
    ...(ep.conversation?.recalls?.length ? { entry } : {}),
    scene: entry, steps: [], flags: [], words: sceneAt(ep, entry).words, xp: 0,
  };
}
export const choicesFor = (scene: Scene, run: Run) =>
  scene.choices?.filter((choice) => !choice.requires || run.flags.includes(choice.requires)) ?? [];
export function advance(ep: Episode, run: Run, id: string): Run {
  const scene = current(ep, run);
  const choice = choicesFor(scene, run).find((c) => c.id === id);
  if (!choice) throw Error(`Unavailable choice ${id}`);
  const next = sceneAt(ep, choice.next);
  const flags = choice.effect?.flag ? [...new Set([...run.flags, choice.effect.flag])] : run.flags;
  return {
    ...run,
    flags,
    scene: next.id,
    steps: [...run.steps, { scene: scene.id, choice: id }],
    words: [...new Set([...run.words, ...next.words])],
    xp: run.xp + (choice.effect?.xp ?? 0),
    feedback: choice.feedback,
    reaction: choice.reaction,
  };
}
function unique(items: { id: string }[]) {
  const seen = new Set<string>();
  for (const { id } of items) {
    if (!id || seen.has(id)) throw Error(`Invalid or duplicate ID: ${id}`);
    seen.add(id);
  }
  return seen;
}
export function validate(pack: Pack) {
  if (!Number.isInteger(pack.version) || pack.version < 1) throw Error("Invalid pack version");
  const worlds = unique(pack.worlds);
  unique(pack.episodes);
  const slots = new Set<string>();
  for (const episode of pack.episodes) {
    const { series, episode_number: number } = episode;
    if (series === undefined && number === undefined) continue;
    if (typeof series !== "string" || !/^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(series) ||
        !Number.isSafeInteger(number) || number! < 1 || number! > 100000)
      throw Error(`Invalid series or episode number: ${episode.id}`);
    const targetLanguage = episode.language ?? episode.conversation?.language ?? pack.worlds.find((world) => world.id === episode.world)?.language;
    const slot = JSON.stringify([episode.world, targetLanguage, episode.level, series, number]);
    if (slots.has(slot)) throw Error(`Duplicate series episode: ${series} ${number}`);
    slots.add(slot);
  }
  unique(pack.episodes.flatMap((ep) => ep.vocabulary));
  const clips = unique(pack.animations),
    audio = unique(pack.audio);
  for (const asset of [...pack.audio, ...pack.animations]) {
    const valid = "loop" in asset ? /^clips\/[\w-]+\.mp4$/ : /^voice\/[\w-]+\.(mp3|m4a|wav)$/;
    if (!valid.test(asset.path)) throw Error(`Invalid asset path: ${asset.path}`);
  }
  for (const id of [
    ...pack.worlds.map((w) => w.cover),
    ...pack.episodes.flatMap((e) => [e.image, e.character.portrait]),
  ]) {
    if (!/^[\w-]+$/.test(id)) throw Error(`Invalid artwork key: ${id}`);
  }
  function ref(ids: Set<string>, key?: string) {
    if (key !== undefined && !ids.has(key)) throw Error(`Missing asset or reference: ${key}`);
  }
  for (const ep of pack.episodes) {
    ref(worlds, ep.world);
    if (ep.learning !== undefined) {
      const learning = ep.learning;
      if (!learning || typeof learning !== "object" || typeof learning.topic !== "string" ||
          !learning.topic.trim() || learning.topic.length > 100 ||
          [learning.category, learning.curriculumStage].some(value =>
            value !== undefined && (typeof value !== "string" || !value.trim() || value.length > 160)) ||
          [learning.objectives, learning.skills, learning.tags, learning.keyExpressions].some(values =>
            values !== undefined && (!Array.isArray(values) || values.length > 50 ||
              values.some(value => typeof value !== "string" || !value.trim() || value.length > 300)))) {
        throw Error(`Invalid learning metadata: ${ep.id}`);
      }
    }
    ref(clips, ep.intro?.animation);
    unique(ep.scenes);
    unique(ep.scenes.flatMap((s) => (s.ending ? [s.ending] : [])));
    const words = unique(ep.vocabulary);
    if (ep.conversation) {
      const reel = ep.conversation;
      const duration = pack.animations.find((asset) => asset.id === reel.video)?.durationMs;
      if (
        reel.version !== 1 ||
        !duration ||
        !["sentence", "verified-segments"].includes(reel.timing) ||
        (ep.language ?? reel.language) !== reel.language
      )
        throw Error(`Invalid conversation: ${ep.id}`);
      const cast = unique(reel.cast);
      if (reel.cast.some((c) => !c.name || !/^[\w-]+$/.test(c.portrait)))
        throw Error("Invalid conversation cast");
      const vocabulary = new Map(ep.vocabulary.map((w) => [w.id, w]));
      let prior = 0;
      for (const scene of ep.scenes) {
        const t = scene.timing;
        if (
          !t ||
          !cast.has(t.speaker) ||
          t.video !== reel.video ||
          !scene.dialogue.audio ||
          !scene.dialogue.text ||
          !scene.dialogue.translations ||
          !t.segments.length ||
          !Number.isInteger(t.startMs) ||
          !Number.isInteger(t.endMs) ||
          t.startMs < prior ||
          t.endMs <= t.startMs ||
          t.endMs > duration ||
          (scene.choices && scene.choices.length > 1 && !t.prompt)
        )
          throw Error(`Invalid dialogue timing or references: ${scene.id}`);
        prior = t.endMs;
        let last = t.startMs,
          offset = 0;
        for (const segment of t.segments) {
          const word = vocabulary.get(segment.word);
          if (
            !word?.text ||
            !word.grammar ||
            !word.formality ||
            word.language !== reel.language ||
            !scene.words.includes(segment.word)
          )
            throw Error(`Invalid segment: ${scene.id}`);
          const pos = scene.dialogue.text.indexOf(word.text, offset);
          if (pos < 0 || /[\p{L}\p{N}]/u.test(scene.dialogue.text.slice(offset, pos)))
            throw Error(`Segment text mismatch: ${scene.id}`);
          offset = pos + word.text.length;
          const { startMs, endMs } = segment;
          if (startMs === undefined && endMs === undefined) continue;
          if (
            reel.timing !== "verified-segments" ||
            startMs === undefined ||
            endMs === undefined ||
            !Number.isInteger(startMs) ||
            !Number.isInteger(endMs) ||
            startMs < last ||
            endMs <= startMs ||
            endMs > t.endMs
          )
            throw Error(`Invalid segment timing: ${scene.id}`);
          last = endMs;
        }
        if (/[\p{L}\p{N}]/u.test(scene.dialogue.text.slice(offset)))
          throw Error(`Incomplete line: ${scene.id}`);
      }
    }
    for (const word of ep.vocabulary) {
      ref(audio, word.audio);
      ref(audio, word.example.audio);
    }
    Object.values(ep.character.animations).forEach((key) => ref(clips, key));
    for (const scene of ep.scenes) {
      scene.words.forEach((w) => ref(words, w));
      ref(audio, scene.dialogue.audio);
      for (const reaction of [scene.reaction, ...(scene.choices?.map((c) => c.reaction) ?? [])]) {
        ref(clips, reaction?.animation);
        ref(audio, reaction?.audio);
      }
      if (scene.ending) {
        const { title, outcome, feedback, reward } = scene.ending;
        if (
          !title ||
          !outcome ||
          !feedback ||
          !Number.isInteger(reward?.xp) ||
          reward.xp < 0 ||
          scene.choices
        )
          throw Error(`Invalid ending: ${scene.id}`);
      } else {
        if (!scene.choices?.length) throw Error(`No ending or choices: ${scene.id}`);
        unique(scene.choices);
        for (const option of scene.choices) sceneAt(ep, option.next);
      }
    }
    // Check reachable (scene, flag set) pairs, including paths blocked by conditions.
    const seen = new Set<string>(),
      path = new Set<string>(),
      reachable = new Set<string>();
    function visit(run: Run) {
      const key = JSON.stringify([run.scene, [...run.flags].sort()]);
      if (path.has(key)) throw Error(`Loop at ${ep.id}/${run.scene}`);
      if (seen.has(key)) return;
      path.add(key);
      reachable.add(run.scene);
      const s = current(ep, run);
      const options = choicesFor(s, run);
      if (!s.ending && !options.length) throw Error(`Dead end at ${s.id}`);
      for (const c of options) visit(advance(ep, run, c.id));
      path.delete(key);
      seen.add(key);
    }
    visit(start(ep));
    for (const recall of ep.conversation?.recalls ?? []) {
      const source = pack.episodes.find((prior) => prior.id === recall.episode);
      if (source === ep || source?.world !== ep.world || !source.scenes.some((s) => s.ending?.id === recall.ending))
        throw Error(`Missing previous ending: ${recall.episode}/${recall.ending} for ${ep.id}`);
      visit(start(ep, recall.start));
    }
    for (const s of ep.scenes) if (!reachable.has(s.id)) throw Error(`Unreachable scene: ${s.id}`);
  }
}
