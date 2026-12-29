import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { storage } from "./storage";
import type { Language, Run } from "@/story/schema";

export function day(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
}
export function toggle<T>(items: T[], item: T) {
  return items.includes(item) ? items.filter((x) => x !== item) : [item, ...items];
}
export type Profile = {
  interests: string[];
  goal: string;
  level: string;
  explanation: string;
};
export type Assistance = {
  reading: boolean;
  meanings: boolean;
  autoPause: boolean;
  repeatHard: boolean;
  rate: number;
};
export type Player = {
  xp: number;
  streak: number;
  lastDay: number;
  saved: string[];
  words: string[];
  discovered: string[];
  endings: Record<string, string[]>;
  runs: Record<string, Run>;
  active?: string;
  selectedWorld?: string;
  selectedLanguage?: Language;
  selectedSeries?: string;
  translations: boolean;
  assistance: Assistance;
  voice: boolean;
  profile: Profile;
  onboardingComplete?: boolean;
  offline: string[];
  offlineAdSlot?: boolean;
  completed: number;
  result?: { run: Run; earned: number; daily: boolean; bonus: number };
  update: (data: Partial<Player>) => void;
  reset: () => void;
};
const initial = {
  xp: 0,
  streak: 0,
  lastDay: 0,
  completed: 0,
  saved: [],
  words: [],
  discovered: [],
  endings: {},
  runs: {},
  translations: true,
  assistance: { reading: true, meanings: true, autoPause: false, repeatHard: false, rate: 1 },
  voice: true,
  profile: { interests: [], goal: "", level: "Beginner", explanation: "English" },
  offline: [],
  offlineAdSlot: false,
  active: undefined,
  selectedWorld: undefined,
  selectedLanguage: undefined,
  selectedSeries: undefined,
  onboardingComplete: undefined,
  result: undefined,
} satisfies Omit<Player, "update" | "reset">;
export const usePlayer = create<Player>()(
  persist(
    (set) => ({
      ...initial,
      update: (data) => set(data),
      reset: () => set(initial),
    }),
    { name: "scenavio-player", version: 1, storage: createJSONStorage(() => storage) },
  ),
);
