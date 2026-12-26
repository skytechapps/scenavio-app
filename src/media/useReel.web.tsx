import { Asset } from "expo-asset";
import { useEffect, useMemo, useRef, useState } from "react";

export function useReel(
  source: number,
  rate: number,
  muted: boolean,
  tick: (ms: number, seeked?: boolean) => void,
) {
  const ref = useRef<HTMLVideoElement>(null);
  const latest = useRef(tick);
  latest.current = tick;
  const [playing, setPlaying] = useState(false);
  const [failed, fail] = useState(false);
  const uri = Asset.fromModule(source).uri;
  useEffect(() => {
    const video = ref.current!;
    video.playbackRate = rate;
    video.preservesPitch = true;
  }, [rate]);
  useEffect(() => {
    const video = ref.current!;
    let frame = 0;
    const update = () => {
      if (video.paused) return;
      if (!video.seeking) latest.current(video.currentTime * 1000);
      frame = requestAnimationFrame(update);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const hide = () => {
      if (document.hidden) video.pause();
    };
    document.addEventListener("visibilitychange", hide);
    video.addEventListener("playing", start);
    if (!video.paused) start();
    return () => {
      document.removeEventListener("visibilitychange", hide);
      video.removeEventListener("playing", start);
      cancelAnimationFrame(frame);
      video.pause();
    };
  }, []);
  const controls = useMemo(
    () => ({
      seek(ms: number) {
        if (ref.current) ref.current.currentTime = ms / 1000;
      },
      play() {
        void ref.current?.play().catch((error: DOMException) => {
          if (!["AbortError", "NotAllowedError"].includes(error.name)) fail(true);
        });
      },
      pause() {
        ref.current?.pause();
      },
    }),
    [],
  );
  return {
    controls,
    playing,
    failed,
    video: (
      <video
        ref={ref}
        src={uri}
        playsInline
        muted={muted}
        preload="auto"
        onPlaying={() => setPlaying(true)}
        onSeeked={(e) => latest.current(e.currentTarget.currentTime * 1000, true)}
        onPause={() => setPlaying(false)}
        onEnded={(e) => latest.current(e.currentTarget.duration * 1000)}
        onError={() => fail(true)}
        style={{ position: "absolute", width: "100%", height: "100%", objectFit: "contain" }}
      />
    ),
  };
}
