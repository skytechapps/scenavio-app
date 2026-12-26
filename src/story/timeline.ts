import { advance, choicesFor, current, start } from "./engine";
import type { Choice, DialogueTiming, Episode, Run, Scene } from "./schema";

export type Mode = "Watch" | "Study" | "Play";
export type Turn = {
  scene: Scene;
  run: Run;
  timing: DialogueTiming;
  choices: Choice[];
  from: number;
  until: number;
};

// The visible clock excludes unused branch footage. A run snapshot belongs to each
// turn, so seeking backwards never carries flags or rewards from the future.
export function rememberedEntry(ep: Episode, endings: Record<string, string[]>) {
  return ep.conversation?.recalls?.find((r) => endings[r.episode]?.includes(r.ending))?.start ?? ep.start;
}

export function timeline(ep: Episode, answers: Record<string, string>, entry = ep.start) {
  const turns: Turn[] = [];
  let run = start(ep, entry),
    from = 0;
  for (let i = 0; i < ep.scenes.length; i++) {
    const scene = current(ep, run);
    const timing = scene.timing;
    if (!timing) throw Error(`Missing timing: ${scene.id}`);
    const choices = choicesFor(scene, run);
    const until = from + timing.endMs - timing.startMs;
    turns.push({ scene, timing, run, choices, from, until });
    if (scene.ending) return turns;
    const answer = choices.find((c) => c.id === answers[scene.id]) ?? choices[0];
    run = advance(ep, run, answer.id);
    from = until;
  }
  throw Error(`Non-terminating conversation: ${ep.id}`);
}

export function locate(turns: Turn[], position: number) {
  const last = turns[turns.length - 1];
  const ms = Math.max(0, Math.min(last.until - 1, position));
  const index = turns.findIndex((turn) => ms < turn.until);
  return { index, mediaMs: turns[index].timing.startMs + ms - turns[index].from };
}

export function boundary(turn: Turn, mode: Mode, loop: boolean, repeatHard: boolean, autoPause: boolean) {
  if (loop || (repeatHard && turn.timing.difficult)) return "repeat";
  if (turn.scene.ending) return "complete";
  if (mode === "Play" && turn.timing.prompt) return "decide";
  if (autoPause || mode === "Study") return "hold";
  return "advance";
}

export function activeSegment(turn: Turn, mediaMs: number, verified: boolean) {
  return verified
    ? turn.timing.segments.findIndex(
        (s) => s.startMs !== undefined && s.endMs !== undefined && mediaMs >= s.startMs && mediaMs < s.endMs,
      )
    : -1;
}
