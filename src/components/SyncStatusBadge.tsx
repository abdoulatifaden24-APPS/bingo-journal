import React from "react";
import { Pressable, Text, View, ActivityIndicator } from "react-native";
import { Cloud, CloudCheck, CloudOff, CloudUpload, RefreshCw } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSyncStore } from "@/store/useSyncStore";
import { useSettingsStore } from "@/store/useSettingsStore";

interface SyncStatusBadgeProps {
  showLabel?: boolean;
  size?: "sm" | "md";
}

export default function SyncStatusBadge({ showLabel = true, size = "md" }: SyncStatusBadgeProps) {
  const isOnline = useSyncStore((s) => s.isOnline);
  const isSyncing = useSyncStore((s) => s.isSyncing);
  const unsyncedCount = useSyncStore((s) => s.unsyncedCount);
  const triggerSync = useSyncStore((s) => s.triggerSync);
  const palette = useSettingsStore((s) => s.palette);

  const handlePress = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    if (!isSyncing) {
      await triggerSync();
    }
  };

  const isSmall = size === "sm";
  const iconSize = !showLabel ? 18 : isSmall ? 13 : 15;

  // Determine appearance based on state
  let icon = <CloudCheck size={iconSize} color={palette.success} />;
  let labelText = "Synced";
  let textColor = palette.success;
  let bgTint = `${palette.success}18`;
  let borderColor = `${palette.success}35`;

  if (isSyncing) {
    icon = <ActivityIndicator size="small" color={palette.accent} />;
    labelText = "Syncing...";
    textColor = palette.accent;
    bgTint = `${palette.accent}20`;
    borderColor = `${palette.accent}40`;
  } else if (!isOnline) {
    icon = <CloudOff size={iconSize} color={palette.textMuted} />;
    labelText = unsyncedCount > 0 ? `Offline (${unsyncedCount})` : "Offline";
    textColor = palette.textMuted;
    bgTint = palette.surfaceAlt;
    borderColor = palette.border;
  } else if (unsyncedCount > 0) {
    icon = <CloudUpload size={iconSize} color="#FFB800" />;
    labelText = `${unsyncedCount} Pending`;
    textColor = "#FFB800";
    bgTint = "#FFB80018";
    borderColor = "#FFB80040";
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={isSyncing}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        width: !showLabel ? 36 : undefined,
        height: !showLabel ? 36 : undefined,
        paddingHorizontal: !showLabel ? 0 : isSmall ? 8 : 10,
        paddingVertical: !showLabel ? 0 : isSmall ? 4 : 6,
        borderRadius: !showLabel ? 18 : 20,
        backgroundColor: bgTint,
        borderWidth: 1.5,
        borderColor: borderColor,
        opacity: pressed ? 0.75 : 1
      })}
      accessibilityLabel={`Sync status: ${labelText}`}
    >
      {icon}
      {showLabel && (
        <Text
          style={{
            color: textColor,
            fontFamily: "Inter_600SemiBold",
            fontSize: isSmall ? 11 : 12
          }}
        >
          {labelText}
        </Text>
      )}
    </Pressable>
  );
}
