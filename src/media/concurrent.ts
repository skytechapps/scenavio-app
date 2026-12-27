/** Run bounded parallel work and wait for every started task before failing. */
export async function forEachConcurrent<T>(
  items: readonly T[], concurrency: number, work: (item: T, index: number) => Promise<void>,
) {
  let next = 0;
  let failure: unknown;
  const worker = async () => {
    while (next < items.length && !failure) {
      const index = next++;
      try {
        await work(items[index], index);
      } catch (error) {
        failure = error ?? new Error("Download failed");
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(Math.max(1, concurrency), items.length) }, worker));
  if (failure) throw failure;
}
