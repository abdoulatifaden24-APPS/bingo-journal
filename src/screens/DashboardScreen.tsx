import React, { useMemo } from "react";
import { View, Text, ScrollView, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Plus, TrendingUp, Gamepad2, Percent, Wallet } from "lucide-react-native";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useSyncStore } from "@/store/useSyncStore";
import { RootStackParamList } from "@/navigation/types";
import SummaryCard from "@/components/SummaryCard";
import GameListItem from "@/components/GameListItem";
import EmptyState from "@/components/EmptyState";
import PrimaryButton from "@/components/PrimaryButton";
import BarChart from "@/components/BarChart";
import SyncStatusBadge from "@/components/SyncStatusBadge";
import { computeDashboardStats, computeMonthlySummary } from "@/utils/stats";
import { formatCurrency, formatSignedCurrency, toPercent } from "@/utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function DashboardScreen() {
  const navigation = useNavigation<Nav>();
  const games = useGameStore((s) => s.games);
  const isLoading = useGameStore((s) => s.isLoading);
  const refreshGames = useGameStore((s) => s.refresh);
  const isSyncing = useSyncStore((s) => s.isSyncing);
  const triggerSync = useSyncStore((s) => s.triggerSync);
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);

  const stats = useMemo(() => computeDashboardStats(games), [games]);
  const monthly = useMemo(() => computeMonthlySummary(games, 6), [games]);
  const recentGames = useMemo(() => games.slice(0, 5), [games]);

  const handleRefresh = async () => {
    await refreshGames();
    if (useSyncStore.getState().isOnline) {
      await triggerSync();
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={isLoading || isSyncing}
            onRefresh={handleRefresh}
            tintColor={palette.accent}
          />
        }
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
              Welcome back
            </Text>
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 28 }}>
              <Text style={{ color: palette.textPrimary }}>My</Text>
              <Text style={{ color: "#FFB800" }}>Lucky</Text>
              <Text style={{ color: palette.accent }}>Bingo</Text>
            </Text>
          </View>

          <SyncStatusBadge size="md" />
        </View>

        <PrimaryButton
          label="Log New Game"
          icon={<Plus size={18} color="#0F0A18" />}
          onPress={() => navigation.navigate("LogGame", undefined)}
        />

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          <SummaryCard
            label="Net Profit"
            value={formatSignedCurrency(stats.netProfit, currency)}
            tone={stats.netProfit >= 0 ? "positive" : "negative"}
            icon={<TrendingUp size={14} color={palette.textMuted} />}
          />
          <SummaryCard
            label="Games Played"
            value={String(stats.totalGames)}
            icon={<Gamepad2 size={14} color={palette.textMuted} />}
          />
          <SummaryCard
            label="Win Rate"
            value={toPercent(stats.winRate)}
            icon={<Percent size={14} color={palette.textMuted} />}
          />
          <SummaryCard
            label="Cash Won vs Spent"
            value={`${formatCurrency(stats.totalWinnings, currency)} / ${formatCurrency(stats.totalBuyIn, currency)}`}
            icon={<Wallet size={14} color={palette.textMuted} />}
          />
        </View>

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
          <BarChart data={monthly} />
        </View>

        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>
              Recent Sessions
            </Text>
          </View>
          {recentGames.length === 0 ? (
            <EmptyState
              title="No games logged yet"
              subtitle="Tap Log New Game to record your first bingo session and start tracking your luck."
            />
          ) : (
            <View style={{ gap: 10 }}>
              {recentGames.map((game) => (
                <GameListItem
                  key={game.id}
                  game={game}
                  onPress={() => navigation.navigate("GameDetail", { gameId: game.id })}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

