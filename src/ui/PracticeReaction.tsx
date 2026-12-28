import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";
import { useMotionPreference } from "./Motion";
import { PracticeKitten, type Expression } from "./PracticeKitten";

// Transform the local artwork on the UI thread, independently of speech events.
const reactions = {
  ready: {
    duration: 3200,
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
  coaching: {
    duration: 2400,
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

export type ReactionName = Expression;

export function PracticeReaction({ name, celebrate = false }: { name: ReactionName; celebrate?: boolean }) {
  const reduced = useMotionPreference();
  const progress = useRef(new Animated.Value(0)).current;
  const motion = reactions[name];
  useEffect(() => {
    if (reduced) return;
    progress.setValue(0);
    const animation = Animated.loop(Animated.timing(progress, {
      toValue: 1, duration: motion.duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    }), { iterations: celebrate ? 1 : -1 });
    animation.start();
    return () => animation.stop();
  }, [motion, progress, reduced, celebrate]);

  const size = celebrate ? 100 : 68;
  const inputRange = [0, .25, .5, .75, 1];
  return <Animated.View accessible={false}
    style={{ width: size, height: size, transform: reduced ? [] : [
      { translateY: progress.interpolate({ inputRange, outputRange: motion.y }) },
      { rotate: progress.interpolate({ inputRange, outputRange: motion.tilt.map(angle => `${angle}deg`) }) },
      { scale: progress.interpolate({ inputRange, outputRange: motion.scale }) },
    ] }}>
    <PracticeKitten size={size} expression={name} />
  </Animated.View>;
}
