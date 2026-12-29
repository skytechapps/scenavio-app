import { useCallback, useEffect, useRef, useState } from "react";
import { Animated as RNAnimated, BackHandler, FlatList, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  Clapperboard,
  Maximize,
  MessageCircle,
  Minimize,
  Ellipsis,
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
import { useConversation } from "@/player/useConversation";
import { toggle, usePlayer } from "@/player/store";
import type { Episode } from "@/story/schema";
import { nextInSeries } from "@/story/sequence";
import { Bone, Button, center, color, fill, Hit, row, T, useLayout } from "./kit";
import { LearningSheet, type Sheet } from "./LearningSheet";
import { useMotionPreference } from "./Motion";
import { PracticeLine } from "./PracticeLine";
import { Vio } from "./Vio";
import { time, Transcript } from "./Transcript";
import { icon, layout, radius, size, space, surface, type } from "./theme";

type Player = ReturnType<typeof useConversation>;
type Tab = "Watch" | "Practice" | "Vocabulary";
const modes: [Tab, LucideIcon][] = [
  ["Watch", Clapperboard],
  ["Practice", MessageCircle],
  ["Vocabulary", BookOpen],
];

export function PlayerLoading({ ep }: { ep: Episode }) {
  const { width, height } = useLayout();
  const split = width >= layout.tablet || (width > height && width >= 540);
  const body = Math.min(width, layout.content);
  const media = split ? Math.floor((body - space.md) * 0.55) : body;
  const mediaHeight = Math.min(media / size.artwork, height * (split ? 0.55 : 0.29));
  return <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
    <View style={{ flex: 1, width: body, alignSelf: "center", gap: space.xs }}>
      <View style={[row, { minHeight: size.header, gap: space.xs, paddingHorizontal: space.micro }]}>
        <Icon label="Leave episode" icon={X} onPress={() => router.canGoBack() ? router.back() : router.replace("/explore")} />
        <T variant="card" style={{ flex: 1 }} numberOfLines={1}>{ep.title}</T>
        <Bone width={size.target} height={size.target} radius={radius.control} />
      </View>
      <View style={{ flexDirection: split ? "row" : "column", gap: space.sm, flex: 1, minHeight: 0 }}>
        <View style={{ width: media, gap: 0 }}>
          <View style={center}>
            <Bone width={media} height={mediaHeight} radius={0} />
            <View style={[fill, center]}><Vio name="thinking" size={Math.min(104, mediaHeight)} /></View>
          </View>
          <View style={{ backgroundColor: color.panel, padding: space.sm, gap: space.xs }}>
            <T accessibilityLiveRegion="polite" variant="meta" tint={color.muted}>Loading episode…</T>
            <Bone width="78%" height={16} />
            <Bone width="52%" height={12} />
            <Bone width="64%" height={12} />
          </View>
          <View style={[row, { backgroundColor: color.panel, justifyContent: "space-evenly", paddingVertical: space.xs, borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card }]}>
            {[0,1,2,3,4].map((i) => <Bone key={i} width={size.target} height={size.target} radius={radius.control} />)}
          </View>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: space.xs, padding: space.sm }}>
          <Bone width="40%" height={14} />
          {[0,1,2,3,4].map((i) => (
            <View key={i} style={{ gap: 6, paddingVertical: space.micro }}>
              <Bone width={`${55 + (i % 3) * 15}%`} height={14} />
              <Bone width={`${35 + (i % 2) * 20}%`} height={10} />
            </View>
          ))}
        </View>
      </View>
    </View>
  </SafeAreaView>;
}
function LessonWords({ ep, inspect, footer }: { ep: Episode; inspect: (word: Episode["vocabulary"][number]) => void; footer: React.ReactElement | null }) {
  const { words, update } = usePlayer();
  return (
    <FlatList data={ep.vocabulary} keyExtractor={word => word.id} contentContainerStyle={{ padding: space.sm, gap: space.xs }}
      ListHeaderComponent={<T variant="card">Words in this lesson</T>} ListFooterComponent={footer}
      renderItem={({ item: word }) => {
        const saved = words.includes(word.id);
        return (
          <View style={[surface, row, { paddingHorizontal: space.sm, paddingVertical: space.xs, gap: space.xs }]}>
            <Hit label={`Explore ${word.text}`} onPress={() => inspect(word)} style={{ flex: 1, gap: 3 }}>
              <T variant="native">{word.text}</T>
              <T variant="reading" tint={color.muted}>{word.reading}</T>
              <T size={14}>{word.meaning}</T>
            </Hit>
            <Hit label={`${saved ? "Unsave" : "Save"} word ${word.text}`}
              active={saved} onPress={() => update({ words: toggle(words, word.id) })} style={center}>
              <Bookmark size={20} color={saved ? color.accent : color.muted} fill={saved ? color.accent : color.transparent} />
            </Hit>
          </View>
        );
      }} />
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
    <Hit label={label} onPress={onPress} active={active} style={[center, { borderRadius: radius.control, backgroundColor: active ? color.selected : color.transparent }]}>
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
    <View style={[row, { gap: space.sm, paddingHorizontal: space.sm }]}>
      <T size={12} weight="bold">
        {time(position)}
      </T>
      <View
        style={{ flex: 1, minHeight: size.target, justifyContent: "center" }}
        {...(Platform.OS === "web" ? { tabIndex: 0 as const, onKeyDown: (e: React.KeyboardEvent) => {
          if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            p.seek(e.key === "Home" ? 0 : e.key === "End" ? p.duration : position + (e.key === "ArrowRight" ? 1000 : -1000));
          }
        } } : {})}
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
  width,
}: {
  player: Player;
  speed: () => void;
  full: boolean;
  expand: () => void;
  width: number;
}) {
  const { voice, assistance, update } = usePlayer();
  const [more, showMore] = useState(false);
  const compact = width < size.target * 8 + space.md;
  const extras = <>
    <Icon label="Replay conversation" icon={RotateCcw} onPress={p.restart} />
    <Icon label={p.loop ? "Stop repeating" : "Repeat sentence"} active={p.loop} icon={Repeat1} onPress={p.repeat} />
    <Icon label={voice ? "Mute" : "Unmute"} icon={voice ? Volume2 : VolumeX} onPress={() => update({ voice: !voice })} />
  </>;
  return (
    <View
      style={{
        backgroundColor: color.panel,
        borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card,
      }}
    >
      <Scrubber player={p} />
      <View style={[row, { justifyContent: "space-evenly", flexWrap: "wrap" }]}>
        <Icon label="Previous dialogue" icon={SkipBack} onPress={() => p.replay(p.index - 1)} />
        <Hit
          primary
          label={p.playing ? "Pause" : p.stop === "decide" ? "Replay question" : p.stop === "hold" || p.stop === "practice" ? "Continue" : "Play video"}
          onPress={p.toggle}
          style={[center, { borderRadius: radius.pill, backgroundColor: color.accent }]}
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
        <Hit label="Playback speed" onPress={speed} style={center}>
          <T size={14} weight="heavy" tint={assistance.rate === 1 ? color.text : color.accent}>
            {assistance.rate}×
          </T>
        </Hit>
        {!compact && extras}
        {compact && <Hit label="More playback controls" expanded={more} active={more} onPress={() => showMore(!more)} style={center}>
          <Ellipsis size={icon.control} color={more ? color.accent : color.text} />
        </Hit>}
        <Icon
          label={full ? "Exit fullscreen" : "Fullscreen"}
          icon={full ? Minimize : Maximize}
          onPress={expand}
        />
      </View>
      {compact && more && <View style={[row, { justifyContent: "space-evenly" }]}>{extras}</View>}
    </View>
  );
}

