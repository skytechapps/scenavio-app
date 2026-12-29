import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { Bookmark, Volume2 } from "lucide-react-native";
import { toggle, usePlayer } from "@/player/store";
import type { Word } from "@/story/schema";
import { useVoice } from "@/media/Player";
import { languages } from "@/content/catalog";
import { Button, color, panel, Round, row, T } from "./kit";
import { space } from "./theme";

export function WordCard({ word, practice = false, preloadPronunciation = false }: { word: Word; practice?: boolean; preloadPronunciation?: boolean }) {
  const { words, update } = usePlayer();
  const { fontScale } = useWindowDimensions();
  const [revealed, reveal] = useState(!practice);
  const audio = useVoice(word, false, undefined, preloadPronunciation);
  const example = useVoice(word.example, false, undefined, preloadPronunciation);
  // An optional sentence recording can be missing even when the word plays.
  const [clip, setClip] = useState<"word" | "sentence">("word");
  const voice = clip === "word" ? audio : example;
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
        <View style={{ alignItems: "flex-end", minWidth: 100, gap: space.micro }}>
        <View style={[row, { gap: space.micro }]}>
        {audio.available && (
          <Round
            icon={Volume2}
            selected={audio.playing}
            onPress={() => {
              setClip("word");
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
        <View style={{ height: 36 * Math.max(1, fontScale), width: 100, alignItems: "flex-end" }}>
          {voice.available && (voice.loading || voice.failed || voice.playing) && (
            <T accessibilityLiveRegion="polite" numberOfLines={2} variant="meta" tint={color.muted} style={{ textAlign: "right" }}>
              {voice.failed ? "Couldn’t load" : voice.loading ? "Loading…" : "Playing"}
            </T>
          )}
        </View>
        </View>
      </View>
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
                setClip("sentence");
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
