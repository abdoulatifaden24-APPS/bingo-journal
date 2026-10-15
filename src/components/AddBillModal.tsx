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
  Calendar,
  DollarSign,
  Tag,
  Repeat,
  Bell,
  Trash2,
  Home,
  Truck,
  Droplets,
  Zap,
  Shield,
  Smartphone,
  ShoppingCart,
  CreditCard,
  Plus
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { BillCategory, BillFrequency, BillItem, NewBillItem } from "@/types";

interface AddBillModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (bill: NewBillItem) => Promise<void>;
  onEdit?: (id: string, updates: Partial<BillItem>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  initialBill?: BillItem | null;
  defaultDate?: string; // YYYY-MM-DD
}

interface QuickTemplate {
  title: string;
  category: BillCategory;
  defaultAmount: number;
  icon: any;
  color: string;
}

const TEMPLATES: QuickTemplate[] = [
  { title: "Rent / Mortgage", category: "housing", defaultAmount: 1200, icon: Home, color: "#3B82F6" },
  { title: "Truck Payment", category: "vehicle", defaultAmount: 450, icon: Truck, color: "#F59E0B" },
  { title: "Water & Sewer", category: "utilities", defaultAmount: 85, icon: Droplets, color: "#06B6D4" },
  { title: "Electric / Power", category: "utilities", defaultAmount: 130, icon: Zap, color: "#EAB308" },
  { title: "Auto Insurance", category: "insurance", defaultAmount: 140, icon: Shield, color: "#10B981" },
  { title: "Phone & Internet", category: "phone", defaultAmount: 90, icon: Smartphone, color: "#8B5CF6" },
  { title: "Groceries", category: "groceries", defaultAmount: 350, icon: ShoppingCart, color: "#EC4899" },
  { title: "Credit Card", category: "credit", defaultAmount: 150, icon: CreditCard, color: "#EF4444" }
];

const CATEGORIES: { id: BillCategory; label: string; icon: any; color: string }[] = [
  { id: "housing", label: "Housing", icon: Home, color: "#3B82F6" },
  { id: "vehicle", label: "Vehicle", icon: Truck, color: "#F59E0B" },
  { id: "utilities", label: "Utilities", icon: Droplets, color: "#06B6D4" },
  { id: "insurance", label: "Insurance", icon: Shield, color: "#10B981" },
  { id: "phone", label: "Phone/Net", icon: Smartphone, color: "#8B5CF6" },
  { id: "groceries", label: "Groceries", icon: ShoppingCart, color: "#EC4899" },
  { id: "credit", label: "Credit/Loan", icon: CreditCard, color: "#EF4444" },
  { id: "other", label: "Other", icon: Tag, color: "#9CA3AF" }
];

const FREQUENCIES: { id: BillFrequency; label: string }[] = [
  { id: "monthly", label: "Monthly" },
  { id: "biweekly", label: "Bi-Weekly" },
  { id: "weekly", label: "Weekly" },
  { id: "once", label: "One-Time" }
];

