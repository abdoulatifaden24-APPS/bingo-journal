import React from "react";
import { View, Text, Pressable, Image } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { MapPin, ImageIcon, CloudUpload } from "lucide-react-native";
import { GameSession } from "@/types";
import { useSettingsStore } from "@/store/useSettingsStore";
import { formatCurrency, formatSignedCurrency, formatDate } from "@/utils/format";
import { netProfitOf } from "@/utils/stats";

interface GameListItemProps {
  game: GameSession;
  onPress: () => void;
}

export default function GameListItem({ game, onPress }: GameListItemProps) {
  const palette = useSettingsStore((s) => s.palette);
  const currency = useSettingsStore((s) => s.currencySymbol);
  const net = netProfitOf(game);
  const isProfit = net >= 0;
  const isPending = game.syncStatus === "pending";

  return (
    <Animated.View entering={FadeInDown.duration(260)}>
      <Pressable
        onPress={onPress}
      style={{
        backgroundColor: palette.surface,
        borderRadius: 18,
        padding: 14,
        borderWidth: 1,
        borderColor: palette.border,
        flexDirection: "row",
        alignItems: "center",
        gap: 12
      }}
    >
      {game.photoUri ? (
        <Image
          source={{ uri: game.photoUri }}
          style={{ width: 48, height: 48, borderRadius: 12 }}
        />
      ) : (
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            backgroundColor: palette.surfaceAlt,
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <ImageIcon size={20} color={palette.textMuted} />
        </View>
      )}

      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text
            style={{ color: palette.textPrimary, fontFamily: "Inter_700Bold", fontSize: 14, flexShrink: 1 }}
            numberOfLines={1}
          >
            {game.location}
          </Text>
          {isPending && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 2,
                backgroundColor: "#FFB80020",
                paddingHorizontal: 5,
                paddingVertical: 1,
                borderRadius: 6
              }}
            >
              <CloudUpload size={10} color="#FFB800" />
              <Text style={{ color: "#FFB800", fontSize: 9, fontFamily: "Inter_600SemiBold" }}>Local</Text>
            </View>
          )}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <MapPin size={11} color={palette.textMuted} />
          <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
            {formatDate(game.dateTime)} · {game.gameType}
          </Text>
        </View>
      </View>

      <View style={{ alignItems: "flex-end", gap: 3 }}>
        <Text
          style={{
            color: isProfit ? palette.success : palette.danger,
            fontFamily: "Baloo2_700Bold",
            fontSize: 16
          }}
        >
          {formatSignedCurrency(net, currency)}
        </Text>
        <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 11 }}>
          Won {formatCurrency(game.winnings, currency)}
        </Text>
      </View>
      </Pressable>
    </Animated.View>
  );
}

