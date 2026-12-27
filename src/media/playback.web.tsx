import { useCallback, useEffect, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { Asset } from "expo-asset";

// On the web, navigation during play() legitimately rejects its pending promise.
function play(media: HTMLMediaElement, failed: () => void) {
  void media.play().catch((err: DOMException) => {
    if (err.name !== "AbortError" && err.name !== "NotAllowedError") failed();
  });
}
export function useTrack(source: number | { uri: string } | null, autoplay: boolean) {
  const focused = useIsFocused();
  const uri = !source ? null : typeof source === "object" ? source.uri : Asset.fromModule(source).uri;
  const ref = useRef<HTMLAudioElement | null>(null);
  const attempt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [failed, fail] = useState(false);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const pause = useCallback(() => {
    attempt.current++;
    clearTimeout(timer.current);
    setLoading(false);
    ref.current?.pause();
  }, []);
  const dispose = useCallback(() => {
    attempt.current++;
    clearTimeout(timer.current);
    const audio = ref.current;
    ref.current = null;
    if (!audio) return;
    audio.onplaying = audio.onpause = audio.onended = audio.onerror = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }, []);
  const replay = useCallback((rate = 1) => {
    if (!uri || !focused) return;
    const current = ++attempt.current;
    const audio = ref.current ?? new Audio(uri);
    ref.current = audio;
    clearTimeout(timer.current);
    fail(false);
    setSlow(rate !== 1);
    setLoading(audio.paused);
    const error = () => {
      if (current !== attempt.current) return;
      dispose();
      setLoading(false);
      setPlaying(false);
      fail(true);
    };
    audio.onplaying = () => {
      clearTimeout(timer.current);
      setLoading(false);
      setPlaying(true);
    };
    audio.onpause = audio.onended = () => setPlaying(false);
    audio.onerror = error;
    if (audio.paused) timer.current = setTimeout(error, 8000);
    audio.currentTime = 0;
    audio.playbackRate = rate;
    void audio.play().catch((err: DOMException) => {
      if (err.name !== "AbortError") error();
    });
  }, [uri, focused, dispose]);
  useEffect(() => {
    fail(false);
    setLoading(false);
    setPlaying(false);
    if (autoplay) replay();
    return dispose;
  }, [autoplay, dispose, replay]);
  return { replay, slow, failed: !uri || failed, available: !!uri, loading, playing, pause };
}
export function Clip({ source, slow, loop = true }: { source: number; slow: boolean; loop?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const focused = useIsFocused();
  const [visible, show] = useState(false);
  useEffect(() => {
    const video = ref.current!;
    video.playbackRate = slow ? 0.75 : 1;
    if (focused) play(video, () => show(false));
    return () => video.pause();
  }, [focused, slow]);
  return (
    <video
      ref={ref}
      muted
      loop={loop}
      playsInline
      src={Asset.fromModule(source).uri}
      onPlaying={() => show(true)}
      onError={() => show(false)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        position: "absolute",
        opacity: visible ? 1 : 0,
        transition: "opacity 120ms",
      }}
    />
  );
}
