import React from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Sparkles,
  TrendingUp,
  Award,
  Calendar,
  ShieldCheck,
  ArrowRight,
  LogIn
} from "lucide-react-native";
import { useSettingsStore } from "@/store/useSettingsStore";
import { RootStackParamList } from "@/navigation/types";
import PrimaryButton from "@/components/PrimaryButton";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function WelcomeScreen() {
  const navigation = useNavigation<Nav>();
  const palette = useSettingsStore((s) => s.palette);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Badge */}
        <View style={styles.topBadgeContainer}>
          <View
            style={[
              styles.trialPill,
              {
                backgroundColor: `${palette.accent}20`,
                borderColor: `${palette.accent}60`
              }
            ]}
          >
            <Sparkles size={14} color={palette.accent} />
            <Text style={[styles.trialPillText, { color: palette.accent }]}>
              48-HOUR FREE TRIAL
            </Text>
          </View>
        </View>

        {/* Hero Visual & Bingo Ball Mascot */}
        <View style={styles.heroSection}>
          <View
            style={[
              styles.bingoBallOuter,
              {
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border,
                shadowColor: palette.accent
              }
            ]}
          >
            <View
              style={[
                styles.bingoBallInner,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.accent
                }
              ]}
            >
              <Text style={[styles.bingoBallLetter, { color: palette.accent }]}>B</Text>
              <Text style={[styles.bingoBallNumber, { color: palette.textPrimary }]}>77</Text>
            </View>
          </View>

          {/* Title & Subtitle with Rich Design Colors */}
          <View style={{ alignItems: "center", gap: 6 }}>
            <Text style={[styles.mainTitle]}>
              <Text style={{ color: palette.textPrimary }}>My</Text>
              <Text style={{ color: "#FFB800" }}>Lucky</Text>
              <Text style={{ color: palette.accent }}>Bingo</Text>
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                backgroundColor: `${palette.accent}18`,
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: `${palette.accent}40`
              }}
            >
              <Sparkles size={12} color="#FFB800" />
              <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
                Track sessions, charms & win streaks
              </Text>
            </View>
          </View>
        </View>

        {/* Feature Highlights Card */}
        <View
          style={[
            styles.featuresCard,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border
            }
          ]}
        >
          <View style={styles.featureItem}>
            <View
              style={[
                styles.featureIconBox,
                { backgroundColor: `${palette.accent}20` }
              ]}
            >
              <TrendingUp size={18} color={palette.accent} />
            </View>
            <View style={styles.featureTextBox}>
              <Text style={[styles.featureTitle, { color: palette.textPrimary }]}>
                Live Profit & ROI Analytics
              </Text>
              <Text style={[styles.featureDesc, { color: palette.textMuted }]}>
                Instantly track your net winnings, ROI, and spend per session.
              </Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View
              style={[
                styles.featureIconBox,
                { backgroundColor: `${palette.success}20` }
              ]}
            >
              <Award size={18} color={palette.success} />
            </View>
            <View style={styles.featureTextBox}>
              <Text style={[styles.featureTitle, { color: palette.textPrimary }]}>
                Winning Patterns & Halls
              </Text>
              <Text style={[styles.featureDesc, { color: palette.textMuted }]}>
                Discover your most profitable bingo halls and winning patterns.
              </Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View
              style={[
                styles.featureIconBox,
                { backgroundColor: `${palette.accent}20` }
              ]}
            >
              <Calendar size={18} color={palette.accent} />
            </View>
            <View style={styles.featureTextBox}>
              <Text style={[styles.featureTitle, { color: palette.textPrimary }]}>
                Calendar & Lucky Day Insights
              </Text>
              <Text style={[styles.featureDesc, { color: palette.textMuted }]}>
                Find out which day of the week brings you the best luck.
              </Text>
            </View>
          </View>
        </View>

        {/* Trial Guarantee Callout */}
        <View
          style={[
            styles.guaranteeBox,
            {
              backgroundColor: palette.surfaceAlt,
              borderColor: palette.border
            }
          ]}
        >
          <ShieldCheck size={16} color={palette.success} />
          <Text style={[styles.guaranteeText, { color: palette.textSecondary }]}>
            Full feature access • No credit card required • Cancel anytime
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <PrimaryButton
            label="Get Started (48-Hr Free Trial)"
            icon={<ArrowRight size={18} color="#0F0A18" />}
            onPress={() => navigation.navigate("Auth", { initialMode: "register" })}
          />

          <Pressable
            onPress={() => navigation.navigate("Auth", { initialMode: "login" })}
            style={({ pressed }) => [
              styles.secondaryButton,
              {
                borderColor: palette.border,
                backgroundColor: pressed ? palette.surfaceAlt : palette.surface
              }
            ]}
          >
            <LogIn size={18} color={palette.textPrimary} />
            <Text style={[styles.secondaryButtonText, { color: palette.textPrimary }]}>
              Log In
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
    gap: 20
  },
  topBadgeContainer: {
    alignItems: "center",
    marginTop: 8
  },
  trialPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1
  },
  trialPillText: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 0.5
  },
  heroSection: {
    alignItems: "center",
    gap: 8,
    marginTop: 4
  },
  bingoBallOuter: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8
  },
  bingoBallInner: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center"
  },
  bingoBallLetter: {
    fontFamily: "Baloo2_700Bold",
    fontSize: 18,
    lineHeight: 20
  },
  bingoBallNumber: {
    fontFamily: "Baloo2_700Bold",
    fontSize: 22,
    lineHeight: 24
  },
  mainTitle: {
    fontFamily: "Baloo2_700Bold",
    fontSize: 32,
    textAlign: "center"
  },
  subTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    textAlign: "center"
  },
  featuresCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    gap: 16
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  featureIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center"
  },
  featureTextBox: {
    flex: 1,
    gap: 2
  },
  featureTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 14
  },
  featureDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 16
  },
  guaranteeBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1
  },
  guaranteeText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    flexShrink: 1,
    textAlign: "center"
  },
  actionsContainer: {
    gap: 12,
    marginTop: 4
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1.5
  },
  secondaryButtonText: {
    fontFamily: "Baloo2_700Bold",
    fontSize: 16
  }
});
