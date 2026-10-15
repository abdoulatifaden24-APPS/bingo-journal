import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { Trophy, Sparkles, Flame, Shield, Award, ArrowLeft } from "lucide-react-native";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAchievementStore } from "@/store/useAchievementStore";
import { Achievement, AchievementCategory } from "@/types/achievements";
import AchievementCard from "@/components/AchievementCard";
import AchievementUnlockedModal from "@/components/AchievementUnlockedModal";

type FilterTab = "all" | "unlocked" | "milestone" | "streak" | "profit" | "variety";

export default function AchievementsScreen() {
  const navigation = useNavigation();
  const palette = useSettingsStore((s) => s.palette);
  const evaluation = useAchievementStore((s) => s.evaluation);
  const newlyUnlockedModalAchievement = useAchievementStore(
    (s) => s.newlyUnlockedModalAchievement
  );
  const dismissUnlockCelebration = useAchievementStore(
    (s) => s.dismissUnlockCelebration
  );
  const showUnlockCelebration = useAchievementStore(
    (s) => s.showUnlockCelebration
  );

  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);

  const { rank, achievements, unlockedCount, totalCount } = evaluation;

  const filteredAchievements = useMemo(() => {
    switch (activeTab) {
      case "unlocked":
        return achievements.filter((a) => a.isUnlocked);
      case "milestone":
        return achievements.filter((a) => a.category === "milestone");
      case "streak":
        return achievements.filter((a) => a.category === "streak");
      case "profit":
        return achievements.filter((a) => a.category === "profit");
      case "variety":
        return achievements.filter((a) => a.category === "variety" || a.category === "dedication");
      case "all":
      default:
        return achievements;
    }
  }, [achievements, activeTab]);

  const tabs: { key: FilterTab; label: string; count?: number }[] = [
    { key: "all", label: "All", count: totalCount },
    { key: "unlocked", label: "Unlocked", count: unlockedCount },
    { key: "milestone", label: "Milestones" },
    { key: "streak", label: "Streaks" },
    { key: "profit", label: "Profit" },
    { key: "variety", label: "Variety" }
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 60 }}>
        {/* Hero Rank Card */}
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 24,
            padding: 20,
            borderWidth: 1.5,
            borderColor: `${palette.accent}50`,
            gap: 16
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: `${palette.accent}20`,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2,
                  borderColor: palette.accent
                }}
              >
                <Text style={{ fontSize: 30 }}>{rank.badgeEmoji}</Text>
              </View>

              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                  PLAYER RANK · LEVEL {rank.level}
                </Text>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 22, color: palette.textPrimary }}>
                  {rank.title}
                </Text>
              </View>
            </View>

            {/* Total XP Badge */}
            <View
              style={{
                backgroundColor: `${palette.accent}15`,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: `${palette.accent}30`,
                alignItems: "center"
              }}
            >
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.accent }}>
                {rank.currentXP}
              </Text>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: palette.textMuted }}>
                TOTAL XP
              </Text>
            </View>
          </View>

          {/* Level Progress Bar */}
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                Level {rank.level} Progress
              </Text>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textPrimary }}>
                {rank.currentXP} / {rank.nextLevelXP} XP ({rank.progressPercent}%)
              </Text>
            </View>

            <View
              style={{
                height: 8,
                backgroundColor: palette.surfaceAlt,
                borderRadius: 4,
                overflow: "hidden"
              }}
            >
              <View
                style={{
                  height: "100%",
                  width: `${rank.progressPercent}%`,
                  backgroundColor: palette.accent,
                  borderRadius: 4
                }}
              />
            </View>
          </View>

          {/* Rank Quick Stats */}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: palette.surfaceAlt,
              borderRadius: 14,
              padding: 12,
              justifyContent: "space-around",
              borderWidth: 1,
              borderColor: palette.border
            }}
          >
            <View style={{ alignItems: "center", gap: 2 }}>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 18, color: palette.textPrimary }}>
                {unlockedCount} / {totalCount}
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                Badges Unlocked
              </Text>
            </View>

            <View style={{ width: 1, backgroundColor: palette.border }} />

            <View style={{ alignItems: "center", gap: 2 }}>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 18, color: palette.accent }}>
                {Math.round((unlockedCount / totalCount) * 100)}%
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                Completion Rate
              </Text>
            </View>
          </View>
        </View>

        {/* Filter Tabs ScrollView */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={{
                  paddingVertical: 8,
                  paddingHorizontal: 14,
                  borderRadius: 20,
                  backgroundColor: isActive ? palette.accent : palette.surface,
                  borderWidth: 1,
                  borderColor: isActive ? palette.accent : palette.border
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 12,
                    color: isActive ? "#0F0A18" : palette.textSecondary
                  }}
                >
                  {tab.label} {tab.count !== undefined ? `(${tab.count})` : ""}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Achievement Cards */}
        <View style={{ gap: 12 }}>
          {filteredAchievements.map((item) => (
            <AchievementCard
              key={item.id}
              achievement={item}
              onPress={() => {
                if (item.isUnlocked) {
                  setSelectedAchievement(item);
                }
              }}
            />
          ))}

          {filteredAchievements.length === 0 && (
            <View
              style={{
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 24,
                alignItems: "center",
                gap: 8,
                borderWidth: 1,
                borderColor: palette.border
              }}
            >
              <Text style={{ fontSize: 32 }}>🎯</Text>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                No Badges In This Filter Yet
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: palette.textMuted,
                  textAlign: "center"
                }}
              >
                Keep playing and logging bingo sessions to unlock badges and raise your player level!
              </Text>
            </View>
          )}
        </View>

        {/* XP & Level Tips Footer */}
        <View
          style={{
            backgroundColor: `${palette.surfaceAlt}80`,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: palette.border,
            gap: 8
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Sparkles size={16} color={palette.accent} />
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
              How Dauber XP Works
            </Text>
          </View>
          <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textSecondary, lineHeight: 18 }}>
            Earn XP automatically every time you log a session, hit a winning streak, explore new bingo halls, or land high roller jackpots. As you accumulate XP, your player title levels up all the way to **Grand Bingo Legend**! 🏆
          </Text>
        </View>
      </ScrollView>

      {/* Unlock Celebrations Modals */}
      {Boolean(newlyUnlockedModalAchievement || selectedAchievement) && (
        <AchievementUnlockedModal
          visible={Boolean(newlyUnlockedModalAchievement || selectedAchievement)}
          achievement={newlyUnlockedModalAchievement || selectedAchievement}
          onClose={() => {
            if (newlyUnlockedModalAchievement) {
              dismissUnlockCelebration();
            }
            setSelectedAchievement(null);
          }}
        />
      )}
    </SafeAreaView>
  );
}
