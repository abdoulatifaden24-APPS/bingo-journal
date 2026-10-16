import React, { useMemo, useState } from "react";
import { View, Text, TextInput, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { FlashList } from "@shopify/flash-list";
import {
  BarChart2,
  History as HistoryIcon,
  Search,
  Trophy,
  MapPin,
  Calendar,
  Percent,
  ChevronRight,
  TrendingUp,
  FileSpreadsheet,
  Gamepad2,
  Award,
  Wallet,
  Sparkles,
  Clock,
  Flame,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Crown,
  Timer,
  Settings2,
  Zap
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAchievementStore } from "@/store/useAchievementStore";
import { useBudgetStore, getBillsForMonth, computeBudgetSummary } from "@/store/useBudgetStore";
import { RootStackParamList } from "@/navigation/types";
import GameListItem from "@/components/GameListItem";
import FilterChips from "@/components/FilterChips";
import EmptyState from "@/components/EmptyState";
import BarChart from "@/components/BarChart";
import BudgetPlannerModal from "@/components/BudgetPlannerModal";
import {
  computeLocationStats,
  computeGameTypeStats,
  computeDayOfWeekStats,
  computeROI,
  computeDashboardStats,
  computeMonthlySummary,
  netProfitOf
} from "@/utils/stats";
import { computeLuckScoreMetrics } from "@/utils/luckScore";
import { formatCurrency, formatSignedCurrency, toPercent } from "@/utils/format";
import { exportAndShare } from "@/utils/csvExport";
import { GAME_TYPES } from "@/constants/options";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type ResultFilter = "All" | "Wins Only" | "Losses Only";

const RESULT_OPTIONS: ResultFilter[] = ["All", "Wins Only", "Losses Only"];
const TYPE_OPTIONS: string[] = ["All Types", ...GAME_TYPES];

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  const palette = useSettingsStore((s) => s.palette);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      {icon}
      <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 17 }}>{title}</Text>
    </View>
  );
}

function RankRow({
  rank,
  title,
  subtitle,
  value,
  valueTone
}: {
  rank: number;
  title: string;
  subtitle: string;
  value: string;
  valueTone: "positive" | "negative" | "neutral";
}) {
  const palette = useSettingsStore((s) => s.palette);
  const color =
    valueTone === "positive" ? palette.success : valueTone === "negative" ? palette.danger : palette.accent;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: palette.surface,
        borderRadius: 16,
        padding: 14,
        borderWidth: 1,
        borderColor: palette.border
      }}
    >
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: palette.surfaceAlt,
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <Text style={{ color: palette.textSecondary, fontFamily: "Inter_700Bold", fontSize: 12 }}>{rank}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.textPrimary, fontFamily: "Inter_700Bold", fontSize: 14 }} numberOfLines={1}>
          {title}
        </Text>
        <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>{subtitle}</Text>
      </View>
      <Text style={{ color, fontFamily: "Baloo2_700Bold", fontSize: 15 }}>{value}</Text>
    </View>
  );
}

