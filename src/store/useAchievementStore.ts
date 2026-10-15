import { create } from "zustand";
import { GameSession } from "@/types";
import { Achievement, PlayerRank } from "@/types/achievements";
import { evaluateAchievements, AchievementEvaluation } from "@/utils/achievementEvaluator";
import { getSetting, setSetting } from "@/db/database";

const ACKNOWLEDGED_ACHIEVEMENTS_KEY = "acknowledged_achievement_ids";

interface AchievementState {
  evaluation: AchievementEvaluation;
  acknowledgedIds: string[];
  isLoaded: boolean;
  newlyUnlockedModalAchievement: Achievement | null;

  loadAcknowledged: () => Promise<void>;
  updateGames: (games: GameSession[]) => { newUnlocks: Achievement[] };
  acknowledgeAchievement: (id: string) => Promise<void>;
  showUnlockCelebration: (achievement: Achievement) => void;
  dismissUnlockCelebration: () => void;
}

const INITIAL_EVALUATION: AchievementEvaluation = evaluateAchievements([]);

export const useAchievementStore = create<AchievementState>((set, get) => ({
  evaluation: INITIAL_EVALUATION,
  acknowledgedIds: [],
  isLoaded: false,
  newlyUnlockedModalAchievement: null,

  loadAcknowledged: async () => {
    try {
      const saved = await getSetting<string[]>(ACKNOWLEDGED_ACHIEVEMENTS_KEY);
      const acknowledged = Array.isArray(saved) ? saved : [];
      set({ acknowledgedIds: acknowledged, isLoaded: true });
    } catch {
      set({ acknowledgedIds: [], isLoaded: true });
    }
  },

  updateGames: (games: GameSession[]) => {
    const nextEvaluation = evaluateAchievements(games);
    const { acknowledgedIds, isLoaded } = get();

    // Check if any achievement is unlocked but not yet acknowledged
    const currentlyUnlocked = nextEvaluation.achievements.filter((a) => a.isUnlocked);
    const newUnlocks = isLoaded
      ? currentlyUnlocked.filter((a) => !acknowledgedIds.includes(a.id))
      : [];

    set({ evaluation: nextEvaluation });
    return { newUnlocks };
  },

  acknowledgeAchievement: async (id: string) => {
    const current = get().acknowledgedIds;
    if (current.includes(id)) return;

    const next = [...current, id];
    set({ acknowledgedIds: next });
    try {
      await setSetting(ACKNOWLEDGED_ACHIEVEMENTS_KEY, next);
    } catch (e) {
      console.warn("Failed to persist acknowledged achievement:", e);
    }
  },

  showUnlockCelebration: (achievement: Achievement) => {
    set({ newlyUnlockedModalAchievement: achievement });
  },

  dismissUnlockCelebration: () => {
    const current = get().newlyUnlockedModalAchievement;
    if (current) {
      get().acknowledgeAchievement(current.id);
    }
    set({ newlyUnlockedModalAchievement: null });
  }
}));
