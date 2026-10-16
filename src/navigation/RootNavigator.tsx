import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { LayoutGrid, History as HistoryIcon, BarChart2, Settings as SettingsIcon, CalendarDays, Sparkles, WalletCards } from "lucide-react-native";
import { RootStackParamList, MainTabsParamList } from "./types";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAuthStore } from "@/store/useAuthStore";

import WelcomeScreen from "@/screens/WelcomeScreen";
import AuthScreen from "@/screens/AuthScreen";
import DashboardScreen from "@/screens/DashboardScreen";
import BudgetScreen from "@/screens/BudgetScreen";
import CalendarScreen from "@/screens/CalendarScreen";
import AnalyticsScreen from "@/screens/AnalyticsScreen";
import HistoryScreen from "@/screens/HistoryScreen";
import StatisticsScreen from "@/screens/StatisticsScreen";
import MyLuckySymbolScreen from "@/screens/MyLuckySymbolScreen";
import SettingsScreen from "@/screens/SettingsScreen";
import LogGameScreen from "@/screens/LogGameScreen";
import GameDetailScreen from "@/screens/GameDetailScreen";
import StatsScreen from "@/screens/StatsScreen";
import CalendarChallengeScreen from "@/screens/CalendarChallengeScreen";
import AchievementsScreen from "@/screens/AchievementsScreen";
import PaywallScreen from "@/screens/PaywallScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabsParamList>();

function MainTabs() {
  const palette = useSettingsStore((s) => s.palette);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          height: 64,
          paddingBottom: 10,
          paddingTop: 8
        },
        tabBarLabelStyle: {
          fontFamily: "Inter_600SemiBold",
          fontSize: 11
        }
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ tabBarIcon: ({ color, size }) => <LayoutGrid color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Budget"
        component={BudgetScreen}
        options={{
          tabBarLabel: "Budget",
          tabBarIcon: ({ color, size }) => <WalletCards color={color} size={size} />
        }}
      />
      <Tab.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{ tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{
          tabBarLabel: "Analytics",
          tabBarIcon: ({ color, size }) => <BarChart2 color={color} size={size} />
        }}
      />
      <Tab.Screen
        name="MyLuckySymbol"
        component={MyLuckySymbolScreen}
        options={{
          tabBarLabel: "Lucky",
          tabBarIcon: ({ color, size }) => <Sparkles color={color} size={size} />
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarIcon: ({ color, size }) => <SettingsIcon color={color} size={size} /> }}
      />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const palette = useSettingsStore((s) => s.palette);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        // Auth Stack
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen
            name="Auth"
            component={AuthScreen}
            options={{
              headerShown: true,
              headerTitle: "Account & Trial",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
        </>
      ) : (
        // App Stack
        <>
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen
            name="LogGame"
            component={LogGameScreen}
            options={{
              presentation: "modal",
              headerShown: true,
              headerTitle: "Log a Game",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary
            }}
          />
          <Stack.Screen
            name="GameDetail"
            component={GameDetailScreen}
            options={{
              headerShown: true,
              headerTitle: "Game Details",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="StatsScreen"
            component={StatsScreen}
            options={{
              headerShown: true,
              headerTitle: "Win / Loss Stats",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="Stats"
            component={StatsScreen}
            options={{
              headerShown: true,
              headerTitle: "Win / Loss Stats",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="CalendarChallenge"
            component={CalendarChallengeScreen}
            options={{
              headerShown: true,
              headerTitle: "Bingo Challenge Card",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="MyLuckySymbol"
            component={MyLuckySymbolScreen}
            options={{
              headerShown: true,
              headerTitle: "My Lucky Symbols",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="Achievements"
            component={AchievementsScreen}
            options={{
              headerShown: true,
              headerTitle: "Achievements & Badges",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="Budget"
            component={BudgetScreen}
            options={{
              headerShown: true,
              headerTitle: "Budget & Cashflow",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="Analytics"
            component={AnalyticsScreen}
            options={{
              headerShown: true,
              headerTitle: "Analytics & History",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="History"
            component={HistoryScreen}
            options={{
              headerShown: true,
              headerTitle: "Game History",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="Statistics"
            component={StatisticsScreen}
            options={{
              headerShown: true,
              headerTitle: "Statistics & Insights",
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.textPrimary,
              headerBackTitle: "Back"
            }}
          />
          <Stack.Screen
            name="Paywall"
            component={PaywallScreen}
            options={{
              presentation: "modal",
              headerShown: false
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
