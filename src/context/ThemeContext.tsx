import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Dimensions, View, StyleSheet } from "react-native";
import ConfettiCannon from "react-native-confetti-cannon";
import * as Haptics from "expo-haptics";
import { getSetting, setSetting } from "@/db/database";
import { useSettingsStore } from "@/store/useSettingsStore";
import { Palette } from "@/theme/colors";

export type PresetTheme = "Emerald" | "Gold" | "Neon Party" | "Ocean";

export interface ThemeDefinition {
  id: PresetTheme;
  name: string;
  description: string;
  accent: string;
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentSoft: string;
  success: string;
  danger: string;
  gradient: [string, string, string];
  palette: Palette;
}

export const PRESET_THEMES: Record<PresetTheme, ThemeDefinition> = {
  Emerald: {
    id: "Emerald",
    name: "Emerald Neon",
    description: "Neon Green & Dark Purple (Default)",
    accent: "#10B981",
    background: "#13111C",
    surface: "#1D192B",
    surfaceAlt: "#27223A",
    border: "#3B3354",
    textPrimary: "#FFFFFF",
    textSecondary: "#C4B5FD",
    textMuted: "#8B82A6",
    accentSoft: "rgba(16, 185, 129, 0.2)",
    success: "#10B981",
    danger: "#EF4444",
    gradient: ["#13111C", "#1F1A30", "#10B981"],
    palette: {
      background: "#13111C",
      surface: "#1D192B",
      surfaceAlt: "#27223A",
      border: "#3B3354",
      textPrimary: "#FFFFFF",
      textSecondary: "#C4B5FD",
      textMuted: "#8B82A6",
      accent: "#10B981",
      accentSoft: "rgba(16, 185, 129, 0.2)",
      success: "#10B981",
      danger: "#EF4444"
    }
  },
  Gold: {
    id: "Gold",
    name: "Royal Gold",
    description: "Amber Gold & Midnight Blue",
    accent: "#F59E0B",
    background: "#0F172A",
    surface: "#1E293B",
    surfaceAlt: "#334155",
    border: "#475569",
    textPrimary: "#F8FAFC",
    textSecondary: "#CBD5E1",
    textMuted: "#94A3B8",
    accentSoft: "rgba(245, 158, 11, 0.22)",
    success: "#10B981",
    danger: "#EF4444",
    gradient: ["#0F172A", "#1E293B", "#F59E0B"],
    palette: {
      background: "#0F172A",
      surface: "#1E293B",
      surfaceAlt: "#334155",
      border: "#475569",
      textPrimary: "#F8FAFC",
      textSecondary: "#CBD5E1",
      textMuted: "#94A3B8",
      accent: "#F59E0B",
      accentSoft: "rgba(245, 158, 11, 0.22)",
      success: "#10B981",
      danger: "#EF4444"
    }
  },
  "Neon Party": {
    id: "Neon Party",
    name: "Neon Party",
    description: "Electric Pink & Deep Violet",
    accent: "#EC4899",
    background: "#1E1B4B",
    surface: "#2E1065",
    surfaceAlt: "#3B0764",
    border: "#581C87",
    textPrimary: "#FDF2F8",
    textSecondary: "#F472B6",
    textMuted: "#A855F7",
    accentSoft: "rgba(236, 72, 153, 0.25)",
    success: "#34D399",
    danger: "#F43F5E",
    gradient: ["#1E1B4B", "#2E1065", "#EC4899"],
    palette: {
      background: "#1E1B4B",
      surface: "#2E1065",
      surfaceAlt: "#3B0764",
      border: "#581C87",
      textPrimary: "#FDF2F8",
      textSecondary: "#F472B6",
      textMuted: "#A855F7",
      accent: "#EC4899",
      accentSoft: "rgba(236, 72, 153, 0.25)",
      success: "#34D399",
      danger: "#F43F5E"
    }
  },
  Ocean: {
    id: "Ocean",
    name: "Ocean Glow",
    description: "Vibrant Teal & Charcoal",
    accent: "#14B8A6",
    background: "#18181B",
    surface: "#27272A",
    surfaceAlt: "#3F3F46",
    border: "#52525B",
    textPrimary: "#FAFAFA",
    textSecondary: "#A1A1AA",
    textMuted: "#71717A",
    accentSoft: "rgba(20, 184, 166, 0.22)",
    success: "#2DD4BF",
    danger: "#FB7185",
    gradient: ["#18181B", "#27272A", "#14B8A6"],
    palette: {
      background: "#18181B",
      surface: "#27272A",
      surfaceAlt: "#3F3F46",
      border: "#52525B",
      textPrimary: "#FAFAFA",
      textSecondary: "#A1A1AA",
      textMuted: "#71717A",
      accent: "#14B8A6",
      accentSoft: "rgba(20, 184, 166, 0.22)",
      success: "#2DD4BF",
      danger: "#FB7185"
    }
  }
};

