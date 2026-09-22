import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  getPendingGames,
  markGamesSynced,
  purgeDeletedGames,
  upsertRemoteGames,
  getPendingCalendarNotes,
  markCalendarNotesSynced,
  purgeDeletedCalendarNotes,
  upsertRemoteCalendarNotes,
  getLastSyncTime,
  setLastSyncTime,
  getUnsyncedCounts,
  rowToGameSession
} from "@/db/database";
import { GameSession, CalendarNote } from "@/types";

export interface SyncResult {
  success: boolean;
  pushedCount: number;
  pulledCount: number;
  error?: string;
}

/**
 * Core two-way offline-first sync engine.
 * Pushes local SQLite pending changes to Supabase, then pulls remote updates.
 */
export async function executeSync(): Promise<SyncResult> {
  if (!isSupabaseConfigured()) {
    const counts = await getUnsyncedCounts();
    return {
      success: false,
      pushedCount: 0,
      pulledCount: 0,
      error: "Supabase is not configured yet. Changes are safely saved locally in SQLite."
    };
  }

  const supabase = getSupabase();
  const now = new Date().toISOString();
  let totalPushed = 0;
  let totalPulled = 0;

  try {
    // -----------------------------------------------------------------------
    // 1. PUSH PENDING GAMES
    // -----------------------------------------------------------------------
    const pendingGames = await getPendingGames(200);

    if (pendingGames.length > 0) {
      const activePending = pendingGames.filter((g) => g.is_deleted === 0);
      const deletedPending = pendingGames.filter((g) => g.is_deleted === 1);

      // A. Upsert active games to Supabase
      if (activePending.length > 0) {
        const payload = activePending.map((g) => {
          let parsedPatterns = [];
          try {
            parsedPatterns = JSON.parse(g.patterns);
          } catch {
            parsedPatterns = [];
          }
          return {
            id: g.id,
            date_time: g.dateTime,
            location: g.location,
            game_type: g.gameType,
            buy_in: g.buyIn,
            winnings: g.winnings,
            patterns: parsedPatterns,
            notes: g.notes || "",
            photo_uri: g.photoUri || null,
            created_at: g.createdAt,
            updated_at: g.updatedAt,
            synced_at: now,
            user_id: g.user_id || "anonymous"
          };
        });

        const { error: upsertError } = await supabase
          .from("games")
          .upsert(payload, { onConflict: "id" });

        if (upsertError) {
          throw new Error(`Failed to push games: ${upsertError.message}`);
        }

        const syncedIds = activePending.map((g) => g.id);
        await markGamesSynced(syncedIds, now);
        totalPushed += syncedIds.length;
      }

      // B. Delete soft-deleted games from Supabase
      if (deletedPending.length > 0) {
        const deletedIds = deletedPending.map((g) => g.id);
        const { error: deleteError } = await supabase
          .from("games")
          .delete()
          .in("id", deletedIds);

        if (!deleteError) {
          await purgeDeletedGames(deletedIds);
          totalPushed += deletedIds.length;
        } else {
          console.warn("Soft delete push error in Supabase:", deleteError);
        }
      }
    }

    // -----------------------------------------------------------------------
    // 2. PUSH PENDING CALENDAR NOTES
    // -----------------------------------------------------------------------
    const pendingNotes = await getPendingCalendarNotes(200);

    if (pendingNotes.length > 0) {
      const activeNotes = pendingNotes.filter((n) => n.is_deleted === 0);
      const deletedNotes = pendingNotes.filter((n) => n.is_deleted === 1);

      // A. Upsert active calendar notes to Supabase
      if (activeNotes.length > 0) {
        const payload = activeNotes.map((n) => ({
          date: n.date,
          note: n.note || "",
          planned_budget: n.plannedBudget,
          updated_at: n.updatedAt,
          synced_at: now,
          user_id: n.user_id || "anonymous"
        }));

        const { error: noteUpsertError } = await supabase
          .from("calendar_notes")
          .upsert(payload, { onConflict: "date,user_id" });

        if (noteUpsertError) {
          // If the primary key differs in table schema, fallback to date conflict
          const { error: fallbackError } = await supabase
            .from("calendar_notes")
            .upsert(payload);

          if (fallbackError) {
            console.warn("Note upsert warning:", fallbackError);
          } else {
            const syncedDates = activeNotes.map((n) => n.date);
            await markCalendarNotesSynced(syncedDates, now);
            totalPushed += syncedDates.length;
          }
        } else {
          const syncedDates = activeNotes.map((n) => n.date);
          await markCalendarNotesSynced(syncedDates, now);
          totalPushed += syncedDates.length;
        }
      }

      // B. Delete soft-deleted notes from Supabase
      if (deletedNotes.length > 0) {
        const deletedDates = deletedNotes.map((n) => n.date);
        const { error: noteDeleteError } = await supabase
          .from("calendar_notes")
          .delete()
          .in("date", deletedDates);

        if (!noteDeleteError) {
          await purgeDeletedCalendarNotes(deletedDates);
          totalPushed += deletedDates.length;
        }
      }
    }

    // -----------------------------------------------------------------------
    // 3. PULL REMOTE UPDATES (Incremental pull since last sync)
    // -----------------------------------------------------------------------
    const lastSync = await getLastSyncTime();
    let remoteGamesQuery = supabase.from("games").select("*");
    if (lastSync) {
      remoteGamesQuery = remoteGamesQuery.gt("updated_at", lastSync);
    }

    const { data: remoteGames, error: pullGamesError } = await remoteGamesQuery.limit(500);

    if (!pullGamesError && remoteGames && remoteGames.length > 0) {
      const formattedRemoteGames: GameSession[] = remoteGames.map((row: any) => ({
        id: row.id,
        dateTime: row.date_time || row.dateTime,
        location: row.location || "",
        gameType: row.game_type || row.gameType || "75-Ball",
        buyIn: Number(row.buy_in ?? row.buyIn ?? 0),
        winnings: Number(row.winnings ?? 0),
        patterns: Array.isArray(row.patterns)
          ? row.patterns
          : typeof row.patterns === "string"
          ? JSON.parse(row.patterns)
          : [],
        notes: row.notes || "",
        photoUri: row.photo_uri || row.photoUri || null,
        createdAt: row.created_at || row.createdAt || row.updated_at || now,
        updatedAt: row.updated_at || row.updatedAt || now,
        syncStatus: "synced",
        syncedAt: row.synced_at || now,
        userId: row.user_id,
        isDeleted: false
      }));

      await upsertRemoteGames(formattedRemoteGames);
      totalPulled += formattedRemoteGames.length;
    }

    // Pull remote calendar notes
    let remoteNotesQuery = supabase.from("calendar_notes").select("*");
    if (lastSync) {
      remoteNotesQuery = remoteNotesQuery.gt("updated_at", lastSync);
    }
    const { data: remoteNotes, error: pullNotesError } = await remoteNotesQuery.limit(500);

    if (!pullNotesError && remoteNotes && remoteNotes.length > 0) {
      const formattedRemoteNotes: CalendarNote[] = remoteNotes.map((row: any) => ({
        date: row.date,
        note: row.note || "",
        plannedBudget: row.planned_budget !== null ? Number(row.planned_budget) : null,
        updatedAt: row.updated_at || now,
        syncStatus: "synced",
        syncedAt: row.synced_at || now,
        userId: row.user_id,
        isDeleted: false
      }));

      await upsertRemoteCalendarNotes(formattedRemoteNotes);
      totalPulled += formattedRemoteNotes.length;
    }

    // Save last sync time
    await setLastSyncTime(now);

    return {
      success: true,
      pushedCount: totalPushed,
      pulledCount: totalPulled
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Sync encountered an unexpected error";
    console.warn("executeSync error:", message);
    return {
      success: false,
      pushedCount: totalPushed,
      pulledCount: totalPulled,
      error: message
    };
  }
}
