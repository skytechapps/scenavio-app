import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { Search } from "lucide-react-native";
import { Sponsored } from "@/ads/AdManager";
import { catalog, languages, series, worlds } from "@/content/catalog";
import { episodeLanguage } from "@/story/journey";
import { usePlayer } from "@/player/store";
import { DiscoveryWorlds, EpisodeGrid, SeriesCard } from "@/ui/DiscoveryCards";
import { Page, Section } from "@/ui/Shell";
import { Chip, color, row, T } from "@/ui/kit";

export default function Explore() {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("All");
  const [level, setLevel] = useState("All");
  const [category, setCategory] = useState("All");
  const { selectedWorld } = usePlayer();
  const published = worlds.filter((world) => catalog.some((episode) => episode.world === world.id));
  const visibleWorlds = worlds.filter((world) => world.publicationStatus !== "draft" &&
    `${world.title} ${world.description} ${world.tags.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));
  const languageFor = (worldId: string, episode: typeof catalog[number]) => {
    const world = worlds.find((item) => item.id === worldId);
    return world ? episodeLanguage(episode, world) : undefined;
  };
  const availableLanguages = [...new Set(catalog.map((ep) => languageFor(ep.world, ep)).filter((item) => item !== undefined))];
  const levels = [...new Set(catalog.map((ep) => ep.level))];
  const categories = [...new Set([...published.flatMap((world) => world.tags), ...catalog.flatMap((ep) => [
    ...(ep.series ? [ep.series] : []), ...(ep.categories ?? []), ...(ep.tags ?? []),
  ])])];
  const matching = catalog.filter((ep) => {
    const world = published.find((item) => item.id === ep.world);
    if (!world) return false;
    const seriesTitle = series.find((item) => item.world === ep.world && item.id === ep.series)?.title ?? "";
    const text = `${ep.title} ${ep.location} ${ep.series ?? ""} ${seriesTitle} ${world.title}`.toLowerCase();
    return text.includes(query.trim().toLowerCase())
      && (language === "All" || languageFor(ep.world, ep) === language)
      && (level === "All" || ep.level === level)
      && (category === "All" || ep.series === category || world.tags.includes(category) ||
        ep.categories?.includes(category) || ep.tags?.includes(category));
  });
  return (
    <Page>
      <View style={{ gap: 6 }}>
        <T size={26} weight="heavy">Explore</T>
        <T size={14} tint={color.muted}>Find your next story and discover a new world.</T>
      </View>
      <View style={[row, { gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.panel }]}>
        <Search size={19} color={color.muted} />
        <TextInput accessibilityLabel="Search stories" placeholder="Search stories, worlds or series"
          placeholderTextColor={color.muted} value={query} onChangeText={setQuery}
          style={{ flex: 1, minHeight: 48, color: color.text, fontSize: 14 }} />
      </View>
      {visibleWorlds.some((world) => world.type !== "universal") && <Section title="Cultural worlds" compact>
        <DiscoveryWorlds items={visibleWorlds.filter((world) => world.type !== "universal")} active={selectedWorld} horizontal />
      </Section>}
      {visibleWorlds.some((world) => world.type === "universal") && <Section title="Universal worlds" compact>
        <DiscoveryWorlds items={visibleWorlds.filter((world) => world.type === "universal")} active={selectedWorld} horizontal />
      </Section>}
      {!visibleWorlds.length && <T tint={color.muted}>No worlds match your search.</T>}
      <View style={{ gap: 12 }}>
        <T size={20} weight="heavy">Discover stories</T>
        <T size={12} weight="bold" tint={color.muted}>LANGUAGE</T>
        <View style={[row, { gap: 8, flexWrap: "wrap" }]}>
          <Chip text="All" selected={language === "All"} onPress={() => setLanguage("All")} />
          {availableLanguages.map((item) => <Chip key={item} text={languages[item]} selected={language === item} onPress={() => setLanguage(item)} />)}
        </View>
        <T size={12} weight="bold" tint={color.muted}>DIFFICULTY</T>
        <View style={[row, { gap: 8, flexWrap: "wrap" }]}>
          <Chip text="All" selected={level === "All"} onPress={() => setLevel("All")} />
          {levels.map((item) => <Chip key={item} text={item} selected={level === item} onPress={() => setLevel(item)} />)}
        </View>
        {categories.length > 0 && <>
          <T size={12} weight="bold" tint={color.muted}>SERIES & CATEGORIES</T>
          <View style={[row, { gap: 8, flexWrap: "wrap" }]}>
            <Chip text="All" selected={category === "All"} onPress={() => setCategory("All")} />
            {categories.map((item) => <Chip key={item} text={item.replace(/[-_]/g, " ")} selected={category === item} onPress={() => setCategory(item)} />)}
          </View>
        </>}
        <T size={13} tint={color.muted}>{matching.length} {matching.length === 1 ? "story" : "stories"}</T>
        {series.filter((item) => matching.some((ep) => ep.world === item.world && ep.series === item.id)).map((item) =>
          <SeriesCard key={`${item.world}-${item.id}`} series={item} />)}
        {matching.length ? <EpisodeGrid items={matching} /> : <T tint={color.muted}>No stories match these filters. Try another search or filter.</T>}
      </View>
      <Sponsored />
    </Page>
  );
}
