import { memo, useEffect, useId, useRef, useState } from "react";
import { Animated, Easing, StyleSheet } from "react-native";
import { SvgXml } from "react-native-svg";
import { useIsFocused } from "@react-navigation/native";
import { vioArt, vioSVG, wordmark, type Pose } from "@/brand/vio";
import { useMotionPreference } from "./Motion";

// Transform the local artwork on the UI thread, independently of speech events.
const reactions = {
  ready: {
    duration: 2500,
    y: [0, -2, -3, -2, 0], tilt: [0, -2, 0, 2, 0], scale: [1, 1.015, 1.03, 1.015, 1],
  },
  listening: {
    duration: 1800,
    y: [0, -2, -2, 1, 0], tilt: [0, -6, -6, 2, 0], scale: [1, 1.08, 1.06, 1, 1],
  },
  encouraging: {
    duration: 2000,
    y: [0, -4, 1, 0, 0], tilt: [0, 5, -3, 0, 0], scale: [1, 1.05, .98, 1, 1],
  },
  thinking: {
    duration: 1500,
    y: [0, -2, 1, -2, 0], tilt: [0, 4, -3, 2, 0], scale: [1, 1.04, 1, 1, 1],
  },
  happy: {
    duration: 950,
    y: [5, -9, 3, -4, 0], tilt: [-12, 9, -6, 3, 0], scale: [.65, 1.12, .95, 1.05, 1],
  },
  delighted: {
    duration: 1000,
    y: [10, -8, 1, -4, 0], tilt: [-14, 8, -5, 4, 0], scale: [.7, 1.14, .96, 1.07, 1],
  },
};

export type ReactionName = keyof typeof reactions;

export function Wordmark({ width }: { width: number }) {
  return <SvgXml xml={wordmark} width={width} height={width * 156 / 852} />;
}

// Static mark for navigation and the native-splash handoff.
export const VioMark = memo(function VioMark({ size, pose = "mark", blink = false }: {
  size: number; pose?: "mark" | "icon"; blink?: boolean;
}) {
  const { base, detail } = vioArt(pose, blink, `vio${useId().replace(/\W/g, "")}`);
  return <SvgXml xml={vioSVG(detail + base)} width={size} height={size * 456 / 540} />;
});

const frames = [0, .25, .5, .75, 1];
export const Vio = memo(function Vio({ name = "ready", size = 76, celebrate = false }: {
  name?: ReactionName; size?: number; celebrate?: boolean;
}) {
  const reduced = useMotionPreference();
  const focused = useIsFocused();
  const still = reduced || !focused;
  const progress = useRef(new Animated.Value(0)).current;
  const [blink, setBlink] = useState(false);
  const motion = reactions[name];
  const id = `vio${useId().replace(/\W/g, "")}`;
  const { base, detail, behind } = vioArt(name, blink, id);
  useEffect(() => {
    if (still || (name !== "ready" && name !== "listening")) return;
    let reopen: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setBlink(true);
      reopen = setTimeout(() => setBlink(false), 130);
    }, 3600);
    return () => { clearInterval(interval); clearTimeout(reopen); setBlink(false); };
  }, [still, name]);
  useEffect(() => {
    if (still) return;
    progress.setValue(0);
    const animation = Animated.loop(Animated.timing(progress, {
      toValue: 1, duration: motion.duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    }), { iterations: celebrate || name === "happy" || name === "delighted" ? 1 : -1 });
    animation.start();
    return () => animation.stop();
  }, [motion, progress, still, celebrate, name]);

  const height = size * 456 / 540;
  const cue = (outputRange: number[]) => progress.interpolate({ inputRange: frames, outputRange });
  const gesture = !!detail && <Animated.View style={[StyleSheet.absoluteFill, !still && gestureStyle(name, progress, size)]}>
    <SvgXml width={size} height={height} xml={vioSVG(detail)} />
  </Animated.View>;
  return <Animated.View accessible={false}
    pointerEvents="none" style={{ width: size, height, transform: still ? [] : [
      { translateY: cue(motion.y) },
      { rotate: progress.interpolate({ inputRange: frames, outputRange: motion.tilt.map(angle => `${angle}deg`) }) },
      { scale: cue(motion.scale) },
    ] }}>
    {behind && gesture}
    <SvgXml width={size} height={height} xml={vioSVG(base)} />
    {!behind && gesture}
  </Animated.View>;
});

// Move the raised arm around its shoulder, independently of Vio's body.
function gestureStyle(name: Pose, progress: Animated.Value, size: number) {
  if (name === "ready" || name === "happy") {
    const wave = name === "ready";
    const degrees = wave ? [0, -13, 5, -10, 4, 0, 0] : [0, -6, 2, -6, 2, -4, 0];
    const pivot = size * (wave ? .2 : .02);
    return { transform: [
      { translateX: pivot }, { translateY: size * .13 },
      { rotate: progress.interpolate({
        inputRange: wave ? [0, .09, .18, .27, .36, .46, 1] : [0, .17, .32, .47, .62, .77, 1],
        outputRange: degrees.map(value => `${value}deg`),
      }) },
      { translateY: -size * .13 }, { translateX: -pivot },
    ] };
  }
  return { opacity: progress.interpolate({ inputRange: frames, outputRange: [.45, 1, .65, 1, name === "delighted" ? 1 : .45] }) };
}
