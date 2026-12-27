import type { World } from "@/story/schema";
import { DiscoveryWorlds } from "./DiscoveryCards";
export { play, openWorld, Save, EpisodeGrid as Episodes } from "./DiscoveryCards";
import { Meta as EpisodeMeta } from "./DiscoveryCards";
import type { EpisodeInfo } from "@/story/schema";

export function Meta({ ep }: { ep: EpisodeInfo }) {
  return <EpisodeMeta ep={ep} language />;
}
export function WorldCards({ items, expanded = false }: { items: World[]; expanded?: boolean }) {
  return <DiscoveryWorlds items={items} featured={expanded} />;
}
