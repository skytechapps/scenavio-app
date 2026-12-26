import { memo, useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { AudioLines, Bookmark, LocateFixed, RotateCcw } from "lucide-react-native";
import { glossary } from "@/content/pack";
import { usePlayer } from "@/player/store";
import type { Character, Word } from "@/story/schema";
import type { Turn } from "@/story/timeline";
import { Art, color, fill, Hit, row, T, useLayout } from "./kit";

export function time(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

type Props = {
  turns: Turn[];
  cast: Character[];
  index: number;
  active: number;
  replay: (index: number) => void;
  inspect: (word: Word) => void;
};

function Line({
  turn,
  speaker,
  selected,
  active,
  replay,
  inspect,
}: {
  turn: Turn;
  speaker: Character;
  selected: boolean;
  active: number;
  replay: () => void;
  inspect: Props["inspect"];
}) {
  const { phone } = useLayout();
  const { translations, assistance, words, update } = usePlayer();
  const { dialogue, id } = turn.scene;
  const ids = turn.scene.words;
  const saved = ids.every((id) => words.includes(id));
  let offset = 0;
  const pieces = turn.timing.segments.map(({ word: id }) => {
    const word = glossary.get(id)!;
    const pos = dialogue.text.indexOf(word.text, offset);
    const leading = dialogue.text.slice(offset, pos);
    offset = pos + word.text.length;
    return { word, leading };
  });
  return (
    <View
      style={{
        paddingHorizontal: phone ? 13 : 20,
        paddingVertical: 11,
        borderRadius: 18,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: selected ? color.accent : color.line,
        backgroundColor: color.panel,
      }}
    >
      {selected && (
        <Animated.View
          entering={FadeIn.duration(180)}
          pointerEvents="none"
          style={[fill, { backgroundColor: color.selected }]}
        />
      )}
      <Pressable onPress={replay} accessibilityLabel={`Play line: ${dialogue.text}`} style={fill} />
      <View style={[row, { gap: 10 }]}>
        <Hit
          label={`Seek to ${dialogue.text}`}
          onPress={replay}
          style={[row, { gap: 10, flex: 1, minHeight: 40 }]}
        >
          <View
            style={{
              height: 36,
              width: 36,
              borderRadius: 18,
              overflow: "hidden",
              backgroundColor: color.line,
            }}
          >
            <Art name={speaker.portrait} />
          </View>
          <T weight="bold" size={15} tint={selected ? color.accent : color.white}>
            {speaker.name}
          </T>
          <T size={12} tint={color.muted}>
            {time(turn.from)}
          </T>
          {selected && <AudioLines size={17} color={color.accent} />}
        </Hit>
        <Hit label={`Replay ${dialogue.text}`} onPress={replay} style={{ padding: 10 }}>
          <RotateCcw size={18} color={color.muted} />
        </Hit>
        <Hit
          label={`${saved ? "Unsave" : "Save"} vocabulary: ${dialogue.text}`}
          active={saved}
          style={{ padding: 10 }}
          onPress={() =>
            update({
              words: saved ? words.filter((word) => !ids.includes(word)) : [...new Set([...ids, ...words])],
            })
          }
        >
          <Bookmark
            size={19}
            color={saved ? color.accent : color.muted}
            fill={saved ? color.accent : color.transparent}
          />
        </Hit>
      </View>
      <View
        style={[row, { flexWrap: "wrap", columnGap: 8, rowGap: 6, marginTop: 6, alignItems: "flex-start" }]}
        pointerEvents="box-none"
      >
        {pieces.map(({ word, leading }, i) => {
          const live = selected && active === i;
          const suffix = i === pieces.length - 1 ? dialogue.text.slice(offset) : "";
          return (
            <Hit
              key={`${id}-${i}`}
              label={`Explore ${word.text}`}
              onPress={() => inspect(word)}
              style={{
                gap: 3,
                borderRadius: 8,
                maxWidth: "100%",
                paddingHorizontal: 4,
                paddingVertical: 4,
                backgroundColor: live ? color.selected : color.transparent,
                alignItems: "flex-start",
              }}
            >
              <T
                weight="bold"
                size={phone ? 21 : 24}
                tint={live ? color.accent : color.text}
                style={{
                  letterSpacing: 0,
                  // Only verified word intervals set `active`; untimed dialogue stays sentence-highlighted.
                  transform: [{ scale: live ? 1.08 : 1 }],
                  borderBottomWidth: 1.5,
                  borderBottomColor: live || selected ? color.accent : color.track,
                  paddingBottom: 3,
                }}
              >
                {leading}
                {word.text}
                {suffix}
              </T>
              {assistance.meanings && (
                <T size={12} tint={color.muted}>
                  {word.meaning}
                </T>
              )}
            </Hit>
          );
        })}
      </View>
      <Hit
        onPress={replay}
        label={`Replay sentence ${time(turn.from)}`}
        style={{ gap: 4, paddingHorizontal: 4, paddingTop: 6, paddingBottom: 3 }}
      >
        {assistance.reading && dialogue.reading && (
          <T size={14} tint={color.muted}>
            {dialogue.reading}
          </T>
        )}
        {translations && (
          <T size={16} weight="semi">
            {dialogue.translations?.en ?? dialogue.meaning}
          </T>
        )}
      </Hit>
    </View>
  );
}

export const Transcript = memo(function Transcript({ turns, cast, index, active, replay, inspect }: Props) {
  const [follow, setFollow] = useState(true);
  const list = useRef<ScrollView>(null);
  const offsets = useRef<number[]>([]);
  const { translations, assistance } = usePlayer();
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const node = list.current?.getScrollableNode() as HTMLElement | undefined;
    const detach = () => setFollow(false);
    node?.addEventListener("wheel", detach, { passive: true });
    node?.addEventListener("touchmove", detach, { passive: true });
    return () => {
      node?.removeEventListener("wheel", detach);
      node?.removeEventListener("touchmove", detach);
    };
  }, []);
  useEffect(() => {
    if (!follow) return;
    const frame = requestAnimationFrame(() =>
      list.current?.scrollTo({ y: Math.max(0, (offsets.current[index] ?? 0) - 4), animated: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [follow, index, height, translations, assistance.reading, assistance.meanings]);
  return (
    <View style={{ flex: 1, minHeight: 0, paddingHorizontal: 12 }}>
      <View style={[row, { gap: 9, minHeight: 46 }]}>
        <T weight="bold" size={16}>
          Transcript
        </T>
        <T size={13} tint={color.muted}>
          {index + 1} / {turns.length}
        </T>
        <Hit
          onPress={() => setFollow(!follow)}
          label={follow ? "Stop following" : "Resume following"}
          style={[row, { gap: 6, marginLeft: "auto", paddingVertical: 10 }]}
        >
          <LocateFixed size={16} color={follow ? color.muted : color.accent} />
          <T size={13} weight="semi" tint={follow ? color.muted : color.accent}>
            {follow ? "Following" : "Resume following"}
          </T>
        </Hit>
      </View>
      <ScrollView
        ref={list}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        onScrollBeginDrag={() => setFollow(false)}
        contentContainerStyle={{ gap: 10, paddingBottom: Math.max(24, height - 180) }}
        showsVerticalScrollIndicator={false}
      >
        {turns.map((turn, i) => (
          <View
            key={turn.scene.id}
            onLayout={(event) => {
              offsets.current[i] = event.nativeEvent.layout.y;
            }}
          >
            <Line
              turn={turn}
              speaker={cast.find((c) => c.id === turn.timing.speaker)!}
              selected={index === i}
              active={active}
              replay={() => replay(i)}
              inspect={inspect}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
});
