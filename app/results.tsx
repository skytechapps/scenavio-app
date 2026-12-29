import { Redirect, router } from "expo-router";
import { View, Share, Platform } from "react-native";
import { ArrowRight, RotateCcw, Share2 } from "lucide-react-native";
import { useState } from "react";
import { Bonus, betweenEpisodes } from "@/ads/AdManager";
import { catalog } from "@/content/catalog";
import { episodeById, glossary } from "@/content/pack";
import { current } from "@/story/engine";
import { nextInSeries } from "@/story/sequence";
import { resultTipPhrases } from "@/story/resultTip";
import { usePlayer } from "@/player/store";
import { Button, color, Hit, panel, row, T } from "@/ui/kit";
import { ListPage } from "@/ui/Shell";
import { icon, space } from "@/ui/theme";
import { WordCard } from "@/ui/WordCard";
import { Vio } from "@/ui/Vio";

export default function Results() {
  const { result, endings } = usePlayer();
  const [copied, copy] = useState(false);
  if (!result) return <Redirect href="/" />;
  const { run, daily, earned, bonus } = result;
  const ep = episodeById(run.episode);
  if (!ep) return <Redirect href="/" />;
  const ending = current(ep, run).ending;
  if (!ending) return <Redirect href="/" />;
  const outcome = ending;
  const total = ep.scenes.filter((s) => s.ending).length;
  const collected = ep.scenes.flatMap((s) =>
    s.ending && (endings[ep.id] ?? []).includes(s.ending.id) ? [s.ending.title] : [],
  );
  const next = nextInSeries(catalog, ep);
  const tipPhrases = resultTipPhrases(ep, ending.id, ending.feedback);
  const go = (id: string) => router.replace({ pathname: "/play", params: { id } });
  async function share() {
    const message = `I got “${outcome.title}” in ${ep!.title} on Scenavio. ${outcome.outcome} Which ending would you get?`;
    if (Platform.OS === "web" && !navigator.share) {
      await navigator.clipboard.writeText(message);
      copy(true);
    } else if (Platform.OS === "web") await navigator.share({ text: message });
    else await Share.share({ message });
  }
  return (
    <ListPage narrow detail={{ title: "Lesson results", back: "/", backLabel: "Leave results", onBack: () => router.replace("/") }}
      data={run.words.filter(id => glossary.has(id))} itemKey={id => id} renderItem={({ item }) => <WordCard word={glossary.get(item)!} preloadPronunciation />}>
      <View style={{ gap: space.xs }}>
        <View style={[row, { gap: space.xs }]}>
          <Vio name="delighted" size={92} celebrate />
          <View style={{ flex: 1, gap: space.micro }}>
            <T variant="label" tint={color.gold}>Episode complete</T>
            <T variant="title">{ending.title}</T>
          </View>
        </View>
        <T>
          {ending.outcome}
        </T>
      </View>
      <View style={panel}>
        <T size={24} weight="heavy" tint={color.accent}>
          +{earned + bonus} XP
        </T>
        {daily && <T tint={color.gold}>Includes 25 XP for today’s challenge</T>}
        <T>
          {(endings[ep.id] ?? []).length} of {total} endings found · {run.words.length} words discovered
        </T>
        {collected.length > 1 && <T tint={color.green}>{collected.join(" · ")}</T>}
        <T weight="bold" size={18}>
          Communication tip
        </T>
        <T tint={color.secondary} style={{ lineHeight: 24 }}>
          {ending.feedback}
        </T>
        {tipPhrases.length > 0 && <View style={{ gap: space.micro }}>
          {tipPhrases.map(phrase => <T key={phrase.text} variant="secondary" tint={color.muted}>
            {phrase.text} · {phrase.reading} · {phrase.meaning}
          </T>)}
        </View>}
      </View>
      <View style={[row, { flexWrap: "wrap", gap: 12 }]}>
        {next && <Button text="Next episode" icon={ArrowRight} onPress={() => betweenEpisodes(() => go(next.id))} />}
        {!next && <Button text="Explore lessons" icon={ArrowRight} onPress={() => router.replace({ pathname: "/world", params: { id: ep.world } })} />}
        <Button text="Replay" secondary icon={RotateCcw} onPress={() => go(ep.id)} />
      </View>
      <Hit label={copied ? "Result copied" : "Share result"} onPress={() => void share().catch(() => {})}
        style={[row, { alignSelf: "flex-start", gap: space.micro }]}>
        <Share2 size={icon.small} color={color.muted} />
        <T variant="secondary" tint={color.muted}>{copied ? "Copied" : "Share result"}</T>
      </Hit>
      <Bonus />
      {run.words.length > 0 && <T variant="section">Words discovered</T>}
    </ListPage>
  );
}
