import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Bookmark,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Clock3,
  Heart,
  Layers3,
  MapPin,
  Play,
  TreePalm,
} from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { router } from "expo-router";
import { inWorld, languages, worldById } from "@/content/catalog";
import { episodeById } from "@/content/pack";
import type { EpisodeInfo, World } from "@/story/schema";
import { toggle, usePlayer } from "@/player/store";
import { Art, center, color, fill, Hit, Round, row, T, useLayout } from "./kit";

export const play = (id: string) => router.push({ pathname: "/play", params: { id } });
export const openWorld = (id: string) => router.push({ pathname: "/world", params: { id } });

export function Save({ id, large = false }: { id: string; large?: boolean }) {
  const { saved, update } = usePlayer();
  const selected = saved.includes(id);
  return (
    <Round
      icon={Bookmark}
      label={selected ? "Remove from saved" : "Save episode"}
      selected={selected}
      size={large ? 55 : 44}
      onPress={() => update({ saved: toggle(saved, id) })}
      style={large ? { backgroundColor: color.overlayLight, borderRadius: 16 } : undefined}
    />
  );
}
export function Meta({ ep }: { ep: EpisodeInfo }) {
  const { phone } = useLayout();
  const lang = worldById(ep.world).language;
  const size = phone ? 13 : 15;
  const dot = (
    <View
      style={{
        width: 4,
        height: 4,
        backgroundColor: color.secondary,
        borderRadius: 4,
        marginHorizontal: phone ? 2 : 6,
      }}
    />
  );
  return (
    <View style={[row, { gap: phone ? 6 : 9, flexWrap: "wrap" }]}>
      {lang === "ja" ? (
        <View style={[center, { width: 21, height: 15, borderRadius: 3, backgroundColor: color.text }]}>
          <View style={{ width: 9, height: 9, borderRadius: 9, backgroundColor: color.japanFlag }} />
        </View>
      ) : (
        <MapPin color={color.text} size={17} />
      )}
      <T size={size} weight="semi">
        {languages[lang]}
      </T>
      {dot}
      <Clock3 color={color.text} size={size + 2} />
      <T size={size} weight="semi">
        {ep.minutes} min
      </T>
      {dot}
      <View style={[row, { gap: 2, alignItems: "flex-end" }]}>
        {[6, 10, 15].map((h) => (
          <View key={h} style={{ height: h, width: 3.5, borderRadius: 1, backgroundColor: color.green }} />
        ))}
      </View>
      <T size={size} weight="semi">
        {ep.level}
      </T>
    </View>
  );
}
function WorldIcon({ id }: { id: string }) {
  const Icon = id === "corporate" ? BriefcaseBusiness : id === "love" ? Heart : TreePalm;
  return (
    <View
      style={[
        center,
        {
          width: 39,
          height: 39,
          backgroundColor: color.overlayMid,
          borderRadius: 13,
          borderWidth: 1,
          borderColor: color.outlineOverlay,
        },
      ]}
    >
      {id === "japan" ? (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            d="M2 4Q12 7 22 4M3 10H21M7 6L6 21M17 6L18 21M12 6V10M4 20H8M16 20H20"
            stroke={color.text}
            strokeLinecap="round"
            strokeWidth={2}
            fill="none"
          />
        </Svg>
      ) : (
        <Icon size={22} color={color.text} />
      )}
    </View>
  );
}
export function WorldCards({ items, expanded = false }: { items: World[]; expanded?: boolean }) {
  const { phone, compact, inner, gap } = useLayout();
  const { endings } = usePlayer();
  const n = phone && (expanded || inner < 340) ? 1 : expanded || compact ? 2 : 4;
  const width = (inner - gap * (n - 1)) / n;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap }}>
      {items.map((w) => {
        const episodes = inWorld(w.id);
        const count = episodes.filter((ep) => endings[ep.id]).length;
        const small = width < 215;
        return (
          <Hit
            key={w.id}
            onPress={() => openWorld(w.id)}
            label={w.title}
            style={{
              width,
              minHeight: expanded ? 258 : small ? 204 : Math.max(210, Math.min(260, width * 0.77)),
              borderRadius: small ? 17 : 21,
              overflow: "hidden",
              backgroundColor: color.panel,
            }}
          >
            <Art name={w.cover} />
            <LinearGradient
              style={fill}
              colors={[color.overlayFaint, color.clear, color.overlayMid, color.overlay]}
              locations={[0, 0.3, 0.56, 1]}
            />
            <View style={{ flex: 1, padding: small ? 13 : 19, justifyContent: "space-between", gap: 24 }}>
              <WorldIcon id={w.id} />
              <View style={[row, { gap: 5 }]}>
                <View style={{ flex: 1, gap: 7 }}>
                  <T size={expanded ? 26 : small ? 19 : Math.min(23, width * 0.078)} weight="heavy">
                    {w.title}
                  </T>
                  <View style={[row, { gap: 7 }]}>
                    <Layers3 size={15} color={color.text} />
                    <T tint={color.text} size={small ? 12 : 14}>
                      {count ? `${count} of ${episodes.length} complete` : `${episodes.length} episodes`}
                    </T>
                  </View>
                </View>
                {!small && <ChevronRight color={color.text} size={22} />}
              </View>
            </View>
            <View
              style={[fill, { borderWidth: 1, borderColor: color.line, borderRadius: small ? 17 : 21 }]}
            />
          </Hit>
        );
      })}
    </View>
  );
}
export function Episodes({ items }: { items: EpisodeInfo[] }) {
  const { phone, compact, inner, gap } = useLayout();
  const { endings, runs } = usePlayer();
  const n = phone ? 1 : compact ? 2 : 3;
  return (
    <View style={{ gap, flexDirection: "row", flexWrap: "wrap" }}>
      {items.map((ep) => (
        <View
          key={ep.id}
          style={{
            width: (inner - gap * (n - 1)) / n,
            borderRadius: 20,
            overflow: "hidden",
            backgroundColor: color.panel,
          }}
        >
          <Hit
            label={`Play ${ep.title}`}
            onPress={() => play(ep.id)}
            style={{ minHeight: 215, justifyContent: "flex-end", padding: 19, gap: 9 }}
          >
            <Art name={ep.image} position={ep.id === "taxi" ? "right" : "center"} />
            <LinearGradient
              style={fill}
              colors={[color.overlayFaint, color.clear, color.overlay]}
              locations={[0, 0.2, 1]}
            />
            <View style={[row, { gap: 6, marginTop: 60 }]}>
              {endings[ep.id] && !runs[ep.id] ? (
                <Check size={17} color={color.green} />
              ) : (
                <Play size={14} fill={color.text} color={color.text} />
              )}
              <T size={13} weight="bold">
                {runs[ep.id] ? "Continue" : endings[ep.id] ? "Completed" : worldById(ep.world).title} · +
                {episodeById(ep.id)?.scenes.find((s) => s.ending)?.ending?.reward.xp} XP
              </T>
            </View>
            <T weight="heavy" size={22}>
              {ep.title}
            </T>
            <Meta ep={ep} />
          </Hit>
          <View style={{ position: "absolute", right: 14, top: 14 }}>
            <Save id={ep.id} />
          </View>
        </View>
      ))}
    </View>
  );
}
