import { Modal, Pressable, ScrollView, Switch, View } from "react-native";
import { Bookmark, Check, Volume2, X } from "lucide-react-native";
import { useVoice } from "@/media/Player";
import { toggle, usePlayer } from "@/player/store";
import type { Episode, Word } from "@/story/schema";
import { Offline } from "@/media/Offline";
import { Button, Chip, color, fill, Round, row, T, useLayout } from "./kit";

export type Sheet = "speed" | "settings" | Word;
export const rates = [0.5, 0.75, 1, 1.25, 1.5];

function Gloss({ word }: { word: Word }) {
  const { words, update } = usePlayer();
  const voice = useVoice(word);
  const saved = words.includes(word.id);
  return (
    <>
      <View style={[row, { gap: 15 }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <T size={30} weight="bold">
            {word.text}
          </T>
          {word.reading && <T tint={color.muted}>{word.reading}</T>}
        </View>
        {!voice.failed && (
          <Round
            label="Pronounce word"
            icon={Volume2}
            selected={voice.playing}
            onPress={() => voice.replay()}
          />
        )}
      </View>
      <T weight="bold" size={20} tint={color.accent}>
        {word.meaning}
      </T>
      <T style={{ lineHeight: 23 }}>{word.grammar}</T>
      {word.other && (
        <T tint={color.muted} style={{ lineHeight: 21 }}>
          Also: {word.other}
        </T>
      )}
      <T size={13} tint={color.green} weight="semi">
        {word.formality}
      </T>
      <View style={{ backgroundColor: color.bg, borderRadius: 15, padding: 16, gap: 5 }}>
        <T size={12} weight="heavy" tint={color.muted}>
          EXAMPLE
        </T>
        <T size={19}>{word.example.text}</T>
        {word.example.reading && (
          <T tint={color.muted} size={14}>
            {word.example.reading}
          </T>
        )}
        <T>{word.example.meaning}</T>
      </View>
      <Button
        full
        text={saved ? "Saved to vocabulary" : "Save to vocabulary"}
        secondary={saved}
        icon={saved ? Check : Bookmark}
        onPress={() => update({ words: toggle(words, word.id) })}
      />
    </>
  );
}

export function LearningSheet({ ep, sheet, close }: { ep: Episode; sheet: Sheet; close: () => void }) {
  const { phone } = useLayout();
  const { assistance: a, translations, update } = usePlayer();
  const change = (diff: Partial<typeof a>) => update({ assistance: { ...a, ...diff } });
  const options: [string, boolean, (value: boolean) => void][] = [
    ["English translation", translations, (value) => update({ translations: value })],
    ["Romanization", a.reading, (reading) => change({ reading })],
    ["Word meanings", a.meanings, (meanings) => change({ meanings })],
    [
      "Native text only",
      !translations && !a.reading && !a.meanings,
      (value) => update({ translations: !value, assistance: { ...a, reading: !value, meanings: !value } }),
    ],
    ["Auto-pause after each sentence", a.autoPause, (autoPause) => change({ autoPause })],
    ["Repeat difficult lines once", a.repeatHard, (repeatHard) => change({ repeatHard })],
  ];
  return (
    <Modal transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: phone ? "flex-end" : "center",
          backgroundColor: color.overlay,
        }}
      >
        <Pressable accessibilityLabel="Dismiss" style={fill} onPress={close} />
        <View
          style={{
            width: "100%",
            maxWidth: 510,
            maxHeight: "88%",
            borderRadius: 24,
            backgroundColor: color.panel,
            borderColor: color.line,
            borderWidth: 1,
            paddingHorizontal: 21,
            paddingTop: 14,
            paddingBottom: phone ? 36 : 21,
          }}
        >
          <View style={[row, { justifyContent: "space-between", marginBottom: 12 }]}>
            <T weight="heavy" size={19}>
              {sheet === "settings"
                ? "Learning settings"
                : sheet === "speed"
                  ? "Playback speed"
                  : "In this sentence"}
            </T>
            <Round label="Close panel" icon={X} onPress={close} size={38} />
          </View>
          <ScrollView contentContainerStyle={{ gap: 13, paddingBottom: 4 }}>
            {typeof sheet === "object" ? (
              <Gloss word={sheet} />
            ) : (
              <>
                {sheet === "settings" && (
                  <>
                    {ep.conversation?.draft && (
                      <T tint={color.muted} size={12}>
                        Draft episode · language, audio, visuals and rights require review before release.
                      </T>
                    )}
                    {options.map(([text, value, onChange]) => (
                      <View key={text} style={[row, { gap: 10, minHeight: 38 }]}>
                        <T style={{ flex: 1 }}>{text}</T>
                        <Switch
                          accessibilityLabel={text}
                          value={value}
                          trackColor={{ true: color.accent, false: color.track }}
                          onValueChange={onChange}
                        />
                      </View>
                    ))}
                    <T tint={color.muted} size={13}>
                      Study always pauses between lines. Difficult lines are marked by the author.
                    </T>
                    <T weight="bold">Playback speed</T>
                  </>
                )}
                <View style={[row, { gap: 6, flexWrap: "wrap" }]}>
                  {rates.map((rate) => (
                    <Chip
                      key={rate}
                      text={`${rate}×`}
                      selected={rate === a.rate}
                      onPress={() => {
                        change({ rate });
                        if (sheet === "speed") close();
                      }}
                    />
                  ))}
                </View>
                {sheet === "settings" && <Offline ep={ep} />}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
