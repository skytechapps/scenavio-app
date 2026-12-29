import { Redirect, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { inWorld, seriesInWorld, worldById } from "@/content/catalog";
import { episodeById, glossary } from "@/content/pack";
import { usePlayer } from "@/player/store";
import { nextLesson } from "@/story/journey";
import { useCatalogRevision } from "@/story/liveCatalog";
import { SeriesCard } from "@/ui/DiscoveryCards";
import { RecommendedLesson, VocabularyReviewCard, WorldOverview } from "@/ui/LearningJourney";
import { color, T, useLayout } from "@/ui/kit";
import { Page, Section } from "@/ui/Shell";
import { space } from "@/ui/theme";

export default function World() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useCatalogRevision();
  const w = worldById(id);
  const { endings, runs, active, words, discovered } = usePlayer();
  const { inner, fontScale } = useLayout();
  if (!w) return <Redirect href="/explore" />;
  const eps = inWorld(id);
  const groups = seriesInWorld(id);
  const recommendation = nextLesson(eps, runs, endings, active);
  const completed = eps.filter(ep => endings[ep.id]?.length).length;
  const next = recommendation?.action === "Replay" ? undefined : recommendation;
  const worldWords = new Set(eps.flatMap(ep => episodeById(ep.id)?.vocabulary.map(word => word.id) ?? []));
  const reviewCount = [...new Set([...words, ...discovered])].filter(word => worldWords.has(word) && glossary.has(word)).length;
  const columns = inner / fontScale >= 700 ? 2 : 1;
  return (
    <Page detail={{ title: w.title, back: "/explore", backLabel: "Back to worlds" }}>
      <WorldOverview world={w} episodes={eps} completed={completed} />
      {next && <Section title={next.action === "Continue" ? "Continue learning" : completed ? "Next lesson" : "Your first lesson"}>
        <RecommendedLesson episode={next.episode} resume={next.action === "Continue"} />
      </Section>}
      {eps.length > 0 && !next && <Section title="Journey complete">
        <T variant="secondary" tint={color.muted}>You’ve completed all available episodes in this world. Revisit a story or review your words.</T>
      </Section>}
      {reviewCount > 0 && <VocabularyReviewCard count={reviewCount} />}
      {groups.length > 0 && <Section title="Learning series">
        <View style={{ flexDirection: columns === 2 ? "row" : "column", flexWrap: "wrap", gap: space.sm }}>
          {groups.map(item => <View key={item.id} style={{ width: columns === 2 ? `49%` : "100%", flexGrow: columns === 2 ? 1 : 0 }}>
            <SeriesCard series={item} />
          </View>)}
        </View>
      </Section>}
    </Page>
  );
}
