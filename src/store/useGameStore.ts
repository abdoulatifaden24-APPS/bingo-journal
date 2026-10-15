import { create } from "zustand";
import { GameSession, NewGameSession } from "@/types";
import {
  getAllGames,
  insertGame,
  updateGame,
  deleteGame,
  clearAllGames,
  getDistinctLocations
} from "@/db/database";
import { useAuthStore } from "@/store/useAuthStore";
import { useSyncStore } from "@/store/useSyncStore";
import { useAchievementStore } from "@/store/useAchievementStore";

interface GameState {
  games: GameSession[];
  recentLocations: string[];
  isLoading: boolean;
  isInitialized: boolean;
  refresh: () => Promise<void>;
  addGame: (game: NewGameSession) => Promise<GameSession>;
  addGameSession: (game: NewGameSession) => Promise<GameSession>;
  editGame: (game: GameSession) => Promise<void>;
  updateLatestGameLocation: (location: string) => Promise<GameSession | null>;
  removeGame: (id: string) => Promise<void>;
  resetAllData: () => Promise<void>;
}

export const useGameStore = create<GameState>((set, get) => ({
  games: [],
  recentLocations: [],
  isLoading: false,
  isInitialized: false,

  refresh: async () => {
    set({ isLoading: true });
    try {
      const [games, locations] = await Promise.all([
        getAllGames(),
        getDistinctLocations()
      ]);
      set({ games, recentLocations: locations, isLoading: false, isInitialized: true });
      useAchievementStore.getState().updateGames(games);
    } catch (e) {
      console.warn("Failed to load games from SQLite:", e);
      set({ isLoading: false, isInitialized: true });
    }
  },

  addGame: async (game) => {
    const user = useAuthStore.getState().user;
    // 1. Immediate SQLite write
    const created = await insertGame(game, user?.id);

    // 2. Zero-latency optimistic UI update
    const prevGames = get().games;
    const prevLocations = get().recentLocations;
    const newLocations = prevLocations.includes(created.location)
      ? prevLocations
      : [created.location, ...prevLocations];

    const nextGames = [created, ...prevGames];
    set({
      games: nextGames,
      recentLocations: newLocations
    });

    // 3. Evaluate achievements and check for celebratory unlocks
    const { newUnlocks } = useAchievementStore.getState().updateGames(nextGames);
    if (newUnlocks && newUnlocks.length > 0) {
      useAchievementStore.getState().showUnlockCelebration(newUnlocks[0]);
    }

    // 4. Non-blocking background sync trigger
    setTimeout(() => {
      useSyncStore.getState().refreshUnsyncedCount();
      if (useSyncStore.getState().isOnline) {
        useSyncStore.getState().triggerSync().catch(() => {});
      }
    }, 0);

    return created;
  },

  addGameSession: async (game) => {
    return get().addGame(game);
  },

  editGame: async (game) => {
    const updatedGame: GameSession = {
      ...game,
      updatedAt: new Date().toISOString(),
      syncStatus: "pending"
    };

    // 1. Zero-latency optimistic UI update
    const updatedGames = get().games.map((g) => (g.id === game.id ? updatedGame : g));
    set({
      games: updatedGames
    });
    useAchievementStore.getState().updateGames(updatedGames);

    // 2. Local SQLite write
    await updateGame(updatedGame);

    // 3. Non-blocking background sync trigger
    setTimeout(() => {
      useSyncStore.getState().refreshUnsyncedCount();
      if (useSyncStore.getState().isOnline) {
        useSyncStore.getState().triggerSync().catch(() => {});
      }
    }, 0);
  },

  updateLatestGameLocation: async (location: string) => {
    const cleanLoc = location.trim();
    if (!cleanLoc) return null;
    const currentGames = get().games;
    if (currentGames.length === 0) return null;

    const latest = currentGames[0];
    const updated: GameSession = {
      ...latest,
      location: cleanLoc,
      updatedAt: new Date().toISOString(),
      syncStatus: "pending"
    };

    await get().editGame(updated);

    const prevLocations = get().recentLocations;
    if (!prevLocations.includes(cleanLoc)) {
      set({ recentLocations: [cleanLoc, ...prevLocations] });
    }

    return updated;
  },

  removeGame: async (id) => {
    // 1. Zero-latency optimistic UI update
    const remainingGames = get().games.filter((g) => g.id !== id);
    set({
      games: remainingGames
    });
    useAchievementStore.getState().updateGames(remainingGames);

    // 2. Local SQLite soft delete
    await deleteGame(id);

    // 3. Non-blocking background sync trigger
    setTimeout(() => {
      useSyncStore.getState().refreshUnsyncedCount();
      if (useSyncStore.getState().isOnline) {
        useSyncStore.getState().triggerSync().catch(() => {});
      }
    }, 0);
  },

  resetAllData: async () => {
    await clearAllGames();
    set({ games: [], recentLocations: [] });
    useAchievementStore.getState().updateGames([]);
    useSyncStore.getState().refreshUnsyncedCount();
  }
}));

