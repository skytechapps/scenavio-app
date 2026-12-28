import React, { type PropsWithChildren } from "react";
import { ScrollView, View } from "react-native";
import { Bookmark, Check, ChevronRight, Play } from "lucide-react-native";
import { router } from "expo-router";
import { episodesInSeries, inWorld, languages, worldById } from "@/content/catalog";
import { toggle, usePlayer } from "@/player/store";
import type { EpisodeInfo, Series, World } from "@/story/schema";
import { Art, Button, center, color, Hit, row, T, useLayout } from "./kit";
import { grid, icon, layout, radius, size, space, surface } from "./theme";
import { WorldArtwork } from "./WorldArtwork";
import { OfflineButton } from "./OfflineButton";

export const play = (id: string) => router.push({ pathname: "/play", params: { id } });
export const openWorld = (id: string) => router.push({ pathname: "/world", params: { id } });

export function Save({ id, large, title }: { id: string; large?: boolean; title?: string }) {
  const saved = usePlayer((p) => p.saved.includes(id));
  return (
    <Hit
      label={`${saved ? "Remove from saved" : "Save episode"}${title ? `: ${title}` : ""}`}
      active={saved}
      style={[center, { borderRadius: radius.control, width: large ? size.nav : size.target }]}
      onPress={() => {
        const p = usePlayer.getState();
        p.update({ saved: toggle(p.saved, id) });
      }}
    >
      <Bookmark
        size={icon.control}
        color={saved ? color.accent : color.muted}
        fill={saved ? color.accent : color.transparent}
      />
    </Hit>
  );
}
export function Meta({ ep, language }: { ep: EpisodeInfo; language?: boolean }) {
  return (
    <T variant="meta" tint={color.muted}>
      {language ? `${languages[ep.language ?? worldById(ep.world).language]} · ` : ""}
      {ep.minutes} min · {ep.level}
    </T>
  );
}
function useEpisodeState(id: string) {
  return usePlayer((p) => (p.runs[id] ? "In progress" : p.endings[id]?.length ? "Completed" : "Not started"));
}
function Thumbnail({ name, position, compact }: { name: string; position?: string; compact?: boolean }) {
  return (
    <View
      style={{
        width: compact ? 88 : "100%",
        aspectRatio: size.artwork,
        overflow: "hidden",
        borderRadius: compact ? radius.small : 0,
        backgroundColor: color.elevated,
      }}
    >
      <Art name={name} position={position} />
    </View>
  );
}

/** Wide artwork alongside copy on tablets; in reading order above it on phones. */
export function DetailHero({ artwork, children }: PropsWithChildren<{ artwork: React.ReactNode }>) {
  const { width } = useLayout();
  const beside = width >= layout.tablet;
  return (
    <View
      style={[
        surface,
        { overflow: "hidden", flexDirection: beside ? "row" : "column", alignItems: "center" },
      ]}
    >
      <View
        style={{ width: beside ? "43%" : "100%", aspectRatio: size.artwork, backgroundColor: color.elevated }}
      >
        {artwork}
      </View>
      <View
        style={{
          width: beside ? undefined : "100%",
          flex: beside ? 1 : undefined,
          padding: space.md,
          gap: space.xs,
        }}
      >
        {children}
      </View>
    </View>
  );
}
export function FeaturedLesson({
  episode,
  action,
  description,
}: {
  episode: EpisodeInfo;
  action: string;
  description?: string;
}) {
  const { width, fontScale } = useLayout();
  return (
    <DetailHero artwork={<Art name={episode.image} position={episode.imagePosition} />}>
      <T variant="section">{episode.title}</T>
      {!!description && (
        <T variant="secondary" tint={color.muted}>
          {description}
        </T>
      )}
      <View
        style={[
          row,
          {
            flexWrap: "wrap",
            gap: space.xs,
            justifyContent: "space-between",
            alignItems: width / fontScale < 300 ? "flex-start" : "center",
          },
        ]}
      >
        <Meta ep={episode} />
        <Button text={`${action} lesson`} icon={Play} onPress={() => play(episode.id)} />
      </View>
    </DetailHero>
  );
}
export function SeriesCard({ series }: { series: Series }) {
  const episodes = episodesInSeries(series.world, series.id);
  const completed = usePlayer((p) => episodes.filter((ep) => p.endings[ep.id]?.length).length);
  return (
    <Hit
      label={`Open series ${series.title}`}
      onPress={() => router.push({ pathname: "/series", params: { world: series.world, id: series.id } })}
      style={[surface, row, { padding: space.sm, gap: space.sm }]}
    >
      <View style={{ width: 80, aspectRatio: size.artwork, borderRadius: radius.small, overflow: "hidden" }}>
        <WorldArtwork name={series.image} />
      </View>
      <View style={{ flex: 1, gap: space.micro }}>
        <T variant="card">{series.title}</T>
        {!!series.description && (
          <T variant="secondary" tint={color.muted}>
            {series.description}
          </T>
        )}
        <T variant="meta" tint={episodes.length ? color.muted : color.accent}>
          {episodes.length
            ? `${episodes.length} ${episodes.length === 1 ? "episode" : "episodes"} · ${completed} completed`
            : "Coming soon"}
        </T>
      </View>
      <ChevronRight size={icon.small} color={color.muted} />
    </Hit>
  );
}

