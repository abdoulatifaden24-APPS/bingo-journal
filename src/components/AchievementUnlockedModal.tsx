import React, { useEffect } from "react";
import { View, Text, Modal, Pressable } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Sparkles, X, Check } from "lucide-react-native";
import { Achievement } from "@/types/achievements";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useTheme } from "@/context/ThemeContext";

interface AchievementUnlockedModalProps {
  achievement: Achievement | null;
  visible: boolean;
  onClose: () => void;
}

export default function AchievementUnlockedModal({
  achievement,
  visible,
  onClose
}: AchievementUnlockedModalProps) {
  // If not visible or no achievement, don't mount the animated inner component
  if (!visible || !achievement) {
    return null;
  }

  return (
    <AchievementUnlockedModalContent
      achievement={achievement}
      visible={visible}
      onClose={onClose}
    />
  );
}

function AchievementUnlockedModalContent({
  achievement,
  visible,
  onClose
}: {
  achievement: Achievement;
  visible: boolean;
  onClose: () => void;
}) {
  const palette = useSettingsStore((s) => s.palette);
  const { triggerCelebration } = useTheme();

  const scale = useSharedValue(0.7);
  const opacity = useSharedValue(0);
  const badgeScale = useSharedValue(0.5);

  const modalAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value
  }));

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }]
  }));

  useEffect(() => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}

    // Fire confetti burst
    triggerCelebration(80);

    scale.value = withSpring(1, { damping: 14, stiffness: 200 });
    opacity.value = withTiming(1, { duration: 250 });

    badgeScale.value = withSequence(
      withSpring(1.25, { damping: 10, stiffness: 300 }),
      withSpring(1.0, { damping: 12, stiffness: 200 })
    );
  }, [triggerCelebration, scale, opacity, badgeScale]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0, 0, 0, 0.75)",
          alignItems: "center",
          justifyContent: "center",
          padding: 24
        }}
      >
        <Animated.View
          style={[
            {
              width: "100%",
              maxWidth: 380,
              backgroundColor: palette.surface,
              borderRadius: 28,
              padding: 24,
              borderWidth: 2,
              borderColor: palette.accent,
              alignItems: "center",
              gap: 16,
              shadowColor: palette.accent,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.35,
              shadowRadius: 20,
              elevation: 10
            },
            modalAnimatedStyle
          ]}
        >
          {/* Close button */}
          <Pressable
            onPress={onClose}
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: palette.surfaceAlt,
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <X size={16} color={palette.textMuted} />
          </Pressable>

          {/* Glowing Badge Circle */}
          <Animated.View
            style={[
              {
                width: 90,
                height: 90,
                borderRadius: 45,
                backgroundColor: `${palette.accent}20`,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 3,
                borderColor: palette.accent,
                marginTop: 8
              },
              badgeAnimatedStyle
            ]}
          >
            <Text style={{ fontSize: 44 }}>{achievement.emoji}</Text>
          </Animated.View>

          {/* Subtitle / Category */}
          <View style={{ alignItems: "center", gap: 6 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                backgroundColor: `${palette.accent}25`,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 12
              }}
            >
              <Sparkles size={14} color={palette.accent} />
              <Text
                style={{
                  fontFamily: "Inter_700Bold",
                  fontSize: 11,
                  color: palette.accent,
                  letterSpacing: 1
                }}
              >
                ACHIEVEMENT UNLOCKED
              </Text>
            </View>

            <Text
              style={{
                fontFamily: "Baloo2_700Bold",
                fontSize: 24,
                color: palette.textPrimary,
                textAlign: "center"
              }}
            >
              {achievement.title}
            </Text>

            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                color: palette.textSecondary,
                textAlign: "center",
                lineHeight: 20,
                paddingHorizontal: 12
              }}
            >
              {achievement.description}
            </Text>
          </View>

          {/* Reward Callout */}
          <View
            style={{
              width: "100%",
              backgroundColor: palette.surfaceAlt,
              borderRadius: 16,
              paddingVertical: 12,
              paddingHorizontal: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderWidth: 1,
              borderColor: palette.border
            }}
          >
            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textMuted }}>
              XP Earned
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text
                style={{
                  fontFamily: "Baloo2_700Bold",
                  fontSize: 18,
                  color: palette.accent
                }}
              >
                +{achievement.xp} XP
              </Text>
              <Check size={16} color={palette.success} />
            </View>
          </View>

          {/* Claim Button */}
          <Pressable
            onPress={onClose}
            style={({ pressed }) => ({
              width: "100%",
              backgroundColor: palette.accent,
              borderRadius: 16,
              paddingVertical: 14,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.85 : 1
            })}
          >
            <Text
              style={{
                fontFamily: "Inter_700Bold",
                fontSize: 15,
                color: "#0F0A18"
              }}
            >
              Awesome! Keep Playing 🍀
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}
