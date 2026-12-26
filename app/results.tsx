import { Redirect, router } from "expo-router";
import { View, Share, Platform } from "react-native";
import { ArrowRight, RotateCcw, Share2, Trophy } from "lucide-react-native";
import { useState } from "react";
import { Bonus, betweenEpisodes } from "@/ads/AdManager";
import { catalog } from "@/content/catalog";
import { episodeById, glossary } from "@/content/pack";
import { current } from "@/story/engine";
import { nextInSeries } from "@/story/sequence";
import { usePlayer } from "@/player/store";
import { Button, color, panel, row, T } from "@/ui/kit";
import { Page, Section } from "@/ui/Shell";
import { WordCard } from "@/ui/WordCard";

export default function Results() {
  const { result, endings } = usePlayer();
  const [copied, copy] = useState(false);
  if (!result) return <Redirect href="/" />;
  const { run, daily, earned, bonus } = result;
  const ep = episodeById(run.episode);
  if (!ep) return <Redirect href="/" />;
  const ending = current(ep, run).ending!;
  const total = ep.scenes.filter((s) => s.ending).length;
  const collected = ep.scenes.flatMap((s) =>
    s.ending && endings[ep.id].includes(s.ending.id) ? [s.ending.title] : [],
  );
  const next = nextInSeries(catalog, ep);
  const go = (id: string) => router.replace({ pathname: "/play", params: { id } });
  async function share() {
    const message = `I got “${ending.title}” in ${ep!.title} on Scenavio. ${ending.outcome} Which ending would you get?`;
    if (Platform.OS === "web" && !navigator.share) {
      await navigator.clipboard.writeText(message);
      copy(true);
    } else if (Platform.OS === "web") await navigator.share({ text: message });
    else await Share.share({ message });
  }
  return (
    <Page narrow>
      <View style={{ gap: 14 }}>
        <View style={[row, { gap: 9 }]}>
          <Trophy color={color.gold} />
          <T weight="bold" tint={color.gold}>
            EPISODE COMPLETE
          </T>
        </View>
        <T size={33} weight="heavy">
          {ending.title}
        </T>
        <T size={17} style={{ lineHeight: 26 }}>
          {ending.outcome}
        </T>
      </View>
      <View style={panel}>
        <T size={24} weight="heavy" tint={color.accent}>
          +{earned + bonus} XP
        </T>
        {daily && <T tint={color.gold}>Includes 25 XP for today’s challenge</T>}
        <T>
          {endings[ep.id].length} of {total} endings found · {run.words.length} words discovered
        </T>
        {collected.length > 1 && <T tint={color.green}>{collected.join(" · ")}</T>}
        <T weight="bold" size={18}>
          Communication tip
        </T>
        <T tint={color.secondary} style={{ lineHeight: 24 }}>
          {ending.feedback}
        </T>
      </View>
      <View style={[row, { flexWrap: "wrap", gap: 12 }]}>
        {next && <Button text="Next episode" icon={ArrowRight} onPress={() => betweenEpisodes(() => go(next.id))} />}
        {!next && <Button text="Explore lessons" icon={ArrowRight} onPress={() => router.replace({ pathname: "/world", params: { id: ep.world } })} />}
        <Button text="Replay" secondary icon={RotateCcw} onPress={() => go(ep.id)} />
        <Button
          text={copied ? "Copied" : "Share"}
          secondary
          icon={Share2}
          onPress={() => void share().catch(() => {})}
        />
      </View>
      <Bonus />
      <Section title="Words discovered">
        {run.words.map((id) => (
          <WordCard key={id} word={glossary.get(id)!} />
        ))}
      </Section>
    </Page>
  );
}
