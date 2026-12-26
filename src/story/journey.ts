import type { EpisodeInfo, Language, Run, World } from "./schema";
import { orderEpisodes } from "./sequence";

export type Journey = { world: World; language: Language };

/** Languages come from published episodes, not from the world's country. */
export function episodeLanguage(episode: EpisodeInfo, world: World): Language {
  return episode.language ?? world.language;
}

export function journeys(worlds: World[], episodes: EpisodeInfo[]): Journey[] {
  return worlds.flatMap((world) => {
    const langs = new Set(episodes.filter((episode) => episode.world === world.id)
      .map((episode) => episodeLanguage(episode, world)));
    return [...langs].map((language) => ({ world, language }));
  });
}

export function journeyEpisodes(episodes: EpisodeInfo[], journey: Journey): EpisodeInfo[] {
  return orderEpisodes(episodes.filter((ep) =>
    ep.world === journey.world.id && episodeLanguage(ep, journey.world) === journey.language));
}

export function nextLesson(
  episodes: EpisodeInfo[],
  runs: Record<string, Run>,
  endings: Record<string, string[]>,
  active?: string,
): { episode: EpisodeInfo; action: "Start" | "Continue" | "Replay" } | undefined {
  if (!episodes.length) return undefined;
  const unfinished = episodes.find((ep) => ep.id === active && runs[ep.id])
    ?? episodes.find((ep) => runs[ep.id]);
  if (unfinished) return { episode: unfinished, action: "Continue" };
  const hasCompleted = episodes.some((ep) => !!endings[ep.id]?.length);
  const next = (!hasCompleted && episodes.find((ep) => ep.level === "Beginner"))
    || episodes.find((ep) => !endings[ep.id]?.length);
  if (next) return { episode: next, action: "Start" };
  return { episode: episodes[0], action: "Replay" };
}
