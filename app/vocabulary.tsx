import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { BookOpen } from "lucide-react-native";
import { Page } from "@/ui/Shell";
import { Button, Chip, color, row, T } from "@/ui/kit";
import { WordCard } from "@/ui/WordCard";
import { glossary } from "@/content/pack";
import { usePlayer } from "@/player/store";

export default function Vocabulary() {
  const { words, discovered } = usePlayer();
  const [filter, setFilter] = useState("Saved");
  const [practice, review] = useState<number | null>(null);
  const all = [...new Set([...words, ...discovered])].map((id) => glossary.get(id)!).filter(Boolean);
  const items = all.filter((w) =>
    filter === "Saved" ? words.includes(w.id) : filter === "All" || filter === w.category,
  );
  const current = practice !== null ? items[practice] : undefined;
  return (
    <Page narrow>
      <T size={34} weight="heavy">
        Vocabulary
      </T>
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
          <View style={[row, { gap: 10 }]}>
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
          {items.map((word) => (
            <WordCard key={word.id} word={word} />
          ))}
        </>
      ) : (
        <>
          <BookOpen color={color.accent} size={54} />
          <T size={18}>Save a word during an episode to practice it here.</T>
          <Button text="Explore worlds" onPress={() => router.navigate("/explore")} />
        </>
      )}
    </Page>
  );
}