export default function AddBillModal({
  visible,
  onClose,
  onSave,
  onEdit,
  onDelete,
  initialBill,
  defaultDate
}: AddBillModalProps) {
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [category, setCategory] = useState<BillCategory>("housing");
  const [frequency, setFrequency] = useState<BillFrequency>("monthly");
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [notes, setNotes] = useState("");
  const [isPaid, setIsPaid] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      if (initialBill) {
        setTitle(initialBill.title);
        setAmount(String(initialBill.amount));
        setDueDate(initialBill.dueDate);
        setCategory(initialBill.category);
        setFrequency(initialBill.frequency);
        setReminderEnabled(initialBill.reminderEnabled);
        setNotes(initialBill.notes || "");
        setIsPaid(initialBill.isPaid);
      } else {
        const todayStr = defaultDate || new Date().toISOString().split("T")[0];
        setTitle("");
        setAmount("");
        setDueDate(todayStr);
        setCategory("housing");
        setFrequency("monthly");
        setReminderEnabled(true);
        setNotes("");
        setIsPaid(false);
      }
    }
  }, [visible, initialBill, defaultDate]);

  const applyTemplate = (tmpl: QuickTemplate) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setTitle(tmpl.title);
    setCategory(tmpl.category);
    if (!amount) {
      setAmount(String(tmpl.defaultAmount));
    }
  };

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      Alert.alert("Missing Name", "Please enter a bill or expense name (e.g. Rent, Truck payment, Water).");
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid bill amount greater than 0.");
      return;
    }

    if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      Alert.alert("Invalid Due Date", "Please enter due date in format YYYY-MM-DD (e.g. 2026-10-15).");
      return;
    }

    setSaving(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (initialBill && onEdit) {
        await onEdit(initialBill.id, {
          title: trimmedTitle,
          amount: numAmount,
          dueDate,
          category,
          frequency,
          reminderEnabled,
          notes,
          isPaid,
          paidDate: isPaid ? (initialBill.paidDate || new Date().toISOString().split("T")[0]) : null
        });
      } else {
        await onSave({
          title: trimmedTitle,
          amount: numAmount,
          dueDate,
          category,
          frequency,
          reminderEnabled,
          notes,
          isPaid,
          paidDate: isPaid ? new Date().toISOString().split("T")[0] : null
        });
      }
      onClose();
    } catch (err: any) {
      Alert.alert("Error Saving", err?.message || "Failed to save bill.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!initialBill || !onDelete) return;
    Alert.alert(
      "Delete Bill",
      `Are you sure you want to remove "${initialBill.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
            await onDelete(initialBill.id);
            onClose();
          }
        }
      ]
    );
  };

  // Day picker quick buttons for the selected month
  const currentDueDay = parseInt(dueDate.split("-")[2] || "1", 10);
  const currentYearMonth = dueDate.slice(0, 7) || new Date().toISOString().slice(0, 7);

  const selectDay = (day: number) => {
    Haptics.selectionAsync().catch(() => {});
    const padDay = String(day).padStart(2, "0");
    setDueDate(`${currentYearMonth}-${padDay}`);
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
            maxHeight: "90%",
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
                {initialBill ? "Edit Bill / Expense" : "Add Bill or Expense"}
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                Track rent, truck, utilities & safeguard your bingo bankroll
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
            {/* Quick Templates (only when adding new bill) */}
            {!initialBill && (
              <View style={{ gap: 8 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                  FAST TEMPLATES (1-TAP)
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {TEMPLATES.map((tmpl) => {
                    const IconComponent = tmpl.icon;
                    const isSelected = title === tmpl.title;
                    return (
                      <Pressable
                        key={tmpl.title}
                        onPress={() => applyTemplate(tmpl)}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          paddingVertical: 8,
                          paddingHorizontal: 12,
                          borderRadius: 20,
                          backgroundColor: isSelected ? tmpl.color : palette.surfaceAlt,
                          borderWidth: 1,
                          borderColor: isSelected ? tmpl.color : palette.border
                        }}
                      >
                        <IconComponent size={14} color={isSelected ? "#FFFFFF" : tmpl.color} />
                        <Text
                          style={{
                            fontFamily: "Inter_600SemiBold",
                            fontSize: 12,
                            color: isSelected ? "#FFFFFF" : palette.textPrimary
                          }}
                        >
                          {tmpl.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Bill Title */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                Bill / Expense Name *
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Rent, Truck Payment, Water Bill"
                placeholderTextColor={palette.textMuted}
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 14,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  fontSize: 15,
                  fontFamily: "Inter_600SemiBold",
                  color: palette.textPrimary,
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              />
            </View>

            {/* Amount & Due Date in 2 columns */}
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                  Amount ({currency}) *
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 14,
                    paddingHorizontal: 14,
                    borderWidth: 1,
                    borderColor: palette.border
                  }}
                >
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.accent, marginRight: 4 }}>
                    {currency}
                  </Text>
                  <TextInput
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    placeholderTextColor={palette.textMuted}
                    style={{
                      flex: 1,
                      paddingVertical: 12,
                      fontSize: 16,
                      fontFamily: "Baloo2_700Bold",
                      color: palette.textPrimary
                    }}
                  />
                </View>
              </View>

              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                  Due Date (YYYY-MM-DD) *
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 14,
                    paddingHorizontal: 14,
                    borderWidth: 1,
                    borderColor: palette.border
                  }}
                >
                  <Calendar size={16} color={palette.textMuted} style={{ marginRight: 6 }} />
                  <TextInput
                    value={dueDate}
                    onChangeText={setDueDate}
                    placeholder="2026-10-15"
                    placeholderTextColor={palette.textMuted}
                    style={{
                      flex: 1,
                      paddingVertical: 12,
                      fontSize: 14,
                      fontFamily: "Inter_600SemiBold",
                      color: palette.textPrimary
                    }}
                  />
                </View>
              </View>
            </View>

            {/* Quick Day of Month Selector */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                QUICK DAY OF MONTH ({currentDueDay ? `Day ${currentDueDay}` : "Select"}):
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {[1, 5, 10, 15, 20, 25, 28, 30, 31].map((d) => {
                  const isDaySelected = currentDueDay === d;
                  return (
                    <Pressable
                      key={d}
                      onPress={() => selectDay(d)}
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 12,
                        backgroundColor: isDaySelected ? palette.accent : palette.surfaceAlt,
                        alignItems: "center",
                        justifyContent: "center",
                        borderWidth: 1,
                        borderColor: isDaySelected ? palette.accent : palette.border
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "Baloo2_700Bold",
                          fontSize: 13,
                          color: isDaySelected ? "#0F0A18" : palette.textPrimary
                        }}
                      >
                        {d}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Category Selector */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                Category
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {CATEGORIES.map((cat) => {
                  const IconComp = cat.icon;
                  const isSelected = category === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setCategory(cat.id);
                      }}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        paddingVertical: 8,
                        paddingHorizontal: 12,
                        borderRadius: 14,
                        backgroundColor: isSelected ? cat.color : palette.surfaceAlt,
                        borderWidth: 1,
                        borderColor: isSelected ? cat.color : palette.border
                      }}
                    >
                      <IconComp size={14} color={isSelected ? "#FFFFFF" : cat.color} />
                      <Text
                        style={{
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 12,
                          color: isSelected ? "#FFFFFF" : palette.textPrimary
                        }}
                      >
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Frequency Selector */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                Recurrence Frequency
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {FREQUENCIES.map((freq) => {
                  const isSelected = frequency === freq.id;
                  return (
                    <Pressable
                      key={freq.id}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setFrequency(freq.id);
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
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 12,
                          color: isSelected ? "#0F0A18" : palette.textPrimary
                        }}
                      >
                        {freq.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Paid Status & Reminder Toggles */}
            <View
              style={{
                backgroundColor: palette.surfaceAlt,
                borderRadius: 16,
                padding: 14,
                gap: 12,
                borderWidth: 1,
                borderColor: palette.border
              }}
            >
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setIsPaid(!isPaid);
                }}
                style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
              >
                <View style={{ gap: 2 }}>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
                    Mark as Paid
                  </Text>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                    {isPaid ? "Payment already completed" : "Bill is currently pending / unpaid"}
                  </Text>
                </View>
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: isPaid ? palette.success : "transparent",
                    borderWidth: 2,
                    borderColor: isPaid ? palette.success : palette.textMuted,
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  {isPaid && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                </View>
              </Pressable>

              <View style={{ height: 1, backgroundColor: palette.border }} />

              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setReminderEnabled(!reminderEnabled);
                }}
                style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
              >
                <View style={{ gap: 2 }}>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
                    Due Date Reminder Notification
                  </Text>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                    Alert me 1 day before due date at 9:00 AM
                  </Text>
                </View>
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: reminderEnabled ? palette.accent : "transparent",
                    borderWidth: 2,
                    borderColor: reminderEnabled ? palette.accent : palette.textMuted,
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  {reminderEnabled && <Check size={14} color="#0F0A18" strokeWidth={3} />}
                </View>
              </Pressable>
            </View>

            {/* Notes */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                Notes / Account / Auto-pay details (Optional)
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Auto-draft from checking account on 1st"
                placeholderTextColor={palette.textMuted}
                multiline
                numberOfLines={2}
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 14,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  fontSize: 13,
                  fontFamily: "Inter_400Regular",
                  color: palette.textPrimary,
                  borderWidth: 1,
                  borderColor: palette.border,
                  minHeight: 50
                }}
              />
            </View>

            {/* Actions */}
            <View style={{ gap: 10, marginTop: 6 }}>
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
                  {saving ? "Saving..." : initialBill ? "Update Bill" : "Save to Budget"}
                </Text>
              </Pressable>

              {initialBill && onDelete && (
                <Pressable
                  onPress={handleDelete}
                  style={{
                    backgroundColor: "rgba(239, 68, 68, 0.12)",
                    borderRadius: 16,
                    paddingVertical: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "row",
                    gap: 6
                  }}
                >
                  <Trash2 size={16} color="#EF4444" />
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#EF4444" }}>
                    Delete Bill
                  </Text>
                </Pressable>
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
