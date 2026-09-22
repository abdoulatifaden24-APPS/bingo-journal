import React from "react";
import { View, Text } from "react-native";
import { Sparkles, TrendingUp } from "lucide-react-native";
import { LuckyDayInsight } from "@/types";
import { useSettingsStore } from "@/store/useSettingsStore";
import { toPercent } from "@/utils/format";

interface LuckyDayBannerProps {
  insight: LuckyDayInsight;
}

export default function LuckyDayBanner({ insight }: LuckyDayBannerProps) {
  const palette = useSettingsStore((s) => s.palette);

  if (!insight.hasEnoughData) {
    return (
      <View
        style={{
          backgroundColor: palette.surfaceAlt,
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: palette.border,
          flexDirection: "row",
          alignItems: "center",
          gap: 12
        }}
      >
        <Sparkles size={20} color={palette.textMuted} />
        <Text style={{ flex: 1, color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 13 }}>
          Log a few more games across different days and I'll tell you which day tends to be your luckiest.
        </Text>
      </View>
    );
  }

  const { isTodayLucky, bestDay, bestDayWinRate, todayLabel } = insight;

  return (
    <View
      style={{
        backgroundColor: isTodayLucky ? palette.accentSoft : palette.surfaceAlt,
        borderRadius: 18,
        padding: 16,
        borderWidth: 1.5,
        borderColor: isTodayLucky ? palette.accent : palette.border,
        gap: 8
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {isTodayLucky ? (
          <Sparkles size={18} color={palette.accent} />
        ) : (
          <TrendingUp size={18} color={palette.textMuted} />
        )}
        <Text
          style={{
            color: isTodayLucky ? palette.accent : palette.textPrimary,
            fontFamily: "Baloo2_700Bold",
            fontSize: 15
          }}
        >
          {isTodayLucky ? `It's ${todayLabel} — your lucky day!` : "Your Lucky Day"}
        </Text>
      </View>
      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 }}>
        {isTodayLucky
          ? `You win ${toPercent(bestDayWinRate ?? 0)} of the time when you play on a ${bestDay}. Might be a good day to head out.`
          : `Historically, ${bestDay}s are your best day to play — a ${toPercent(bestDayWinRate ?? 0)} win rate. Today is ${todayLabel}.`}
      </Text>
    </View>
  );
}
