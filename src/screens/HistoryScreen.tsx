import React, { useMemo, useState } from "react";
import { View, Text, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { FlashList } from "@shopify/flash-list";
import { Search } from "lucide-react-native";
import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { RootStackParamList } from "@/navigation/types";
import GameListItem from "@/components/GameListItem";
import FilterChips from "@/components/FilterChips";
import EmptyState from "@/components/EmptyState";
import { netProfitOf } from "@/utils/stats";
import { GAME_TYPES } from "@/constants/options";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type ResultFilter = "All" | "Wins Only" | "Losses Only";

const RESULT_OPTIONS: ResultFilter[] = ["All", "Wins Only", "Losses Only"];
const TYPE_OPTIONS: string[] = ["All Types", ...GAME_TYPES];

export default function HistoryScreen() {
  const navigation = useNavigation<Nav>();
  const games = useGameStore((s) => s.games);
  const palette = useSettingsStore((s) => s.palette);

  const [query, setQuery] = useState("");
  const [resultFilter, setResultFilter] = useState<ResultFilter>("All");
  const [typeFilter, setTypeFilter] = useState<string>("All Types");

  const filtered = useMemo(() => {
    return games.filter((game) => {
      const matchesQuery =
        query.trim().length === 0 ||
        game.location.toLowerCase().includes(query.trim().toLowerCase()) ||
        game.notes.toLowerCase().includes(query.trim().toLowerCase());

      const net = netProfitOf(game);
      const matchesResult =
        resultFilter === "All" ||
        (resultFilter === "Wins Only" && net > 0) ||
        (resultFilter === "Losses Only" && net <= 0);

      const matchesType = typeFilter === "All Types" || game.gameType === typeFilter;

      return matchesQuery && matchesResult && matchesType;
    });
  }, [games, query, resultFilter, typeFilter]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <View style={{ padding: 20, gap: 14, paddingBottom: 8 }}>
        <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 26 }}>
          Game History
        </Text>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            backgroundColor: palette.surface,
            borderRadius: 14,
            paddingHorizontal: 14,
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          <Search size={16} color={palette.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by location or notes"
            placeholderTextColor={palette.textMuted}
            style={{
              flex: 1,
              paddingVertical: 12,
              color: palette.textPrimary,
              fontFamily: "Inter_400Regular",
              fontSize: 14
            }}
          />
        </View>

        <FilterChips options={RESULT_OPTIONS} selected={resultFilter} onSelect={setResultFilter} />
        <FilterChips options={TYPE_OPTIONS} selected={typeFilter} onSelect={setTypeFilter} />
      </View>

      <View style={{ flex: 1 }}>
        <FlashList
          data={filtered}
          keyExtractor={(item) => item.id}
          estimatedItemSize={76}
          contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 24 }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => (
            <GameListItem game={item} onPress={() => navigation.navigate("GameDetail", { gameId: item.id })} />
          )}
          ListEmptyComponent={
            <EmptyState
              title="No matching games"
              subtitle="Try a different search term or clear your filters to see your full journal."
            />
          }
        />
      </View>
    </SafeAreaView>
  );
}

