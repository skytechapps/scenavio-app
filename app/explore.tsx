import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Search, SlidersHorizontal, X, ArrowDownUp } from "lucide-react-native";
import { catalog, languages, series, worlds } from "@/content/catalog";
import { episodeTopic, exploreTopics, findLessons, emptyExploreFilters, type ExploreFilters, type ExploreSort } from "@/story/explore";
import { useCatalogRevision } from "@/story/liveCatalog";
import { ComingWorldCard, ExploreLessonCard, ExploreWorldCard, TopicCard } from "@/ui/ExploreCards";
import { SeriesCard } from "@/ui/DiscoveryCards";
import { EmptyState, ListPage, Section } from "@/ui/Shell";
import { Button, center, Chip, color, Hit, row, T, useLayout } from "@/ui/kit";
import { fonts, icon, layout, radius, size, space, surface, type } from "@/ui/theme";
import { useMotionPreference } from "@/ui/Motion";

type Mode = "Worlds" | "Lessons";
const sorts: ExploreSort[] = ["Learning order", "Shortest", "Difficulty"];

export default function Explore() {
  const revision = useCatalogRevision();
  const [mode, setMode] = useState<Mode>("Worlds");
  const offsets = useRef<Record<Mode, number>>({ Worlds: 0, Lessons: 0 });
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [filters, setFilters] = useState<ExploreFilters>(emptyExploreFilters);
  const [draft, setDraft] = useState<ExploreFilters>(emptyExploreFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [sort, setSort] = useState<ExploreSort>("Learning order");
  const [focus, setFocus] = useState(false);
  const { inner, fontScale } = useLayout();
  const reduced = useMotionPreference();
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 180);
    return () => clearTimeout(timer);
  }, [query]);
  const topics = useMemo(() => exploreTopics(catalog), [revision]);
  const matching = useMemo(() => findLessons(catalog, worlds, series, languages, debounced, filters, sort),
    [revision, debounced, filters, sort]);
  const allSearch = useMemo(() => findLessons(catalog, worlds, series, languages, debounced, emptyExploreFilters, "Learning order"),
    [revision, debounced]);
  const available = worlds.filter(world => catalog.some(ep => ep.world === world.id));
  const q = debounced.trim().toLocaleLowerCase();
  const visibleWorlds = available.filter(world => !q ||
    `${world.title} ${world.description} ${world.tags.join(" ")} ${languages[world.language]}`.toLocaleLowerCase().includes(q) ||
    allSearch.some(ep => ep.world === world.id));
  const coming = worlds.filter(world => world.publicationStatus !== "draft" && !available.some(item => item.id === world.id) &&
    (!q || `${world.title} ${world.description} ${world.tags.join(" ")}`.toLocaleLowerCase().includes(q)));
  const matchedSeries = q ? series.filter(group => catalog.some(ep => ep.world === group.world && ep.series === group.id) &&
    `${group.title} ${group.description ?? ""}`.toLocaleLowerCase().includes(q)) : [];
  const langOptions = [...new Set(catalog.map(ep => ep.language ?? worlds.find(w => w.id === ep.world)?.language).filter(Boolean))];
  const levelOptions = [...new Set(catalog.map(ep => ep.level))];
  const seriesOptions = series.filter(group => catalog.some(ep => ep.world === group.world && ep.series === group.id));
  const topicWidth = inner / fontScale >= 280 ? (inner - space.sm) / 2 : inner;
  const chipTopics = topics.slice(0, 12);
  if (filters.topic !== "All" && topics.includes(filters.topic) && !chipTopics.includes(filters.topic)) chipTopics.push(filters.topic);
  const openFilters = () => { setDraft(filters); setFilterOpen(true); };
  const chooseTopic = (topic: string) => { setFilters({ ...emptyExploreFilters, topic }); setMode("Lessons"); };

  return <>
    <ListPage data={mode === "Lessons" ? matching : []} itemKey={ep => ep.id}
      scrollKey={mode} restoreOffset={offsets.current[mode]} onScrollOffset={offset => { offsets.current[mode] = offset; }}
      renderItem={({ item }) => <ExploreLessonCard episode={item} />}>
      <T variant="title">Explore</T>
      <View style={[row, { gap: space.xs }]}>
        <View style={[surface, row, { flex: 1, minWidth: 0, gap: space.xs, paddingHorizontal: space.sm,
          borderColor: focus ? color.focus : color.line }]}>
          <Search size={icon.control} color={color.muted} />
          <TextInput accessibilityLabel="Search stories, topics or worlds" placeholder="Search stories, topics or worlds"
            placeholderTextColor={color.muted} value={query} onChangeText={setQuery}
            onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} returnKeyType="search"
            style={{ flex: 1, minWidth: 0, minHeight: size.target, color: color.text, fontSize: type.body.size, fontFamily: fonts.regular }} />
          {!!query && <Hit label="Clear search" style={center} onPress={() => setQuery("")}><X size={icon.small} color={color.muted} /></Hit>}
        </View>
        {mode === "Lessons" && <Hit label="Filter lessons" onPress={openFilters}
          style={[surface, center, { width: size.target, height: size.target }]}>
          <SlidersHorizontal size={icon.control} color={color.text} />
        </Hit>}
      </View>
      <View style={[surface, row, { padding: space.micro }]}>
        {(["Worlds", "Lessons"] as const).map(item => <Hit key={item} label={`${item} mode`} active={mode === item}
          onPress={() => setMode(item)} style={[center, { flex: 1, borderRadius: radius.control,
            backgroundColor: mode === item ? color.accent : color.transparent }]}>
          <T variant="button" tint={mode === item ? color.onPrimary : color.text}>{item}</T>
        </Hit>)}
      </View>
      {mode === "Worlds" ? <>
        {!!visibleWorlds.length && <Section title="Available worlds">
          <View style={{ gap: space.sm }}>{visibleWorlds.map(world =>
            <ExploreWorldCard key={world.id} world={world} episodes={catalog.filter(ep => ep.world === world.id)} />)}</View>
        </Section>}
        {!q && !!topics.length && <Section title="Discover by topic">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
            {topics.slice(0, 4).map(topic => <TopicCard key={topic} topic={topic} width={topicWidth} onPress={() => chooseTopic(topic)} />)}
          </View>
        </Section>}
        {!!matchedSeries.length && <Section title="Series">
          {matchedSeries.map(group => <SeriesCard key={`${group.world}/${group.id}`} series={group} />)}
        </Section>}
        {!!q && !!allSearch.length && <Section title="Lessons">
          {allSearch.slice(0, 3).map(ep => <ExploreLessonCard key={ep.id} episode={ep} />)}
          {allSearch.length > 3 && <Button text={`View all ${allSearch.length} lessons`} secondary onPress={() => { setFilters(emptyExploreFilters); setMode("Lessons"); }} />}
        </Section>}
        {!!coming.length && <Section title="Coming soon">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
            {coming.map(world => <ComingWorldCard key={world.id} world={world} width={Math.min(150, inner * .4)} />)}
          </ScrollView>
        </Section>}
        {!visibleWorlds.length && !matchedSeries.length && !allSearch.length && !coming.length &&
          <EmptyState pose="thinking" title="No matching worlds or lessons" message="Try another search." action="Clear search" onPress={() => setQuery("")} />}
      </> : <>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.micro }}>
          {["All", ...chipTopics].map(topic => <Chip key={topic} text={topic} selected={filters.topic === topic}
            onPress={() => setFilters(current => ({ ...current, topic }))} />)}
        </ScrollView>
        <View style={[row, { justifyContent: "space-between", gap: space.xs }]}>
          <T variant="meta" tint={color.muted} accessibilityLiveRegion="polite">{matching.length} {matching.length === 1 ? "lesson" : "lessons"}</T>
          <Hit label={`Sort lessons: ${sort}`} onPress={() => setSortOpen(true)}
            style={[surface, row, { paddingHorizontal: space.xs, gap: space.micro }]}>
            <ArrowDownUp size={icon.small} color={color.muted} /><T variant="meta">{sort}</T>
          </Hit>
        </View>
        {!matching.length && <EmptyState pose="thinking" title="No lessons found" message="Try another topic or clear your filters."
          action="Clear search and filters" onPress={() => { setQuery(""); setFilters(emptyExploreFilters); }} />}
      </>}
    </ListPage>
    <Modal transparent visible={filterOpen || sortOpen} animationType={reduced ? "none" : "fade"}
      onRequestClose={() => { setFilterOpen(false); setSortOpen(false); }}>
      <View style={{ flex: 1, backgroundColor: color.scrim, justifyContent: "flex-end", alignItems: "center" }}>
        <Pressable accessibilityLabel="Close dialog" onPress={() => { setFilterOpen(false); setSortOpen(false); }}
          style={{ flex: 1, alignSelf: "stretch" }} />
        <SafeAreaView edges={["bottom"]} style={{ width: "100%", maxWidth: layout.reading, maxHeight: "85%",
          backgroundColor: color.panel, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet }}>
          <View style={[row, { paddingHorizontal: space.md, paddingTop: space.sm, justifyContent: "space-between" }]}>
            <T variant="section">{filterOpen ? "Filter lessons" : "Sort lessons"}</T>
            <Hit label="Close" onPress={() => { setFilterOpen(false); setSortOpen(false); }} style={center}><X size={icon.control} color={color.text} /></Hit>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.md, gap: space.md }}>
            {filterOpen ? <>
              {[
                { title: "Language", key: "language" as const, values: ["All", ...langOptions as string[]], label: (v: string) => v === "All" ? "All" : languages[v as keyof typeof languages] },
                { title: "Level", key: "level" as const, values: ["All", ...levelOptions], label: (v: string) => v },
                { title: "Topic", key: "topic" as const, values: ["All", ...topics], label: (v: string) => v === "All" ? "All topics" : v },
                { title: "Series", key: "series" as const, values: ["All", ...seriesOptions.map(s => `${s.world}/${s.id}`)],
                  label: (v: string) => v === "All" ? "All series" : seriesOptions.find(s => `${s.world}/${s.id}` === v)?.title ?? v },
              ].map(group => <View key={group.key} style={{ gap: space.micro }}>
                <T variant="card">{group.title}</T>
                <View style={[row, { flexWrap: "wrap", gap: space.micro }]}>
                  {group.values.map(value => <Chip key={value} text={group.label(value)} selected={draft[group.key] === value}
                    onPress={() => setDraft(current => ({ ...current, [group.key]: value }))} />)}
                </View>
              </View>)}
            </> : sorts.map(value => <Chip key={value} text={value} selected={sort === value} onPress={() => { setSort(value); setSortOpen(false); }} />)}
          </ScrollView>
          {filterOpen && <View style={[row, { padding: space.md, gap: space.xs, justifyContent: "flex-end" }]}>
            <Button secondary text="Reset" onPress={() => setDraft(emptyExploreFilters)} />
            <Button text="Show lessons" onPress={() => { setFilters(draft); setFilterOpen(false); }} />
          </View>}
        </SafeAreaView>
      </View>
    </Modal>
  </>;
}
