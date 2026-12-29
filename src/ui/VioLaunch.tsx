import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet } from "react-native";
import { usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { useMotionPreference } from "./Motion";
import { color } from "./theme";
import { VioMark, Wordmark } from "./Vio";

// Match the native splash's 168 dp canvas while fonts and saved progress load.
export function VioLaunch({ screenReady }: { screenReady: boolean }) {
  const path = usePathname();
  const reduced = useMotionPreference();
  const [visible, show] = useState(() => !reduced && (path === "/" || path === "/onboarding"));
  const [laidOut, setLaidOut] = useState(false);
  const [greeted, setGreeted] = useState(false);
  const time = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  // With reduced motion or a deep link, hold the native splash until the route
  // is laid out. Otherwise replace it as soon as the identical icon is ready.
  const handoff = visible && !reduced ? laidOut : screenReady;
  useEffect(() => {
    if (handoff) SplashScreen.hide();
  }, [handoff]);

  useEffect(() => {
    if (reduced) show(false);
    if (!visible || reduced || !laidOut) return;
    const greeting = Animated.timing(time, {
      toValue: 900, duration: 900, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    });
    greeting.start(({ finished }) => { if (finished) setGreeted(true); });
    return () => greeting.stop();
  }, [visible, reduced, laidOut, time]);

  useEffect(() => {
    if (!visible || !greeted || !screenReady) return;
    const exit = Animated.timing(opacity, {
      toValue: 0, duration: 300, easing: Easing.inOut(Easing.ease), useNativeDriver: true, isInteraction: false,
    });
    exit.start(({ finished }) => { if (finished) show(false); });
    return () => exit.stop();
  }, [visible, greeted, screenReady, opacity]);

  if (!visible || reduced) return null;
  const fade = (inputRange: number[], outputRange: number[]) =>
    time.interpolate({ inputRange, outputRange, extrapolate: "clamp" });
  return <Animated.View onLayout={() => setLaidOut(true)}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, { backgroundColor: color.bg, alignItems: "center", justifyContent: "center",
      opacity }]}>
    <Animated.View style={{ position: "absolute", opacity: fade([300, 600, 900], [0, .32, .21]) }}>
      <Svg width={238} height={238} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="launchGlow">
            <Stop offset="0" stopColor={color.accent} />
            <Stop offset="1" stopColor={color.accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={50} cy={50} r={50} fill="url(#launchGlow)" />
      </Svg>
    </Animated.View>
    <VioMark pose="icon" size={168} />
    <Animated.View style={{ position: "absolute", opacity: fade([315, 350, 445, 490], [0, 1, 1, 0]) }}>
      <VioMark pose="icon" size={168} blink />
    </Animated.View>
    <Animated.View style={{ position: "absolute", top: "50%", marginTop: 78,
      opacity: fade([600, 870], [0, 1]) }}>
      <Wordmark width={188} />
    </Animated.View>
  </Animated.View>;
}
