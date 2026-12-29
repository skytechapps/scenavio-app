import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { Redirect, router } from "expo-router";
import { Check, ChevronDown } from "lucide-react-native";
import { Sponsored } from "@/ads/AdManager";
import { catalog, languages, series, worlds } from "@/content/catalog";
import { episodeById, glossary } from "@/content/pack";
import { day, usePlayer } from "@/player/store";
import { journeyEpisodes, journeys, nextLesson } from "@/story/journey";
import { play } from "@/ui/Cards";
import { DiscoveryWorlds, EpisodeCard, FeaturedLesson, UpNext } from "@/ui/DiscoveryCards";
import { recentlyPublished, useCatalogRevision } from "@/story/liveCatalog";
import { DailyProgress } from "@/ui/DailyProgress";
import { color, Hit, row, T, useLayout } from "@/ui/kit";
import { icon, space, surface } from "@/ui/theme";
import { Page, Section } from "@/ui/Shell";

export default function Home() {
  const { compact, inner } = useLayout();
  useCatalogRevision();
  const [selecting, select] = useState(false);
  const {
    selectedWorld,
    selectedLanguage,
    selectedSeries,
    active,
    runs,
    endings,
    words,
    lastDay,
    onboardingComplete,
    update,
  } = usePlayer();
  const options = journeys(worlds, catalog);
  const current =
    options.find((item) => item.world.id === selectedWorld && item.language === selectedLanguage) ??
    options.find((item) => item.world.id === selectedWorld) ??
    options.find((item) =>
      catalog.some(
        (ep) =>
          ep.id === active &&
          ep.world === item.world.id &&
          (ep.language ?? item.world.language) === item.language,
      ),
    ) ??
    options[0];
  const journeyOptions = options.flatMap((item) => {
    const available = journeyEpisodes(catalog, item);
    const groups = series.filter(
      (group) => group.world === item.world.id && available.some((episode) => episode.series === group.id),
    );
    return [
      { ...item, series: undefined as string | undefined },
      ...groups.map((group) => ({ ...item, series: group.id })),
    ];
  });
  const currentSeries =
    selectedSeries && current
      ? series.find(
          (group) =>
            group.world === current.world.id &&
            group.id === selectedSeries &&
            journeyEpisodes(catalog, current).some((episode) => episode.series === group.id),
        )
      : undefined;
  const journeyName = current
    ? `${current.world.title}${currentSeries ? ` · ${currentSeries.title}` : ""} · ${languages[current.language]}`
    : "";
  const episodes = current
    ? journeyEpisodes(catalog, current).filter(
        (episode) => !currentSeries || episode.series === currentSeries.id,
      )
    : [];
  const next = nextLesson(episodes, runs, endings, active);
  const upcoming = episodes.filter(
    (episode) => episode.id !== next?.episode.id && !endings[episode.id]?.length,
  );
  const savedWords = current
    ? words.filter((id) => glossary.get(id)?.language === current.language).length
    : 0;
  const done = lastDay === day();
  const needsPersonalization = !onboardingComplete;
  const featuredWorlds = worlds.filter((world) => world.publicationStatus !== "draft").slice(0, 2);
  const caption = next ? episodeById(next.episode.id)?.intro?.caption : undefined;
  const newlyAdded = recentlyPublished().filter((episode) => !current || episode.world === current.world.id);

  // Do not interrupt existing learners or discard their progress.
  if (!onboardingComplete && !active && !lastDay && !selectedWorld && !words.length && !Object.keys(runs).length) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Page>
      {featuredWorlds.length > 0 && (
        <Section title="Explore worlds" link="View all" onPress={() => router.push("/explore")}>
          <DiscoveryWorlds items={featuredWorlds} active={current?.world.id} featured homeFeatured />
        </Section>
      )}

      {current ? (
        <View>
          <View style={[row, { justifyContent: "space-between", flexWrap: "wrap" }]}>
            <T variant="label" tint={color.muted}>
              Learning journey
            </T>
            {needsPersonalization && (
              <Hit
                label="Personalize your learning journey"
                onPress={() => router.push("/onboarding")}
                style={{ justifyContent: "center" }}
              >
                <T variant="button" tint={color.accent}>
                  Personalize
                </T>
              </Hit>
            )}
          </View>
          {journeyOptions.length === 1 ? (
            <T variant="section">{journeyName}</T>
          ) : (
            <>
              <Hit
                label={`Change learning journey, ${journeyName}`}
                expanded={selecting}
                onPress={() => select(!selecting)}
                style={[row, { alignSelf: "flex-start", gap: space.xs }]}
              >
                <T variant="section" style={{ flexShrink: 1 }}>
                  {journeyName}
                </T>
                <ChevronDown size={icon.small} color={color.accent} />
              </Hit>
              {selecting && (
                <View style={surface}>
                  {journeyOptions.map((item) => {
                    const group = series.find(
                      (entry) => entry.world === item.world.id && entry.id === item.series,
                    );
                    const label = `${item.world.title}${group ? ` · ${group.title}` : " · All stories"} · ${languages[item.language]}`;
                    const chosen =
                      item.world.id === current.world.id &&
                      item.language === current.language &&
                      item.series === currentSeries?.id;
                    return (
                      <Hit
                        key={`${item.world.id}-${item.language}-${item.series ?? "all"}`}
                        label={label}
                        active={chosen}
                        onPress={() => {
                          update({
                            selectedWorld: item.world.id,
                            selectedLanguage: item.language,
                            selectedSeries: item.series,
                          });
                          select(false);
                        }}
                        style={[row, { paddingHorizontal: space.sm, gap: space.xs }]}
                      >
                        <T style={{ flex: 1 }} size={14}>
                          {label}
                        </T>
                        {chosen && <Check size={18} color={color.accent} />}
                      </Hit>
                    );
                  })}
                </View>
              )}
            </>
          )}
        </View>
      ) : (
        <T tint={color.muted}>No learning journeys are available yet.</T>
      )}

      <View style={{ flexDirection: compact ? "column" : "row", gap: space.md }}>
        {next && (
          <View style={{ flex: compact ? undefined : 2 }}>
            <Section title={next.action === "Continue" ? "Continue learning" : "Your next lesson"}>
              <FeaturedLesson
                episode={next.episode}
                action={next.action}
                description={next.episode.description || caption || next.episode.location}
              />
            </Section>
          </View>
        )}
        <View style={{ flex: compact ? undefined : 1 }}>
          <Section title="Daily learning">
            <DailyProgress
              done={done}
              saved={savedWords}
              language={current && languages[current.language]}
              lesson={next ? () => play(next.episode.id) : undefined}
              stacked={!compact}
            />
          </Section>
        </View>
      </View>

      {newlyAdded.length > 0 && (
        <Section title="Recently added">
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: space.sm, paddingBottom: space.xs }}
            accessibilityLabel="Recently added episodes">
            {newlyAdded.map((episode) => (
              <EpisodeCard key={episode.id} episode={episode} width={Math.min(230, Math.max(160, inner * 0.7))} />
            ))}
          </ScrollView>
        </Section>
      )}
      {upcoming.length > 0 && (
        <Section title="Up next">
          <UpNext items={upcoming.slice(0, 4)} />
        </Section>
      )}
      {next?.action === "Replay" && (
        <View style={{ gap: space.micro }}>
          <T size={15} weight="bold">
            Journey complete
          </T>
          <T size={13} tint={color.muted}>
            Replay a lesson to explore another path.
          </T>
        </View>
      )}
      <Sponsored />
    </Page>
  );
}
