import React, { type PropsWithChildren } from "react";
import { FlatList, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, Compass, Flame, House, Zap, type LucideIcon } from "lucide-react-native";
import { router, usePathname, type Href } from "expo-router";
import { day, usePlayer } from "@/player/store";
import { Art, Button, center, color, Hit, row, T, useLayout } from "./kit";
import { icon, layout, radius, size, space } from "./theme";

const pages = [
  ["/", "Home", House], ["/explore", "Explore", Compass],
  ["/vocabulary", "Vocabulary", BookOpen], ["/saved", "Saved", Bookmark],
] as const;

function Nav({ mobile = false }) {
  const path = usePathname();
  return (
    <View style={[row, { gap: mobile ? 0 : space.md, alignItems: "stretch" }]}>
      {pages.map(([href, title, Icon]) => {
        const active = href === path || (href === "/explore" && ["/world", "/series"].includes(path));
        const tint = active ? color.accent : color.muted;
        return (
          <Hit key={href} label={title} active={active} onPress={() => router.navigate(href)}
            style={[center, { flexDirection: mobile ? "column" : "row", flex: mobile ? 1 : undefined,
              minHeight: mobile ? size.nav : size.header, paddingVertical: space.micro,
              gap: mobile ? 0 : space.xs }]}>
            <Icon size={mobile ? icon.nav : icon.control} color={tint} />
            <T size={mobile ? 12 : 14} weight={active ? "bold" : "medium"} tint={tint} style={{ textAlign: "center" }}>{title}</T>
            {active && <View style={{ position: "absolute", [mobile ? "top" : "bottom"]: 0,
              width: 24, height: 2, borderRadius: radius.pill, backgroundColor: tint }} />}
          </Hit>
        );
      })}
    </View>
  );
}

export function Avatar({ size = 32 }) {
  return <View style={{ width: size, height: size, overflow: "hidden", borderRadius: radius.pill }}>
    <Art name="avatar" />
  </View>;
}

type Detail = { title: string; back: Href; backLabel: string; onBack?: () => void };
type FrameProps = PropsWithChildren<{ detail?: Detail; immersive?: boolean }>;
function Header({ detail, desktop }: { detail?: Detail; desktop: boolean }) {
  const { inner, width, fontScale } = useLayout();
  const xp = usePlayer(p => p.xp);
  const streak = usePlayer(p => p.lastDay >= day() - 1 ? p.streak : 0);
  return (
    <View style={{ borderBottomWidth: 1, borderColor: color.line, alignItems: "center" }}>
      <View style={[row, { width: inner, gap: space.xs, minHeight: size.header, justifyContent: "space-between" }]}>
        {detail ? <View style={[row, { flex: 1, gap: space.micro }]}>
          <Hit label={detail.backLabel} onPress={detail.onBack ?? (() => router.canGoBack() ? router.back() : router.replace(detail.back))}
            style={[center, { borderRadius: radius.control }]}>
            <ArrowLeft size={icon.control} color={color.text} />
          </Hit>
          <T accessibilityRole="header" variant="card" style={{ flex: 1 }}>{detail.title}</T>
        </View> : <Hit label="Scenavio home" onPress={() => router.navigate("/")}
          style={[row, { gap: space.xs, flexShrink: 1 }]}>
          <View style={{ width: 28, height: 28 }}><Art name="mark" /></View>
          <T size={20} weight="bold" style={{ flexShrink: 1 }}>Scenavio</T>
        </Hit>}
        {desktop && <Nav />}
        {!detail && <Hit label={`${streak} day streak, ${xp} XP. Open profile`} onPress={() => router.push("/profile")}
          style={[row, { gap: space.xs, borderRadius: radius.control }]}>
          {width / fontScale >= 300 && <>
            <Flame size={icon.small} color={color.gold} />
            <T variant="label">{streak}</T>
            <Zap size={icon.small} color={color.gold} />
            <T variant="label">{xp} XP</T>
          </>}
          <Avatar />
        </Hit>}
      </View>
    </View>
  );
}

