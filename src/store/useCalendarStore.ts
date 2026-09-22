import { create } from "zustand";
import { CalendarNote, DateKey } from "@/types";
import { getNotesInRange, upsertNote, deleteNote } from "@/db/database";
import { useAuthStore } from "@/store/useAuthStore";
import { useSyncStore } from "@/store/useSyncStore";

interface CalendarState {
  notesByDate: Record<DateKey, CalendarNote>;
  isLoading: boolean;
  loadRange: (startDate: DateKey, endDate: DateKey) => Promise<void>;
  saveNote: (date: DateKey, note: string, plannedBudget: number | null) => Promise<void>;
  removeNote: (date: DateKey) => Promise<void>;
}

export const useCalendarStore = create<CalendarState>((set, get) => ({
  notesByDate: {},
  isLoading: false,

  loadRange: async (startDate, endDate) => {
    set({ isLoading: true });
    try {
      const notes = await getNotesInRange(startDate, endDate);
      const merged = { ...get().notesByDate };
      for (const n of notes) {
        merged[n.date] = n;
      }
      set({ notesByDate: merged, isLoading: false });
    } catch (e) {
      console.warn("loadRange error:", e);
      set({ isLoading: false });
    }
  },

  saveNote: async (date, note, plannedBudget) => {
    const trimmedNote = note.trim();
    const isEmpty = trimmedNote.length === 0 && plannedBudget == null;
    const user = useAuthStore.getState().user;

    if (isEmpty) {
      // Optimistic in-memory delete
      const { [date]: _removed, ...rest } = get().notesByDate;
      set({ notesByDate: rest });
      // SQLite soft delete
      await deleteNote(date);
    } else {
      const now = new Date().toISOString();
      const updatedNote: CalendarNote = {
        date,
        note: trimmedNote,
        plannedBudget,
        updatedAt: now,
        syncStatus: "pending",
        userId: user?.id || null,
        isDeleted: false
      };

      // Optimistic in-memory update (0ms delay)
      set({
        notesByDate: {
          ...get().notesByDate,
          [date]: updatedNote
        }
      });

      // SQLite write
      await upsertNote(date, trimmedNote, plannedBudget, user?.id);
    }

    // Trigger sync
    setTimeout(() => {
      useSyncStore.getState().refreshUnsyncedCount();
      if (useSyncStore.getState().isOnline) {
        useSyncStore.getState().triggerSync().catch(() => {});
      }
    }, 0);
  },

  removeNote: async (date) => {
    const { [date]: _removed, ...rest } = get().notesByDate;
    set({ notesByDate: rest });
    await deleteNote(date);

    setTimeout(() => {
      useSyncStore.getState().refreshUnsyncedCount();
      if (useSyncStore.getState().isOnline) {
        useSyncStore.getState().triggerSync().catch(() => {});
      }
    }, 0);
  }
}));

