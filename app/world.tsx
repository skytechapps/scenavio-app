import { Redirect, useLocalSearchParams, router } from "expo-router";
import { View } from "react-native";
import { ArrowLeft, Play } from "lucide-react-native";
import { inWorld, languages, seriesInWorld, worldById } from "@/content/catalog";
import { usePlayer } from "@/player/store";
import { play } from "@/ui/Cards";
import { EpisodeGrid, SeriesCard } from "@/ui/DiscoveryCards";
import { Art, Button, color, Hit, Meter, row, T } from "@/ui/kit";
import { Page } from "@/ui/Shell";
import { WorldArtwork } from "@/ui/WorldArtwork";

export default function World() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const w = worldById(id);
  const { endings, runs, active } = usePlayer();
  if (!w) return <Redirect href="/explore" />;
  const eps = inWorld(id);
  const groups = seriesInWorld(id);
  const standalone = eps.filter((ep) => !ep.series);
  const availableLanguages = [...new Set(eps.map((ep) => ep.language ?? w.language))];
  const count = eps.filter((ep) => endings[ep.id]?.length).length;
  const current = eps.find((ep) => ep.id === active && runs[ep.id]) ?? eps.find((ep) => runs[ep.id]);
  return (
    <Page narrow>
      <Hit label="Back to worlds" onPress={() => router.navigate("/explore")}
        style={[row, { alignSelf: "flex-start", minHeight: 48, gap: 8 }]}>
        <ArrowLeft size={19} color={color.accent} />
        <T size={14} weight="bold" tint={color.accent}>Explore worlds</T>
      </Hit>
      <View style={{ borderRadius: 16, overflow: "hidden", backgroundColor: color.panel, borderWidth: 1, borderColor: color.line }}>
        <View style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: color.elevated }}>
          <WorldArtwork name={w.cover} />
        </View>
        <View style={{ padding: 16, gap: 10 }}>
          <T size={24} weight="heavy">{w.title}</T>
          {eps.length > 0 && <T size={12} weight="bold" tint={color.accent}>{availableLanguages.map((lang) => languages[lang]).join(" · ")}</T>}
          <T size={13} tint={color.muted} style={{ lineHeight: 20 }}>{w.description}</T>
          {eps.length > 0 ? <>
            <T size={12} weight="bold">{count} of {eps.length} episodes complete</T>
            <Meter value={count / eps.length} />
          </> : <T size={12} weight="bold" tint={color.accent}>COMING SOON</T>}
        </View>
      </View>
      {current && (
        <View style={{ padding: 12, borderRadius: 16, backgroundColor: color.panel, gap: 10, borderWidth: 1, borderColor: color.accent }}>
          <T size={11} weight="heavy" tint={color.accent}>PICK UP WHERE YOU LEFT OFF</T>
          <View style={[row, { gap: 12, alignItems: "center" }]}>
            <View style={{ width: 104, aspectRatio: 16 / 9, borderRadius: 10, overflow: "hidden", backgroundColor: color.elevated }}>
              <Art name={current.image} position={current.imagePosition} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <T size={16} weight="bold">{current.title}</T>
              <T size={12} tint={color.muted}>{current.minutes} min · {current.level}</T>
            </View>
          </View>
          <Button text="Continue episode" icon={Play} onPress={() => play(current.id)} />
        </View>
      )}
      {groups.length > 0 && <View style={{ gap: 12 }}>
        <T size={20} weight="heavy">Story series</T>
        {groups.map((item) => <SeriesCard key={item.id} series={item} />)}
      </View>}
      {standalone.length > 0 && <View style={{ gap: 12, paddingBottom: 20 }}>
        <T size={20} weight="heavy">More stories</T>
        <EpisodeGrid items={standalone} />
      </View>}
      {!eps.length && <T tint={color.muted}>Stories for this world are in development. No episodes are available yet.</T>}
    </Page>
  );
}
