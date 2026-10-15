import React from "react";
import { View, Text, Pressable } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { CheckCircle2, Lock, Sparkles } from "lucide-react-native";
import { Achievement, AchievementTier } from "@/types/achievements";
import { useSettingsStore } from "@/store/useSettingsStore";
import { formatDate } from "@/utils/format";

interface AchievementCardProps {
  achievement: Achievement;
  onPress?: () => void;
}

const TIER_CONFIG: Record<AchievementTier, { label: string; color: string; bg: string; border: string }> = {
  bronze: {
    label: "BRONZE",
    color: "#E09867",
    bg: "#E0986718",
    border: "#E0986740"
  },
  silver: {
    label: "SILVER",
    color: "#C0CAD6",
    bg: "#C0CAD618",
    border: "#C0CAD640"
  },
  gold: {
    label: "GOLD",
    color: "#FFD700",
    bg: "#FFD70020",
    border: "#FFD70060"
  },
  diamond: {
    label: "DIAMOND",
    color: "#00E5FF",
    bg: "#00E5FF20",
    border: "#00E5FF60"
  }
};

export default function AchievementCard({ achievement, onPress }: AchievementCardProps) {
  const palette = useSettingsStore((s) => s.palette);
  const scale = useSharedValue(1);
  const tier = TIER_CONFIG[achievement.tier];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 350 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1.0, { damping: 12, stiffness: 300 });
  };

  const handlePress = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    if (onPress) onPress();
  };

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={({ pressed }) => ({
          backgroundColor: achievement.isUnlocked ? palette.surface : `${palette.surface}99`,
          borderRadius: 18,
          padding: 16,
          borderWidth: 1.5,
          borderColor: achievement.isUnlocked ? tier.border : palette.border,
          gap: 12,
          opacity: pressed ? 0.9 : achievement.isUnlocked ? 1 : 0.85
        })}
      >
        {/* Top Header: Badge Emoji, Tier, XP */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: achievement.isUnlocked ? tier.bg : palette.surfaceAlt,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1.5,
                borderColor: achievement.isUnlocked ? tier.color : palette.border
              }}
            >
              <Text style={{ fontSize: 24 }}>{achievement.emoji}</Text>
            </View>

            <View style={{ gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text
                  style={{
                    fontFamily: "Baloo2_700Bold",
                    fontSize: 16,
                    color: achievement.isUnlocked ? palette.textPrimary : palette.textSecondary
                  }}
                >
                  {achievement.title}
                </Text>
                {achievement.isUnlocked && (
                  <CheckCircle2 size={16} color={tier.color} />
                )}
              </View>

              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View
                  style={{
                    backgroundColor: tier.bg,
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: 6,
                    borderWidth: 0.5,
                    borderColor: tier.border
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_700Bold",
                      fontSize: 9,
                      color: tier.color,
                      letterSpacing: 0.5
                    }}
                  >
                    {tier.label}
                  </Text>
                </View>

                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 11,
                    color: palette.accent
                  }}
                >
                  +{achievement.xp} XP
                </Text>
              </View>
            </View>
          </View>

          {/* Status Indicator */}
          <View>
            {achievement.isUnlocked ? (
              <View
                style={{
                  backgroundColor: `${palette.success}20`,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 10,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4
                }}
              >
                <Sparkles size={12} color={palette.success} />
                <Text
                  style={{
                    fontFamily: "Inter_700Bold",
                    fontSize: 10,
                    color: palette.success
                  }}
                >
                  UNLOCKED
                </Text>
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: palette.surfaceAlt,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 10,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4
                }}
              >
                <Lock size={12} color={palette.textMuted} />
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 10,
                    color: palette.textMuted
                  }}
                >
                  {achievement.progressPercent}%
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Description */}
        <Text
          style={{
            fontFamily: "Inter_400Regular",
            fontSize: 13,
            color: palette.textSecondary,
            lineHeight: 18
          }}
        >
          {achievement.description}
        </Text>

        {/* Progress Bar for Locked vs Unlocked Date */}
        {achievement.isUnlocked ? (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              borderTopWidth: 1,
              borderTopColor: palette.border,
              paddingTop: 8
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 11,
                color: palette.textMuted
              }}
            >
              Unlocked on{" "}
              {achievement.unlockedAt ? formatDate(achievement.unlockedAt) : "Recently"}
            </Text>
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 11,
                color: tier.color
              }}
            >
              Completed ✓
            </Text>
          </View>
        ) : (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                Progress
              </Text>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textPrimary }}>
                {achievement.currentValue} / {achievement.targetValue} {achievement.unit}
              </Text>
            </View>

            {/* Progress track */}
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
                  width: `${achievement.progressPercent}%`,
                  backgroundColor: palette.accent,
                  borderRadius: 3
                }}
              />
            </View>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}
