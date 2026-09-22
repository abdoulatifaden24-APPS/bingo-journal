import React from "react";
import { View, Text } from "react-native";
import { MonthlySummary } from "@/types";
import { useSettingsStore } from "@/store/useSettingsStore";

interface BarChartProps {
  data: MonthlySummary[];
  height?: number;
}

export default function BarChart({ data, height = 140 }: BarChartProps) {
  const palette = useSettingsStore((s) => s.palette);
  const maxValue = Math.max(1, ...data.map((d) => Math.max(d.spend, d.earnings)));

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", height, gap: 10 }}>
        {data.map((month) => {
          const spendHeight = (month.spend / maxValue) * height;
          const earnHeight = (month.earnings / maxValue) * height;
          return (
            <View key={`${month.year}-${month.month}`} style={{ flex: 1, alignItems: "center", gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 3, height }}>
                <View
                  style={{
                    width: 9,
                    height: Math.max(3, spendHeight),
                    backgroundColor: palette.danger,
                    borderRadius: 4,
                    opacity: 0.85
                  }}
                />
                <View
                  style={{
                    width: 9,
                    height: Math.max(3, earnHeight),
                    backgroundColor: palette.success,
                    borderRadius: 4
                  }}
                />
              </View>
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                {month.monthLabel}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", gap: 16, justifyContent: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: palette.danger }} />
          <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
            Spent
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: palette.success }} />
          <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
            Won
          </Text>
        </View>
      </View>
    </View>
  );
}
