import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Platform, Pressable, ScrollView, View, type TextStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  Clapperboard,
  Maximize,
  MessageCircle,
  Minimize,
  Pause,
  Play,
  Repeat1,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from "lucide-react-native";
import { finish } from "@/player/progress";
import { catalog } from "@/content/catalog";
import { useVoice } from "@/media/Player";
import { useConversation } from "@/player/useConversation";
import { toggle, usePlayer } from "@/player/store";
import type { Episode } from "@/story/schema";
import { nextInSeries } from "@/story/sequence";
import { Button, center, color, fill, Hit, row, T, useLayout } from "./kit";
import { LearningSheet, type Sheet } from "./LearningSheet";
import { time, Transcript } from "./Transcript";

type Player = ReturnType<typeof useConversation>;
type Tab = "Watch" | "Practice" | "Vocabulary";
const modes: [Tab, LucideIcon][] = [
  ["Watch", Clapperboard],
  ["Practice", MessageCircle],
  ["Vocabulary", BookOpen],
];

function PracticeLine({ player: p }: { player: Player }) {
  const voice = useVoice(p.turn.scene.dialogue);
  return (
    <View style={[row, { gap: 8, flexWrap: "wrap", paddingHorizontal: 12, paddingVertical: 8 }]}>
      <T style={{ flex: 1 }} size={13} tint={color.muted}>Your turn: say the line aloud.</T>
      {!voice.failed && <Hit label="Hear original line" onPress={() => voice.replay()} style={{ padding: 8 }}>
        <Volume2 size={19} color={color.accent} />
      </Hit>}
      <Button text="Continue" onPress={p.toggle} />
    </View>
  );
}

function LessonWords({ ep, inspect }: { ep: Episode; inspect: (word: Episode["vocabulary"][number]) => void }) {
  const { words, update } = usePlayer();
  return (
    <ScrollView contentContainerStyle={{ padding: 12, gap: 8, paddingBottom: 28 }}>
      <T size={17} weight="bold">Words in this lesson</T>
      {ep.vocabulary.map((word) => {
        const saved = words.includes(word.id);
        return (
          <View key={word.id} style={[row, { backgroundColor: color.panel, borderRadius: 14, padding: 12, gap: 8 }]}>
            <Hit label={`Explore ${word.text}`} onPress={() => inspect(word)} style={{ flex: 1, gap: 3 }}>
              <T size={19} weight="bold">{word.text}</T>
              <T size={13} tint={color.muted}>{word.reading}</T>
              <T size={14}>{word.meaning}</T>
            </Hit>
            <Hit label={`${saved ? "Unsave" : "Save"} word ${word.text}`}
              onPress={() => update({ words: toggle(words, word.id) })} style={{ padding: 10 }}>
              <Bookmark size={20} color={saved ? color.accent : color.muted} fill={saved ? color.accent : color.transparent} />
            </Hit>
          </View>
        );
      })}
    </ScrollView>
  );
}

function Icon({
  icon: Icon,
  label,
  onPress,
  active = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Hit label={label} onPress={onPress} active={active} style={[center, { height: 42, width: 38 }]}>
      <Icon size={20} color={active ? color.accent : color.text} />
    </Hit>
  );
}

function Scrubber({ player: p }: { player: Player }) {
  const [width, setWidth] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const resume = useRef(false);
  const position = preview ?? (p.stop === "complete" ? p.duration : p.position);
  const value = Math.max(0, Math.min(1, position / p.duration));
  const at = (x: number) => Math.min(1, Math.max(0, x / Math.max(width, 1))) * p.duration;
  return (
    <View style={[row, { gap: 10, paddingHorizontal: 13 }]}>
      <T size={12} weight="bold">
        {time(position)}
      </T>
      <View
        style={{ flex: 1, height: 28, justifyContent: "center" }}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Conversation timeline"
        accessibilityValue={{ min: 0, max: p.duration, now: Math.round(position), text: time(position) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) =>
          p.seek(position + (e.nativeEvent.actionName === "increment" ? 1000 : -1000))
        }
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => {
          resume.current = p.playing;
          p.pause();
          setPreview(at(e.nativeEvent.locationX));
        }}
        onResponderMove={(e) => setPreview(at(e.nativeEvent.locationX))}
        onResponderRelease={(e) => {
          setPreview(null);
          p.seek(at(e.nativeEvent.locationX), resume.current);
        }}
        onResponderTerminate={() => setPreview(null)}
      >
        <View pointerEvents="none" style={{ backgroundColor: color.track, height: 4, borderRadius: 2 }}>
          <View
            style={{ backgroundColor: color.accent, height: 4, borderRadius: 2, width: `${100 * value}%` }}
          />
          {p.turns.slice(1).map((t) => (
            <View
              key={t.scene.id}
              style={{
                position: "absolute",
                backgroundColor: color.bg,
                left: `${(100 * t.from) / p.duration}%`,
                width: 2,
                height: 4,
              }}
            />
          ))}
          <View
            style={{
              position: "absolute",
              top: -4,
              left: `${value * 100}%`,
              marginLeft: -6,
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: color.accent,
            }}
          />
        </View>
      </View>
      <T size={12} tint={color.muted}>
        {time(p.duration)}
      </T>
    </View>
  );
}

