import { memo, useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { AudioLines, Bookmark, LocateFixed, RotateCcw } from "lucide-react-native";
import { glossary } from "@/content/pack";
import { usePlayer } from "@/player/store";
import type { Character, Word } from "@/story/schema";
import type { Turn } from "@/story/timeline";
import { Art, center, color, fill, Hit, row, T } from "./kit";
import { icon, radius, size, space } from "./theme";
import { useMotionPreference } from "./Motion";

export function time(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

type Props = {
  turns: Turn[];
  cast: Character[];
  showPortraits: boolean;
  index: number;
  active: number;
  replay: (index: number) => void;
  inspect: (word: Word) => void;
  footer: React.ReactElement | null;
};

const Line = memo(function Line({
  turn,
  speaker,
  showPortrait,
  selected,
  active,
  replay,
  index,
  inspect,
}: {
  turn: Turn;
  speaker: Character;
  showPortrait: boolean;
  selected: boolean;
  active: number;
  replay: Props["replay"];
  index: number;
  inspect: Props["inspect"];
}) {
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
        paddingHorizontal: space.sm, paddingVertical: space.xs,
        borderRadius: radius.small,
        overflow: "hidden",
        borderLeftWidth: 3, borderColor: selected ? color.accent : color.line,
        backgroundColor: selected ? color.selected : color.panel,
      }}
    >
      <Pressable accessible={false} tabIndex={-1} onPress={() => replay(index)} style={fill} />
      <View style={[row, { gap: space.micro }]}>
        <Hit
          label={`Seek to ${dialogue.text}`}
          onPress={() => replay(index)}
          style={[row, { gap: space.xs, flex: 1, flexWrap: "wrap" }]}
        >
          <View
            style={{
              height: size.portrait, width: size.portrait, borderRadius: radius.pill,
              overflow: "hidden",
              backgroundColor: color.line,
            }}
          >
            {showPortrait && <Art name={speaker.portrait} />}
          </View>
          <T variant="button" style={{ flexShrink: 1 }} tint={selected ? color.accent : color.white}>
            {speaker.name}
          </T>
          <T size={12} tint={color.muted}>
            {time(turn.from)}
          </T>
          <View style={{ width: icon.small }}>{selected && <AudioLines size={icon.small} color={color.accent} />}</View>
        </Hit>
        <Hit label={`Replay ${dialogue.text}`} onPress={() => replay(index)} style={center}>
          <RotateCcw size={18} color={color.muted} />
        </Hit>
        <Hit
          label={`${saved ? "Unsave" : "Save"} vocabulary: ${dialogue.text}`}
          active={saved}
          style={center}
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
        style={[row, { flexWrap: "wrap", columnGap: space.xs, rowGap: space.micro, alignItems: "flex-start" }]}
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
                gap: space.micro, borderRadius: radius.small, justifyContent: "center",
                maxWidth: "100%",
                paddingHorizontal: 4,
                paddingVertical: 4,
                backgroundColor: live ? color.selected : color.transparent,
                alignItems: "flex-start",
              }}
            >
              <T
                variant="native"
                tint={live ? color.accent : color.text}
                style={{
                  letterSpacing: 0,
                  // Only verified word intervals set `active`; untimed dialogue stays sentence-highlighted.
                  textDecorationLine: live ? "underline" : "none",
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
      {(assistance.reading && dialogue.reading || translations) && <Hit
        onPress={() => replay(index)}
        label={`Replay sentence ${time(turn.from)}`}
        style={{ gap: space.micro, paddingHorizontal: space.micro, justifyContent: "center" }}
      >
        {assistance.reading && dialogue.reading && (
          <T variant="reading" tint={color.muted}>
            {dialogue.reading}
          </T>
        )}
        {translations && (
          <T variant="secondary">
            {dialogue.translations?.en ?? dialogue.meaning}
          </T>
        )}
      </Hit>}
    </View>
  );
});

export const Transcript = memo(function Transcript({ turns, cast, showPortraits, index, active, replay, inspect, footer }: Props) {
  const [follow, setFollow] = useState(true);
  const reduced = useMotionPreference();
  const list = useRef<ScrollView>(null);
  const offsets = useRef<number[]>([]);
  const { translations, assistance } = usePlayer();
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const node = list.current?.getScrollableNode() as HTMLElement | undefined;
    const detach = () => setFollow(false);
    const keyboard = (e: KeyboardEvent) => { if (["ArrowDown","ArrowUp","PageDown","PageUp","Home","End"].includes(e.key)) detach(); };
    node?.addEventListener("wheel", detach, { passive: true });
    node?.addEventListener("touchmove", detach, { passive: true });
    node?.addEventListener("keydown", keyboard);
    return () => {
      node?.removeEventListener("wheel", detach);
      node?.removeEventListener("touchmove", detach);
      node?.removeEventListener("keydown", keyboard);
    };
  }, []);
  useEffect(() => {
    if (!follow) return;
    const frame = requestAnimationFrame(() =>
      list.current?.scrollTo({ y: Math.max(0, (offsets.current[index] ?? 0) - space.micro), animated: !reduced }),
    );
    return () => cancelAnimationFrame(frame);
  }, [follow, index, height, translations, assistance.reading, assistance.meanings, reduced]);
  return (
    <View style={{ flex: 1, minHeight: 0, paddingHorizontal: space.xs }}>
      <View style={[row, { gap: space.xs, minHeight: size.target, flexWrap: "wrap" }]}>
        <T weight="bold" size={16}>
          Transcript
        </T>
        <T size={13} tint={color.muted}>
          {index + 1} / {turns.length}
        </T>
        <Hit
          onPress={() => setFollow(!follow)}
          label={follow ? "Stop following" : "Resume following"}
          active={follow} style={[row, { gap: space.micro, marginLeft: "auto" }]}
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
        contentContainerStyle={{ gap: space.xs, paddingBottom: space.sm }}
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
              showPortrait={showPortraits}
              selected={index === i}
              active={index === i ? active : -1}
              index={i}
              replay={replay}
              inspect={inspect}
            />
          </View>
        ))}
        {footer}
      </ScrollView>
    </View>
  );
});
