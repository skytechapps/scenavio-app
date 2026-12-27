import type { Episode } from "@/story/schema";
import { T, color } from "@/ui/kit";
import { installedReelSource, reelSource } from "./remoteReel";
import { pack } from "@/content/pack";
import { isOfflineEpisode } from "./offlineDownload";

export function Offline({ ep }: { ep: Episode }) {
  const pilot = reelSource(ep.id, 0, process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE,
    process.env.EXPO_PUBLIC_REEL_PILOT_URL, __DEV__);
  const remote = typeof (pilot || installedReelSource(ep.id,
    pack.animations.find((asset) => asset.id === ep.conversation?.video)?.path,
    1, process.env.EXPO_PUBLIC_CONTENT_BASE_URL, __DEV__)) === "string";
  if (isOfflineEpisode(ep.id)) return <T tint={color.green} size={13}>Ready offline</T>;
  if (remote) return <T tint={color.muted} size={13}>Streaming · internet connection required</T>;
  return (
    <T tint={color.green} size={13}>
      Included on this device · plays offline
    </T>
  );
}
