import React from "react";
import { View, Text } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSettingsStore } from "@/store/useSettingsStore";

interface SummaryCardProps {
  label: string;
  value: string;
  tone?: "neutral" | "positive" | "negative";
  subtext?: string;
  icon?: React.ReactNode;
  wide?: boolean;
}

export default function SummaryCard({
  label,
  value,
  tone = "neutral",
  subtext,
  icon,
  wide = false
}: SummaryCardProps) {
  const palette = useSettingsStore((s) => s.palette);

  const valueColor =
    tone === "positive" ? palette.success : tone === "negative" ? palette.danger : palette.textPrimary;

  return (
    <Animated.View
      entering={FadeInDown.duration(280)}
      style={{
        backgroundColor: palette.surface,
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: palette.border,
        flexBasis: wide ? "100%" : "47%",
        flexGrow: wide ? 1 : 0,
        gap: 6
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {icon}
        <Text
          style={{
            color: palette.textMuted,
            fontFamily: "Inter_600SemiBold",
            fontSize: 12,
            textTransform: "uppercase",
            letterSpacing: 0.5
          }}
        >
          {label}
        </Text>
      </View>
      <Text
        style={{
          color: valueColor,
          fontFamily: "Baloo2_700Bold",
          fontSize: 24
        }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {subtext ? (
        <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
          {subtext}
        </Text>
      ) : null}
    </Animated.View>
  );
}
