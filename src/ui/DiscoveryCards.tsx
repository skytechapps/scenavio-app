import React, { type PropsWithChildren } from "react";
import { ScrollView, View } from "react-native";
import { Bookmark, Check, ChevronRight, Play } from "lucide-react-native";
import { router } from "expo-router";
import { episodesInSeries, inWorld, languages, worldById } from "@/content/catalog";
import { toggle, usePlayer } from "@/player/store";
import type { EpisodeInfo, Series, World } from "@/story/schema";
import { Art, center, color, Hit, Meter, row, T, useLayout } from "./kit";
import { grid, icon, layout, radius, size, space, surface } from "./theme";
import { WorldArtwork } from "./WorldArtwork";
import { OfflineButton } from "./OfflineButton";
import { learningFor } from "@/story/learningMetadata";
import { CompactArtworkLayout } from "./CompactArtworkLayout";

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

/** Short summary beside artwork; variable-length content uses the full card width. */
export function DetailHero({ artwork, summary, children }: PropsWithChildren<{ artwork: React.ReactNode; summary: React.ReactNode }>) {
  return (
    <View style={[surface, { padding: space.sm }]}>
      <CompactArtworkLayout artwork={artwork} summary={summary}>
        {children}
      </CompactArtworkLayout>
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
  const { width, inner, fontScale } = useLayout();
  const beside = width >= layout.tablet;
  const compactAction = !beside && inner / fontScale < 320;
  return (
    <Hit label={`${action} lesson: ${episode.title}, ${episode.minutes} min, ${episode.level}`}
      onPress={() => play(episode.id)}
      style={[surface, { overflow: "hidden", flexDirection: beside ? "row" : "column" }]}>
      <View style={{ width: beside ? "43%" : "100%", aspectRatio: size.artwork, backgroundColor: color.elevated }}>
        <Art name={episode.image} position={episode.imagePosition} />
        <View style={{ position: "absolute", right: space.xs, bottom: space.xs, backgroundColor: color.scrim,
          paddingHorizontal: space.xs, paddingVertical: space.micro, borderRadius: radius.small }}>
          <T variant="meta">{episode.minutes} min · {episode.level}</T>
        </View>
      </View>
      <View style={{ flex: beside ? 1 : undefined, padding: space.sm, gap: space.sm,
        flexDirection: beside ? "column" : "row", alignItems: beside ? "flex-start" : "center", justifyContent: "center" }}>
        <View style={{ flex: beside ? undefined : 1, gap: 2 }}>
          <T variant="card" weight="bold">{episode.title}</T>
          {!!(learningFor(episode.id)?.topic ?? episode.learning?.topic) &&
            <T variant="secondary" tint={color.muted}>{learningFor(episode.id)?.topic ?? episode.learning?.topic}</T>}
          {!!description && <T variant="secondary" tint={color.muted} numberOfLines={2}>{description}</T>}
        </View>
        <View style={[row, center, { gap: space.micro, backgroundColor: color.primary, paddingHorizontal: space.sm,
          paddingVertical: space.xs, minHeight: 40, borderRadius: radius.control }]}>
          <Play size={icon.small} color={color.onPrimary} fill={color.onPrimary} />
          {!compactAction && <T variant="button" tint={color.onPrimary}>{action}</T>}
        </View>
      </View>
    </Hit>
  );
}
export function SeriesCard({ series }: { series: Series }) {
  const episodes = episodesInSeries(series.world, series.id);
  const completed = usePlayer((p) => episodes.filter((ep) => p.endings[ep.id]?.length).length);
  if (!episodes.length) return (
    <View style={[surface, row, { padding: space.sm, gap: space.sm, minHeight: size.target }]}>
      <View style={{ flex: 1, gap: space.micro }}>
        <T variant="card">{series.title}</T>
        <T variant="meta" tint={color.muted}>Coming soon</T>
      </View>
    </View>
  );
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
        <Meter value={completed / episodes.length} />
      </View>
      <ChevronRight size={icon.small} color={color.muted} />
    </Hit>
  );
}

