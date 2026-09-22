import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  Alert,
  StyleSheet,
  Dimensions,
  ActionSheetIOS,
  Platform
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from "react-native-reanimated";
import {
  Check,
  Camera,
  Sparkles,
  Trophy,
  RotateCcw,
  Info,
  Flame,
  Star
} from "lucide-react-native";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getSetting, setSetting } from "@/db/database";

interface ChallengeTile {
  id: number;
  text: string;
  isFree?: boolean;
  completed: boolean;
  photoUri: string | null;
}

const DEFAULT_CHALLENGES: Array<{ text: string; isFree?: boolean }> = [
  // Row 1
  { text: "Log First Win" },
  { text: "Play Weekend Session" },
  { text: "Try New Bingo Hall" },
  { text: "Win Multi-Card" },
  { text: "Break-Even Day" },

  // Row 2
  { text: "Play 3 Days Row" },
  { text: "Win 2 Games 1 Day" },
  { text: "Snap Lucky Dauber Photo" },
  { text: "Complete 10 Total Games" },
  { text: "Play Evening Game" },

  // Row 3
  { text: "Track $50+ Profit" },
  { text: "3-Game Win Streak" },
  { text: "FREE SPACE", isFree: true },
  { text: "Log Buy-In Under $20" },
  { text: "Play Matinee Session" },

  // Row 4
  { text: "Hit Four Corners" },
  { text: "Upload Winning Ticket Photo" },
  { text: "Win $100+ Jackpot" },
  { text: "Track 5 Sessions" },
  { text: "Play Session with Friend" },

  // Row 5
  { text: "Log 1st Session" },
  { text: "Play Electronic Bingo" },
  { text: "Win Paper Bingo Card" },
  { text: "Achieve 50%+ Win Rate" },
  { text: "Export Monthly Log" }
];

const BINGO_COLUMNS = ["B", "I", "N", "G", "O"];
const STORAGE_KEY = "bingo_calendar_challenge_v2";

