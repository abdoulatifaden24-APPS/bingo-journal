import * as SQLite from "expo-sqlite";
import { GameSession, NewGameSession, AppSettings, CalendarNote, DateKey, SyncStatus, BillItem, NewBillItem, MonthlyBudgetConfig } from "@/types";
import {
  CREATE_GAMES_TABLE,
  CREATE_LOCATIONS_INDEX,
  CREATE_DATE_INDEX,
  CREATE_GAMES_SYNC_INDEX,
  CREATE_SETTINGS_TABLE,
  CREATE_CALENDAR_NOTES_TABLE,
  CREATE_CALENDAR_SYNC_INDEX,
  CREATE_BILLS_TABLE,
  CREATE_BILLS_DUE_DATE_INDEX,
  CREATE_BILLS_SYNC_INDEX,
  DB_NAME
} from "./schema";

let dbInstance: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbInstance;
}

export async function initDatabase(): Promise<void> {
  const db = await getDb();
  await db.execAsync("PRAGMA journal_mode = WAL;");
  await db.execAsync(CREATE_GAMES_TABLE);
  await db.execAsync(CREATE_SETTINGS_TABLE);
  await db.execAsync(CREATE_CALENDAR_NOTES_TABLE);
  await db.execAsync(CREATE_BILLS_TABLE);

  // Migrate existing games table if columns are missing
  try {
    const gameColumns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(games);");
    const gameColNames = new Set(gameColumns.map((c) => c.name));

    if (!gameColNames.has("sync_status")) {
      await db.execAsync("ALTER TABLE games ADD COLUMN sync_status TEXT NOT NULL DEFAULT 'pending';");
    }
    if (!gameColNames.has("synced_at")) {
      await db.execAsync("ALTER TABLE games ADD COLUMN synced_at TEXT;");
    }
    if (!gameColNames.has("user_id")) {
      await db.execAsync("ALTER TABLE games ADD COLUMN user_id TEXT;");
    }
    if (!gameColNames.has("is_deleted")) {
      await db.execAsync("ALTER TABLE games ADD COLUMN is_deleted INTEGER NOT NULL DEFAULT 0;");
    }
  } catch (err) {
    console.warn("Migration warning for games table:", err);
  }

  // Migrate existing calendar_notes table if columns are missing
  try {
    const calendarColumns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(calendar_notes);");
    const calendarColNames = new Set(calendarColumns.map((c) => c.name));

    if (!calendarColNames.has("sync_status")) {
      await db.execAsync("ALTER TABLE calendar_notes ADD COLUMN sync_status TEXT NOT NULL DEFAULT 'pending';");
    }
    if (!calendarColNames.has("synced_at")) {
      await db.execAsync("ALTER TABLE calendar_notes ADD COLUMN synced_at TEXT;");
    }
    if (!calendarColNames.has("user_id")) {
      await db.execAsync("ALTER TABLE calendar_notes ADD COLUMN user_id TEXT;");
    }
    if (!calendarColNames.has("is_deleted")) {
      await db.execAsync("ALTER TABLE calendar_notes ADD COLUMN is_deleted INTEGER NOT NULL DEFAULT 0;");
    }
  } catch (err) {
    console.warn("Migration warning for calendar_notes table:", err);
  }

  // Create indexes
  await db.execAsync(CREATE_LOCATIONS_INDEX);
  await db.execAsync(CREATE_DATE_INDEX);
  await db.execAsync(CREATE_GAMES_SYNC_INDEX);
  await db.execAsync(CREATE_CALENDAR_SYNC_INDEX);
  await db.execAsync(CREATE_BILLS_DUE_DATE_INDEX);
  await db.execAsync(CREATE_BILLS_SYNC_INDEX);
}

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface GameRow {
  id: string;
  dateTime: string;
  location: string;
  gameType: string;
  buyIn: number;
  winnings: number;
  patterns: string;
  notes: string;
  photoUri: string | null;
  createdAt: string;
  updatedAt: string;
  sync_status: string;
  synced_at: string | null;
  user_id: string | null;
  is_deleted: number;
}

