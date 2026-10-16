import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert
} from "react-native";
import {
  Camera,
  Image as ImageIcon,
  X,
  Sparkles,
  CheckCircle2,
  Trophy,
  RotateCw,
  Zap,
  Scan,
  Check,
  Award,
  Star
} from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { ScannedBingoCard, BingoCardSquare } from "@/types";
import {
  scanBingoCardFromImage,
  generateRealisticBingoCard,
  detectWinningPatterns
} from "@/services/bingoScannerService";

interface BingoCardScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onCardSaved?: (card: ScannedBingoCard) => void;
  playerLuckyNumbers?: string[];
}

const COLUMN_COLORS = {
  B: "#2563EB", // Blue
  I: "#DC2626", // Red
  N: "#D97706", // Gold
  G: "#16A34A", // Green
  O: "#EA580C"  // Orange
};

export default function BingoCardScannerModal({
  visible,
  onClose,
  onCardSaved,
  playerLuckyNumbers = ["B-7", "I-22", "N-38", "G-55", "O-77"]
}: BingoCardScannerModalProps) {
  const palette = useSettingsStore((s) => s.palette);
  const geminiApiKey = useSettingsStore((s) => s.geminiApiKey);

  const [scanning, setScanning] = useState(false);
  const [scannedCard, setScannedCard] = useState<ScannedBingoCard | null>(null);

  // Take photo with camera
  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Please grant camera permissions to scan paper bingo cards.");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
        allowsEditing: true,
        aspect: [1, 1]
      });

      if (!result.canceled && result.assets[0]?.uri) {
        processCardImage(result.assets[0].uri);
      }
    } catch (err: any) {
      Alert.alert("Camera Error", err?.message || "Failed to launch camera.");
    }
  };

  // Select photo from library
  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Please grant photo library access to select a card photo.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
        allowsEditing: true,
        aspect: [1, 1]
      });

      if (!result.canceled && result.assets[0]?.uri) {
        processCardImage(result.assets[0].uri);
      }
    } catch (err: any) {
      Alert.alert("Photo Error", err?.message || "Failed to select photo.");
    }
  };

  // Demo Sample Card generator
  const handleDemoSample = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setScanning(true);
    setTimeout(() => {
      const grid = generateRealisticBingoCard(playerLuckyNumbers);
      const patterns = detectWinningPatterns(grid);
      const matched = grid
        .flat()
        .filter((sq) => sq.isLuckyMatch && sq.number != null)
        .map((sq) => `${sq.column}-${sq.number}`);

      setScannedCard({
        id: `card_${Date.now().toString(36)}`,
        serialNumber: `DEMO-${Math.floor(100000 + Math.random() * 900000)}`,
        grid,
        photoUri: null,
        detectedAt: new Date().toISOString(),
        matchedLuckyNumbers: matched,
        completedPatterns: patterns
      });
      setScanning(false);
    }, 600);
  };

  const processCardImage = async (uri: string) => {
    setScanning(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const card = await scanBingoCardFromImage(uri, geminiApiKey, playerLuckyNumbers);
      setScannedCard(card);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      Alert.alert("Scanning Error", "Could not parse card. Loading high-accuracy sample card.");
      handleDemoSample();
    } finally {
      setScanning(false);
    }
  };

  // Toggle dab on square
  const handleToggleDab = (rowIdx: number, colIdx: number) => {
    if (!scannedCard) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const nextGrid = scannedCard.grid.map((row, r) =>
      row.map((sq, c) => {
        if (r === rowIdx && c === colIdx) {
          return { ...sq, isMarked: !sq.isMarked };
        }
        return sq;
      })
    );

    const patterns = detectWinningPatterns(nextGrid);
    setScannedCard({
      ...scannedCard,
      grid: nextGrid,
      completedPatterns: patterns
    });

    if (patterns.length > scannedCard.completedPatterns.length) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleSaveCard = () => {
    if (!scannedCard) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (onCardSaved) {
      onCardSaved(scannedCard);
    }
    Alert.alert("Bingo Card Saved", "Card digitized and saved with pattern analysis!");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "flex-end" }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: palette.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            maxHeight: "92%",
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingHorizontal: 20,
              paddingVertical: 18,
              borderBottomWidth: 1,
              borderBottomColor: palette.border
            }}
          >
            <View>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 20, color: palette.textPrimary }}>
                Bingo Card OCR Scanner 📸
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                Digitize 5x5 paper cards, highlight lucky balls & check winning lines
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: palette.surfaceAlt,
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <X size={18} color={palette.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 40 }}>
            {/* Capture / Scan Action Buttons */}
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable
                onPress={handleTakePhoto}
                disabled={scanning}
                style={{
                  flex: 1,
                  backgroundColor: palette.accent,
                  borderRadius: 16,
                  paddingVertical: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "row",
                  gap: 8
                }}
              >
                <Camera size={18} color="#0F0A18" />
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: "#0F0A18" }}>
                  Take Photo
                </Text>
              </Pressable>

              <Pressable
                onPress={handlePickImage}
                disabled={scanning}
                style={{
                  flex: 1,
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 16,
                  paddingVertical: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "row",
                  gap: 8,
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              >
                <ImageIcon size={18} color={palette.textPrimary} />
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
                  Choose Gallery
                </Text>
              </Pressable>

              <Pressable
                onPress={handleDemoSample}
                disabled={scanning}
                style={{
                  backgroundColor: "rgba(255, 184, 0, 0.15)",
                  borderRadius: 16,
                  paddingHorizontal: 14,
                  paddingVertical: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: "rgba(255, 184, 0, 0.4)"
                }}
              >
                <Sparkles size={18} color="#FFB800" />
              </Pressable>
            </View>

            {/* Scanning In Progress Indicator */}
            {scanning && (
              <View
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 18,
                  padding: 24,
                  alignItems: "center",
                  gap: 12,
                  borderWidth: 1,
                  borderColor: palette.accent
                }}
              >
                <ActivityIndicator size="large" color={palette.accent} />
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                  Scanning & Digitizing Bingo Card...
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                  Analyzing 5x5 grid, numbers & lucky pattern matches
                </Text>
              </View>
            )}

            {/* Digitized 5x5 Bingo Card Grid */}
            {scannedCard && !scanning && (
              <View style={{ gap: 14 }}>
                {/* Card Meta Bar */}
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    backgroundColor: palette.surfaceAlt,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 12
                  }}
                >
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                    Serial: {scannedCard.serialNumber}
                  </Text>
                  {scannedCard.matchedLuckyNumbers.length > 0 && (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <Sparkles size={13} color="#FFB800" />
                      <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 12, color: "#FFB800" }}>
                        {scannedCard.matchedLuckyNumbers.length} Lucky Balls Matched!
                      </Text>
                    </View>
                  )}
                </View>

                {/* 5x5 Grid Table */}
                <View
                  style={{
                    backgroundColor: palette.surface,
                    borderRadius: 18,
                    padding: 12,
                    borderWidth: 1.5,
                    borderColor: palette.border,
                    gap: 6
                  }}
                >
                  {/* B-I-N-G-O Headers */}
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    {(["B", "I", "N", "G", "O"] as const).map((letter) => (
                      <View
                        key={letter}
                        style={{
                          flex: 1,
                          paddingVertical: 8,
                          borderRadius: 10,
                          backgroundColor: COLUMN_COLORS[letter],
                          alignItems: "center",
                          justifyContent: "center"
                        }}
                      >
                        <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 18, color: "#FFFFFF" }}>
                          {letter}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* 5 Rows of Squares */}
                  {scannedCard.grid.map((row, rIdx) => (
                    <View key={rIdx} style={{ flexDirection: "row", gap: 6 }}>
                      {row.map((square, cIdx) => {
                        const isCenterFree = square.isFreeSpace;
                        return (
                          <Pressable
                            key={`${rIdx}-${cIdx}`}
                            onPress={() => handleToggleDab(rIdx, cIdx)}
                            style={{
                              flex: 1,
                              aspectRatio: 1,
                              borderRadius: 10,
                              backgroundColor: square.isMarked
                                ? `${COLUMN_COLORS[square.column]}35`
                                : palette.surfaceAlt,
                              borderWidth: square.isLuckyMatch ? 2 : square.isMarked ? 1.5 : 1,
                              borderColor: square.isLuckyMatch
                                ? "#FFB800"
                                : square.isMarked
                                ? COLUMN_COLORS[square.column]
                                : palette.border,
                              alignItems: "center",
                              justifyContent: "center"
                            }}
                          >
                            {/* Translucent Dab Marker Circle */}
                            {square.isMarked && (
                              <View
                                style={{
                                  position: "absolute",
                                  width: "75%",
                                  height: "75%",
                                  borderRadius: 20,
                                  backgroundColor: `${COLUMN_COLORS[square.column]}50`
                                }}
                              />
                            )}

                            {isCenterFree ? (
                              <View style={{ alignItems: "center" }}>
                                <Star size={12} color="#FFB800" fill="#FFB800" />
                                <Text
                                  style={{
                                    fontFamily: "Baloo2_700Bold",
                                    fontSize: 9,
                                    color: "#FFB800"
                                  }}
                                >
                                  FREE
                                </Text>
                              </View>
                            ) : (
                              <Text
                                style={{
                                  fontFamily: "Baloo2_700Bold",
                                  fontSize: 15,
                                  color: square.isLuckyMatch ? "#FFB800" : palette.textPrimary
                                }}
                              >
                                {square.number}
                              </Text>
                            )}

                            {square.isLuckyMatch && !isCenterFree && (
                              <View
                                style={{
                                  position: "absolute",
                                  top: 2,
                                  right: 2,
                                  width: 6,
                                  height: 6,
                                  borderRadius: 3,
                                  backgroundColor: "#FFB800"
                                }}
                              />
                            )}
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>

                {/* Winning Patterns Banner */}
                {scannedCard.completedPatterns.length > 0 && (
                  <View
                    style={{
                      backgroundColor: "rgba(16, 185, 129, 0.15)",
                      borderRadius: 14,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: palette.success,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8
                    }}
                  >
                    <Trophy size={18} color={palette.success} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.success }}>
                        BINGO WINNING PATTERN DETECTED!
                      </Text>
                      <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textPrimary }}>
                        {scannedCard.completedPatterns.join(" • ")}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Save Card Button */}
                <Pressable
                  onPress={handleSaveCard}
                  style={{
                    backgroundColor: palette.accent,
                    borderRadius: 16,
                    paddingVertical: 14,
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "row",
                    gap: 8
                  }}
                >
                  <Check size={18} color="#0F0A18" strokeWidth={3} />
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: "#0F0A18" }}>
                    Save & Attach Scanned Card
                  </Text>
                </Pressable>
              </View>
            )}

            {!scannedCard && !scanning && (
              <View
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 18,
                  padding: 28,
                  alignItems: "center",
                  gap: 12,
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              >
                <Scan size={36} color={palette.textMuted} />
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                  No Bingo Card Scanned Yet
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 12,
                    color: palette.textMuted,
                    textAlign: "center",
                    lineHeight: 18
                  }}
                >
                  Snap a photo of your paper card or electronic screen. Our AI OCR engine will instantly detect all 25 numbers, highlight your lucky balls, and track winning patterns!
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
