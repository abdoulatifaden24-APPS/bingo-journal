import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRoute, RouteProp } from "@react-navigation/native";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  LogIn,
  ShieldCheck,
  HelpCircle,
  KeyRound
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAuthStore } from "@/store/useAuthStore";
import { RootStackParamList } from "@/navigation/types";
import PrimaryButton from "@/components/PrimaryButton";
import SocialAuthButtons from "@/components/SocialAuthButtons";
import ForgotPasswordModal from "@/components/ForgotPasswordModal";

type AuthScreenRouteProp = RouteProp<RootStackParamList, "Auth">;

export default function AuthScreen() {
  const route = useRoute<AuthScreenRouteProp>();
  const initialMode = route.params?.initialMode ?? "register";

  const [mode, setMode] = useState<"register" | "login">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [forgotPasswordVisible, setForgotPasswordVisible] = useState(false);

  const palette = useSettingsStore((s) => s.palette);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);

  const isRegister = mode === "register";

  const handleOpenTerms = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      "Terms of Service",
      "1. Non-Gambling Journaling & Entertainment:\nMy Lucky Bingo Journal is a personal record-keeping, statistics, and budgeting tool. This application does NOT conduct real-money gambling, host bingo games for money, or pay cash prizes.\n\n2. Free Trial & VIP Access:\nNew accounts receive a 48-Hour Free Trial. Pro VIP subscriptions renew automatically through your Apple App Store / Google Play account unless cancelled at least 24 hours prior to renewal.\n\n3. Data Security:\nYour account credentials and game data are strictly protected and never shared.",
      [{ text: "I Agree" }]
    );
  };

  const handleOpenPrivacy = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      "Privacy Policy",
      "1. Local-First Privacy:\nAll bingo game sessions, winnings, buy-ins, and personal bankroll budgets are kept private on your device with optional encrypted cloud backup.\n\n2. Zero Data Selling:\nWe do not sell, rent, or trade your gaming statistics or financial entries to advertisers or data brokers.\n\n3. Export & Delete:\nYou have the right to export all logs to CSV or erase your account data at any time.",
      [{ text: "Understood" }]
    );
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!email.trim()) {
      setErrorMessage("Please enter your email address.");
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegister) {
        const res = await register(email, password);
        if (!res.success) {
          setErrorMessage(res.error || "Registration failed. Please try again.");
        }
      } else {
        const res = await login(email, password);
        if (!res.success) {
          setErrorMessage(res.error || "Login failed. Please check your credentials.");
        }
      }
    } catch (e) {
      setErrorMessage("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: palette.textPrimary }]}>
              {isRegister ? "Start Your Free Trial" : "Welcome Back"}
            </Text>
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>
              {isRegister
                ? "Create your account for 48 hours of full access"
                : "Log in to view your bingo sessions & stats"}
            </Text>
          </View>

          {/* Mode Switcher Tabs */}
          <View
            style={[
              styles.tabBar,
              {
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border
              }
            ]}
          >
            <Pressable
              onPress={() => {
                setMode("register");
                setErrorMessage(null);
              }}
              style={[
                styles.tabButton,
                isRegister && [
                  styles.tabButtonActive,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border
                  }
                ]
              ]}
            >
              <Sparkles
                size={16}
                color={isRegister ? palette.accent : palette.textMuted}
              />
              <Text
                style={[
                  styles.tabButtonText,
                  {
                    color: isRegister ? palette.accent : palette.textMuted,
                    fontFamily: isRegister ? "Inter_700Bold" : "Inter_600SemiBold"
                  }
                ]}
              >
                Register (Trial)
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setMode("login");
                setErrorMessage(null);
              }}
              style={[
                styles.tabButton,
                !isRegister && [
                  styles.tabButtonActive,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border
                  }
                ]
              ]}
            >
              <LogIn
                size={16}
                color={!isRegister ? palette.accent : palette.textMuted}
              />
              <Text
                style={[
                  styles.tabButtonText,
                  {
                    color: !isRegister ? palette.accent : palette.textMuted,
                    fontFamily: !isRegister ? "Inter_700Bold" : "Inter_600SemiBold"
                  }
                ]}
              >
                Log In
              </Text>
            </Pressable>
          </View>

          {/* 48-Hour Trial Subscription Callout Banner */}
          <View
            style={[
              styles.trialCard,
              {
                backgroundColor: palette.surface,
                borderColor: `${palette.accent}60`
              }
            ]}
          >
            <View style={styles.trialHeader}>
              <View
                style={[
                  styles.trialIconBox,
                  { backgroundColor: `${palette.accent}25` }
                ]}
              >
                <Sparkles size={18} color={palette.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.trialTitle, { color: palette.textPrimary }]}>
                  48-Hour Free Trial Included
                </Text>
                <Text style={[styles.trialSubtitle, { color: palette.accent }]}>
                  Zero commitment • Full features unlocked
                </Text>
              </View>
            </View>

            <View style={styles.trialBulletList}>
              <View style={styles.trialBullet}>
                <CheckCircle2 size={15} color={palette.success} />
                <Text style={[styles.trialBulletText, { color: palette.textSecondary }]}>
                  Unlimited game & win session logging
                </Text>
              </View>
              <View style={styles.trialBullet}>
                <CheckCircle2 size={15} color={palette.success} />
                <Text style={[styles.trialBulletText, { color: palette.textSecondary }]}>
                  Venue ROI & Lucky Day statistical insights
                </Text>
              </View>
              <View style={styles.trialBullet}>
                <CheckCircle2 size={15} color={palette.success} />
                <Text style={[styles.trialBulletText, { color: palette.textSecondary }]}>
                  Data export (CSV / JSON) & pattern analytics
                </Text>
              </View>
            </View>
          </View>

          {/* Error Message */}
          {errorMessage && (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: `${palette.danger}20`,
                  borderColor: palette.danger
                }
              ]}
            >
              <Text style={[styles.errorText, { color: palette.danger }]}>
                {errorMessage}
              </Text>
            </View>
          )}

          {/* Social Authentication Options */}
          <SocialAuthButtons onError={(err) => setErrorMessage(err)} />

          {/* Input Form */}
          <View style={styles.formSection}>
            {/* Email Field */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>
                Email Address
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border
                  }
                ]}
              >
                <Mail size={18} color={palette.textMuted} />
                <TextInput
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="bingoplayer@example.com"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.textInput, { color: palette.textPrimary }]}
                />
              </View>
            </View>

            {/* Password Field */}
            <View style={styles.inputGroup}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>
                  Password
                </Text>
                {!isRegister && (
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync();
                      setForgotPasswordVisible(true);
                    }}
                    hitSlop={8}
                  >
                    <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.accent }}>
                      Forgot Password?
                    </Text>
                  </Pressable>
                )}
              </View>

              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border
                  }
                ]}
              >
                <Lock size={18} color={palette.textMuted} />
                <TextInput
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="At least 6 characters"
                  placeholderTextColor={palette.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  style={[styles.textInput, { color: palette.textPrimary }]}
                />
                <Pressable
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={10}
                  style={{ padding: 4 }}
                >
                  {showPassword ? (
                    <EyeOff size={18} color={palette.textMuted} />
                  ) : (
                    <Eye size={18} color={palette.textMuted} />
                  )}
                </Pressable>
              </View>
            </View>
          </View>

          {/* Submit Button */}
          <View style={{ marginTop: 8 }}>
            <PrimaryButton
              label={
                isSubmitting
                  ? "Processing..."
                  : isRegister
                  ? "Start 48-Hr Free Trial"
                  : "Log In to MyLuckyBingo"
              }
              icon={
                isSubmitting ? (
                  <ActivityIndicator size="small" color="#0F0A18" />
                ) : isRegister ? (
                  <Sparkles size={18} color="#0F0A18" />
                ) : (
                  <LogIn size={18} color="#0F0A18" />
                )
              }
              disabled={isSubmitting}
              onPress={handleSubmit}
            />
          </View>

          {/* Compliance & Legal Disclaimer Footer */}
          <View style={styles.complianceContainer}>
            <Text style={[styles.complianceText, { color: palette.textMuted }]}>
              By continuing, you agree to our{" "}
              <Text onPress={handleOpenTerms} style={[styles.complianceLink, { color: palette.accent }]}>
                Terms of Service
              </Text>{" "}
              and acknowledge our{" "}
              <Text onPress={handleOpenPrivacy} style={[styles.complianceLink, { color: palette.accent }]}>
                Privacy Policy
              </Text>
              .
            </Text>

            <View style={styles.trustBadgeRow}>
              <ShieldCheck size={14} color={palette.success} />
              <Text style={[styles.trustBadgeText, { color: palette.textMuted }]}>
                256-Bit SSL Encrypted • Offline-First Storage • No Gambling
              </Text>
            </View>
          </View>

          {/* Mode Switch Link */}
          <Pressable
            onPress={() => {
              setMode(isRegister ? "login" : "register");
              setErrorMessage(null);
            }}
            style={styles.switchModeContainer}
          >
            <Text style={[styles.switchModePrompt, { color: palette.textMuted }]}>
              {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
              <Text style={{ color: palette.accent, fontFamily: "Inter_700Bold" }}>
                {isRegister ? "Log In" : "Start 48-Hr Free Trial"}
              </Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        visible={forgotPasswordVisible}
        onClose={() => setForgotPasswordVisible(false)}
        initialEmail={email}
      />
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
    gap: 18
  },
  header: {
    alignItems: "center",
    gap: 6,
    marginTop: 8
  },
  title: {
    fontFamily: "Baloo2_700Bold",
    fontSize: 28,
    textAlign: "center"
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 12
  },
  tabBar: {
    flexDirection: "row",
    borderRadius: 16,
    padding: 4,
    borderWidth: 1
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: 12
  },
  tabButtonActive: {
    borderWidth: 1,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2
  },
  tabButtonText: {
    fontSize: 13
  },
  trialCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    gap: 12,
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },
  trialHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  trialIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center"
  },
  trialTitle: {
    fontFamily: "Baloo2_700Bold",
    fontSize: 16
  },
  trialSubtitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12
  },
  trialBulletList: {
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(150, 150, 150, 0.2)",
    paddingTop: 10
  },
  trialBullet: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  trialBulletText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12
  },
  errorBox: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1
  },
  errorText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    textAlign: "center"
  },
  formSection: {
    gap: 14
  },
  inputGroup: {
    gap: 6
  },
  inputLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1
  },
  textInput: {
    flex: 1,
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    padding: 0
  },
  switchModeContainer: {
    alignItems: "center",
    paddingVertical: 8
  },
  switchModePrompt: {
    fontFamily: "Inter_400Regular",
    fontSize: 13
  },
  complianceContainer: {
    alignItems: "center",
    gap: 10,
    marginTop: 6,
    paddingHorizontal: 8
  },
  complianceText: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    textAlign: "center",
    lineHeight: 16
  },
  complianceLink: {
    fontFamily: "Inter_600SemiBold",
    textDecorationLine: "underline"
  },
  trustBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 4
  },
  trustBadgeText: {
    fontFamily: "Inter_400Regular",
    fontSize: 10,
    letterSpacing: 0.2
  }
});
