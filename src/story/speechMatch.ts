import { toHiragana, toRomaji } from "wanakana";
import type { Language, Phrase, Segment, Word } from "./schema";
import { createSpeechReader } from "./speechReading";

export function normalizeSpeech(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (character) => String.fromCharCode(character.charCodeAt(0) - 0x60))
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function similarity(a: string, b: string) {
  if (!a.length || !b.length || a.length > 500 || b.length > 500) return 0;
  if (a === b) return 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return 1 - previous[b.length] / Math.max(a.length, b.length);
}

export function speechMatches(expected: string, recognized: string): boolean {
  return similarity(normalizeSpeech(expected), normalizeSpeech(recognized)) >= 0.88;
}

// Compare kana beats, not the number of Latin letters used to spell them.
// Preserve word boundaries while converting e.g. "san" + "o".
function sounds(romaji: string) {
  const expanded = romaji.toLowerCase().normalize("NFKC")
    .replace(/shte\b/g, "shite")
    .replace(/[āâ]/g, "aa").replace(/[īî]/g, "ii").replace(/[ūû]/g, "uu")
    .replace(/[ēê]/g, "ee").replace(/[ōô]/g, "ou");
  return normalizeSpeech(toHiragana(expanded)).replace(/を/g, "お");
}

// Keep small kana with the preceding sound (e.g. きょ is one beat).
function beats(kana: string) {
  return kana.match(/.[ゃゅょぁぃぅぇぉ]?/gu) ?? [];
}

function beatLabel(beat: string) {
  return beat === "っ" ? "pause" : toRomaji(beat);
}

// Only offer isolated recordings if the authored segments cover this exact
// line in order. A segment can span several space-separated reading words.
export function practiceSteps(line: Phrase, language: Language, vocabulary: Word[], segments: Segment[]) {
  const byId = new Map(vocabulary.map(word => [word.id, word]));
  const phrases = segments.map(segment => byId.get(segment.word)).filter((w): w is Word => !!w);
  const tokens = (p: Phrase) => p.reading?.trim().split(/\s+/).map(sounds) ?? [];
  const aligned = language === "ja" && !!line.reading && phrases.length > 1 &&
    phrases.length === segments.length && phrases.every(p => p.reading) &&
    normalizeSpeech(phrases.map(p => p.text).join("")) === normalizeSpeech(line.text) &&
    phrases.flatMap(tokens).join(" ") === tokens(line).join(" ");
  let end = 0;
  return (aligned ? phrases : [line]).map(phrase => {
    const words = language === "ja" ? tokens(phrase) : [];
    end += words.length;
    const rhythm = words.map(word => beats(word).map(beatLabel).join(" · ")).join(" / ");
    return { phrase, end, rhythm: rhythm || phrase.reading };
  });
}

// Give a concrete listening cue only when one omitted beat explains the
// transcription. Recognition alone cannot diagnose a pronunciation error.
function missingBeat(word: string | undefined, heard: string) {
  if (!word || !heard) return;
  const expected = beats(word);
  if (expected.length < 3 || expected.length !== beats(heard).length + 1) return;
  const missing = expected.find((_, i) => expected.slice(0, i).concat(expected.slice(i + 1)).join("") === heard);
  if (missing) return beatLabel(missing);
}

// An otherwise correct sentence can mask a completely unrelated word.
// Only isolate a substitution when the surrounding sounds align exactly.
function unrelatedReplacement(parts: string[], heard: string) {
  for (let i = 0; i < parts.length; i++) {
    const word = parts[i];
    if (heard.startsWith(word)) {
      heard = heard.slice(word.length);
      continue;
    }
    const suffix = parts.slice(i + 1).join("");
    if (word.length < 3 || !heard.endsWith(suffix)) return false;
    const replacement = heard.slice(0, heard.length - suffix.length);
    return !!replacement && similarity(word, replacement) < 0.25;
  }
  return false;
}