function Decision({ player: p }: { player: Player }) {
  const { translations, assistance } = usePlayer();
  const reduced = useMotionPreference();
  const attention = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const pulse = RNAnimated.loop(RNAnimated.sequence([
      RNAnimated.timing(attention, { toValue: 1, duration: 450, useNativeDriver: true }),
      RNAnimated.timing(attention, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]), { iterations: 3 });
    pulse.start();
    return () => { pulse.stop(); attention.setValue(0); };
  }, [attention, reduced]);
  return (
    <ScrollView contentContainerStyle={{ padding: space.sm, gap: space.xs }}>
      <T accessibilityLiveRegion="polite" variant="label" tint={color.accent}>
        Video paused · Tap an answer to continue
      </T>
      <T size={18} weight="bold">
        {p.turn.timing.prompt}
      </T>
      {p.turn.choices.map((choice) => (
        <View key={choice.id} style={{ borderRadius: radius.card }}>
          <Hit
            label={choice.text}
            onPress={() => p.choose(choice.id)}
            style={[row, { ...surface, borderColor: color.primaryPressed, padding: space.sm, gap: space.xs }]}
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
          {!reduced && <RNAnimated.View pointerEvents="none" style={[fill, {
            borderWidth: 2, borderColor: color.accent, borderRadius: radius.card, opacity: attention,
          }]} />}
        </View>
      ))}
      <Button text="Replay question" onPress={p.toggle} secondary />
    </ScrollView>
  );
}

