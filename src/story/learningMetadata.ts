import bundled from "@/content/learning-metadata.json";
import type { LearningMetadata } from "./schema";

export type LearningSnapshot = {
  version: 1;
  revision: string;
  episodes: Record<string, LearningMetadata>;
};

/** Validate known fields but tolerate future optional fields and leave them intact. */
export function parseLearningSnapshot(value: unknown): LearningSnapshot | undefined {
  if (!value || typeof value !== "object") return;
  const candidate = value as Record<string, unknown>;
  if (candidate.version !== 1 || typeof candidate.revision !== "string" ||
      !/^[a-zA-Z0-9._-]{1,100}$/.test(candidate.revision) ||
      !candidate.episodes || typeof candidate.episodes !== "object" || Array.isArray(candidate.episodes)) return;
  const entries = Object.entries(candidate.episodes);
  if (entries.length > 5000) return;
  for (const [id, item] of entries) {
    if (!/^[a-z][a-z0-9-]{0,79}$/.test(id) || !item || typeof item !== "object" || Array.isArray(item)) return;
    const data = item as Record<string, unknown>;
    if (typeof data.topic !== "string" || !data.topic.trim() || data.topic.length > 100) return;
    for (const key of ["category", "curriculumStage"]) {
      if (data[key] !== undefined && (typeof data[key] !== "string" || !(data[key] as string).trim() || (data[key] as string).length > 160)) return;
    }
    for (const key of ["objectives", "skills", "tags", "keyExpressions"]) {
      const list = data[key];
      if (list !== undefined && (!Array.isArray(list) || list.length > 50 ||
          list.some(entry => typeof entry !== "string" || !entry.trim() || entry.length > 300))) return;
    }
  }
  return candidate as LearningSnapshot;
}

const seed = parseLearningSnapshot(bundled)!;
let snapshot = seed;
export function learningFor(id: string): LearningMetadata | undefined {
  return snapshot.episodes[id] ?? seed.episodes[id];
}
export function applyLearningSnapshot(value: unknown): boolean {
  const valid = parseLearningSnapshot(value);
  if (!valid) return false;
  snapshot = valid;
  return true;
}
