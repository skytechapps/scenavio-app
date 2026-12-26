import { useState } from "react";
import { View } from "react-native";
import { Bookmark, Volume2 } from "lucide-react-native";
import { toggle, usePlayer } from "@/player/store";
import type { Word } from "@/story/schema";
import { useVoice } from "@/media/Player";
import { languages } from "@/content/catalog";
import { Button, color, panel, Round, row, T } from "./kit";

export function WordCard({ word, practice = false }: { word: Word; practice?: boolean }) {
  const { words, update } = usePlayer();
  const [revealed, reveal] = useState(!practice);
  const audio = useVoice(word);
  const example = useVoice(word.example);
  const selected = words.includes(word.id);
  return (
    <View style={panel}>
      <View style={[row, { gap: 8 }]}>
        <View style={{ flex: 1, gap: 5 }}>
          <T tint={color.accent} weight="bold" size={13}>
            {languages[word.language]} · {word.category}
          </T>
          <T size={23} weight="bold">
            {word.text}
          </T>
          {word.reading && <T tint={color.muted}>{word.reading}</T>}
        </View>
        {!audio.failed && (
          <Round
            icon={Volume2}
            onPress={() => {
              example.pause();
              audio.replay();
            }}
            label="Pronounce word"
          />
        )}
        <Round
          icon={Bookmark}
          label={selected ? "Unsave word" : "Save word"}
          selected={selected}
          onPress={() => update({ words: toggle(words, word.id) })}
        />
      </View>
      {revealed ? (
        <>
          <T weight="bold" size={17}>
            {word.meaning}
          </T>
          <T tint={color.secondary}>{word.example.text}</T>
          {word.example.reading && <T tint={color.muted}>{word.example.reading}</T>}
          {word.example.text !== word.example.meaning && <T>{word.example.meaning}</T>}
          {!example.failed && (
            <Button
              text="Practice sentence"
              secondary
              icon={Volume2}
              onPress={() => {
                audio.pause();
                example.replay(0.75);
              }}
            />
          )}
        </>
      ) : (
        <Button text="Reveal meaning" onPress={() => reveal(true)} />
      )}
    </View>
  );
}
