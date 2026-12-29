import { router } from "expo-router";
import { View } from "react-native";
import { useState } from "react";
import { useAdsReady } from "@/ads/AdManager";
import { catalog } from "@/content/catalog";
import { usePlayer } from "@/player/store";
import { maxOfflineSlots } from "@/media/offlinePlan";
import { EpisodeCard, EpisodeRow, useEpisodeGrid } from "@/ui/DiscoveryCards";
import { T, Chip, color, row } from "@/ui/kit";
import { EmptyState, ListPage } from "@/ui/Shell";
import { space } from "@/ui/theme";

export default function Saved() {
  const [filter, setFilter] = useState<"All" | "Saved" | "Downloaded">("All");
  const saved = usePlayer((p) => p.saved);
  const offline = usePlayer((p) => p.offline);
  const offlineAdSlot = usePlayer((p) => p.offlineAdSlot);
  const adsReady = useAdsReady();
  const available = catalog.filter((episode) => {
    if (filter === "Saved") return saved.includes(episode.id);
    if (filter === "Downloaded") return offline.includes(episode.id);
    return saved.includes(episode.id) || offline.includes(episode.id);
  });
  const { columns, cardWidth } = useEpisodeGrid(available.length);
  return (
    <ListPage
      data={available}
      columns={columns}
      itemKey={(ep) => ep.id}
      renderItem={({ item }) =>
        columns === 1 ? <EpisodeRow episode={item} /> : <EpisodeCard episode={item} width={cardWidth} />
      }
    >
      <View style={{ gap: space.xs }}>
        <T variant="title">Saved episodes</T>
        <View style={[row, { gap: space.xs, flexWrap: "wrap" }]}>
          {(["All", "Saved", "Downloaded"] as const).map((value) => (
            <Chip key={value} text={value} selected={filter === value} onPress={() => setFilter(value)} />
          ))}
        </View>
        {filter === "Downloaded" && (
          <View style={{ gap: space.micro }}>
            <T variant="card">Offline episodes: {offline.length} / {maxOfflineSlots(offlineAdSlot)}</T>
            <T variant="secondary" tint={color.muted}>
              {offlineAdSlot
                ? "Two free slots and one extra slot unlocked by a rewarded ad."
                : adsReady
                  ? "Download up to 2 episodes for free. Replace a download anytime, or watch a short ad to unlock one extra slot."
                  : "Download up to 2 episodes for free. Replace a download anytime."}
            </T>
          </View>
        )}
      </View>
      {!available.length && (
        <EmptyState
          pose="ready"
          title={filter === "Downloaded" ? "No downloaded episodes yet" : "Keep a story for later"}
          message={filter === "Downloaded" ? "Use the download icon on an episode to find it here." : "Use the bookmark on an episode to find it here."}
          action="Explore worlds"
          onPress={() => router.navigate("/explore")}
        />
      )}
    </ListPage>
  );
}
