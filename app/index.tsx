import React, { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { BookMarked, Check, ChevronDown, Play, Sparkles } from "lucide-react-native";
import { catalog, languages, series, worlds } from "@/content/catalog";
import { episodeById, glossary } from "@/content/pack";
import { day, usePlayer } from "@/player/store";
import { journeyEpisodes, journeys, nextLesson } from "@/story/journey";
import { play } from "@/ui/Cards";
import { DiscoveryWorlds, EpisodeGrid } from "@/ui/DiscoveryCards";
import { Art, Button, center, color, Hit, row, T, useLayout } from "@/ui/kit";
import { Page, Section } from "@/ui/Shell";

export default function Home() {
  const { phone } = useLayout();
  const { fontScale } = useWindowDimensions();
  const [selecting, select] = useState(false);
  const { selectedWorld, selectedLanguage, selectedSeries, active, runs, endings, words, lastDay, update } = usePlayer();
  const options = journeys(worlds, catalog);
  const current = options.find((item) => item.world.id === selectedWorld && item.language === selectedLanguage)
    ?? options.find((item) => item.world.id === selectedWorld)
    ?? options.find((item) => catalog.some((ep) => ep.id === active && ep.world === item.world.id &&
      (ep.language ?? item.world.language) === item.language))
    ?? options[0];
  const journeyOptions = options.flatMap((item) => {
    const available = journeyEpisodes(catalog, item);
    const groups = series.filter((group) => group.world === item.world.id && available.some((episode) => episode.series === group.id));
    return [{ ...item, series: undefined as string | undefined }, ...groups.map((group) => ({ ...item, series: group.id }))];
  });
  const currentSeries = selectedSeries && current ? series.find((group) =>
    group.world === current.world.id && group.id === selectedSeries &&
    journeyEpisodes(catalog, current).some((episode) => episode.series === group.id)) : undefined;
  const journeyName = current ? `${current.world.title}${currentSeries ? ` · ${currentSeries.title}` : ""} · ${languages[current.language]}` : "";
  const episodes = current ? journeyEpisodes(catalog, current).filter((episode) => !currentSeries || episode.series === currentSeries.id) : [];
  const next = nextLesson(episodes, runs, endings, active);
  const upcoming = episodes.filter((episode) => episode.id !== next?.episode.id && !endings[episode.id]?.length);
  const savedWords = current ? words.filter((id) => glossary.get(id)?.language === current.language).length : 0;
  const done = lastDay === day();
  const sideBySide = fontScale < 1.5;
  const caption = next ? episodeById(next.episode.id)?.intro?.caption : undefined;

  return (
    <Page>
      {current ? (
        <View style={{ gap: 8 }}>
          <T size={11} weight="bold" tint={color.muted} style={{ letterSpacing: 0.7 }}>YOUR LEARNING JOURNEY</T>
          {journeyOptions.length === 1 ? (
            <T size={16} weight="bold">{journeyName}</T>
          ) : (
            <>
              <Hit label={`Change learning journey, ${journeyName}`}
                onPress={() => select(!selecting)} style={[row, { alignSelf: "flex-start", minHeight: 48, gap: 8 }]}>
                <T size={16} weight="bold" style={{ flexShrink: 1 }}>{journeyName}</T>
                <ChevronDown size={18} color={color.accent} />
              </Hit>
              {selecting && <View style={{ borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.panel }}>
                {journeyOptions.map((item) => {
                  const group = series.find((entry) => entry.world === item.world.id && entry.id === item.series);
                  const label = `${item.world.title}${group ? ` · ${group.title}` : " · All stories"} · ${languages[item.language]}`;
                  const chosen = item.world.id === current.world.id && item.language === current.language && item.series === currentSeries?.id;
                  return <Hit key={`${item.world.id}-${item.language}-${item.series ?? "all"}`} label={label}
                    active={chosen}
                    onPress={() => { update({ selectedWorld: item.world.id, selectedLanguage: item.language, selectedSeries: item.series }); select(false); }}
                    style={[row, { minHeight: 48, paddingHorizontal: 14, gap: 10 }]}>
                    <T style={{ flex: 1 }} size={14}>{label}</T>
                    {chosen && <Check size={18} color={color.accent} />}
                  </Hit>;
                })}
              </View>}
            </>
          )}
        </View>
      ) : <T tint={color.muted}>No learning journeys are available yet.</T>}

      {next && <Section title="Your next lesson">
        <View style={{ backgroundColor: color.panel, borderWidth: 1, borderColor: color.line, borderRadius: 16, overflow: "hidden", flexDirection: phone ? "column" : "row" }}>
          <View style={{ width: phone ? "100%" : "42%", aspectRatio: phone ? 2.25 : 16 / 9, backgroundColor: color.elevated }}>
            <Art name={next.episode.image} position={next.episode.imagePosition} />
          </View>
          <View style={{ flex: phone ? undefined : 1, padding: phone ? 12 : 16, gap: phone ? 7 : 9, justifyContent: "center", alignItems: "flex-start" }}>
            <T size={phone ? 17 : 23} weight="heavy">{next.episode.title}</T>
            <T size={12} tint={color.muted} style={{ lineHeight: 17 }}>{next.episode.description || caption || next.episode.location}</T>
            <T size={11} tint={color.secondary}>{next.episode.minutes} min · {next.episode.level}</T>
            <View style={{ marginTop: 1 }}>
              <Button text={`${next.action} lesson`} icon={Play} onPress={() => play(next.episode.id)} />
            </View>
          </View>
        </View>
      </Section>}

      <View style={{ gap: 8 }}>
        <T size={12} weight="bold" tint={color.muted} style={{ letterSpacing: 0.5 }}>DAILY LEARNING</T>
        <View style={{ flexDirection: sideBySide ? "row" : "column", backgroundColor: color.panel, borderRadius: 14, borderWidth: 1, borderColor: color.line }}>
          <Hit label={`Daily goal, ${done ? 1 : 0} of 1 episode complete`}
            onPress={() => next && play(next.episode.id)}
            disabled={!next}
            style={[row, { flex: sideBySide ? 1 : undefined, minHeight: 60, paddingHorizontal: 12, gap: 9 }]}>
            <Sparkles size={17} color={color.accent} />
            <View style={{ flex: 1, gap: 2 }}>
              <T size={12} weight="bold">Daily goal</T>
              <T size={11} tint={color.muted}>{done ? "Completed today" : "1 episode today"}</T>
            </View>
            <T size={13} weight="bold" tint={done ? color.green : color.text}>{done ? "1/1" : "0/1"}</T>
          </Hit>
          <View style={sideBySide
            ? { width: 1, marginVertical: 12, backgroundColor: color.line }
            : { height: 1, marginHorizontal: 12, backgroundColor: color.line }} />
          <Hit label={`${savedWords} ${current ? languages[current.language] : ""} words saved`} onPress={() => router.push("/vocabulary")}
            style={[row, { flex: sideBySide ? 1 : undefined, minHeight: 60, paddingHorizontal: 12, gap: 9 }]}>
            <BookMarked size={17} color={color.accent} />
            <View style={{ flex: 1, gap: 2 }}>
              <T size={12} weight="bold">Words saved</T>
              <T size={11} tint={color.muted}>{current ? languages[current.language] : "Your collection"}</T>
            </View>
            <T size={13} weight="bold">{savedWords}</T>
          </Hit>
        </View>
      </View>

      {worlds.length > 0 && <Section title="Explore worlds" link="View all" onPress={() => router.push("/explore")}>
        <DiscoveryWorlds items={worlds.filter((world) => world.publicationStatus !== "draft").slice(0, 2)} active={current?.world.id} featured />
      </Section>}

      {upcoming.length > 0 && <Section title="Up next"><EpisodeGrid items={upcoming.slice(0, 4)} /></Section>}
      {next?.action === "Replay" && <View style={[center, { padding: 16, gap: 6 }]}>
        <T size={15} weight="bold">Journey complete</T>
        <T size={13} tint={color.muted}>Replay a lesson to explore another path.</T>
      </View>}
    </Page>
  );
}