export function EpisodeRow({
  episode,
  ordinal,
  description,
}: {
  episode: EpisodeInfo;
  ordinal?: number;
  description?: boolean;
}) {
  const state = useEpisodeState(episode.id);
  const { fontScale, width } = useLayout();
  const stacked = width / fontScale < 260;
  return (
    <View
      style={[
        surface,
        row,
        { paddingHorizontal: space.xs, maxWidth: layout.reading, flexWrap: "wrap", gap: 2 },
      ]}
    >
      <Hit
        label={`Play ${episode.title}`}
        onPress={() => play(episode.id)}
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: stacked ? "column" : "row",
          alignItems: stacked ? "flex-start" : "center",
          gap: space.sm,
          paddingVertical: space.sm,
        }}
      >
        <Thumbnail name={episode.image} position={episode.imagePosition} compact />
        <View style={{ flex: stacked ? undefined : 1, gap: space.micro }}>
          {ordinal !== undefined && (
            <T variant="label" tint={color.accent}>
              Episode {ordinal}
            </T>
          )}
          <T variant="card">{episode.title}</T>
          {description && (
            <T variant="secondary" tint={color.muted}>
              {episode.description || episode.location}
            </T>
          )}
          <Meta ep={episode} />
          <T variant="meta" tint={state === "Completed" ? color.green : color.muted}>
            {state}
          </T>
        </View>
      </Hit>
      <Save id={episode.id} title={episode.title} />
      <OfflineButton ep={episode} />
    </View>
  );
}
export function EpisodeCard({ episode, width }: { episode: EpisodeInfo; width: number }) {
  const state = useEpisodeState(episode.id);
  return (
    <View style={[surface, { width, overflow: "hidden", justifyContent: "space-between" }]}>
      <Hit label={`Play ${episode.title}`} onPress={() => play(episode.id)} style={{ flexGrow: 1 }}>
        <Thumbnail name={episode.image} position={episode.imagePosition} />
        <View style={{ paddingHorizontal: space.sm, paddingTop: space.xs, gap: space.micro }}>
          {episode.series && (
            <T variant="label" tint={color.accent}>
              {episode.series.replace(/[-_]/g, " ")}
              {episode.episode_number != null ? ` · ${episode.episode_number}` : ""}
            </T>
          )}
          <T variant="card">{episode.title}</T>
          <Meta ep={episode} />
        </View>
      </Hit>
      <View style={[row, { justifyContent: "space-between", paddingLeft: space.sm }]}>
        <T variant="meta" style={{ flex: 1, flexShrink: 1 }} tint={state === "Completed" ? color.green : color.muted}>
          {state}
        </T>
        <Save id={episode.id} title={episode.title} />
        <OfflineButton ep={episode} />
      </View>
    </View>
  );
}
export function useEpisodeGrid(count: number, availableWidth?: number) {
  const { inner, fontScale } = useLayout();
  return grid(availableWidth ?? inner, count, layout.episodeMin, fontScale, 4);
}
export function EpisodeGrid({ items }: { items: EpisodeInfo[] }) {
  const { inner } = useLayout();
  const [measured, measure] = React.useState<number>();
  const { columns, cardWidth } = useEpisodeGrid(items.length, measured ?? inner);
  return (
    <View
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
      style={{ flexDirection: columns === 1 ? "column" : "row", flexWrap: "wrap", gap: space.sm }}
    >
      {items.map((episode) =>
        columns === 1 ? (
          <EpisodeRow key={episode.id} episode={episode} />
        ) : (
          <EpisodeCard key={episode.id} episode={episode} width={cardWidth} />
        ),
      )}
    </View>
  );
}

