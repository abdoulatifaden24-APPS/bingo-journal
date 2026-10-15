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
  Wallet
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAchievementStore } from "@/store/useAchievementStore";
import { RootStackParamList } from "@/navigation/types";
import GameListItem from "@/components/GameListItem";
import FilterChips from "@/components/FilterChips";
import EmptyState from "@/components/EmptyState";
import BarChart from "@/components/BarChart";
import {
  computeLocationStats,
  computeGameTypeStats,
  computeDayOfWeekStats,
  computeROI,
  computeDashboardStats,
  computeMonthlySummary,
  netProfitOf
} from "@/utils/stats";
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

  const [activeTab, setActiveTab] = useState<"history" | "stats">("history");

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

  const handleExport = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    exportAndShare(games, "csv").catch(() => {});
  };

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
            Analytics & <Text style={{ color: palette.accent }}>History</Text>
          </Text>
          <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
            {games.length} total sessions tracked • Deep ROI & trends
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

      {/* Segmented Switcher: History vs Statistics */}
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
              Sessions History ({games.length})
            </Text>
          </Pressable>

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
              Deep Statistics & ROI
            </Text>
          </Pressable>
        </View>
      </View>

      {/* TAB 1: SESSIONS HISTORY */}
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

      {/* TAB 2: DEEP STATISTICS & ROI */}
      {activeTab === "stats" && (
        <ScrollView
          contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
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
    </SafeAreaView>
  );
}
