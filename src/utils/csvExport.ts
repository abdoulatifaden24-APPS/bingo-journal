import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { GameSession } from "@/types";
import { netProfitOf } from "./stats";

const CSV_HEADERS = [
  "Date",
  "Location",
  "Game Type",
  "Buy-In",
  "Winnings",
  "Net",
  "Patterns",
  "Notes"
];

function escapeCsvField(value: string): string {
  if (value.includes(",") || value.includes("\n") || value.includes('"')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function gamesToCsv(games: GameSession[]): string {
  const rows = games.map((g) =>
    [
      new Date(g.dateTime).toISOString(),
      g.location,
      g.gameType,
      g.buyIn.toFixed(2),
      g.winnings.toFixed(2),
      netProfitOf(g).toFixed(2),
      g.patterns.join("; "),
      g.notes.replace(/\n/g, " ")
    ]
      .map((field) => escapeCsvField(String(field)))
      .join(",")
  );
  return [CSV_HEADERS.join(","), ...rows].join("\n");
}

export function gamesToJson(games: GameSession[]): string {
  return JSON.stringify(games, null, 2);
}

export async function exportAndShare(
  games: GameSession[],
  format: "csv" | "json"
): Promise<void> {
  const content = format === "csv" ? gamesToCsv(games) : gamesToJson(games);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = new File(Paths.document, `myluckybingo-export-${timestamp}.${format}`);
  await file.create();
  await file.write(content);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: format === "csv" ? "text/csv" : "application/json",
      dialogTitle: "Export MyLuckyBingo Data"
    });
  }
}

