import { useState } from "react";
import { router } from "expo-router";
import { View } from "react-native";
import { ArrowRight, BookOpen, Check, MessageCircle, Play, Volume2 } from "lucide-react-native";
import { catalog, languages, worlds } from "@/content/catalog";
import { journeys } from "@/story/journey";
import { usePlayer } from "@/player/store";
import { Button, Chip, color, Hit, Meter, row, T, useLayout } from "@/ui/kit";
import { Vio } from "@/ui/Vio";
import { Page, Section } from "@/ui/Shell";
import { icon, radius, space, surface } from "@/ui/theme";

function Feature({ symbol: Icon, title, description }: {
  symbol: typeof Play; title: string; description: string;
}) {
  return (
    <View style={[surface, row, { padding: space.md, gap: space.md, alignItems: "flex-start" }]}>
      <View style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center",
        backgroundColor: color.selected, borderRadius: radius.control }}>
        <Icon size={icon.control} color={color.accent} />
      </View>
      <View style={{ flex: 1, gap: space.micro }}>
        <T variant="card">{title}</T>
        <T variant="secondary" tint={color.muted}>{description}</T>
      </View>
    </View>
  );
}

export default function Onboarding() {
  const { inner, fontScale } = useLayout();
  const stacked = inner / fontScale < 300;
  const { profile, selectedLanguage, selectedWorld, update } = usePlayer();
  const available = journeys(worlds, catalog);
  const initial =
    available.find(
      (x) => x.world.id === selectedWorld && (!selectedLanguage || x.language === selectedLanguage),
    ) ?? available[0];
  const [language, setLanguage] = useState(initial?.language);
  const [draft, edit] = useState(profile);
  const [step, setStep] = useState(1);
  const chips = [row, { flexWrap: "wrap" as const, columnGap: space.xs, alignItems: "flex-start" as const }];
  const finish = (save: boolean) => {
    const journey =
      available.find((x) => x.language === language && x.world.id === selectedWorld) ??
      available.find((x) => x.language === language && draft.interests.includes(x.world.id)) ??
      available.find((x) => x.language === language);
    update({
      onboardingComplete: true,
      ...(save ? { profile: draft } : {}),
      ...(save && journey && (journey.world.id !== selectedWorld || language !== selectedLanguage)
        ? { selectedWorld: journey.world.id, selectedLanguage: journey.language, selectedSeries: undefined }
        : {}),
    });
    router.replace("/");
  };
  return (
    <Page
      key={step}
      narrow
      immersive
      detail={{
        title: "Personalize Scenavio",
        back: "/",
        backLabel: "Back",
        onBack: step > 1 ? () => setStep(step - 1) : () => finish(false),
      }}
    >
      <View style={{ gap: space.xs }}>
        <View style={[row, { justifyContent: "space-between" }]}>
          <T variant="label" tint={color.accent}>
            Step {step} of 2 · {step === 1 ? "Language" : "How it works"}
          </T>
          <Hit label="Skip" style={{ justifyContent: "center" }} onPress={() => finish(false)}>
            <T variant="button" tint={color.muted}>
              Skip
            </T>
          </Hit>
        </View>
        <Meter value={step / 2} />
      </View>
      <View style={[surface, { padding: space.md, flexDirection: stacked ? "column" : "row",
        alignItems: "center", gap: space.xs }]}>
        <Vio name={step === 1 ? "ready" : "listening"} size={stacked ? 112 : Math.min(160, inner * 0.37)} />
        <View style={{ flex: stacked ? undefined : 1, gap: space.xs }}>
          <T variant="title" style={{ textAlign: stacked ? "center" : "left" }}>
            {step === 1 ? <>Hi, I’m <T size={24} weight="bold" tint={color.accent}>Vio!</T></> : "Ready for your first story?"}
          </T>
          <T variant="secondary" tint={color.muted} style={{ textAlign: stacked ? "center" : "left" }}>
            {step === 1 ? "I’m your listening companion. Let’s learn a language, one story at a time." :
              "When it’s your turn to speak, I’ll listen and help you practice."}
          </T>
        </View>
      </View>
      {step === 1 ? (
        <>
          <Section title="Language you're interested in">
            <View style={chips}>
              {[...new Set(available.map((x) => x.language))].map((lang) => (
                <Chip
                  key={lang}
                  text={languages[lang]}
                  selected={lang === language}
                  onPress={() => setLanguage(lang)}
                />
              ))}
            </View>
            <T variant="meta" tint={color.muted}>
              More languages will appear as stories become available.
            </T>
          </Section>
          <Section title="Your experience">
            <T variant="secondary" tint={color.muted}>Choose the level that feels right. You can change it later.</T>
            <View style={chips}>
              {["Beginner", "Intermediate", "Advanced"].map((level) => (
                <Chip
                  key={level}
                  text={level}
                  selected={level === draft.level}
                  onPress={() => edit({ ...draft, level })}
                />
              ))}
            </View>
          </Section>
          <Button text="Continue" full icon={ArrowRight} disabled={!language} onPress={() => setStep(2)} />
        </>
      ) : (
        <>
          <View style={{ gap: space.xs }}>
            <Feature symbol={Play} title="Watch a story" description="Meet characters and follow conversations at your own pace." />
            <Feature symbol={MessageCircle} title="Choose your response" description="Make choices and see how the story unfolds." />
            <Feature symbol={Volume2} title="Listen and practice" description="Replay pronunciation, follow captions, and save words to review." />
          </View>
          <View style={[row, { gap: space.xs, alignItems: "flex-start" }]}>
            <BookOpen size={icon.small} color={color.muted} />
            <T variant="secondary" tint={color.muted} style={{ flex: 1 }}>
              Your progress is saved on this device. You can change your preferences in Profile.
            </T>
          </View>
          <Button text="Start learning" full icon={Check} onPress={() => finish(true)} />
        </>
      )}
    </Page>
  );
}
