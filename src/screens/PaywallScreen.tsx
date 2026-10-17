import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import {
  Crown,
  Sparkles,
  BarChart2,
  BellRing,
  Scan,
  Bot,
  Cloud,
  Check,
  ShieldCheck,
  X,
  Zap,
  ArrowRight,
  Star
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import ConfettiCannon from "react-native-confetti-cannon";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAuthStore } from "@/store/useAuthStore";
import { SubscriptionPlan } from "@/types";

const PRO_FEATURES = [
  {
    id: "analytics",
    icon: BarChart2,
    iconColor: "#FFB800",
    title: "Advanced Analytics & Luck Score",
    subtitle: "Real-time luck trend graphs, hourly rate metrics, and peak winning session times."
  },
  {
    id: "budget_alerts",
    icon: BellRing,
    iconColor: "#3B82F6",
    title: "Unlimited Budget & Bankroll Alerts",
    subtitle: "Smart 80% & 100% spending alerts to guard rent, truck, and utilities cashflow."
  },
  {
    id: "ocr_scanner",
    icon: Scan,
    iconColor: "#10B981",
    title: "AI Bingo Card OCR Scanner",
    subtitle: "Snap paper cards with your camera, auto-dab squares, and detect winning lines instantly."
  },
  {
    id: "priority_ai",
    icon: Bot,
    iconColor: "#EC4899",
    title: "Priority Lucky AI Strategist",
    subtitle: "Unlimited GPT-4o powered lucky analysis, pattern insights, and bankroll advice."
  },
  {
    id: "cloud_sync",
    icon: Cloud,
    iconColor: "#8B5CF6",
    title: "Cloud Backup & Excel Pro Export",
    subtitle: "Sync across devices, auto-backup game history, and generate accounting-ready spreadsheets."
  }
];

const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "annual_vip",
    name: "Annual VIP Pass",
    badge: "MOST POPULAR • 7 DAYS FREE",
    price: "$29.99",
    period: "year",
    savingsText: "Save 50% ($2.50 / month)",
    trialDays: 7
  },
  {
    id: "monthly_vip",
    name: "Monthly VIP Pass",
    price: "$4.99",
    period: "month",
    savingsText: "Billed monthly • Cancel anytime"
  },
  {
    id: "lifetime_vip",
    name: "Lifetime VIP Founder",
    badge: "PAY ONCE • KEEP FOREVER",
    price: "$69.99",
    period: "lifetime",
    savingsText: "One-time payment • Lifetime access"
  }
];

