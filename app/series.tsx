import React, { useState } from "react";
import { View } from "react-native";
import { Redirect, useLocalSearchParams } from "expo-router";
import { Check } from "lucide-react-native";
import { episodesInSeries, languages, seriesById, worldById } from "@/content/catalog";
import { usePlayer } from "@/player/store";
import { nextLesson } from "@/story/journey";
import { useCatalogRevision } from "@/story/liveCatalog";
import { Chip, color, Hit, Meter, row, T } from "@/ui/kit";
import { ListPage, Section } from "@/ui/Shell";
import { DetailHero, EpisodeRow } from "@/ui/DiscoveryCards";
import { icon, space } from "@/ui/theme";
import { WorldArtwork } from "@/ui/WorldArtwork";

export default function SeriesDetail() {
  useCatalogRevision();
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
    <ListPage narrow detail={{ title: series.title, back: { pathname: "/world", params: { id: worldId } }, backLabel: `Back to ${world.title}` }}
      data={visibleEpisodes} itemKey={ep => ep.id} renderItem={({ item }) =>
        <EpisodeRow episode={item} learningPath recommended={next?.action !== "Replay" && next?.episode.id === item.id}
          ordinal={item.episode_number ?? episodes.indexOf(item) + 1} />}>
      <DetailHero artwork={<WorldArtwork name={series.image} />} summary={<>
          <T variant="label" tint={color.accent}>{world.title}</T>
          {!!episodes.length && <T size={12} tint={color.muted}>{langs.map((lang) => languages[lang]).join(" · ")}</T>}
      </>}>
          {!!series.description && <T>{series.description}</T>}
          {episodes.length ? <>
            <T size={12} tint={color.muted}>{levels.join(" · ")}</T>
            <T size={12} weight="bold">{count} of {episodes.length} episodes complete</T>
            <View style={{ alignSelf: "stretch" }}><Meter value={count / episodes.length} /></View>
          </> : <T size={12} weight="bold" tint={color.accent}>COMING SOON</T>}
          {episodes.length > 0 && <Hit label={selected ? "Current learning journey" : `Select ${series.title} as learning journey`}
            onPress={() => update({ selectedWorld: worldId, selectedLanguage: langs[0], selectedSeries: id })}
            active={selected} style={[row, { gap: space.micro }]}>
            {selected && <Check size={icon.small} color={color.accent} />}
            <T size={13} weight="bold" tint={color.accent}>{selected ? "Current learning journey" : "Set as learning journey"}</T>
          </Hit>}
      </DetailHero>
      <Section title="Your learning path">
        {episodes.length > 0 && <View style={[row, { gap: 8, flexWrap: "wrap" }]}>
          <Chip text="All" selected={level === "All"} onPress={() => setLevel("All")} />
          {levels.map((item) => <Chip key={item} text={item} selected={level === item} onPress={() => setLevel(item)} />)}
        </View>}
        {!episodes.length && <T size={13} tint={color.muted}>No episodes are available yet.</T>}
      </Section>
    </ListPage>
  );
}
