import React, { useMemo } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  CheckCircle2,
  AlertCircle,
  Clock,
  Calendar,
  Home,
  Truck,
  Droplets,
  Shield,
  Smartphone,
  ShoppingCart,
  CreditCard,
  Tag
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { BillItem, BillCategory } from "@/types";
import { buildMonthGrid, toDateKey, todayKey } from "@/utils/dateKey";

interface BillsCalendarViewProps {
  year: number;
  month: number; // 0 - 11
  bills: BillItem[];
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onTogglePaid: (id: string) => void;
  onEditBill: (bill: BillItem) => void;
  onAddNewBillForDate: (date: string) => void;
  currency: string;
}

const CATEGORY_META: Record<BillCategory, { label: string; icon: any; color: string }> = {
  housing: { label: "Housing", icon: Home, color: "#3B82F6" },
  vehicle: { label: "Vehicle", icon: Truck, color: "#F59E0B" },
  utilities: { label: "Utilities", icon: Droplets, color: "#06B6D4" },
  insurance: { label: "Insurance", icon: Shield, color: "#10B981" },
  phone: { label: "Phone/Net", icon: Smartphone, color: "#8B5CF6" },
  groceries: { label: "Groceries", icon: ShoppingCart, color: "#EC4899" },
  credit: { label: "Credit/Loan", icon: CreditCard, color: "#EF4444" },
  entertainment: { label: "Fun/Bingo", icon: Tag, color: "#F97316" },
  other: { label: "Other", icon: Tag, color: "#9CA3AF" }
};

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export default function BillsCalendarView({
  year,
  month,
  bills,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onTogglePaid,
  onEditBill,
  onAddNewBillForDate,
  currency
}: BillsCalendarViewProps) {
  const palette = useSettingsStore((s) => s.palette);
  const today = todayKey();
  const todayStr = new Date().toISOString().split("T")[0];

  const grid = useMemo(() => buildMonthGrid(year, month), [year, month]);

  const monthTitle = new Date(year, month, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  // Group bills by date
  const billsByDate = useMemo(() => {
    const map = new Map<string, BillItem[]>();
    for (const b of bills) {
      const arr = map.get(b.dueDate) || [];
      arr.push(b);
      map.set(b.dueDate, arr);
    }
    return map;
  }, [bills]);

  // Bills for selected date
  const billsOnSelectedDate = billsByDate.get(selectedDate) || [];
  const selectedDateObj = new Date(selectedDate + "T12:00:00");
  const selectedDateLabel = selectedDateObj.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  const totalSelectedDue = billsOnSelectedDate.reduce((sum, b) => sum + b.amount, 0);

  return (
    <View style={{ gap: 16 }}>
      {/* Calendar Card */}
      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: palette.border,
          gap: 14
        }}
      >
        {/* Month Navigator Header */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Pressable
            onPress={onPrevMonth}
            hitSlop={10}
            style={{ padding: 6, borderRadius: 10, backgroundColor: palette.surfaceAlt }}
          >
            <ChevronLeft size={18} color={palette.textSecondary} />
          </Pressable>
          <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 17 }}>
            {monthTitle}
          </Text>
          <Pressable
            onPress={onNextMonth}
            hitSlop={10}
            style={{ padding: 6, borderRadius: 10, backgroundColor: palette.surfaceAlt }}
          >
            <ChevronRight size={18} color={palette.textSecondary} />
          </Pressable>
        </View>

        {/* Weekday Labels */}
        <View style={{ flexDirection: "row" }}>
          {WEEKDAY_LABELS.map((label, i) => (
            <View key={`${label}-${i}`} style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                {label}
              </Text>
            </View>
          ))}
        </View>

        {/* Days Grid */}
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {grid.map((date) => {
            const key = toDateKey(date);
            const inCurrentMonth = date.getMonth() === month;
            const isToday = key === today;
            const isSelected = key === selectedDate;
            const dayBills = billsByDate.get(key) || [];

            let dotColor: string | null = null;
            if (dayBills.length > 0) {
              const hasOverdue = dayBills.some((b) => !b.isPaid && key < todayStr);
              const hasUnpaid = dayBills.some((b) => !b.isPaid);
              if (hasOverdue) {
                dotColor = "#EF4444"; // Red for overdue
              } else if (hasUnpaid) {
                dotColor = "#F59E0B"; // Amber for pending
              } else {
                dotColor = palette.success; // Green for all paid!
              }
            }

            return (
              <Pressable
                key={key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onSelectDate(key);
                }}
                style={{
                  width: `${100 / 7}%`,
                  aspectRatio: 1,
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 2
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: isSelected
                      ? palette.accent
                      : isToday
                      ? palette.surfaceAlt
                      : "transparent",
                    borderWidth: isToday && !isSelected ? 1 : 0,
                    borderColor: palette.accent
                  }}
                >
                  <Text
                    style={{
                      fontFamily: isSelected || isToday ? "Baloo2_700Bold" : "Inter_600SemiBold",
                      fontSize: 13,
                      color: isSelected
                        ? "#0F0A18"
                        : inCurrentMonth
                        ? palette.textPrimary
                        : palette.textMuted,
                      opacity: inCurrentMonth ? 1 : 0.35
                    }}
                  >
                    {date.getDate()}
                  </Text>

                  {/* Indicator Dot for Bills Due */}
                  {dotColor && (
                    <View
                      style={{
                        position: "absolute",
                        bottom: 3,
                        width: 5,
                        height: 5,
                        borderRadius: 2.5,
                        backgroundColor: isSelected ? "#0F0A18" : dotColor
                      }}
                    />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Legend */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "center",
            gap: 16,
            paddingTop: 8,
            borderTopWidth: 1,
            borderTopColor: palette.border
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: palette.success }} />
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
              Paid
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#F59E0B" }} />
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
              Due Soon
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#EF4444" }} />
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
              Overdue
            </Text>
          </View>
        </View>
      </View>

      {/* Selected Date Bills Panel */}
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
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: palette.textPrimary }}>
              Bills on {selectedDateLabel}
            </Text>
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
              {billsOnSelectedDate.length} item(s) • Total: {currency}{totalSelectedDue.toFixed(2)}
            </Text>
          </View>

          <Pressable
            onPress={() => onAddNewBillForDate(selectedDate)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              backgroundColor: palette.accent,
              paddingVertical: 6,
              paddingHorizontal: 12,
              borderRadius: 12
            }}
          >
            <Plus size={14} color="#0F0A18" />
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 12, color: "#0F0A18" }}>
              Add Bill
            </Text>
          </Pressable>
        </View>

        {billsOnSelectedDate.length === 0 ? (
          <View style={{ paddingVertical: 20, alignItems: "center", gap: 6 }}>
            <Calendar size={28} color={palette.textMuted} />
            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
              No bills due on this date
            </Text>
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
              All clear! You can add a bill or plan a bingo session.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {billsOnSelectedDate.map((bill) => {
              const meta = CATEGORY_META[bill.category] || CATEGORY_META.other;
              const IconComp = meta.icon;
              const isOverdue = !bill.isPaid && bill.dueDate < todayStr;

              return (
                <Pressable
                  key={bill.id}
                  onPress={() => onEditBill(bill)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: palette.surfaceAlt,
                    borderWidth: 1,
                    borderColor: palette.border
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                    {/* Paid Toggle Button */}
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        Haptics.selectionAsync().catch(() => {});
                        onTogglePaid(bill.id);
                      }}
                      hitSlop={8}
                    >
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 6,
                          backgroundColor: bill.isPaid ? palette.success : "transparent",
                          borderWidth: 2,
                          borderColor: bill.isPaid ? palette.success : palette.textMuted,
                          alignItems: "center",
                          justifyContent: "center"
                        }}
                      >
                        {bill.isPaid && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                      </View>
                    </Pressable>

                    {/* Category Icon */}
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 10,
                        backgroundColor: `${meta.color}20`,
                        alignItems: "center",
                        justifyContent: "center"
                      }}
                    >
                      <IconComp size={16} color={meta.color} />
                    </View>

                    {/* Details */}
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontFamily: "Baloo2_700Bold",
                          fontSize: 14,
                          color: palette.textPrimary,
                          textDecorationLine: bill.isPaid ? "line-through" : "none"
                        }}
                      >
                        {bill.title}
                      </Text>
                      <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                        {meta.label} • {bill.frequency}
                        {bill.paidDate ? ` • Paid ${bill.paidDate}` : isOverdue ? " • ⚠️ Overdue" : ""}
                      </Text>
                    </View>
                  </View>

                  {/* Amount */}
                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={{
                        fontFamily: "Baloo2_700Bold",
                        fontSize: 15,
                        color: bill.isPaid ? palette.textMuted : palette.textPrimary
                      }}
                    >
                      {currency}{bill.amount.toFixed(2)}
                    </Text>
                    {bill.isPaid ? (
                      <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: palette.success }}>
                        PAID
                      </Text>
                    ) : isOverdue ? (
                      <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: "#EF4444" }}>
                        OVERDUE
                      </Text>
                    ) : (
                      <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: "#F59E0B" }}>
                        DUE
                      </Text>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}
