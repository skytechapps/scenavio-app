import test from "node:test";
import assert from "node:assert/strict";
import { episodeById } from "../src/content/pack";
import { resultTipPhrases } from "../src/story/resultTip";

test("result tips explain the Japanese expressions without overlapping partial words", () => {
  const ep = episodeById("welcome-to-our-home")!;
  const ending = ep.scenes.find(scene => scene.ending?.id === "chat-ending")!.ending!;
  const phrases = resultTipPhrases(ep, ending.id, ending.feedback);
  assert.deepEqual(phrases.map(phrase => phrase.text), ["いいえ", "大丈夫です", "話そう", "話しましょう"]);
  assert.ok(phrases.every(phrase => phrase.reading && phrase.meaning));
  assert.equal(resultTipPhrases(ep, ending.id, "A friendly hello.").length, 0);
});
