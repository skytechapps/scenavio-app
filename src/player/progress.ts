import type { Episode, Run } from "@/story/schema";
import { advance, start } from "@/story/engine";
import { complete } from "./rewards";
import { day, usePlayer } from "./store";

// Read the latest snapshot at tap time; stale buttons cannot advance a second scene.
export function enter(ep: Episode, restart = false) {
  const p = usePlayer.getState();
  const run = (!restart && p.runs[ep.id]) || start(ep);
  p.update({ active: ep.id, runs: { ...p.runs, [ep.id]: run } });
}
export function choose(ep: Episode, run: Run, id: string) {
  const p = usePlayer.getState();
  if (p.runs[ep.id] !== run) return;
  const next = advance(ep, run, id);
  p.update({ runs: { ...p.runs, [ep.id]: next } });
}
export function finish(ep: Episode, run: Run) {
  const p = usePlayer.getState();
  if (p.runs[ep.id] !== run) return false;
  const changes = complete(p, ep, day());
  if (!changes) return false;
  p.update(changes);
  return true;
}
