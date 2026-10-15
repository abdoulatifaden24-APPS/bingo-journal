export const CREATE_GAMES_TABLE = `
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY NOT NULL,
  dateTime TEXT NOT NULL,
  location TEXT NOT NULL,
  gameType TEXT NOT NULL,
  buyIn REAL NOT NULL DEFAULT 0,
  winnings REAL NOT NULL DEFAULT 0,
  patterns TEXT NOT NULL DEFAULT '[]',
  notes TEXT NOT NULL DEFAULT '',
  photoUri TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  synced_at TEXT,
  user_id TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0
);
`;

export const CREATE_LOCATIONS_INDEX = `
CREATE INDEX IF NOT EXISTS idx_games_location ON games (location);
`;

export const CREATE_DATE_INDEX = `
CREATE INDEX IF NOT EXISTS idx_games_dateTime ON games (dateTime);
`;

export const CREATE_GAMES_SYNC_INDEX = `
CREATE INDEX IF NOT EXISTS idx_games_sync ON games (sync_status, is_deleted);
`;

export const CREATE_SETTINGS_TABLE = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`;

export const CREATE_CALENDAR_NOTES_TABLE = `
CREATE TABLE IF NOT EXISTS calendar_notes (
  date TEXT PRIMARY KEY NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  plannedBudget REAL,
  updatedAt TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  synced_at TEXT,
  user_id TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0
);
`;

export const CREATE_CALENDAR_SYNC_INDEX = `
CREATE INDEX IF NOT EXISTS idx_calendar_sync ON calendar_notes (sync_status, is_deleted);
`;

export const CREATE_BILLS_TABLE = `
CREATE TABLE IF NOT EXISTS bills (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  amount REAL NOT NULL,
  dueDate TEXT NOT NULL,
  category TEXT NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'monthly',
  isPaid INTEGER NOT NULL DEFAULT 0,
  paidDate TEXT,
  reminderEnabled INTEGER NOT NULL DEFAULT 1,
  notes TEXT NOT NULL DEFAULT '',
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  synced_at TEXT,
  user_id TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0
);
`;

export const CREATE_BILLS_DUE_DATE_INDEX = `
CREATE INDEX IF NOT EXISTS idx_bills_dueDate ON bills (dueDate);
`;

export const CREATE_BILLS_SYNC_INDEX = `
CREATE INDEX IF NOT EXISTS idx_bills_sync ON bills (sync_status, is_deleted);
`;

export const DB_NAME = "bingo_journal.db";

