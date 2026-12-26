import { router } from "expo-router";
import { View } from "react-native";
import { Award } from "lucide-react-native";
import { PrivacyOptions } from "@/ads/AdManager";
import { catalog } from "@/content/catalog";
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
    <Page narrow>
      <View style={[row, { gap: 18 }]}>
        <Avatar size={76} />
        <View style={{ gap: 6, flex: 1 }}>
          <T size={26} weight="heavy">
            Level {Math.floor(xp / 200) + 1}
          </T>
          <T tint={color.muted}>
            {xp} XP · {lastDay >= day() - 1 ? streak : 0} day streak
          </T>
          <Meter value={(xp % 200) / 200} />
        </View>
      </View>
      <View style={panel}>
        <T>{count} episodes completed</T>
        <T>{worlds} worlds explored</T>
        <T>{discovered.length} words discovered</T>
      </View>
      <Section title="Achievements">
        {achievements.map((a) => (
          <View key={a.text} style={[row, { gap: 12 }]}>
            <Award color={a.earned ? color.gold : color.muted} />
            <T style={{ flex: 1 }} tint={a.earned ? color.white : color.muted}>
              {a.text}
            </T>
          </View>
        ))}
      </Section>
      <Section title="Preferences">
        <T>
          {profile.explanation} explanations · {profile.level}
        </T>
        <Button secondary text="Personalize Scenavio" onPress={() => router.push("/onboarding")} />
        <PrivacyOptions />
      </Section>
    </Page>
  );
}
