import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { BookOpen } from "lucide-react-native";
import { VocabularyBanner } from "@/ads/AdManager";
import { EmptyState, ListPage } from "@/ui/Shell";
import { space } from "@/ui/theme";
import { Button, Chip, color, row, T } from "@/ui/kit";
import { WordCard } from "@/ui/WordCard";
import { glossary } from "@/content/pack";
import { usePlayer } from "@/player/store";

export default function Vocabulary() {
  const { filter: initialFilter } = useLocalSearchParams<{ filter?: string }>();
  const { words, discovered } = usePlayer();
  const [filter, setFilter] = useState(initialFilter === "All" ? "All" : "Saved");
  const [practice, review] = useState<number | null>(null);
  useEffect(() => {
    if (initialFilter === "All") {
      setFilter("All");
      review(null);
    }
  }, [initialFilter]);
  const all = [...new Set([...words, ...discovered])].map((id) => glossary.get(id)!).filter(Boolean);
  const items = all.filter((w) =>
    filter === "Saved" ? words.includes(w.id) : filter === "All" || filter === w.category,
  );
  const current = practice !== null ? items[practice] : undefined;
  return (
    <ListPage narrow data={current ? [] : items} itemKey={word => word.id}
      footer={current ? undefined : <VocabularyBanner />}
      renderItem={({ item }) => <WordCard word={item} />}>
      <T variant="title">Vocabulary</T>
      <View style={[row, { flexWrap: "wrap", gap: 8 }]}>
        {["Saved", "All", ...new Set(all.map((w) => w.category))].map((f) => (
          <Chip
            key={f}
            text={f}
            selected={filter === f}
            onPress={() => {
              setFilter(f);
              review(null);
            }}
          />
        ))}
      </View>
      {current && practice !== null ? (
        <>
          <T>
            Word {practice + 1} of {items.length}
          </T>
          <WordCard word={current} key={current.id} practice />
          <View style={[row, { gap: space.xs, flexWrap: "wrap" }]}>
            <Button
              text={practice === items.length - 1 ? "Finish" : "Next word"}
              onPress={() => review(practice === items.length - 1 ? null : practice + 1)}
            />
            <Button secondary text="Exit review" onPress={() => review(null)} />
          </View>
        </>
      ) : items.length ? (
        <>
          <Button
            text={`Review ${items.length} ${items.length === 1 ? "word" : "words"}`}
            icon={BookOpen}
            onPress={() => review(0)}
          />
        </>
      ) : (
        <EmptyState pose="encouraging" title={filter === "Saved" ? "Your word collection starts here" : "No words here yet"}
          message="Tap a word in a transcript to hear it, then save it for practice."
          action={all.length ? "See all words" : "Explore worlds"}
          onPress={() => all.length ? setFilter("All") : router.navigate("/explore")} />
      )}
    </ListPage>
  );
}