export function rowToGameSession(row: GameRow): GameSession {
  let patterns: GameSession["patterns"] = [];
  try {
    patterns = JSON.parse(row.patterns);
  } catch {
    patterns = [];
  }
  return {
    id: row.id,
    dateTime: row.dateTime,
    location: row.location,
    gameType: row.gameType as GameSession["gameType"],
    buyIn: row.buyIn,
    winnings: row.winnings,
    patterns,
    notes: row.notes,
    photoUri: row.photoUri,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    syncStatus: (row.sync_status as SyncStatus) || "pending",
    syncedAt: row.synced_at,
    userId: row.user_id,
    isDeleted: Boolean(row.is_deleted)
  };
}

/**
 * Immediate local write for logging a new bingo session / win.
 * Sets sync_status = 'pending' so the background sync engine can push to Supabase.
 */
export async function insertGame(game: NewGameSession, userId?: string | null): Promise<GameSession> {
  const db = await getDb();
  const now = new Date().toISOString();
  const id = generateId();
  await db.runAsync(
    `INSERT INTO games (id, dateTime, location, gameType, buyIn, winnings, patterns, notes, photoUri, createdAt, updatedAt, sync_status, synced_at, user_id, is_deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, ?, 0)`,
    id,
    game.dateTime,
    game.location,
    game.gameType,
    game.buyIn,
    game.winnings,
    JSON.stringify(game.patterns),
    game.notes,
    game.photoUri,
    now,
    now,
    userId || null
  );
  return {
    ...game,
    id,
    createdAt: now,
    updatedAt: now,
    syncStatus: "pending",
    syncedAt: null,
    userId: userId || null,
    isDeleted: false
  };
}

/**
 * Immediate local update for a game session.
 * Flags row as 'pending' for Supabase sync.
 */
export async function updateGame(game: GameSession): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE games SET dateTime = ?, location = ?, gameType = ?, buyIn = ?, winnings = ?, patterns = ?, notes = ?, photoUri = ?, updatedAt = ?, sync_status = 'pending'
     WHERE id = ?`,
    game.dateTime,
    game.location,
    game.gameType,
    game.buyIn,
    game.winnings,
    JSON.stringify(game.patterns),
    game.notes,
    game.photoUri,
    now,
    game.id
  );
}

/**
 * Soft delete locally so that the deletion will sync to Supabase.
 */
export async function deleteGame(id: string): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE games SET is_deleted = 1, sync_status = 'pending', updatedAt = ? WHERE id = ?`,
    now,
    id
  );
}

export async function getAllGames(): Promise<GameSession[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<GameRow>(
    `SELECT * FROM games WHERE is_deleted = 0 ORDER BY dateTime DESC`
  );
  return rows.map(rowToGameSession);
}

export async function getGameById(id: string): Promise<GameSession | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<GameRow>(
    `SELECT * FROM games WHERE id = ? AND is_deleted = 0`,
    id
  );
  return row ? rowToGameSession(row) : null;
}

export async function getDistinctLocations(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ location: string }>(
    `SELECT DISTINCT location FROM games WHERE is_deleted = 0 AND location != '' ORDER BY location ASC`
  );
  return rows.map((r) => r.location);
}

export async function clearAllGames(): Promise<void> {
  const db = await getDb();
  await db.runAsync(`DELETE FROM games`);
}

// ---------------------------------------------------------------------------
// Sync Queries for Games
// ---------------------------------------------------------------------------

export async function getPendingGames(limit = 100): Promise<GameRow[]> {
  const db = await getDb();
  return db.getAllAsync<GameRow>(
    `SELECT * FROM games WHERE sync_status = 'pending' LIMIT ?`,
    limit
  );
}

export async function markGamesSynced(ids: string[], syncedAt: string): Promise<void> {
  if (ids.length === 0) return;
  const db = await getDb();
  const placeholders = ids.map(() => "?").join(",");
  await db.runAsync(
    `UPDATE games SET sync_status = 'synced', synced_at = ? WHERE id IN (${placeholders})`,
    syncedAt,
    ...ids
  );
}

