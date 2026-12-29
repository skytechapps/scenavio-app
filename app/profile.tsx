import { useState } from "react";
import { router } from "expo-router";
import { Linking, View } from "react-native";
import { Award, CircleCheck } from "lucide-react-native";
import { icon, space } from "@/ui/theme";
import { PrivacyOptions } from "@/ads/AdManager";
import { catalog } from "@/content/catalog";
import { DATA_DELETION_URL, PRIVACY_POLICY_URL } from "@/legal";
import { deleteAllLocalData } from "@/player/clearData";
import { day, usePlayer } from "@/player/store";
import { Button, color, Meter, panel, row, T } from "@/ui/kit";
import { Avatar, Page, Section } from "@/ui/Shell";

export default function Profile() {
  const { xp, streak, lastDay, endings, discovered, profile } = usePlayer();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  async function removeData() {
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteAllLocalData();
      setConfirmDelete(false);
      setDeleted(true);
    } catch {
      setDeleteError("Couldn’t delete all local data. Try clearing Scenavio storage in your device settings.");
    } finally {
      setDeleting(false);
    }
  }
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
        <Button secondary text="Data deletion" onPress={() => void Linking.openURL(DATA_DELETION_URL)} />
        <Button secondary text="Licences & acknowledgments" onPress={() => router.push("/licences")} />
        <PrivacyOptions />
        <Button secondary text="Delete my data" onPress={() => { setDeleted(false); setDeleteError(""); setConfirmDelete(true); }} />
        {confirmDelete && (
          <View style={[panel, { gap: space.xs }]}>
            <T variant="card">Delete all local data?</T>
            <T variant="secondary" tint={color.muted}>
              This permanently clears your progress, XP, streak, saved words, preferences and downloaded episodes on this
              device. It cannot be undone.
            </T>
            <View style={[row, { flexWrap: "wrap", gap: space.xs }]}>
              <Button text={deleting ? "Deleting…" : "Delete everything"} disabled={deleting} onPress={() => void removeData()} />
              <Button secondary text="Cancel" disabled={deleting} onPress={() => setConfirmDelete(false)} />
            </View>
          </View>
        )}
        {deleted && (
          <T accessibilityLiveRegion="polite" tint={color.green}>
            Your local data has been deleted.
          </T>
        )}
        {deleteError && (
          <T accessibilityLiveRegion="polite" tint={color.error}>
            {deleteError}
          </T>
        )}
      </Section>
    </Page>
  );
}
