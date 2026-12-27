import { useState } from "react";
import { router } from "expo-router";
import { View } from "react-native";
import { catalog, languages, worlds } from "@/content/catalog";
import { journeys } from "@/story/journey";
import { toggle, usePlayer } from "@/player/store";
import { Art, Button, Chip, color, Hit, Meter, row, T } from "@/ui/kit";
import { Page, Section } from "@/ui/Shell";
import { radius, space } from "@/ui/theme";

export default function Onboarding() {
  const { profile, selectedLanguage, selectedWorld, update } = usePlayer();
  const available = journeys(worlds, catalog);
  const initial = available.find(x => x.world.id === selectedWorld && (!selectedLanguage || x.language === selectedLanguage)) ?? available[0];
  const [language, setLanguage] = useState(initial?.language);
  const [draft, edit] = useState(profile);
  const [step, setStep] = useState(1);
  const chips = [row, { flexWrap: "wrap" as const, columnGap: space.xs }];
  const finish = (save: boolean) => {
    const journey = available.find(x => x.language === language && x.world.id === selectedWorld)
      ?? available.find(x => x.language === language);
    update({ onboardingComplete: true, ...(save ? { profile: draft } : {}),
      ...(save && journey && (journey.world.id !== selectedWorld || language !== selectedLanguage)
        ? { selectedWorld: journey.world.id, selectedLanguage: journey.language, selectedSeries: undefined } : {}) });
    router.navigate("/");
  };
  return <Page key={step} narrow immersive detail={{ title: "Personalize Scenavio", back: "/", backLabel: "Back",
    onBack: step === 2 ? () => setStep(1) : undefined }}>
    <View style={{ gap: space.xs }}>
      <View style={[row, { justifyContent: "space-between" }]}>
        <T variant="label" tint={color.accent}>Step {step} of 2</T>
        <Hit label="Skip" style={{ justifyContent: "center" }} onPress={() => finish(false)}><T variant="button" tint={color.muted}>Skip</T></Hit>
      </View>
      <Meter value={step / 2} />
    </View>
    {step === 1 ? <>
      <View style={[row, { gap: space.md }]}>
        <View style={{ width: 64, height: 64, borderRadius: radius.card, overflow: "hidden" }}><Art name="avatar" /></View>
        <View style={{ flex: 1 }}><T variant="title">Welcome to Scenavio</T><T variant="secondary" tint={color.muted}>Learn through interactive stories.</T></View>
      </View>
      <Section title="Learning language">
        <View style={chips}>{[...new Set(available.map(x => x.language))].map(lang =>
          <Chip key={lang} text={languages[lang]} selected={lang === language} onPress={() => setLanguage(lang)} />)}</View>
        <T variant="meta" tint={color.muted}>{draft.explanation} explanations are available for every story.</T>
      </Section>
      <Section title="Your experience">
        <View style={chips}>{["Beginner", "Intermediate", "Advanced"].map(level =>
          <Chip key={level} text={level} selected={level === draft.level} onPress={() => edit({ ...draft, level })} />)}</View>
      </Section>
      <Button text="Continue" onPress={() => setStep(2)} />
    </> : <>
      <T variant="title">Make it yours</T>
      <Section title="Your learning goal">
        <View style={chips}>{["Local phrases", "Professional English", "Communication"].map(goal =>
          <Chip key={goal} text={goal} selected={goal === draft.goal} onPress={() => edit({ ...draft, goal })} />)}</View>
      </Section>
      <Section title="Worlds that interest you">
        <T variant="secondary" tint={color.muted}>Choose as many as you like, including upcoming worlds.</T>
        <View style={chips}>{worlds.filter(w => w.publicationStatus !== "draft").map(w =>
          <Chip key={w.id} text={w.title} selected={draft.interests.includes(w.id)}
            onPress={() => edit({ ...draft, interests: toggle(draft.interests, w.id) })} />)}</View>
      </Section>
      <Button text="Save preferences" onPress={() => finish(true)} />
    </>}
  </Page>;
}
