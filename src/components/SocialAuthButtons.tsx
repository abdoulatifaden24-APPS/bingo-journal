import React, { useState } from "react";
import { View, Text, Pressable, ActivityIndicator, StyleSheet, Alert } from "react-native";
import { FontAwesome, AntDesign } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAuthStore } from "@/store/useAuthStore";

interface SocialAuthButtonsProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export default function SocialAuthButtons({ onSuccess, onError }: SocialAuthButtonsProps) {
  const palette = useSettingsStore((s) => s.palette);
  const socialLogin = useAuthStore((s) => s.socialLogin);

  const [loadingProvider, setLoadingProvider] = useState<"google" | "apple" | null>(null);

  const handleSocialAuth = async (provider: "google" | "apple") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoadingProvider(provider);

    try {
      const res = await socialLogin(provider);
      if (res.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        if (onSuccess) onSuccess();
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const err = res.error || `Failed to sign in with ${provider}.`;
        if (onError) onError(err);
        else Alert.alert("Authentication Failed", err);
      }
    } catch (err: any) {
      const msg = err?.message || "An unexpected error occurred.";
      if (onError) onError(msg);
      else Alert.alert("Error", msg);
    } finally {
      setLoadingProvider(null);
    }
  };

  return (
    <View style={styles.container}>
      {/* Continue with Apple Button */}
      <Pressable
        onPress={() => handleSocialAuth("apple")}
        disabled={loadingProvider !== null}
        style={[
          styles.socialButton,
          {
            backgroundColor: "#FFFFFF",
            borderColor: "#FFFFFF"
          }
        ]}
      >
        {loadingProvider === "apple" ? (
          <ActivityIndicator size="small" color="#000000" />
        ) : (
          <View style={styles.buttonContent}>
            <FontAwesome name="apple" size={20} color="#000000" style={styles.icon} />
            <Text style={[styles.buttonText, { color: "#000000" }]}>
              Continue with Apple
            </Text>
          </View>
        )}
      </Pressable>

      {/* Continue with Google Button */}
      <Pressable
        onPress={() => handleSocialAuth("google")}
        disabled={loadingProvider !== null}
        style={[
          styles.socialButton,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border
          }
        ]}
      >
        {loadingProvider === "google" ? (
          <ActivityIndicator size="small" color={palette.textPrimary} />
        ) : (
          <View style={styles.buttonContent}>
            <AntDesign name="google" size={19} color="#EA4335" style={styles.icon} />
            <Text style={[styles.buttonText, { color: palette.textPrimary }]}>
              Continue with Google
            </Text>
          </View>
        )}
      </Pressable>

      {/* Divider */}
      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, { backgroundColor: palette.border }]} />
        <Text style={[styles.dividerText, { color: palette.textMuted }]}>
          OR CONTINUE WITH EMAIL
        </Text>
        <View style={[styles.dividerLine, { backgroundColor: palette.border }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    marginTop: 4,
    marginBottom: 4
  },
  socialButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10
  },
  icon: {
    marginRight: 2
  },
  buttonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    letterSpacing: 0.1
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 10,
    gap: 10
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth
  },
  dividerText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 10,
    letterSpacing: 0.8
  }
});
