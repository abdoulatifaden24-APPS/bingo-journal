import { create } from "zustand";
import { executeSync, SyncResult } from "@/services/syncEngine";
import { getUnsyncedCounts, getLastSyncTime } from "@/db/database";
import { useCalendarStore } from "@/store/useCalendarStore";

interface SyncStoreState {
  isOnline: boolean;
  isSyncing: boolean;
  unsyncedCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;

  setOnline: (isOnline: boolean) => void;
  refreshUnsyncedCount: () => Promise<void>;
  triggerSync: () => Promise<SyncResult>;
  initialize: () => Promise<void>;
}

export const useSyncStore = create<SyncStoreState>((set, get) => ({
  isOnline: true,
  isSyncing: false,
  unsyncedCount: 0,
  lastSyncedAt: null,
  lastError: null,

  setOnline: (isOnline: boolean) => {
    set({ isOnline });
  },

  refreshUnsyncedCount: async () => {
    try {
      const counts = await getUnsyncedCounts();
      set({ unsyncedCount: counts.total });
    } catch (e) {
      console.warn("Failed to get unsynced counts:", e);
    }
  },

  initialize: async () => {
    try {
      const [lastSync, counts] = await Promise.all([
        getLastSyncTime(),
        getUnsyncedCounts()
      ]);
      set({
        lastSyncedAt: lastSync,
        unsyncedCount: counts.total
      });
    } catch (e) {
      console.warn("Sync store init warning:", e);
    }
  },

  triggerSync: async () => {
    if (get().isSyncing) {
      return {
        success: false,
        pushedCount: 0,
        pulledCount: 0,
        error: "Sync is already in progress."
      };
    }

    set({ isSyncing: true, lastError: null });

    try {
      const result = await executeSync();
      const lastSync = await getLastSyncTime();
      const counts = await getUnsyncedCounts();

      set({
        isSyncing: false,
        lastSyncedAt: lastSync,
        unsyncedCount: counts.total,
        lastError: result.success ? null : result.error || null
      });

      // If any items were pulled or updated, refresh in-memory stores
      if (result.pulledCount > 0) {
        const { useGameStore } = require("@/store/useGameStore");
        useGameStore.getState().refresh();
      }

      return result;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Sync failed";
      set({
        isSyncing: false,
        lastError: msg
      });
      return {
        success: false,
        pushedCount: 0,
        pulledCount: 0,
        error: msg
      };
    }
  }
}));
