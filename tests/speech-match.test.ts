import { test } from "node:test";
import { strict as assert } from "node:assert";
import { normalizeSpeech, speechMatches } from "../src/story/speechMatch";

test("Japanese recognized words tolerate punctuation, width and kana script", () => {
  assert.equal(normalizeSpeech(" コンニチハ！ "), "こんにちは");
  assert.equal(speechMatches("こんにちは。", "コンニチハ"), true);
  assert.equal(speechMatches("週末は何をしますか。", "週末は何をしますか"), true);
});

test("empty, short mismatches and unrelated speech do not pass", () => {
  assert.equal(speechMatches("こんにちは", ""), false);
  assert.equal(speechMatches("はい", "いいえ"), false);
  assert.equal(speechMatches("明日は公園に行きましょう。", "今日は学校に行きます"), false);
});

test("a small transcription difference can pass a longer sentence", () => {
  assert.equal(speechMatches("明日は公園に行きましょう", "明日は公園に行きましょ"), true);
  assert.equal(speechMatches("あ".repeat(501), "あ".repeat(501)), false);
});
