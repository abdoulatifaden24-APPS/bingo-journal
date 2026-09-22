import {
  GameSession,
  DashboardStats,
  LocationStat,
  GameTypeStat,
  DayOfWeekStat,
  MonthlySummary,
  GameType,
  LuckyDayInsight,
  DaySummary,
  DateKey,
  CalendarNote
} from "@/types";
import { DAY_LABELS } from "@/constants/options";
import { monthLabel } from "./format";
import { toDateKey } from "./dateKey";

function isWin(game: GameSession): boolean {
  return game.winnings > game.buyIn;
}

export function netProfitOf(game: GameSession): number {
  return game.winnings - game.buyIn;
}

export function computeDashboardStats(games: GameSession[]): DashboardStats {
  const totalGames = games.length;
  const totalWinnings = games.reduce((sum, g) => sum + g.winnings, 0);
  const totalBuyIn = games.reduce((sum, g) => sum + g.buyIn, 0);
  const netProfit = totalWinnings - totalBuyIn;
  const wins = games.filter(isWin).length;
  const winRate = totalGames === 0 ? 0 : (wins / totalGames) * 100;

  return { netProfit, totalGames, winRate, totalWinnings, totalBuyIn };
}

export function computeROI(games: GameSession[]): number {
  const totalBuyIn = games.reduce((sum, g) => sum + g.buyIn, 0);
  const totalWinnings = games.reduce((sum, g) => sum + g.winnings, 0);
  if (totalBuyIn === 0) return 0;
  return ((totalWinnings - totalBuyIn) / totalBuyIn) * 100;
}

export function computeLocationStats(games: GameSession[]): LocationStat[] {
  const map = new Map<string, GameSession[]>();
  for (const g of games) {
    const key = g.location.trim() || "Unknown";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(g);
  }
  const stats: LocationStat[] = [];
  for (const [location, list] of map.entries()) {
    const netProfit = list.reduce((sum, g) => sum + netProfitOf(g), 0);
    const wins = list.filter(isWin).length;
    stats.push({
      location,
      netProfit,
      gamesPlayed: list.length,
      winRate: (wins / list.length) * 100
    });
  }
  return stats.sort((a, b) => b.netProfit - a.netProfit);
}

export function computeGameTypeStats(games: GameSession[]): GameTypeStat[] {
  const map = new Map<GameType, GameSession[]>();
  for (const g of games) {
    if (!map.has(g.gameType)) map.set(g.gameType, []);
    map.get(g.gameType)!.push(g);
  }
  const stats: GameTypeStat[] = [];
  for (const [gameType, list] of map.entries()) {
    const wins = list.filter(isWin).length;
    const netProfit = list.reduce((sum, g) => sum + netProfitOf(g), 0);
    stats.push({
      gameType,
      winRate: (wins / list.length) * 100,
      gamesPlayed: list.length,
      netProfit
    });
  }
  return stats.sort((a, b) => b.winRate - a.winRate);
}

export function computeDayOfWeekStats(games: GameSession[]): DayOfWeekStat[] {
  const map = new Map<number, GameSession[]>();
  for (const g of games) {
    const day = new Date(g.dateTime).getDay();
    if (!map.has(day)) map.set(day, []);
    map.get(day)!.push(g);
  }
  const stats: DayOfWeekStat[] = [];
  for (let day = 0; day < 7; day++) {
    const list = map.get(day) ?? [];
    if (list.length === 0) continue;
    const wins = list.filter(isWin).length;
    const netProfit = list.reduce((sum, g) => sum + netProfitOf(g), 0);
    stats.push({
      day: DAY_LABELS[day],
      winRate: (wins / list.length) * 100,
      gamesPlayed: list.length,
      netProfit
    });
  }
  return stats.sort((a, b) => b.winRate - a.winRate);
}

export function computeMonthlySummary(
  games: GameSession[],
  monthsBack: number = 6
): MonthlySummary[] {
  const now = new Date();
  const buckets: MonthlySummary[] = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      monthLabel: monthLabel(d.getFullYear(), d.getMonth()),
      year: d.getFullYear(),
      month: d.getMonth(),
      spend: 0,
      earnings: 0
    });
  }
  for (const g of games) {
    const d = new Date(g.dateTime);
    const bucket = buckets.find(
      (b) => b.year === d.getFullYear() && b.month === d.getMonth()
    );
    if (bucket) {
      bucket.spend += g.buyIn;
      bucket.earnings += g.winnings;
    }
  }
  return buckets;
}

const MIN_GAMES_FOR_LUCKY_DAY = 4;
const MIN_GAMES_ON_BEST_DAY = 2;

/** Looks at win rate broken down by day of week (Sun-Sat) and surfaces whichever
 * day has historically been luckiest, plus whether today is that day. Requires a
 * minimum sample size so it doesn't crown a "lucky day" off one fluke game. */
export function computeLuckyDayInsight(games: GameSession[]): LuckyDayInsight {
  const todayIndex = new Date().getDay();
  const todayLabel = DAY_LABELS[todayIndex];

  if (games.length < MIN_GAMES_FOR_LUCKY_DAY) {
    return {
      hasEnoughData: false,
      bestDay: null,
      bestDayWinRate: null,
      bestDayIndex: null,
      todayLabel,
      isTodayLucky: false
    };
  }

  const dayStats = computeDayOfWeekStats(games).filter(
    (d) => d.gamesPlayed >= MIN_GAMES_ON_BEST_DAY
  );

  if (dayStats.length === 0) {
    return {
      hasEnoughData: false,
      bestDay: null,
      bestDayWinRate: null,
      bestDayIndex: null,
      todayLabel,
      isTodayLucky: false
    };
  }

  const best = dayStats[0]; // computeDayOfWeekStats is already sorted by win rate desc
  const bestDayIndex = DAY_LABELS.indexOf(best.day);

  return {
    hasEnoughData: true,
    bestDay: best.day,
    bestDayWinRate: best.winRate,
    bestDayIndex,
    todayLabel,
    isTodayLucky: bestDayIndex === todayIndex
  };
}

/** Buckets games (and any calendar notes) by local calendar date, for rendering
 * the month grid: one lookup per date key with net profit, game count, and
 * whether a note or planned budget exists. */
export function computeDaySummaries(
  games: GameSession[],
  notes: CalendarNote[] = []
): Map<DateKey, DaySummary> {
  const map = new Map<DateKey, DaySummary>();

  for (const g of games) {
    const key = toDateKey(g.dateTime);
    const existing = map.get(key);
    if (existing) {
      existing.netProfit += netProfitOf(g);
      existing.gamesPlayed += 1;
    } else {
      map.set(key, {
        date: key,
        netProfit: netProfitOf(g),
        gamesPlayed: 1,
        hasNote: false,
        hasPlannedBudget: false
      });
    }
  }

  for (const n of notes) {
    const hasNote = n.note.trim().length > 0;
    const hasPlannedBudget = n.plannedBudget != null && n.plannedBudget > 0;
    if (!hasNote && !hasPlannedBudget) continue;

    const existing = map.get(n.date);
    if (existing) {
      existing.hasNote = hasNote;
      existing.hasPlannedBudget = hasPlannedBudget;
    } else {
      map.set(n.date, {
        date: n.date,
        netProfit: 0,
        gamesPlayed: 0,
        hasNote,
        hasPlannedBudget
      });
    }
  }

  return map;
}
