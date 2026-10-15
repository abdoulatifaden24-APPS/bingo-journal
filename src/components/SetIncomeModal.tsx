import React, { useState, useEffect } from "react";
import { View, Text, Modal, TextInput, Pressable, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { X, Check, DollarSign, PiggyBank, ShieldCheck, Sparkles, TrendingUp } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { MonthlyBudgetConfig } from "@/types";

interface SetIncomeModalProps {
  visible: boolean;
  onClose: () => void;
  config: MonthlyBudgetConfig;
  onSave: (config: Partial<MonthlyBudgetConfig>) => Promise<void>;
  totalBills: number;
}

export default function SetIncomeModal({
  visible,
  onClose,
  config,
  onSave,
  totalBills
}: SetIncomeModalProps) {
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);

  const [incomeStr, setIncomeStr] = useState(String(config.monthlyIncome || 3500));
  const [savingsPercent, setSavingsPercent] = useState(config.savingsGoalPercent || 20);
  const [bingoPercent, setBingoPercent] = useState(config.bingoBankrollPercent || 10);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setIncomeStr(String(config.monthlyIncome || 3500));
      setSavingsPercent(config.savingsGoalPercent || 20);
      setBingoPercent(config.bingoBankrollPercent || 10);
    }
  }, [visible, config]);

  const parsedIncome = parseFloat(incomeStr) || 0;
  const savingsBuffer = (parsedIncome * savingsPercent) / 100;
  const safeBankroll = Math.max(0, parsedIncome - totalBills - savingsBuffer);

  const handleSave = async () => {
    if (parsedIncome <= 0) {
      Alert.alert("Invalid Income", "Please enter a monthly income greater than 0.");
      return;
    }

    setSaving(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await onSave({
        monthlyIncome: parsedIncome,
        savingsGoalPercent: savingsPercent,
        bingoBankrollPercent: bingoPercent
      });
      onClose();
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to save income configuration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: palette.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            padding: 24,
            gap: 20,
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          {/* Header */}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 20, color: palette.textPrimary }}>
                Monthly Income & Budget Plan
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                Define your earnings & safe bingo play limits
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

          {/* Monthly Income Input */}
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
              Expected Monthly Income ({currency})
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: palette.surfaceAlt,
                borderRadius: 16,
                paddingHorizontal: 16,
                borderWidth: 1,
                borderColor: palette.border
              }}
            >
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 22, color: palette.accent, marginRight: 6 }}>
                {currency}
              </Text>
              <TextInput
                value={incomeStr}
                onChangeText={setIncomeStr}
                placeholder="4000.00"
                keyboardType="decimal-pad"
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

          {/* Savings Vault Goal Percentage */}
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                Savings / Emergency Vault Goal
              </Text>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: palette.accent }}>
                {savingsPercent}% ({currency}{savingsBuffer.toFixed(0)})
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {[10, 15, 20, 25, 30].map((pct) => {
                const isSelected = savingsPercent === pct;
                return (
                  <Pressable
                    key={pct}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSavingsPercent(pct);
                    }}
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
                        fontSize: 14,
                        color: isSelected ? "#0F0A18" : palette.textPrimary
                      }}
                    >
                      {pct}%
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Live Breakdown Card */}
          <View
            style={{
              backgroundColor: palette.surfaceAlt,
              borderRadius: 18,
              padding: 16,
              gap: 12,
              borderWidth: 1,
              borderColor: palette.border
            }}
          >
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
              Your Monthly Cashflow Rule:
            </Text>

            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, color: palette.textMuted }}>
                  Total Monthly Income:
                </Text>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.textPrimary }}>
                  {currency}{parsedIncome.toFixed(2)}
                </Text>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, color: palette.textMuted }}>
                  Fixed Bills (Rent, Truck, Water...):
                </Text>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: "#EF4444" }}>
                  - {currency}{totalBills.toFixed(2)}
                </Text>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, color: palette.textMuted }}>
                  Savings Vault ({savingsPercent}%):
                </Text>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: "#10B981" }}>
                  - {currency}{savingsBuffer.toFixed(2)}
                </Text>
              </View>

              <View style={{ height: 1, backgroundColor: palette.border, marginVertical: 2 }} />

              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Sparkles size={16} color="#FFB800" />
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: "#FFB800" }}>
                    Safe Bingo Bankroll:
                  </Text>
                </View>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: "#FFB800" }}>
                  {currency}{safeBankroll.toFixed(2)}
                </Text>
              </View>
            </View>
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
              {saving ? "Saving..." : "Save Budget Settings"}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
