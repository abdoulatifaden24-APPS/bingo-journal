import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert
} from "react-native";
import {
  X,
  Check,
  ShieldAlert,
  AlertTriangle,
  Bell,
  Sparkles,
  Wallet,
  TrendingDown,
  Info,
  CheckCircle2,
  Lock
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { MonthlyBudgetConfig, BudgetSummary } from "@/types";

interface BudgetPlannerModalProps {
  visible: boolean;
  onClose: () => void;
  config: MonthlyBudgetConfig;
  summary: BudgetSummary;
  onSave: (updates: Partial<MonthlyBudgetConfig>) => Promise<void>;
}

const PRESET_LIMITS = [200, 350, 500, 750, 1000];

export default function BudgetPlannerModal({
  visible,
  onClose,
  config,
  summary,
  onSave
}: BudgetPlannerModalProps) {
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);

  const initialLimit = config.monthlyBingoLimit && config.monthlyBingoLimit > 0
    ? config.monthlyBingoLimit
    : summary.safeBingoBankroll > 0
    ? Math.round(summary.safeBingoBankroll)
    : 400;

  const [limitStr, setLimitStr] = useState(String(initialLimit));
  const [alertsEnabled, setAlertsEnabled] = useState(config.budgetAlertsEnabled !== false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      const activeLim = config.monthlyBingoLimit && config.monthlyBingoLimit > 0
        ? config.monthlyBingoLimit
        : summary.safeBingoBankroll > 0
        ? Math.round(summary.safeBingoBankroll)
        : 400;
      setLimitStr(String(activeLim));
      setAlertsEnabled(config.budgetAlertsEnabled !== false);
    }
  }, [visible, config, summary.safeBingoBankroll]);

  const parsedLimit = parseFloat(limitStr) || 0;
  const spent = summary.actualBingoSpent;
  const percentUsed = parsedLimit > 0 ? Math.min(100, Math.round((spent / parsedLimit) * 100)) : 0;
  const rawPercent = parsedLimit > 0 ? (spent / parsedLimit) * 100 : 0;
  const remaining = Math.max(0, parsedLimit - spent);

  // Status computation
  const isOver100 = rawPercent >= 100;
  const isOver80 = rawPercent >= 80 && rawPercent < 100;

  const handleSelectPreset = (amount: number) => {
    Haptics.selectionAsync();
    setLimitStr(String(amount));
  };

  const handleSave = async () => {
    if (parsedLimit <= 0) {
      Alert.alert("Invalid Limit", "Please enter a monthly bingo spending limit greater than 0.");
      return;
    }

    setSaving(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await onSave({
        monthlyBingoLimit: parsedLimit,
        budgetAlertsEnabled: alertsEnabled,
        // Reset triggered flags if limit is raised above current spend
        hasTriggered80Alert: rawPercent >= 80,
        hasTriggered100Alert: rawPercent >= 100
      });
      onClose();
    } catch (err: any) {
      Alert.alert("Error Saving", err?.message || "Failed to update budget limit.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "flex-end" }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: palette.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            maxHeight: "92%",
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingHorizontal: 20,
              paddingVertical: 18,
              borderBottomWidth: 1,
              borderBottomColor: palette.border
            }}
          >
            <View>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 20, color: palette.textPrimary }}>
                Bankroll Budget Planner
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                Set monthly spending limits & trigger 80% / 100% warning alerts
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: palette.surfaceAlt,
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <X size={18} color={palette.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 40 }}>
            {/* Live Visual Warning Alert Banner */}
            {isOver100 ? (
              <View
                style={{
                  backgroundColor: "rgba(239, 68, 68, 0.15)",
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1.5,
                  borderColor: "#EF4444",
                  gap: 8
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <ShieldAlert size={20} color="#EF4444" />
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: "#EF4444" }}>
                    CRITICAL: Monthly Limit Reached (100%)
                  </Text>
                </View>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textPrimary, lineHeight: 18 }}>
                  You have spent {currency}{spent.toFixed(2)} of your {currency}{parsedLimit.toFixed(2)} limit.
                  Your fixed bills and rent are protected—lock down further buy-ins until next month!
                </Text>
              </View>
            ) : isOver80 ? (
              <View
                style={{
                  backgroundColor: "rgba(245, 158, 11, 0.15)",
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1.5,
                  borderColor: "#F59E0B",
                  gap: 8
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <AlertTriangle size={20} color="#F59E0B" />
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: "#F59E0B" }}>
                    WARNING: 80% Budget Alert Triggered
                  </Text>
                </View>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textPrimary, lineHeight: 18 }}>
                  You have spent {currency}{spent.toFixed(2)} ({rawPercent.toFixed(0)}% of limit).
                  Only {currency}{remaining.toFixed(2)} remaining for this month's sessions.
                </Text>
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: "rgba(16, 185, 129, 0.12)",
                  borderRadius: 16,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: "rgba(16, 185, 129, 0.3)",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10
                }}
              >
                <CheckCircle2 size={18} color="#10B981" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: "#10B981" }}>
                    Bankroll Health: Normal & Safe
                  </Text>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                    Spent {currency}{spent.toFixed(2)} of {currency}{parsedLimit.toFixed(2)} ({rawPercent.toFixed(0)}% used)
                  </Text>
                </View>
              </View>
            )}

            {/* Monthly Limit Input */}
            <View style={{ gap: 8 }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                Monthly Bingo Spending Limit ({currency}) *
              </Text>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  borderWidth: 1,
                  borderColor: isOver100 ? "#EF4444" : isOver80 ? "#F59E0B" : palette.border
                }}
              >
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 22, color: palette.accent, marginRight: 6 }}>
                  {currency}
                </Text>
                <TextInput
                  value={limitStr}
                  onChangeText={setLimitStr}
                  keyboardType="decimal-pad"
                  placeholder="400.00"
                  placeholderTextColor={palette.textMuted}
                  style={{
                    flex: 1,
                    paddingVertical: 14,
                    fontSize: 20,
                    fontFamily: "Baloo2_700Bold",
                    color: palette.textPrimary
                  }}
                />
              </View>
            </View>

            {/* Quick Preset Buttons */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                QUICK PRESETS:
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {PRESET_LIMITS.map((amt) => {
                  const isSelected = parsedLimit === amt;
                  return (
                    <Pressable
                      key={amt}
                      onPress={() => handleSelectPreset(amt)}
                      style={{
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: 12,
                        backgroundColor: isSelected ? palette.accent : palette.surfaceAlt,
                        alignItems: "center",
                        borderWidth: 1,
                        borderColor: isSelected ? palette.accent : palette.border
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "Baloo2_700Bold",
                          fontSize: 13,
                          color: isSelected ? "#0F0A18" : palette.textPrimary
                        }}
                      >
                        {currency}{amt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Current Expenditure Progress Bar & Breakdown */}
            <View
              style={{
                backgroundColor: palette.surfaceAlt,
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 12
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
                  Expenditure vs Limit
                </Text>
                <Text
                  style={{
                    fontFamily: "Baloo2_700Bold",
                    fontSize: 14,
                    color: isOver100 ? "#EF4444" : isOver80 ? "#F59E0B" : palette.accent
                  }}
                >
                  {rawPercent.toFixed(1)}% Used
                </Text>
              </View>

              {/* Progress Track */}
              <View
                style={{
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: "rgba(255,255,255,0.08)",
                  overflow: "hidden"
                }}
              >
                <View
                  style={{
                    height: "100%",
                    width: `${percentUsed}%`,
                    backgroundColor: isOver100 ? "#EF4444" : isOver80 ? "#F59E0B" : palette.success,
                    borderRadius: 5
                  }}
                />
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                    Actual Spent This Month
                  </Text>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: palette.textPrimary }}>
                    {currency}{spent.toFixed(2)}
                  </Text>
                </View>

                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                    Remaining Safe Allowance
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Baloo2_700Bold",
                      fontSize: 15,
                      color: remaining > 0 ? palette.success : "#EF4444"
                    }}
                  >
                    {currency}{remaining.toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Smart 80% & 100% Notification Alert Toggle */}
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setAlertsEnabled(!alertsEnabled);
              }}
              style={{
                backgroundColor: palette.surfaceAlt,
                borderRadius: 16,
                padding: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderWidth: 1,
                borderColor: palette.border
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, paddingRight: 10 }}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: alertsEnabled ? "rgba(245, 158, 11, 0.15)" : palette.surface,
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Bell size={18} color={alertsEnabled ? "#F59E0B" : palette.textMuted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
                    Automated Bankroll Push Alerts
                  </Text>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                    Notify me when reaching 80% warning and 100% hard limit
                  </Text>
                </View>
              </View>

              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: alertsEnabled ? palette.accent : "transparent",
                  borderWidth: 2,
                  borderColor: alertsEnabled ? palette.accent : palette.textMuted,
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                {alertsEnabled && <Check size={14} color="#0F0A18" strokeWidth={3} />}
              </View>
            </Pressable>

            {/* Per-Session Recommended Pace Guide */}
            <View
              style={{
                backgroundColor: palette.surfaceAlt,
                borderRadius: 16,
                padding: 14,
                gap: 8,
                borderWidth: 1,
                borderColor: palette.border
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Sparkles size={14} color={palette.accent} />
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.textPrimary }}>
                  Safe Per-Session Buy-In Limits:
                </Text>
              </View>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted, lineHeight: 18 }}>
                • 1 Session / Week (4 sessions): <Text style={{ fontFamily: "Baloo2_700Bold", color: palette.textPrimary }}>{currency}{(parsedLimit / 4).toFixed(0)}</Text> max buy-in{"\n"}
                • 2 Sessions / Week (8 sessions): <Text style={{ fontFamily: "Baloo2_700Bold", color: palette.textPrimary }}>{currency}{(parsedLimit / 8).toFixed(0)}</Text> max buy-in
              </Text>
            </View>

            {/* Save Button */}
            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={{
                backgroundColor: palette.accent,
                borderRadius: 16,
                paddingVertical: 14,
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                gap: 8
              }}
            >
              <Check size={18} color="#0F0A18" strokeWidth={3} />
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: "#0F0A18" }}>
                {saving ? "Saving Limit..." : "Save Bankroll Spending Limit"}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
