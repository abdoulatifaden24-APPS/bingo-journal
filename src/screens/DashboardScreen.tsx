import React, { useMemo, useState, useEffect } from "react";
import { View, Text, ScrollView, RefreshControl, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Plus, TrendingUp, Gamepad2, Percent, Wallet, WalletCards, ArrowRight, Sparkles, Crown, Scan, Camera, ShieldAlert, AlertTriangle } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useSyncStore } from "@/store/useSyncStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useBudgetStore, getBillsForMonth, computeBudgetSummary } from "@/store/useBudgetStore";
import { RootStackParamList } from "@/navigation/types";
import SummaryCard from "@/components/SummaryCard";
import GameListItem from "@/components/GameListItem";
import EmptyState from "@/components/EmptyState";
import PrimaryButton from "@/components/PrimaryButton";
import BarChart from "@/components/BarChart";
import SyncStatusBadge from "@/components/SyncStatusBadge";
import AnimatedGradientHeader from "@/components/AnimatedGradientHeader";
import DashboardAchievementWidget from "@/components/DashboardAchievementWidget";
import AchievementUnlockedModal from "@/components/AchievementUnlockedModal";
import BingoCardScannerModal from "@/components/BingoCardScannerModal";
import BudgetPlannerModal from "@/components/BudgetPlannerModal";
import { useAchievementStore } from "@/store/useAchievementStore";
import AIAssistantModal, {
  LuckyAIFloatingButton,
  LuckyAIHeaderButton
} from "@/components/AIAssistantModal";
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

  const showOnboardingPaywall = useAuthStore((s) => s.showOnboardingPaywall);
  const isPro = useAuthStore((s) => s.isPro);

  useEffect(() => {
    if (showOnboardingPaywall) {
      navigation.navigate("Paywall");
    }
  }, [showOnboardingPaywall, navigation]);

  const [aiModalVisible, setAiModalVisible] = useState(false);
  const [scannerModalVisible, setScannerModalVisible] = useState(false);
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);
  const newlyUnlockedModalAchievement = useAchievementStore(
    (s) => s.newlyUnlockedModalAchievement
  );
  const dismissUnlockCelebration = useAchievementStore(
    (s) => s.dismissUnlockCelebration
  );

  const budgetBills = useBudgetStore((s) => s.bills);
  const budgetConfig = useBudgetStore((s) => s.config);
  const loadBudget = useBudgetStore((s) => s.loadBudget);

  const stats = useMemo(() => computeDashboardStats(games), [games]);
  const monthly = useMemo(() => computeMonthlySummary(games, 6), [games]);
  const recentGames = useMemo(() => games.slice(0, 5), [games]);

  const now = new Date();
  const currentMonthBills = useMemo(
    () => getBillsForMonth(budgetBills, now.getFullYear(), now.getMonth()),
    [budgetBills]
  );
  const currentMonthSpend = useMemo(() => {
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return games
      .filter((g) => g.dateTime.startsWith(monthPrefix))
      .reduce((sum, g) => sum + g.buyIn, 0);
  }, [games]);
  const budgetSummary = useMemo(
    () => computeBudgetSummary(currentMonthBills, budgetConfig, currentMonthSpend),
    [currentMonthBills, budgetConfig, currentMonthSpend]
  );

  const handleRefresh = async () => {
    await Promise.all([refreshGames(), loadBudget()]);
    if (useSyncStore.getState().isOnline) {
      await triggerSync();
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <AnimatedGradientHeader
        leftElement={
          <View style={{ flex: 1, justifyContent: "center" }}>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 13, marginBottom: 2 }}>
              Welcome back
            </Text>
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{
                fontFamily: "Baloo2_700Bold",
                fontSize: 24,
                letterSpacing: 0.2
              }}
            >
              <Text style={{ color: palette.textPrimary }}>My </Text>
              <Text style={{ color: "#FFB800" }}>Lucky </Text>
              <Text style={{ color: palette.accent }}>BINGO</Text>
            </Text>
          </View>
        }
        rightElement={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                navigation.navigate("Paywall");
              }}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "rgba(255, 184, 0, 0.15)",
                borderWidth: 1.5,
                borderColor: "#FFB800",
                alignItems: "center",
                justifyContent: "center"
              }}
              accessibilityLabel="Lucky VIP Club"
            >
              <Crown size={18} color="#FFB800" />
            </Pressable>
            <LuckyAIHeaderButton compact onPress={() => setAiModalVisible(true)} />
            <SyncStatusBadge showLabel={false} size="md" />
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={isLoading || isSyncing}
            onRefresh={handleRefresh}
            tintColor={palette.accent}
          />
        }
      >
        {/* Action Row: Log Game + Scan Paper Card */}
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1.25 }}>
            <PrimaryButton
              label="Log New Game"
              icon={<Plus size={18} color="#0F0A18" />}
              onPress={() => navigation.navigate("LogGame", undefined)}
            />
          </View>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              if (!isPro) {
                navigation.navigate("Paywall");
              } else {
                setScannerModalVisible(true);
              }
            }}
            style={{
              flex: 1,
              backgroundColor: palette.surface,
              borderRadius: 16,
              paddingHorizontal: 12,
              paddingVertical: 14,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 6,
              borderWidth: 1.5,
              borderColor: palette.accent,
              position: "relative"
            }}
          >
            <Scan size={18} color={palette.accent} />
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
              Scan Card
            </Text>
            {!isPro && (
              <View
                style={{
                  position: "absolute",
                  top: -8,
                  right: -4,
                  backgroundColor: "#FFB800",
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 8,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 2,
                  shadowColor: "#FFB800",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.4,
                  shadowRadius: 4,
                  elevation: 3
                }}
              >
                <Crown size={10} color="#0A0512" />
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 9, color: "#0A0512" }}>
                  VIP
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* 80% / 100% Visual Bankroll Alert Banners */}
        {budgetSummary.budgetStatus === "critical_100" && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              setBudgetModalVisible(true);
            }}
            style={{
              backgroundColor: "rgba(239, 68, 68, 0.15)",
              borderRadius: 16,
              padding: 14,
              borderWidth: 1.5,
              borderColor: "#EF4444",
              flexDirection: "row",
              alignItems: "center",
              gap: 10
            }}
          >
            <ShieldAlert size={22} color="#EF4444" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: "#EF4444" }}>
                CRITICAL LIMIT REACHED (100%)
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textPrimary }}>
                Spent {currency}{budgetSummary.actualBingoSpent.toFixed(0)} of {currency}{budgetSummary.monthlyBingoLimit.toFixed(0)} limit. Tap to view bankroll planner.
              </Text>
            </View>
            <ArrowRight size={16} color="#EF4444" />
          </Pressable>
        )}

        {budgetSummary.budgetStatus === "warning_80" && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setBudgetModalVisible(true);
            }}
            style={{
              backgroundColor: "rgba(245, 158, 11, 0.15)",
              borderRadius: 16,
              padding: 14,
              borderWidth: 1.5,
              borderColor: "#F59E0B",
              flexDirection: "row",
              alignItems: "center",
              gap: 10
            }}
          >
            <AlertTriangle size={22} color="#F59E0B" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: "#F59E0B" }}>
                80% BANKROLL ALERT TRIGGERED
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textPrimary }}>
                {budgetSummary.budgetPercentUsed}% spent ({currency}{budgetSummary.actualBingoSpent.toFixed(0)}). Only {currency}{budgetSummary.budgetRemaining.toFixed(0)} remaining.
              </Text>
            </View>
            <ArrowRight size={16} color="#F59E0B" />
          </Pressable>
        )}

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

        {/* Budget & Bankroll Quick Glance Widget */}
        <Pressable
          onPress={() => navigation.navigate("Budget" as any)}
          style={{
            backgroundColor: palette.surface,
            borderRadius: 20,
            padding: 16,
            borderWidth: 1,
            borderColor: palette.border,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between"
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: "rgba(255, 184, 0, 0.15)",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <WalletCards size={22} color="#FFB800" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: palette.textPrimary }}>
                  Safe Bingo Bankroll
                </Text>
                <View
                  style={{
                    backgroundColor: "rgba(16, 185, 129, 0.15)",
                    paddingHorizontal: 6,
                    paddingVertical: 1,
                    borderRadius: 6
                  }}
                >
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: "#10B981" }}>
                    BUDGET
                  </Text>
                </View>
              </View>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                Safe to play: {currency}{budgetSummary.safeBingoBankroll.toFixed(0)} • {budgetSummary.unpaidBills > 0 ? `${currency}${budgetSummary.unpaidBills.toFixed(0)} bills pending` : "All bills paid"}
              </Text>
            </View>
          </View>
          <ArrowRight size={18} color={palette.textMuted} />
        </Pressable>

        {/* Player Level & Milestones Widget */}
        <DashboardAchievementWidget />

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

      {/* Lucky AI Floating Action Button — overlays above tab bar */}
      <LuckyAIFloatingButton onPress={() => setAiModalVisible(true)} />

      {/* Lucky AI Full-Screen Chat Modal */}
      <AIAssistantModal
        visible={aiModalVisible}
        onClose={() => setAiModalVisible(false)}
      />

      {/* Achievement Unlocked Modal */}
      {Boolean(newlyUnlockedModalAchievement) && (
        <AchievementUnlockedModal
          visible={Boolean(newlyUnlockedModalAchievement)}
          achievement={newlyUnlockedModalAchievement}
          onClose={dismissUnlockCelebration}
        />
      )}

      {/* Bingo Card OCR Scanner Modal */}
      <BingoCardScannerModal
        visible={scannerModalVisible}
        onClose={() => setScannerModalVisible(false)}
      />

      {/* Bankroll Budget Planner Modal */}
      <BudgetPlannerModal
        visible={budgetModalVisible}
        onClose={() => setBudgetModalVisible(false)}
        config={budgetConfig}
        summary={budgetSummary}
        onSave={async (updates) => {
          await useBudgetStore.getState().updateConfig(updates);
        }}
      />
    </SafeAreaView>
  );
}

