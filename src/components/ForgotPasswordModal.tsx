import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert
} from "react-native";
import { Mail, X, CheckCircle2, ArrowRight, KeyRound, ShieldAlert } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAuthStore } from "@/store/useAuthStore";

interface ForgotPasswordModalProps {
  visible: boolean;
  onClose: () => void;
  initialEmail?: string;
}

export default function ForgotPasswordModal({
  visible,
  onClose,
  initialEmail = ""
}: ForgotPasswordModalProps) {
  const palette = useSettingsStore((s) => s.palette);
  const sendPasswordReset = useAuthStore((s) => s.sendPasswordReset);

  const [email, setEmail] = useState(initialEmail);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setEmail(initialEmail);
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [visible, initialEmail]);

  const handleSendReset = async () => {
    setErrorMessage(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMessage("Please enter your registered email address.");
      return;
    }
    if (!trimmed.includes("@") || !trimmed.includes(".")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const res = await sendPasswordReset(trimmed);
      if (res.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setSuccessMessage(
          res.message ||
            `A password reset link has been dispatched to ${trimmed}. Please check your inbox.`
        );
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setErrorMessage(res.error || "Failed to send reset link. Please try again.");
      }
    } catch (e: any) {
      setErrorMessage(e?.message || "An unexpected error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.75)",
          justifyContent: "center",
          alignItems: "center",
          padding: 20
        }}
      >
        <Pressable style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} onPress={onClose} />

        <View
          style={{
            width: "100%",
            maxWidth: 420,
            backgroundColor: palette.surface,
            borderRadius: 24,
            padding: 24,
            borderWidth: 1,
            borderColor: palette.border,
            gap: 16,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.35,
            shadowRadius: 20,
            elevation: 10
          }}
        >
          {/* Header */}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: "rgba(255, 184, 0, 0.15)",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <KeyRound size={20} color="#FFB800" />
              </View>
              <View>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 18, color: palette.textPrimary }}>
                  Reset Password
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                  Account Recovery
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: palette.surfaceAlt,
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <X size={16} color={palette.textSecondary} />
            </Pressable>
          </View>

          {/* Description */}
          <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, color: palette.textSecondary, lineHeight: 18 }}>
            Enter the email address registered with your MyLuckyBingo account. We'll send you a secure link to reset your password.
          </Text>

          {/* Success Box */}
          {successMessage ? (
            <View
              style={{
                backgroundColor: "rgba(16, 185, 129, 0.15)",
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: palette.success,
                gap: 8,
                alignItems: "center"
              }}
            >
              <CheckCircle2 size={32} color={palette.success} />
              <Text
                style={{
                  fontFamily: "Baloo2_700Bold",
                  fontSize: 15,
                  color: palette.success,
                  textAlign: "center"
                }}
              >
                Reset Email Dispatched!
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: palette.textPrimary,
                  textAlign: "center",
                  lineHeight: 18
                }}
              >
                {successMessage}
              </Text>
              <Pressable
                onPress={onClose}
                style={{
                  marginTop: 8,
                  backgroundColor: palette.success,
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  borderRadius: 12
                }}
              >
                <Text style={{ fontFamily: "Inter_700Bold", fontSize: 13, color: "#0F0A18" }}>
                  Back to Log In
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Error Box */}
              {errorMessage && (
                <View
                  style={{
                    backgroundColor: "rgba(239, 68, 68, 0.15)",
                    borderRadius: 12,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: palette.danger,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8
                  }}
                >
                  <ShieldAlert size={18} color={palette.danger} />
                  <Text style={{ flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.danger }}>
                    {errorMessage}
                  </Text>
                </View>
              )}

              {/* Email Input */}
              <View style={{ gap: 6 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textSecondary }}>
                  Your Account Email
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

              {/* Action Buttons */}
              <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
                <Pressable
                  onPress={onClose}
                  style={{
                    flex: 1,
                    backgroundColor: palette.surfaceAlt,
                    paddingVertical: 13,
                    borderRadius: 14,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: palette.border
                  }}
                >
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 14, color: palette.textSecondary }}>
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleSendReset}
                  disabled={submitting}
                  style={{
                    flex: 1.5,
                    backgroundColor: palette.accent,
                    paddingVertical: 13,
                    borderRadius: 14,
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "row",
                    gap: 6
                  }}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#0F0A18" />
                  ) : (
                    <>
                      <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: "#0F0A18" }}>
                        Send Recovery Link
                      </Text>
                      <ArrowRight size={16} color="#0F0A18" />
                    </>
                  )}
                </Pressable>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
