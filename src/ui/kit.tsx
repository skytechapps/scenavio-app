import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextProps,
  View,
  ViewStyle,
  StyleProp,
  useWindowDimensions,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { ImageOff, Check } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMotionPreference } from "./Motion";
import { remotePilotAsset } from "@/media/remoteAssets";
import { useCatalogRevision } from "@/story/liveCatalog";
import type { LucideIcon } from "lucide-react-native";
import { images } from "@/content/images";
import { color, fonts, icon, layout, motion, radius, size as metrics, space, surface, type } from "./theme";
export { color } from "./theme";
export const row: ViewStyle = { flexDirection: "row", alignItems: "center" };
export const panel: ViewStyle = {
  ...surface, padding: space.md, gap: space.sm,
};
export const center: ViewStyle = { alignItems: "center", justifyContent: "center" };
export const fill = StyleSheet.absoluteFill;
export function useLayout() {
  const window = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const width = window.width - safe.left - safe.right;
  const height = window.height - safe.top - safe.bottom;
  const phone = width < layout.phone;
  const compact = width / Math.max(1, window.fontScale) < layout.desktop;
  const pad = phone ? space.md : compact ? space.section : space.major;
  return { width, height, phone, compact, pad, gap: space.sm, fontScale: window.fontScale,
    inner: Math.max(0, Math.min(width - pad * 2, layout.content)) };
}
type CopyProps = TextProps & { variant?: keyof typeof type; size?: number; weight?: keyof typeof fonts; tint?: string };
export function Bone({ width, height, radius: r = radius.small, style }: { width?: number | `${number}%`; height?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useMotionPreference();
  const opacity = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [opacity, reduced]);
  return <Animated.View style={[{ width: width ?? "100%", height, borderRadius: r, backgroundColor: color.elevated, opacity: reduced ? 0.65 : opacity }, style]} />;
}

