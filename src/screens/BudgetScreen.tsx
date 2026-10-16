import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  Alert
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Wallet,
  FileSpreadsheet,
  CalendarDays,
  Plus,
  TrendingUp,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  Receipt,
  Settings2,
  Home,
  Truck,
  Droplets,
  Zap,
  Shield,
  Smartphone,
  ShieldAlert,
  Bell
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useGameStore } from "@/store/useGameStore";
import { useBudgetStore, getBillsForMonth, computeBudgetSummary } from "@/store/useBudgetStore";
import { exportBillsToExcel } from "@/utils/billExport";
import { BillItem, NewBillItem } from "@/types";

import BillsExcelTable from "@/components/BillsExcelTable";
import BillsCalendarView from "@/components/BillsCalendarView";
import AddBillModal from "@/components/AddBillModal";
import SetIncomeModal from "@/components/SetIncomeModal";
import BudgetPlannerModal from "@/components/BudgetPlannerModal";

export default function BudgetScreen() {
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);

  // Budget store state
  const bills = useBudgetStore((s) => s.bills);
  const config = useBudgetStore((s) => s.config);
  const isLoading = useBudgetStore((s) => s.isLoading);
  const activeView = useBudgetStore((s) => s.activeView);
  const searchQuery = useBudgetStore((s) => s.searchQuery);
  const statusFilter = useBudgetStore((s) => s.statusFilter);
  const categoryFilter = useBudgetStore((s) => s.categoryFilter);
  const selectedDate = useBudgetStore((s) => s.selectedDate);
  const year = useBudgetStore((s) => s.year);
  const month = useBudgetStore((s) => s.month);

  // Actions
  const loadBudget = useBudgetStore((s) => s.loadBudget);
  const addBill = useBudgetStore((s) => s.addBill);
  const editBill = useBudgetStore((s) => s.editBill);
  const removeBill = useBudgetStore((s) => s.removeBill);
  const togglePaid = useBudgetStore((s) => s.togglePaid);
  const updateConfig = useBudgetStore((s) => s.updateConfig);
  const setActiveView = useBudgetStore((s) => s.setActiveView);
  const setSearchQuery = useBudgetStore((s) => s.setSearchQuery);
  const setStatusFilter = useBudgetStore((s) => s.setStatusFilter);
  const setCategoryFilter = useBudgetStore((s) => s.setCategoryFilter);
  const setSelectedDate = useBudgetStore((s) => s.setSelectedDate);
  const prevMonth = useBudgetStore((s) => s.prevMonth);
  const nextMonth = useBudgetStore((s) => s.nextMonth);

  // Bingo games for actual spend comparison
  const games = useGameStore((s) => s.games);

  // Local state for modals
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [incomeModalVisible, setIncomeModalVisible] = useState(false);
  const [plannerModalVisible, setPlannerModalVisible] = useState(false);
  const [editingBill, setEditingBill] = useState<BillItem | null>(null);
  const [defaultDateForModal, setDefaultDateForModal] = useState<string | undefined>(undefined);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadBudget();
  }, [loadBudget]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadBudget();
    setRefreshing(false);
  }, [loadBudget]);

  // Month label
  const monthDate = new Date(year, month, 1);
  const monthLabel = monthDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  // Filter bills for currently selected month
  const monthBills = useMemo(() => getBillsForMonth(bills, year, month), [bills, year, month]);

  // Actual bingo spend for current month
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const actualBingoSpent = useMemo(() => {
    return games
      .filter((g) => g.dateTime.startsWith(monthPrefix))
      .reduce((sum, g) => sum + g.buyIn, 0);
  }, [games, monthPrefix]);

  // Budget calculations
  const summary = useMemo(() => {
    return computeBudgetSummary(monthBills, config, actualBingoSpent);
  }, [monthBills, config, actualBingoSpent]);

  // Export to Excel handler
  const handleExportExcel = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      await exportBillsToExcel(monthBills, config, monthLabel, currency);
    } catch (err: any) {
      Alert.alert("Export Error", err?.message || "Failed to export spreadsheet.");
    }
  };

  // Quick template trigger
  const openWithTemplate = (title: string, category: any, defaultAmount: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setEditingBill(null);
    setDefaultDateForModal(`${monthPrefix}-01`);
    setAddModalVisible(true);
  };

  const handleEditBill = (bill: BillItem) => {
    setEditingBill(bill);
    setAddModalVisible(true);
  };

  const handleAddNewBill = () => {
    setEditingBill(null);
    setDefaultDateForModal(selectedDate);
    setAddModalVisible(true);
  };

  const handleAddNewForDate = (date: string) => {
    setEditingBill(null);
    setDefaultDateForModal(date);
    setAddModalVisible(true);
  };

  // Percent of safe bankroll used
  const bankrollUsedPercent =
    summary.safeBingoBankroll > 0
      ? Math.min(100, Math.round((summary.actualBingoSpent / summary.safeBingoBankroll) * 100))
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
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: palette.border
        }}
      >
        <View>
          <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 24, color: palette.textPrimary }}>
            Budget & <Text style={{ color: palette.accent }}>Bills</Text>
          </Text>
          <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
            Keep rent & truck safe • Play bingo with clarity
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {/* Income Settings Button */}
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setIncomeModalVisible(true);
            }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              backgroundColor: palette.surface,
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: palette.border
            }}
          >
            <Settings2 size={14} color={palette.accent} />
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 12, color: palette.textPrimary }}>
              {currency}{config.monthlyIncome.toLocaleString()}
            </Text>
          </Pressable>

          {/* Export to Excel Button */}
          <Pressable
            onPress={handleExportExcel}
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              backgroundColor: "#107C41", // Excel green
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <FileSpreadsheet size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 18, gap: 18, paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={refreshing || isLoading} onRefresh={onRefresh} tintColor={palette.accent} />}
      >
        {/* Month Selector Bar */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: palette.surface,
            borderRadius: 16,
            paddingVertical: 8,
            paddingHorizontal: 14,
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              prevMonth();
            }}
            hitSlop={10}
            style={{ padding: 6, borderRadius: 10, backgroundColor: palette.surfaceAlt }}
          >
            <ChevronLeft size={18} color={palette.textSecondary} />
          </Pressable>

          <View style={{ alignItems: "center" }}>
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 17, color: palette.textPrimary }}>
              {monthLabel}
            </Text>
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
              {monthBills.length} Bills Total • {summary.unpaidBills > 0 ? `${currency}${summary.unpaidBills.toFixed(0)} Pending` : "All Paid! 🎉"}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              nextMonth();
            }}
            hitSlop={10}
            style={{ padding: 6, borderRadius: 10, backgroundColor: palette.surfaceAlt }}
          >
            <ChevronRight size={18} color={palette.textSecondary} />
          </Pressable>
        </View>

        {/* Visual 80% / 100% Budget Warning Alert Banners */}
        {summary.budgetStatus === "critical_100" && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              setPlannerModalVisible(true);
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
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: "#EF4444" }}>
                CRITICAL LIMIT REACHED (100%)
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textPrimary }}>
                Spent {currency}{summary.actualBingoSpent.toFixed(0)} of {currency}{summary.monthlyBingoLimit.toFixed(0)} limit. Tap to adjust limit or lock bankroll.
              </Text>
            </View>
            <ChevronRight size={18} color="#EF4444" />
          </Pressable>
        )}

        {summary.budgetStatus === "warning_80" && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setPlannerModalVisible(true);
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
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: "#F59E0B" }}>
                80% BUDGET ALERT TRIGGERED
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textPrimary }}>
                {summary.budgetPercentUsed}% used ({currency}{summary.actualBingoSpent.toFixed(0)}). Only {currency}{summary.budgetRemaining.toFixed(0)} safe funds remaining.
              </Text>
            </View>
            <ChevronRight size={18} color="#F59E0B" />
          </Pressable>
        )}

        {/* 4 Financial KPI Summary Cards */}
        <View style={{ gap: 10 }}>
          {/* Top Row: Monthly Income & Total Bills */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            {/* Monthly Income Card */}
            <Pressable
              onPress={() => setIncomeModalVisible(true)}
              style={{
                flex: 1,
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 6
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  MONTHLY INCOME
                </Text>
                <Wallet size={14} color="#10B981" />
              </View>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 20, color: "#10B981" }}>
                {currency}{summary.monthlyIncome.toFixed(2)}
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                Tap to edit income & goal
              </Text>
            </Pressable>

            {/* Total Bills Card */}
            <View
              style={{
                flex: 1,
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 6
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  FIXED BILLS
                </Text>
                <Receipt size={14} color="#EF4444" />
              </View>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 20, color: "#EF4444" }}>
                {currency}{summary.totalBills.toFixed(2)}
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                Paid: {currency}{summary.paidBills.toFixed(0)} • Due: {currency}{summary.unpaidBills.toFixed(0)}
              </Text>
            </View>
          </View>

          {/* Bottom Row: Safe Bingo Bankroll & Savings Vault */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            {/* Safe Bingo Bankroll Card (Hero KPI!) */}
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setPlannerModalVisible(true);
              }}
              style={{
                flex: 1,
                backgroundColor: "rgba(255, 184, 0, 0.08)",
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: "rgba(255, 184, 0, 0.35)",
                gap: 6
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Sparkles size={13} color="#FFB800" />
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: "#FFB800" }}>
                    SAFE BINGO BANKROLL
                  </Text>
                </View>
                <Settings2 size={13} color="#FFB800" />
              </View>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 20, color: "#FFB800" }}>
                {currency}{summary.safeBingoBankroll.toFixed(2)}
              </Text>
              <View style={{ gap: 4 }}>
                <View
                  style={{
                    height: 5,
                    borderRadius: 2.5,
                    backgroundColor: "rgba(255, 184, 0, 0.2)",
                    overflow: "hidden"
                  }}
                >
                  <View
                    style={{
                      height: "100%",
                      width: `${bankrollUsedPercent}%`,
                      backgroundColor: bankrollUsedPercent > 90 ? "#EF4444" : "#FFB800"
                    }}
                  />
                </View>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  Spent: {currency}{summary.actualBingoSpent.toFixed(0)} ({bankrollUsedPercent}% of safe limit) • Tap to plan
                </Text>
              </View>
            </Pressable>

            {/* Savings Vault Card */}
            <View
              style={{
                flex: 1,
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 6
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  SAVINGS VAULT ({config.savingsGoalPercent}%)
                </Text>
                <PiggyBank size={14} color="#06B6D4" />
              </View>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 20, color: "#06B6D4" }}>
                {currency}{summary.savingsBuffer.toFixed(2)}
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                Protected emergency cushion
              </Text>
            </View>
          </View>
        </View>

        {/* View Switcher: Excel Spreadsheet vs Calendar Grid */}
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
              Haptics.selectionAsync().catch(() => {});
              setActiveView("excel");
            }}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: activeView === "excel" ? palette.accent : "transparent"
            }}
          >
            <FileSpreadsheet size={16} color={activeView === "excel" ? "#0F0A18" : palette.textSecondary} />
            <Text
              style={{
                fontFamily: "Baloo2_700Bold",
                fontSize: 13,
                color: activeView === "excel" ? "#0F0A18" : palette.textSecondary
              }}
            >
              Excel Sheet View
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setActiveView("calendar");
            }}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: activeView === "calendar" ? palette.accent : "transparent"
            }}
          >
            <CalendarDays size={16} color={activeView === "calendar" ? "#0F0A18" : palette.textSecondary} />
            <Text
              style={{
                fontFamily: "Baloo2_700Bold",
                fontSize: 13,
                color: activeView === "calendar" ? "#0F0A18" : palette.textSecondary
              }}
            >
              Due Calendar View
            </Text>
          </Pressable>
        </View>

        {/* 1-Tap Fast Bill Template Chips */}
        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
            QUICK ADD EXPENSE (1-TAP):
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {[
              { title: "+ Rent", icon: Home, cat: "housing", amt: 1200 },
              { title: "+ Truck Payment", icon: Truck, cat: "vehicle", amt: 450 },
              { title: "+ Water", icon: Droplets, cat: "utilities", amt: 85 },
              { title: "+ Electric", icon: Zap, cat: "utilities", amt: 130 },
              { title: "+ Insurance", icon: Shield, cat: "insurance", amt: 140 },
              { title: "+ Phone", icon: Smartphone, cat: "phone", amt: 90 },
              { title: "+ Custom Bill", icon: Plus, cat: "other", amt: 50 }
            ].map((btn) => {
              const IconComp = btn.icon;
              return (
                <Pressable
                  key={btn.title}
                  onPress={() => openWithTemplate(btn.title.replace("+ ", ""), btn.cat, btn.amt)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderRadius: 16,
                    backgroundColor: palette.surface,
                    borderWidth: 1,
                    borderColor: palette.border
                  }}
                >
                  <IconComp size={14} color={palette.accent} />
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textPrimary }}>
                    {btn.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Main View: Excel Spreadsheet Table OR Due Calendar */}
        {activeView === "excel" ? (
          <BillsExcelTable
            bills={monthBills}
            currency={currency}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            onTogglePaid={togglePaid}
            onEditBill={handleEditBill}
            onDeleteBill={removeBill}
            onExportExcel={handleExportExcel}
            onAddNewBill={handleAddNewBill}
          />
        ) : (
          <BillsCalendarView
            year={year}
            month={month}
            bills={monthBills}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={prevMonth}
            onNextMonth={nextMonth}
            onTogglePaid={togglePaid}
            onEditBill={handleEditBill}
            onAddNewBillForDate={handleAddNewForDate}
            currency={currency}
          />
        )}

        {/* Responsible Bingo Play Banner */}
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: palette.border,
            gap: 8
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={18} color="#10B981" />
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
              The 3 Golden Rules of Bankroll
            </Text>
          </View>
          <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted, lineHeight: 18 }}>
            1. Never play with money reserved for rent, truck, or utilities.{"\n"}
            2. Lock 50% of any bingo jackpot directly into your savings vault.{"\n"}
            3. Journal every game session to stay in complete control of your financial luck.
          </Text>
        </View>
      </ScrollView>

      {/* Floating Add New Bill Primary Button */}
      <View
        style={{
          position: "absolute",
          bottom: 16,
          left: 20,
          right: 20
        }}
      >
        <Pressable
          onPress={handleAddNewBill}
          style={{
            backgroundColor: palette.accent,
            borderRadius: 18,
            paddingVertical: 14,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            shadowColor: palette.accent,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.35,
            shadowRadius: 10,
            elevation: 6
          }}
        >
          <Plus size={20} color="#0F0A18" strokeWidth={2.5} />
          <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: "#0F0A18" }}>
            Add Bill or Expense
          </Text>
        </Pressable>
      </View>

      {/* Add / Edit Bill Modal */}
      <AddBillModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onSave={async (newBill) => {
          await addBill(newBill);
        }}
        onEdit={async (id, updates) => {
          await editBill(id, updates);
        }}
        onDelete={async (id) => {
          await removeBill(id);
        }}
        initialBill={editingBill}
        defaultDate={defaultDateForModal}
      />

      {/* Set Monthly Income & Goal Modal */}
      <SetIncomeModal
        visible={incomeModalVisible}
        onClose={() => setIncomeModalVisible(false)}
        config={config}
        onSave={async (updates) => {
          await updateConfig(updates);
        }}
        totalBills={summary.totalBills}
      />

      {/* Bankroll Budget Planner Modal */}
      <BudgetPlannerModal
        visible={plannerModalVisible}
        onClose={() => setPlannerModalVisible(false)}
        config={config}
        summary={summary}
        onSave={async (updates) => {
          await updateConfig(updates);
        }}
      />
    </SafeAreaView>
  );
}
