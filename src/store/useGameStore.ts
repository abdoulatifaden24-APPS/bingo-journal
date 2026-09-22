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

interface GameState {
  games: GameSession[];
  recentLocations: string[];
  isLoading: boolean;
  isInitialized: boolean;
  refresh: () => Promise<void>;
  addGame: (game: NewGameSession) => Promise<GameSession>;
  editGame: (game: GameSession) => Promise<void>;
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

    set({
      games: [created, ...prevGames],
      recentLocations: newLocations
    });

    // 3. Non-blocking background sync trigger
    setTimeout(() => {
      useSyncStore.getState().refreshUnsyncedCount();
      if (useSyncStore.getState().isOnline) {
        useSyncStore.getState().triggerSync().catch(() => {});
      }
    }, 0);

    return created;
  },

  editGame: async (game) => {
    const updatedGame: GameSession = {
      ...game,
      updatedAt: new Date().toISOString(),
      syncStatus: "pending"
    };

    // 1. Zero-latency optimistic UI update
    set({
      games: get().games.map((g) => (g.id === game.id ? updatedGame : g))
    });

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

  removeGame: async (id) => {
    // 1. Zero-latency optimistic UI update
    set({
      games: get().games.filter((g) => g.id !== id)
    });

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
    useSyncStore.getState().refreshUnsyncedCount();
  }
}));

