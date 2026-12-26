import type { EpisodeInfo } from "./schema";

/** Numbered series come first. Unnumbered legacy stories keep their original order. */
export function orderEpisodes<T extends EpisodeInfo>(episodes: T[]): T[] {
  return episodes.map((episode, index) => ({ episode, index })).sort((a, b) => {
    const x = a.episode, y = b.episode;
    if (!x.series || !y.series) return x.series ? -1 : y.series ? 1 : a.index - b.index;
    return x.world.localeCompare(y.world) || x.level.localeCompare(y.level) ||
      x.series.localeCompare(y.series) || x.episode_number! - y.episode_number! || a.index - b.index;
  }).map(({ episode }) => episode);
}

export function nextInSeries(episodes: EpisodeInfo[], current: EpisodeInfo) {
  const peers = orderEpisodes(episodes.filter((item) =>
    item.world === current.world && item.level === current.level && item.series === current.series));
  const index = peers.findIndex((item) => item.id === current.id);
  return index < 0 ? undefined : peers[index + 1];
}