export default function AnalyticsScreen() {
  const navigation = useNavigation<Nav>();
  const games = useGameStore((s) => s.games);
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);
  const evaluation = useAchievementStore((s) => s.evaluation);

  const budgetConfig = useBudgetStore((s) => s.config);
  const updateBudgetConfig = useBudgetStore((s) => s.updateConfig);
  const budgetBills = useBudgetStore((s) => s.bills);

  const [activeTab, setActiveTab] = useState<"history" | "stats">("stats");
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);

  // History Filter State
  const [query, setQuery] = useState("");
  const [resultFilter, setResultFilter] = useState<ResultFilter>("All");
  const [typeFilter, setTypeFilter] = useState<string>("All Types");

  // Filtered games for History tab
  const filteredGames = useMemo(() => {
    return games.filter((game) => {
      const matchesQuery =
        query.trim().length === 0 ||
        game.location.toLowerCase().includes(query.trim().toLowerCase()) ||
        game.notes.toLowerCase().includes(query.trim().toLowerCase());

      const net = netProfitOf(game);
      const matchesResult =
        resultFilter === "All" ||
        (resultFilter === "Wins Only" && net > 0) ||
        (resultFilter === "Losses Only" && net <= 0);

      const matchesType = typeFilter === "All Types" || game.gameType === typeFilter;

      return matchesQuery && matchesResult && matchesType;
    });
  }, [games, query, resultFilter, typeFilter]);

  // Stats Calculations
  const stats = useMemo(() => computeDashboardStats(games), [games]);
  const locationStats = useMemo(() => computeLocationStats(games), [games]);
  const gameTypeStats = useMemo(() => computeGameTypeStats(games), [games]);
  const dayStats = useMemo(() => computeDayOfWeekStats(games), [games]);
  const roi = useMemo(() => computeROI(games), [games]);
  const monthlyData = useMemo(() => computeMonthlySummary(games, 6), [games]);

  // Advanced Luck Score & Time Tracking Metrics
  const luckMetrics = useMemo(
    () => computeLuckScoreMetrics(games, budgetConfig, currency),
    [games, budgetConfig, currency]
  );

  // Budget summary for current month
  const now = new Date();
  const currentMonthBills = useMemo(
    () => getBillsForMonth(budgetBills, now.getFullYear(), now.getMonth()),
    [budgetBills]
  );
  const budgetSummary = useMemo(
    () =>
      computeBudgetSummary(
        currentMonthBills,
        budgetConfig,
        luckMetrics.monthlyForecast.currentMonthSpend
      ),
    [currentMonthBills, budgetConfig, luckMetrics.monthlyForecast.currentMonthSpend]
  );

  const handleExport = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    exportAndShare(games, "csv").catch(() => {});
  };

  const forecast = luckMetrics.monthlyForecast;
  const forecastPercentOfLimit =
    forecast.monthlyLimit > 0
      ? Math.round((forecast.projectedMonthEndSpend / forecast.monthlyLimit) * 100)
      : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      {/* Top Header */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: 12
        }}
      >
        <View>
          <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 26 }}>
            Analytics & <Text style={{ color: palette.accent }}>Insights</Text>
          </Text>
          <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
            {games.length} sessions tracked • Luck score & time metrics
          </Text>
        </View>

        <Pressable
          onPress={handleExport}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: palette.surface,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          <FileSpreadsheet size={15} color={palette.accent} />
          <Text style={{ color: palette.accent, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
            Export CSV
          </Text>
        </Pressable>
      </View>

      {/* Segmented Switcher: Statistics vs History */}
      <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
        <View
          style={{
            flexDirection: "row",
            backgroundColor: palette.surface,
            borderRadius: 16,
            padding: 4,
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              setActiveTab("stats");
            }}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: activeTab === "stats" ? palette.accent : "transparent"
            }}
          >
            <BarChart2 size={16} color={activeTab === "stats" ? "#0F0A18" : palette.textSecondary} />
            <Text
              style={{
                fontFamily: "Baloo2_700Bold",
                fontSize: 14,
                color: activeTab === "stats" ? "#0F0A18" : palette.textSecondary
              }}
            >
              Luck & Analytics
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              setActiveTab("history");
            }}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: activeTab === "history" ? palette.accent : "transparent"
            }}
          >
            <HistoryIcon size={16} color={activeTab === "history" ? "#0F0A18" : palette.textSecondary} />
            <Text
              style={{
                fontFamily: "Baloo2_700Bold",
                fontSize: 14,
                color: activeTab === "history" ? "#0F0A18" : palette.textSecondary
              }}
            >
              History ({games.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {/* TAB 1: ADVANCED ANALYTICS & LUCK SCORE */}
      {activeTab === "stats" && (
        <ScrollView
          contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 50 }}
          showsVerticalScrollIndicator={false}
        >
          {/* VIP Upgrade Banner */}
          <Pressable
            onPress={() => navigation.navigate("Paywall")}
            style={{
              backgroundColor: "rgba(255, 184, 0, 0.12)",
              borderRadius: 18,
              padding: 14,
              borderWidth: 1.5,
              borderColor: "rgba(255, 184, 0, 0.4)",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between"
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: "#FFB800",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <Crown size={20} color="#0F0A18" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: "#FFB800" }}>
                  Unlock Lucky VIP Pro
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textPrimary }}>
                  OCR Card Scanner • Unlimited Bankroll Alerts • AI Strategist
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#FFB800" />
          </Pressable>

          {/* 1. LUCK SCORE METER & RECENT TREND */}
          <View
            style={{
              backgroundColor: palette.surface,
              borderRadius: 22,
              padding: 18,
              borderWidth: 1.5,
              borderColor: luckMetrics.currentScore >= 65 ? "#FFB800" : palette.border,
              gap: 16
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Flame size={20} color="#FFB800" />
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 17, color: palette.textPrimary }}>
                  Bingo Luck Score
                </Text>
              </View>
              <View
                style={{
                  backgroundColor:
                    luckMetrics.currentScore >= 65
                      ? "rgba(255, 184, 0, 0.15)"
                      : "rgba(16, 185, 129, 0.15)",
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 10
                }}
              >
                <Text
                  style={{
                    fontFamily: "Baloo2_700Bold",
                    fontSize: 12,
                    color: luckMetrics.currentScore >= 65 ? "#FFB800" : palette.success
                  }}
                >
                  {luckMetrics.ratingLabel}
                </Text>
              </View>
            </View>

            {/* Score Big Display */}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <View
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  backgroundColor: palette.surfaceAlt,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 3,
                  borderColor: luckMetrics.currentScore >= 65 ? "#FFB800" : palette.accent
                }}
              >
                <Text
                  style={{
                    fontFamily: "Baloo2_700Bold",
                    fontSize: 30,
                    color: luckMetrics.currentScore >= 65 ? "#FFB800" : palette.textPrimary
                  }}
                >
                  {luckMetrics.currentScore}
                </Text>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: palette.textMuted, marginTop: -4 }}>
                  / 100
                </Text>
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textPrimary }}>
                  Dynamic Karma Index
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted, lineHeight: 16 }}>
                  Computed from actual win rate, jackpot multiples, and risk vs house edge over your recent games.
                </Text>
              </View>
            </View>

            {/* Luck Score Trend Line / Bars */}
            <View style={{ gap: 8 }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                ROLLING LUCK TREND (RECENT SESSIONS):
              </Text>

              {luckMetrics.trendPoints.length === 0 ? (
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted, paddingVertical: 10 }}>
                  Log your first few games to see your rolling luck score progression.
                </Text>
              ) : (
                <View style={{ height: 80, flexDirection: "row", alignItems: "flex-end", gap: 6, paddingTop: 10 }}>
                  {luckMetrics.trendPoints.map((point, idx) => {
                    const heightPercent = Math.max(15, Math.min(100, point.score));
                    const isWin = point.netProfit > 0;
                    const isHighLuck = point.score >= 65;

                    return (
                      <View key={idx} style={{ flex: 1, alignItems: "center", height: "100%", justifyContent: "flex-end" }}>
                        <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 9, color: palette.textMuted, marginBottom: 2 }}>
                          {point.score}
                        </Text>
                        <View
                          style={{
                            width: "100%",
                            height: `${heightPercent}%`,
                            backgroundColor: isHighLuck ? "#FFB800" : isWin ? palette.success : palette.border,
                            borderRadius: 4
                          }}
                        />
                        <Text style={{ fontFamily: "Inter_400Regular", fontSize: 8, color: palette.textMuted, marginTop: 3 }}>
                          #{point.sessionIndex}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>

          {/* 2. MONTHLY SPENDING FORECAST GAUGE */}
          <View
            style={{
              backgroundColor: palette.surface,
              borderRadius: 22,
              padding: 18,
              borderWidth: 1,
              borderColor:
                forecast.forecastStatus === "critical_exceeding"
                  ? "#EF4444"
                  : forecast.forecastStatus === "warning_approaching"
                  ? "#F59E0B"
                  : palette.border,
              gap: 14
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Timer size={18} color={palette.accent} />
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                  Monthly Spending Forecast Gauge
                </Text>
              </View>

              <Pressable
                onPress={() => setBudgetModalVisible(true)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: palette.surfaceAlt,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8
                }}
              >
                <Settings2 size={12} color={palette.accent} />
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.accent }}>
                  Set Limit
                </Text>
              </Pressable>
            </View>

            {/* Pacing Status Alert Banner */}
            {forecast.forecastStatus === "critical_exceeding" ? (
              <View
                style={{
                  backgroundColor: "rgba(239, 68, 68, 0.15)",
                  borderRadius: 12,
                  padding: 10,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  borderWidth: 1,
                  borderColor: "#EF4444"
                }}
              >
                <ShieldAlert size={16} color="#EF4444" />
                <Text style={{ flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 11, color: "#EF4444" }}>
                  Pacing Critical: Projected to spend {currency}{forecast.projectedMonthEndSpend} ({forecastPercentOfLimit}% of {currency}{forecast.monthlyLimit} limit).
                </Text>
              </View>
            ) : forecast.forecastStatus === "warning_approaching" ? (
              <View
                style={{
                  backgroundColor: "rgba(245, 158, 11, 0.15)",
                  borderRadius: 12,
                  padding: 10,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  borderWidth: 1,
                  borderColor: "#F59E0B"
                }}
              >
                <AlertTriangle size={16} color="#F59E0B" />
                <Text style={{ flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 11, color: "#F59E0B" }}>
                  Warning: Approaching 80% threshold. Projected month-end: {currency}{forecast.projectedMonthEndSpend}.
                </Text>
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: "rgba(16, 185, 129, 0.12)",
                  borderRadius: 12,
                  padding: 10,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8
                }}
              >
                <CheckCircle2 size={16} color="#10B981" />
                <Text style={{ flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 11, color: "#10B981" }}>
                  Optimal Pacing: Projected {currency}{forecast.projectedMonthEndSpend} ({forecastPercentOfLimit}% of limit).
                </Text>
              </View>
            )}

            {/* Gauge Progress Bar */}
            <View style={{ gap: 6 }}>
              <View
                style={{
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: palette.surfaceAlt,
                  overflow: "hidden",
                  position: "relative"
                }}
              >
                {/* 80% line marker */}
                <View
                  style={{
                    position: "absolute",
                    left: "80%",
                    top: 0,
                    bottom: 0,
                    width: 2,
                    backgroundColor: "#F59E0B",
                    zIndex: 2
                  }}
                />
                {/* Current Spend Fill */}
                <View
                  style={{
                    height: "100%",
                    width: `${Math.min(100, (forecast.currentMonthSpend / Math.max(1, forecast.monthlyLimit)) * 100)}%`,
                    backgroundColor:
                      forecast.currentMonthSpend >= forecast.monthlyLimit
                        ? "#EF4444"
                        : forecast.currentMonthSpend >= forecast.monthlyLimit * 0.8
                        ? "#F59E0B"
                        : palette.accent
                  }}
                />
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  $0
                </Text>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: "#F59E0B" }}>
                  80% Alert ({currency}{(forecast.monthlyLimit * 0.8).toFixed(0)})
                </Text>
                <Text style={{ fontFamily: "Inter_700Bold", fontSize: 10, color: "#EF4444" }}>
                  100% Limit ({currency}{forecast.monthlyLimit})
                </Text>
              </View>
            </View>

            {/* Forecast Metrics Grid */}
            <View style={{ flexDirection: "row", gap: 10, paddingTop: 4 }}>
              <View style={{ flex: 1, backgroundColor: palette.surfaceAlt, borderRadius: 12, padding: 10 }}>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  SPENT TO DATE
                </Text>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                  {currency}{forecast.currentMonthSpend.toFixed(0)}
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  Day {forecast.daysElapsed} of {forecast.daysInMonth}
                </Text>
              </View>

              <View style={{ flex: 1, backgroundColor: palette.surfaceAlt, borderRadius: 12, padding: 10 }}>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  DAILY BURN RATE
                </Text>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                  {currency}{forecast.burnRatePerDay}/day
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  {forecast.daysInMonth - forecast.daysElapsed} days left
                </Text>
              </View>

              <View style={{ flex: 1, backgroundColor: palette.surfaceAlt, borderRadius: 12, padding: 10 }}>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  PROJECTED TOTAL
                </Text>
                <Text
                  style={{
                    fontFamily: "Baloo2_700Bold",
                    fontSize: 16,
                    color:
                      forecast.forecastStatus === "critical_exceeding"
                        ? "#EF4444"
                        : forecast.forecastStatus === "warning_approaching"
                        ? "#F59E0B"
                        : palette.success
                  }}
                >
                  {currency}{forecast.projectedMonthEndSpend}
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  vs {currency}{forecast.monthlyLimit} limit
                </Text>
              </View>
            </View>
          </View>

          {/* 3. SESSION TIME TRACKING & PEAK WINNING HOURS */}
          <View
            style={{
              backgroundColor: palette.surface,
              borderRadius: 22,
              padding: 18,
              borderWidth: 1,
              borderColor: palette.border,
              gap: 16
            }}
          >
            <SectionHeader
              icon={<Clock size={18} color={palette.accent} />}
              title="Session Time & Peak Hours Analytics"
            />

            {/* Time Stats Summary Banner */}
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View
                style={{
                  flex: 1,
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 14,
                  padding: 12,
                  gap: 4
                }}
              >
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  HOURLY RETURN
                </Text>
                <Text
                  style={{
                    fontFamily: "Baloo2_700Bold",
                    fontSize: 18,
                    color: luckMetrics.hourlyEarningsRate >= 0 ? palette.success : palette.danger
                  }}
                >
                  {formatSignedCurrency(luckMetrics.hourlyEarningsRate, currency)}/hr
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  Total {luckMetrics.totalHoursPlayed} hrs logged
                </Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 14,
                  padding: 12,
                  gap: 4
                }}
              >
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  AVG SESSION LENGTH
                </Text>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 18, color: palette.textPrimary }}>
                  {luckMetrics.avgSessionDurationHours.toFixed(1)} Hours
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  Standard hall pace
                </Text>
              </View>
            </View>

            {/* Peak Winning Slot Highlight */}
            {luckMetrics.peakWinningTimeSlot.sessionsCount > 0 && (
              <View
                style={{
                  backgroundColor: "rgba(255, 184, 0, 0.12)",
                  borderRadius: 14,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: "rgba(255, 184, 0, 0.35)",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    backgroundColor: "rgba(255, 184, 0, 0.2)",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Trophy size={18} color="#FFB800" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: "#FFB800" }}>
                    PEAK WINNING TIME WINDOW
                  </Text>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: palette.textPrimary }}>
                    {luckMetrics.peakWinningTimeSlot.slotName}
                  </Text>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                    {toPercent(luckMetrics.peakWinningTimeSlot.winRate)} Win Rate • {formatSignedCurrency(luckMetrics.peakWinningTimeSlot.netProfit, currency)} Profit
                  </Text>
                </View>
              </View>
            )}

            {/* Time of Day Breakdown Rows */}
            <View style={{ gap: 8 }}>
              {luckMetrics.timeOfDayBreakdown.map((item) => (
                <View
                  key={item.slot}
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 12,
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between"
                  }}
                >
                  <View>
                    <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.textPrimary }}>
                      {item.slot}
                    </Text>
                    <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                      {item.hoursLabel} • {item.sessions} session(s)
                    </Text>
                  </View>

                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={{
                        fontFamily: "Baloo2_700Bold",
                        fontSize: 14,
                        color: item.profit >= 0 ? palette.success : palette.danger
                      }}
                    >
                      {item.sessions > 0 ? toPercent(item.winRate) : "—"}
                    </Text>
                    <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                      {formatSignedCurrency(item.profit, currency)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Top KPI Cards */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 4
              }}
            >
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                RETURN ON INVESTMENT
              </Text>
              <Text
                style={{
                  fontFamily: "Baloo2_700Bold",
                  fontSize: 22,
                  color: roi >= 0 ? palette.success : palette.danger
                }}
              >
                {roi >= 0 ? `+${roi.toFixed(1)}%` : `${roi.toFixed(1)}%`}
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                Win Rate: {toPercent(stats.winRate)}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 4
              }}
            >
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                NET BALANCE
              </Text>
              <Text
                style={{
                  fontFamily: "Baloo2_700Bold",
                  fontSize: 22,
                  color: stats.netProfit >= 0 ? palette.success : palette.danger
                }}
              >
                {formatSignedCurrency(stats.netProfit, currency)}
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                Won: {currency}{stats.totalWinnings.toFixed(0)} • Spent: {currency}{stats.totalBuyIn.toFixed(0)}
              </Text>
            </View>
          </View>

          {/* Achievement Milestones Banner */}
          {evaluation && (
            <Pressable
              onPress={() => navigation.navigate("Achievements")}
              style={{
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: palette.border,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between"
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 14,
                    backgroundColor: "rgba(255, 184, 0, 0.15)",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Award size={22} color="#FFB800" />
                </View>
                <View>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: palette.textPrimary }}>
                    {evaluation.unlockedCount} Achievements Unlocked
                  </Text>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                    {evaluation.rank.badgeEmoji} {evaluation.rank.title} (Level {evaluation.rank.level}) • {evaluation.unlockedCount}/{evaluation.totalCount} Badges
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={palette.textMuted} />
            </Pressable>
          )}

          {/* Monthly Spend vs Earnings Chart */}
          <View
            style={{
              backgroundColor: palette.surface,
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: palette.border,
              gap: 12
            }}
          >
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>
              Monthly Spend vs Earnings
            </Text>
            <BarChart data={monthlyData} />
          </View>

          {/* Location Rankings */}
          <View style={{ gap: 10 }}>
            <SectionHeader
              icon={<MapPin size={18} color={palette.accent} />}
              title="Top Performing Bingo Halls & Venues"
            />
            {locationStats.length === 0 ? (
              <EmptyState title="No location data" subtitle="Log locations when recording games." />
            ) : (
              locationStats.slice(0, 5).map((stat, i) => (
                <RankRow
                  key={stat.location}
                  rank={i + 1}
                  title={stat.location}
                  subtitle={`${stat.gamesPlayed} session(s) • ${toPercent(stat.winRate)} win rate`}
                  value={formatSignedCurrency(stat.netProfit, currency)}
                  valueTone={stat.netProfit >= 0 ? "positive" : "negative"}
                />
              ))
            )}
          </View>

          {/* Day of Week Analysis */}
          <View style={{ gap: 10 }}>
            <SectionHeader
              icon={<Calendar size={18} color={palette.accent} />}
              title="Luckiest Days of the Week"
            />
            {dayStats.map((stat, i) => (
              <RankRow
                key={stat.day}
                rank={i + 1}
                title={stat.day}
                subtitle={`${stat.gamesPlayed} game(s) • Win Rate: ${toPercent(stat.winRate)}`}
                value={formatSignedCurrency(stat.netProfit, currency)}
                valueTone={stat.netProfit >= 0 ? "positive" : "negative"}
              />
            ))}
          </View>

          {/* Game Type Breakdown */}
          <View style={{ gap: 10 }}>
            <SectionHeader
              icon={<Trophy size={18} color={palette.accent} />}
              title="Game Type Performance"
            />
            {gameTypeStats.length === 0 ? (
              <EmptyState title="No game type data" subtitle="Log games with game types." />
            ) : (
              gameTypeStats.map((stat, i) => (
                <RankRow
                  key={stat.gameType}
                  rank={i + 1}
                  title={stat.gameType}
                  subtitle={`${stat.gamesPlayed} session(s) • ${toPercent(stat.winRate)} win rate`}
                  value={formatSignedCurrency(stat.netProfit, currency)}
                  valueTone={stat.netProfit >= 0 ? "positive" : "negative"}
                />
              ))
            )}
          </View>
        </ScrollView>
      )}

      {/* TAB 2: SESSIONS HISTORY */}
      {activeTab === "history" && (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: 20, gap: 10, paddingBottom: 10 }}>
            {/* Search Input */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                backgroundColor: palette.surface,
                borderRadius: 14,
                paddingHorizontal: 14,
                borderWidth: 1,
                borderColor: palette.border
              }}
            >
              <Search size={16} color={palette.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search by hall, casino, or notes"
                placeholderTextColor={palette.textMuted}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  color: palette.textPrimary,
                  fontFamily: "Inter_400Regular",
                  fontSize: 14
                }}
              />
            </View>

            {/* Filter Chips */}
            <FilterChips options={RESULT_OPTIONS} selected={resultFilter} onSelect={setResultFilter} />
            <FilterChips options={TYPE_OPTIONS} selected={typeFilter} onSelect={setTypeFilter} />
          </View>

          <View style={{ flex: 1 }}>
            <FlashList
              data={filteredGames}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 30 }}
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
              renderItem={({ item }) => (
                <GameListItem
                  game={item}
                  onPress={() => navigation.navigate("GameDetail", { gameId: item.id })}
                />
              )}
              ListEmptyComponent={
                <EmptyState
                  title="No matching sessions"
                  subtitle="Try clearing your search terms or filters to see all your logged bingo games."
                />
              }
            />
          </View>
        </View>
      )}

      {/* Budget Planner Modal */}
      <BudgetPlannerModal
        visible={budgetModalVisible}
        onClose={() => setBudgetModalVisible(false)}
        config={budgetConfig}
        summary={budgetSummary}
        onSave={async (updates) => {
          await updateBudgetConfig(updates);
        }}
      />
    </SafeAreaView>
  );
}
