import { router } from "expo-router";
import { Bookmark } from "lucide-react-native";
import { catalog } from "@/content/catalog";
import { usePlayer } from "@/player/store";
import { EpisodeGrid } from "@/ui/DiscoveryCards";
import { Button, color, T } from "@/ui/kit";
import { Page } from "@/ui/Shell";

export default function Saved() {
  const saved = usePlayer((p) => p.saved);
  const available = catalog.filter((episode) => saved.includes(episode.id));
  return (
    <Page>
      <T size={34} weight="heavy">
        Saved episodes
      </T>
      {available.length ? (
        <EpisodeGrid items={available} />
      ) : (
        <>
          <Bookmark size={56} color={color.accent} />
          <T size={18}>Tap the bookmark on any episode to keep it here.</T>
          <Button text="Explore worlds" onPress={() => router.navigate("/explore")} />
        </>
      )}
    </Page>
  );
}
