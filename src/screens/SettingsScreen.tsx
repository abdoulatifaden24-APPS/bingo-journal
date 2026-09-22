import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
  RefreshCw
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useGameStore } from "@/store/useGameStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useSyncStore } from "@/store/useSyncStore";
import {
  getSupabaseCredentials,
  updateSupabaseConfig,
  testSupabaseConnection
} from "@/lib/supabase";
import { ThemeAccent } from "@/types";
import { ACCENT_HEX, ACCENT_LABELS } from "@/constants/options";
import { exportAndShare } from "@/utils/csvExport";
import { formatDateTime } from "@/utils/format";

const ACCENTS: ThemeAccent[] = ["pink", "cyan", "gold", "purple"];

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

export default function SettingsScreen() {
  const palette = useSettingsStore((s) => s.palette);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const accent = useSettingsStore((s) => s.accent);
  const currencySymbol = useSettingsStore((s) => s.currencySymbol);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const setAccent = useSettingsStore((s) => s.setAccent);
  const setCurrencySymbol = useSettingsStore((s) => s.setCurrencySymbol);

  const games = useGameStore((s) => s.games);
  const resetAllData = useGameStore((s) => s.resetAllData);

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

        <SectionCard title="Appearance">
          <View style={{ flexDirection: "row", gap: 10 }}>
            <ModeButton mode="dark" icon={<Moon size={16} />} active={themeMode === "dark"} onPress={() => setThemeMode("dark")} />
            <ModeButton mode="light" icon={<Sun size={16} />} active={themeMode === "light"} onPress={() => setThemeMode("light")} />
          </View>

          <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
            DAUBER ACCENT COLOR
          </Text>
          <View style={{ flexDirection: "row", gap: 14 }}>
            {ACCENTS.map((a) => (
              <Pressable key={a} onPress={() => setAccent(a)} style={{ alignItems: "center", gap: 6 }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: ACCENT_HEX[a],
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: accent === a ? 3 : 0,
                    borderColor: palette.textPrimary
                  }}
                >
                  {accent === a && <Check size={16} color="#0F0A18" />}
                </View>
                <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 10 }}>
                  {ACCENT_LABELS[a]}
                </Text>
              </Pressable>
            ))}
          </View>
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
