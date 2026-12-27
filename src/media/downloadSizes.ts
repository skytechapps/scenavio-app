/** Bound metadata requests: a large lesson can contain dozens of separate files. */
export async function measureDownloadSizes(
  urls: string[],
  localSize: (url: string) => number | undefined = () => undefined,
  request: typeof fetch = fetch,
): Promise<number[]> {
  const sizes = new Array<number>(urls.length).fill(0);
  let next = 0;
  const worker = async () => {
    while (next < urls.length) {
      const index = next++;
      const url = urls[index];
      try {
        const local = localSize(url);
        if (local !== undefined) {
          sizes[index] = local > 0 ? local : 0;
          continue;
        }
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        try {
          const response = await request(url, { method: "HEAD", signal: controller.signal });
          const header = response.headers.get("content-length");
          const length = Number(header);
          if (response.ok && header && Number.isFinite(length) && length > 0) sizes[index] = length;
        } finally {
          clearTimeout(timeout);
        }
      } catch {
        // Unknown size means indeterminate progress; it must not block a download.
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, urls.length) }, worker));
  return sizes;
}
