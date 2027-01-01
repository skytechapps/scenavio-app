import { View } from "react-native";
import { Redirect, useLocalSearchParams } from "expo-router";
import { catalog, seriesById } from "@/content/catalog";
import { chaptersInSeries, curriculum, curriculumEpisode } from "@/curriculum/manifest";
import { chapterEpisodes, progress } from "@/curriculum/selectors";
import { useCatalogRevision } from "@/story/liveCatalog";
import { nextLesson } from "@/story/journey";
import { usePlayer } from "@/player/store";
import { CurriculumProgress } from "@/ui/CurriculumJourney";
import { EpisodeRow } from "@/ui/DiscoveryCards";
import { ListPage, Section } from "@/ui/Shell";
import { Eyebrow, T } from "@/ui/kit";
import { space } from "@/ui/theme";
import { useTheme } from "@/ui/ThemeContext";

export default function Chapter() {
  const { world, series, id } = useLocalSearchParams<{ world: string; series: string; id: string }>();
  useCatalogRevision();
  const { color, surface } = useTheme();
  const { runs, endings, active } = usePlayer();
  const group = seriesById(world, series);
  const chapter = chaptersInSeries(world, series).find(c => c.id === id);
  if (!group || !chapter) return <Redirect href="/explore" />;
  const manifest = curriculum();
  const episodes = chapterEpisodes(chapter, catalog, manifest);
  const next = nextLesson(episodes, runs, endings, active);
  const upcoming = chapter.plannedEpisodes - episodes.length;
  return (
    <ListPage narrow detail={{ title: chapter.title, back: { pathname: "/series", params: { world, id: series } }, backLabel: `Back to ${group.title}` }}
      data={episodes} itemKey={episode => episode.id}
      renderItem={({ item }) => <EpisodeRow episode={item}
        ordinal={curriculumEpisode(item.id)?.chapterOrder}
        recommended={next?.episode.id === item.id && next.action !== "Replay"} />}>
      <View style={{ gap: space.sm }}>
        <Eyebrow tint={color.accent}>{group.title} · Chapter {chapter.order}</Eyebrow>
        <T variant="display">{chapter.title}</T>
        <Section title="What you’ll learn"><T tint={color.secondary}>{chapter.description}</T></Section>
        <CurriculumProgress {...progress(episodes, endings, chapter.plannedEpisodes)} />
      </View>
      {!episodes.length && <View style={[surface, { padding: space.sm, gap: space.xs }]}>
        <T variant="section">Stories are on their way</T>
        <T tint={color.secondary}>This chapter is planned. Available stories will appear here when published.</T>
      </View>}
      <Section title={episodes.length ? "Chapter episodes" : "Coming soon"}>
        {upcoming > 0 && <T variant="meta" tint={color.secondary}>{upcoming} planned slots are not available yet.</T>}
        {chapter.assessment && <T variant="meta" tint={color.secondary}>Chapter assessment · Coming soon</T>}
      </Section>
    </ListPage>
  );
}
