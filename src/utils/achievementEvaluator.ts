import { GameSession } from "@/types";
import { Achievement, PlayerRank } from "@/types/achievements";
import { netProfitOf } from "./stats";

export interface AchievementEvaluation {
  achievements: Achievement[];
  rank: PlayerRank;
  unlockedCount: number;
  totalCount: number;
  recentUnlocked: Achievement[];
}

const RANKS = [
  { level: 1, title: "Rookie Dauber", badgeEmoji: "🐣", minXP: 0, maxXP: 100 },
  { level: 2, title: "Lucky Apprentice", badgeEmoji: "🍀", minXP: 100, maxXP: 250 },
  { level: 3, title: "Hall Regular", badgeEmoji: "🎯", minXP: 250, maxXP: 500 },
  { level: 4, title: "Sharp Dauber", badgeEmoji: "⚡", minXP: 500, maxXP: 900 },
  { level: 5, title: "Pattern Prodigy", badgeEmoji: "💎", minXP: 900, maxXP: 1400 },
  { level: 6, title: "Jackpot Master", badgeEmoji: "👑", minXP: 1400, maxXP: 2000 },
  { level: 7, title: "Grand Bingo Legend", badgeEmoji: "🏆", minXP: 2000, maxXP: 3000 }
];

export function evaluateAchievements(games: GameSession[]): AchievementEvaluation {
  // Sort games oldest to newest for chronological calculations (streaks, unlock dates)
  const sortedGames = [...games].sort(
    (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
  );

  let winsCount = 0;
  let totalWinnings = 0;
  let totalBuyIn = 0;
  let maxSingleWin = 0;
  let currentStreak = 0;
  let maxStreak = 0;

  const locationsSet = new Set<string>();
  const patternsSet = new Set<string>();
  let hasCoverallWin = false;
  let playedSaturday = false;
  let playedSunday = false;

  let firstGameDate: string | null = null;
  let firstWinDate: string | null = null;
  let doubleStreakDate: string | null = null;
  let hatTrickDate: string | null = null;
  let fireStreakDate: string | null = null;
  let highRollerDate: string | null = null;
  let megaJackpotDate: string | null = null;
  let coverallDate: string | null = null;

  for (const g of sortedGames) {
    if (!firstGameDate) firstGameDate = g.dateTime;
    totalWinnings += g.winnings;
    totalBuyIn += g.buyIn;

    if (g.location && g.location.trim().length > 0) {
      locationsSet.add(g.location.trim().toLowerCase());
    }

    if (g.patterns && Array.isArray(g.patterns)) {
      for (const p of g.patterns) {
        if (p && p !== "None") {
          patternsSet.add(p);
        }
      }
    }

    const d = new Date(g.dateTime);
    const dayOfWeek = d.getDay();
    if (dayOfWeek === 6) playedSaturday = true;
    if (dayOfWeek === 0) playedSunday = true;

    const profit = netProfitOf(g);
    if (g.winnings > maxSingleWin) {
      maxSingleWin = g.winnings;
    }

    if (g.winnings >= 100 && !highRollerDate) {
      highRollerDate = g.dateTime;
    }
    if (g.winnings >= 300 && !megaJackpotDate) {
      megaJackpotDate = g.dateTime;
    }

    if (profit > 0) {
      winsCount++;
      if (!firstWinDate) firstWinDate = g.dateTime;

      if (
        g.patterns?.includes("Coverall") ||
        g.patterns?.includes("Blackout")
      ) {
        hasCoverallWin = true;
        if (!coverallDate) coverallDate = g.dateTime;
      }

      currentStreak++;
      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
      }

      if (currentStreak >= 2 && !doubleStreakDate) doubleStreakDate = g.dateTime;
      if (currentStreak >= 3 && !hatTrickDate) hatTrickDate = g.dateTime;
      if (currentStreak >= 5 && !fireStreakDate) fireStreakDate = g.dateTime;
    } else {
      currentStreak = 0;
    }
  }

  const totalGames = sortedGames.length;
  const netProfit = totalWinnings - totalBuyIn;
  const uniqueLocations = locationsSet.size;
  const uniquePatterns = patternsSet.size;
  const weekendDaysCount = (playedSaturday ? 1 : 0) + (playedSunday ? 1 : 0);

  // Define raw achievement criteria
  const rawList: Omit<Achievement, "isUnlocked" | "progressPercent" | "unlockedAt">[] = [
    {
      id: "first_daub",
      title: "First Daub",
      description: "Log your very first bingo session in the journal.",
      category: "milestone",
      tier: "bronze",
      iconName: "Pencil",
      emoji: "📝",
      xp: 50,
      targetValue: 1,
      currentValue: Math.min(totalGames, 1),
      unit: "session"
    },
    {
      id: "first_win",
      title: "Lucky Debut",
      description: "Record your very first winning bingo game.",
      category: "milestone",
      tier: "bronze",
      iconName: "Trophy",
      emoji: "🎉",
      xp: 75,
      targetValue: 1,
      currentValue: Math.min(winsCount, 1),
      unit: "win"
    },
    {
      id: "double_streak",
      title: "Double Down",
      description: "Win 2 consecutive bingo sessions in a row.",
      category: "streak",
      tier: "bronze",
      iconName: "Flame",
      emoji: "🔥",
      xp: 75,
      targetValue: 2,
      currentValue: Math.min(maxStreak, 2),
      unit: "win streak"
    },
    {
      id: "high_roller",
      title: "High Roller",
      description: "Take home a single-game prize of $100 or more.",
      category: "profit",
      tier: "silver",
      iconName: "CircleDollarSign",
      emoji: "💰",
      xp: 150,
      targetValue: 100,
      currentValue: Math.min(maxSingleWin, 100),
      unit: "payout"
    },
    {
      id: "hat_trick",
      title: "Hat Trick",
      description: "Build a hot winning streak of 3 games in a row.",
      category: "streak",
      tier: "silver",
      iconName: "Award",
      emoji: "🎩",
      xp: 200,
      targetValue: 3,
      currentValue: Math.min(maxStreak, 3),
      unit: "win streak"
    },
    {
      id: "hall_regular",
      title: "Hall Regular",
      description: "Record 5 total bingo sessions in your journal.",
      category: "milestone",
      tier: "bronze",
      iconName: "Gamepad2",
      emoji: "🎲",
      xp: 100,
      targetValue: 5,
      currentValue: Math.min(totalGames, 5),
      unit: "sessions"
    },
    {
      id: "in_the_black",
      title: "In The Black",
      description: "Maintain an overall positive lifetime net profit (min. 3 games).",
      category: "profit",
      tier: "silver",
      iconName: "TrendingUp",
      emoji: "📈",
      xp: 150,
      targetValue: 1,
      currentValue: totalGames >= 3 && netProfit > 0 ? 1 : 0,
      unit: "profit"
    },
    {
      id: "pattern_hunter",
      title: "Pattern Hunter",
      description: "Achieve wins across at least 3 distinct patterns.",
      category: "variety",
      tier: "bronze",
      iconName: "Sparkles",
      emoji: "✨",
      xp: 100,
      targetValue: 3,
      currentValue: Math.min(uniquePatterns, 3),
      unit: "patterns"
    },
    {
      id: "coverall_glory",
      title: "Coverall Glory",
      description: "Win a session playing Coverall or Blackout.",
      category: "variety",
      tier: "silver",
      iconName: "Star",
      emoji: "🌟",
      xp: 200,
      targetValue: 1,
      currentValue: hasCoverallWin ? 1 : 0,
      unit: "coverall"
    },
    {
      id: "globe_trotter",
      title: "Globe Trotter",
      description: "Play bingo across 3 different halls or venues.",
      category: "variety",
      tier: "silver",
      iconName: "MapPin",
      emoji: "📍",
      xp: 150,
      targetValue: 3,
      currentValue: Math.min(uniqueLocations, 3),
      unit: "halls"
    },
    {
      id: "weekend_warrior",
      title: "Weekend Warrior",
      description: "Log games played on both Saturday and Sunday.",
      category: "dedication",
      tier: "silver",
      iconName: "CalendarDays",
      emoji: "🗓️",
      xp: 150,
      targetValue: 2,
      currentValue: weekendDaysCount,
      unit: "weekend days"
    },
    {
      id: "mega_jackpot",
      title: "Mega Jackpot",
      description: "Score a massive single session win of $300 or more.",
      category: "profit",
      tier: "gold",
      iconName: "Coins",
      emoji: "🏆",
      xp: 300,
      targetValue: 300,
      currentValue: Math.min(maxSingleWin, 300),
      unit: "payout"
    },
    {
      id: "dauber_devotee",
      title: "Dauber Devotee",
      description: "Log 15 total bingo sessions to demonstrate real discipline.",
      category: "milestone",
      tier: "gold",
      iconName: "ShieldCheck",
      emoji: "🛡️",
      xp: 250,
      targetValue: 15,
      currentValue: Math.min(totalGames, 15),
      unit: "sessions"
    },
    {
      id: "bankroll_master",
      title: "Bankroll Master",
      description: "Earn $500 or more in cumulative net profit.",
      category: "profit",
      tier: "gold",
      iconName: "Wallet",
      emoji: "💼",
      xp: 350,
      targetValue: 500,
      currentValue: Math.max(0, Math.min(netProfit, 500)),
      unit: "net profit"
    },
    {
      id: "fire_streak",
      title: "Unstoppable Fire",
      description: "Achieve an extraordinary winning streak of 5 consecutive games.",
      category: "streak",
      tier: "diamond",
      iconName: "Crown",
      emoji: "👑",
      xp: 500,
      targetValue: 5,
      currentValue: Math.min(maxStreak, 5),
      unit: "win streak"
    },
    {
      id: "century_club",
      title: "Century Club",
      description: "Log 50 total games in your bingo journey. Elite player status.",
      category: "milestone",
      tier: "diamond",
      iconName: "Zap",
      emoji: "⚡",
      xp: 500,
      targetValue: 50,
      currentValue: Math.min(totalGames, 50),
      unit: "sessions"
    }
  ];

  // Resolve unlock dates & completion
  const achievements: Achievement[] = rawList.map((item) => {
    const isUnlocked = item.currentValue >= item.targetValue;
    const progressPercent = Math.min(100, Math.round((item.currentValue / item.targetValue) * 100));

    let unlockedAt: string | null = null;
    if (isUnlocked) {
      if (item.id === "first_daub") unlockedAt = firstGameDate;
      else if (item.id === "first_win") unlockedAt = firstWinDate;
      else if (item.id === "double_streak") unlockedAt = doubleStreakDate;
      else if (item.id === "hat_trick") unlockedAt = hatTrickDate;
      else if (item.id === "fire_streak") unlockedAt = fireStreakDate;
      else if (item.id === "high_roller") unlockedAt = highRollerDate;
      else if (item.id === "mega_jackpot") unlockedAt = megaJackpotDate;
      else if (item.id === "coverall_glory") unlockedAt = coverallDate;
      else {
        // Fallback to latest game date
        unlockedAt = sortedGames[sortedGames.length - 1]?.dateTime || new Date().toISOString();
      }
    }

    return {
      ...item,
      isUnlocked,
      unlockedAt,
      progressPercent
    };
  });

  const totalUnlocked = achievements.filter((a) => a.isUnlocked).length;
  const currentXP = achievements
    .filter((a) => a.isUnlocked)
    .reduce((sum, a) => sum + a.xp, 0);

  // Determine Player Rank
  let currentRankDef = RANKS[0];
  for (const r of RANKS) {
    if (currentXP >= r.minXP) {
      currentRankDef = r;
    }
  }

  const nextRank = RANKS.find((r) => r.level === currentRankDef.level + 1);
  const nextLevelXP = nextRank ? nextRank.minXP : currentRankDef.maxXP;
  const currentLevelBaseXP = currentRankDef.minXP;
  const xpInLevel = Math.max(0, currentXP - currentLevelBaseXP);
  const xpNeeded = Math.max(1, nextLevelXP - currentLevelBaseXP);
  const rankProgress = nextRank
    ? Math.min(100, Math.round((xpInLevel / xpNeeded) * 100))
    : 100;

  const rank: PlayerRank = {
    level: currentRankDef.level,
    title: currentRankDef.title,
    badgeEmoji: currentRankDef.badgeEmoji,
    currentXP,
    currentLevelBaseXP,
    nextLevelXP,
    progressPercent: rankProgress,
    totalUnlocked,
    totalAchievements: achievements.length
  };

  const recentUnlocked = achievements
    .filter((a) => a.isUnlocked)
    .sort((a, b) => {
      const timeA = a.unlockedAt ? new Date(a.unlockedAt).getTime() : 0;
      const timeB = b.unlockedAt ? new Date(b.unlockedAt).getTime() : 0;
      return timeB - timeA;
    });

  return {
    achievements,
    rank,
    unlockedCount: totalUnlocked,
    totalCount: achievements.length,
    recentUnlocked
  };
}
