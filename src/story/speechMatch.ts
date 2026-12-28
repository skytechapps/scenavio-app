/** Compare recognized words, not pronunciation quality. Punctuation and
 * kana script differences are ignored; short lines require an exact match. */
export function normalizeSpeech(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (character) => String.fromCharCode(character.charCodeAt(0) - 0x60))
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export function speechMatches(expected: string, recognized: string): boolean {
  const a = Array.from(normalizeSpeech(expected));
  const b = Array.from(normalizeSpeech(recognized));
  if (!a.length || !b.length || a.length > 500 || b.length > 500) return false;
  if (a.join("") === b.join("")) return true;
  if (Math.max(a.length, b.length) < 7) return false;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return 1 - previous[b.length] / Math.max(a.length, b.length) >= 0.88;
}
