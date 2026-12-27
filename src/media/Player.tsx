import { View } from "react-native";
import { useEffect, useMemo } from "react";
import { Asset } from "expo-asset";
import { clearPreloadedSource, preload as preloadAudio } from "expo-audio";
import Animated, { FadeIn } from "react-native-reanimated";
import type { Character, Episode, Phrase, Reaction } from "@/story/schema";
import { Art, color, fill, T } from "@/ui/kit";
import { Clip, useTrack } from "./playback";
import { sounds } from "./sounds";
import { clips } from "./clips";
import { remotePilotAsset } from "./remoteAssets";
import { motion } from "@/ui/theme";

export interface VoiceProvider {
  resolve(phrase: Phrase): number | { uri: string } | null;
}
const bundled: VoiceProvider = {
  resolve: (phrase) => {
    if (!phrase.audio) return null;
    const remote = remotePilotAsset("voice", phrase.audio);
    return remote ? { uri: remote } : (sounds[phrase.audio] ?? null);
  },
};
export function preload(ep: Episode) {
  const sources = [
    ...Object.values(ep.character.animations).map((key) => clips[key]),
    ...ep.scenes.map((s) => sounds[s.dialogue.audio ?? ""]),
  ];
  void Asset.loadAsync(sources.filter(Boolean)).catch(() => {
    /* The player retries per line. */
  });
}
export function useVoice(phrase: Phrase, autoplay = false, provider = bundled, prepare = false) {
  const source = useMemo(() => provider.resolve(phrase), [provider, phrase]);
  const audioSource = typeof source === "object" ? source?.uri : source;
  useEffect(() => {
    if (!prepare || !audioSource) return;
    let active = true;
    // Preload visible outcome words only; release the memory when the card leaves.
    void Promise.resolve(preloadAudio(audioSource)).then(() => {
      if (!active) return Promise.resolve(clearPreloadedSource(audioSource));
    }).catch(() => {});
    return () => {
      active = false;
      void Promise.resolve(clearPreloadedSource(audioSource)).catch(() => {});
    };
  }, [audioSource, prepare]);
  return useTrack(source, autoplay, prepare);
}
export function VoiceFeedback({ voice }: { voice: ReturnType<typeof useVoice> }) {
  if (!voice.available || (!voice.failed && !voice.loading && !voice.playing)) return null;
  return (
    <T accessibilityLiveRegion="polite" variant="meta" tint={color.muted}>
      {voice.failed ? "Audio couldn’t load. Try playing it again."
        : voice.loading ? "Loading audio…" : "Playing audio…"}
    </T>
  );
}
export function Stage({
  character,
  reaction,
  playing,
  slow,
}: {
  character: Character;
  reaction: Reaction;
  playing: boolean;
  slow: boolean;
}) {
  const states = character.animations;
  const key = playing ? (reaction.animation ?? states[reaction.emotion] ?? states.speaking) : states.idle;
  return (
    <View style={fill} pointerEvents="none">
      <Animated.View style={fill} entering={FadeIn.duration(motion.small)}>
        <Art name={character.portrait} />
      </Animated.View>
      {key && clips[key] && <Clip key={key} source={clips[key]} slow={playing && slow} />}
    </View>
  );
}
