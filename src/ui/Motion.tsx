import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { AccessibilityInfo, Platform } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

const Reduced = createContext(false);
export const useMotionPreference = () => useContext(Reduced);

export function MotionProvider({ children }: PropsWithChildren) {
  const initial = useReducedMotion();
  const [reduced, set] = useState(initial);
  useEffect(() => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      const change = () => set(query.matches);
      change();
      query.addEventListener("change", change);
      return () => query.removeEventListener("change", change);
    }
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (alive) set(value); });
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", set);
    return () => { alive = false; sub.remove(); };
  }, []);
  return <Reduced.Provider value={reduced}>{children}</Reduced.Provider>;
}
