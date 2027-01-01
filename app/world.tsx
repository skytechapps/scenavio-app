import { Redirect, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { inWorld, seriesInWorld, worldById } from "@/content/catalog";
import { episodeById, glossary } from "@/content/pack";
import { usePlayer } from "@/player/store";
import { useCatalogRevision } from "@/story/liveCatalog";
import { SeriesCard } from "@/ui/DiscoveryCards";
import { ExploreLessonCard } from "@/ui/ExploreCards";
import { VocabularyReviewCard, WorldOverview } from "@/ui/LearningJourney";
import { Eyebrow, T, useLayout } from "@/ui/kit";
import { Page, Section } from "@/ui/Shell";
import { space } from "@/ui/theme";
import { useTheme } from "@/ui/ThemeContext";

export default function World() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { color, surface } = useTheme();
  useCatalogRevision();
  const w = worldById(id);
  const { endings, words, discovered } = usePlayer();
  const { inner, fontScale } = useLayout();
  if (!w) return <Redirect href="/explore" />;
  const eps = inWorld(id);
  const standalone = eps.filter(episode => !episode.series);
  const groups = seriesInWorld(id);
  const completed = eps.filter((ep) => endings[ep.id]?.length).length;
  const worldWords = new Set(eps.flatMap((ep) => episodeById(ep.id)?.vocabulary.map((word) => word.id) ?? []));
  const reviewCount = [...new Set([...words, ...discovered])].filter(
    (word) => worldWords.has(word) && glossary.has(word),
  ).length;
  const columns = inner / fontScale >= 700 ? 2 : 1;
  return (
    <Page detail={{ title: w.title, back: "/explore", backLabel: "Back to worlds" }}>
      <WorldOverview world={w} episodes={eps} completed={completed} />
      {!eps.length && (
        <View
          style={[
            surface,
            {
              padding: space.md,
              gap: space.xs,
            },
          ]}
        >
          <Eyebrow tint={color.accent}>Coming soon</Eyebrow>
          <T variant="section">This world is taking shape</T>
          <T variant="secondary" tint={color.secondary}>
            Coming soon · Stories are in development.
          </T>
        </View>
      )}
      {eps.length > 0 && completed === eps.length && (
        <Section title="Journey complete">
          <T variant="secondary" tint={color.secondary}>
            You’ve completed all available episodes in this world. Revisit a story or review your words.
          </T>
        </Section>
      )}
      {reviewCount > 0 && <VocabularyReviewCard count={reviewCount} />}
      {groups.length > 0 && (
        <Section title="Learning series">
          <View
            style={{
              flexDirection: columns === 2 ? "row" : "column",
              flexWrap: "wrap",
              gap: space.sm,
            }}
          >
            {groups.map((item) => (
              <View
                key={item.id}
                style={{
                  width: columns === 2 ? "48%" : "100%",
                  flexGrow: columns === 2 ? 1 : 0,
                }}
              >
                <SeriesCard series={item} />
              </View>
            ))}
          </View>
        </Section>
      )}
      {standalone.length > 0 && <Section title="Standalone stories">
        <View style={{ gap: space.sm }}>{standalone.map(episode => <ExploreLessonCard key={episode.id} episode={episode} />)}</View>
      </Section>}
    </Page>
  );
}
