import { create } from "zustand";
import { AppSettings, ThemeAccent, ThemeMode } from "@/types";
import { setSetting, loadAllSettings } from "@/db/database";
import { getPalette, Palette } from "@/theme/colors";

interface SettingsState extends AppSettings {
  isLoaded: boolean;
  palette: Palette;
  loadSettings: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setAccent: (accent: ThemeAccent) => Promise<void>;
  setCurrencySymbol: (symbol: string) => Promise<void>;
  setGeminiApiKey: (key: string) => Promise<void>;
  setGeminiModel: (model: string) => Promise<void>;
}

const DEFAULTS: AppSettings = {
  themeMode: "dark",
  accent: "pink",
  currencySymbol: "$",
  geminiApiKey: "",
  geminiModel: "gemini-2.5-flash"
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULTS,
  isLoaded: false,
  palette: getPalette(DEFAULTS.themeMode, DEFAULTS.accent),

  loadSettings: async () => {
    const stored = await loadAllSettings();
    const merged: AppSettings = { ...DEFAULTS, ...stored };
    set({
      ...merged,
      isLoaded: true,
      palette: getPalette(merged.themeMode, merged.accent)
    });
  },

  setThemeMode: async (mode) => {
    await setSetting("themeMode", mode);
    set({ themeMode: mode, palette: getPalette(mode, get().accent) });
  },

  setAccent: async (accent) => {
    await setSetting("accent", accent);
    set({ accent, palette: getPalette(get().themeMode, accent) });
  },

  setCurrencySymbol: async (symbol) => {
    await setSetting("currencySymbol", symbol);
    set({ currencySymbol: symbol });
  },

  setGeminiApiKey: async (key: string) => {
    await setSetting("geminiApiKey", key.trim());
    set({ geminiApiKey: key.trim() });
  },

  setGeminiModel: async (model: string) => {
    await setSetting("geminiModel", model);
    set({ geminiModel: model });
  }
}));