export default function CalendarChallengeScreen() {
  const palette = useSettingsStore((s) => s.palette);

  const [tiles, setTiles] = useState<ChallengeTile[]>(() =>
    DEFAULT_CHALLENGES.map((item, index) => ({
      id: index,
      text: item.text,
      isFree: item.isFree,
      completed: item.isFree ? true : false,
      photoUri: null
    }))
  );
  const [loaded, setLoaded] = useState(false);

  // Load saved state
  useEffect(() => {
    (async () => {
      try {
        const saved = await getSetting<ChallengeTile[]>(STORAGE_KEY);
        if (saved && Array.isArray(saved) && saved.length === 25) {
          const merged = DEFAULT_CHALLENGES.map((item, index) => ({
            id: index,
            text: item.text,
            isFree: item.isFree,
            completed: item.isFree ? true : (saved[index]?.completed ?? false),
            photoUri: saved[index]?.photoUri ?? null
          }));
          setTiles(merged);
        }
      } catch (e) {
        // use default
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // Save changes
  const persistTiles = async (updated: ChallengeTile[]) => {
    setTiles(updated);
    try {
      await setSetting(STORAGE_KEY, updated);
    } catch (e) {
      // ignore
    }
  };

  // Toggle completion on tap
  const handleToggle = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const updated = tiles.map((tile, i) => {
      if (i === index) {
        return { ...tile, completed: !tile.completed };
      }
      return tile;
    });
    persistTiles(updated);
  };

  // Image picking on long press
  const handlePickPhoto = async (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const tile = tiles[index];

    const openCamera = async () => {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permission required", "Camera access is needed to capture a photo.");
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ quality: 0.8, allowsEditing: true });
      if (!res.canceled && res.assets.length > 0) {
        applyPhoto(index, res.assets[0].uri);
      }
    };

    const openLibrary = async () => {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permission required", "Photo library access is needed to select a photo.");
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: true
      });
      if (!res.canceled && res.assets.length > 0) {
        applyPhoto(index, res.assets[0].uri);
      }
    };

    const removePhoto = () => {
      applyPhoto(index, null);
    };

    if (Platform.OS === "ios") {
      const options = ["Cancel", "Take Photo", "Choose from Library"];
      if (tile.photoUri) options.push("Remove Photo");

      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: `Lucky Photo for: "${tile.text}"`,
          options,
          cancelButtonIndex: 0,
          destructiveButtonIndex: tile.photoUri ? options.length - 1 : undefined
        },
        (btnIndex) => {
          if (btnIndex === 1) openCamera();
          else if (btnIndex === 2) openLibrary();
          else if (tile.photoUri && btnIndex === 3) removePhoto();
        }
      );
    } else {
      Alert.alert(`Lucky Photo: "${tile.text}"`, "Select an option", [
        { text: "Cancel", style: "cancel" },
        { text: "Take Photo", onPress: openCamera },
        { text: "Choose from Library", onPress: openLibrary },
        ...(tile.photoUri
          ? [{ text: "Remove Photo", style: "destructive" as const, onPress: removePhoto }]
          : [])
      ]);
    }
  };

  const applyPhoto = (index: number, uri: string | null) => {
    const updated = tiles.map((t, i) => (i === index ? { ...t, photoUri: uri } : t));
    persistTiles(updated);
  };

  // Reset challenge
  const handleReset = () => {
    Alert.alert(
      "Reset Challenge Card?",
      "This will unmark all completed tiles and remove custom photos.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset Card",
          style: "destructive",
          onPress: () => {
            const fresh = DEFAULT_CHALLENGES.map((item, index) => ({
              id: index,
              text: item.text,
              isFree: item.isFree,
              completed: item.isFree ? true : false,
              photoUri: null
            }));
            persistTiles(fresh);
          }
        }
      ]
    );
  };

  // Calculate completed count & lines
  const stats = useMemo(() => {
    const completedCount = tiles.filter((t) => t.completed).length;

    // Check rows (5 rows)
    let bingoLines = 0;
    for (let r = 0; r < 5; r++) {
      let fullRow = true;
      for (let c = 0; c < 5; c++) {
        // Grid is indexed row-major: row * 5 + col
        // Note: Our array maps row r, col c to index r * 5 + c
        if (!tiles[r * 5 + c]?.completed) {
          fullRow = false;
          break;
        }
      }
      if (fullRow) bingoLines++;
    }

    // Check cols (5 cols)
    for (let c = 0; c < 5; c++) {
      let fullCol = true;
      for (let r = 0; r < 5; r++) {
        if (!tiles[r * 5 + c]?.completed) {
          fullCol = false;
          break;
        }
      }
      if (fullCol) bingoLines++;
    }

    // Check diagonals
    if (
      tiles[0]?.completed &&
      tiles[6]?.completed &&
      tiles[12]?.completed &&
      tiles[18]?.completed &&
      tiles[24]?.completed
    ) {
      bingoLines++;
    }
    if (
      tiles[4]?.completed &&
      tiles[8]?.completed &&
      tiles[12]?.completed &&
      tiles[16]?.completed &&
      tiles[20]?.completed
    ) {
      bingoLines++;
    }

    return {
      completedCount,
      bingoLines,
      isFullCard: completedCount === 25
    };
  }, [tiles]);

  const screenWidth = Dimensions.get("window").width;
  const padding = 16;
  const gap = 6;
  const availableWidth = screenWidth - padding * 2;
  const tileSize = Math.floor((availableWidth - gap * 4) / 5);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={{ padding: padding, gap: 14, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Title & Reset Button */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 24 }}>
              Bingo Challenge
            </Text>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 13 }}>
              5x5 Goal Board • Tap to stamp, long-press for photo
            </Text>
          </View>

          <Pressable
            onPress={handleReset}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              backgroundColor: pressed ? `${palette.danger}25` : palette.surfaceAlt,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: palette.border
            })}
          >
            <RotateCcw size={13} color={palette.textSecondary} />
            <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
              Reset
            </Text>
          </Pressable>
        </View>

        {/* Status Scoreboard Banner */}
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 18,
            padding: 14,
            borderWidth: 1,
            borderColor: stats.bingoLines > 0 ? palette.accent : palette.border,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-around"
          }}
        >
          <View style={{ alignItems: "center", gap: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Flame size={15} color={palette.accent} />
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                COMPLETED
              </Text>
            </View>
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 20 }}>
              {stats.completedCount} / 25
            </Text>
          </View>

          <View style={{ width: 1, height: 32, backgroundColor: palette.border }} />

          <View style={{ alignItems: "center", gap: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Trophy size={15} color={palette.success} />
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                BINGOS
              </Text>
            </View>
            <Text
              style={{
                color: stats.bingoLines > 0 ? palette.success : palette.textPrimary,
                fontFamily: "Baloo2_700Bold",
                fontSize: 20
              }}
            >
              {stats.bingoLines} Line{stats.bingoLines === 1 ? "" : "s"}
            </Text>
          </View>

          <View style={{ width: 1, height: 32, backgroundColor: palette.border }} />

          <View style={{ alignItems: "center", gap: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Sparkles size={15} color={palette.accent} />
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>
                CARD STATUS
              </Text>
            </View>
            <Text
              style={{
                color: stats.isFullCard ? palette.success : palette.accent,
                fontFamily: "Baloo2_700Bold",
                fontSize: 16
              }}
            >
              {stats.isFullCard ? "JACKPOT! 🏆" : `${Math.round((stats.completedCount / 25) * 100)}%`}
            </Text>
          </View>
        </View>

        {/* 5x5 Bingo Board */}
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 20,
            padding: 10,
            borderWidth: 1.5,
            borderColor: palette.border,
            gap: gap
          }}
        >
          {/* B-I-N-G-O Column Headers */}
          <View style={{ flexDirection: "row", gap: gap, justifyContent: "space-between" }}>
            {BINGO_COLUMNS.map((col, idx) => (
              <View
                key={col}
                style={{
                  width: tileSize,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: `${palette.accent}20`,
                  borderWidth: 1,
                  borderColor: `${palette.accent}50`,
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <Text
                  style={{
                    color: palette.accent,
                    fontFamily: "Baloo2_700Bold",
                    fontSize: 20,
                    lineHeight: 24
                  }}
                >
                  {col}
                </Text>
              </View>
            ))}
          </View>

          {/* Grid Rows */}
          {[0, 1, 2, 3, 4].map((rowIndex) => (
            <View
              key={`row-${rowIndex}`}
              style={{ flexDirection: "row", gap: gap, justifyContent: "space-between" }}
            >
              {[0, 1, 2, 3, 4].map((colIndex) => {
                const tileIndex = rowIndex * 5 + colIndex;
                const tile = tiles[tileIndex];
                if (!tile) return null;

                return (
                  <ChallengeTileItem
                    key={tile.id}
                    tile={tile}
                    tileSize={tileSize}
                    palette={palette}
                    onPress={() => handleToggle(tileIndex)}
                    onLongPress={() => handlePickPhoto(tileIndex)}
                  />
                );
              })}
            </View>
          ))}
        </View>

        {/* Tips & Instructions Card */}
        <View
          style={{
            backgroundColor: palette.surfaceAlt,
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: palette.border,
            flexDirection: "row",
            alignItems: "center",
            gap: 10
          }}
        >
          <Info size={18} color={palette.accent} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: palette.textPrimary, fontFamily: "Inter_700Bold", fontSize: 12 }}>
              How to Play the Challenge:
            </Text>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 15 }}>
              • Tap any tile to mark it as completed with your lucky dauber.
              {"\n"}• Long-press a tile to snap or attach a lucky photo from your session.
              {"\n"}• Complete any 5 in a row, column, or diagonal to earn a Bingo!
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden"
  },
  tileText: {
    textAlign: "center",
    lineHeight: 12,
    zIndex: 2
  },
  dauberStamp: {
    position: "absolute",
    width: "74%",
    height: "74%",
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1
  },
  photoIndicator: {
    position: "absolute",
    top: 3,
    right: 3,
    borderRadius: 6,
    padding: 2,
    zIndex: 3
  }
});

