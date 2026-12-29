import React from "react";
import { View } from "react-native";
import { BookOpen, Check, ChevronRight, Play } from "lucide-react-native";
import { languages, worldById } from "@/content/catalog";
import { episodeTopic } from "@/story/explore";
import type { EpisodeInfo, World } from "@/story/schema";
import { usePlayer } from "@/player/store";
import { Art, center, color, Hit, row, T, useLayout } from "./kit";
import { icon, radius, size, space, surface } from "./theme";
import { WorldArtwork } from "./WorldArtwork";
import { OfflineButton } from "./OfflineButton";
import { openWorld, play, Save } from "./DiscoveryCards";

export function ExploreWorldCard({ world, episodes }: { world: World; episodes: EpisodeInfo[] }) {
  const { inner, fontScale } = useLayout();
  const horizontal = inner / fontScale >= 270;
  const languagesUsed = [...new Set(episodes.map(ep => ep.language ?? world.language))];
  const done = usePlayer(p => episodes.filter(ep => !!p.endings[ep.id]?.length).length);
  return <Hit label={`${world.title}, ${episodes.length} ${episodes.length === 1 ? "episode" : "episodes"} available, ${done} completed`}
    onPress={() => openWorld(world.id)} style={[surface, { overflow: "hidden", flexDirection: horizontal ? "row" : "column" }]}>
    <View style={{ width: horizontal ? "40%" : "100%", aspectRatio: size.artwork,
      alignSelf: "flex-start", backgroundColor: color.elevated }}><WorldArtwork name={world.cover} /></View>
    <View style={[row, { flex: horizontal ? 1 : undefined, padding: space.sm, gap: space.xs, minWidth: 0 }]}>
      <View style={{ flex: 1, gap: space.micro }}>
        <T variant="card">{world.title}</T>
        <T variant="secondary" tint={color.muted}>{languagesUsed.map(lang => languages[lang]).join(" · ")}</T>
        <T variant="meta" tint={color.muted}>{episodes.length} {episodes.length === 1 ? "episode" : "episodes"} available{done ? ` · ${done} complete` : ""}</T>
      </View>
      <ChevronRight size={icon.control} color={color.muted} />
    </View>
  </Hit>;
}

export function ComingWorldCard({ world, width }: { world: World; width: number }) {
  return <View accessible accessibilityLabel={`${world.title}, coming soon`} style={[surface, { width, overflow: "hidden" }]}>
    <View style={{ width: "100%", aspectRatio: size.artwork }}><WorldArtwork name={world.cover} /></View>
    <View style={{ padding: space.xs, gap: space.micro }}>
      <T variant="button">{world.title}</T><T variant="meta" tint={color.muted}>Coming soon</T>
    </View>
  </View>;
}

export function TopicCard({ topic, onPress, width }: { topic: string; onPress: () => void; width: number }) {
  return <Hit label={`Find lessons about ${topic}`} onPress={onPress}
    style={[surface, row, { width, padding: space.xs, gap: space.xs }]}>
    <BookOpen size={icon.control} color={color.accent} />
    <T variant="button" style={{ flex: 1 }}>{topic}</T>
    <ChevronRight size={icon.small} color={color.muted} />
  </Hit>;
}

export function ExploreLessonCard({ episode }: { episode: EpisodeInfo }) {
  const state = usePlayer(p => p.runs[episode.id] ? "In progress" : p.endings[episode.id]?.length ? "Completed" : "Not started");
  const { inner, fontScale } = useLayout();
  const compact = inner / fontScale < 290;
  const world = worldById(episode.world);
  const topic = episodeTopic(episode);
  const action = state === "In progress" ? "Resume" : state === "Completed" ? "Replay" : "Start";
  return <View style={[surface, row, { padding: space.micro, flexWrap: "wrap" }]}>
    <Hit label={`${action} ${episode.title}${topic ? `, ${topic}` : ""}, ${state}`}
      onPress={() => play(episode.id)}
      style={[row, { flexGrow: 1, flexBasis: compact ? "100%" : 200, minWidth: 0, gap: space.xs }]}>
      <View style={{ width: compact ? 68 : 84, aspectRatio: size.artwork, borderRadius: radius.small,
        overflow: "hidden", backgroundColor: color.elevated }}>
        <Art name={episode.image} position={episode.imagePosition} />
      </View>
      <View style={{ flex: 1, minWidth: 0, paddingVertical: space.micro }}>
        <T variant="button">{episode.title}</T>
        {!!topic && <T variant="meta" tint={color.accent}>{topic}</T>}
        <T variant="meta" tint={color.muted}>{world ? languages[episode.language ?? world.language] : ""}{world ? " · " : ""}{episode.level} · {episode.minutes} min</T>
        {state !== "Not started" && <T variant="meta" tint={state === "Completed" ? color.green : color.accent}>{state}</T>}
      </View>
      {state === "Completed" ? <Check size={icon.small} color={color.green} /> : <Play size={icon.small} color={color.accent} />}
    </Hit>
    <View style={[row, { marginLeft: "auto" }]}>
      <Save id={episode.id} title={episode.title} />
      <OfflineButton ep={episode} />
    </View>
  </View>;
}