const homeWorldSummaries: Record<string, string> = {
  japan: "My First Days in Japan: meet the Tanaka family and ...",
};

function WorldCard({
  world,
  active,
  width,
  horizontal,
  featured,
  descriptionLines,
  description,
}: {
  world: World;
  active: boolean;
  width: number;
  horizontal: boolean;
  featured: boolean;
  descriptionLines?: number;
  description?: string;
}) {
  const episodes = inWorld(world.id);
  const completed = usePlayer((p) => episodes.filter((ep) => p.endings[ep.id]?.length).length);
  const status = episodes.length ? `${completed} of ${episodes.length} complete` : "Coming soon";
  return (
    <Hit
      label={`${world.title}, ${episodes.length ? `${completed} of ${episodes.length} episodes complete` : "coming soon"}`}
      active={active}
      onPress={() => openWorld(world.id)}
      style={[surface, { width, overflow: "hidden", flexDirection: horizontal ? "row" : "column" }]}
    >
      <View
        style={{
          width: horizontal ? Math.min(width * 0.34, 168) : "100%",
          aspectRatio: size.artwork,
          alignSelf: "center",
          backgroundColor: color.elevated,
        }}
      >
        <WorldArtwork name={world.cover} />
      </View>
      <View
        style={{
          padding: space.sm,
          gap: space.micro,
          justifyContent: "center",
          flex: horizontal ? 1 : undefined,
        }}
      >
        <T variant="card">{world.title}</T>
        {featured && (
          <T variant="secondary" tint={color.muted} numberOfLines={descriptionLines} ellipsizeMode="tail">
            {description ?? world.description}
          </T>
        )}
        <View style={[row, { gap: space.micro }]}>
          {active && <Check size={icon.small} color={color.accent} />}
          <T variant="meta" style={{ flexShrink: 1 }} tint={episodes.length ? color.muted : color.accent}>
            {status}
          </T>
        </View>
      </View>
    </Hit>
  );
}
export function DiscoveryWorlds({
  items,
  active,
  horizontal = false,
  featured = false,
  homeFeatured = false,
}: {
  items: World[];
  active?: string;
  horizontal?: boolean;
  featured?: boolean;
  homeFeatured?: boolean;
}) {
  const { inner, phone, fontScale } = useLayout();
  const [measured, measure] = React.useState<number>();
  const width = measured ?? inner;
  const rail = phone && (horizontal || homeFeatured) && items.length > 1 && fontScale < 1.5;
  const { columns, cardWidth } = grid(width, items.length, layout.worldMin, fontScale, 4);
  const render = (world: World) => (
    <WorldCard
      key={world.id}
      world={world}
      active={world.id === active}
      featured={featured}
      descriptionLines={homeFeatured ? 2 : undefined}
      description={homeFeatured ? homeWorldSummaries[world.id] : undefined}
      width={rail ? Math.min(homeFeatured ? 300 : 256, width - space.major) : cardWidth}
      horizontal={
        !homeFeatured && (rail ||
        (horizontal && !phone) ||
        (columns === 1 && (!featured || width > layout.cardMax * 1.5)) ||
        (!phone && cardWidth > layout.cardMax))
      }
    />
  );
  return (
    <View onLayout={(e) => measure(e.nativeEvent.layout.width)}>
      {rail ? (
        <ScrollView
          horizontal
          accessibilityLabel={homeFeatured ? "Explore worlds" : undefined}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: space.sm }}
        >
          {items.map(render)}
        </ScrollView>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>{items.map(render)}</View>
      )}
    </View>
  );
}
