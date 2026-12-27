import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Platform, View } from "react-native";
import { Check, CircleAlert, Download } from "lucide-react-native";
import Svg, { Circle } from "react-native-svg";
import { Hit, T, color } from "./kit";
import { usePlayer } from "@/player/store";
import { downloadEpisode, episodeSize, isOfflineEpisode, removeOfflineEpisode } from "@/media/offlineDownload";
import { watchOfflineAdSlot } from "@/ads/AdManager";
import { episodeById } from "@/content/pack";
import { maxOfflineSlots } from "@/media/offlinePlan";
import type { EpisodeInfo } from "@/story/schema";
import { icon, radius, size as metrics } from "./theme";
import { useDownloadProgress } from "@/media/downloadProgress";
import { estimateEpisodeSize } from "@/media/sizeEstimates";

function formatSize(bytes?: number) {
  if (bytes === undefined) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function OfflineButton({ ep }: { ep: EpisodeInfo }) {
  const { offline, offlineAdSlot } = usePlayer();
  const [size, setSize] = useState<number | undefined>();
  const status = useDownloadProgress(state => state.episodes[ep.id]);
  const active = useDownloadProgress(state => state.active);
  const busy = status?.status === "downloading";
  const error = status?.status === "failed";
  const max = maxOfflineSlots(offlineAdSlot);
  const down = offline.includes(ep.id);
  const full = !down && offline.length >= max;
  useEffect(() => {
    if (Platform.OS !== "web" && down && !isOfflineEpisode(ep.id)) {
      const state = usePlayer.getState();
      state.update({ offline: state.offline.filter(id => id !== ep.id) });
    }
  }, [down, ep.id]);
  useEffect(() => {
    let active = true;
    if (down || full) return;
    const episode = episodeById(ep.id);
    if (!episode) return;
    void estimateEpisodeSize(ep.id, () => episodeSize(episode)).then((value) => {
      if (active && value !== undefined) setSize(value);
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, [ep.id, down, full]);
  async function download() {
    const progress = useDownloadProgress.getState();
    if (!progress.begin(ep.id)) return;
    try {
      const episode = episodeById(ep.id);
      if (!episode) throw new Error("Episode unavailable");
      await downloadEpisode(episode, value => useDownloadProgress.getState().update(ep.id, value));
      useDownloadProgress.getState().finish(ep.id);
    } catch (failure) {
      console.warn("Offline download failed:", failure);
      useDownloadProgress.getState().fail(ep.id);
    }
  }
  if (down) {
    function confirmRemoval() {
      if (Platform.OS === "web") {
        if (window.confirm(`Remove the offline download of ${ep.title}?`)) removeOfflineEpisode(ep.id);
      } else {
        Alert.alert("Remove download?", `Remove ${ep.title} from offline storage?`, [
          { text: "Cancel", style: "cancel" },
          { text: "Remove", style: "destructive", onPress: () => removeOfflineEpisode(ep.id) },
        ]);
      }
    }
    return (
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Hit label={`${ep.title} downloaded; remove offline download`} onPress={confirmRemoval}
          style={{ width: metrics.target, height: metrics.target, alignItems: "center", justifyContent: "center", borderRadius: radius.control }}>
          <Check size={icon.control} color={color.green} />
        </Hit>
      </View>
    );
  }
  if (full && !busy) {
    function replace() {
      if (useDownloadProgress.getState().active) return;
      const state = usePlayer.getState();
      if (state.offline.length) {
        removeOfflineEpisode(state.offline[0]);
      }
      void download();
    }
    async function watchAd() {
      if (useDownloadProgress.getState().active) return;
      const earned = await watchOfflineAdSlot().catch(() => false);
      if (!earned) return;
      const state = usePlayer.getState();
      state.update({ offlineAdSlot: true });
      void download();
    }
    return (
      <View style={{ flexDirection: "row", gap: 4 }}>
        <Hit
          label={`Replace an offline download for ${ep.title}`}
          disabled={!!active}
          onPress={replace}
          style={{ minHeight: 36 }}
        >
          <T size={12} tint={color.accent}>
            Replace
          </T>
        </Hit>
        {!offlineAdSlot && (
          <Hit
            label={`Watch an ad for another offline slot for ${ep.title}`}
            disabled={!!active}
            onPress={() => void watchAd()}
            style={{ minHeight: 36 }}
          >
            <T size={12} tint={color.accent}>
              Ad
            </T>
          </Hit>
        )}
      </View>
    );
  }
  return (
    <Hit
      label={`${error ? "Retry downloading" : busy ? "Downloading" : "Download"} ${ep.title}${busy && status.progress !== null ? `, ${Math.round(status.progress * 100)}%` : size !== undefined ? `, ${formatSize(size)}` : ""}`}
      disabled={!!active}
      onPress={() => void download()}
      style={{ width: metrics.target, height: metrics.target, alignItems: "center", justifyContent: "center", borderRadius: radius.control }}
    >
      {busy && (status.progress === null
        ? <ActivityIndicator size="large" color={color.accent} style={{ position: "absolute" }} />
        : <Svg width={metrics.target} height={metrics.target} style={{ position: "absolute" }}>
            <Circle cx={metrics.target / 2} cy={metrics.target / 2} r={(metrics.target - 5) / 2}
              stroke={color.line} strokeWidth={3} fill="none" />
            <Circle cx={metrics.target / 2} cy={metrics.target / 2} r={(metrics.target - 5) / 2}
              stroke={color.accent} strokeWidth={3} fill="none" strokeLinecap="round"
              strokeDasharray={Math.PI * (metrics.target - 5)}
              strokeDashoffset={Math.PI * (metrics.target - 5) * (1 - status.progress)}
              rotation={-90} origin={`${metrics.target / 2}, ${metrics.target / 2}`} />
          </Svg>)}
      {error ? <CircleAlert size={icon.control} color={color.gold} /> :
        <Download size={icon.control} color={color.accent} />}
    </Hit>
  );
}
