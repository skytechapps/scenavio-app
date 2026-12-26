/** Parse one HTTP byte range. Undefined means ignore the header; null means unsatisfiable. */
export function byteRange(header: string | undefined, size: number): { offset: number; length: number } | null | undefined {
  if (!header || !header.startsWith("bytes=")) return undefined;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return undefined;
  if (!Number.isSafeInteger(size) || size <= 0) return null;
  if (!match[1]) {
    const suffix = Number(match[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null;
    const length = Math.min(suffix, size);
    return { offset: size - length, length };
  }
  const start = Number(match[1]);
  const end = match[2] ? Number(match[2]) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) return null;
  return { offset: start, length: Math.min(end, size - 1) - start + 1 };
}