// A recognizer may use common kanji even when a beginner's lesson uses kana.
const spellings = [
  { text: "靴", reading: "kutsu" }, { text: "脱いで", reading: "nuide" },
  { text: "雨", reading: "ame" }, { text: "明日", reading: "ashita" },
  { text: "今日", reading: "kyō" }, { text: "下さい", reading: "kudasai" },
  { text: "初めまして", reading: "hajimemashite" }, { text: "始めまして", reading: "hajimemashite" },
  { text: "宜しく", reading: "yoroshiku" }, { text: "お願いします", reading: "onegaishimasu" },
  { text: "お願い", reading: "onegai" },
  { text: "を", reading: "o" },
];

/** Match the best device hypothesis. Similarity is a transcription heuristic,
 * never a pronunciation grade. Only highlight a verified, contiguous prefix. */
export function createSpeechCoach(line: Phrase, language: Language, vocabulary: Phrase[], level: string) {
  const expected = normalizeSpeech(line.text);
  const japanese = language === "ja" && !!line.reading;
  const read = japanese ? createSpeechReader([
    ...vocabulary.filter(word => /\p{Script=Han}/u.test(word.text)), ...spellings,
  ]) : null;
  const words = japanese ? line.reading!.trim().split(/\s+/) : [];
  const parts = words.map(sounds);
  const target = parts.join("");
  const threshold = level === "Advanced" ? 0.85 : level === "Intermediate" ? 0.75 : 0.6;

  // A pause can end a recognition session halfway through a line. Only carry
  // whole words from a final result, and still allow repeating the entire line.
  return (alternatives: string[], completed = 0) => {
    const saved = parts.slice(0, completed).join("");
    const remaining = target.slice(saved.length);
    let score = 0;
    let best = "";
    let unrelated = false;
    const length = read ? remaining.length : expected.length;
    for (const transcript of alternatives.slice(0, 5)) {
      if (!transcript.trim() || transcript.length > 500) continue;
      const text = normalizeSpeech(transcript);
      if (text && text === expected) {
        score = 1;
        best = target;
        unrelated = false;
        break;
      }
      const reading = read?.(transcript);
      const heard = reading?.complete ? sounds(reading.reading) : "";
      // Score only the new speech, even when the learner repeats the prefix.
      const tail = saved && heard.startsWith(saved) && heard !== remaining ? heard.slice(saved.length) : heard;
      const value = read ? similarity(remaining, tail) : similarity(expected, text);
      const mismatch = !!read && value >= threshold && value < 1 && unrelatedReplacement(parts.slice(completed), tail);
      const preferValid = mismatch !== unrelated && score >= threshold && value >= threshold;
      if (preferValid ? !mismatch : value > score) {
        score = value;
        best = saved + tail;
        unrelated = mismatch;
      }
    }
    let prefix = "";
    let matchedWords = 0;
    for (const part of parts) {
      if (!part || !best.startsWith(prefix + part)) break;
      prefix += part;
      matchedWords++;
    }
    // Give two complete phrases credit even when the last phrase is longer.
    // Don't count tiny particles or a fragment of a short answer as a pass.
    if (!saved && best === prefix && prefix.length >= 5 && matchedWords >= 2 && matchedWords < parts.length) {
      score = Math.max(score, Math.min(0.74, matchedWords / parts.length));
    }
    const passed = !unrelated && (score === 1 || (length >= 5 && score >= threshold));
    if (!passed && matchedWords === parts.length) matchedWords = completed;
    const close = score >= 0.4;
    const suffix = parts.slice(matchedWords + 1).join("");
    const hint = close && !passed && best.endsWith(suffix) && best.length >= prefix.length + suffix.length
      ? words[matchedWords]?.replace(/\p{P}+$/u, "") : undefined;
    const unmatched = best.slice(prefix.length);
    const cue = !passed && matchedWords >= completed
      ? missingBeat(parts[matchedWords], suffix && unmatched.endsWith(suffix) ? unmatched.slice(0, -suffix.length) : unmatched)
      : undefined;
    return { passed, close, matchedWords: Math.max(completed, matchedWords), hint, score, cue };
  };
}