function Frame({ detail, immersive, children }: FrameProps) {
  const { compact } = useLayout();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <Header detail={detail} desktop={!compact && !immersive} />
      {children}
      {compact && !immersive && <View style={{ borderTopWidth: 1, borderColor: color.line }}><Nav mobile /></View>}
    </SafeAreaView>
  );
}

type PageProps = FrameProps & { narrow?: boolean };
function usePageWidth(narrow?: boolean) {
  const { inner } = useLayout();
  return narrow ? Math.min(inner, layout.reading) : inner;
}
export function Page({ children, narrow, ...frame }: PageProps) {
  const width = usePageWidth(narrow);
  return (
    <Frame {...frame}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ alignItems: "center" }}>
        <View style={{ width, paddingTop: space.md, paddingBottom: space.section, gap: space.lg }}>{children}</View>
      </ScrollView>
    </Frame>
  );
}

/** A single scroll owner: the filters, cards and footer travel together on native and web. */
export function ListPage<Item>({ data, renderItem, itemKey, columns = 1, children, footer, narrow, ...frame }:
  PageProps & { data: readonly Item[]; renderItem: (info: { item: Item; index: number }) => React.ReactElement; itemKey: (item: Item) => string;
    columns?: number; footer?: React.ReactElement }) {
  const width = usePageWidth(narrow);
  const rows = React.useMemo(() => {
    const grouped = [];
    for (let i = 0; i < data.length; i += columns) grouped.push(data.slice(i, i + columns));
    return grouped;
  }, [columns, data]);
  return (
    <Frame {...frame}>
      <FlatList style={{ flex: 1, alignSelf: "center", width }}
        keyboardShouldPersistTaps="handled" data={rows} keyExtractor={items => itemKey(items[0])}
        initialNumToRender={4} windowSize={5} renderItem={({ item: items, index }) => (
          <View style={{ flexDirection: columns === 1 ? "column" : "row", gap: space.sm }}>
            {items.map((item, offset) => <React.Fragment key={itemKey(item)}>
              {renderItem({ item, index: index * columns + offset })}
            </React.Fragment>)}
          </View>
        )}
        contentContainerStyle={{ paddingTop: space.md, paddingBottom: space.section, gap: space.sm }}
        ListHeaderComponent={<View style={{ gap: space.md }}>{children}</View>} ListFooterComponent={footer} />
    </Frame>
  );
}
export function Section({ title, link, onPress, children, compact }: PropsWithChildren<{
  title: string; link?: string; onPress?: () => void; compact?: boolean;
}>) {
  return (
    <View style={{ gap: compact ? space.micro : space.xs }}>
      <View style={[row, { gap: space.xs, justifyContent: "space-between", flexWrap: "wrap" }]}>
        <T variant="section" style={{ flexShrink: 1 }}>{title}</T>
        {link && onPress && <Hit label={link} onPress={onPress} style={[row, { gap: space.micro }]}>
          <T variant="button" tint={color.accent}>{link}</T><ArrowRight size={icon.small} color={color.accent} />
        </Hit>}
      </View>
      {children}
    </View>
  );
}
export function EmptyState({ icon: Icon, title, message, action, onPress }: {
  icon: LucideIcon; title: string; message: string; action?: string; onPress?: () => void;
}) {
  return <View style={{ alignItems: "flex-start", gap: space.xs, maxWidth: layout.sheet, paddingVertical: space.sm }}>
    <View style={[center, { backgroundColor: color.selected, width: size.target, height: size.target, borderRadius: radius.card }]}>
      <Icon size={icon.nav} color={color.accent} />
    </View>
    <T variant="section">{title}</T>
    <T variant="secondary" tint={color.muted}>{message}</T>
    {action && onPress && <Button text={action} onPress={onPress} />}
  </View>;
}
