import React, { useMemo } from "react";
import { View, Text, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Trophy, MapPin, Calendar, Percent } from "lucide-react-native";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import EmptyState from "@/components/EmptyState";
import {
  computeLocationStats,
  computeGameTypeStats,
  computeDayOfWeekStats,
  computeROI
} from "@/utils/stats";
import { formatSignedCurrency, toPercent } from "@/utils/format";

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  const palette = useSettingsStore((s) => s.palette);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      {icon}
      <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 17 }}>{title}</Text>
    </View>
  );
}

function RankRow({
  rank,
  title,
  subtitle,
  value,
  valueTone
}: {
  rank: number;
  title: string;
  subtitle: string;
  value: string;
  valueTone: "positive" | "negative" | "neutral";
}) {
  const palette = useSettingsStore((s) => s.palette);
  const color =
    valueTone === "positive" ? palette.success : valueTone === "negative" ? palette.danger : palette.accent;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: palette.surface,
        borderRadius: 16,
        padding: 14,
        borderWidth: 1,
        borderColor: palette.border
      }}
    >
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: palette.surfaceAlt,
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <Text style={{ color: palette.textSecondary, fontFamily: "Inter_700Bold", fontSize: 12 }}>{rank}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.textPrimary, fontFamily: "Inter_700Bold", fontSize: 14 }} numberOfLines={1}>
          {title}
        </Text>
        <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>{subtitle}</Text>
      </View>
      <Text style={{ color, fontFamily: "Baloo2_700Bold", fontSize: 15 }}>{value}</Text>
    </View>
  );
}

export default function StatisticsScreen() {
  const games = useGameStore((s) => s.games);
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);

  const locationStats = useMemo(() => computeLocationStats(games), [games]);
  const gameTypeStats = useMemo(() => computeGameTypeStats(games), [games]);
  const dayStats = useMemo(() => computeDayOfWeekStats(games), [games]);
  const roi = useMemo(() => computeROI(games), [games]);

  if (games.length === 0) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
        <View style={{ padding: 20 }}>
          <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 26 }}>
            Statistics
          </Text>
        </View>
        <EmptyState
          title="Nothing to analyze yet"
          subtitle="Log a few games and your profitability breakdowns will appear here."
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 24, paddingBottom: 40 }}>
        <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 26 }}>
          Statistics
        </Text>

        <View
          style={{
            backgroundColor: palette.surfaceAlt,
            borderRadius: 18,
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between"
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Percent size={18} color={palette.accent} />
            <Text style={{ color: palette.textPrimary, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>
              Return on Investment
            </Text>
          </View>
          <Text
            style={{
              color: roi >= 0 ? palette.success : palette.danger,
              fontFamily: "Baloo2_700Bold",
              fontSize: 20
            }}
          >
            {roi >= 0 ? "+" : ""}
            {toPercent(roi)}
          </Text>
        </View>

        <View style={{ gap: 10 }}>
          <SectionHeader icon={<MapPin size={18} color={palette.accent} />} title="Most Profitable Halls" />
          {locationStats.slice(0, 8).map((loc, i) => (
            <RankRow
              key={loc.location}
              rank={i + 1}
              title={loc.location}
              subtitle={`${loc.gamesPlayed} games · ${toPercent(loc.winRate)} win rate`}
              value={formatSignedCurrency(loc.netProfit, currency)}
              valueTone={loc.netProfit >= 0 ? "positive" : "negative"}
            />
          ))}
        </View>

        <View style={{ gap: 10 }}>
          <SectionHeader icon={<Trophy size={18} color={palette.accent} />} title="Best Game Types" />
          {gameTypeStats.map((gt, i) => (
            <RankRow
              key={gt.gameType}
              rank={i + 1}
              title={gt.gameType}
              subtitle={`${gt.gamesPlayed} games played`}
              value={toPercent(gt.winRate)}
              valueTone="neutral"
            />
          ))}
        </View>

        <View style={{ gap: 10 }}>
          <SectionHeader icon={<Calendar size={18} color={palette.accent} />} title="Day of Week Breakdown" />
          {dayStats.map((d, i) => (
            <RankRow
              key={d.day}
              rank={i + 1}
              title={d.day}
              subtitle={`${d.gamesPlayed} games played`}
              value={toPercent(d.winRate)}
              valueTone="neutral"
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
