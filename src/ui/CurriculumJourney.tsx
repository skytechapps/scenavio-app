import { View } from "react-native";
import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { catalog, episodesInSeries } from "@/content/catalog";
import { chaptersInSeries, curriculum, curriculumEpisode } from "@/curriculum/manifest";
import { chapterEpisodes, progress } from "@/curriculum/selectors";
import type { CurriculumChapter } from "@/curriculum/schema";
import type { Series, World } from "@/story/schema";
import { nextLesson } from "@/story/journey";
import { usePlayer } from "@/player/store";
import { DetailHero } from "./DiscoveryCards";
import { WorldArtwork } from "./WorldArtwork";
import { Eyebrow, Hit, Meter, row, T } from "./kit";
import { Page, Section } from "./Shell";
import { icon, space } from "./theme";
import { useTheme } from "./ThemeContext";

export const chapterLink = (chapter: CurriculumChapter) => ({
  pathname: "/chapter" as const,
  params: { world: chapter.worldId, series: chapter.seriesId, id: chapter.id },
});

export function CurriculumProgress({ completed, available, planned }: ReturnType<typeof progress>) {
  const { color } = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      <T variant="meta" weight="semi">{completed} of {available} available episodes complete</T>
      <Meter value={available ? completed / available : 0} />
      <T variant="meta" tint={color.secondary}>{planned} episodes planned</T>
    </View>
  );
}

export function ChapterCard({ chapter, current = false }: { chapter: CurriculumChapter; current?: boolean }) {
  const { color, surface } = useTheme();
  const endings = usePlayer(p => p.endings);
  const available = chapterEpisodes(chapter, catalog, curriculum());
  const stats = progress(available, endings, chapter.plannedEpisodes);
  return (
    <Hit label={`Chapter ${chapter.order}: ${chapter.title}, ${stats.available} available, ${stats.completed} complete`}
      noScale onPress={() => router.push(chapterLink(chapter))}
      style={[surface, row, { padding: space.sm, gap: space.sm, backgroundColor: current ? color.selected : color.panel }]}>
      <View style={{ flex: 1, gap: space.xs }}>
        <Eyebrow tint={color.accent}>Chapter {chapter.order}{current ? " · Current chapter" : ""}</Eyebrow>
        <T variant="section">{chapter.title}</T>
        <T variant="meta" tint={color.secondary}>
          {stats.available ? `${stats.available} available · ${stats.completed} complete` : "Coming soon"}
          {` · ${stats.planned} planned`}
        </T>
        {!!stats.available && <Meter value={stats.ratio} />}
      </View>
      <ChevronRight size={icon.control} color={color.secondary} />
    </Hit>
  );
}

export function CurriculumSeries({ series, world }: { series: Series; world: World }) {
  const { color } = useTheme();
  const { runs, endings, active, selectedWorld, selectedSeries, update } = usePlayer();
  const chapters = chaptersInSeries(world.id, series.id);
  const episodes = episodesInSeries(world.id, series.id);
  const plan = curriculum().series.find(s => s.worldId === world.id && s.id === series.id)!;
  const next = nextLesson(episodes, runs, endings, active);
  const current = next && curriculumEpisode(next.episode.id)?.chapterId;
  const selected = selectedWorld === world.id && selectedSeries === series.id;
  return (
    <Page narrow detail={{ title: series.title, back: { pathname: "/world", params: { id: world.id } }, backLabel: `Back to ${world.title}` }}>
      <DetailHero artwork={<WorldArtwork name={series.image} />} summary={<Eyebrow tint={color.accent}>Learning series</Eyebrow>}>
        <T variant="display">{series.title}</T>
        <T variant="body" tint={color.secondary}>{plan.description}</T>
        <CurriculumProgress {...progress(episodes, endings, plan.plannedEpisodes)} />
        {!!episodes.length && <Hit label={selected ? "Current learning journey" : "Set as learning journey"}
          onPress={() => update({ selectedWorld: world.id, selectedSeries: series.id, selectedLanguage: episodes[0].language ?? world.language })}>
          <T variant="button" tint={color.accent}>{selected ? "Current learning journey" : "Set as learning journey"}</T>
        </Hit>}
      </DetailHero>
      <Section title="Your learning journey">
        <View style={{ gap: space.sm }}>
          {chapters.map(chapter => <ChapterCard key={chapter.id} chapter={chapter} current={current === chapter.id} />)}
          {!chapters.length && <T tint={color.secondary}>Coming soon · This learning series is being planned.</T>}
        </View>
      </Section>
    </Page>
  );
}
