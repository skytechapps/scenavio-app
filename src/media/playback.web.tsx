import { useEffect, useRef, useState } from "react";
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
  const [failed, fail] = useState(!uri);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!uri) return;
    const audio = new Audio(uri);
    ref.current = audio;
    audio.onplaying = () => setPlaying(true);
    audio.onpause = audio.onended = () => setPlaying(false);
    audio.onerror = () => fail(true);
    if (focused && autoplay) play(audio, () => fail(true));
    return () => {
      audio.onplaying = audio.onpause = audio.onended = audio.onerror = null;
      audio.pause();
      setPlaying(false);
      ref.current = null;
    };
  }, [uri, focused, autoplay]);
  function replay(rate = 1) {
    const audio = ref.current;
    if (!audio) return;
    setSlow(rate !== 1);
    audio.currentTime = 0;
    audio.playbackRate = rate;
    play(audio, () => fail(true));
  }
  return { replay, slow, failed, playing, pause: () => ref.current?.pause() };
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