export function ConversationPlayer({ ep }: { ep: Episode }) {
  const p = useConversation(ep);
  const { height, width, fontScale } = useLayout();
  const { translations, assistance } = usePlayer();
  const [sheet, open] = useState<Sheet | null>(null);
  const [tab, setTab] = useState<Tab>("Watch");
  const [full, setFull] = useState(false);
  const split = !full && (width >= layout.tablet || (width > height && width >= 540));
  const reel = ep.conversation!;
  const nextEpisode = nextInSeries(catalog, ep);
  const line = p.turn.scene.dialogue;
  const reading = assistance.reading && line.reading !== line.text ? line.reading : undefined;
  const deciding = p.stop === "decide";
  const practiceTurn = !full && !deciding && tab === "Practice" && p.stop === "practice";
  const roleSelection = !full && tab === "Practice" && !p.practiceActor;
  const maxWidth = full ? width : Math.min(width, layout.content);
  const gutter = split ? space.md : 0;
  const mediaWidth = split ? Math.floor((maxWidth - gutter) * 0.55) : maxWidth;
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
  const captionHeight = space.xs * 2 + fontScale * (type.native.line + (assistance.reading ? type.reading.line : 0)
    + (translations ? type.secondary.line : 0));
  const videoWidth = Math.min(mediaWidth, Math.max(128, height *
    (full ? (deciding ? 0.30 : 0.72) : split ? 0.55 : 0.29) * size.artwork));
  const nextLink = nextEpisode ? <Hit label={`Next episode: ${nextEpisode.title}`} onPress={() => {
    p.pause(); router.replace({ pathname: "/play", params: { id: nextEpisode.id } });
  }} style={[row, { gap: space.xs, padding: space.sm }]}>
    <View style={{ flex: 1 }}><T variant="label" tint={color.muted}>Next episode</T><T variant="card">{nextEpisode.title}</T></View>
    <ArrowRight size={icon.control} color={color.accent} />
  </Hit> : null;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: full ? color.textOverlay : color.bg }}>
      <StatusBar hidden={full} style="light" />
      <View style={{ flex: 1, width: maxWidth, alignSelf: "center" }}>
        <View style={{ display: full ? "none" : "flex", flexDirection: split ? "row" : "column", alignItems: split ? "center" : "stretch" }}>
          <View style={[row, { flex: split ? 1 : undefined, gap: space.micro, paddingHorizontal: space.micro, minHeight: size.header }]}>
            <Icon label="Leave episode" icon={X} onPress={leave} />
            <T accessibilityRole="header" variant="card" style={{ flex: 1 }}>
              {ep.title}
            </T>
            <Icon label="Learning settings" icon={SlidersHorizontal} onPress={() => openSheet("settings")} />
          </View>
          <View
            style={[
              row,
              {
                backgroundColor: color.panel,
                marginHorizontal: space.xs, marginVertical: space.micro, borderRadius: radius.control,
                width: split ? Math.min(maxWidth * 0.46, 416) : undefined,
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
                    if (selected) return;
                    setTab(name);
                    if (name !== "Practice") p.practice(null);
                    if (name === "Vocabulary" || name === "Practice") p.pause();
                  }}
                  style={[
                    row,
                    center,
                    {
                      flex: 1,
                      gap: space.micro, paddingVertical: space.micro, borderRadius: radius.control,
                      backgroundColor: selected ? color.selected : color.transparent,
                    },
                  ]}
                >
                  {width / fontScale > 365 && <Glyph size={icon.small} color={selected ? color.accent : color.muted} />}
                  <T variant="button" style={{ flexShrink: 1, textAlign: "center" }} tint={selected ? color.accent : color.muted}>
                    {name}
                  </T>
                </Hit>
              );
            })}
          </View>
        </View>
        {roleSelection && <ScrollView contentContainerStyle={{ padding: space.md, gap: space.md }}>
          <View style={[row, { gap: space.sm }]}>
            <Vio name="listening" size={84} />
            <View style={{ flex: 1, gap: space.micro }}>
              <T variant="section">Choose your role</T>
              <T variant="secondary" tint={color.muted}>I’m Vio. I’ll listen and help you practice your character’s lines.</T>
            </View>
          </View>
          {reel.cast.map((actor) => <Hit key={actor.id} label={`Practice as ${actor.name}`}
            onPress={() => p.practice(actor.id)} style={[surface, row, { padding: space.md, gap: space.sm }]}>
            <View style={{ flex: 1 }}>
              <T variant="card">{actor.name}</T>
              <T variant="secondary" tint={color.muted}>Practice as {actor.name}</T>
            </View>
            <ArrowRight size={icon.control} color={color.accent} />
          </Hit>)}
          <T variant="meta" tint={color.muted}>Practice starts at the beginning. Your lesson progress is saved.</T>
        </ScrollView>}
        {!roleSelection && !full && tab === "Practice" && <View style={[row, { gap: space.xs, paddingHorizontal: space.sm, paddingBottom: space.xs }]}
          accessible accessibilityRole="progressbar"
          accessibilityLabel="Conversation progress"
          accessibilityValue={{ min: 0, max: p.turns.length, now: p.index + 1 }}>
          <T variant="meta" tint={color.muted}>{p.index + 1} of {p.turns.length}</T>
          <View style={[row, { flex: 1, gap: 3 }]}>
            {Array.from({ length: Math.min(p.turns.length, 20) }, (_, index) =>
              <View key={index} style={{ flex: 1, height: 5, borderRadius: 3,
                backgroundColor: index < Math.ceil((p.index + 1) / p.turns.length * Math.min(p.turns.length, 20))
                  ? color.accent : color.line }} />)}
          </View>
        </View>}
        <View style={{ display: roleSelection ? "none" : "flex", flex: 1, minHeight: 0, flexDirection: split ? "row" : "column", gap: gutter }}>
          <View style={{ width: mediaWidth, minHeight: 0, flex: full ? 1 : undefined,
              maxHeight: split || full ? undefined : practiceTurn || deciding ? "42%" : "64%" }}>
            <ScrollView style={{ flexGrow: full ? 1 : 0, flexShrink: 1, backgroundColor: color.panel }}
              contentContainerStyle={{ alignItems: "stretch", justifyContent: full ? "center" : "flex-start", flexGrow: 1 }}>
              <View style={{ backgroundColor: color.textOverlay, alignItems: "center" }}>
                <View style={{ width: videoWidth, aspectRatio: size.artwork, overflow: "hidden" }}>
                  {p.video}
                  {p.loading && !p.failed && !p.hasFrame && (
                    <View pointerEvents="none" style={fill}>
                      <Bone height={videoWidth / size.artwork} radius={0} />
                      {!practiceTurn && <View style={[fill, center]}><Vio name="thinking" size={104} /></View>}
                    </View>
                  )}
                  {!practiceTurn && <Hit label="Toggle playback" onPress={p.toggle} style={fill}><View /></Hit>}
                  {practiceTurn && <View pointerEvents="none" style={{
                    position: "absolute", left: space.xs, bottom: space.xs, backgroundColor: color.scrim,
                    paddingHorizontal: space.xs, paddingVertical: space.micro, borderRadius: radius.control,
                  }}>
                    <T variant="label" tint={color.accent}>
                      {reel.cast.find((actor) => actor.id === p.turn.timing.speaker)?.name ?? "Your turn"}
                    </T>
                  </View>}
                </View>
              </View>
              {!practiceTurn && <View style={{ paddingHorizontal: space.sm, paddingVertical: space.xs, minHeight: captionHeight }}>
                {p.failed ? <View style={{ gap: space.micro }}>
                  <T accessibilityRole="alert" variant="card">Video unavailable</T>
                  <T variant="secondary" tint={color.muted}>Check your connection and try again. Your place is saved.</T>
                  <Button text="Retry video" onPress={p.retry} secondary />
                </View> : <>
                  <T variant="native">{line.text}</T>
                  {reading && <T variant="reading" tint={color.muted}>{reading}</T>}
                  {translations && <T variant="secondary">{line.translations?.en ?? line.meaning}</T>}
                  {!deciding && p.loading && !p.slowLoading && <T accessibilityLiveRegion="polite" variant="meta" tint={color.muted}>
                    {p.hasFrame ? "Buffering video…" : "Loading video…"}
                  </T>}
                </>}
              </View>}
            </ScrollView>
            {practiceTurn && p.failed && <View style={{ backgroundColor: color.panel, padding: space.sm, gap: space.micro }}>
              <T accessibilityRole="alert" variant="secondary">Video unavailable. Check your connection and try again.</T>
              <Button text="Retry video" onPress={p.retry} secondary />
            </View>}
            {p.slowLoading && !p.failed && <View style={{ backgroundColor: color.panel, paddingHorizontal: space.sm, paddingBottom: space.xs }}>
              <Button text="Video is taking longer · Retry" onPress={p.retry} secondary />
            </View>}
            {!practiceTurn && !(deciding && !split && !full) &&
              <Controls player={p} full={full} expand={expand} width={mediaWidth} speed={() => openSheet("speed")} />}
          </View>
          <View
            style={{
              display: full && !deciding && p.stop !== "complete" ? "none" : "flex",
              flex: full ? undefined : 1,
              maxHeight: full ? height * 0.47 : undefined, minWidth: 0,
              minHeight: 0,
            }}
          >
            {deciding && <Decision player={p} />}
            {!full && !deciding && tab === "Practice" && <View style={practiceTurn ? { flex: 1, minHeight: 0 } : { maxHeight: "44%" }}>
              <ScrollView contentContainerStyle={{ paddingHorizontal: space.sm, paddingVertical: space.micro,
                gap: practiceTurn && height < 680 ? 0 : space.xs,
                flexGrow: practiceTurn ? 1 : 0 }}>
                {!practiceTurn && <T variant="label" tint={color.muted}>Choose your character</T>}
                <View style={[row, { flexWrap: "wrap", gap: space.micro }]}>{reel.cast.map(actor => (
                  <Hit key={actor.id} label={`Practice as ${actor.name}`} active={p.practiceActor === actor.id}
                    onPress={() => p.practice(actor.id)} style={[row, center, { paddingHorizontal: space.sm, gap: space.micro, borderRadius: radius.control,
                      backgroundColor: p.practiceActor === actor.id ? color.selected : color.panel }]}>
                    {p.practiceActor === actor.id && <Check size={icon.small} color={color.accent} />}
                    <T variant="button">{actor.name}</T>
                  </Hit>))}</View>
                {practiceTurn && <PracticeLine key={`${ep.id}:${p.turn.scene.id}`}
                  line={line} language={reel.language} vocabulary={ep.vocabulary} segments={p.turn.timing.segments}
                  onContinue={p.finishPracticeLine}
                  preview={p.preview} previewRate={p.previewRate} videoFailed={p.failed} suspended={sheet !== null}
                  showReading={assistance.reading} showTranslation={translations} />}
              </ScrollView>
            </View>}
            {p.stop === "complete" && (
              <View
                style={[
                  row,
                  { paddingHorizontal: space.sm, gap: space.xs, flexWrap: "wrap", justifyContent: "space-between", paddingTop: space.xs },
                ]}
              >
                <Button secondary text="Replay" icon={RotateCcw} onPress={p.restart} />
                <Button
                  text={tab === "Practice" ? "Back to lesson" : "See outcome"}
                  icon={Check}
                  onPress={() => {
                    if (tab === "Practice") { p.practice(null); setTab("Watch"); }
                    else if (finish(ep, p.turn.run)) router.replace("/results");
                  }}
                />
              </View>
            )}
            <View style={{ flex: 1, minHeight: 0, display: full || deciding || practiceTurn ? "none" : "flex" }}>
              {tab === "Vocabulary" ? <LessonWords ep={ep} inspect={openSheet} footer={nextLink} /> : <Transcript
                turns={p.turns}
                cast={reel.cast}
                showPortraits={p.hasFrame || p.failed}
                index={p.index}
                active={p.active}
                replay={replay}
                inspect={openSheet}
                footer={nextLink}
              />}
            </View>
          </View>
        </View>
      </View>
      {sheet !== null && <LearningSheet ep={ep} sheet={sheet} close={() => open(null)} />}
    </SafeAreaView>
  );
}
