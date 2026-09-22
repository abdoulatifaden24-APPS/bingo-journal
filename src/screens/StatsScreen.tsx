import React, { useMemo } from "react";
import { View, Text, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Trophy,
  TrendingUp,
  TrendingDown,
  Award,
  CircleDollarSign,
  Percent,
  Gamepad2,
  Flame
} from "lucide-react-native";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import EmptyState from "@/components/EmptyState";
import { computeDashboardStats, computeROI, netProfitOf } from "@/utils/stats";
import { formatCurrency, formatSignedCurrency, toPercent } from "@/utils/format";

export default function StatsScreen() {
  const games = useGameStore((s) => s.games);
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);

  const stats = useMemo(() => computeDashboardStats(games), [games]);
  const roi = useMemo(() => computeROI(games), [games]);

  const detailedStats = useMemo(() => {
    if (games.length === 0) {
      return {
        wins: 0,
        losses: 0,
        breakEvens: 0,
        winRate: 0,
        lossRate: 0,
        avgProfitPerGame: 0,
        biggestWin: 0,
        biggestLoss: 0,
        currentStreak: 0,
        streakType: "none" as "win" | "loss" | "none"
      };
    }

    let wins = 0;
    let losses = 0;
    let breakEvens = 0;
    let biggestWin = 0;
    let biggestLoss = 0;

    for (const g of games) {
      const profit = netProfitOf(g);
      if (profit > 0) {
        wins++;
        if (profit > biggestWin) biggestWin = profit;
      } else if (profit < 0) {
        losses++;
        if (Math.abs(profit) > biggestLoss) biggestLoss = Math.abs(profit);
      } else {
        breakEvens++;
      }
    }

    const total = games.length;
    const winRate = (wins / total) * 100;
    const lossRate = (losses / total) * 100;
    const avgProfitPerGame = stats.netProfit / total;

    // Calculate current streak (games are sorted newest first)
    let currentStreak = 0;
    let streakType: "win" | "loss" | "none" = "none";

    for (let i = 0; i < games.length; i++) {
      const profit = netProfitOf(games[i]);
      if (i === 0) {
        if (profit > 0) streakType = "win";
        else if (profit < 0) streakType = "loss";
        else streakType = "none";
        currentStreak = 1;
      } else {
        const type = profit > 0 ? "win" : profit < 0 ? "loss" : "none";
        if (type === streakType && streakType !== "none") {
          currentStreak++;
        } else {
          break;
        }
      }
    }

    return {
      wins,
      losses,
      breakEvens,
      winRate,
      lossRate,
      avgProfitPerGame,
      biggestWin,
      biggestLoss,
      currentStreak,
      streakType
    };
  }, [games, stats.netProfit]);

  if (games.length === 0) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["bottom"]}>
        <View style={{ flex: 1, padding: 20, justifyContent: "center" }}>
          <EmptyState
            title="No Statistics Yet"
            subtitle="Start logging your bingo games to track your win/loss statistics and financial performance."
          />
        </View>
      </SafeAreaView>
    );
  }

  const isNetPositive = stats.netProfit >= 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}>
        {/* Net Profit Banner */}
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 20,
            padding: 20,
            borderWidth: 1,
            borderColor: palette.border,
            alignItems: "center",
            gap: 6
          }}
        >
          <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
            Total Net Profit / Loss
          </Text>
          <Text
            style={{
              color: isNetPositive ? palette.success : palette.danger,
              fontFamily: "Baloo2_700Bold",
              fontSize: 34
            }}
          >
            {formatSignedCurrency(stats.netProfit, currency)}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              marginTop: 4,
              backgroundColor: isNetPositive ? `${palette.success}20` : `${palette.danger}20`,
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 12
            }}
          >
            {isNetPositive ? (
              <TrendingUp size={14} color={palette.success} />
            ) : (
              <TrendingDown size={14} color={palette.danger} />
            )}
            <Text
              style={{
                color: isNetPositive ? palette.success : palette.danger,
                fontFamily: "Inter_600SemiBold",
                fontSize: 12
              }}
            >
              {roi >= 0 ? `+${roi.toFixed(1)}% ROI` : `${roi.toFixed(1)}% ROI`}
            </Text>
          </View>
        </View>

        {/* Win / Loss Breakdown Section */}
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 20,
            padding: 18,
            borderWidth: 1,
            borderColor: palette.border,
            gap: 14
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Trophy size={18} color={palette.accent} />
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 17 }}>
              Win / Loss Breakdown
            </Text>
          </View>

          {/* Ratio bar */}
          <View style={{ gap: 6 }}>
            <View
              style={{
                height: 12,
                borderRadius: 6,
                backgroundColor: palette.surfaceAlt,
                flexDirection: "row",
                overflow: "hidden"
              }}
            >
              <View
                style={{
                  flex: detailedStats.wins,
                  backgroundColor: palette.success
                }}
              />
              <View
                style={{
                  flex: detailedStats.losses,
                  backgroundColor: palette.danger
                }}
              />
              {detailedStats.breakEvens > 0 && (
                <View
                  style={{
                    flex: detailedStats.breakEvens,
                    backgroundColor: palette.textMuted
                  }}
                />
              )}
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: palette.success, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                {detailedStats.wins} Wins ({toPercent(detailedStats.winRate)})
              </Text>
              <Text style={{ color: palette.danger, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                {detailedStats.losses} Losses ({toPercent(detailedStats.lossRate)})
              </Text>
            </View>
          </View>

          {/* Quick Metrics Grid */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: palette.surfaceAlt,
                borderRadius: 14,
                padding: 12,
                alignItems: "center",
                gap: 4
              }}
            >
              <Gamepad2 size={16} color={palette.textSecondary} />
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>
                Total Games
              </Text>
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                {stats.totalGames}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: palette.surfaceAlt,
                borderRadius: 14,
                padding: 12,
                alignItems: "center",
                gap: 4
              }}
            >
              <Percent size={16} color={palette.accent} />
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>
                Win Rate
              </Text>
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                {toPercent(stats.winRate)}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: palette.surfaceAlt,
                borderRadius: 14,
                padding: 12,
                alignItems: "center",
                gap: 4
              }}
            >
              <Flame
                size={16}
                color={detailedStats.streakType === "win" ? palette.success : palette.textMuted}
              />
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>
                Streak
              </Text>
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                {detailedStats.streakType === "win"
                  ? `${detailedStats.currentStreak}W`
                  : detailedStats.streakType === "loss"
                  ? `${detailedStats.currentStreak}L`
                  : "0"}
              </Text>
            </View>
          </View>
        </View>

        {/* Financial Details */}
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 20,
            padding: 18,
            borderWidth: 1,
            borderColor: palette.border,
            gap: 14
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <CircleDollarSign size={18} color={palette.accent} />
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 17 }}>
              Financial Summary
            </Text>
          </View>

          <View style={{ gap: 10 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingVertical: 4
              }}
            >
              <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 14 }}>
                Total Winnings
              </Text>
              <Text style={{ color: palette.success, fontFamily: "Inter_700Bold", fontSize: 15 }}>
                {formatCurrency(stats.totalWinnings, currency)}
              </Text>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingVertical: 4
              }}
            >
              <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 14 }}>
                Total Buy-In
              </Text>
              <Text style={{ color: palette.danger, fontFamily: "Inter_700Bold", fontSize: 15 }}>
                {formatCurrency(stats.totalBuyIn, currency)}
              </Text>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingVertical: 4
              }}
            >
              <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 14 }}>
                Avg Profit / Game
              </Text>
              <Text
                style={{
                  color: detailedStats.avgProfitPerGame >= 0 ? palette.success : palette.danger,
                  fontFamily: "Inter_700Bold",
                  fontSize: 15
                }}
              >
                {formatSignedCurrency(detailedStats.avgProfitPerGame, currency)}
              </Text>
            </View>
          </View>
        </View>

        {/* Records / Highlights */}
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 20,
            padding: 18,
            borderWidth: 1,
            borderColor: palette.border,
            gap: 14
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Award size={18} color={palette.accent} />
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 17 }}>
              Session Records
            </Text>
          </View>

          <View style={{ gap: 10 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingVertical: 4
              }}
            >
              <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 14 }}>
                Biggest Profit in a Game
              </Text>
              <Text style={{ color: palette.success, fontFamily: "Inter_700Bold", fontSize: 15 }}>
                {detailedStats.biggestWin > 0 ? `+${formatCurrency(detailedStats.biggestWin, currency)}` : "—"}
              </Text>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingVertical: 4
              }}
            >
              <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 14 }}>
                Biggest Loss in a Game
              </Text>
              <Text style={{ color: palette.danger, fontFamily: "Inter_700Bold", fontSize: 15 }}>
                {detailedStats.biggestLoss > 0 ? `-${formatCurrency(detailedStats.biggestLoss, currency)}` : "—"}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
