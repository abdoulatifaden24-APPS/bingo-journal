import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  ScrollView,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StyleSheet
} from "react-native";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  LogIn,
  X,
  ShieldCheck
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAuthStore } from "@/store/useAuthStore";
import PrimaryButton from "@/components/PrimaryButton";
import SocialAuthButtons from "@/components/SocialAuthButtons";
import ForgotPasswordModal from "@/components/ForgotPasswordModal";

interface LoginModalProps {
  visible: boolean;
  onClose: () => void;
  initialMode?: "login" | "register";
}

export default function LoginModal({
  visible,
  onClose,
  initialMode = "login"
}: LoginModalProps) {
  const palette = useSettingsStore((s) => s.palette);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [forgotPasswordVisible, setForgotPasswordVisible] = useState(false);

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
        } else {
          onClose();
        }
      } else {
        const res = await login(email, password);
        if (!res.success) {
          setErrorMessage(res.error || "Login failed. Please check your credentials.");
        } else {
          onClose();
        }
      }
    } catch (e: any) {
      setErrorMessage("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 40 : 0}
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} />

        <View
          style={{
            backgroundColor: palette.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            maxHeight: "92%",
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          {/* Top Modal Bar */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingHorizontal: 20,
              paddingVertical: 16,
              borderBottomWidth: 1,
              borderBottomColor: palette.border
            }}
          >
            <View>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 20, color: palette.textPrimary }}>
                {isRegister ? "Start Your Free Trial" : "Welcome Back"}
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                {isRegister ? "48-Hour full access included" : "Sign in to sync your sessions"}
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: palette.surfaceAlt,
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <X size={18} color={palette.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Social Authentication */}
            <SocialAuthButtons
              onSuccess={() => onClose()}
              onError={(err) => setErrorMessage(err)}
            />

            {/* Error Banner */}
            {errorMessage && (
              <View
                style={{
                  backgroundColor: `${palette.danger}20`,
                  borderRadius: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: palette.danger
                }}
              >
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.danger, textAlign: "center" }}>
                  {errorMessage}
                </Text>
              </View>
            )}

            {/* Email Field */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                Email Address
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  borderRadius: 16,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderWidth: 1,
                  borderColor: palette.border,
                  backgroundColor: palette.surfaceAlt
                }}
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
                  style={{
                    flex: 1,
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 15,
                    color: palette.textPrimary,
                    padding: 0
                  }}
                />
              </View>
            </View>

            {/* Password Field */}
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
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
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  borderRadius: 16,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderWidth: 1,
                  borderColor: palette.border,
                  backgroundColor: palette.surfaceAlt
                }}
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
                  style={{
                    flex: 1,
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 15,
                    color: palette.textPrimary,
                    padding: 0
                  }}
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

            {/* Submit Primary Button */}
            <View style={{ marginTop: 6 }}>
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

            {/* Compliance & Trust Disclaimer */}
            <View style={{ alignItems: "center", gap: 8, marginTop: 4, paddingHorizontal: 6 }}>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 11,
                  color: palette.textMuted,
                  textAlign: "center",
                  lineHeight: 16
                }}
              >
                By continuing, you agree to our{" "}
                <Text
                  onPress={handleOpenTerms}
                  style={{ fontFamily: "Inter_600SemiBold", color: palette.accent, textDecorationLine: "underline" }}
                >
                  Terms of Service
                </Text>{" "}
                and acknowledge our{" "}
                <Text
                  onPress={handleOpenPrivacy}
                  style={{ fontFamily: "Inter_600SemiBold", color: palette.accent, textDecorationLine: "underline" }}
                >
                  Privacy Policy
                </Text>
                .
              </Text>

              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <ShieldCheck size={14} color={palette.success} />
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                  256-Bit SSL Encrypted • Offline-First Storage • No Gambling
                </Text>
              </View>
            </View>

            {/* Mode Switch Toggle */}
            <Pressable
              onPress={() => {
                setMode(isRegister ? "login" : "register");
                setErrorMessage(null);
              }}
              style={{ alignItems: "center", paddingVertical: 8 }}
            >
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, color: palette.textMuted }}>
                {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
                <Text style={{ color: palette.accent, fontFamily: "Inter_700Bold" }}>
                  {isRegister ? "Log In" : "Start 48-Hr Free Trial"}
                </Text>
              </Text>
            </Pressable>
          </ScrollView>
        </View>

        {/* Password Reset Modal */}
        <ForgotPasswordModal
          visible={forgotPasswordVisible}
          onClose={() => setForgotPasswordVisible(false)}
          initialEmail={email}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}
