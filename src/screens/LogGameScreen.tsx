import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Image,
  Platform,
  Alert
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { Calendar, Camera, X, ImagePlus, Scan, Crown } from "lucide-react-native";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useTheme } from "@/context/ThemeContext";
import { RootStackParamList } from "@/navigation/types";
import { GameType, WinningPattern, ScannedBingoCard } from "@/types";
import PatternTag from "@/components/PatternTag";
import PrimaryButton from "@/components/PrimaryButton";
import BingoCardScannerModal from "@/components/BingoCardScannerModal";
import { GAME_TYPES, WINNING_PATTERNS } from "@/constants/options";
import { formatDateTime } from "@/utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList, "LogGame">;
type Rt = RouteProp<RootStackParamList, "LogGame">;

export default function LogGameScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Rt>();
  const gameId = route.params?.gameId;

  const games = useGameStore((s) => s.games);
  const recentLocations = useGameStore((s) => s.recentLocations);
  const addGame = useGameStore((s) => s.addGame);
  const editGame = useGameStore((s) => s.editGame);
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);
  const isPro = useAuthStore((s) => s.isPro);
  const { triggerCelebration } = useTheme();

  const existing = useMemo(() => games.find((g) => g.id === gameId), [games, gameId]);

  const [dateTime, setDateTime] = useState(existing ? new Date(existing.dateTime) : new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [location, setLocation] = useState(existing?.location ?? "");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [gameType, setGameType] = useState<GameType>(existing?.gameType ?? "75-Ball");
  const [buyIn, setBuyIn] = useState(existing ? String(existing.buyIn) : "");
  const [winnings, setWinnings] = useState(existing ? String(existing.winnings) : "0");
  const [patterns, setPatterns] = useState<WinningPattern[]>(existing?.patterns ?? []);
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [photoUri, setPhotoUri] = useState<string | null>(existing?.photoUri ?? null);
  const [scannerModalVisible, setScannerModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ headerTitle: existing ? "Edit Game" : "Log a Game" });
  }, [existing, navigation]);

  const filteredSuggestions = useMemo(() => {
    if (location.trim().length === 0) return recentLocations.slice(0, 5);
    return recentLocations
      .filter((loc) => loc.toLowerCase().includes(location.toLowerCase()) && loc !== location)
      .slice(0, 5);
  }, [location, recentLocations]);

  function togglePattern(pattern: WinningPattern) {
    setPatterns((prev) =>
      prev.includes(pattern) ? prev.filter((p) => p !== pattern) : [...prev, pattern]
    );
  }

  async function pickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Allow photo library access to attach a picture.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: true
    });
    if (!result.canceled && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Allow camera access to photograph your card.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true });
    if (!result.canceled && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  }

  async function handleSave() {
    if (location.trim().length === 0) {
      Alert.alert("Missing location", "Please enter where you played.");
      return;
    }
    const parsedBuyIn = parseFloat(buyIn) || 0;
    const parsedWinnings = parseFloat(winnings) || 0;

    setSaving(true);
    try {
      const payload = {
        dateTime: dateTime.toISOString(),
        location: location.trim(),
        gameType,
        buyIn: parsedBuyIn,
        winnings: parsedWinnings,
        patterns,
        notes: notes.trim(),
        photoUri
      };

      if (existing) {
        await editGame({ ...existing, ...payload });
      } else {
        await addGame(payload);
      }

      if (parsedWinnings > parsedBuyIn) {
        triggerCelebration(100);
      } else {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch {}
      }

      navigation.goBack();
    } catch (e) {
      Alert.alert("Save Error", "Could not save game to local storage.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 48 }}>
        <FieldLabel text="Date & Time" />
        <Pressable
          onPress={() => setShowDatePicker(true)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            backgroundColor: palette.surface,
            borderRadius: 14,
            padding: 14,
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          <Calendar size={18} color={palette.accent} />
          <Text style={{ color: palette.textPrimary, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>
            {formatDateTime(dateTime.toISOString())}
          </Text>
        </Pressable>
        {showDatePicker && (
          <DateTimePicker
            value={dateTime}
            mode={Platform.OS === "ios" ? "datetime" : "date"}
            onChange={(_, selected) => {
              if (Platform.OS !== "ios") setShowDatePicker(false);
              if (selected) setDateTime(selected);
            }}
          />
        )}

        <View style={{ gap: 8 }}>
          <FieldLabel text="Location / Hall Name" />
          <TextInput
            value={location}
            onChangeText={(text) => {
              setLocation(text);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            placeholder="e.g. St. Mary's Bingo Hall"
            placeholderTextColor={palette.textMuted}
            style={inputStyle(palette)}
          />
          {showSuggestions && filteredSuggestions.length > 0 && (
            <View style={{ gap: 6 }}>
              {filteredSuggestions.map((loc) => (
                <Pressable
                  key={loc}
                  onPress={() => {
                    setLocation(loc);
                    setShowSuggestions(false);
                  }}
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 10,
                    paddingVertical: 10,
                    paddingHorizontal: 12
                  }}
                >
                  <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 13 }}>
                    {loc}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={{ gap: 8 }}>
          <FieldLabel text="Bingo Game Type" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {GAME_TYPES.map((type) => (
              <PatternTag key={type} label={type} selected={gameType === type} onPress={() => setGameType(type)} />
            ))}
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1, gap: 8 }}>
            <FieldLabel text={`Buy-in (${currency})`} />
            <TextInput
              value={buyIn}
              onChangeText={setBuyIn}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={palette.textMuted}
              style={inputStyle(palette)}
            />
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <FieldLabel text={`Winnings (${currency})`} />
            <TextInput
              value={winnings}
              onChangeText={setWinnings}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={palette.textMuted}
              style={inputStyle(palette)}
            />
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <FieldLabel text="Winning Patterns" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {WINNING_PATTERNS.map((pattern) => (
              <PatternTag
                key={pattern}
                label={pattern}
                selected={patterns.includes(pattern)}
                onPress={() => togglePattern(pattern)}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <FieldLabel text="Lucky Dauber / Notes" />
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Lucky seat, dauber color, strategy notes..."
            placeholderTextColor={palette.textMuted}
            multiline
            numberOfLines={4}
            style={[inputStyle(palette), { height: 100, textAlignVertical: "top" }]}
          />
        </View>

        <View style={{ gap: 8 }}>
          <FieldLabel text="Photo" />
          {photoUri ? (
            <View style={{ position: "relative" }}>
              <Image source={{ uri: photoUri }} style={{ width: "100%", height: 180, borderRadius: 16 }} />
              <Pressable
                onPress={() => setPhotoUri(null)}
                style={{
                  position: "absolute",
                  top: 10,
                  right: 10,
                  backgroundColor: "#0F0A18CC",
                  borderRadius: 999,
                  padding: 6
                }}
              >
                <X size={16} color="#FBF8FF" />
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Pressable
                  onPress={pickImage}
                  style={{
                    flex: 1,
                    flexDirection: "row",
                    gap: 8,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: palette.surface,
                    borderRadius: 14,
                    paddingVertical: 14,
                    borderWidth: 1,
                    borderColor: palette.border,
                    borderStyle: "dashed"
                  }}
                >
                  <ImagePlus size={18} color={palette.textMuted} />
                  <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
                    Choose Photo
                  </Text>
                </Pressable>
                <Pressable
                  onPress={takePhoto}
                  style={{
                    flex: 1,
                    flexDirection: "row",
                    gap: 8,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: palette.surface,
                    borderRadius: 14,
                    paddingVertical: 14,
                    borderWidth: 1,
                    borderColor: palette.border,
                    borderStyle: "dashed"
                  }}
                >
                  <Camera size={18} color={palette.textMuted} />
                  <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
                    Take Photo
                  </Text>
                </Pressable>
              </View>

              {/* Scan Card with OCR Button (VIP Gated) */}
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  if (!isPro) {
                    navigation.navigate("Paywall");
                  } else {
                    setScannerModalVisible(true);
                  }
                }}
                style={{
                  flexDirection: "row",
                  gap: 8,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "rgba(255, 184, 0, 0.12)",
                  borderRadius: 14,
                  paddingVertical: 12,
                  borderWidth: 1.5,
                  borderColor: "#FFB800"
                }}
              >
                <Scan size={18} color="#FFB800" />
                <Text style={{ color: "#FFB800", fontFamily: "Baloo2_700Bold", fontSize: 14 }}>
                  Scan Card & Auto-Detect Patterns (OCR) 📸
                </Text>
                {!isPro && (
                  <View
                    style={{
                      backgroundColor: "#FFB800",
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 8,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 2,
                      marginLeft: 4
                    }}
                  >
                    <Crown size={10} color="#0A0512" />
                    <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 9, color: "#0A0512" }}>
                      VIP
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
          )}
        </View>

        <PrimaryButton
          label={saving ? "Saving..." : existing ? "Save Changes" : "Save Game"}
          onPress={handleSave}
          disabled={saving}
        />
      </ScrollView>

      {/* Bingo Card OCR Scanner Modal */}
      <BingoCardScannerModal
        visible={scannerModalVisible}
        onClose={() => setScannerModalVisible(false)}
        onCardSaved={(card) => {
          if (card.photoUri) {
            setPhotoUri(card.photoUri);
          }
          if (card.completedPatterns.length > 0) {
            const mapped: WinningPattern[] = [];
            card.completedPatterns.forEach((p) => {
              if (p.includes("Line") && !patterns.includes("Single Line")) mapped.push("Single Line");
              if (p.includes("Four Corners") && !patterns.includes("Four Corners")) mapped.push("Four Corners");
              if (p.includes("Blackout") && !patterns.includes("Blackout")) mapped.push("Blackout");
              if (p.includes("X Pattern") && !patterns.includes("X Pattern")) mapped.push("X Pattern");
            });
            if (mapped.length > 0) {
              setPatterns((prev) => Array.from(new Set([...prev, ...mapped])));
            }
          }
        }}
      />
    </SafeAreaView>
  );
}

function FieldLabel({ text }: { text: string }) {
  const palette = useSettingsStore((s) => s.palette);
  return (
    <Text
      style={{
        color: palette.textSecondary,
        fontFamily: "Inter_600SemiBold",
        fontSize: 13,
        textTransform: "uppercase",
        letterSpacing: 0.4
      }}
    >
      {text}
    </Text>
  );
}

function inputStyle(palette: ReturnType<typeof useSettingsStore.getState>["palette"]) {
  return {
    backgroundColor: palette.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: palette.border,
    color: palette.textPrimary,
    fontFamily: "Inter_400Regular",
    fontSize: 14
  } as const;
}
