import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { BookOpen, Play } from "lucide-react-native";
import type { EpisodeInfo, World } from "@/story/schema";
import { languages } from "@/content/catalog";
import { Art, center, color, Hit, Meter, row, T } from "./kit";
import { icon, radius, size, space, surface } from "./theme";
import { WorldArtwork } from "./WorldArtwork";
import { play } from "./DiscoveryCards";
import { learningFor } from "@/story/learningMetadata";
import { CompactArtworkLayout } from "./CompactArtworkLayout";

export function WorldOverview({ world, episodes, completed }: {
  world: World; episodes: EpisodeInfo[]; completed: number;
}) {
  const langs = [...new Set(episodes.map(ep => ep.language ?? world.language))];
  const levels = [...new Set(episodes.map(ep => ep.level))];
  return <View style={[surface, { padding: space.sm }]}>
    <CompactArtworkLayout artwork={<WorldArtwork name={world.cover} />} summary={<>
      {!!episodes.length && <T variant="card">{langs.map(lang => languages[lang]).join(" · ")}</T>}
      {!!episodes.length && <>
        <T variant="meta" tint={color.muted}>{levels.join(" · ")}</T>
        <T variant="meta">{completed} of {episodes.length} episodes complete</T>
      </>}
      {!episodes.length && <T variant="meta" tint={color.muted}>Stories coming soon</T>}
    </>}>
      <T variant="secondary" tint={color.muted}>{world.description}</T>
      {!!episodes.length && <Meter value={completed / episodes.length} />}
    </CompactArtworkLayout>
  </View>;
}

export function RecommendedLesson({ episode, resume }: { episode: EpisodeInfo; resume: boolean }) {
  const action = resume ? "Resume" : "Start lesson";
  return <Hit label={`${action}: ${episode.title}, ${episode.minutes} minutes`}
    onPress={() => play(episode.id)}
    style={[surface, { padding: space.sm }]}>
    <CompactArtworkLayout artwork={<Art name={episode.image} position={episode.imagePosition} />} summary={<>
      {episode.episode_number != null && <T variant="meta" tint={color.muted}>Episode {episode.episode_number}</T>}
      <T variant="card">{episode.title}</T>
    </>}>
      {!!episode.description && <T variant="secondary" tint={color.muted}>{episode.description}</T>}
      <View style={[row, { flexWrap: "wrap", gap: space.xs, justifyContent: "space-between" }]}>
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 120, gap: space.micro }}>
          {!!(learningFor(episode.id)?.topic ?? episode.learning?.topic) &&
            <T variant="secondary" tint={color.muted}>{learningFor(episode.id)?.topic ?? episode.learning?.topic}</T>}
          <T variant="meta" tint={color.muted}>{episode.minutes} min · {episode.level}{resume ? " · In progress" : ""}</T>
        </View>
        <View style={[row, center, { gap: space.micro, paddingHorizontal: space.sm, paddingVertical: space.xs,
          minHeight: size.target, borderRadius: radius.control, backgroundColor: color.primary }]}>
          <Play size={icon.small} color={color.onPrimary} fill={color.onPrimary} />
          <T variant="button" tint={color.onPrimary}>{action}</T>
        </View>
      </View>
    </CompactArtworkLayout>
  </Hit>;
}

export function VocabularyReviewCard({ count }: { count: number }) {
  return <Hit label={`Review ${count} available ${count === 1 ? "word" : "words"}`}
    onPress={() => router.navigate({ pathname: "/vocabulary", params: { filter: "All" } })}
    style={[surface, row, { padding: space.sm, gap: space.sm }]}>
    <BookOpen size={icon.feature} color={color.accent} />
    <View style={{ flex: 1 }}>
      <T variant="card">Review your words</T>
      <T variant="secondary" tint={color.muted}>{count} {count === 1 ? "word" : "words"} available</T>
    </View>
    <T variant="button" tint={color.accent}>Review</T>
  </Hit>;
}
