import React, { useEffect } from "react";
import { View, Text, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate
} from "react-native-reanimated";
import { useTheme } from "@/context/ThemeContext";

interface AnimatedGradientHeaderProps {
  title?: string;
  subtitle?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  height?: number;
  showBorder?: boolean;
}

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

export default function AnimatedGradientHeader({
  title,
  subtitle,
  leftElement,
  rightElement,
  children,
  style,
  height,
  showBorder = true
}: AnimatedGradientHeaderProps) {
  const { themeDef, palette } = useTheme();
  const shift = useSharedValue(0);

  useEffect(() => {
    shift.value = withRepeat(
      withTiming(1, {
        duration: 3800,
        easing: Easing.inOut(Easing.sin)
      }),
      -1,
      true
    );
  }, []);

  const animatedOverlayStyle = useAnimatedStyle(() => {
    const opacity = interpolate(shift.value, [0, 1], [0.35, 0.85]);
    const scale = interpolate(shift.value, [0, 1], [1, 1.05]);
    return {
      opacity,
      transform: [{ scale }]
    };
  });

  const animatedGlowStyle = useAnimatedStyle(() => {
    const translateX = interpolate(shift.value, [0, 1], [-25, 25]);
    return {
      transform: [{ translateX }]
    };
  });

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: themeDef.background,
          borderBottomColor: showBorder ? palette.border : "transparent",
          height
        },
        style
      ]}
    >
      {/* Base theme gradient */}
      <LinearGradient
        colors={[themeDef.gradient[0], themeDef.gradient[1], themeDef.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Oscillating animated gradient overlay */}
      <AnimatedLinearGradient
        colors={[
          `${themeDef.accent}20`,
          `${themeDef.gradient[1]}60`,
          `${themeDef.accent}35`
        ]}
        start={{ x: 0, y: 0.2 }}
        end={{ x: 1, y: 0.8 }}
        style={[StyleSheet.absoluteFill, animatedOverlayStyle]}
      />

      {/* Floating soft accent glow orb */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glowOrb,
          {
            backgroundColor: `${themeDef.accent}28`,
            shadowColor: themeDef.accent
          },
          animatedGlowStyle
        ]}
      />

      {/* Header Content */}
      {(title || subtitle || leftElement || rightElement) && (
        <View style={styles.contentRow}>
          <View style={styles.leftCol}>
            {leftElement}
            {(title || subtitle) && (
              <View style={styles.titleCol}>
                {title && (
                  <Text
                    style={[styles.titleText, { color: palette.textPrimary }]}
                    numberOfLines={1}
                  >
                    {title}
                  </Text>
                )}
                {subtitle && (
                  <Text
                    style={[styles.subtitleText, { color: palette.textMuted }]}
                    numberOfLines={1}
                  >
                    {subtitle}
                  </Text>
                )}
              </View>
            )}
          </View>
          {rightElement && <View style={styles.rightCol}>{rightElement}</View>}
        </View>
      )}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    position: "relative",
    borderBottomWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 14
  },
  glowOrb: {
    position: "absolute",
    top: -40,
    right: 20,
    width: 140,
    height: 140,
    borderRadius: 70,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 28,
    elevation: 4
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  leftCol: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginRight: 10
  },
  titleCol: {
    flex: 1
  },
  titleText: {
    fontFamily: "Baloo2_700Bold",
    fontSize: 22,
    letterSpacing: 0.2
  },
  subtitleText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 1
  },
  rightCol: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 0
  }
});
