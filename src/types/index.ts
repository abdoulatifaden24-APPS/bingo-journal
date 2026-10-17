export type GameType =
  | "75-Ball"
  | "90-Ball"
  | "Coverall"
  | "Speed Bingo"
  | "Blackout"
  | "Custom";

export type WinningPattern =
  | "Single Line"
  | "Double Line"
  | "Four Corners"
  | "Postage Stamp"
  | "Coverall"
  | "X Pattern"
  | "Blackout"
  | "None";

export type ThemeAccent = "pink" | "cyan" | "gold" | "purple";
export type ThemeMode = "dark" | "light";

export type SyncStatus = "synced" | "pending" | "error";

export interface GameSession {
  id: string;
  dateTime: string; // ISO string
  location: string;
  gameType: GameType;
  buyIn: number;
  winnings: number;
  patterns: WinningPattern[];
  notes: string;
  photoUri: string | null;
  createdAt: string;
  updatedAt: string;
  syncStatus?: SyncStatus;
  syncedAt?: string | null;
  userId?: string | null;
  isDeleted?: boolean;
}

export type NewGameSession = Omit<GameSession, "id" | "createdAt" | "updatedAt">;

export interface DashboardStats {
  netProfit: number;
  totalGames: number;
  winRate: number;
  totalWinnings: number;
  totalBuyIn: number;
}

export interface LocationStat {
  location: string;
  netProfit: number;
  gamesPlayed: number;
  winRate: number;
}

export interface GameTypeStat {
  gameType: GameType;
  winRate: number;
  gamesPlayed: number;
  netProfit: number;
}

export interface DayOfWeekStat {
  day: string;
  winRate: number;
  gamesPlayed: number;
  netProfit: number;
}

export interface MonthlySummary {
  monthLabel: string;
  year: number;
  month: number;
  spend: number;
  earnings: number;
}

export interface AppSettings {
  themeMode: ThemeMode;
  accent: ThemeAccent;
  currencySymbol: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  geminiApiKey?: string;
  geminiModel?: string;
}

// "YYYY-MM-DD" local calendar date key (see utils/dateKey.ts)
export type DateKey = string;

export interface CalendarNote {
  date: DateKey;
  note: string;
  plannedBudget: number | null;
  updatedAt: string;
  syncStatus?: SyncStatus;
  syncedAt?: string | null;
  userId?: string | null;
  isDeleted?: boolean;
}

export type NewCalendarNote = Omit<CalendarNote, "updatedAt">;

export interface DaySummary {
  date: DateKey;
  netProfit: number;
  gamesPlayed: number;
  hasNote: boolean;
  hasPlannedBudget: boolean;
}

export interface LuckyDayInsight {
  hasEnoughData: boolean;
  bestDay: string | null;
  bestDayWinRate: number | null;
  bestDayIndex: number | null;
  todayLabel: string;
  isTodayLucky: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  isTrialActive: boolean;
  trialExpiresAt: string;
  createdAt: string;
  displayName?: string;
  authProvider?: "email" | "google" | "apple";
  subscriptionTier?: SubscriptionTier;
  activePlanId?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: UserProfile | null;
  isLoading: boolean;
}

export interface SyncState {
  isOnline: boolean;
  isSyncing: boolean;
  unsyncedCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}

// -------------------------------------------------------------
// BILLS & BUDGETING TYPES
// -------------------------------------------------------------

export type BillCategory =
  | "housing"      // Rent, Mortgage
  | "vehicle"      // Truck payment, car note, auto repair, gas
  | "utilities"    // Water, power, electric, heating, trash
  | "insurance"    // Auto, home, health, life
  | "phone"        // Cell phone, internet, cable
  | "groceries"    // Food, supplies
  | "credit"       // Credit cards, personal loans
  | "entertainment"// Bingo bankroll, streaming
  | "other";       // Miscellaneous

export type BillFrequency = "monthly" | "biweekly" | "weekly" | "once";