export function T({ variant = "body", size = type[variant].size, weight = type[variant].weight, tint = color.text, style, ...props }: CopyProps) {
  const family = fonts[weight];
  return (
    <Text
      accessibilityRole={variant === "title" || variant === "section" ? "header" : undefined}
      {...props}
      style={[
        {
          color: tint,
          fontSize: size,
          fontFamily: Platform.OS === "web" ? `"${family}", system-ui, sans-serif` : family,
          lineHeight: size === type[variant].size ? type[variant].line : Math.ceil(size * 1.45),
          letterSpacing: variant === "title" || variant === "section" ? -0.4 : 0,
        },
        style,
      ]}
    />
  );
}
export function Art({ name, position = "center" }: { name: string; position?: string }) {
  useCatalogRevision();
  const remote = remotePilotAsset("art", name);
  const [failed, fail] = useState<{ remote?: string; local?: string }>({});
  const [loaded, setLoaded] = useState(false);
  const useRemote = !!remote && remote !== failed.remote;
  useEffect(() => { setLoaded(false); }, [name, useRemote]);
  if (!useRemote && (!images[name] || failed.local === name)) return (
    <View accessible accessibilityLabel="Artwork unavailable" style={[fill, center, { backgroundColor: color.elevated }]}>
      <ImageOff size={icon.control} color={color.muted} />
    </View>
  );
  return (
    <View style={fill}>
      {!loaded && <Bone radius={0} style={fill} />}
      <Image
        accessible={false}
        source={useRemote ? { uri: remote } : images[name]}
        onLoadEnd={() => setLoaded(true)}
        onError={() => { setLoaded(true); fail(previous => useRemote ? { ...previous, remote } : { ...previous, local: name }); }}
        recyclingKey={name}
        style={fill}
        contentFit="cover"
        contentPosition={position as "center"}
        cachePolicy="memory-disk"
      />
    </View>
  );
}
type HitProps = {
  children: React.ReactNode;
  onPress: () => void;
  label?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  active?: boolean;
  primary?: boolean;
  expanded?: boolean;
  switchValue?: boolean;
};
export function Hit({ children, onPress, label, style, disabled, active, primary, expanded, switchValue }: HitProps) {
  const [hover, set] = useState(false);
  const [focused, focus] = useState(false);
  const reduced = useMotionPreference();
  return (
    <Pressable
      accessibilityRole={switchValue === undefined ? "button" : "switch"}
      accessibilityLabel={label}
      disabled={disabled}
      accessibilityState={{ selected: active, disabled, expanded, checked: switchValue }}
      {...(Platform.OS === "web" && switchValue !== undefined ? { "aria-checked": switchValue } : {})}
      onHoverIn={() => set(true)}
      onHoverOut={() => set(false)}
      onFocus={() => focus(true)}
      onBlur={() => focus(false)}
      onPress={onPress}
      {...(Platform.OS === "web" ? { onKeyDown: (e: any) => { if (e.key === " " || e.key === "Spacebar") { e.preventDefault(); onPress(); } } } : {})}
      style={({ pressed }) => [
        { minWidth: metrics.target, minHeight: metrics.target, maxWidth: "100%" },
        style,
        {
          opacity: disabled ? 0.5 : primary ? 1 : pressed ? 0.72 : hover ? 0.88 : 1,
          ...(Platform.OS === "web" && !reduced ? { transitionDuration: `${motion.press}ms`, transitionProperty: "opacity, background-color" } : {}),
          ...(primary ? { backgroundColor: pressed ? color.primaryPressed : hover ? color.primaryHover : color.primary } : {}),
          ...(focused && Platform.OS === "web" ? { outlineStyle: "solid", outlineWidth: 2, outlineColor: color.focus, outlineOffset: 2 } : {}),
        },
      ]}
    >
      {children}
    </Pressable>
  );
}
export function Round({
  icon: Icon,
  label,
  onPress,
  selected,
  size = metrics.target,
  style,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  selected?: boolean;
  size?: number;
  style?: ViewStyle;
}) {
  return (
    <Hit
      label={label}
      active={selected}
      onPress={onPress}
      style={[
        center,
        {
          width: Math.max(size, metrics.target), height: Math.max(size, metrics.target),
          borderRadius: radius.control, backgroundColor: selected ? color.selected : color.elevated,
        },
        style,
      ]}
    >
      <Icon
        color={selected ? color.accent : color.text}
        fill={selected ? color.accent : color.transparent}
        size={icon.control}
      />
    </Hit>
  );
}
export function Button({
  text,
  onPress,
  icon: Icon,
  secondary,
  disabled,
  full,
  play,
}: {
  text: string;
  onPress: () => void;
  icon?: LucideIcon;
  secondary?: boolean;
  disabled?: boolean;
  full?: boolean;
  play?: boolean;
}) {
  return (
    <Hit
      disabled={disabled}
      primary={!secondary}
      onPress={onPress}
      label={text}
      style={{ alignSelf: full ? "stretch" : "flex-start", borderRadius: radius.control }}
    >
      <View
        style={[
          row,
          center,
          {
            paddingHorizontal: space.md, minHeight: metrics.target, gap: space.xs,
            paddingVertical: space.xs, borderRadius: radius.control,
            backgroundColor: secondary ? color.elevated : color.transparent,
          },
        ]}
      >
        {Icon && <Icon size={icon.control} color={secondary ? color.text : color.onPrimary} fill={play ? (secondary ? color.text : color.onPrimary) : color.transparent} />}
        <T variant="button" style={{ flexShrink: 1, textAlign: "center" }} tint={secondary ? color.text : color.onPrimary}>
          {text}
        </T>
      </View>
    </Hit>
  );
}
export function Chip({ text, selected, onPress }: { text: string; selected: boolean; onPress: () => void }) {
  return (
    <Hit
      active={selected}
      label={text}
      onPress={onPress}
      style={[center, { borderRadius: radius.control, flexShrink: 1 }]}
    >
      <View style={[row, center, { maxWidth: "100%", minHeight: 36, gap: space.micro,
        paddingHorizontal: space.sm, paddingVertical: space.micro, borderRadius: radius.control,
        backgroundColor: selected ? color.selected : color.elevated }]}>
        {selected && <Check size={icon.small} color={color.accent} />}
        <T variant="button" style={{ flexShrink: 1 }} tint={selected ? color.accent : color.text}>{text}</T>
      </View>
    </Hit>
  );
}
export function Meter({ value }: { value: number }) {
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }} style={{ height: 4, backgroundColor: color.track, borderRadius: 4, overflow: "hidden" }}>
      <View
        style={{ height: "100%", width: `${Math.min(value * 100, 100)}%`, backgroundColor: color.accent }}
      />
    </View>
  );
}
