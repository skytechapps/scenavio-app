import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator } from "react-native";
import { createAudioPlayer } from "expo-audio";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEvent } from "expo";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useIsFocused } from "@react-navigation/native";
import { color, fill, T } from "@/ui/kit";

// Only one pronunciation should play at a time, even across different cards.
let activeVoice: (() => void) | undefined;

export function useTrack(source: number | { uri: string } | null, autoplay: boolean, prepare = false) {
  const focused = useIsFocused();
  const asset = typeof source === "object" ? source?.uri : source;
  const track = useRef<{
    player: ReturnType<typeof createAudioPlayer>;
    subscription: { remove(): void };
  } | null>(null);
  const attempt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [slow, setSlow] = useState(false);
  const [failed, fail] = useState(false);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const pause = useCallback(() => {
    attempt.current++;
    clearTimeout(timer.current);
    timer.current = undefined;
    setLoading(false);
    setPlaying(false);
    fail(false);
    if (activeVoice === pause) activeVoice = undefined;
    track.current?.player.pause();
  }, []);
  const dispose = useCallback(() => {
    attempt.current++;
    clearTimeout(timer.current);
    timer.current = undefined;
    if (activeVoice === pause) activeVoice = undefined;
    const previous = track.current;
    track.current = null;
    if (!previous) return;
    previous.subscription.remove();
    previous.player.pause();
    previous.player.remove();
    previous.player.release();
  }, [pause]);
  const replay = useCallback((rate = 1) => {
    if (!asset || !focused) return;
    if (activeVoice && activeVoice !== pause) activeVoice();
    activeVoice = pause;
    const current = ++attempt.current;
    clearTimeout(timer.current);
    timer.current = undefined;
    fail(false);
    setSlow(rate !== 1);
    const error = () => {
      if (current !== attempt.current) return;
      dispose();
      setLoading(false);
      setPlaying(false);
      fail(true);
    };
    try {
      // Android prepares a source as soon as the player is created.
      const existingPlayer = !!track.current;
      if (!track.current) {
        const player = createAudioPlayer(asset, { updateInterval: 100 });
        const subscription = player.addListener("playbackStatusUpdate", status => {
          setPlaying(status.playing && !status.didJustFinish);
          if ((status.playing && !status.isBuffering) || status.didJustFinish) {
            clearTimeout(timer.current);
            timer.current = undefined;
            setLoading(false);
          }
          if (status.didJustFinish && activeVoice === pause) activeVoice = undefined;
        });
        track.current = { player, subscription };
      }
      const { player } = track.current;
      if (player.playing) player.pause();
      setLoading(true);
      timer.current = setTimeout(error, 8000);
      player.setPlaybackRate(rate, "high");
      // Android's isLoaded is false in STATE_ENDED, even though the clip is
      // available. Rewind an existing player before replaying it.
      if (existingPlayer || player.isLoaded) {
        void player.seekTo(0).then(() => {
          if (current === attempt.current) player.play();
        }).catch(error);
      } else {
        player.play();
      }
    } catch {
      error();
    }
  }, [asset, focused, dispose, pause]);
  useEffect(() => {
    fail(false);
    setLoading(false);
    setPlaying(false);
    if (autoplay) replay();
    return dispose;
  }, [autoplay, dispose, replay]);
  useEffect(() => {
    if (!prepare || autoplay || !asset || !focused || track.current) return;
    try {
      const player = createAudioPlayer(asset, { updateInterval: 100 });
      const subscription = player.addListener("playbackStatusUpdate", status => {
        setPlaying(status.playing && !status.didJustFinish);
        if ((status.playing && !status.isBuffering) || status.didJustFinish) {
          clearTimeout(timer.current);
          timer.current = undefined;
          setLoading(false);
        }
        if (status.didJustFinish && activeVoice === pause) activeVoice = undefined;
      });
      track.current = { player, subscription };
    } catch {
      // Preparation is best-effort; playback will retry on demand.
    }
  }, [asset, autoplay, focused, pause, prepare]);
  return { replay, slow, failed: !asset || failed, available: !!asset, loading, playing, pause };
}
export function Clip({ source, slow, loop = true }: { source: number; slow: boolean; loop?: boolean }) {
  const player = useVideoPlayer(source, (p) => {
    p.muted = true;
    p.loop = loop;
  });
  const focused = useIsFocused();
  const { status } = useEvent(player, "statusChange", { status: player.status });
  const opacity = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  useEffect(() => {
    player.playbackRate = slow ? 0.75 : 1;
    if (focused) player.play();
    else player.pause();
  }, [player, focused, slow]);
  if (status === "error")
    return (
      <T style={{ position: "absolute", top: 10, right: 15 }} size={12}>
        Still frame
      </T>
    );
  return (
    <>
      {status === "loading" && (
        <ActivityIndicator style={{ position: "absolute", right: 15, top: 15 }} color={color.accent} />
      )}
      <Animated.View style={[fill, style]}>
        <VideoView
          player={player}
          nativeControls={false}
          playsInline
          surfaceType="textureView"
          contentFit="cover"
          style={{ width: "100%", height: "100%" }}
          onFirstFrameRender={() => {
            opacity.value = withTiming(1, { duration: 120 });
          }}
        />
      </Animated.View>
    </>
  );
}
