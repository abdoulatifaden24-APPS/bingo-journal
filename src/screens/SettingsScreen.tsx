import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import {
  Moon,
  Sun,
  Download,
  Trash2,
  Check,
  User,
  Sparkles,
  LogOut,
  Database,
  Wifi,
  WifiOff,
  CloudUpload,
  RefreshCw,
  Palette,
  PartyPopper,
  Trophy,
  ChevronRight,
  Cpu,
  Key,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff
} from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useGameStore } from "@/store/useGameStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useSyncStore } from "@/store/useSyncStore";
import { useAchievementStore } from "@/store/useAchievementStore";
import { useTheme, PRESET_THEMES, PresetTheme } from "@/context/ThemeContext";
import {
  getSupabaseCredentials,
  updateSupabaseConfig,
  testSupabaseConnection
} from "@/lib/supabase";
import { testGeminiConnection, GeminiTestResult } from "@/services/geminiService";
import { exportAndShare } from "@/utils/csvExport";
import { formatDateTime } from "@/utils/format";

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  const palette = useSettingsStore((s) => s.palette);
  return (
    <View
      style={{
        backgroundColor: palette.surface,
        borderRadius: 20,
        padding: 18,
        borderWidth: 1,
        borderColor: palette.border,
        gap: 14
      }}
    >
      <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>{title}</Text>
      {children}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Theme Picker Sub-component
// ─────────────────────────────────────────────────────────────────────────────
const THEME_ORDER: PresetTheme[] = ["Emerald", "Gold", "Neon Party", "Ocean"];

function ThemePickerSection() {
  const palette = useSettingsStore((s) => s.palette);
  const { theme: activeTheme, setTheme, isCelebrationEnabled, setCelebrationEnabled, triggerCelebration } = useTheme();

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Palette size={14} color={palette.textMuted} />
        <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
          PRESET COLOR THEME
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {THEME_ORDER.map((id) => {
          const def = PRESET_THEMES[id];
          const isActive = activeTheme === id;
          return (
            <Animated.View
              key={id}
              entering={FadeInDown.duration(300).delay(THEME_ORDER.indexOf(id) * 60)}
              style={{ width: "47%" }}
            >
              <Pressable
                onPress={() => {
                  try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
                  setTheme(id);
                }}
                style={({ pressed }) => ({
                  borderRadius: 16,
                  overflow: "hidden",
                  borderWidth: isActive ? 2.5 : 1,
                  borderColor: isActive ? def.accent : palette.border,
                  opacity: pressed ? 0.85 : 1,
                  shadowColor: isActive ? def.accent : "transparent",
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isActive ? 0.5 : 0,
                  shadowRadius: 8,
                  elevation: isActive ? 4 : 0
                })}
              >
                {/* Color swatch preview bar */}
                <View
                  style={{
                    height: 44,
                    backgroundColor: def.background,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    paddingHorizontal: 10,
                    gap: 6
                  }}
                >
                  {/* Accent dot */}
                  <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: def.accent }} />
                  {/* Surface dot */}
                  <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: def.surface, borderWidth: 1, borderColor: def.border }} />
                  {isActive && (
                    <View
                      style={{
                        position: "absolute",
                        left: 10,
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: def.accent,
                        alignItems: "center",
                        justifyContent: "center"
                      }}
                    >
                      <Check size={13} color={def.background} />
                    </View>
                  )}
                </View>

                {/* Theme info */}
                <View
                  style={{
                    backgroundColor: palette.surface,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    gap: 2
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_700Bold",
                      fontSize: 12,
                      color: isActive ? def.accent : palette.textPrimary
                    }}
                  >
                    {def.name}
                  </Text>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                    {def.description}
                  </Text>
                </View>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>

      {/* Celebration Effects Toggle */}
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: palette.border,
          paddingTop: 12,
          gap: 10
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <PartyPopper size={14} color={palette.textMuted} />
          <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
            VICTORY CONFETTI
          </Text>
        </View>

        <Pressable
          onPress={() => {
            try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
            setCelebrationEnabled(!isCelebrationEnabled);
            if (!isCelebrationEnabled) {
              // Fire a preview burst when enabling
              setTimeout(() => triggerCelebration(50), 300);
            }
          }}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: isCelebrationEnabled ? `${palette.accent}18` : palette.surfaceAlt,
            borderRadius: 14,
            padding: 14,
            borderWidth: 1,
            borderColor: isCelebrationEnabled ? `${palette.accent}55` : palette.border,
            opacity: pressed ? 0.75 : 1
          })}
        >
          <View style={{ gap: 2 }}>
            <Text style={{ fontFamily: "Inter_700Bold", fontSize: 13, color: palette.textPrimary }}>
              {isCelebrationEnabled ? "🎉 Confetti Bursts Enabled" : "🔕 Confetti Disabled"}
            </Text>
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
              Shoots confetti when you log a winning session
            </Text>
          </View>
          <View
            style={{
              width: 44,
              height: 26,
              borderRadius: 13,
              backgroundColor: isCelebrationEnabled ? palette.accent : palette.border,
              alignItems: isCelebrationEnabled ? "flex-end" : "flex-start",
              justifyContent: "center",
              paddingHorizontal: 3
            }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                backgroundColor: "#FFFFFF"
              }}
            />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const navigation = useNavigation<any>();
  const palette = useSettingsStore((s) => s.palette);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const currencySymbol = useSettingsStore((s) => s.currencySymbol);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const setCurrencySymbol = useSettingsStore((s) => s.setCurrencySymbol);

  const games = useGameStore((s) => s.games);
  const resetAllData = useGameStore((s) => s.resetAllData);

  const evaluation = useAchievementStore((s) => s.evaluation);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  // Sync Store
  const isOnline = useSyncStore((s) => s.isOnline);
  const isSyncing = useSyncStore((s) => s.isSyncing);
  const unsyncedCount = useSyncStore((s) => s.unsyncedCount);
  const lastSyncedAt = useSyncStore((s) => s.lastSyncedAt);
  const triggerSync = useSyncStore((s) => s.triggerSync);

  const [currencyInput, setCurrencyInput] = useState(currencySymbol);
  const [exporting, setExporting] = useState<"csv" | "json" | null>(null);

  // Supabase Config States
  const [supabaseUrl, setSupabaseUrl] = useState("");
  const [supabaseKey, setSupabaseKey] = useState("");
  const [testingConnection, setTestingConnection] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    const creds = getSupabaseCredentials();
    setSupabaseUrl(creds.url);
    setSupabaseKey(creds.anonKey);
  }, []);

  async function handleManualSync() {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    const result = await triggerSync();
    if (result.success) {
      Alert.alert("Sync Complete", `Pushed: ${result.pushedCount} updates, Pulled: ${result.pulledCount} updates.`);
    } else {
      Alert.alert("Sync Notice", result.error || "Unable to complete cloud sync.");
    }
  }

  async function handleSaveSupabaseConfig() {
    setSavingConfig(true);
    try {
      const configured = await updateSupabaseConfig(supabaseUrl, supabaseKey);
      Alert.alert("Supabase Settings Saved", configured ? "Credentials successfully updated." : "Cleared custom credentials.");
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleTestConnection() {
    setTestingConnection(true);
    try {
      const res = await testSupabaseConnection();
      Alert.alert(res.success ? "Connection Successful" : "Connection Issue", res.message);
    } finally {
      setTestingConnection(false);
    }
  }

  // Gemini AI States
  const geminiApiKey = useSettingsStore((s) => s.geminiApiKey);
  const geminiModel = useSettingsStore((s) => s.geminiModel);
  const setGeminiApiKey = useSettingsStore((s) => s.setGeminiApiKey);
  const setGeminiModel = useSettingsStore((s) => s.setGeminiModel);

  const [geminiKeyInput, setGeminiKeyInput] = useState(geminiApiKey || "");
  const [selectedGeminiModel, setSelectedGeminiModel] = useState(geminiModel || "gemini-2.5-flash");
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiTestStatus, setGeminiTestStatus] = useState<GeminiTestResult | null>(null);
  const [savingGemini, setSavingGemini] = useState(false);

  useEffect(() => {
    setGeminiKeyInput(geminiApiKey || "");
    setSelectedGeminiModel(geminiModel || "gemini-2.5-flash");
  }, [geminiApiKey, geminiModel]);

  async function handleSaveGeminiConfig() {
    setSavingGemini(true);
    try {
      await setGeminiApiKey(geminiKeyInput.trim());
      await setGeminiModel(selectedGeminiModel);
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}
      Alert.alert(
        "✨ Gemini Settings Saved",
        geminiKeyInput.trim()
          ? `Lucky AI is now connected to Google Gemini (${selectedGeminiModel})!`
          : "Gemini API key cleared. Lucky AI will use the smart offline engine."
      );
    } catch (e: any) {
      Alert.alert("Save Error", e?.message || "Failed to save Gemini settings.");
    } finally {
      setSavingGemini(false);
    }
  }

  async function handleTestGeminiConfig() {
    if (!geminiKeyInput.trim()) {
      Alert.alert("API Key Required", "Please enter a Gemini API Key first to test connectivity.");
      return;
    }
    setTestingGemini(true);
    setGeminiTestStatus(null);
    try {
      const res = await testGeminiConnection(geminiKeyInput.trim(), selectedGeminiModel);
      setGeminiTestStatus(res);
      if (res.success) {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch {}
        Alert.alert("Gemini Connected! 🎉", res.message);
      } else {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } catch {}
        Alert.alert("Connection Failed", res.message);
      }
    } catch (err: any) {
      setGeminiTestStatus({
        success: false,
        model: selectedGeminiModel,
        message: err?.message || "Failed to connect to Google Gemini API",
        error: err?.message
      });
    } finally {
      setTestingGemini(false);
    }
  }

  async function handleExport(format: "csv" | "json") {
    if (games.length === 0) {
      Alert.alert("Nothing to export", "Log a few games first, then export your history.");
      return;
    }
    setExporting(format);
    try {
      await exportAndShare(games, format);
    } catch (error) {
      Alert.alert("Export failed", "Something went wrong while preparing your file.");
    } finally {
      setExporting(null);
    }
  }

  function handleReset() {
    Alert.alert(
      "Clear all data?",
      "This permanently deletes every logged game. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Clear Everything", style: "destructive", onPress: () => resetAllData() }
      ]
    );
  }

  function handleLogout() {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: () => logout()
      }
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 48 }}>
        <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 26 }}>
          Settings
        </Text>

        {/* Account & Subscription Card */}
        <SectionCard title="Account & Subscription">
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              backgroundColor: palette.surfaceAlt,
              borderRadius: 14,
              padding: 12
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: `${palette.accent}25`,
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <User size={20} color={palette.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{ color: palette.textPrimary, fontFamily: "Inter_700Bold", fontSize: 14 }}
                numberOfLines={1}
              >
                {user?.email || "Bingo Player"}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                <Sparkles size={12} color={palette.accent} />
                <Text style={{ color: palette.accent, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                  48-Hr Free Trial Active
                </Text>
              </View>
            </View>
          </View>

          <Pressable
            onPress={handleLogout}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              backgroundColor: palette.surfaceAlt,
              borderRadius: 14,
              paddingVertical: 12,
              borderWidth: 1,
              borderColor: palette.border
            }}
          >
            <LogOut size={16} color={palette.textSecondary} />
            <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
              Log Out
            </Text>
          </Pressable>
        </SectionCard>

        {/* Supabase & Cloud Sync Section */}
        <SectionCard title="SQLite & Supabase Cloud Sync">
          {/* Storage Architecture Pill */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              backgroundColor: palette.surfaceAlt,
              borderRadius: 14,
              padding: 12
            }}
          >
            <Database size={20} color={palette.accent} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.textPrimary, fontFamily: "Inter_700Bold", fontSize: 13 }}>
                Offline-First Local Storage
              </Text>
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>
                0ms latency device SQLite + background Supabase sync
              </Text>
            </View>
          </View>

          {/* Live Status Indicators */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: palette.surfaceAlt,
                borderRadius: 14,
                padding: 12,
                gap: 4
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                {isOnline ? <Wifi size={14} color={palette.success} /> : <WifiOff size={14} color={palette.danger} />}
                <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                  NETWORK
                </Text>
              </View>
              <Text
                style={{
                  color: isOnline ? palette.success : palette.danger,
                  fontFamily: "Inter_700Bold",
                  fontSize: 14
                }}
              >
                {isOnline ? "Online" : "Offline"}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: palette.surfaceAlt,
                borderRadius: 14,
                padding: 12,
                gap: 4
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <CloudUpload size={14} color={unsyncedCount > 0 ? "#FFB800" : palette.success} />
                <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                  UNSYNCED
                </Text>
              </View>
              <Text
                style={{
                  color: unsyncedCount > 0 ? "#FFB800" : palette.success,
                  fontFamily: "Inter_700Bold",
                  fontSize: 14
                }}
              >
                {unsyncedCount > 0 ? `${unsyncedCount} Pending` : "All Synced"}
              </Text>
            </View>
          </View>

          {/* Last Sync Info */}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
              Last Synced:
            </Text>
            <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
              {lastSyncedAt ? formatDateTime(lastSyncedAt) : "Not yet synced"}
            </Text>
          </View>

          {/* Sync Now Button */}
          <Pressable
            onPress={handleManualSync}
            disabled={isSyncing}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              backgroundColor: palette.accent,
              borderRadius: 14,
              paddingVertical: 13,
              opacity: isSyncing ? 0.7 : 1
            }}
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color="#0F0A18" />
            ) : (
              <RefreshCw size={16} color="#0F0A18" />
            )}
            <Text style={{ color: "#0F0A18", fontFamily: "Inter_700Bold", fontSize: 14 }}>
              {isSyncing ? "Syncing with Supabase..." : "Sync Now"}
            </Text>
          </Pressable>

          {/* Supabase Custom Configuration */}
          <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 12 }}>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
              SUPABASE PROJECT CREDENTIALS
            </Text>

            <View style={{ gap: 6 }}>
              <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 12 }}>
                Project URL
              </Text>
              <TextInput
                value={supabaseUrl}
                onChangeText={setSupabaseUrl}
                placeholder="https://xyzcompany.supabase.co"
                placeholderTextColor={palette.textMuted}
                autoCapitalize="none"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 12,
                  padding: 12,
                  color: palette.textPrimary,
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 12 }}>
                Anon Public Key
              </Text>
              <TextInput
                value={supabaseKey}
                onChangeText={setSupabaseKey}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                placeholderTextColor={palette.textMuted}
                autoCapitalize="none"
                secureTextEntry
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 12,
                  padding: 12,
                  color: palette.textPrimary,
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              />
            </View>

            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable
                onPress={handleSaveSupabaseConfig}
                disabled={savingConfig}
                style={{
                  flex: 1,
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 12,
                  paddingVertical: 10,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              >
                <Text style={{ color: palette.textPrimary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                  Save Keys
                </Text>
              </Pressable>

              <Pressable
                onPress={handleTestConnection}
                disabled={testingConnection}
                style={{
                  flex: 1,
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 12,
                  paddingVertical: 10,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              >
                {testingConnection ? (
                  <ActivityIndicator size="small" color={palette.accent} />
                ) : (
                  <Text style={{ color: palette.accent, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                    Test Connection
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </SectionCard>

        {/* Google Gemini AI Assistant Section */}
        <SectionCard title="Google Gemini AI Assistant">
          {/* Header Status Banner */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              backgroundColor: geminiApiKey ? `${palette.accent}18` : palette.surfaceAlt,
              borderRadius: 14,
              padding: 14,
              borderWidth: 1,
              borderColor: geminiApiKey ? `${palette.accent}40` : palette.border
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: geminiApiKey ? `${palette.accent}25` : palette.surface,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1.5,
                borderColor: geminiApiKey ? palette.accent : palette.border
              }}
            >
              <Cpu size={22} color={geminiApiKey ? palette.accent : palette.textMuted} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 15 }}>
                  {geminiApiKey ? "Gemini 2.5 Flash Online" : "Smart Offline Engine"}
                </Text>
                {geminiApiKey && (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: palette.success
                    }}
                  />
                )}
              </View>
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>
                {geminiApiKey
                  ? `Active Model: ${selectedGeminiModel}`
                  : "Enter a Google AI Studio API key to enable live Gemini cloud reasoning"}
              </Text>
            </View>
          </View>

          {/* Model Selector */}
          <View style={{ gap: 8 }}>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
              GEMINI MODEL
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {[
                { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash ⚡" },
                { id: "gemini-1.5-flash", label: "Gemini 1.5 Flash" }
              ].map((m) => {
                const isSelected = selectedGeminiModel === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setSelectedGeminiModel(m.id)}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      paddingHorizontal: 8,
                      borderRadius: 12,
                      backgroundColor: isSelected ? `${palette.accent}22` : palette.surfaceAlt,
                      borderWidth: 1.5,
                      borderColor: isSelected ? palette.accent : palette.border,
                      alignItems: "center"
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: isSelected ? "Inter_700Bold" : "Inter_500Medium",
                        fontSize: 12,
                        color: isSelected ? palette.accent : palette.textSecondary
                      }}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* API Key Input */}
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                GOOGLE AI STUDIO API KEY
              </Text>
              <Pressable
                onPress={() => setShowGeminiKey(!showGeminiKey)}
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                {showGeminiKey ? <EyeOff size={13} color={palette.textMuted} /> : <Eye size={13} color={palette.textMuted} />}
                <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>
                  {showGeminiKey ? "Hide" : "Show"}
                </Text>
              </Pressable>
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: palette.surfaceAlt,
                borderRadius: 12,
                paddingHorizontal: 12,
                borderWidth: 1,
                borderColor: palette.border
              }}
            >
              <Key size={15} color={palette.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                value={geminiKeyInput}
                onChangeText={setGeminiKeyInput}
                placeholder="AIzaSy..."
                placeholderTextColor={palette.textMuted}
                secureTextEntry={!showGeminiKey}
                autoCapitalize="none"
                autoCorrect={false}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  color: palette.textPrimary,
                  fontFamily: "Inter_400Regular",
                  fontSize: 13
                }}
              />
            </View>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>
              Get a free API key at aistudio.google.com. Stored securely on your device.
            </Text>
          </View>

          {/* Test Status Notice */}
          {geminiTestStatus && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                backgroundColor: geminiTestStatus.success ? `${palette.success}18` : `${palette.danger}18`,
                borderRadius: 12,
                padding: 10,
                borderWidth: 1,
                borderColor: geminiTestStatus.success ? palette.success : palette.danger
              }}
            >
              {geminiTestStatus.success ? (
                <CheckCircle2 size={16} color={palette.success} />
              ) : (
                <AlertCircle size={16} color={palette.danger} />
              )}
              <Text
                style={{
                  flex: 1,
                  color: geminiTestStatus.success ? palette.success : palette.danger,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 12
                }}
              >
                {geminiTestStatus.message}
              </Text>
            </View>
          )}

          {/* Action Buttons */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable
              onPress={handleTestGeminiConfig}
              disabled={testingGemini}
              style={{
                flex: 1,
                backgroundColor: palette.surfaceAlt,
                borderRadius: 12,
                paddingVertical: 12,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: palette.border
              }}
            >
              {testingGemini ? (
                <ActivityIndicator size="small" color={palette.accent} />
              ) : (
                <Text style={{ color: palette.accent, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                  Test Gemini
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={handleSaveGeminiConfig}
              disabled={savingGemini}
              style={{
                flex: 1,
                backgroundColor: palette.accent,
                borderRadius: 12,
                paddingVertical: 12,
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <Text style={{ color: "#0F0A18", fontFamily: "Inter_700Bold", fontSize: 12 }}>
                {savingGemini ? "Saving..." : "Save Settings"}
              </Text>
            </Pressable>
          </View>

          {/* Capabilities Highlights */}
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: palette.border,
              paddingTop: 12,
              gap: 6
            }}
          >
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
              GEMINI ASSISTANT ABILITIES
            </Text>
            <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 16 }}>
              • <Text style={{ fontFamily: "Inter_700Bold" }}>Session Logging:</Text> "I play a game for 160 an I won 3200" logs buy-in & win immediately.{"\n"}
              • <Text style={{ fontFamily: "Inter_700Bold" }}>Location Tracking:</Text> Asks "Where did you play?" to log your venue into history.{"\n"}
              • <Text style={{ fontFamily: "Inter_700Bold" }}>Smart Budgeting:</Text> Computes rent, essential bills, money on the side (savings vault), and safe bankroll.
            </Text>
          </View>
        </SectionCard>

        <SectionCard title="Player Rank & Achievements">
          <Pressable
            onPress={() => {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } catch {}
              navigation.navigate("Achievements");
            }}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: palette.surfaceAlt,
              borderRadius: 14,
              padding: 14,
              borderWidth: 1,
              borderColor: `${palette.accent}40`,
              opacity: pressed ? 0.8 : 1
            })}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: `${palette.accent}20`,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1.5,
                  borderColor: palette.accent
                }}
              >
                <Text style={{ fontSize: 22 }}>{evaluation.rank.badgeEmoji}</Text>
              </View>
              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: palette.textPrimary }}>
                  Level {evaluation.rank.level} · {evaluation.rank.title}
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                  {evaluation.unlockedCount} of {evaluation.totalCount} Badges Unlocked ({evaluation.rank.currentXP} XP)
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={palette.textMuted} />
          </Pressable>
        </SectionCard>

        <SectionCard title="Appearance">
          <View style={{ flexDirection: "row", gap: 10 }}>
            <ModeButton mode="dark" icon={<Moon size={16} />} active={themeMode === "dark"} onPress={() => setThemeMode("dark")} />
            <ModeButton mode="light" icon={<Sun size={16} />} active={themeMode === "light"} onPress={() => setThemeMode("light")} />
          </View>

          <ThemePickerSection />
        </SectionCard>

        <SectionCard title="Currency">
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <TextInput
              value={currencyInput}
              onChangeText={setCurrencyInput}
              onBlur={() => currencyInput.trim() && setCurrencySymbol(currencyInput.trim())}
              maxLength={3}
              style={{
                backgroundColor: palette.surfaceAlt,
                borderRadius: 12,
                padding: 12,
                width: 64,
                textAlign: "center",
                color: palette.textPrimary,
                fontFamily: "Baloo2_700Bold",
                fontSize: 16,
                borderWidth: 1,
                borderColor: palette.border
              }}
            />
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 13, flex: 1 }}>
              Symbol shown before every amount, e.g. {currencyInput || "$"}25.00
            </Text>
          </View>
        </SectionCard>

        <SectionCard title="Export Data">
          <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 13 }}>
            Save your full game log to share or back up.
          </Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <ExportButton label="CSV" loading={exporting === "csv"} onPress={() => handleExport("csv")} />
            <ExportButton label="JSON" loading={exporting === "json"} onPress={() => handleExport("json")} />
          </View>
        </SectionCard>

        <SectionCard title="Danger Zone">
          <Pressable
            onPress={handleReset}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              backgroundColor: `${palette.danger}22`,
              borderRadius: 14,
              paddingVertical: 14,
              borderWidth: 1,
              borderColor: palette.danger
            }}
          >
            <Trash2 size={16} color={palette.danger} />
            <Text style={{ color: palette.danger, fontFamily: "Inter_700Bold", fontSize: 14 }}>
              Clear / Reset Database
            </Text>
          </Pressable>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function ModeButton({
  mode,
  icon,
  active,
  onPress
}: {
  mode: "dark" | "light";
  icon: React.ReactElement<{ color?: string }>;
  active: boolean;
  onPress: () => void;
}) {
  const palette = useSettingsStore((s) => s.palette);
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingVertical: 12,
        borderRadius: 14,
        backgroundColor: active ? palette.accentSoft : palette.surfaceAlt,
        borderWidth: 1,
        borderColor: active ? palette.accent : palette.border
      }}
    >
      {React.cloneElement(icon, { color: active ? palette.accent : palette.textMuted })}
      <Text
        style={{
          color: active ? palette.accent : palette.textMuted,
          fontFamily: "Inter_600SemiBold",
          fontSize: 13,
          textTransform: "capitalize"
        }}
      >
        {mode}
      </Text>
    </Pressable>
  );
}

function ExportButton({ label, loading, onPress }: { label: string; loading: boolean; onPress: () => void }) {
  const palette = useSettingsStore((s) => s.palette);
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingVertical: 14,
        borderRadius: 14,
        backgroundColor: palette.surfaceAlt,
        borderWidth: 1,
        borderColor: palette.border
      }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.accent} />
      ) : (
        <Download size={16} color={palette.accent} />
      )}
      <Text style={{ color: palette.textPrimary, fontFamily: "Inter_700Bold", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}
