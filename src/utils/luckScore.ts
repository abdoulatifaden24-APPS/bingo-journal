import { GameSession, MonthlyBudgetConfig, LuckScoreMetrics, LuckScoreSessionPoint } from "@/types";
import { netProfitOf } from "@/utils/stats";

export function computeLuckScoreMetrics(
  games: GameSession[],
  config: MonthlyBudgetConfig,
  _currency: string
): LuckScoreMetrics {
  // Sort games chronologically (oldest to newest for trend analysis)
  const sortedGames = [...games].sort(
    (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
  );

  // 1. Calculate per-session luck scores and trend
  let runningLuck = 50; // Neutral baseline
  const trendPoints: LuckScoreSessionPoint[] = [];

  sortedGames.forEach((game, index) => {
    const net = netProfitOf(game);
    const buyIn = Math.max(1, game.buyIn);
    const roi = (net / buyIn) * 100;

    let sessionLuck = 50;
    if (net > 0) {
      // Base win bump
      sessionLuck = 65;
      if (roi >= 100) sessionLuck += 20; // Doubled money or more
      else if (roi >= 50) sessionLuck += 10;
      if (game.winnings >= 200) sessionLuck += 15; // Jackpot win
    } else if (net === 0) {
      sessionLuck = 50; // Break even
    } else {
      // Loss
      if (buyIn > 50) sessionLuck = 25;
      else sessionLuck = 35;
    }

    sessionLuck = Math.max(5, Math.min(100, sessionLuck));
    // Exponential smoothing for rolling trend
    runningLuck = Math.round(runningLuck * 0.4 + sessionLuck * 0.6);

    trendPoints.push({
      date: game.dateTime.split("T")[0] || "",
      sessionIndex: index + 1,
      score: runningLuck,
      netProfit: net,
      venue: game.location || "Bingo Hall"
    });
  });

  const currentScore = sortedGames.length > 0 ? runningLuck : 50;

  // Rating label determination
  let ratingLabel: LuckScoreMetrics["ratingLabel"] = "Balanced Karma ⚖️";
  if (currentScore >= 80) {
    ratingLabel = "Jackpot Mode 🔥";
  } else if (currentScore >= 65) {
    ratingLabel = "Hot Streak 🍀";
  } else if (currentScore >= 45) {
    ratingLabel = "Balanced Karma ⚖️";
  } else if (currentScore >= 30) {
    ratingLabel = "Cooling Down ❄️";
  } else {
    ratingLabel = "Defense Mode 🛡️";
  }

  // 2. Session time tracking metrics
  // Average standard bingo session is ~2 hours
  const avgSessionDurationHours = 2.0;
  const totalHoursPlayed = +(sortedGames.length * avgSessionDurationHours).toFixed(1);
  const totalNetProfit = sortedGames.reduce((acc, g) => acc + netProfitOf(g), 0);
  const hourlyEarningsRate = totalHoursPlayed > 0 ? +(totalNetProfit / totalHoursPlayed).toFixed(2) : 0;

  // Time-of-day slots
  type SlotKey = "morning" | "afternoon" | "evening" | "night";
  const slotBuckets: Record<SlotKey, { slot: string; hoursLabel: string; sessions: number; wins: number; profit: number }> = {
    morning: { slot: "Morning Matinee", hoursLabel: "9 AM - 1 PM", sessions: 0, wins: 0, profit: 0 },
    afternoon: { slot: "Afternoon Session", hoursLabel: "1 PM - 5 PM", sessions: 0, wins: 0, profit: 0 },
    evening: { slot: "Evening Primetime", hoursLabel: "5 PM - 9 PM", sessions: 0, wins: 0, profit: 0 },
    night: { slot: "Late Night Owl", hoursLabel: "9 PM - 2 AM", sessions: 0, wins: 0, profit: 0 }
  };

  sortedGames.forEach((game) => {
    const hour = new Date(game.dateTime).getHours();
    let key: SlotKey = "evening";
    if (hour >= 9 && hour < 13) key = "morning";
    else if (hour >= 13 && hour < 17) key = "afternoon";
    else if (hour >= 17 && hour < 21) key = "evening";
    else key = "night";

    const net = netProfitOf(game);
    slotBuckets[key].sessions += 1;
    if (net > 0) slotBuckets[key].wins += 1;
    slotBuckets[key].profit += net;
  });

  const timeOfDayBreakdown = Object.values(slotBuckets).map((bucket) => ({
    slot: bucket.slot,
    hoursLabel: bucket.hoursLabel,
    sessions: bucket.sessions,
    winRate: bucket.sessions > 0 ? bucket.wins / bucket.sessions : 0,
    profit: bucket.profit
  }));

  // Identify peak winning time slot
  let peakSlot = timeOfDayBreakdown[0];
  let maxWinRate = -1;
  timeOfDayBreakdown.forEach((s) => {
    if (s.sessions > 0 && s.winRate > maxWinRate) {
      maxWinRate = s.winRate;
      peakSlot = s;
    }
  });

  const peakWinningTimeSlot = {
    slotName: `${peakSlot.slot} (${peakSlot.hoursLabel})`,
    winRate: peakSlot.winRate,
    sessionsCount: peakSlot.sessions,
    netProfit: peakSlot.profit
  };

  // 3. Monthly Spending Forecast Gauge
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysElapsed = Math.max(1, now.getDate());

  const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;
  const currentMonthSpend = games
    .filter((g) => g.dateTime.startsWith(monthPrefix))
    .reduce((sum, g) => sum + g.buyIn, 0);

  const monthlyLimit =
    config.monthlyBingoLimit && config.monthlyBingoLimit > 0
      ? config.monthlyBingoLimit
      : 400;

  const burnRatePerDay = currentMonthSpend / daysElapsed;
  const projectedMonthEndSpend = Math.round(burnRatePerDay * daysInMonth);

  let forecastStatus: LuckScoreMetrics["monthlyForecast"]["forecastStatus"] = "safe";
  if (projectedMonthEndSpend > monthlyLimit) {
    forecastStatus = "critical_exceeding";
  } else if (projectedMonthEndSpend >= monthlyLimit * 0.8) {
    forecastStatus = "warning_approaching";
  }

  return {
    currentScore,
    ratingLabel,
    trendPoints: trendPoints.slice(-15), // Keep last 15 sessions for readable trend chart
    avgSessionDurationHours,
    totalHoursPlayed,
    hourlyEarningsRate,
    peakWinningTimeSlot,
    timeOfDayBreakdown,
    monthlyForecast: {
      daysElapsed,
      daysInMonth,
      currentMonthSpend,
      monthlyLimit,
      projectedMonthEndSpend,
      forecastStatus,
      burnRatePerDay: +burnRatePerDay.toFixed(2)
    }
  };
}