interface ChallengeTileItemProps {
  tile: ChallengeTile;
  tileSize: number;
  palette: ReturnType<typeof useSettingsStore.getState>["palette"];
  onPress: () => void;
  onLongPress: () => void;
}

function ChallengeTileItem({
  tile,
  tileSize,
  palette,
  onPress,
  onLongPress
}: ChallengeTileItemProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }]
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.9, { damping: 14, stiffness: 350 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1.0, { damping: 12, stiffness: 280 });
  };

  const isFree = tile.isFree;
  const isCompleted = tile.completed;

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={280}
        style={[
          styles.tile,
          {
            width: tileSize,
            height: tileSize,
            backgroundColor: isCompleted
              ? `${palette.accent}25`
              : palette.surfaceAlt,
            borderColor: isCompleted ? palette.accent : palette.border
          }
        ]}
      >
        {/* Background Custom Photo if present */}
        {tile.photoUri && (
          <Image
            source={{ uri: tile.photoUri }}
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: 12, opacity: isCompleted ? 0.35 : 0.6 }
            ]}
          />
        )}

        {/* Dauber Stamp Overlay when completed */}
        {isCompleted && (
          <View
            style={[
              styles.dauberStamp,
              {
                borderColor: palette.accent,
                backgroundColor: `${palette.accent}30`
              }
            ]}
          >
            {isFree ? (
              <Star size={16} color={palette.accent} fill={palette.accent} />
            ) : (
              <Check size={16} color={palette.accent} strokeWidth={3} />
            )}
          </View>
        )}

        {/* Photo Indicator Dot */}
        {tile.photoUri && (
          <View
            style={[
              styles.photoIndicator,
              { backgroundColor: `${palette.surface}CC` }
            ]}
          >
            <Camera size={10} color={palette.accent} />
          </View>
        )}

        {/* Tile Content Text */}
        <Text
          numberOfLines={3}
          style={[
            styles.tileText,
            {
              color: isFree
                ? palette.accent
                : isCompleted
                ? palette.textPrimary
                : palette.textSecondary,
              fontFamily: isFree ? "Baloo2_700Bold" : "Inter_600SemiBold",
              fontSize: tileSize < 68 ? 9 : 10
            }
          ]}
        >
          {tile.text}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