export function EpisodeRow({
  episode,
  ordinal,
  description,
  recommended,
  learningPath,
}: {
  episode: EpisodeInfo;
  ordinal?: number;
  description?: boolean;
  recommended?: boolean;
  learningPath?: boolean;
}) {
  const state = useEpisodeState(episode.id);
  const { fontScale, width } = useLayout();
  const stacked = width / fontScale < 260;
  if (learningPath) {
    const action = state === "In progress" ? "Resume" : state === "Completed" ? "Replay" : "Start";
    const topic = learningFor(episode.id)?.topic ?? episode.learning?.topic;
    return <Hit label={`${action} ${episode.title}${topic ? `, ${topic}` : ""}, ${state}${recommended ? ", recommended next" : ""}`}
      onPress={() => play(episode.id)}
      style={[surface, { borderColor: recommended ? color.accent : color.line, padding: space.xs,
        gap: space.xs, flexDirection: stacked ? "column" : "row", alignItems: stacked ? "stretch" : "center" }]}>
      <Thumbnail name={episode.image} position={episode.imagePosition} compact />
      <View style={{ flex: 1, minWidth: 0, gap: space.micro }}>
        <T variant="card">{ordinal !== undefined ? `${String(ordinal).padStart(2, "0")}  ` : ""}{episode.title}</T>
        {!!topic && <T variant="secondary" tint={color.muted}>{topic}</T>}
        <T variant="meta" tint={color.muted}>{episode.minutes} min · {state === "Not started" && recommended ? "Recommended next" : state}</T>
      </View>
      <View style={[center, { width: size.target, minHeight: size.target }]}>
        {state === "Completed" ? <Check size={icon.control} color={color.green} /> :
          <Play size={icon.control} color={recommended ? color.accent : color.muted} />}
      </View>
    </Hit>;
  }
  return (
    <View
      style={[
        surface,
        row,
        { paddingHorizontal: space.xs, maxWidth: layout.reading, flexWrap: "wrap", gap: 2,
          borderColor: recommended ? color.accent : color.line },
      ]}
    >
      <Hit
        label={`${state === "In progress" ? "Resume" : state === "Completed" ? "Replay" : "Start"} ${episode.title}${recommended ? ", recommended next" : ""}`}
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
          {!!(learningFor(episode.id)?.topic ?? episode.learning?.topic) &&
            <T variant="secondary" tint={color.muted}>{learningFor(episode.id)?.topic ?? episode.learning?.topic}</T>}
          {description && !learningFor(episode.id)?.topic && !episode.learning?.topic && (
            <T variant="secondary" tint={color.muted}>
              {episode.description || episode.location}
            </T>
          )}
          <Meta ep={episode} />
          <T variant="meta" tint={state === "Completed" ? color.green : color.muted}>
            {recommended && state === "Not started" ? "Recommended next" : state}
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
          {!!(learningFor(episode.id)?.topic ?? episode.learning?.topic) &&
            <T variant="secondary" tint={color.muted}>{learningFor(episode.id)?.topic ?? episode.learning?.topic}</T>}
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

/** Keep the short Home queue in balanced rows, without an orphan fourth card. */
export function UpNext({ items }: { items: EpisodeInfo[] }) {
  const { inner, fontScale } = useLayout();
  const minColumn = 336 * Math.max(1, fontScale);
  const columns = items.length === 3 && inner >= 3 * minColumn ? 3 :
    items.length % 2 === 0 && inner >= 2 * minColumn ? 2 : 1;
  const width = (inner - 2 * surface.borderWidth) / columns;
  const available = width - space.xs - space.micro - 1;
  // Reserve a readable text column. Wider offline actions wrap as a group.
  const copy = 120 * fontScale;
  const thumbnail = Math.min(104, Math.max(size.target, available - 2 * size.target - copy - space.sm));
  const playWidth = Math.min(available, thumbnail + space.xs + copy);
  const runs = usePlayer(p => p.runs);
  return (
    <View style={[surface, { flexDirection: "row", flexWrap: "wrap", overflow: "hidden" }]}>
      {items.map((ep, i) => (
        <View key={ep.id} style={[row, {
          width: `${100 / columns}%`, flexWrap: "wrap", justifyContent: "flex-end",
          paddingLeft: space.xs, paddingRight: space.micro, paddingVertical: space.xs,
          borderColor: color.line, borderTopWidth: i >= columns ? 1 : 0, borderLeftWidth: i % columns ? 1 : 0,
        }]}>
          <Hit label={`Play ${ep.title}`} onPress={() => play(ep.id)}
            style={[row, { flexGrow: 1, flexBasis: playWidth, gap: space.xs }]}>
            <View style={{ width: thumbnail, height: Math.max(size.target, thumbnail / size.artwork),
              borderRadius: radius.small, overflow: "hidden", backgroundColor: color.elevated }}>
              <Art name={ep.image} position={ep.imagePosition} />
              {ep.episode_number != null && <View style={{ position: "absolute", bottom: 0, left: 0,
                backgroundColor: color.overlay, borderTopRightRadius: radius.small, paddingHorizontal: space.micro }}>
                <T variant="meta" weight="semi">E{ep.episode_number}</T>
              </View>}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="button">{ep.title}</T>
              {!!(learningFor(ep.id)?.topic ?? ep.learning?.topic) &&
                <T variant="secondary" tint={color.muted}>{learningFor(ep.id)?.topic ?? ep.learning?.topic}</T>}
              <Meta ep={ep} />
              {!!runs[ep.id] && <T variant="meta" tint={color.accent}>In progress</T>}
            </View>
          </Hit>
          <View style={row}>
            <Save id={ep.id} title={ep.title} />
            <OfflineButton ep={ep} />
          </View>
        </View>
      ))}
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
          flexGrow: 1,
        }}
      >
        <T variant="card">{world.title}</T>
        {featured && (
          <T variant="secondary" tint={color.muted} numberOfLines={descriptionLines} ellipsizeMode="tail">
            {description ?? world.description}
          </T>
        )}
        <View style={[row, { gap: space.micro, marginTop: featured ? "auto" : undefined }]}>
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
