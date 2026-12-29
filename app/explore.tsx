import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { Search, X } from "lucide-react-native";
import { Sponsored } from "@/ads/AdManager";
import { catalog, languages, series, worlds } from "@/content/catalog";
import { episodeLanguage } from "@/story/journey";
import { usePlayer } from "@/player/store";
import { DiscoveryWorlds, EpisodeCard, EpisodeRow, SeriesCard, useEpisodeGrid } from "@/ui/DiscoveryCards";
import { EmptyState, ListPage, Section } from "@/ui/Shell";
import { center, Chip, color, Hit, row, T, useLayout } from "@/ui/kit";
import { fonts, icon, size, space, surface, type } from "@/ui/theme";

export default function Explore() {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("All");
  const [level, setLevel] = useState("All");
  const [category, setCategory] = useState("All");
  const [focus, setFocus] = useState(false);
  const { compact } = useLayout();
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
  const { columns, cardWidth } = useEpisodeGrid(matching.length);
  const groups = [
    { label: "Language", items: ["All", ...availableLanguages], value: language, select: setLanguage },
    { label: "Difficulty", items: ["All", ...levels], value: level, select: setLevel },
    { label: "Series & categories", items: ["All", ...categories], value: category, select: setCategory },
  ];
  return (
    <ListPage data={matching} columns={columns} itemKey={ep => ep.id} footer={<Sponsored />}
      renderItem={({ item }) => columns === 1 ? <EpisodeRow episode={item} /> : <EpisodeCard episode={item} width={cardWidth} />}>
      <T variant="title">Explore</T>
      <View style={[surface, row, { gap: space.xs, paddingHorizontal: space.sm, borderColor: focus ? color.focus : color.line }]}>
        <Search size={icon.control} color={color.muted} />
        <TextInput accessibilityLabel="Search stories" placeholder="Search stories, worlds or series"
          placeholderTextColor={color.muted} value={query} onChangeText={setQuery}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} returnKeyType="search"
          style={{ flex: 1, minWidth: 0, minHeight: size.target, color: color.text, fontSize: type.body.size, fontFamily: fonts.regular }} />
        {!!query && <Hit label="Clear search" style={center} onPress={() => setQuery("")}><X size={icon.small} color={color.muted} /></Hit>}
      </View>
      {visibleWorlds.some((world) => world.type !== "universal") && <Section title="Cultural worlds" compact>
        <DiscoveryWorlds items={visibleWorlds.filter((world) => world.type !== "universal")} active={selectedWorld} horizontal />
      </Section>}
      {visibleWorlds.some((world) => world.type === "universal") && <Section title="Universal worlds" compact>
        <DiscoveryWorlds items={visibleWorlds.filter((world) => world.type === "universal")} active={selectedWorld} horizontal />
      </Section>}
      <Section title="Discover stories">
        <View style={{ flexDirection: compact ? "column" : "row", gap: space.xs }}>
          {groups.filter(group => group.items.length > 1).map(group =>
            <View key={group.label} style={{ flex: compact ? undefined : 1 }}>
              <T variant="label" tint={color.muted}>{group.label}</T>
              <View style={[row, { flexWrap: "wrap", columnGap: space.micro }]}>
                {group.items.map(value => <Chip key={value}
                  text={group.label === "Language" && value !== "All" ? languages[value as keyof typeof languages] : value.replace(/[-_]/g, " ")}
                  selected={group.value === value} onPress={() => group.select(value)} />)}
              </View>
            </View>)}
        </View>
        <T accessibilityLiveRegion="polite" variant="meta" tint={color.muted}>{matching.length} {matching.length === 1 ? "story" : "stories"}</T>
        {series.filter((item) => matching.some((ep) => ep.world === item.world && ep.series === item.id)).map((item) =>
          <SeriesCard key={`${item.world}-${item.id}`} series={item} />)}
        {!matching.length && <EmptyState pose="thinking" title="No matching stories" message="Try another title, language or difficulty."
          action="Reset search and filters" onPress={() => { setQuery(""); setLanguage("All"); setLevel("All"); setCategory("All"); }} />}
      </Section>
    </ListPage>
  );
}
