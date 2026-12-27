import { useState } from "react";
import { View } from "react-native";
import { Bookmark, Volume2 } from "lucide-react-native";
import { toggle, usePlayer } from "@/player/store";
import type { Word } from "@/story/schema";
import { useVoice, VoiceFeedback } from "@/media/Player";
import { languages } from "@/content/catalog";
import { Button, color, panel, Round, row, T } from "./kit";
import { space } from "./theme";

export function WordCard({ word, practice = false }: { word: Word; practice?: boolean }) {
  const { words, update } = usePlayer();
  const [revealed, reveal] = useState(!practice);
  const audio = useVoice(word);
  const example = useVoice(word.example);
  const selected = words.includes(word.id);
  return (
    <View style={panel}>
      <View style={[row, { gap: space.micro }]}>
        <View style={{ flex: 1, gap: space.micro }}>
          <T tint={color.accent} variant="label">
            {languages[word.language]} · {word.category}
          </T>
          <T variant="native">
            {word.text}
          </T>
          {word.reading && <T variant="reading" tint={color.muted}>{word.reading}</T>}
        </View>
        {audio.available && (
          <Round
            icon={Volume2}
            selected={audio.playing}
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
      <VoiceFeedback voice={audio} />
      {revealed ? (
        <>
          <T variant="card">
            {word.meaning}
          </T>
          <View style={{ borderTopWidth: 1, borderColor: color.line, paddingTop: space.xs, gap: space.micro }}>
            <T>{word.example.text}</T>
            {word.example.reading && <T variant="reading" tint={color.muted}>{word.example.reading}</T>}
            {word.example.text !== word.example.meaning && <T variant="secondary">{word.example.meaning}</T>}
          </View>
          {example.available && (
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
          <VoiceFeedback voice={example} />
        </>
      ) : (
        <Button text="Reveal meaning" onPress={() => reveal(true)} />
      )}
    </View>
  );
}
