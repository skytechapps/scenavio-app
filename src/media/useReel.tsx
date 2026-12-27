import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useMemo, useRef, useState } from "react";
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

// Bundled or remote MP4: embedded audio and picture share one playback clock.
export function useReel(source: number | string, rate: number, muted: boolean, tick: (ms: number) => void) {
  const [hasFrame, setHasFrame] = useState(false);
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
      retry(ms: number, resume: boolean) {
        quietly(async () => {
          await player.replaceAsync(source);
          player.currentTime = ms / 1000;
          if (resume) player.play();
        });
      },
    }),
    [player, source],
  );
  return {
    controls,
    playing: isPlaying,
    failed: status === "error",
    loading: status === "idle" || status === "loading",
    hasFrame,
    video: (
      <VideoView
        player={player}
        nativeControls={false}
        playsInline
        contentFit="contain"
        surfaceType="textureView"
        style={fill}
        onFirstFrameRender={() => setHasFrame(true)}
      />
    ),
  };
}
