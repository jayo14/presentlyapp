const GOLD = "#F9C406";
const WHITE = "#FFFFFF";
const BLACK = "#000000";
const INK = "#1B1811";

const light = {
  background: "#FBF9F4",
  surface: "#FFFFFF",
  surfaceMuted: "#F5F2EB",
  cardBg: "#FFFFFF",
  input: "#FFFFFF",
  text: INK,
  textSecondary: "#4A4637",
  textMuted: "#6B6657",
  border: "#E8E3D7",
  borderStrong: "#B5AE9B",
  primary: GOLD,
  tint: GOLD,
  onPrimary: INK,
  goldInk: "#8A6A00",
  goldSoft: "#FEF8E6",
  hero: INK,
  heroText: "#FBF9F4",
  heroMuted: "#D9D2BD",
  success: "#15803D",
  successBg: "#DCFCE7",
  warning: "#B45309",
  warningBg: "#FEF3C7",
  error: "#B91C1C",
  errorBg: "#FEE2E2",
  overlay: "rgba(27,24,17,0.55)",
};

const dark: typeof light = {
  background: "#12110D",
  surface: "#1B1812",
  surfaceMuted: "#26221A",
  cardBg: "#1B1812",
  input: "#1B1812",
  text: "#FBF9F4",
  textSecondary: "#D9D2BD",
  textMuted: "#A39C86",
  border: "#302C22",
  borderStrong: "#5A5443",
  primary: GOLD,
  tint: GOLD,
  onPrimary: INK,
  goldInk: GOLD,
  goldSoft: "#2B2410",
  hero: "#26221A",
  heroText: "#FBF9F4",
  heroMuted: "#D9D2BD",
  success: "#4ADE80",
  successBg: "#12301D",
  warning: "#FBBF24",
  warningBg: "#35270A",
  error: "#F87171",
  errorBg: "#3A1616",
  overlay: "rgba(0,0,0,0.65)",
};

export type ThemeColors = typeof light;

export default {
  gold: GOLD,
  white: WHITE,
  black: BLACK,
  ink: INK,
  light,
  dark,
};
