import { useState } from "react";
import { router } from "expo-router";
import { View } from "react-native";
import { worlds } from "@/content/catalog";
import { toggle, usePlayer } from "@/player/store";
import { Button, Chip, color, row, T } from "@/ui/kit";
import { Page, Section } from "@/ui/Shell";

export default function Onboarding() {
  const { profile, update } = usePlayer();
  const [draft, edit] = useState(profile);
  return (
    <Page narrow>
      <View style={{ gap: 8 }}>
        <T weight="heavy" size={31}>
          Welcome to Scenavio
        </T>
        <T tint={color.muted}>Experience life before you live it.</T>
      </View>
      <Section title="Explain in">
        <View style={row}>
          <Chip text="English" selected onPress={() => edit({ ...draft, explanation: "English" })} />
        </View>
        <T size={13} tint={color.muted}>
          English is currently available for all stories.
        </T>
      </Section>
      <Section title="What interests you?">
        <View style={[row, { gap: 10, flexWrap: "wrap" }]}>
          {worlds.map((w) => (
            <Chip
              key={w.id}
              text={w.title}
              selected={draft.interests.includes(w.id)}
              onPress={() => edit({ ...draft, interests: toggle(draft.interests, w.id) })}
            />
          ))}
        </View>
      </Section>
      {(["goal", "level"] as const).map((key) => (
        <Section key={key} title={key === "goal" ? "What do you want to learn?" : "Your language experience"}>
          <View style={[row, { gap: 10, flexWrap: "wrap" }]}>
            {(key === "goal"
              ? ["Local phrases", "Professional English", "Communication"]
              : ["Beginner", "Intermediate", "Advanced"]
            ).map((text) => (
              <Chip
                key={text}
                text={text}
                selected={draft[key] === text}
                onPress={() => edit({ ...draft, [key]: text })}
              />
            ))}
          </View>
        </Section>
      ))}
      <View style={[row, { gap: 12 }]}>
        <Button
          text="Save preferences"
          onPress={() => {
            update({ profile: draft });
            router.navigate("/");
          }}
        />
        <Button text="Skip" secondary onPress={() => router.navigate("/")} />
      </View>
    </Page>
  );
}
