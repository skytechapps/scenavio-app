import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { Hit, T, color } from "./kit";
import { usePlayer } from "@/player/store";
import { downloadEpisode, episodeSize, removeOfflineEpisode } from "@/media/offlineDownload";
import { watchOfflineAdSlot } from "@/ads/AdManager";
import { episodeById } from "@/content/pack";
import { maxOfflineSlots } from "@/media/offlinePlan";
import type { Episode, EpisodeInfo } from "@/story/schema";

function formatSize(bytes?: number) {
  if (bytes === undefined) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function OfflineButton({ ep }: { ep: EpisodeInfo }) {
  const { offline, offlineAdSlot } = usePlayer();
  const [size, setSize] = useState<number | undefined>();
  const max = maxOfflineSlots(offlineAdSlot);
  const down = offline.includes(ep.id);
  const full = !down && offline.length >= max;
  useEffect(() => {
    let active = true;
    if (down || full) return;
    const episode = episodeById(ep.id);
    if (!episode) return;
    void episodeSize(episode).then((value) => {
      if (active && value !== undefined) setSize(value);
    });
    return () => {
      active = false;
    };
  }, [ep.id, down, full]);
  if (Platform.OS === "web") return null;
  if (down) {
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <T size={13} tint={color.green}>
          Ready offline
        </T>
        <Hit label={`Remove offline download of ${ep.title}`} onPress={() => removeOfflineEpisode(ep.id)}>
          <T size={13} tint={color.muted}>
            Remove
          </T>
        </Hit>
      </View>
    );
  }
  if (full) {
    function replace() {
      const state = usePlayer.getState();
      if (state.offline.length) {
        removeOfflineEpisode(state.offline[0]);
      }
      void downloadEpisode(ep as unknown as Episode).catch(() => {});
    }
    async function watchAd() {
      const earned = await watchOfflineAdSlot().catch(() => false);
      if (!earned) return;
      const state = usePlayer.getState();
      state.update({ offlineAdSlot: true });
      void downloadEpisode(ep as unknown as Episode).catch(() => {});
    }
    return (
      <View style={{ flexDirection: "row", gap: 4 }}>
        <Hit
          label={`Replace an offline download for ${ep.title}`}
          onPress={replace}
          style={{ minHeight: 36 }}
        >
          <T size={13} tint={color.accent}>
            Replace
          </T>
        </Hit>
        {!offlineAdSlot && (
          <Hit
            label={`Watch an ad for another offline slot for ${ep.title}`}
            onPress={() => void watchAd()}
            style={{ minHeight: 36 }}
          >
            <T size={13} tint={color.accent}>
              Ad
            </T>
          </Hit>
        )}
      </View>
    );
  }
  return (
    <Hit
      label={`Download ${ep.title}`}
      onPress={() => void downloadEpisode(ep as unknown as Episode).catch(() => {})}
      style={{ minHeight: 36 }}
    >
      <T size={13} tint={color.accent}>
        Download{size !== undefined ? ` · ${formatSize(size)}` : ""}
      </T>
    </Hit>
  );
}
