import test from "node:test";
import assert from "node:assert/strict";
import { pack } from "../src/content/pack";
import { validate } from "../src/story/engine";
import { applyLearningSnapshot, learningFor, parseLearningSnapshot } from "../src/story/learningMetadata";
import { catalog } from "../src/content/catalog";

test("learning metadata remains optional and validates authored values", () => {
  const episode = pack.episodes[0];
  const withLearning = {
    ...pack,
    episodes: [
      { ...episode, learning: { topic: "Greetings", skills: ["speaking"], objectives: ["Greet a guest"] } },
      ...pack.episodes.slice(1),
    ],
  };
  assert.doesNotThrow(() => validate(pack));
  assert.doesNotThrow(() => validate(withLearning));
  assert.throws(() => validate({
    ...withLearning,
    episodes: [{ ...withLearning.episodes[0], learning: { topic: " " } }, ...withLearning.episodes.slice(1)],
  }), /Invalid learning metadata/);
  assert.throws(() => validate({
    ...withLearning,
    episodes: [{ ...withLearning.episodes[0], learning: { topic: "Greetings", tags: [""] } }, ...withLearning.episodes.slice(1)],
  }), /Invalid learning metadata/);
});

test("every bundled episode has a reviewed learning topic", () => {
  for (const episode of catalog) assert.ok(learningFor(episode.id)?.topic, episode.id);
});

test("metadata updates accept unknown fields and reject malformed snapshots", () => {
  const input = { version: 1, revision: "test-1", episodes: {
    "hello-little-host": { topic: "Hello", futureField: { value: 1 } },
  } };
  assert.deepEqual(parseLearningSnapshot(input), input);
  assert.equal(applyLearningSnapshot(input), true);
  assert.equal(learningFor("hello-little-host")?.topic, "Hello");
  assert.ok(learningFor("shoes-off")?.topic, "missing remote entries fall back to the bundled snapshot");
  assert.equal(applyLearningSnapshot({ version: 1, revision: "bad", episodes: {
    "hello-little-host": { topic: "" },
  } }), false);
  assert.equal(learningFor("hello-little-host")?.topic, "Hello");
});
