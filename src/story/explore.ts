import type { EpisodeInfo, Language, Series, World } from "./schema";
import { learningFor } from "./learningMetadata";

export type ExploreFilters = { language: string; level: string; topic: string; series: string };
export const emptyExploreFilters: ExploreFilters = { language: "All", level: "All", topic: "All", series: "All" };
export type ExploreSort = "Learning order" | "Shortest" | "Difficulty";

export function episodeTopic(episode: EpisodeInfo): string | undefined {
  return learningFor(episode.id)?.topic ?? episode.learning?.topic;
}

export function exploreTopics(episodes: EpisodeInfo[]): string[] {
  const counts = new Map<string, number>();
  for (const ep of episodes) {
    const topic = episodeTopic(ep);
    if (topic) counts.set(topic, (counts.get(topic) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([topic]) => topic);
}

export function findLessons(episodes: EpisodeInfo[], worlds: World[], series: Series[],
  languages: Record<Language, string>, query: string, filters: ExploreFilters, sort: ExploreSort): EpisodeInfo[] {
  const worldMap = new Map(worlds.map(world => [world.id, world]));
  const seriesMap = new Map(series.map(item => [`${item.world}/${item.id}`, item.title]));
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const found = episodes.filter(ep => {
    const world = worldMap.get(ep.world);
    if (!world) return false;
    const lang = ep.language ?? world.language;
    const learning = learningFor(ep.id) ?? ep.learning;
    const text = [ep.title, ep.description, ep.location, world.title, world.description,
      ep.series, seriesMap.get(`${ep.world}/${ep.series}`), languages[lang], lang,
      learning?.topic, learning?.category, ...(learning?.tags ?? []),
      ...(learning?.objectives ?? []), ...(learning?.keyExpressions ?? []), ...(ep.tags ?? []),
      ...(ep.categories ?? [])].filter(Boolean).join(" ").toLocaleLowerCase();
    return terms.every(term => text.includes(term)) &&
      (filters.language === "All" || filters.language === lang) &&
      (filters.level === "All" || filters.level === ep.level) &&
      (filters.topic === "All" || filters.topic === episodeTopic(ep)) &&
      (filters.series === "All" || filters.series === `${ep.world}/${ep.series}`);
  });
  if (sort === "Shortest") return found.sort((a, b) => a.minutes - b.minutes);
  if (sort === "Difficulty") {
    const order = { Beginner: 0, Intermediate: 1, Hard: 2 };
    return found.sort((a, b) => order[a.level] - order[b.level]);
  }
  return found;
}
