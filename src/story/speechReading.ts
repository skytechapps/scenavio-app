import { toRomaji } from "wanakana";

type Reading = { text: string; reading?: string };

/**
 * Render the recognizer's actual Japanese as a reading, never substituting the
 * target line. Lesson vocabulary supplies kanji readings; kana needs no
 * dictionary. Unknown or ambiguous kanji remain explicitly unresolved.
 */
export function speechReading(text: string, vocabulary: Reading[]): { reading: string; complete: boolean } {
  return createSpeechReader(vocabulary)(text);
}

/** Build the lesson dictionary once for all interim and final hypotheses. */
export function createSpeechReader(vocabulary: Reading[]) {
  const readings = new Map<string, Map<string, string>>();
  const entries: { text: string; reading: string }[] = [];
  const add = (source: string, reading: string) => {
    const key = source.normalize("NFKC").replace(/[\s\p{P}\p{S}]/gu, "");
    const value = reading.normalize("NFKC").trim();
    if (!key || !/^[a-zāīūēōâîûêô\s'-]+$/iu.test(value)) return;
    const choices = readings.get(key) ?? new Map<string, string>();
    choices.set(value.toLowerCase(), value);
    readings.set(key, choices);
  };
  for (const word of vocabulary) {
    const source = word.text.normalize("NFKC").replace(/[\s\p{P}\p{S}]/gu, "");
    const reading = word.reading?.normalize("NFKC").trim() ?? "";
    if (!source || !/^[a-zāīūēōâîûêô\s'-]+$/iu.test(reading)) continue;
    entries.push({ text: source, reading });
    add(source, reading);
  }
  // Two independently supplied phrases can identify an identical prefix or suffix,
  // such as りんごを買います / みかんを買います → を買います / o kaimasu.
  // Only accept Latin suffixes beginning at a word boundary in both readings.
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i], b = entries[j];
      if (a.text === b.text) continue;
      let prefixLength = 0;
      while (prefixLength < a.text.length && prefixLength < b.text.length &&
          a.text[prefixLength] === b.text[prefixLength]) prefixLength++;
      const prefix = a.text.slice(0, prefixLength);
      const x = a.reading.toLowerCase(), y = b.reading.toLowerCase();
      if (prefix && /\p{Script=Han}/u.test(prefix)) {
        let count = 0;
        while (count < x.length && count < y.length && x[count] === y[count]) count++;
        const value = x.slice(0, count).trimEnd();
        const boundary = (whole: string) => whole.length === value.length || /\s/.test(whole[value.length]);
        if (value && boundary(x) && boundary(y)) add(prefix, value);
      }
      let n = 0;
      while (n < a.text.length && n < b.text.length &&
          a.text[a.text.length - n - 1] === b.text[b.text.length - n - 1]) n++;
      const suffix = n ? a.text.slice(-n) : "";
      if (suffix.length < 2 || !/\p{Script=Han}/u.test(suffix)) continue;
      let count = 0;
      while (count < x.length && count < y.length && x[x.length - count - 1] === y[y.length - count - 1]) count++;
      const raw = count ? x.slice(-count) : "";
      const value = raw.trimStart();
      const boundary = (whole: string) => {
        const start = whole.length - value.length;
        return start === 0 || /\s/.test(whole[start - 1]);
      };
      if (value && boundary(x) && boundary(y)) add(suffix, value);
    }
  }
  const keys = [...readings.keys()].filter((key) => readings.get(key)!.size === 1)
    .sort((a, b) => b.length - a.length);
  return (text: string) => read(text, keys, readings);
}

function read(text: string, keys: string[], readings: Map<string, Map<string, string>>) {
  const source = text.normalize("NFKC");
  const parts: string[] = [];
  let complete = true;
  for (let i = 0; i < source.length;) {
    const character = source[i];
    if (/[\s\p{P}\p{S}]/u.test(character)) { i++; continue; }
    const key = keys.find((value) => source.startsWith(value, i));
    if (key) {
      parts.push([...readings.get(key)!.values()][0]);
      i += key.length;
      continue;
    }
    if (/[\u3040-\u30ff]/u.test(character)) {
      let end = i + 1;
      while (end < source.length && /[\u3040-\u30ff]/u.test(source[end]) &&
          !keys.some((value) => source.startsWith(value, end))) end++;
      const kana = source.slice(i, end);
      parts.push(kana === "を" ? "o" : kana === "こんにちは" ? "konnichiwa" :
        kana === "こんばんは" ? "konbanwa" : toRomaji(kana));
      i = end;
      continue;
    }
    if (/[a-z0-9]/iu.test(character)) {
      let end = i + 1;
      while (end < source.length && /[a-z0-9]/iu.test(source[end])) end++;
      parts.push(source.slice(i, end));
      i = end;
      continue;
    }
    complete = false;
    // Do not present Japanese characters as a reading or invent a reading.
    if (parts[parts.length - 1] !== "…") parts.push("…");
    i++;
  }
  const reading = parts.join(" ").replace(/\s+/g, " ").trim();
  return { reading: reading ? reading[0].toUpperCase() + reading.slice(1) : "", complete };
}
