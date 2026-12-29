import { View } from "react-native";
import { BookMarked, Check, Sparkles } from "lucide-react-native";
import { router } from "expo-router";
import { color, Hit, row, T, useLayout } from "./kit";
import { icon, space, surface } from "./theme";

export function DailyProgress({ done, saved, language, lesson, stacked }: {
  done: boolean; saved: number; language?: string; lesson?: () => void; stacked: boolean;
}) {
  const { width, fontScale } = useLayout();
  const column = stacked || width / fontScale < 312;
  const tight = !column && width / fontScale < 390;
  const cells = [
    { title: "Daily goal", detail: done ? "Completed today" : "1 episode today", value: done ? "1/1" : "0/1",
      label: `Daily goal, ${done ? 1 : 0} of 1 episode complete`, Icon: done ? Check : Sparkles, onPress: lesson },
    { title: "Words saved", detail: language ?? "Your collection", value: `${saved}`, label: `${saved} ${language ?? ""} words saved`,
      Icon: BookMarked, onPress: () => router.push("/vocabulary") },
  ];
  return <View style={[surface, { flexDirection: column ? "column" : "row" }]}>
    {cells.map(({ title, detail, value, label, Icon, onPress }, i) =>
      <Hit key={title} label={label} onPress={() => onPress?.()} disabled={!onPress}
        style={[row, { flex: column ? undefined : 1, paddingVertical: space.sm,
          paddingHorizontal: tight ? space.xs : space.sm, gap: tight ? space.micro : space.xs, borderColor: color.line,
          borderLeftWidth: i && !column ? 1 : 0, borderTopWidth: i && column ? 1 : 0 }]}>
        {(column || width / fontScale >= 356) && <Icon size={icon.small} color={color.accent} />}
        <View style={{ flex: 1 }}><T variant="button">{title}</T><T variant="meta" tint={color.muted}>{detail}</T></View>
        <T variant="button">{value}</T>
      </Hit>)}
  </View>;
}
