import React, { useEffect, useMemo, useState, useCallback } from "react";
import { View, Text, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CalendarDays, Wallet, StickyNote, Plus, Sparkles, Trophy, ArrowRight } from "lucide-react-native";
import { useGameStore } from "@/store/useGameStore";
import { useCalendarStore } from "@/store/useCalendarStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getSetting } from "@/db/database";
import { RootStackParamList } from "@/navigation/types";
import CalendarGrid from "@/components/CalendarGrid";
import LuckyDayBanner from "@/components/LuckyDayBanner";
import GameListItem from "@/components/GameListItem";
import PrimaryButton from "@/components/PrimaryButton";
import { computeDaySummaries, computeLuckyDayInsight, netProfitOf } from "@/utils/stats";
import { toDateKey, todayKey, keyToDate } from "@/utils/dateKey";
import { formatSignedCurrency } from "@/utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function CalendarScreen() {
  const navigation = useNavigation<Nav>();
  const games = useGameStore((s) => s.games);
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);

  const notesByDate = useCalendarStore((s) => s.notesByDate);
  const loadRange = useCalendarStore((s) => s.loadRange);
  const saveNote = useCalendarStore((s) => s.saveNote);
  const removeNote = useCalendarStore((s) => s.removeNote);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayKey());

  const [noteDraft, setNoteDraft] = useState("");
  const [budgetDraft, setBudgetDraft] = useState("");
  const [dirty, setDirty] = useState(false);
  const [challengeProgress, setChallengeProgress] = useState<{ completed: number; bingos: number } | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const saved = await getSetting<Array<{ completed: boolean }>>("bingo_calendar_challenge_v2");
          if (saved && Array.isArray(saved) && saved.length === 25) {
            const completed = saved.filter((t) => t.completed).length;
            let bingos = 0;
            for (let r = 0; r < 5; r++) {
              if ([0, 1, 2, 3, 4].every((c) => saved[r * 5 + c]?.completed)) bingos++;
            }
            for (let c = 0; c < 5; c++) {
              if ([0, 1, 2, 3, 4].every((r) => saved[r * 5 + c]?.completed)) bingos++;
            }
            if ([0, 6, 12, 18, 24].every((i) => saved[i]?.completed)) bingos++;
            if ([4, 8, 12, 16, 20].every((i) => saved[i]?.completed)) bingos++;
            setChallengeProgress({ completed, bingos });
          } else {
            setChallengeProgress({ completed: 1, bingos: 0 });
          }
        } catch {
          setChallengeProgress({ completed: 1, bingos: 0 });
        }
      })();
    }, [])
  );

  useEffect(() => {
    const rangeStart = `${year}-${String(month + 1).padStart(2, "0")}-01`;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const rangeEnd = `${year}-${String(month + 1).padStart(2, "0")}-${String(daysInMonth).padStart(2, "0")}`;
    loadRange(rangeStart, rangeEnd);
  }, [year, month, loadRange]);

  const existingNote = notesByDate[selectedDate] ?? null;

  useEffect(() => {
    setNoteDraft(existingNote?.note ?? "");
    setBudgetDraft(existingNote?.plannedBudget != null ? String(existingNote.plannedBudget) : "");
    setDirty(false);
  }, [selectedDate, existingNote?.note, existingNote?.plannedBudget]);

  const daySummaries = useMemo(
    () => computeDaySummaries(games, Object.values(notesByDate)),
    [games, notesByDate]
  );

  const luckyDayInsight = useMemo(() => computeLuckyDayInsight(games), [games]);

  const gamesOnSelectedDate = useMemo(
    () => games.filter((g) => toDateKey(g.dateTime) === selectedDate),
    [games, selectedDate]
  );

  const netForSelectedDate = useMemo(
    () => gamesOnSelectedDate.reduce((sum, g) => sum + netProfitOf(g), 0),
    [gamesOnSelectedDate]
  );

  const selectedDateLabel = keyToDate(selectedDate).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
  });

  function goToPrevMonth() {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function goToNextMonth() {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  }

  async function handleSaveNote() {
    const parsedBudget = budgetDraft.trim().length > 0 ? parseFloat(budgetDraft) : null;
    await saveNote(selectedDate, noteDraft, parsedBudget != null && !isNaN(parsedBudget) ? parsedBudget : null);
    setDirty(false);
  }

  async function handleClearNote() {
    await removeNote(selectedDate);
    setNoteDraft("");
    setBudgetDraft("");
    setDirty(false);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={90}
      >
        <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 48 }}>
          <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 26 }}>
            Calendar
          </Text>

          <LuckyDayBanner insight={luckyDayInsight} />

          <CalendarGrid
            year={year}
            month={month}
            daySummaries={daySummaries}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={goToPrevMonth}
            onNextMonth={goToNextMonth}
          />

          {/* Large Prominent 5x5 Bingo Challenge Card */}
          <Pressable
            onPress={() => navigation.navigate("CalendarChallenge")}
            style={({ pressed }) => ({
              backgroundColor: palette.surface,
              borderRadius: 20,
              padding: 18,
              borderWidth: 1.5,
              borderColor: palette.accent,
              gap: 14,
              opacity: pressed ? 0.92 : 1,
              shadowColor: palette.accent,
              shadowOpacity: 0.18,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: 4
            })}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ gap: 4, flex: 1 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    backgroundColor: `${palette.accent}22`,
                    alignSelf: "flex-start",
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: `${palette.accent}50`
                  }}
                >
                  <Trophy size={13} color={palette.accent} />
                  <Text style={{ color: palette.accent, fontFamily: "Inter_700Bold", fontSize: 11, letterSpacing: 0.5 }}>
                    MONTHLY 5×5 CHALLENGE
                  </Text>
                </View>

                <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 20 }}>
                  Bingo Challenge Board
                </Text>

                <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 17 }}>
                  Complete 25 session milestones, snap lucky photos & track your Bingo lines!
                </Text>
              </View>
            </View>

            {/* B-I-N-G-O Mini Preview Balls & Live Score */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: palette.surfaceAlt,
                borderRadius: 14,
                padding: 12,
                borderWidth: 1,
                borderColor: palette.border
              }}
            >
              <View style={{ flexDirection: "row", gap: 6 }}>
                {["B", "I", "N", "G", "O"].map((letter) => (
                  <View
                    key={letter}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: `${palette.accent}30`,
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: 1,
                      borderColor: palette.accent
                    }}
                  >
                    <Text style={{ color: palette.accent, fontFamily: "Baloo2_700Bold", fontSize: 14 }}>
                      {letter}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 15 }}>
                  {challengeProgress ? `${challengeProgress.completed} / 25 Stamped` : "1 / 25 Stamped"}
                </Text>
                <Text style={{ color: palette.success, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                  {challengeProgress && challengeProgress.bingos > 0
                    ? `🎉 ${challengeProgress.bingos} Bingo Line${challengeProgress.bingos === 1 ? "" : "s"}!`
                    : "Tap to stamp board"}
                </Text>
              </View>
            </View>

            {/* Big Action Bar */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                backgroundColor: palette.accent,
                borderRadius: 14,
                paddingVertical: 12,
                paddingHorizontal: 16
              }}
            >
              <Sparkles size={16} color="#0F0A18" />
              <Text style={{ color: "#0F0A18", fontFamily: "Baloo2_700Bold", fontSize: 15 }}>
                Open 5×5 Challenge Board
              </Text>
              <ArrowRight size={16} color="#0F0A18" />
            </View>
          </Pressable>

          <View
            style={{
              backgroundColor: palette.surface,
              borderRadius: 20,
              padding: 18,
              borderWidth: 1,
              borderColor: palette.border,
              gap: 16
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <CalendarDays size={18} color={palette.accent} />
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>
                {selectedDateLabel}
              </Text>
            </View>

            {gamesOnSelectedDate.length > 0 ? (
              <View style={{ gap: 10 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                    {gamesOnSelectedDate.length} game{gamesOnSelectedDate.length > 1 ? "s" : ""} played
                  </Text>
                  <Text
                    style={{
                      color: netForSelectedDate >= 0 ? palette.success : palette.danger,
                      fontFamily: "Baloo2_700Bold",
                      fontSize: 14
                    }}
                  >
                    {formatSignedCurrency(netForSelectedDate, currency)}
                  </Text>
                </View>
                {gamesOnSelectedDate.map((g) => (
                  <GameListItem
                    key={g.id}
                    game={g}
                    onPress={() => navigation.navigate("GameDetail", { gameId: g.id })}
                  />
                ))}
              </View>
            ) : (
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 13 }}>
                No games logged this day yet.
              </Text>
            )}

            <PrimaryButton
              label="Log a Game for This Day"
              variant="outline"
              icon={<Plus size={16} color={palette.accent} />}
              onPress={() => navigation.navigate("LogGame", undefined)}
            />

            <View style={{ height: 1, backgroundColor: palette.border }} />

            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <StickyNote size={15} color={palette.textMuted} />
                <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
                  Note
                </Text>
              </View>
              <TextInput
                value={noteDraft}
                onChangeText={(text) => {
                  setNoteDraft(text);
                  setDirty(true);
                }}
                placeholder="e.g. Play tonight — lucky seat by the window"
                placeholderTextColor={palette.textMuted}
                multiline
                numberOfLines={3}
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 14,
                  padding: 12,
                  minHeight: 70,
                  textAlignVertical: "top",
                  color: palette.textPrimary,
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              />

              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Wallet size={15} color={palette.textMuted} />
                <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
                  Planned Budget ({currency})
                </Text>
              </View>
              <TextInput
                value={budgetDraft}
                onChangeText={(text) => {
                  setBudgetDraft(text);
                  setDirty(true);
                }}
                keyboardType="decimal-pad"
                placeholder="e.g. 20.00"
                placeholderTextColor={palette.textMuted}
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 14,
                  padding: 12,
                  color: palette.textPrimary,
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              />

              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <PrimaryButton label="Save" onPress={handleSaveNote} disabled={!dirty} />
                </View>
                {(existingNote?.note || existingNote?.plannedBudget != null) && (
                  <View style={{ flex: 1 }}>
                    <PrimaryButton label="Clear" variant="outline" tone="danger" onPress={handleClearNote} />
                  </View>
                )}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
