import React from "react";
import { View, Text, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Trophy, ChevronRight, Sparkles, Flame } from "lucide-react-native";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAchievementStore } from "@/store/useAchievementStore";
import { RootStackParamList } from "@/navigation/types";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function DashboardAchievementWidget() {
  const navigation = useNavigation<Nav>();
  const palette = useSettingsStore((s) => s.palette);
  const evaluation = useAchievementStore((s) => s.evaluation);
  const scale = useSharedValue(1);

  const { rank, achievements, unlockedCount, totalCount } = evaluation;

  // Find the next closest achievement to unlocking
  const lockedAchievements = achievements.filter((a) => !a.isUnlocked);
  const nextUp = lockedAchievements.sort((a, b) => b.progressPercent - a.progressPercent)[0];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 350 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1.0, { damping: 12, stiffness: 300 });
  };

  const handlePress = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    navigation.navigate("Achievements");
  };

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={({ pressed }) => ({
          backgroundColor: palette.surface,
          borderRadius: 20,
          padding: 16,
          borderWidth: 1.5,
          borderColor: `${palette.accent}40`,
          gap: 14,
          opacity: pressed ? 0.92 : 1
        })}
      >
        {/* Top Header Row */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: `${palette.accent}25`,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: palette.accent
              }}
            >
              <Text style={{ fontSize: 20 }}>{rank.badgeEmoji}</Text>
            </View>

            <View style={{ gap: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                  Level {rank.level} · {rank.title}
                </Text>
              </View>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                {unlockedCount} of {totalCount} Badges Unlocked
              </Text>
            </View>
          </View>

          {/* XP Pill */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <View
              style={{
                backgroundColor: `${palette.accent}18`,
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: `${palette.accent}35`
              }}
            >
              <Text style={{ fontFamily: "Inter_700Bold", fontSize: 11, color: palette.accent }}>
                {rank.currentXP} XP
              </Text>
            </View>
            <ChevronRight size={16} color={palette.textMuted} />
          </View>
        </View>

        {/* Level XP Progress Bar */}
        <View style={{ gap: 5 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
              Rank Progress
            </Text>
            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textSecondary }}>
              {rank.currentXP} / {rank.nextLevelXP} XP ({rank.progressPercent}%)
            </Text>
          </View>

          <View
            style={{
              height: 6,
              backgroundColor: palette.surfaceAlt,
              borderRadius: 3,
              overflow: "hidden"
            }}
          >
            <View
              style={{
                height: "100%",
                width: `${rank.progressPercent}%`,
                backgroundColor: palette.accent,
                borderRadius: 3
              }}
            />
          </View>
        </View>

        {/* Next closest milestone preview */}
        {nextUp && (
          <View
            style={{
              backgroundColor: palette.surfaceAlt,
              borderRadius: 12,
              padding: 10,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderWidth: 1,
              borderColor: palette.border
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
              <Text style={{ fontSize: 18 }}>{nextUp.emoji}</Text>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: "Inter_700Bold", fontSize: 12, color: palette.textPrimary }} numberOfLines={1}>
                  Next: {nextUp.title}
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }} numberOfLines={1}>
                  {nextUp.currentValue} / {nextUp.targetValue} {nextUp.unit}
                </Text>
              </View>
            </View>

            <View
              style={{
                backgroundColor: `${palette.accent}20`,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 8
              }}
            >
              <Text style={{ fontFamily: "Inter_700Bold", fontSize: 10, color: palette.accent }}>
                +{nextUp.xp} XP
              </Text>
            </View>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}
