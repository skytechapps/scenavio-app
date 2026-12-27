import { useEffect, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronRight,
  Languages,
  MapPin,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react-native";
import { episodeById, glossary, pack } from "@/content/pack";
import { installed } from "@/content/installed";
import breakfast from "@/content/breakfast.json";
import { loadMatchingManifest, remoteManifestUrl } from "@/media/remoteManifest";
import type { StudioBundle } from "@/content/installed";
import { usePlayer, toggle } from "@/player/store";
import { choose, enter, finish } from "@/player/progress";
import { choicesFor, current, start } from "@/story/engine";
import type { Episode, Run } from "@/story/schema";
import { preload, Stage, useVoice, VoiceFeedback } from "@/media/Player";
import { Clip } from "@/media/playback";
import { clips } from "@/media/clips";
import { ConversationPlayer, PlayerLoading } from "@/ui/ConversationPlayer";
import { Art, Button, center, color, Hit, Round, row, T, useLayout } from "@/ui/kit";
import { motion, radius, space } from "@/ui/theme";

function localBundle(ep: Episode): StudioBundle | undefined {
  return installed.find((item) => item.episode.id === ep.id)
    ?? (breakfast.episode.id === ep.id ? (breakfast as unknown as StudioBundle) : undefined);
}

function RemoteConversation({ ep }: { ep: Episode }) {
  const manifestUrl = remoteManifestUrl(ep.id);
  const [resolved, setResolved] = useState<Episode | null>(manifestUrl ? null : ep);
  useEffect(() => {
    let active = true;
    const bundle = localBundle(ep);
    if (!manifestUrl || !bundle) {
      setResolved(ep);
      return () => { active = false; };
    }
    void loadMatchingManifest(manifestUrl, bundle)
      .then((result) => { if (active) setResolved(result?.episode ?? ep); })
      .catch(() => { if (active) setResolved(ep); });
    return () => { active = false; };
  }, [ep, manifestUrl]);
  if (!resolved) return <PlayerLoading ep={ep} />;
  return <ConversationPlayer key={resolved.id} ep={resolved} />;
}

function Conversation({ ep, run }: { ep: Episode; run: Run }) {
  const { width, height, compact } = useLayout();
  const { voice, translations, words, update } = usePlayer();
  const scene = current(ep, run);
  const line = scene.dialogue;
  const reaction = run.reaction ?? scene.reaction;
  const speech = useVoice(reaction.audio ? { ...line, audio: reaction.audio } : line, voice);
  const [details, expand] = useState(false);
  const small = width < 400;
  const tips = scene.words.map((id) => glossary.get(id)!);
  const showResult = () => {
    if (finish(ep, run)) router.replace("/results");
  };
  return (
    <View
      style={{
        flexDirection: compact ? "column" : "row",
        gap: compact ? 0 : space.section,
        alignItems: compact ? "stretch" : "flex-start",
      }}
    >
      <View
        style={{
          height: compact ? Math.min(width * 0.68, height * 0.34) : undefined,
          flex: compact ? undefined : 1.14,
          aspectRatio: compact ? undefined : 1.24,
          borderRadius: compact ? 0 : 24,
          overflow: "hidden",
          backgroundColor: color.panel,
        }}
      >
        <Stage character={ep.character} reaction={reaction} playing={speech.playing} slow={speech.slow} />
      </View>
      <Animated.View
        entering={FadeInDown.duration(motion.small)}
        style={{ flex: compact ? undefined : 1, gap: space.sm, padding: compact ? space.md : space.micro }}
      >
        <T variant="label" tint={color.accent}>{ep.character.name}</T>
        <T size={small ? 20 : 24} weight="bold" style={{ lineHeight: small ? 29 : 34 }}>
          {line.text}
        </T>
        {line.reading && <T tint={color.muted}>{line.reading}</T>}
        {line.meaning !== line.text && translations && <T size={16}>{line.meaning}</T>}
        <View style={[row, { gap: 10, flexWrap: "wrap" }]}>
          {speech.available ? (
            <>
              <Round label="Replay dialogue" icon={RotateCcw} onPress={() => speech.replay()} />
              <Hit
                label="Play slowly"
                onPress={() => speech.replay(0.75)}
                style={[
                  center,
                  {
                    height: 44,
                    paddingHorizontal: 12,
                    borderRadius: 23,
                    borderWidth: 1,
                    borderColor: color.outlineOverlay,
                  },
                ]}
              >
                <T weight="bold" size={14} tint={speech.slow && speech.playing ? color.accent : color.text}>
                  0.75×
                </T>
              </Hit>
            </>
          ) : (
            <T size={13} tint={color.muted}>
              Voice unavailable
            </T>
          )}
          {line.meaning !== line.text && (
            <Round
              label={translations ? "Hide translation" : "Show translation"}
              icon={Languages}
              onPress={() => update({ translations: !translations })}
              style={{ borderColor: translations ? color.accent : color.outlineOverlay }}
            />
          )}
          {tips.length > 0 && (
            <Hit
              onPress={() => expand(!details)}
              style={[row, { marginLeft: "auto", minHeight: 44, gap: 6 }]}
            >
              <T size={14} weight="bold" tint={color.accent}>
                {details ? "Hide word" : "Word tip"}
              </T>
              <ChevronRight color={color.accent} size={16} />
            </Hit>
          )}
        </View>
        <VoiceFeedback voice={speech} />
        {details &&
          tips.map((word) => (
            <View
              key={word.id}
              style={[row, { padding: 12, gap: 10, backgroundColor: color.panel, borderRadius: 14 }]}
            >
              <View style={{ flex: 1, gap: 5 }}>
                <T weight="bold">
                  {word.text} {word.reading}
                </T>
                <T tint={color.muted}>{word.meaning}</T>
              </View>
              <Round
                icon={Bookmark}
                selected={words.includes(word.id)}
                label={words.includes(word.id) ? "Unsave word" : "Save word"}
                onPress={() => update({ words: toggle(words, word.id) })}
              />
            </View>
          ))}
        {run.feedback && <T tint={color.green}>{run.feedback}</T>}
        {scene.ending ? (
          <Button text="See outcome" full icon={Check} onPress={showResult} />
        ) : (
          <>
            <T size={13} weight="bold" tint={color.muted} style={{ letterSpacing: 1.5 }}>
              YOUR RESPONSE
            </T>
            {choicesFor(scene, run).map((c) => (
              <Hit
                key={c.id}
                label={c.text}
                onPress={() => choose(ep, run, c.id)}
                style={[
                  row,
                  {
                    borderRadius: 16,
                    padding: 16,
                    gap: 10,
                    backgroundColor: color.panel,
                    borderWidth: 1,
                    borderColor: color.line,
                  },
                ]}
              >
                <View style={{ flex: 1, gap: 5 }}>
                  <T size={16} weight="bold">
                    {c.native || c.text}
                  </T>
                  {c.reading && (
                    <T size={13} tint={color.muted}>
                      {c.reading}
                    </T>
                  )}
                  {c.native && translations && (
                    <T size={14} tint={color.secondary}>
                      {c.translation || c.text}
                    </T>
                  )}
                </View>
                <ArrowRight size={18} color={color.accent} />
              </Hit>
            ))}
          </>
        )}
      </Animated.View>
    </View>
  );
}
export default function Play() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ep = episodeById(id);
  const { runs, voice, update } = usePlayer();
  const [opening, setOpening] = useState(!!ep?.intro && !runs[id]);
  const intro = ep?.intro;
  const clip = pack.animations.find((asset) => asset.id === intro?.animation);
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => setOpening(false), clip?.durationMs || 3000);
    return () => clearTimeout(timer);
  }, [opening, clip]);
  const { inner, compact } = useLayout();
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    if (ep && !ep.conversation) {
      enter(ep);
      preload(ep);
    }
  }, [ep]);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [runs[id]]);
  if (!ep) return <Redirect href="/explore" />;
  if (ep.conversation) {
    // Installed packs already pin the metadata and reel to the same version.
    // The separately configured pilot still uses its manifest check.
    return process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE === ep.id && process.env.EXPO_PUBLIC_MANIFEST_PILOT_URL
      ? <RemoteConversation key={ep.id} ep={ep} />
      : <ConversationPlayer key={ep.id} ep={ep} />;
  }
  if (opening && intro && clip)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <Hit label="Skip intro" onPress={() => setOpening(false)} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: Math.min(inner, 600), aspectRatio: 16 / 9, borderRadius: radius.card, overflow: "hidden" }}>
          <Art name={ep.image} position={ep.imagePosition} />
          <Clip source={clips[clip.id]} slow={false} loop={clip.loop} />
        </View>
          <Animated.View
            entering={FadeInDown.duration(motion.small)}
            style={{ width: Math.min(inner, 600), gap: space.xs, paddingTop: space.md }}
          >
            <T size={15} weight="heavy" tint={color.accent}>
              {ep.location.toUpperCase()}
            </T>
            <T variant="title">
              {intro.caption}
            </T>
            <T size={14} tint={color.secondary}>
              Tap to skip
            </T>
          </Animated.View>
      </Hit>
      </SafeAreaView>
    );
  const run = runs[id] || start(ep);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={[row, { alignSelf: "center", width: inner, gap: 12, paddingVertical: 12 }]}>
        <Round
          label="Leave episode"
          icon={X}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        />
        <View style={{ flex: 1, gap: 4, alignItems: "center" }}>
          <View style={[row, { gap: 5 }]}>
            <MapPin size={15} color={color.accent} />
            <T weight="bold" size={15}>
              {ep.location}
            </T>
          </View>
          <T size={12} tint={color.muted}>
            {current(ep, run).ending ? "Final scene" : `Scene ${run.steps.length + 1}`}
          </T>
        </View>
        <Round
          label={voice ? "Mute dialogue" : "Enable dialogue"}
          icon={voice ? Volume2 : VolumeX}
          onPress={() => update({ voice: !voice })}
        />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 36, alignItems: "center" }}>
        <View style={{ width: compact ? "100%" : inner, paddingTop: compact ? 0 : 26 }}>
          <Conversation ep={ep} run={run} key={`${id}/${run.scene}`} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
