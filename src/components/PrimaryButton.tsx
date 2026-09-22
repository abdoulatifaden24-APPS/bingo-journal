import React from "react";
import { Pressable, Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  variant?: "solid" | "outline";
  tone?: "accent" | "danger";
  fullWidth?: boolean;
  disabled?: boolean;
  hapticFeedback?: boolean;
}

export default function PrimaryButton({
  label,
  onPress,
  icon,
  variant = "solid",
  tone = "accent",
  fullWidth = true,
  disabled = false,
  hapticFeedback = true
}: PrimaryButtonProps) {
  const palette = useSettingsStore((s) => s.palette);
  const tintColor = tone === "danger" ? palette.danger : palette.accent;

  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }]
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.95, {
      damping: 15,
      stiffness: 300,
      mass: 0.5
    });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1.0, {
      damping: 12,
      stiffness: 250,
      mass: 0.5
    });
  };

  const handlePress = () => {
    if (disabled) return;
    if (hapticFeedback) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}
    }
    onPress();
  };

  const isOutline = variant === "outline";

  return (
    <Animated.View
      style={[
        {
          width: fullWidth ? "100%" : undefined,
          opacity: disabled ? 0.5 : 1
        },
        animatedStyle
      ]}
    >
      <Pressable
        disabled={disabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={{
          backgroundColor: isOutline ? "transparent" : tintColor,
          borderWidth: isOutline ? 1.5 : 0,
          borderColor: tintColor,
          paddingVertical: 14,
          paddingHorizontal: 20,
          borderRadius: 18,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          shadowColor: isOutline ? "transparent" : tintColor,
          shadowOpacity: 0.35,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: isOutline ? 0 : 4
        }}
      >
        {icon}
        <Text
          style={{
            color: isOutline ? tintColor : "#0F0A18",
            fontFamily: "Baloo2_700Bold",
            fontSize: 16
          }}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

