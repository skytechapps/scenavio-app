import React from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { BookOpen, Bookmark, Compass, House, Zap, ArrowRight } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { router, usePathname } from "expo-router";
import { day, usePlayer } from "@/player/store";
import { images } from "@/content/images";
import { Art, center, color, Hit, row, T, useLayout } from "./kit";

const pages = [
  ["/", "Home", House],
  ["/explore", "Explore", Compass],
  ["/vocabulary", "Vocabulary", BookOpen],
  ["/saved", "Saved", Bookmark],
] as const;
function Nav({ mobile = false }) {
  const path = usePathname();
  const { width } = useLayout();
  return (
    <View style={[row, { justifyContent: "space-between", gap: mobile ? 0 : width > 1150 ? 36 : 20 }]}>
      {pages.map(([href, title, Icon]) => {
        const active = path === href || (href === "/explore" && path === "/world");
        const tint = active ? color.accent : color.muted;
        return (
          <Hit
            key={href}
            active={active}
            label={title}
            onPress={() => router.navigate(href)}
            style={[
              center,
              {
                flexDirection: mobile ? "column" : "row",
                gap: mobile ? 4 : 9,
                height: mobile ? 58 : 64,
                flex: mobile ? 1 : undefined,
              },
            ]}
          >
            <Icon
              size={mobile ? 22 : 19}
              strokeWidth={2.1}
              color={tint}
              fill={active && title === "Home" ? tint : color.transparent}
            />
            <T tint={tint} weight="bold" size={mobile ? 11 : 15}>
              {title}
            </T>
            {!mobile && active && (
              <View
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 3,
                  backgroundColor: tint,
                  borderRadius: 3,
                }}
              />
            )}
          </Hit>
        );
      })}
    </View>
  );
}
export function Avatar({ size = 43 }) {
  return (
    <View
      style={[
        center,
        { height: size, width: size, borderWidth: 1.7, borderColor: color.accent, borderRadius: size },
      ]}
    >
      <View style={{ width: size - 7, height: size - 7, borderRadius: size, overflow: "hidden" }}>
        <Art name="avatar" />
      </View>
    </View>
  );
}
export function Fire() {
  return (
    <Svg width={21} height={25} viewBox="0 0 22 26">
      <Path fill={color.gold} d="M10 1C13 8 2 9 2 16a9 9 0 0018 0c0-4-2-7-4-8q1 4-2 4C16 6 12 2 10 1" />
      <Path fill={color.text} d="M11 12c1 4-5 5-4 9a4.3 4.3 0 008.5-1q0-4-4.5-8" />
    </Svg>
  );
}
function Header() {
  const { inner, compact, phone, width } = useLayout();
  const { xp, streak, lastDay } = usePlayer();
  const count = lastDay >= day() - 1 ? streak : 0;
  return (
    <View style={{ alignItems: "center", borderBottomColor: color.line, borderBottomWidth: 1 }}>
      <View style={[row, { width: inner, minHeight: compact ? 56 : 64, justifyContent: "space-between" }]}>
        <Hit
          label="Scenavio home"
          onPress={() => router.navigate("/")}
            style={[row, { gap: 6, minHeight: 48 }]}
        >
          <Image
            source={images.mark}
            style={{ width: phone ? 32 : 43, height: phone ? 32 : 43, marginLeft: -3 }}
          />
          <T weight="heavy" size={width < 360 ? 18 : phone ? 21 : 28} style={{ letterSpacing: -1.2 }}>
            Scenavio
          </T>
        </Hit>
        {!compact && <Nav />}
        <View style={[row, { gap: phone ? 9 : 20 }]}>
          <Hit
            label={`${count} day streak, ${xp} XP. Open profile`}
            onPress={() => router.push("/profile")}
            style={[row, { gap: phone ? 4 : 7, minHeight: 48 }]}
          >
            <Fire />
            <T weight="bold" size={phone ? 13 : 16}>
              {count}
            </T>
            <View
              style={{ width: 1, height: 21, backgroundColor: color.line, marginHorizontal: phone ? 3 : 10 }}
            />
            <Zap color={color.gold} fill={color.gold} size={phone ? 18 : 21} />
            <T weight="bold" size={phone ? 13 : 16}>
              {xp} XP
            </T>
          </Hit>
          <Hit
            label="Profile"
            style={[center, { minHeight: 48, minWidth: 48 }]}
            onPress={() => router.push("/profile")}
          >
            <Avatar size={phone ? 36 : 43} />
          </Hit>
        </View>
      </View>
    </View>
  );
}
export function Page({ children, narrow = false }: React.PropsWithChildren<{ narrow?: boolean }>) {
  const { compact, inner, phone } = useLayout();
  const safe = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: safe.top }}>
      <Header />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ alignItems: "center", paddingBottom: 54 }}
      >
        <View
          style={{
            width: narrow ? Math.min(inner, 760) : inner,
            gap: phone ? 22 : 28,
            paddingTop: phone ? 16 : 28,
          }}
        >
          {children}
        </View>
      </ScrollView>
      {compact && (
        <View
          style={{
            paddingBottom: safe.bottom,
            borderTopWidth: 1,
            borderColor: color.line,
            backgroundColor: color.panel,
          }}
        >
          <Nav mobile />
        </View>
      )}
    </View>
  );
}
export function Section({
  title,
  link,
  onPress,
  children,
  compact,
}: React.PropsWithChildren<{ title: string; link?: string; onPress?: () => void; compact?: boolean }>) {
  const { phone } = useLayout();
  return (
    <View style={{ gap: phone ? (compact ? 6 : 11) : 16 }}>
      <View style={[row, { justifyContent: "space-between", minHeight: compact ? 24 : 38 }]}>
          <T size={phone ? 20 : 24} weight="heavy">
          {title}
        </T>
        {link && onPress && (
          <Hit label={link} onPress={onPress} style={[row, { gap: 7, minHeight: 48, marginVertical: -5 }]}>
            <T size={phone ? 14 : 15} weight="bold" tint={color.accent}>
              {link}
            </T>
            <ArrowRight color={color.accent} size={18} />
          </Hit>
        )}
      </View>
      {children}
    </View>
  );
}
