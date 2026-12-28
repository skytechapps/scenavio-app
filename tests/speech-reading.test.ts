import { test } from "node:test";
import { strict as assert } from "node:assert";
import { speechReading } from "../src/story/speechReading";

test("shows the actual recognized words in Latin letters using lesson readings", () => {
  const vocabulary = [
    { text: "じゃあ", reading: "Jā" },
    { text: "りんごを買います", reading: "Ringo o kaimasu" },
    { text: "みかんを買います", reading: "Mikan o kaimasu" },
  ];
  assert.deepEqual(speechReading("じゃあ あれを買います", vocabulary),
    { reading: "Jā are o kaimasu", complete: true });
  assert.deepEqual(speechReading("こんにちは", []), { reading: "Konnichiwa", complete: true });
});

test("does not guess a reading for unknown or ambiguous kanji", () => {
  assert.deepEqual(speechReading("明日", []), { reading: "…", complete: false });
  const result = speechReading("今日", [
    { text: "今日", reading: "kyō" },
    { text: "今日", reading: "konnichi" },
  ]);
  assert.equal(result.complete, false);
});

test("recognizes a shared kanji prefix and keeps retry text in Latin letters", () => {
  const vocabulary = [
    { text: "何を買いますか", reading: "Nani o kaimasu ka" },
    { text: "何が必要ですか", reading: "Nani ga hitsuyō desu ka" },
  ];
  const result = speechReading("何が ヒット しょうでしょうか", vocabulary);
  assert.equal(result.complete, true);
  assert.match(result.reading, /^Nani ga hitto /i);
  assert.doesNotMatch(result.reading, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
});
