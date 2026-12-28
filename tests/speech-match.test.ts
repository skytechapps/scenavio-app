import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createSpeechCoach, normalizeSpeech, practiceSteps, speechMatches } from "../src/story/speechMatch";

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

test("practice accepts equivalent readings and later alternatives without accepting unrelated speech", () => {
  const coach = createSpeechCoach({ text: "くつを脱いでね。", reading: "Kutsu o nuide ne.", meaning: "" }, "ja", [], "Beginner");
  for (const transcript of ["靴を脱いでね", "クツヲヌイデネ", "くつおぬいでね", "kutsu wo nuide ne"]) {
    assert.equal(coach(["違います", transcript]).passed, true, transcript);
  }
  assert.equal(coach(["くつを"]).matchedWords, 2);
  for (const transcript of ["", "くつを", "Kussoku wa nai de ne", "靴を謎ね"]) {
    assert.equal(coach([transcript]).passed, false, transcript);
  }
  assert.equal(coach(["くつをたべてね"]).hint, "nuide");
  assert.equal(coach(["くつをぬね"]).passed, true);
});

test("Japanese introductions survive spelling variants and a pause between phrases", () => {
  const intro = { text: "はじめまして。よろしくお願いします。", reading: "Hajimemashite. Yoroshiku onegaishimasu.", meaning: "" };
  const beginner = createSpeechCoach(intro, "ja", [], "Beginner");
  const intermediate = createSpeechCoach(intro, "ja", [], "Intermediate");
  for (const text of ["初めまして、宜しくお願いします", "始めましてよろしくおねがいします", "ハジメマシテヨロシクオネガイシマス"]) {
    assert.equal(beginner([text]).score, 1, text);
  }
  const first = beginner(["初めまして"]);
  assert.equal(first.passed, false);
  assert.equal(first.matchedWords, 1);
  assert.equal(beginner(["よろしくお願いします"], first.matchedWords).score, 1);
  assert.equal(beginner([intro.text], first.matchedWords).score, 1);
  assert.equal(beginner(["初めまして"], first.matchedWords).passed, false);
  assert.equal(beginner([""], first.matchedWords).passed, false);
  assert.equal(beginner(["初めましてよろしく"]).passed, true);
  assert.equal(intermediate(["初めましてよろしく"]).passed, false);
  assert.equal(intermediate(["よろしく"], 1).matchedWords, 2);
  assert.equal(intermediate(["お願いします"], 2).passed, true);
  assert.equal(intermediate(["でたらめ"], 2).passed, false);
});

test("practice adapts tolerance to learner level and keeps short answers distinct", () => {
  const phrase = { text: "雨かもしれません。", reading: "Ame kamo shiremasen.", meaning: "" };
  const beginner = createSpeechCoach(phrase, "ja", [], "Beginner");
  const advanced = createSpeechCoach(phrase, "ja", [], "Advanced");
  assert.equal(advanced(["あめかもしれません"]).passed, true);
  assert.equal(beginner(["あめかもきれまへん"]).passed, true);
  assert.equal(advanced(["あめかもきれまへん"]).passed, false);
  const short = createSpeechCoach({ text: "はい", reading: "Hai", meaning: "" }, "ja", [], "Beginner");
  assert.equal(short(["いいえ", "かい"]).passed, false);
});

test("saved words cannot carry unrelated speech, even with a one-beat ending", () => {
  const coach = createSpeechCoach({ text: "くつを脱いでね。", reading: "Kutsu o nuide ne.", meaning: "" }, "ja", [], "Beginner");
  for (const text of ["ばなな", "あ", "ぬいで", "くつを脱いでよ", "くつを脱いで"]) {
    assert.equal(coach([text], 3).passed, false, text);
  }
  assert.equal(coach(["ね"], 3).passed, true);
  assert.equal(coach(["くつを脱いでね"], 3).passed, true);
});

test("coaching identifies a missed beat without inventing one for random words", () => {
  const intro = { text: "はじめまして。よろしくお願いします。", reading: "Hajimemashite. Yoroshiku onegaishimasu.", meaning: "" };
  const coach = createSpeechCoach(intro, "ja", [], "Beginner");
  assert.equal(coach(["はじまして"]).cue, "me");
  for (const text of ["ばなな", "ばななばなな", "初めましてバナナお願いします", "random words", ""]) {
    assert.equal(coach([text]).passed, false, text);
    assert.equal(coach([text]).cue, undefined, text);
  }
  assert.equal(coach(["初めましてバナナお願いします", "はじましてよろしくおねがいします"]).passed, true);
  const fallback = practiceSteps(intro, "ja", [], [{ word: "missing" }]);
  assert.equal(fallback.length, 1);
  assert.equal(fallback[0].phrase, intro);
  assert.match(fallback[0].rhythm!, /^ha · ji · me · ma · shi · te/);
});
