# Bingo Journal

A cross-platform (iOS & Android) personal game log, expense tracker, and analytics
companion for bingo players — built with React Native, Expo, TypeScript, NativeWind,
SQLite, and Zustand. Fully offline; all data lives on-device.

## Features

- **Dashboard** — net profit/loss, games played, win rate, cash won vs. spent,
  a 6-month spend-vs-earnings chart, and your 5 most recent sessions.
- **Log a Game** — date/time picker, location with recent-location auto-suggest,
  game type chips, buy-in & winnings inputs, multi-select winning patterns,
  freeform notes, and a photo attachment (camera or library).
- **Game History** — searchable, filterable (All / Wins Only / Losses Only, and by
  game type) journal with tap-through detail/edit/delete.
- **Statistics** — most profitable halls, best game types by win rate, day-of-week
  win-rate breakdown, and overall ROI.
- **Settings** — dark/light mode, four dauber accent colors (Neon Pink, Electric
  Cyan, Gold, Purple), custom currency symbol, CSV/JSON export, and a full
  database reset with confirmation.

## Tech Stack

| Concern            | Choice                                   |
|---------------------|-------------------------------------------|
| Framework           | React Native + Expo (TypeScript)          |
| Styling             | NativeWind (Tailwind for RN)              |
| Local database      | SQLite via `expo-sqlite` (async API)      |
| State management    | Zustand                                   |
| Navigation          | React Navigation (bottom tabs + stack)    |
| Icons               | lucide-react-native                       |
| Fonts               | Baloo 2 (display) + Inter (body)          |

## Project Structure

```
bingo-journal/
├── App.tsx                      # Entry point: fonts, DB init, navigation shell
├── app.json                     # Expo app config
├── babel.config.js
├── metro.config.js
├── tailwind.config.js
├── tsconfig.json
├── package.json
└── src/
    ├── components/               # Reusable UI: cards, chips, chart, list items
    ├── constants/                # Game types, patterns, accent colors
    ├── db/
    │   ├── schema.ts              # SQLite DDL
    │   └── database.ts            # initDatabase() + full CRUD helpers
    ├── navigation/                # Root stack + bottom tab navigator
    ├── screens/
    │   ├── DashboardScreen.tsx
    │   ├── LogGameScreen.tsx      # Add/Edit form (shared)
    │   ├── HistoryScreen.tsx
    │   ├── GameDetailScreen.tsx
    │   ├── StatisticsScreen.tsx
    │   └── SettingsScreen.tsx
    ├── store/
    │   ├── useGameStore.ts        # Zustand store wrapping game CRUD
    │   └── useSettingsStore.ts    # Zustand store for theme/currency, persisted
    ├── theme/colors.ts            # Palette generator (mode + accent)
    ├── types/index.ts             # Shared TypeScript types
    └── utils/
        ├── format.ts              # Currency/date formatting
        ├── stats.ts                # All analytics calculations
        └── csvExport.ts            # CSV/JSON export + share sheet
```

## Setup Guide

### 1. Prerequisites

- Node.js 18+ and npm
- The Expo Go app on your phone (easiest way to test), or an iOS/Android simulator
- `npm install -g expo-cli` is **not** required — this project uses the local
  `expo` CLI via `npx`.

### 2. Create the project (if starting fresh)

If you're copying these files into a brand-new project instead of using this
folder directly:

```bash
npx create-expo-app bingo-journal --template blank-typescript
cd bingo-journal
```

Then copy every file from this delivery into that folder, overwriting the
generated `App.tsx`, `app.json`, `tsconfig.json`, and `package.json`.

### 3. Install dependencies

From inside the `bingo-journal` folder:

```bash
npm install
```

This installs Expo, React Navigation, NativeWind/Tailwind, `expo-sqlite`,
`expo-image-picker`, `expo-file-system`, `expo-sharing`, Zustand, lucide icons,
and the Google Fonts packages used for typography.

### 4. Run the app

```bash
npx expo start
```

- Press `i` to open the iOS simulator, `a` for Android, or scan the QR code
  with the **Expo Go** app on your physical device.
- The SQLite database is created automatically on first launch — no manual
  migration step needed.

### 5. (Optional) Build a standalone binary

```bash
npx expo prebuild
eas build --platform ios
eas build --platform android
```

(Requires an [Expo EAS](https://docs.expo.dev/eas/) account for cloud builds.)

## Data Model

Every game session is stored in a single `games` table:

| Column     | Type | Notes                                   |
|------------|------|------------------------------------------|
| id         | TEXT | Primary key, generated client-side       |
| dateTime   | TEXT | ISO 8601 timestamp                       |
| location   | TEXT | Hall/venue name                          |
| gameType   | TEXT | 75-Ball / 90-Ball / Coverall / etc.      |
| buyIn      | REAL | Total spent on cards/paper/dauber        |
| winnings   | REAL | Total payout (0 if no win)               |
| patterns   | TEXT | JSON array of winning pattern strings    |
| notes      | TEXT | Freeform notes                           |
| photoUri   | TEXT | Local file URI of attached photo, or null|
| createdAt  | TEXT | ISO 8601 timestamp                       |
| updatedAt  | TEXT | ISO 8601 timestamp                       |

App preferences (theme mode, accent color, currency symbol) are stored in a
simple `settings` key/value table in the same database.

## Notes on Offline Support

Everything — game history, photos (referenced by local URI), and settings —
is stored entirely on-device via SQLite. No network connection or backend is
required at any point.
