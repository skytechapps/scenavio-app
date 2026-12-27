const estimates = new Map<string, Promise<number | undefined>>();
let queue: Promise<void> = Promise.resolve();

/** Avoid hundreds of competing HEAD requests when a grid mounts many cards. */
export function estimateEpisodeSize(id: string, measure: () => Promise<number | undefined>) {
  const existing = estimates.get(id);
  if (existing) return existing;
  const result = queue.then(measure).catch(() => undefined);
  queue = result.then(() => undefined);
  estimates.set(id, result);
  void result.then(value => {
    if (value === undefined && estimates.get(id) === result) estimates.delete(id);
  });
  return result;
}