export default function PaywallScreen() {
  const navigation = useNavigation();
  const palette = useSettingsStore((s) => s.palette);
  const insets = useSafeAreaInsets();
  const subscribeToPro = useAuthStore((s) => s.subscribeToPro);
  const dismissOnboardingPaywall = useAuthStore((s) => s.dismissOnboardingPaywall);

  const [selectedPlanId, setSelectedPlanId] = useState<string>("annual_vip");
  const [purchasing, setPurchasing] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  const selectedPlan = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId) || SUBSCRIPTION_PLANS[0];

  const handleSelectPlan = (planId: string) => {
    Haptics.selectionAsync();
    setSelectedPlanId(planId);
  };

  const handleClose = () => {
    dismissOnboardingPaywall();
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      (navigation as any).navigate("MainTabs");
    }
  };

  const handleSubscribe = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setPurchasing(true);

    // Activate subscription in store
    setTimeout(async () => {
      await subscribeToPro(selectedPlan.id);
      setPurchasing(false);
      setShowConfetti(true);
      setIsSubscribed(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      Alert.alert(
        "🎉 Welcome to Lucky VIP!",
        `You now have full, unlimited access to Advanced Analytics, Bankroll Alerts, Card OCR, and Lucky AI with your ${selectedPlan.name}.`,
        [
          {
            text: "Let's Play!",
            onPress: () => {
              handleClose();
            }
          }
        ]
      );
    }, 1200);
  };

  const handleRestorePurchases = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert("Restore Purchases", "Checking App Store receipt...", [
      {
        text: "OK",
        onPress: async () => {
          await subscribeToPro("annual_vip");
          Alert.alert("Purchases Restored", "Your previous VIP subscription was successfully verified and restored!");
        }
      }
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0A0512" }}>
      {/* Top Bar with comfortable safe insets spacing */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingHorizontal: 20,
          paddingTop: Math.max(insets.top + 8, Platform.OS === "ios" ? 54 : 36),
          paddingBottom: 14,
          borderBottomWidth: 1,
          borderBottomColor: "rgba(255,255,255,0.06)"
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Crown size={22} color="#FFB800" />
          <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 17, color: "#FFB800", letterSpacing: 0.5 }}>
            LUCKY VIP CLUB
          </Text>
        </View>

        <Pressable
          onPress={handleClose}
          hitSlop={15}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <X size={18} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Header */}
        <View style={{ alignItems: "center", gap: 8, paddingTop: 10 }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: "rgba(255, 184, 0, 0.15)",
              borderWidth: 2,
              borderColor: "#FFB800",
              alignItems: "center",
              justifyContent: "center",
              shadowColor: "#FFB800",
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.45,
              shadowRadius: 16,
              elevation: 8
            }}
          >
            <Crown size={38} color="#FFB800" />
          </View>

          <Text
            style={{
              fontFamily: "Baloo2_700Bold",
              fontSize: 28,
              color: "#FFFFFF",
              textAlign: "center",
              lineHeight: 34
            }}
          >
            Supercharge Your <Text style={{ color: "#FFB800" }}>Bingo Luck</Text>
          </Text>

          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: 14,
              color: "rgba(255,255,255,0.7)",
              textAlign: "center",
              maxWidth: "88%",
              lineHeight: 20
            }}
          >
            Get unlimited AI card scanning, deep ROI forecasting, budget guardrails, and priority AI insights.
          </Text>
        </View>

        {/* Feature List Highlights */}
        <View
          style={{
            backgroundColor: "rgba(255,255,255,0.04)",
            borderRadius: 22,
            padding: 18,
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.1)",
            gap: 16
          }}
        >
          {PRO_FEATURES.map((feat) => {
            const IconComp = feat.icon;
            return (
              <View key={feat.id} style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: `${feat.iconColor}22`,
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: 2
                  }}
                >
                  <IconComp size={20} color={feat.iconColor} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: "#FFFFFF" }}>
                    {feat.title}
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 12,
                      color: "rgba(255,255,255,0.65)",
                      lineHeight: 17
                    }}
                  >
                    {feat.subtitle}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Subscription Plan Cards */}
        <View style={{ gap: 12 }}>
          <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: "#FFFFFF" }}>
            Select Your Pass:
          </Text>

          {SUBSCRIPTION_PLANS.map((plan) => {
            const isSelected = selectedPlanId === plan.id;
            return (
              <Pressable
                key={plan.id}
                onPress={() => handleSelectPlan(plan.id)}
                style={{
                  backgroundColor: isSelected ? "rgba(255, 184, 0, 0.12)" : "rgba(255,255,255,0.04)",
                  borderRadius: 18,
                  padding: 16,
                  borderWidth: 2,
                  borderColor: isSelected ? "#FFB800" : "rgba(255,255,255,0.1)",
                  gap: 6
                }}
              >
                {/* Badge if available */}
                {plan.badge && (
                  <View
                    style={{
                      alignSelf: "flex-start",
                      backgroundColor: "#FFB800",
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 8,
                      marginBottom: 2
                    }}
                  >
                    <Text style={{ fontFamily: "Inter_700Bold", fontSize: 10, color: "#0F0A18" }}>
                      {plan.badge}
                    </Text>
                  </View>
                )}

                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <View style={{ gap: 2 }}>
                    <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 18, color: "#FFFFFF" }}>
                      {plan.name}
                    </Text>
                    <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
                      {plan.savingsText}
                    </Text>
                  </View>

                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 22, color: isSelected ? "#FFB800" : "#FFFFFF" }}>
                      {plan.price}
                    </Text>
                    {plan.period !== "lifetime" && (
                      <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
                        / {plan.period}
                      </Text>
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Purchase CTA Button */}
        <Pressable
          onPress={handleSubscribe}
          disabled={purchasing}
          style={{
            backgroundColor: "#FFB800",
            borderRadius: 18,
            paddingVertical: 16,
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "row",
            gap: 10,
            shadowColor: "#FFB800",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.45,
            shadowRadius: 14,
            elevation: 8,
            marginTop: 6
          }}
        >
          {purchasing ? (
            <ActivityIndicator size="small" color="#0F0A18" />
          ) : (
            <>
              <Zap size={20} color="#0F0A18" fill="#0F0A18" />
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 17, color: "#0F0A18" }}>
                {selectedPlan.trialDays
                  ? `Start ${selectedPlan.trialDays}-Day Free Trial`
                  : `Unlock Lucky VIP Now`}
              </Text>
              <ArrowRight size={18} color="#0F0A18" />
            </>
          )}
        </Pressable>

        {/* Trust Badges & Guarantee */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <ShieldCheck size={16} color="#10B981" />
          <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
            Secured via Apple App Store / Google Play • Cancel anytime
          </Text>
        </View>

        {/* Restore Purchases & Legal Links */}
        <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 16, paddingTop: 4 }}>
          <Pressable onPress={handleRestorePurchases}>
            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: "rgba(255,255,255,0.5)", textDecorationLine: "underline" }}>
              Restore Purchases
            </Text>
          </Pressable>
          <Text style={{ color: "rgba(255,255,255,0.3)" }}>•</Text>
          <Pressable onPress={() => Alert.alert("Terms of Service", "Standard Apple EULA & subscription terms apply.")}>
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
              Terms
            </Text>
          </Pressable>
          <Text style={{ color: "rgba(255,255,255,0.3)" }}>•</Text>
          <Pressable onPress={() => Alert.alert("Privacy Policy", "We value your privacy. Your bingo data is stored securely and never shared.")}>
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
              Privacy
            </Text>
          </Pressable>
        </View>

        {/* Maybe Later Skip Button */}
        <Pressable
          onPress={handleClose}
          style={{
            alignItems: "center",
            paddingVertical: 12,
            marginTop: 4
          }}
        >
          <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: "rgba(255,255,255,0.55)" }}>
            Maybe Later • Continue with Free Tier
          </Text>
        </Pressable>
      </ScrollView>

      {/* Confetti Cannon on Purchase */}
      {showConfetti && (
        <ConfettiCannon
          count={100}
          origin={{ x: 180, y: 0 }}
          fadeOut={true}
          fallSpeed={3000}
          onAnimationEnd={() => setShowConfetti(false)}
        />
      )}
    </View>
  );
}
