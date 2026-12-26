import test from "node:test";
import assert from "node:assert/strict";
import { journeyEpisodes, journeys, nextLesson } from "../src/story/journey";
import type { EpisodeInfo, Run, World } from "../src/story/schema";

const world: World = { id: "one", title: "One", cover: "one", language: "ja", tags: [], description: "" };
const other: World = { id: "two", title: "Two", cover: "two", language: "en", tags: [], description: "" };
const episode = (id: string, overrides: Partial<EpisodeInfo> = {}): EpisodeInfo => ({
  id, world: "one", title: id, image: id, location: "", minutes: 1, level: "Beginner", ...overrides,
});
const first = episode("first", { series: "series", episode_number: 1 });
const second = episode("second", { series: "series", episode_number: 2 });
const hindi = episode("hindi", { language: "hi" });
const elsewhere = episode("elsewhere", { world: "two" });
const run = (id: string): Run => ({ episode: id, scene: "start", steps: [], flags: [], words: [], xp: 0 });

test("journeys use published episode languages, not country languages", () => {
  assert.deepEqual(journeys([world, other], [first, hindi, elsewhere]).map((x) => [x.world.id, x.language]),
    [["one", "ja"], ["one", "hi"], ["two", "en"]]);
  assert.deepEqual(journeyEpisodes([second, hindi, first], { world, language: "ja" }).map((ep) => ep.id), ["first", "second"]);
  assert.deepEqual(journeys([world], []), []);
});

test("next lesson respects unfinished progress, order and completed journeys", () => {
  assert.deepEqual(nextLesson([first, second], {}, {}), { episode: first, action: "Start" });
  assert.deepEqual(nextLesson([episode("advanced", { level: "Hard" }), first], {}, {}), { episode: first, action: "Start" });
  assert.deepEqual(nextLesson([first, second], { second: run("second") }, {}), { episode: second, action: "Continue" });
  assert.deepEqual(nextLesson([first, second], {}, { first: ["ending"] }), { episode: second, action: "Start" });
  assert.deepEqual(nextLesson([first, second], {}, { first: ["ending"], second: ["ending"] }), { episode: first, action: "Replay" });
  assert.equal(nextLesson([], {}, {}), undefined);
});
