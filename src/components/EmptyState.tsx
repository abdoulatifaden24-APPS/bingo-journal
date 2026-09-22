import React from "react";
import { View, Text } from "react-native";
import Svg, { Circle, Text as SvgText } from "react-native-svg";
import { useSettingsStore } from "@/store/useSettingsStore";

interface EmptyStateProps {
  title: string;
  subtitle: string;
}

const BALL_NUMBERS = ["B", "I", "N", "G", "O"];

export default function EmptyState({ title, subtitle }: EmptyStateProps) {
  const palette = useSettingsStore((s) => s.palette);

  return (
    <View style={{ alignItems: "center", paddingVertical: 48, paddingHorizontal: 24, gap: 16 }}>
      <Svg width={160} height={80} viewBox="0 0 160 80">
        {BALL_NUMBERS.map((letter, i) => (
          <React.Fragment key={letter}>
            <Circle
              cx={20 + i * 30}
              cy={40}
              r={16}
              fill={palette.surfaceAlt}
              stroke={palette.border}
              strokeWidth={2}
            />
            <SvgText
              x={20 + i * 30}
              y={45}
              fontSize={14}
              fontWeight="bold"
              fill={palette.accent}
              textAnchor="middle"
            >
              {letter}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
      <Text
        style={{
          color: palette.textPrimary,
          fontFamily: "Baloo2_700Bold",
          fontSize: 18,
          textAlign: "center"
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          color: palette.textMuted,
          fontFamily: "Inter_400Regular",
          fontSize: 14,
          textAlign: "center",
          maxWidth: 260
        }}
      >
        {subtitle}
      </Text>
    </View>
  );
}
