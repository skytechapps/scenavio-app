import { useEffect, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { clips } from "@/media/clips";
import { useReel } from "@/media/useReel";
import { installedReelSource, reelSource } from "@/media/remoteReel";
import { pack } from "@/content/pack";
import { activeSegment, boundary, locate, rememberedEntry, timeline, type Mode, type Turn } from "@/story/timeline";
import type { Episode } from "@/story/schema";
import { usePlayer } from "./store";

type Stop = "hold" | "practice" | "decide" | "complete" | null;

function initial(ep: Episode) {
  const { runs, endings } = usePlayer.getState();
  const saved = runs[ep.id];
  const answers = Object.fromEntries((saved?.steps ?? []).map((s) => [s.scene, s.choice]));
  const entry = saved?.entry && ep.scenes.some((s) => s.id === saved.entry)
    ? saved.entry : rememberedEntry(ep, endings);
  const turns = timeline(ep, answers, entry);
  const index = Math.max(
    0,
    turns.findIndex((t) => t.scene.id === saved?.scene),
  );
  return { turns, index, stop: null as Stop, ms: turns[index].timing.startMs, previewRate: 0 };
}

export function useConversation(ep: Episode) {
  const { assistance, voice } = usePlayer();
  const focused = useIsFocused();
  const [mode, setMode] = useState<Mode>("Play");
  const [practiceActor, setPracticeActor] = useState<string | null>(null);
  const [loop, setLoop] = useState(false);
  const [snapshot, setSnapshot] = useState(() => initial(ep));
  const clock = useRef(snapshot);
  const pendingSeek = useRef<{ ms: number; at: number } | null>(null);
  const repeated = useRef(false);
  const role = useRef<string | null>(null);
  const beforePractice = useRef<typeof snapshot | null>(null);
  const beforePracticeLoop = useRef(false);
  const reel = ep.conversation!;
  const { turns, index, stop, ms } = snapshot;
  const turn = turns[index];
  const { controls, video, playing, failed, loading, hasFrame } = useReel(
    reelSource(ep.id, 0, process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE,
      process.env.EXPO_PUBLIC_REEL_PILOT_URL, __DEV__) ||
      installedReelSource(ep.id, pack.animations.find((asset) => asset.id === reel.video)?.path,
        clips[reel.video], process.env.EXPO_PUBLIC_CONTENT_BASE_URL, __DEV__),
    snapshot.previewRate || assistance.rate, !snapshot.previewRate && !voice, tick,
  );
  const [slowLoading, setSlowLoading] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  useEffect(() => {
    setSlowLoading(false);
    if (!focused || !loading || failed) return;
    const timer = setTimeout(() => setSlowLoading(true), 5000);
    return () => clearTimeout(timer);
  }, [focused, loading, failed, retryCount]);
  const duration = turns[turns.length - 1].until;
  const position = turn.from + ms - turn.timing.startMs;

  function write(next: typeof snapshot) {
    clock.current = next;
    setSnapshot(next);
  }
  function jump(path: Turn[], i: number, mediaMs: number, play: boolean, reason: Stop = null, previewRate = 0) {
    repeated.current = false;
    if (play && !previewRate && path[i].timing.speaker === role.current) {
      play = false;
      reason = "practice";
      mediaMs = path[i].timing.startMs;
    }
    if (!play) controls.pause();
    pendingSeek.current = { ms: mediaMs, at: Date.now() };
    write({ turns: path, index: i, ms: mediaMs, stop: reason, previewRate });
    controls.seek(mediaMs);
    if (play) controls.play(previewRate || assistance.rate, !previewRate && !voice);
  }
  // Listen uses the already loaded, muxed reel. Keep the practice card and
  // story clock parked while previewing just this speaker's sentence.
  function preview(rate: number) {
    const state = clock.current;
    if (state.stop !== "practice" || (!rate && !state.previewRate)) return;
    jump(state.turns, state.index, state.turns[state.index].timing.startMs, !!rate, "practice", rate);
  }
  function park(i: number, reason: Stop) {
    const path = clock.current.turns;
    // Stay on the current shot rather than showing a frame from the next answer.
    jump(path, i, Math.max(path[i].timing.startMs, path[i].timing.endMs - 45), false, reason);
  }
  function tick(now: number, seeked = false) {
    const state = clock.current;
    if (!Number.isFinite(now)) return;
    if (state.stop === "practice") {
      if (!state.previewRate) return;
      if (pendingSeek.current && Math.abs(now - state.ms) > 450 && Date.now() - pendingSeek.current.at < 650) return;
      pendingSeek.current = null;
      if (now >= state.turns[state.index].timing.endMs - 35) preview(0);
      return;
    }
    if (seeked) {
      // Browser media controls can also seek while paused. Map physical time
      // back to this path without accidentally revealing a different ending.
      if (pendingSeek.current && Math.abs(pendingSeek.current.ms - now) < 80) {
        pendingSeek.current = null;
        return;
      }
      const target = state.turns.findIndex((t) => now >= t.timing.startMs && now < t.timing.endMs);
      if (target < 0) {
        if (Math.abs(now - state.ms) > 80) controls.seek(state.ms);
        return;
      }
      const gate = state.turns.findIndex((t, i) => i >= state.index && i < target && t.timing.prompt);
      if (mode === "Play" && gate >= 0) park(gate, "decide");
      else {
        pendingSeek.current = null;
        repeated.current = false;
        if (state.turns[target].timing.speaker === practiceActor)
          jump(state.turns, target, state.turns[target].timing.startMs, false, "practice");
        else write({ ...state, ms: now, index: target, stop: null });
      }
      return;
    }
    if (state.stop) return;
    if (pendingSeek.current !== null) {
      // Discard stale native events queued before a discontinuous seek.
      if (Math.abs(now - pendingSeek.current.ms) > 450 && Date.now() - pendingSeek.current.at < 650) return;
      pendingSeek.current = null;
    }
    const { turns: path, index: i } = state;
    const current = path[i];
    const { startMs, endMs } = current.timing;
    if (now < startMs) return;
    if (practiceActor === current.timing.speaker) {
      jump(path, i, startMs, false, "practice");
      return;
    }
    const action = boundary(
      current,
      mode,
      loop,
      assistance.repeatHard && !repeated.current,
      assistance.autoPause,
    );
    if (now < endMs - (action === "advance" ? 0 : 35)) {
      if (Math.abs(state.ms - now) >= (reel.timing === "verified-segments" ? 25 : 75))
        write({ ...state, ms: now });
      return;
    }
    if (action === "repeat") {
      jump(path, i, startMs, true);
      repeated.current = true;
    } else if (action === "advance") {
      const next = path[i + 1];
      if (endMs !== next.timing.startMs || next.timing.speaker === practiceActor)
        jump(path, i + 1, next.timing.startMs, true);
      else {
        repeated.current = false;
        write({ ...state, index: i + 1, ms: now });
      }
    } else park(i, action);
  }

  useEffect(() => {
    const state = clock.current;
    if (state.ms > 0) controls.seek(state.ms);
    controls.play();
    // expo-video releases the native player on unmount, so do not pause in cleanup.
  }, [controls]);
  useEffect(() => {
    if (!focused) controls.pause();
  }, [focused, controls]);
  useEffect(() => {
    // Roleplay is a separate rehearsal: it must not overwrite a saved run.
    if (role.current) return;
    const p = usePlayer.getState();
    p.update({ active: ep.id, runs: { ...p.runs, [ep.id]: turn.run } });
  }, [ep.id, turn]);

  function seek(value: number, play = playing) {
    const target = locate(turns, value);
    if (mode === "Play" && target.index > index) {
      const gate = turns.findIndex((t, i) => i >= index && i < target.index && t.timing.prompt);
      if (gate >= 0) {
        park(gate, "decide");
        return;
      }
    }
    jump(turns, target.index, target.mediaMs, play);
  }
  function replay(i: number) {
    seek(turns[Math.max(0, i)].from, true);
  }
  function next() {
    if (mode === "Play" && turn.timing.prompt) park(index, "decide");
    else if (index + 1 < turns.length) replay(index + 1);
    else park(index, "complete");
  }
  function restart() {
    const path = mode === "Play" ? timeline(ep, {}, turns[0].scene.id) : turns;
    setLoop(false);
    jump(path, 0, path[0].timing.startMs, true);
  }
  function toggle() {
    if (stop === "practice") {
      if (snapshot.previewRate) preview(0);
      else next();
    }
    else if (playing) controls.pause();
    else if (stop === "complete") restart();
    else if (stop === "hold") next();
    else if (stop === "decide") replay(index);
    else controls.play();
  }
  function choose(id: string) {
    if (clock.current.stop !== "decide") return;
    const answers = Object.fromEntries(turn.run.steps.map((step) => [step.scene, step.choice]));
    const path = timeline(ep, { ...answers, [turn.scene.id]: id }, turns[0].scene.id);
    jump(path, index + 1, path[index + 1].timing.startMs, true);
  }
  function changeMode(value: Mode) {
    setMode(value);
    if (stop === "decide" && value !== "Play") {
      write({ ...clock.current, stop: "hold" });
    } else if (stop === "hold" && value === "Play" && turn.timing.prompt) park(index, "decide");
  }
  function repeat() {
    setLoop(!loop);
    if (!loop) replay(index);
  }
  return {
    video,
    playing,
    failed,
    loading,
    hasFrame,
    slowLoading: loading && slowLoading,
    retry: () => {
      setRetryCount(count => count + 1);
      controls.retry(clock.current.ms, !clock.current.stop);
    },
    mode,
    changeMode,
    practiceActor,
    preview,
    previewRate: snapshot.previewRate,
    finishPracticeLine() {
      if (clock.current.stop === "practice" && clock.current.turns[clock.current.index] === turn) next();
    },
    practice(key: string | null) {
      if (!key) {
        const previous = beforePractice.current;
        role.current = null;
        beforePractice.current = null;
        setPracticeActor(null);
        if (previous) {
          setLoop(beforePracticeLoop.current);
          jump(previous.turns, previous.index, previous.ms, false, previous.stop);
        }
        return;
      }
      if (key === practiceActor) return;
      if (!role.current) {
        beforePractice.current = clock.current;
        beforePracticeLoop.current = loop;
      }
      role.current = key;
      setPracticeActor(key);
      setLoop(false);
      const path = timeline(ep, {}, ep.start);
      jump(path, 0, path[0].timing.startMs, true);
    },
    loop,
    repeat,
    position,
    duration,
    active: activeSegment(turn, ms, reel.timing === "verified-segments"),
    turns,
    turn,
    index,
    stop,
    seek,
    replay,
    next,
    restart,
    toggle,
    choose,
    pause: controls.pause,
  };
}