function Controls({
  player: p,
  speed,
  full,
  expand,
}: {
  player: Player;
  speed: () => void;
  full: boolean;
  expand: () => void;
}) {
  const { voice, assistance, update } = usePlayer();
  const { width } = useLayout();
  return (
    <View
      style={{
        backgroundColor: color.panel,
        paddingBottom: 5,
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
      }}
    >
      <Scrubber player={p} />
      <View style={[row, { justifyContent: "space-evenly", paddingHorizontal: width < 360 ? 0 : 6 }]}>
        <Icon label="Replay conversation" icon={RotateCcw} onPress={p.restart} />
        <Icon label="Previous dialogue" icon={SkipBack} onPress={() => p.replay(p.index - 1)} />
        <Hit
          primary
          label={p.playing ? "Pause" : p.stop === "decide" ? "Replay question" : p.stop === "hold" || p.stop === "practice" ? "Continue" : "Play video"}
          onPress={p.toggle}
          style={[center, { height: 41, width: 41, borderRadius: 21, backgroundColor: color.accent }]}
        >
          {p.stop === "decide" ? (
            <RotateCcw size={20} color={color.onPrimary} />
          ) : p.playing ? (
            <Pause size={20} fill={color.onPrimary} color={color.onPrimary} />
          ) : (
            <Play size={20} fill={color.onPrimary} color={color.onPrimary} />
          )}
        </Hit>
        <Icon label="Next dialogue" icon={SkipForward} onPress={p.next} />
        <Icon
          label={p.loop ? "Stop repeating" : "Repeat sentence"}
          active={p.loop}
          icon={Repeat1}
          onPress={p.repeat}
        />
        <Hit label="Playback speed" onPress={speed} style={[center, { height: 40, minWidth: 44 }]}>
          <T size={14} weight="heavy" tint={assistance.rate === 1 ? color.text : color.accent}>
            {assistance.rate}×
          </T>
        </Hit>
        <Icon
          label={voice ? "Mute" : "Unmute"}
          icon={voice ? Volume2 : VolumeX}
          onPress={() => update({ voice: !voice })}
        />
        <Icon
          label={full ? "Exit fullscreen" : "Fullscreen"}
          icon={full ? Minimize : Maximize}
          onPress={expand}
        />
      </View>
    </View>
  );
}

function Decision({ player: p }: { player: Player }) {
  const { translations, assistance } = usePlayer();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
      <T size={12} weight="bold" tint={color.accent}>PAUSED · CHOOSE A RESPONSE TO CONTINUE</T>
      <T size={18} weight="bold">
        {p.turn.timing.prompt}
      </T>
      {p.turn.choices.map((choice) => (
        <Hit
          key={choice.id}
          label={choice.text}
          onPress={() => p.choose(choice.id)}
          style={[
            row,
            {
              backgroundColor: color.panel,
              borderRadius: 16,
              padding: 15,
              borderWidth: 1,
              borderColor: color.accent,
            },
          ]}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <T size={19} weight="bold">
              {choice.native || choice.text}
            </T>
            {choice.reading && assistance.reading && (
              <T tint={color.muted} size={13}>
                {choice.reading}
              </T>
            )}
            {choice.native && translations && <T>{choice.translation || choice.text}</T>}
          </View>
          <ArrowRight color={color.accent} size={22} />
        </Hit>
      ))}
    </ScrollView>
  );
}

