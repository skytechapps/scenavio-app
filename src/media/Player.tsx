import { View } from "react-native";
import { Asset } from "expo-asset";
import Animated, { FadeIn } from "react-native-reanimated";
import type { Character, Episode, Phrase, Reaction } from "@/story/schema";
import { Art, fill } from "@/ui/kit";
import { Clip, useTrack } from "./playback";
import { sounds } from "./sounds";
import { clips } from "./clips";

export interface VoiceProvider {
  resolve(phrase: Phrase): number | { uri: string } | null;
}
const bundled: VoiceProvider = {
  resolve: (phrase) => (phrase.audio ? (sounds[phrase.audio] ?? null) : null),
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
export function useVoice(phrase: Phrase, autoplay = false, provider = bundled) {
  return useTrack(provider.resolve(phrase), autoplay);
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
      <Animated.View style={fill} entering={FadeIn.duration(260)}>
        <Art name={character.portrait} />
      </Animated.View>
      {key && clips[key] && <Clip key={key} source={clips[key]} slow={playing && slow} />}
    </View>
  );
}
