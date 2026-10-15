export type AchievementCategory = "milestone" | "streak" | "profit" | "variety" | "dedication";

export type AchievementTier = "bronze" | "silver" | "gold" | "diamond";

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  iconName: string; // Lucide icon identifier or emoji
  emoji: string;
  xp: number;
  targetValue: number;
  currentValue: number;
  unit: string;
  isUnlocked: boolean;
  unlockedAt: string | null;
  progressPercent: number; // 0 to 100
}

export interface PlayerRank {
  level: number;
  title: string;
  badgeEmoji: string;
  currentXP: number;
  currentLevelBaseXP: number;
  nextLevelXP: number;
  progressPercent: number;
  totalUnlocked: number;
  totalAchievements: number;
}
