import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useMemo, useRef } from "react";
import { fill } from "@/ui/kit";

// Native calls reject if the player is released while a screen is transitioning.
function quietly(call: () => unknown) {
  try {
    const result = call();
    if (result && typeof (result as Promise<unknown>).then === "function") {
      (result as Promise<unknown>).catch(() => {});
    }
  } catch {
    // The player has already been released by expo-video.
  }
}

// Native builds ship the MP4 as a bundled asset. The embedded audio and picture
// share one clock even during seeks and playback-rate changes.
export function useReel(source: number, rate: number, muted: boolean, tick: (ms: number) => void) {
  const latest = useRef(tick);
  latest.current = tick;
  const player = useVideoPlayer(source, (p) => {
    p.timeUpdateEventInterval = 0.03;
    p.preservesPitch = true;
    p.seekTolerance = { toleranceBefore: 0, toleranceAfter: 0 };
    p.muted = muted;
    p.playbackRate = rate;
  });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  useEffect(() => {
    player.playbackRate = rate;
  }, [player, rate]);
  useEffect(() => {
    const clock = player.addListener("timeUpdate", () => latest.current(player.currentTime * 1000));
    const end = player.addListener("playToEnd", () => latest.current(player.duration * 1000));
    return () => {
      clock.remove();
      end.remove();
    };
  }, [player]);
  const controls = useMemo(
    () => ({
      seek(ms: number) {
        quietly(() => {
          player.currentTime = ms / 1000;
        });
      },
      play() {
        quietly(() => player.play());
      },
      pause() {
        quietly(() => player.pause());
      },
    }),
    [player],
  );
  return {
    controls,
    playing: isPlaying,
    failed: status === "error",
    video: (
      <VideoView
        player={player}
        nativeControls={false}
        playsInline
        contentFit="contain"
        surfaceType="textureView"
        style={fill}
      />
    ),
  };
}
