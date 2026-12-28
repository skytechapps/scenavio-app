import { router } from "expo-router";
import { Linking, View } from "react-native";
import { Award, CircleCheck } from "lucide-react-native";
import { icon, space } from "@/ui/theme";
import { PrivacyOptions } from "@/ads/AdManager";
import { catalog } from "@/content/catalog";
import { PRIVACY_POLICY_URL } from "@/legal";
import { day, usePlayer } from "@/player/store";
import { Button, color, Meter, panel, row, T } from "@/ui/kit";
import { Avatar, Page, Section } from "@/ui/Shell";

export default function Profile() {
  const { xp, streak, lastDay, endings, discovered, profile } = usePlayer();
  const count = Object.keys(endings).length;
  const worlds = new Set(catalog.filter((e) => endings[e.id]).map((e) => e.world)).size;
  const achievements = [
    { text: "First steps · Finish an episode", earned: !!count },
    {
      text: "Plot twist · Find two endings in one story",
      earned: Object.values(endings).some((e) => e.length > 1),
    },
    { text: "Word hunter · Discover ten words", earned: discovered.length >= 10 },
    { text: "Explorer · Complete a story in four worlds", earned: worlds >= 4 },
  ];
  return (
    <Page narrow detail={{ title: "Profile", backLabel: "Back from profile", back: "/" }}>
      <View style={[row, { gap: space.md }]}>
        <Avatar size={56} />
        <View style={{ gap: space.xs, flex: 1 }}>
          <T variant="title">
            Level {Math.floor(xp / 200) + 1}
          </T>
          <T tint={color.muted}>
            {xp} XP · {lastDay >= day() - 1 ? streak : 0} day streak
          </T>
          <Meter value={(xp % 200) / 200} />
        </View>
      </View>
      <View style={[panel, row, { alignItems: "flex-start", flexWrap: "wrap" }]}>
        {[[count, "Episodes completed"], [worlds, "Worlds explored"], [discovered.length, "Words discovered"]].map(([value,label]) =>
          <View key={label} style={{ flexGrow: 1, flexBasis: 80 }}><T variant="section">{value}</T><T variant="meta" tint={color.muted}>{label}</T></View>)}
      </View>
      <Section title="Achievements">
        {achievements.map((a) => (
          <View key={a.text} style={[row, { gap: 12 }]}>
            {a.earned ? <CircleCheck size={icon.control} color={color.gold} /> : <Award size={icon.control} color={color.muted} />}
            <T style={{ flex: 1 }} tint={a.earned ? color.white : color.muted}>
              {a.text}{a.earned ? " · Earned" : ""}
            </T>
          </View>
        ))}
      </Section>
      <Section title="Preferences">
        <T>
          {profile.explanation} explanations · {profile.level}
        </T>
        <Button secondary text="Personalize Scenavio" onPress={() => router.push("/onboarding")} />
        <Button secondary text="Privacy Policy" onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)} />
        <Button secondary text="Licences & acknowledgments" onPress={() => router.push("/licences")} />
        <PrivacyOptions />
      </Section>
    </Page>
  );
}
