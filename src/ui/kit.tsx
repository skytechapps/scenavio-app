import React, { useState } from "react";
import {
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
import type { LucideIcon } from "lucide-react-native";
import { images } from "@/content/images";
import { color } from "./theme";
export { color } from "./theme";
export const row: ViewStyle = { flexDirection: "row", alignItems: "center" };
export const panel: ViewStyle = {
  backgroundColor: color.panel,
  borderRadius: 18,
  borderWidth: 1,
  borderColor: color.line,
  padding: 20,
  gap: 14,
};
export const center: ViewStyle = { alignItems: "center", justifyContent: "center" };
export const fill = StyleSheet.absoluteFill;
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const phone = width < 700;
  const compact = width < 950;
  const pad = phone ? 16 : Math.min(72, width * 0.05);
  return { width, height, phone, compact, pad, gap: phone ? 13 : 20, inner: Math.min(width - pad * 2, 1320) };
}
const fonts = { regular: "Jakarta", medium: "Medium", semi: "Semi", bold: "Bold", heavy: "Heavy" };
type CopyProps = TextProps & { size?: number; weight?: keyof typeof fonts; tint?: string };
export function T({ size = 15, weight = "medium", tint = color.text, style, ...props }: CopyProps) {
  return (
    <Text
      {...props}
      style={[
        {
          color: tint,
          fontSize: size,
          fontFamily: fonts[weight],
          letterSpacing: size >= 20 ? -size * 0.035 : 0,
        },
        style,
      ]}
    />
  );
}
export function Art({ name, position = "center" }: { name: string; position?: string }) {
  return (
    <Image
      source={images[name]}
      style={fill}
      contentFit="cover"
      contentPosition={position as "center"}
      cachePolicy="memory-disk"
    />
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
};
export function Hit({ children, onPress, label, style, disabled, active, primary }: HitProps) {
  const [hover, set] = useState(false);
  const [focused, focus] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      accessibilityState={{ selected: active, disabled }}
      onHoverIn={() => set(true)}
      onHoverOut={() => set(false)}
      onFocus={() => focus(true)}
      onBlur={() => focus(false)}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        {
          opacity: disabled ? 0.5 : primary ? 1 : pressed ? 0.72 : hover ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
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
  size = 44,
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
          width: size,
          height: size,
          borderRadius: size,
          borderWidth: 1,
          borderColor: color.outlineOverlay,
          backgroundColor: color.scrim,
        },
        style,
      ]}
    >
      <Icon
        color={selected ? color.accent : color.text}
        fill={selected ? color.accent : color.transparent}
        size={size >= 50 ? 23 : 21}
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
  const { width } = useWindowDimensions();
  return (
    <Hit
      disabled={disabled}
      primary={!secondary}
      onPress={onPress}
      label={text}
      style={{ alignSelf: full ? "stretch" : "flex-start", borderRadius: 15 }}
    >
      <View
        style={[
          row,
          center,
          {
            paddingHorizontal: width < 365 ? 14 : play ? 27 : 20,
            minHeight: play ? 55 : 49,
            gap: 10,
            paddingVertical: 10,
            borderRadius: 15,
            backgroundColor: secondary ? color.elevated : color.transparent,
          },
        ]}
      >
        {Icon && <Icon size={play ? 21 : 19} color={secondary ? color.text : color.onPrimary} fill={play ? (secondary ? color.text : color.onPrimary) : color.transparent} />}
        <T size={play ? 17 : 15} weight="bold" tint={secondary ? color.text : color.onPrimary}>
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
      onPress={onPress}
      style={[
        center,
        {
          paddingHorizontal: 17,
          minHeight: 48,
          borderRadius: 24,
          borderColor: selected ? color.accent : color.line,
          borderWidth: 1,
          backgroundColor: selected ? color.selected : color.panel,
        },
      ]}
    >
      <T size={14} weight="semi" tint={selected ? color.accent : color.text}>
        {text}
      </T>
    </Hit>
  );
}
export function Meter({ value }: { value: number }) {
  return (
    <View style={{ height: 6, backgroundColor: color.track, borderRadius: 4, overflow: "hidden" }}>
      <View
        style={{ height: "100%", width: `${Math.min(value * 100, 100)}%`, backgroundColor: color.accent }}
      />
    </View>
  );
}
