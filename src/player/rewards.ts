import type { Episode } from "@/story/schema";
import { current } from "@/story/engine";
import type { Player } from "./store";

export type Progress = Pick<
  Player,
  "runs" | "lastDay" | "active" | "xp" | "streak" | "completed" | "endings" | "discovered" | "result"
>;
export function complete(p: Progress, ep: Episode, today: number): Progress | null {
  const run = p.runs[ep.id];
  if (!run) return null;
  const ending = current(ep, run).ending;
  if (!ending) return null;
  const daily = p.lastDay !== today;
  const earned = run.xp + ending.reward.xp + (daily ? 25 : 0);
  const runs = { ...p.runs };
  delete runs[ep.id];
  const unlocked = new Set(p.endings[ep.id] || []);
  unlocked.add(ending.id);
  return {
    runs,
    active: Object.keys(runs).at(-1),
    xp: p.xp + earned,
    completed: p.completed + 1,
    lastDay: today,
    streak: daily ? (p.lastDay === today - 1 ? p.streak + 1 : 1) : p.streak,
    endings: { ...p.endings, [ep.id]: [...unlocked] },
    discovered: [...new Set([...p.discovered, ...run.words])],
    result: { run, earned, daily, bonus: 0 },
  };
}
