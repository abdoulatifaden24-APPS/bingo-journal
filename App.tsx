import "react-native-gesture-handler";
import React, { useEffect, useState, useCallback } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts as useBalooFonts,
  Baloo2_700Bold
} from "@expo-google-fonts/baloo-2";
import {
  useFonts as useInterFonts,
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold
} from "@expo-google-fonts/inter";

import RootNavigator from "@/navigation/RootNavigator";
import { initDatabase } from "@/db/database";
import { initSupabase } from "@/lib/supabase";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useBackgroundSync } from "@/hooks/useBackgroundSync";
import { initNotificationService } from "@/services/notificationService";
import { ThemeProvider } from "@/context/ThemeContext";
import { useAchievementStore } from "@/store/useAchievementStore";
import { useBudgetStore } from "@/store/useBudgetStore";

SplashScreen.preventAutoHideAsync().catch(() => {});

function MainAppShell() {
  // Mount background synchronization hook to listen to connectivity & app state
  useBackgroundSync();

  const palette = useSettingsStore((s) => s.palette);
  const themeMode = useSettingsStore((s) => s.themeMode);

  const navTheme = {
    ...(themeMode === "dark" ? DarkTheme : DefaultTheme),
    colors: {
      ...(themeMode === "dark" ? DarkTheme.colors : DefaultTheme.colors),
      background: palette.background,
      card: palette.surface,
      border: palette.border,
      text: palette.textPrimary,
      primary: palette.accent
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar style={themeMode === "dark" ? "light" : "dark"} />
      <NavigationContainer theme={navTheme}>
        <RootNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [balooLoaded] = useBalooFonts({ Baloo2_700Bold });
  const [interLoaded] = useInterFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });

  const refreshGames = useGameStore((s) => s.refresh);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadAuth = useAuthStore((s) => s.loadAuth);
  const loadAchievements = useAchievementStore((s) => s.loadAcknowledged);
  const loadBudget = useBudgetStore((s) => s.loadBudget);

  useEffect(() => {
    (async () => {
      await initDatabase();
      await initSupabase();
      await Promise.all([
        loadSettings(),
        refreshGames(),
        loadAuth(),
        loadAchievements(),
        loadBudget(),
        initNotificationService().catch(() => {})
      ]);
      setDbReady(true);
    })();
  }, [loadSettings, refreshGames, loadAuth, loadAchievements, loadBudget]);

  const fontsReady = balooLoaded && interLoaded;
  const appReady = fontsReady && dbReady;

  const onLayoutRootView = useCallback(async () => {
    if (appReady) {
      await SplashScreen.hideAsync();
    }
  }, [appReady]);

  if (!appReady) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0F0A18" }}>
        <ActivityIndicator size="large" color="#FF2E93" />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <MainAppShell />
      </GestureHandlerRootView>
    </ThemeProvider>
  );
}

