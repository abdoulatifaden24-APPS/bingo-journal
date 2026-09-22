import React from "react";
import { Pressable, Text } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";

interface PatternTagProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  size?: "sm" | "md";
}

export default function PatternTag({ label, selected = false, onPress, size = "md" }: PatternTagProps) {
  const palette = useSettingsStore((s) => s.palette);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }]
    };
  });

  const handlePressIn = () => {
    if (!onPress) return;
    scale.value = withSpring(0.92, { damping: 15, stiffness: 350 });
  };

  const handlePressOut = () => {
    if (!onPress) return;
    scale.value = withSpring(1.0, { damping: 12, stiffness: 300 });
  };

  const handlePress = () => {
    if (!onPress) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    onPress();
  };

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        disabled={!onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={{
          backgroundColor: selected ? palette.accent : palette.surfaceAlt,
          borderRadius: 999,
          paddingVertical: size === "sm" ? 5 : 8,
          paddingHorizontal: size === "sm" ? 10 : 14,
          borderWidth: 1,
          borderColor: selected ? palette.accent : palette.border
        }}
      >
        <Text
          style={{
            color: selected ? "#0F0A18" : palette.textSecondary,
            fontFamily: "Inter_600SemiBold",
            fontSize: size === "sm" ? 11 : 13
          }}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

