import React, { useState } from "react";
import { ScrollView, useWindowDimensions, View, type DimensionValue } from "react-native";
import { Bookmark, Check, ChevronRight } from "lucide-react-native";
import { episodesInSeries, inWorld } from "@/content/catalog";
import { router } from "expo-router";
import { toggle, usePlayer } from "@/player/store";
import type { EpisodeInfo, Series, World } from "@/story/schema";
import { openWorld, play } from "./Cards";
import { Art, center, color, Hit, row, T } from "./kit";
import { WorldArtwork } from "./WorldArtwork";

const border = { borderWidth: 1, borderColor: color.line, borderRadius: 16, backgroundColor: color.panel } as const;

export function SeriesCard({ series }: { series: Series }) {
  const { endings } = usePlayer();
  const episodes = episodesInSeries(series.world, series.id);
  const completed = episodes.filter((episode) => endings[episode.id]?.length).length;
  return (
    <Hit label={`Open series ${series.title}`} onPress={() => router.push({ pathname: "/series", params: { world: series.world, id: series.id } })}
      style={[border, row, { minHeight: 96, overflow: "hidden" }]}>
      <View style={{ width: 112, aspectRatio: 16 / 9, marginLeft: 12, borderRadius: 8, overflow: "hidden", backgroundColor: color.elevated }}>
        <WorldArtwork name={series.image} />
      </View>
      <View style={{ flex: 1, padding: 12, gap: 5 }}>
        <T size={15} weight="bold">{series.title}</T>
        {!!series.description && <T size={12} tint={color.muted} numberOfLines={2}>{series.description}</T>}
        <T size={12} tint={episodes.length ? color.muted : color.accent}>
          {episodes.length ? `${episodes.length} ${episodes.length === 1 ? "episode" : "episodes"} · ${completed} completed` : "Coming soon"}
        </T>
      </View>
      <View style={{ paddingRight: 12 }}><ChevronRight size={18} color={color.muted} /></View>
    </Hit>
  );
}

export function EpisodeCard({ episode, width }: { episode: EpisodeInfo; width: number }) {
  const { saved, endings, runs, update } = usePlayer();
  const isSaved = saved.includes(episode.id);
  const state = runs[episode.id] ? "In progress" : endings[episode.id]?.length ? "Completed" : "Not started";
  return (
    <View style={[border, { width, overflow: "hidden" }]}>
      <Hit label={`Play ${episode.title}`} onPress={() => play(episode.id)} style={{ width: "100%" }}>
        <View style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: color.elevated }}>
          <Art name={episode.image} position={episode.imagePosition} />
        </View>
        <View style={{ paddingHorizontal: 12, paddingTop: 11, gap: 5 }}>
          <T size={10} weight="bold" tint={color.accent} numberOfLines={1}>
            {episode.series && episode.episode_number != null
              ? `${episode.series.replace(/[-_]/g, " ")} · EP ${episode.episode_number}`
              : "STORY"}
          </T>
          <T size={15} weight="bold" numberOfLines={2} style={{ minHeight: 40, lineHeight: 20 }}>{episode.title}</T>
          <T size={12} tint={color.muted}>{episode.minutes} min · {episode.level}</T>
        </View>
      </Hit>
      <View style={[row, { paddingLeft: 12, paddingRight: 4, justifyContent: "space-between", minHeight: 48 }]}>
        <T size={11} tint={state === "Completed" ? color.green : color.muted} style={{ flex: 1 }}>{state}</T>
        <Hit
          label={`${isSaved ? "Remove from saved" : "Save episode"}: ${episode.title}`}
          active={isSaved}
          onPress={() => update({ saved: toggle(saved, episode.id) })}
          style={[center, { width: 48, height: 48 }]}
        >
          <Bookmark size={19} color={isSaved ? color.accent : color.secondary} fill={isSaved ? color.accent : color.transparent} />
        </Hit>
      </View>
    </View>
  );
}

export function EpisodeGrid({ items }: { items: EpisodeInfo[] }) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const columns = width < 280 || fontScale >= 1.6 ? 1 : width < 600 ? 2 : width < 900 ? 3 : Math.min(5, Math.floor((width + 12) / 240));
  const cardWidth = Math.min(280, Math.max(0, (width - (columns - 1) * 12) / columns));
  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
      {width > 0 && items.map((episode) => <EpisodeCard key={episode.id} episode={episode} width={cardWidth} />)}
    </View>
  );
}

function WorldCard({ world, horizontal, featured, width, active }: { world: World; horizontal?: boolean; featured?: boolean; width: DimensionValue; active?: boolean }) {
  const { endings } = usePlayer();
  const episodes = inWorld(world.id);
  const completed = episodes.filter((ep) => endings[ep.id]?.length).length;
  const planned = world.publicationStatus === "coming-soon" || episodes.length === 0;
  return (
    <Hit label={planned ? `${world.title}, coming soon` : `${world.title}, ${completed} of ${episodes.length} episodes complete`} onPress={() => openWorld(world.id)}
      style={[border, { width, overflow: "hidden", borderColor: active ? color.accent : color.line, flexDirection: horizontal ? "row" : "column" }]}>
      <View style={horizontal
        ? { width: featured ? 150 : 84, minHeight: featured ? 180 : 78, backgroundColor: color.elevated }
        : { width: "100%", aspectRatio: 16 / 9, backgroundColor: color.elevated }}>
        <WorldArtwork name={world.cover} />
      </View>
      <View style={[{ padding: horizontal ? (featured ? 16 : 9) : 12, gap: horizontal ? (featured ? 7 : 3) : 6, flex: horizontal ? 1 : undefined, justifyContent: "center" }]}>
        <T size={featured ? (horizontal ? 22 : 17) : 15} weight="bold" numberOfLines={2}>{world.title}</T>
        {featured && <T size={12} tint={color.muted} numberOfLines={3} style={{ lineHeight: 16 }}>
          {world.description}
        </T>}
        <View style={[row, { gap: 5 }]}>
          {completed > 0 && <Check size={featured ? 15 : 13} color={color.green} />}
          <T size={featured ? 13 : 12} tint={planned ? color.accent : color.muted}>{planned ? "Coming soon" : `${completed} of ${episodes.length} complete`}</T>
        </View>
      </View>
      {horizontal && <View style={[center, { paddingRight: featured ? 12 : 8 }]}><ChevronRight size={featured ? 21 : 18} color={color.muted} /></View>}
    </Hit>
  );
}

export function DiscoveryWorlds({ items, active, horizontal = false, featured = false }: { items: World[]; active?: string; horizontal?: boolean; featured?: boolean }) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const single = items.length === 1;
  const scrolling = horizontal && !featured && width > 0 && width < 700 && !single && fontScale < 1.6;
  const columns = width < 300 || fontScale >= 1.6 ? 1 : width < 700 ? 2 : width < 1000 ? 3 : 4;
  const cardWidth = scrolling
    ? Math.min(featured ? 420 : 240, width - (featured ? 0 : 72))
    : Math.min(featured ? 340 : 280, (width - (columns - 1) * 12) / columns);
  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && (single
         ? <WorldCard world={items[0]} width="100%" horizontal={!featured} featured={featured} active={items[0].id === active} />
         : scrolling
           ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
               {items.map((world) => <WorldCard key={world.id} world={world} width={cardWidth} active={world.id === active} horizontal featured={featured} />)}
             </ScrollView>
           : <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
               {items.map((world) => <WorldCard key={world.id} world={world} width={cardWidth} active={world.id === active} featured={featured} />)}
             </View>)}
    </View>
  );
}
