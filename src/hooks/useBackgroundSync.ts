import { useEffect, useRef, useCallback } from "react";
import { AppState, AppStateStatus } from "react-native";
import NetInfo, { NetInfoState } from "@react-native-community/netinfo";
import { useSyncStore } from "@/store/useSyncStore";

/**
 * React hook that automatically handles background synchronization:
 * 1. Automatically triggers sync when an internet connection is established.
 * 2. Triggers sync when the app transitions to active foreground.
 * 3. Keeps sync state and unsynced counts reactive in UI.
 */
export function useBackgroundSync() {
  const isOnline = useSyncStore((s) => s.isOnline);
  const isSyncing = useSyncStore((s) => s.isSyncing);
  const unsyncedCount = useSyncStore((s) => s.unsyncedCount);
  const lastSyncedAt = useSyncStore((s) => s.lastSyncedAt);
  const lastError = useSyncStore((s) => s.lastError);

  const setOnline = useSyncStore((s) => s.setOnline);
  const refreshUnsyncedCount = useSyncStore((s) => s.refreshUnsyncedCount);
  const triggerSync = useSyncStore((s) => s.triggerSync);
  const initialize = useSyncStore((s) => s.initialize);

  const previousOnlineRef = useRef<boolean | null>(null);

  const syncNow = useCallback(async () => {
    return await triggerSync();
  }, [triggerSync]);

  useEffect(() => {
    // 1. Initialize store state
    initialize();

    // 2. Subscribe to Network Info
    const unsubscribeNetInfo = NetInfo.addEventListener((state: NetInfoState) => {
      const online = Boolean(state.isConnected && (state.isInternetReachable ?? true));
      const wasOffline = previousOnlineRef.current === false;
      previousOnlineRef.current = online;

      setOnline(online);

      // Automatically push un-synced entries once internet connection is established
      if (online && wasOffline) {
        console.log("Internet connection established. Automatically syncing pending entries...");
        triggerSync().catch((e) => console.warn("Auto-sync error on reconnect:", e));
      } else if (online) {
        // Refresh counts
        refreshUnsyncedCount();
      }
    });

    // 3. Subscribe to AppState changes (App foreground resume)
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === "active") {
        refreshUnsyncedCount();
        if (useSyncStore.getState().isOnline) {
          triggerSync().catch(() => {});
        }
      }
    };

    const appStateSub = AppState.addEventListener("change", handleAppStateChange);

    // 4. Periodic sync interval (every 45s if online)
    const interval = setInterval(() => {
      if (useSyncStore.getState().isOnline && !useSyncStore.getState().isSyncing) {
        refreshUnsyncedCount();
        triggerSync().catch(() => {});
      }
    }, 45000);

    return () => {
      unsubscribeNetInfo();
      appStateSub.remove();
      clearInterval(interval);
    };
  }, [initialize, setOnline, triggerSync, refreshUnsyncedCount]);

  return {
    isOnline,
    isSyncing,
    unsyncedCount,
    lastSyncedAt,
    lastError,
    syncNow
  };
}