export async function purgeDeletedGames(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await getDb();
  const placeholders = ids.map(() => "?").join(",");
  await db.runAsync(
    `DELETE FROM games WHERE id IN (${placeholders}) AND is_deleted = 1`,
    ...ids
  );
}

export async function upsertRemoteGames(remoteGames: GameSession[]): Promise<void> {
  if (remoteGames.length === 0) return;
  const db = await getDb();

  for (const g of remoteGames) {
    const existing = await db.getFirstAsync<{ updatedAt: string; sync_status: string }>(
      `SELECT updatedAt, sync_status FROM games WHERE id = ?`,
      g.id
    );

    // If local row is dirty/pending, skip remote overwrite (local changes take precedence until pushed)
    if (existing && existing.sync_status === "pending") {
      continue;
    }

    await db.runAsync(
      `INSERT INTO games (id, dateTime, location, gameType, buyIn, winnings, patterns, notes, photoUri, createdAt, updatedAt, sync_status, synced_at, user_id, is_deleted)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?, ?, 0)
       ON CONFLICT(id) DO UPDATE SET
         dateTime = excluded.dateTime,
         location = excluded.location,
         gameType = excluded.gameType,
         buyIn = excluded.buyIn,
         winnings = excluded.winnings,
         patterns = excluded.patterns,
         notes = excluded.notes,
         photoUri = excluded.photoUri,
         createdAt = excluded.createdAt,
         updatedAt = excluded.updatedAt,
         sync_status = 'synced',
         synced_at = excluded.synced_at,
         user_id = excluded.user_id,
         is_deleted = 0`,
      g.id,
      g.dateTime,
      g.location,
      g.gameType,
      g.buyIn,
      g.winnings,
      JSON.stringify(g.patterns || []),
      g.notes || "",
      g.photoUri || null,
      g.createdAt,
      g.updatedAt,
      g.syncedAt || new Date().toISOString(),
      g.userId || null
    );
  }
}

// ---------------------------------------------------------------------------
// Settings Queries
// ---------------------------------------------------------------------------

export async function getSetting<T = string>(key: string): Promise<T | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM settings WHERE key = ?`,
    key
  );
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return row.value as unknown as T;
  }
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    JSON.stringify(value)
  );
}

export async function loadAllSettings(): Promise<Partial<AppSettings>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    `SELECT key, value FROM settings`
  );
  const result: Record<string, unknown> = {};
  for (const row of rows) {
    try {
      result[row.key] = JSON.parse(row.value);
    } catch {
      result[row.key] = row.value;
    }
  }
  return result as Partial<AppSettings>;
}

// ---------------------------------------------------------------------------
// Calendar Notes Queries
// ---------------------------------------------------------------------------

export interface CalendarNoteRow {
  date: string;
  note: string;
  plannedBudget: number | null;
  updatedAt: string;
  sync_status: string;
  synced_at: string | null;
  user_id: string | null;
  is_deleted: number;
}

export function rowToCalendarNote(row: CalendarNoteRow): CalendarNote {
  return {
    date: row.date,
    note: row.note,
    plannedBudget: row.plannedBudget,
    updatedAt: row.updatedAt,
    syncStatus: (row.sync_status as SyncStatus) || "pending",
    syncedAt: row.synced_at,
    userId: row.user_id,
    isDeleted: Boolean(row.is_deleted)
  };
}

export async function getNoteForDate(date: DateKey): Promise<CalendarNote | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<CalendarNoteRow>(
    `SELECT * FROM calendar_notes WHERE date = ? AND is_deleted = 0`,
    date
  );
  return row ? rowToCalendarNote(row) : null;
}

export async function getNotesInRange(
  startDate: DateKey,
  endDate: DateKey
): Promise<CalendarNote[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<CalendarNoteRow>(
    `SELECT * FROM calendar_notes WHERE date >= ? AND date <= ? AND is_deleted = 0 ORDER BY date ASC`,
    startDate,
    endDate
  );
  return rows.map(rowToCalendarNote);
}

export async function upsertNote(
  date: DateKey,
  note: string,
  plannedBudget: number | null,
  userId?: string | null
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO calendar_notes (date, note, plannedBudget, updatedAt, sync_status, synced_at, user_id, is_deleted)
     VALUES (?, ?, ?, ?, 'pending', NULL, ?, 0)
     ON CONFLICT(date) DO UPDATE SET
       note = excluded.note,
       plannedBudget = excluded.plannedBudget,
       updatedAt = excluded.updatedAt,
       sync_status = 'pending',
       is_deleted = 0`,
    date,
    note,
    plannedBudget,
    now,
    userId || null
  );
}

