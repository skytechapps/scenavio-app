import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEvent } from "expo";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useIsFocused } from "@react-navigation/native";
import { color, fill, T } from "@/ui/kit";

export function useTrack(source: number | { uri: string } | null, autoplay: boolean) {
  const player = useAudioPlayer(source, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  const focused = useIsFocused();
  const [slow, setSlow] = useState(false);
  const [failed, fail] = useState(!source);
  function replay(rate = 1) {
    if (!source) return;
    setSlow(rate !== 1);
    player.setPlaybackRate(rate, "high");
    player
      .seekTo(0)
      .then(() => player.play())
      .catch(() => fail(true));
  }
  useEffect(() => {
    if (!source) return;
    const timeout = setTimeout(() => {
      if (!player.isLoaded) fail(true);
    }, 8000);
    return () => clearTimeout(timeout);
  }, [player, source]);
  useEffect(() => {
    if (!focused || !autoplay) player.pause();
    else if (source && status.isLoaded) player.play();
  }, [player, focused, autoplay, status.isLoaded, source]);
  return { replay, slow, failed, playing: status.playing, pause: () => player.pause() };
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
