import { Redirect, useLocalSearchParams } from "expo-router";
import { inWorld, languages, seriesInWorld, worldById } from "@/content/catalog";
import { usePlayer } from "@/player/store";
import { DetailHero, EpisodeRow, FeaturedLesson, SeriesCard } from "@/ui/DiscoveryCards";
import { color, Meter, T } from "@/ui/kit";
import { ListPage, Section } from "@/ui/Shell";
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
    <ListPage narrow detail={{ title: w.title, back: "/explore", backLabel: "Back to worlds" }}
      data={standalone} itemKey={ep => ep.id} renderItem={({ item }) => <EpisodeRow episode={item} />}>
      <DetailHero artwork={<WorldArtwork name={w.cover} />}>
          {eps.length > 0 && <T variant="label" tint={color.accent}>{availableLanguages.map((lang) => languages[lang]).join(" · ")}</T>}
          <T variant="body">{w.description}</T>
          {eps.length > 0 ? <>
            <T size={12} weight="bold">{count} of {eps.length} episodes complete</T>
            <Meter value={count / eps.length} />
          </> : <T variant="label" tint={color.accent}>Coming soon · Stories are in development.</T>}
      </DetailHero>
      {current && <Section title="Continue learning"><FeaturedLesson episode={current} action="Continue" /></Section>}
      {groups.length > 0 && <Section title="Story series">
        {groups.map((item) => <SeriesCard key={item.id} series={item} />)}
      </Section>}
      {standalone.length > 0 && <T variant="section">More stories</T>}
    </ListPage>
  );
}
