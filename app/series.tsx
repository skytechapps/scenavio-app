import React, { useState } from "react";
import { View } from "react-native";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ChevronRight, Play } from "lucide-react-native";
import { episodesInSeries, languages, seriesById, worldById } from "@/content/catalog";
import { usePlayer } from "@/player/store";
import { nextLesson } from "@/story/journey";
import { play } from "@/ui/Cards";
import { Art, Button, Chip, color, Hit, Meter, row, T } from "@/ui/kit";
import { Page } from "@/ui/Shell";
import { WorldArtwork } from "@/ui/WorldArtwork";

export default function SeriesDetail() {
  const { world: worldId, id } = useLocalSearchParams<{ world: string; id: string }>();
  const series = seriesById(worldId, id);
  const world = worldById(worldId);
  const { runs, endings, active, selectedWorld, selectedSeries, update } = usePlayer();
  const [level, setLevel] = useState("All");
  if (!series || !world) return <Redirect href="/explore" />;
  const episodes = episodesInSeries(worldId, id);
  const next = nextLesson(episodes, runs, endings, active);
  const count = episodes.filter((episode) => endings[episode.id]?.length).length;
  const langs = [...new Set(episodes.map((episode) => episode.language ?? world.language))];
  const levels = [...new Set(episodes.map((episode) => episode.level))];
  const visibleEpisodes = level === "All" ? episodes : episodes.filter((episode) => episode.level === level);
  const selected = selectedWorld === worldId && selectedSeries === id;
  return (
    <Page narrow>
      <Hit label={`Back to ${world.title}`} onPress={() => router.navigate({ pathname: "/world", params: { id: worldId } })}
        style={[row, { alignSelf: "flex-start", minHeight: 48, gap: 8 }]}>
        <ArrowLeft size={19} color={color.accent} /><T size={14} weight="bold" tint={color.accent}>{world.title}</T>
      </Hit>
      <View style={{ borderRadius: 16, overflow: "hidden", backgroundColor: color.panel, borderWidth: 1, borderColor: color.line }}>
        <View style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: color.elevated }}><WorldArtwork name={series.image} /></View>
        <View style={{ padding: 16, gap: 10, alignItems: "flex-start" }}>
          <T size={24} weight="heavy">{series.title}</T>
          {!!series.description && <T size={13} tint={color.muted}>{series.description}</T>}
          {episodes.length ? <>
            <T size={12} tint={color.muted}>{langs.map((lang) => languages[lang]).join(" · ")} · {levels.join(" · ")}</T>
            <T size={12} weight="bold">{count} of {episodes.length} episodes complete</T>
            <View style={{ alignSelf: "stretch" }}><Meter value={count / episodes.length} /></View>
          </> : <T size={12} weight="bold" tint={color.accent}>COMING SOON</T>}
          {next && <Button text={`${next.action} lesson`} icon={Play} onPress={() => play(next.episode.id)} />}
          {episodes.length > 0 && <Hit label={selected ? "Current learning journey" : `Select ${series.title} as learning journey`}
            onPress={() => update({ selectedWorld: worldId, selectedLanguage: langs[0], selectedSeries: id })}
            style={{ minHeight: 48, justifyContent: "center" }}>
            <T size={13} weight="bold" tint={color.accent}>{selected ? "Current learning journey" : "Set as learning journey"}</T>
          </Hit>}
        </View>
      </View>
      <View style={{ gap: 12 }}>
        <T size={20} weight="heavy">Episodes</T>
        {episodes.length > 0 && <View style={[row, { gap: 8, flexWrap: "wrap" }]}>
          <Chip text="All" selected={level === "All"} onPress={() => setLevel("All")} />
          {levels.map((item) => <Chip key={item} text={item} selected={level === item} onPress={() => setLevel(item)} />)}
        </View>}
        {!episodes.length && <T size={13} tint={color.muted}>No episodes are available yet.</T>}
        {visibleEpisodes.map((episode, index) => {
          const state = runs[episode.id] ? "In progress" : endings[episode.id]?.length ? "Completed" : "Not started";
          return (
            <Hit key={episode.id} label={`Play ${episode.title}`} onPress={() => play(episode.id)}
              style={[row, { minHeight: 96, backgroundColor: color.panel, borderColor: color.line, borderWidth: 1, borderRadius: 14, overflow: "hidden" }]}>
              <View style={{ width: 105, aspectRatio: 16 / 9, marginLeft: 12, borderRadius: 8, overflow: "hidden", backgroundColor: color.elevated }}><Art name={episode.image} position={episode.imagePosition} /></View>
              <View style={{ flex: 1, padding: 12, gap: 4 }}>
                <T size={10} weight="bold" tint={color.accent}>EPISODE {episode.episode_number ?? index + 1}</T>
                <T size={15} weight="bold">{episode.title}</T>
                <T size={12} tint={color.muted}>{episode.description || episode.location}</T>
                <T size={12} tint={state === "Completed" ? color.green : color.muted}>{state} · {episode.minutes} min</T>
              </View>
              <View style={{ paddingRight: 12 }}><ChevronRight size={18} color={color.muted} /></View>
            </Hit>
          );
        })}
      </View>
    </Page>
  );
}