export async function deleteNote(date: DateKey): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE calendar_notes SET is_deleted = 1, sync_status = 'pending', updatedAt = ? WHERE date = ?`,
    now,
    date
  );
}

export async function getPendingCalendarNotes(limit = 100): Promise<CalendarNoteRow[]> {
  const db = await getDb();
  return db.getAllAsync<CalendarNoteRow>(
    `SELECT * FROM calendar_notes WHERE sync_status = 'pending' LIMIT ?`,
    limit
  );
}

export async function markCalendarNotesSynced(dates: string[], syncedAt: string): Promise<void> {
  if (dates.length === 0) return;
  const db = await getDb();
  const placeholders = dates.map(() => "?").join(",");
  await db.runAsync(
    `UPDATE calendar_notes SET sync_status = 'synced', synced_at = ? WHERE date IN (${placeholders})`,
    syncedAt,
    ...dates
  );
}

export async function purgeDeletedCalendarNotes(dates: string[]): Promise<void> {
  if (dates.length === 0) return;
  const db = await getDb();
  const placeholders = dates.map(() => "?").join(",");
  await db.runAsync(
    `DELETE FROM calendar_notes WHERE date IN (${placeholders}) AND is_deleted = 1`,
    ...dates
  );
}

export async function upsertRemoteCalendarNotes(remoteNotes: CalendarNote[]): Promise<void> {
  if (remoteNotes.length === 0) return;
  const db = await getDb();

  for (const n of remoteNotes) {
    const existing = await db.getFirstAsync<{ sync_status: string }>(
      `SELECT sync_status FROM calendar_notes WHERE date = ?`,
      n.date
    );

    if (existing && existing.sync_status === "pending") {
      continue;
    }

    await db.runAsync(
      `INSERT INTO calendar_notes (date, note, plannedBudget, updatedAt, sync_status, synced_at, user_id, is_deleted)
       VALUES (?, ?, ?, ?, 'synced', ?, ?, 0)
       ON CONFLICT(date) DO UPDATE SET
         note = excluded.note,
         plannedBudget = excluded.plannedBudget,
         updatedAt = excluded.updatedAt,
         sync_status = 'synced',
         synced_at = excluded.synced_at,
         user_id = excluded.user_id,
         is_deleted = 0`,
      n.date,
      n.note,
      n.plannedBudget,
      n.updatedAt,
      n.syncedAt || new Date().toISOString(),
      n.userId || null
    );
  }
}

// ---------------------------------------------------------------------------
// Global Unsynced Counts & Metadata
// ---------------------------------------------------------------------------

export async function getUnsyncedCounts(): Promise<{ games: number; notes: number; total: number }> {
  const db = await getDb();
  const gameCountRow = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM games WHERE sync_status = 'pending'`
  );
  const noteCountRow = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM calendar_notes WHERE sync_status = 'pending'`
  );

  const games = gameCountRow?.count ?? 0;
  const notes = noteCountRow?.count ?? 0;
  return {
    games,
    notes,
    total: games + notes
  };
}

export async function getLastSyncTime(): Promise<string | null> {
  return getSetting<string>("last_sync_timestamp");
}

export async function setLastSyncTime(iso: string): Promise<void> {
  await setSetting("last_sync_timestamp", iso);
}

// ---------------------------------------------------------------------------
// BILLS & BUDGETING DATABASE OPERATIONS
// ---------------------------------------------------------------------------

export interface BillRow {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  category: string;
  frequency: string;
  isPaid: number;
  paidDate: string | null;
  reminderEnabled: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  sync_status: string;
  synced_at: string | null;
  user_id: string | null;
  is_deleted: number;
}

export function rowToBillItem(row: BillRow): BillItem {
  return {
    id: row.id,
    title: row.title,
    amount: row.amount,
    dueDate: row.dueDate,
    category: (row.category as BillItem["category"]) || "other",
    frequency: (row.frequency as BillItem["frequency"]) || "monthly",
    isPaid: Boolean(row.isPaid),
    paidDate: row.paidDate,
    reminderEnabled: Boolean(row.reminderEnabled),
    notes: row.notes || "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    syncStatus: (row.sync_status as SyncStatus) || "pending",
    syncedAt: row.synced_at,
    userId: row.user_id,
    isDeleted: Boolean(row.is_deleted)
  };
}

export async function getAllBills(): Promise<BillItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<BillRow>(
    `SELECT * FROM bills WHERE is_deleted = 0 ORDER BY dueDate ASC, title ASC`
  );
  return rows.map(rowToBillItem);
}

export async function insertBill(bill: NewBillItem, userId?: string | null): Promise<BillItem> {
  const db = await getDb();
  const now = new Date().toISOString();
  const id = generateId();
  await db.runAsync(
    `INSERT INTO bills (id, title, amount, dueDate, category, frequency, isPaid, paidDate, reminderEnabled, notes, createdAt, updatedAt, sync_status, synced_at, user_id, is_deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, ?, 0)`,
    id,
    bill.title,
    bill.amount,
    bill.dueDate,
    bill.category,
    bill.frequency,
    bill.isPaid ? 1 : 0,
    bill.paidDate || null,
    bill.reminderEnabled ? 1 : 0,
    bill.notes || "",
    now,
    now,
    userId || null
  );

  return {
    ...bill,
    id,
    createdAt: now,
    updatedAt: now,
    syncStatus: "pending",
    userId: userId || null,
    isDeleted: false
  };
}

export async function updateBill(id: string, updates: Partial<BillItem>): Promise<BillItem | null> {
  const db = await getDb();
  const now = new Date().toISOString();
  const existing = await db.getFirstAsync<BillRow>(`SELECT * FROM bills WHERE id = ? AND is_deleted = 0`, id);
  if (!existing) return null;

  const current = rowToBillItem(existing);
  const updated: BillItem = {
    ...current,
    ...updates,
    updatedAt: now,
    syncStatus: "pending"
  };

  await db.runAsync(
    `UPDATE bills
     SET title = ?, amount = ?, dueDate = ?, category = ?, frequency = ?, isPaid = ?, paidDate = ?, reminderEnabled = ?, notes = ?, updatedAt = ?, sync_status = 'pending'
     WHERE id = ?`,
    updated.title,
    updated.amount,
    updated.dueDate,
    updated.category,
    updated.frequency,
    updated.isPaid ? 1 : 0,
    updated.paidDate || null,
    updated.reminderEnabled ? 1 : 0,
    updated.notes,
    now,
    id
  );

  return updated;
}

export async function toggleBillPaid(id: string, isPaid: boolean, paidDate?: string): Promise<BillItem | null> {
  return updateBill(id, {
    isPaid,
    paidDate: isPaid ? (paidDate || new Date().toISOString().split("T")[0]) : null
  });
}

export async function deleteBill(id: string): Promise<boolean> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE bills SET is_deleted = 1, updatedAt = ?, sync_status = 'pending' WHERE id = ?`,
    now,
    id
  );
  return true;
}

export async function getBudgetConfig(): Promise<MonthlyBudgetConfig> {
  const saved = await getSetting<MonthlyBudgetConfig>("monthly_budget_configuration");
  return (
    saved ?? {
      monthlyIncome: 3500,
      savingsGoalPercent: 20,
      bingoBankrollPercent: 10,
      fixedNotes: ""
    }
  );
}

export async function saveBudgetConfig(config: MonthlyBudgetConfig): Promise<void> {
  await setSetting("monthly_budget_configuration", config);
}

