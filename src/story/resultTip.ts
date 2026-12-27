import type { Episode, Phrase } from "./schema";

type TipPhrase = Pick<Phrase, "text" | "reading" | "meaning">;

// These expressions occur in the authored tip but aren't full vocabulary entries.
const supplemental: Record<string, TipPhrase[]> = {
  "welcome-to-our-home:chat-ending": [
    { text: "いいえ", reading: "iie", meaning: "no" },
    { text: "大丈夫です", reading: "daijōbu desu", meaning: "I'm okay" },
  ],
};

/** Explain only phrases actually present in the tip and backed by lesson data. */
export function resultTipPhrases(ep: Episode, endingId: string, feedback: string): TipPhrase[] {
  const candidates = [
    ...(supplemental[`${ep.id}:${endingId}`] ?? []),
    ...ep.vocabulary,
  ].filter(phrase =>
    /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(phrase.text) &&
    !!phrase.reading && !!phrase.meaning && feedback.includes(phrase.text),
  ).sort((a, b) => b.text.length - a.text.length);
  const positions: { start: number; end: number; phrase: TipPhrase }[] = [];
  for (const phrase of candidates) {
    const start = feedback.indexOf(phrase.text);
    const end = start + phrase.text.length;
    if (positions.some(match => start < match.end && end > match.start)) continue;
    positions.push({ start, end, phrase });
  }
  return positions.sort((a, b) => a.start - b.start).map(({ phrase }) => ({
    text: phrase.text, reading: phrase.reading, meaning: phrase.meaning,
  }));
}
