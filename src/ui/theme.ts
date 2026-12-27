/** Global Soft Coral design tokens; overlays protect text on photography/video. */
const palette = {
  primary: "#FF8585",
  primaryPressed: "#EF6B76",
  bg: "#101114",
  panel: "#1B1D25",
  elevated: "#22242E",
  selected: "#302328",
  line: "#2B2E38",
  text: "#F8F9FC",
  secondary: "#B4B7C3",
  subdued: "#858A99",
  onPrimary: "#101114",
  success: "#4ADE80",
  error: "#F87171",
  warning: "#FBBF24",
  primaryHover: "#FF9A9A",
  focus: "#FFB6B6",
  track: "#575B68",
  overlay: "#101114E6",
  overlayMid: "#10111499",
  overlayLight: "#10111455",
  overlayFaint: "#10111422",
  transparent: "transparent",
  clear: "#10111400",
  scrim: "#101114CC",
  textOverlay: "#000000",
  outlineOverlay: "#FFFFFF66",
  dividerOverlay: "#FFFFFF28",
  japanFlag: "#D92043",
} as const;

export const color = {
  ...palette,
  // Compatibility aliases for existing components.
  accent: palette.primary,
  muted: palette.secondary,
  white: palette.text,
  green: palette.success,
  gold: palette.warning,
} as const;

export const space = { micro: 4, xs: 8, sm: 12, md: 16, lg: 20, section: 24, major: 32 } as const;
export const radius = { small: 8, control: 12, card: 16, sheet: 20, pill: 999 } as const;
export const icon = { small: 16, control: 20, nav: 22, feature: 28, stroke: 2 } as const;
export const size = { target: 48, header: 52, nav: 56, portrait: 32, artwork: 16 / 9 } as const;
export const layout = { phone: 640, tablet: 768, desktop: 960, content: 1120, reading: 736, sheet: 480,
  episodeMin: 152, worldMin: 160, cardMax: 320 } as const;
export const motion = { press: 120, small: 160, screen: 220, sheet: 280, progress: 240 } as const;
export const fonts = { regular: "Jakarta", medium: "Medium", semi: "Semi", bold: "Bold", heavy: "Heavy" } as const;
export const type = {
  title: { size: 26, line: 34, weight: "bold" },
  section: { size: 20, line: 28, weight: "bold" },
  card: { size: 16, line: 24, weight: "semi" },
  body: { size: 15, line: 24, weight: "regular" },
  button: { size: 14, line: 20, weight: "semi" },
  secondary: { size: 14, line: 20, weight: "regular" },
  meta: { size: 12, line: 18, weight: "medium" },
  label: { size: 12, line: 18, weight: "semi" },
  native: { size: 20, line: 30, weight: "semi" },
  reading: { size: 14, line: 22, weight: "regular" },
} as const;
export const surface = {
  backgroundColor: color.panel, borderColor: color.line, borderWidth: 1, borderRadius: radius.card,
} as const;
// The hierarchy is tonal; only a modal floats above the page.
export const elevation = { page: 0, sheet: 4 } as const;

/** Fit complete, equally wide columns inside the actual container. Singletons use a list variant. */
export function grid(width: number, count: number, minimum: number, fontScale: number, maximum = 5) {
  const min = minimum * Math.max(1, fontScale);
  const columns = Math.max(1, Math.min(count, maximum, Math.floor((width + space.sm) / (min + space.sm))));
  return { columns, cardWidth: Math.max(0, (width - (columns - 1) * space.sm) / columns) };
}
