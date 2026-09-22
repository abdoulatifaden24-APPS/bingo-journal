import { GameType, WinningPattern } from "@/types";

export const GAME_TYPES: GameType[] = [
  "75-Ball",
  "90-Ball",
  "Coverall",
  "Speed Bingo",
  "Blackout",
  "Custom"
];

export const WINNING_PATTERNS: WinningPattern[] = [
  "Single Line",
  "Double Line",
  "Four Corners",
  "Postage Stamp",
  "Coverall",
  "X Pattern",
  "Blackout"
];

export const DAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

export const ACCENT_HEX: Record<string, string> = {
  pink: "#FF2E93",
  cyan: "#00E5FF",
  gold: "#FFC94A",
  purple: "#8B5CF6"
};

export const ACCENT_LABELS: Record<string, string> = {
  pink: "Neon Pink",
  cyan: "Electric Cyan",
  gold: "Gold",
  purple: "Purple"
};
