import { ThemeAccent, ThemeMode } from "@/types";
import { ACCENT_HEX } from "@/constants/options";

export interface Palette {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  success: string;
  danger: string;
}

export function getPalette(mode: ThemeMode, accent: ThemeAccent): Palette {
  const accentHex = ACCENT_HEX[accent] ?? ACCENT_HEX.pink;

  if (mode === "light") {
    return {
      background: "#FBF8FF",
      surface: "#FFFFFF",
      surfaceAlt: "#F1EAFA",
      border: "#E4D9F5",
      textPrimary: "#1A1025",
      textSecondary: "#4A2E63",
      textMuted: "#8B7A9E",
      accent: accentHex,
      accentSoft: `${accentHex}22`,
      success: "#1FA97C",
      danger: "#E5484D"
    };
  }

  return {
    background: "#0F0A18",
    surface: "#1A1025",
    surfaceAlt: "#241634",
    border: "#332047",
    textPrimary: "#FBF8FF",
    textSecondary: "#C8B8E0",
    textMuted: "#8B7A9E",
    accent: accentHex,
    accentSoft: `${accentHex}33`,
    success: "#2FD991",
    danger: "#FF5C63"
  };
}