const THEME_STORAGE_KEY = "active_preset_theme";
const CELEBRATION_STORAGE_KEY = "celebration_effects_enabled";

interface ThemeContextValue {
  theme: PresetTheme;
  themeDef: ThemeDefinition;
  palette: Palette;
  setTheme: (newTheme: PresetTheme) => Promise<void>;
  isCelebrationEnabled: boolean;
  setCelebrationEnabled: (enabled: boolean) => Promise<void>;
  triggerCelebration: (count?: number) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "Emerald",
  themeDef: PRESET_THEMES.Emerald,
  palette: PRESET_THEMES.Emerald.palette,
  setTheme: async () => {},
  isCelebrationEnabled: true,
  setCelebrationEnabled: async () => {},
  triggerCelebration: () => {}
});

export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<PresetTheme>("Emerald");
  const [isCelebrationEnabled, setCelebrationEnabledState] = useState<boolean>(true);
  const [celebrationKey, setCelebrationKey] = useState<number>(0);
  const [isCelebrating, setIsCelebrating] = useState<boolean>(false);
  const [confettiCount, setConfettiCount] = useState<number>(80);

  // Sync with store & load persisted preferences
  useEffect(() => {
    (async () => {
      try {
        const savedTheme = await getSetting<PresetTheme>(THEME_STORAGE_KEY);
        if (savedTheme && PRESET_THEMES[savedTheme]) {
          setThemeState(savedTheme);
          useSettingsStore.setState({ palette: PRESET_THEMES[savedTheme].palette });
        } else {
          // Initialize default Emerald theme palette in store
          useSettingsStore.setState({ palette: PRESET_THEMES.Emerald.palette });
        }

        const savedCelebration = await getSetting<boolean>(CELEBRATION_STORAGE_KEY);
        if (typeof savedCelebration === "boolean") {
          setCelebrationEnabledState(savedCelebration);
        }
      } catch (err) {
        console.warn("Error loading theme settings:", err);
      }
    })();
  }, []);

  const setTheme = useCallback(async (newTheme: PresetTheme) => {
    if (!PRESET_THEMES[newTheme]) return;
    setThemeState(newTheme);
    const def = PRESET_THEMES[newTheme];
    // Keep Zustand store palette synchronized so any store consumers update seamlessly
    useSettingsStore.setState({ palette: def.palette });
    try {
      await setSetting(THEME_STORAGE_KEY, newTheme);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (err) {
      console.warn("Error saving theme setting:", err);
    }
  }, []);

  const setCelebrationEnabled = useCallback(async (enabled: boolean) => {
    setCelebrationEnabledState(enabled);
    try {
      await setSetting(CELEBRATION_STORAGE_KEY, enabled);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (err) {
      console.warn("Error saving celebration setting:", err);
    }
  }, []);

  const triggerCelebration = useCallback((count = 80) => {
    if (!isCelebrationEnabled) return;
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    setConfettiCount(count);
    setCelebrationKey((prev) => prev + 1);
    setIsCelebrating(true);

    setTimeout(() => {
      setIsCelebrating(false);
    }, 4000);
  }, [isCelebrationEnabled]);

  const themeDef = PRESET_THEMES[theme] || PRESET_THEMES.Emerald;
  const { width } = Dimensions.get("window");

  const confettiColors = [
    themeDef.accent,
    themeDef.success,
    "#FBBF24", // Gold
    "#EC4899", // Pink
    "#38BDF8", // Sky
    "#A855F7"  // Purple
  ];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themeDef,
        palette: themeDef.palette,
        setTheme,
        isCelebrationEnabled,
        setCelebrationEnabled,
        triggerCelebration
      }}
    >
      <View style={{ flex: 1, backgroundColor: themeDef.background }}>
        {children}

        {isCelebrating && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <ConfettiCannon
              key={celebrationKey}
              count={confettiCount}
              origin={{ x: width / 2, y: -20 }}
              fallSpeed={2800}
              explosionSpeed={350}
              colors={confettiColors}
              fadeOut
              autoStart
              onAnimationEnd={() => setIsCelebrating(false)}
            />
          </View>
        )}
      </View>
    </ThemeContext.Provider>
  );
}