export function ConversationPlayer({ ep }: { ep: Episode }) {
  const p = useConversation(ep);
  const { height, width, phone } = useLayout();
  const { translations, assistance } = usePlayer();
  const [sheet, open] = useState<Sheet | null>(null);
  const [tab, setTab] = useState<Tab>("Watch");
  const [full, setFull] = useState(false);
  const compact = height < 600;
  const landscape = width > height && height < 540;
  const reel = ep.conversation!;
  const nextEpisode = nextInSeries(catalog, ep);
  const line = p.turn.scene.dialogue;
  const reading = assistance.reading && !p.failed && line.reading !== line.text ? line.reading : undefined;
  const smallCaptions = !full && (phone || landscape);
  const captionStyle: TextStyle = {
    letterSpacing: 0,
    textAlign: smallCaptions ? "left" : "center",
    textShadowColor: color.textOverlay,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  };
  const deciding = p.stop === "decide";
  const maxWidth = Math.min(width, Math.max(540, Math.min(940, height * 0.82)));
  function expand() {
    if (Platform.OS === "web") {
      if (document.fullscreenElement) void document.exitFullscreen();
      else if (!full) void document.documentElement.requestFullscreen?.().catch(() => {});
    }
    setFull(!full);
  }
  useEffect(() => {
    if (Platform.OS === "web") {
      const change = () => setFull(!!document.fullscreenElement);
      document.addEventListener("fullscreenchange", change);
      return () => {
        document.removeEventListener("fullscreenchange", change);
        if (document.fullscreenElement) void document.exitFullscreen();
      };
    }
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (full) setFull(false);
      return full;
    });
    return () => sub.remove();
  }, [full && Platform.OS !== "web"]);
  function leave() {
    p.pause();
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/world", params: { id: ep.world } });
  }
  const pause = p.pause;
  const openSheet = useCallback(
    (value: Sheet) => {
      if (value !== "speed") pause();
      open(value);
    },
    [pause],
  );
  const latestReplay = useRef(p.replay);
  latestReplay.current = p.replay;
  const replay = useCallback((i: number) => latestReplay.current(i), []);
  const maxHeight = (height - (compact ? 170 : 182)) * (compact ? 0.48 : 0.59);
  const videoHeight = Math.min((maxWidth * 9) / 16, maxHeight);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: full ? color.textOverlay : color.bg }}>
      <StatusBar hidden={full} />
      <View
        style={{
          flex: 1,
          width: "100%",
          alignSelf: "center",
          maxWidth: full || landscape ? undefined : maxWidth,
        }}
      >
        <View style={{ display: full ? "none" : "flex" }}>
          <View style={[row, { gap: 8, paddingHorizontal: 8, height: compact ? 42 : 54 }]}>
            <Icon label="Leave episode" icon={X} onPress={leave} />
            <T
              weight="heavy"
              numberOfLines={1}
              size={phone ? 16 : 20}
              style={{ flex: 1, textAlign: "center" }}
            >
              {ep.title}
            </T>
            <Icon label="Learning settings" icon={SlidersHorizontal} onPress={() => openSheet("settings")} />
          </View>
          <View
            style={[
              row,
              {
                backgroundColor: color.panel,
                marginHorizontal: 12,
                padding: 3,
                borderRadius: 14,
                marginBottom: compact ? 4 : 10,
              },
            ]}
          >
            {modes.map(([name, Glyph]) => {
              const selected = tab === name;
              return (
                <Hit
                  label={name}
                  active={selected}
                  key={name}
                  onPress={() => {
                    setTab(name);
                    if (name !== "Practice") p.practice(null);
                    if (name === "Vocabulary" || name === "Practice") p.pause();
                  }}
                  style={[
                    row,
                    center,
                    {
                      flex: 1,
                      gap: 7,
                      height: compact ? 31 : 37,
                      borderRadius: 11,
                      backgroundColor: selected ? color.selected : color.transparent,
                    },
                  ]}
                >
                  <Glyph size={17} color={selected ? color.accent : color.muted} />
                  <T weight="bold" size={14} tint={selected ? color.accent : color.muted}>
                    {name}
                  </T>
                </Hit>
              );
            })}
          </View>
        </View>
        {!full && tab === "Practice" && (
          <View style={[row, { gap: 6, paddingHorizontal: 12, paddingBottom: 8, flexWrap: "wrap" }]}>
            <T size={13} tint={color.muted}>Choose your character:</T>
            {reel.cast.map((actor) => (
              <Hit key={actor.id} label={`Practice as ${actor.name}`} active={p.practiceActor === actor.id}
                onPress={() => p.practice(actor.id)}
                style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12,
                  backgroundColor: p.practiceActor === actor.id ? color.accent : color.panel }}>
                <T size={13} weight="bold" tint={p.practiceActor === actor.id ? color.onPrimary : color.text}>{actor.name}</T>
              </Hit>
            ))}
          </View>
        )}
        <View style={{ flex: 1, flexDirection: landscape && !full ? "row" : "column" }}>
          <View style={full ? { flex: 1 } : landscape ? { width: "50%" } : {}}>
            <View
              style={{
                backgroundColor: color.bg,
                height: full || landscape ? undefined : videoHeight,
                flex: full || landscape ? 1 : undefined,
                overflow: "hidden",
                borderTopLeftRadius: phone || full ? 0 : 16,
                borderTopRightRadius: phone || full ? 0 : 16,
              }}
            >
              {p.video}
              <Pressable style={fill} onPress={p.toggle} accessibilityLabel="Toggle playback" />
              {!p.playing && !p.stop && !p.failed && (
                <View pointerEvents="none" style={[fill, center]}>
                  <View
                    style={[
                      center,
                      { height: 53, width: 53, borderRadius: 27, backgroundColor: color.overlayMid },
                    ]}
                  >
                    <Play size={25} color={color.text} fill={color.text} />
                  </View>
                </View>
              )}
              <LinearGradient
                pointerEvents="none"
                colors={[color.transparent, color.overlayMid, color.overlay]}
                locations={[0, 0.4, 1]}
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  alignItems: smallCaptions ? "flex-start" : "center",
                  paddingTop: 20,
                  paddingBottom: 9,
                  paddingHorizontal: 14,
                  gap: 2,
                }}
              >
                <T style={captionStyle} size={full ? 26 : smallCaptions ? 17 : 23} weight="bold">
                  {p.failed ? "Video unavailable" : line.text}
                </T>
                {reading && (
                  <T
                    style={captionStyle}
                    weight="bold"
                    size={full ? 22 : smallCaptions ? 16 : 19}
                    tint={color.text}
                  >
                    {reading}
                  </T>
                )}
                {translations && !p.failed && (
                  <T style={captionStyle} weight="semi" size={full ? 18 : smallCaptions ? 13 : 15}>
                    {line.translations?.en ?? line.meaning}
                  </T>
                )}
              </LinearGradient>
            </View>
            <Controls player={p} full={full} expand={expand} speed={() => openSheet("speed")} />
            {tab === "Practice" && p.stop === "practice" && <PracticeLine player={p} />}
          </View>
          <View
            style={{
              display: full && !deciding && p.stop !== "complete" ? "none" : "flex",
              flex: full ? undefined : 1,
              maxHeight: full ? height * 0.47 : undefined,
              minHeight: 0,
            }}
          >
            {deciding && <Decision player={p} />}
            {p.stop === "complete" && (
              <View
                style={[
                  row,
                  { paddingHorizontal: 12, gap: 10, justifyContent: "space-between", paddingTop: 8 },
                ]}
              >
                <Button secondary text="Replay" icon={RotateCcw} onPress={p.restart} />
                <Button
                  text="See outcome"
                  icon={Check}
                  onPress={() => {
                    if (finish(ep, p.turn.run)) router.replace("/results");
                  }}
                />
              </View>
            )}
            <View style={{ flex: 1, minHeight: 0, display: full || deciding ? "none" : "flex" }}>
              {tab === "Vocabulary" ? <LessonWords ep={ep} inspect={openSheet} /> : <Transcript
                turns={p.turns}
                cast={reel.cast}
                index={p.index}
                active={p.active}
                replay={replay}
                inspect={openSheet}
              />}
            </View>
            {!full && !deciding && nextEpisode && (
              <Hit
                label={`Next episode: ${nextEpisode.title}`}
                onPress={() => {
                  p.pause();
                  router.replace({ pathname: "/play", params: { id: nextEpisode.id } });
                }}
                style={[row, { gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: color.panel }]}
              >
                <View style={{ flex: 1 }}>
                  <T size={11} weight="bold" tint={color.muted}>NEXT EPISODE</T>
                  <T size={14} weight="bold" numberOfLines={1}>{nextEpisode.title}</T>
                </View>
                <ArrowRight size={20} color={color.accent} />
              </Hit>
            )}
          </View>
        </View>
      </View>
      {sheet !== null && <LearningSheet ep={ep} sheet={sheet} close={() => open(null)} />}
    </SafeAreaView>
  );
}
