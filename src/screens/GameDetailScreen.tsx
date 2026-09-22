import React, { useMemo } from "react";
import { View, Text, ScrollView, Image, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Edit3, Trash2, MapPin, Calendar, Wallet, CloudCheck, CloudUpload, Database } from "lucide-react-native";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { RootStackParamList } from "@/navigation/types";
import PrimaryButton from "@/components/PrimaryButton";
import PatternTag from "@/components/PatternTag";
import { formatDateTime, formatCurrency, formatSignedCurrency } from "@/utils/format";
import { netProfitOf } from "@/utils/stats";

type Nav = NativeStackNavigationProp<RootStackParamList, "GameDetail">;
type Rt = RouteProp<RootStackParamList, "GameDetail">;

export default function GameDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Rt>();
  const { gameId } = route.params;

  const games = useGameStore((s) => s.games);
  const removeGame = useGameStore((s) => s.removeGame);
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);

  const game = useMemo(() => games.find((g) => g.id === gameId), [games, gameId]);

  if (!game) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: palette.background, padding: 20 }}>
        <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular" }}>
          This game entry could not be found.
        </Text>
      </SafeAreaView>
    );
  }

  const net = netProfitOf(game);
  const isPending = game.syncStatus === "pending";

  function confirmDelete() {
    Alert.alert("Delete this entry?", "This action cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await removeGame(game!.id);
          navigation.goBack();
        }
      }
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 40 }}>
        {game.photoUri && (
          <Image source={{ uri: game.photoUri }} style={{ width: "100%", height: 220, borderRadius: 20 }} />
        )}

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
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 22 }}>
                {game.location}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Calendar size={13} color={palette.textMuted} />
                <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 13 }}>
                  {formatDateTime(game.dateTime)}
                </Text>
              </View>
            </View>
            <Text
              style={{
                color: net >= 0 ? palette.success : palette.danger,
                fontFamily: "Baloo2_700Bold",
                fontSize: 22
              }}
            >
              {formatSignedCurrency(net, currency)}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <PatternTag label={game.gameType} size="sm" />
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                backgroundColor: palette.surfaceAlt,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 10
              }}
            >
              {isPending ? (
                <>
                  <CloudUpload size={12} color="#FFB800" />
                  <Text style={{ color: "#FFB800", fontSize: 11, fontFamily: "Inter_600SemiBold" }}>
                    Local SQLite (Pending Sync)
                  </Text>
                </>
              ) : (
                <>
                  <CloudCheck size={12} color={palette.success} />
                  <Text style={{ color: palette.success, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>
                    Synced to Cloud
                  </Text>
                </>
              )}
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 12 }}>
            <DetailStat icon={<Wallet size={14} color={palette.textMuted} />} label="Buy-In" value={formatCurrency(game.buyIn, currency)} />
            <DetailStat icon={<Wallet size={14} color={palette.textMuted} />} label="Winnings" value={formatCurrency(game.winnings, currency)} />
          </View>
        </View>

        {game.patterns.length > 0 && (
          <View style={{ gap: 10 }}>
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>
              Winning Patterns
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {game.patterns.map((pattern) => (
                <PatternTag key={pattern} label={pattern} size="sm" />
              ))}
            </View>
          </View>
        )}

        {game.notes.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>
              Notes
            </Text>
            <View
              style={{
                backgroundColor: palette.surfaceAlt,
                borderRadius: 14,
                padding: 14
              }}
            >
              <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 }}>
                {game.notes}
              </Text>
            </View>
          </View>
        )}

        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              label="Edit"
              variant="outline"
              icon={<Edit3 size={16} color={palette.accent} />}
              onPress={() => navigation.navigate("LogGame", { gameId: game.id })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              label="Delete"
              variant="outline"
              tone="danger"
              icon={<Trash2 size={16} color={palette.danger} />}
              onPress={confirmDelete}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const palette = useSettingsStore((s) => s.palette);
  return (
    <View style={{ flex: 1, backgroundColor: palette.surfaceAlt, borderRadius: 12, padding: 12, gap: 4 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {icon}
        <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>{label}</Text>
      </View>
      <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>{value}</Text>
    </View>
  );
}
