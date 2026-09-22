import React, { useMemo } from "react";
import { View, Text, Pressable } from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { DateKey, DaySummary } from "@/types";
import { useSettingsStore } from "@/store/useSettingsStore";
import { buildMonthGrid, toDateKey, todayKey } from "@/utils/dateKey";

interface CalendarGridProps {
  year: number;
  month: number; // 0-indexed
  daySummaries: Map<DateKey, DaySummary>;
  selectedDate: DateKey;
  onSelectDate: (date: DateKey) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export default function CalendarGrid({
  year,
  month,
  daySummaries,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth
}: CalendarGridProps) {
  const palette = useSettingsStore((s) => s.palette);
  const today = todayKey();
  const grid = useMemo(() => buildMonthGrid(year, month), [year, month]);

  const monthTitle = new Date(year, month, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  return (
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

      <View style={{ flexDirection: "row" }}>
        {WEEKDAY_LABELS.map((label, i) => (
          <View key={`${label}-${i}`} style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
              {label}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {grid.map((date) => {
          const key = toDateKey(date);
          const inCurrentMonth = date.getMonth() === month;
          const summary = daySummaries.get(key);
          const isToday = key === today;
          const isSelected = key === selectedDate;

          let dotColor: string | null = null;
          if (summary && summary.gamesPlayed > 0) {
            dotColor = summary.netProfit >= 0 ? palette.success : palette.danger;
          } else if (summary?.hasPlannedBudget) {
            dotColor = palette.accent;
          }

          return (
            <Pressable
              key={key}
              onPress={() => onSelectDate(key)}
              style={{
                width: `${100 / 7}%`,
                aspectRatio: 1,
                alignItems: "center",
                justifyContent: "center",
                paddingVertical: 2
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: isSelected ? palette.accent : isToday ? palette.accentSoft : "transparent",
                  borderWidth: isToday && !isSelected ? 1 : 0,
                  borderColor: palette.accent
                }}
              >
                <Text
                  style={{
                    color: isSelected
                      ? "#0F0A18"
                      : !inCurrentMonth
                      ? palette.textMuted
                      : palette.textPrimary,
                    opacity: inCurrentMonth ? 1 : 0.4,
                    fontFamily: isToday || isSelected ? "Inter_700Bold" : "Inter_400Regular",
                    fontSize: 13
                  }}
                >
                  {date.getDate()}
                </Text>
              </View>
              {dotColor && (
                <View
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: isSelected ? "#0F0A18" : dotColor,
                    marginTop: 2,
                    opacity: inCurrentMonth ? 1 : 0.4
                  }}
                />
              )}
              {summary?.hasNote && !dotColor && (
                <View
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: palette.textMuted,
                    marginTop: 2,
                    opacity: inCurrentMonth ? 1 : 0.4
                  }}
                />
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: "row", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
        <Legend color={palette.success} label="Profit day" palette={palette} />
        <Legend color={palette.danger} label="Loss day" palette={palette} />
        <Legend color={palette.accent} label="Budget planned" palette={palette} />
      </View>
    </View>
  );
}

function Legend({
  color,
  label,
  palette
}: {
  color: string;
  label: string;
  palette: ReturnType<typeof useSettingsStore.getState>["palette"];
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>{label}</Text>
    </View>
  );
}
