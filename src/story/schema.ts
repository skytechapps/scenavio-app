export type Language = "ja" | "th" | "en" | "hi" | "kn" | "ko" | "fr" | "de" | "zh";
export type Country = { id: string; name: string; languages: Language[] };
export type World = {
  id: string;
  title: string;
  cover: string;
  language: Language;
  country?: Country;
  tags: string[];
  description: string;
  type?: "cultural" | "universal";
  publicationStatus?: "published" | "draft" | "coming-soon";
};
export type Series = {
  id: string;
  world: string;
  title: string;
  description?: string;
  image: string;
};
export type ExperienceMode = "watch" | "practice" | "simulate";
/** Optional for legacy packs; authored alongside the episode, never inferred from its title. */
export type LearningMetadata = {
  topic: string;
  category?: string;
  objectives?: string[];
  skills?: string[];
  tags?: string[];
  keyExpressions?: string[];
  curriculumStage?: string;
};
export type EpisodeInfo = {
  id: string;
  world: string;
  title: string;
  image: string;
  language?: Language;
  description?: string;
  imagePosition?: string;
  publicationStatus?: "published" | "draft";
  modes?: ExperienceMode[];
  translationLanguages?: Language[];
  categories?: string[];
  tags?: string[];
  objectives?: (string | { description: string; words: string[] })[];
  learning?: LearningMetadata;
  location: string;
  level: "Beginner" | "Intermediate" | "Hard";
  series?: string;
  episode_number?: number;
  minutes: number;
};
export type Emotion =
  | "idle"
  | "speaking"
  | "listening"
  | "happy"
  | "laughing"
  | "sad"
  | "thinking"
  | "neutral"
  | "confused"
  | "surprised"
  | "annoyed"
  | "angry"
  | "disappointed"
  | "excited";
export type MediaAsset = { id: string; path: string; durationMs?: number };
export type AudioAsset = MediaAsset & { cues?: { atMs: number; text: string }[] };
export type AnimationAsset = MediaAsset & { loop: boolean; fullScene?: boolean };
export type Character = {
  id: string;
  name: string;
  portrait: string;
  animations: Partial<Record<Emotion, string>>;
};
export type Phrase = {
  text: string;
  reading?: string;
  meaning: string;
  audio?: string;
  translations?: Record<string, string>;
};
export type Word = Phrase & {
  id: string;
  language: Language;
  category: string;
  example: Phrase;
  grammar?: string;
  formality?: string;
  other?: string | null;
};
// Optional extension to existing story packs. One muxed reel, with absolute media times in ms.
export type Conversation = {
  version: 1;
  language: Language;
  cast: Character[];
  video: string;
  draft: boolean;
  timing: "sentence" | "verified-segments";
  recalls?: { episode: string; ending: string; start: string }[];
};
export type Segment = { word: string; startMs?: number; endMs?: number };
export type DialogueTiming = {
  speaker: string;
  startMs: number;
  endMs: number;
  video: string;
  segments: Segment[];
  difficult?: boolean;
  prompt?: string;
};
export type Reaction = { emotion: Emotion; animation?: string; audio?: string };
export type Choice = {
  id: string;
  text: string;
  native?: string;
  reading?: string;
  translation?: string;
  next: string;
  reaction?: Reaction;
  feedback?: string;
  requires?: string;
  effect?: { xp?: number; flag?: string };
};
export type Ending = { id: string; title: string; outcome: string; feedback: string; reward: { xp: number } };
export type Scene = {
  id: string;
  timing?: DialogueTiming;
  dialogue: Phrase;
  reaction: Reaction;
  words: string[];
} & ({ choices: Choice[]; ending?: never } | { ending: Ending; choices?: never });
export type Episode = EpisodeInfo & {
  conversation?: Conversation;
  intro?: { animation: string; caption: string };
  character: Character;
  start: string;
  scenes: Scene[];
  vocabulary: Word[];
};
export type Pack = {
  version: number;
  worlds: World[];
  episodes: Episode[];
  audio: AudioAsset[];
  animations: AnimationAsset[];
};
export type Run = {
  episode: string;
  entry?: string;
  scene: string;
  steps: { scene: string; choice: string }[];
  flags: string[];
  words: string[];
  xp: number;
  feedback?: string;
  reaction?: Reaction;
};