export interface BillItem {
  id: string;
  title: string;
  amount: number;
  dueDate: DateKey; // "YYYY-MM-DD"
  category: BillCategory;
  frequency: BillFrequency;
  isPaid: boolean;
  paidDate?: string | null;
  reminderEnabled: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
  syncStatus?: SyncStatus;
  syncedAt?: string | null;
  userId?: string | null;
  isDeleted?: boolean;
}

export type NewBillItem = Omit<BillItem, "id" | "createdAt" | "updatedAt">;

export interface MonthlyBudgetConfig {
  monthlyIncome: number;
  savingsGoalPercent: number; // e.g. 20%
  bingoBankrollPercent: number; // e.g. 10%
  monthlyBingoLimit?: number; // Explicit monthly bingo spending limit in $ (e.g. 400)
  budgetAlertsEnabled?: boolean; // Toggles 80% & 100% warning alerts
  hasTriggered80Alert?: boolean;
  hasTriggered100Alert?: boolean;
  fixedNotes?: string;
}

export interface BudgetSummary {
  monthlyIncome: number;
  totalBills: number;
  paidBills: number;
  unpaidBills: number;
  overdueBills: number;
  savingsBuffer: number;
  safeBingoBankroll: number;
  actualBingoSpent: number;
  netRemaining: number;
  monthlyBingoLimit: number;
  budgetPercentUsed: number;
  budgetStatus: "normal" | "warning_80" | "critical_100";
  budgetRemaining: number;
}

// -------------------------------------------------------------
// BINGO CARD SCANNER & OCR TYPES
// -------------------------------------------------------------

export interface BingoCardSquare {
  column: "B" | "I" | "N" | "G" | "O";
  row: number; // 0 to 4
  number: number | null; // null for center FREE space
  isFreeSpace: boolean;
  isMarked: boolean;
  isLuckyMatch: boolean;
}

export interface ScannedBingoCard {
  id: string;
  serialNumber?: string;
  grid: BingoCardSquare[][]; // 5x5 grid
  photoUri: string | null;
  detectedAt: string;
  matchedLuckyNumbers: string[];
  completedPatterns: string[];
}

// -------------------------------------------------------------
// ADVANCED ANALYTICS & LUCK SCORE TYPES
// -------------------------------------------------------------

export interface LuckScoreSessionPoint {
  date: string;
  sessionIndex: number;
  score: number; // 0 to 100
  netProfit: number;
  venue: string;
}

export interface LuckScoreMetrics {
  currentScore: number; // 0 to 100
  ratingLabel: "Jackpot Mode 🔥" | "Hot Streak 🍀" | "Balanced Karma ⚖️" | "Cooling Down ❄️" | "Defense Mode 🛡️";
  trendPoints: LuckScoreSessionPoint[];
  avgSessionDurationHours: number;
  totalHoursPlayed: number;
  hourlyEarningsRate: number;
  peakWinningTimeSlot: {
    slotName: string; // "Evening (6-10 PM)"
    winRate: number;
    sessionsCount: number;
    netProfit: number;
  };
  timeOfDayBreakdown: {
    slot: string;
    hoursLabel: string;
    sessions: number;
    winRate: number;
    profit: number;
  }[];
  monthlyForecast: {
    daysElapsed: number;
    daysInMonth: number;
    currentMonthSpend: number;
    monthlyLimit: number;
    projectedMonthEndSpend: number;
    forecastStatus: "safe" | "warning_approaching" | "critical_exceeding";
    burnRatePerDay: number;
  };
}

// -------------------------------------------------------------
// IN-APP PAYWALL & SUBSCRIPTION TYPES
// -------------------------------------------------------------

export type SubscriptionTier = "free" | "pro";

export interface SubscriptionPlan {
  id: string;
  name: string;
  badge?: string;
  price: string;
  period: "month" | "year" | "lifetime";
  savingsText?: string;
  trialDays?: number;
}
