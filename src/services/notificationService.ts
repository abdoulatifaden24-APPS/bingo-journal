import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { getSetting, setSetting } from "@/db/database";

export type NotificationCategory = "quotes" | "books" | "content";

export interface NotificationPreferences {
  enabled: boolean;
  hour: number; // 0 - 23
  minute: number; // 0 - 59
  categories: NotificationCategory[];
  lastScheduledAt?: string;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: false,
  hour: 9,
  minute: 0,
  categories: ["quotes", "books", "content"]
};

const SETTINGS_KEY = "daily_notifications_preferences";

// -------------------------------------------------------------
// CURATED CONTENT REPOSITORY
// -------------------------------------------------------------

export interface MotivationalQuote {
  quote: string;
  author: string;
  mindsetTip: string;
}

export interface BookRecommendation {
  title: string;
  author: string;
  tagline: string;
  keyTakeaway: string;
  suggestedAction: string;
}

export interface EducationalContent {
  title: string;
  creatorOrTopic: string;
  summary: string;
  youtubeQuery: string;
  keyPrinciple: string;
}

export const MOTIVATIONAL_QUOTES: MotivationalQuote[] = [
  {
    quote: "You do not rise to the level of your goals. You fall to the level of your systems.",
    author: "James Clear",
    mindsetTip: "Focus on your daily journaling habits. Small disciplined choices create winning long-term outcomes."
  },
  {
    quote: "Wealth is what you don't see. It's the cars not purchased, the watches not worn, the first-class upgrades declined.",
    author: "Morgan Housel",
    mindsetTip: "Winning at bingo or in life is about what you retain and save, not how quickly you spend the jackpot."
  },
  {
    quote: "A part of all you earn is yours to keep.",
    author: "George S. Clason",
    mindsetTip: "Pay yourself first! Whenever you score a win, lock away at least 50% into savings before playing the next round."
  },
  {
    quote: "Success is not final, failure is not fatal: it is the courage to continue that counts.",
    author: "Winston Churchill",
    mindsetTip: "Streaks fluctuate in every game of chance. Maintain your emotional equilibrium through both wins and losses."
  },
  {
    quote: "The goal of life is not to be relaxed. The goal of life is to be aligned with reality.",
    author: "Marcus Aurelius",
    mindsetTip: "Accept mathematical variance with calm stoicism. Stick strictly to your session bankroll limit."
  },
  {
    quote: "Do not save what is left after spending, but spend what is left after saving.",
    author: "Warren Buffett",
    mindsetTip: "Fund your emergency vault and future investments before budgeting for weekend entertainment."
  },
  {
    quote: "Discipline is choosing between what you want now and what you want most.",
    author: "Abraham Lincoln",
    mindsetTip: "Setting a strict stop-loss in your bingo journal preserves your peace of mind and your bankroll."
  }
];

export const RECOMMENDED_BOOKS: BookRecommendation[] = [
  {
    title: "The Psychology of Money",
    author: "Morgan Housel",
    tagline: "Timeless lessons on wealth, greed, and happiness.",
    keyTakeaway: "Doing well with money has a little to do with how smart you are and a lot to do with how you behave. Emotional self-control trumps analytical genius.",
    suggestedAction: "Treat money won at bingo as real hard-earned cash, never as disposable 'house money'."
  },
  {
    title: "The Richest Man in Babylon",
    author: "George S. Clason",
    tagline: "The foundational ancient principles of financial security.",
    keyTakeaway: "Keep at least 10% of everything you make, make your gold multiply through safe compounding, and guard your treasures against loss.",
    suggestedAction: "Set aside a guaranteed savings envelope each month before calculating your recreational entertainment budget."
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    tagline: "An easy & proven way to build good habits and break bad ones.",
    keyTakeaway: "1% improvements compounded every single day lead to astronomical differences over months and years.",
    suggestedAction: "Anchor logging every bingo game in Lucky AI immediately after walking out of the hall to maintain 100% financial clarity."
  },
  {
    title: "Your Money or Your Life",
    author: "Vicki Robin & Joe Dominguez",
    tagline: "Transforming your relationship with money and achieving financial independence.",
    keyTakeaway: "Money is something you choose to trade your life energy for. Spend only on what brings authentic value and joy.",
    suggestedAction: "Track your net hourly wage to understand the exact life energy spent on buy-ins vs value received."
  },
  {
    title: "The Millionaire Next Door",
    author: "Thomas J. Stanley & William D. Danko",
    tagline: "The surprising secrets of America's wealthy.",
    keyTakeaway: "True accumulators of wealth live well below their means, budget proactively, and value financial independence above displaying social status.",
    suggestedAction: "Celebrate hitting savings milestones just as enthusiastically as scoring a bingo coverall."
  },
  {
    title: "Thinking, Fast and Slow",
    author: "Daniel Kahneman",
    tagline: "Understand cognitive biases, risk aversion, and decision-making.",
    keyTakeaway: "Humans are naturally prone to the gambler's fallacy and loss aversion. Knowing your brain's biases protects your wallet.",
    suggestedAction: "Remember that past bingo ball numbers have zero mathematical memory or influence on the next ball drawn."
  }
];

export const EDUCATIONAL_CONTENT: EducationalContent[] = [
  {
    title: "Khan Academy: Personal Finance Essentials",
    creatorOrTopic: "Khan Academy",
    summary: "Comprehensive, zero-cost curriculum covering budgeting, debt payoff, credit scores, and investment accounts.",
    youtubeQuery: "Khan Academy Personal Finance Budgeting Basics",
    keyPrinciple: "Mastering the 50/30/20 budget creates room for guilt-free hobby spending while securing your future."
  },
  {
    title: "Two Cents (PBS): The Sunk Cost Fallacy Explained",
    creatorOrTopic: "PBS Digital Studios",
    summary: "Visual explanation of why our brains hate walking away from losing bets and how to break the cycle.",
    youtubeQuery: "PBS Two Cents Sunk Cost Fallacy",
    keyPrinciple: "Past losses are gone; decisions should only be based on present facts and predetermined stop limits."
  },
  {
    title: "Compound Interest: How Money Doubles (Rule of 72)",
    creatorOrTopic: "Financial Education & Visualizers",
    summary: "A visual demonstration showing how reinvesting earnings multiplies wealth exponentially over time.",
    youtubeQuery: "Compound Interest Explained Visually Rule of 72",
    keyPrinciple: "72 divided by your expected return percentage equals the exact years needed to double your initial capital."
  },
  {
    title: "The Plain Bagel: Bankroll Management & Risk of Ruin",
    creatorOrTopic: "The Plain Bagel (CFA)",
    summary: "Clear analysis of probability, variance, and how bet sizing protects capital from bad luck runs.",
    youtubeQuery: "The Plain Bagel Risk Management and Probability",
    keyPrinciple: "Never risk more than 2% to 5% of your total recreational fund in a single gaming session."
  },
  {
    title: "Index Funds & Broad Market Investing 101",
    creatorOrTopic: "Bogleheads / Vanguard Philosophy",
    summary: "Why low-cost, broadly diversified index funds (like total stock market funds) beat 90% of active stock pickers.",
    youtubeQuery: "Bogleheads Index Fund Investing for Beginners",
    keyPrinciple: "Keep fees near zero, buy the entire market, and let time and compounding do the heavy lifting."
  }
];

// -------------------------------------------------------------
// NOTIFICATION SERVICE CORE
// -------------------------------------------------------------

let isHandlerConfigured = false;

/**
 * Configure the foreground notification handler and Android channel
 */
export async function initNotificationService(): Promise<void> {
  if (Platform.OS === "web") return;

  if (!isHandlerConfigured) {
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false
        })
      });
      isHandlerConfigured = true;
    } catch (err) {
      console.warn("Failed to set notification handler:", err);
    }
  }

  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("lucky-daily", {
        name: "Lucky AI Daily Motivation",
        importance: Notifications.AndroidImportance.HIGH,
        sound: "default",
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF2E93"
      });
    } catch (err) {
      console.warn("Failed to set Android notification channel:", err);
    }
  }
}

/**
 * Loads notification preferences from database settings
 */
export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  try {
    const saved = await getSetting<NotificationPreferences>(SETTINGS_KEY);
    if (saved && typeof saved.enabled === "boolean") {
      return {
        ...DEFAULT_NOTIFICATION_PREFERENCES,
        ...saved
      };
    }
  } catch (err) {
    console.warn("Failed to read notification preferences:", err);
  }
  return { ...DEFAULT_NOTIFICATION_PREFERENCES };
}

/**
 * Saves notification preferences to database settings
 */
export async function saveNotificationPreferences(
  prefs: NotificationPreferences
): Promise<void> {
  try {
    await setSetting(SETTINGS_KEY, prefs);
  } catch (err) {
    console.error("Failed to save notification preferences:", err);
  }
}

/**
 * Requests device notification permissions
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;

    const request = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true
      }
    });
    return request.granted;
  } catch (err) {
    console.warn("Error requesting notification permissions:", err);
    return false;
  }
}

/**
 * Generates notification content based on selected categories
 */
function buildDailyNotificationContent(categories: NotificationCategory[]): {
  title: string;
  body: string;
  data: Record<string, any>;
} {
  const activeCategories = categories.length > 0 ? categories : (["quotes"] as NotificationCategory[]);
  const chosenCat = activeCategories[Math.floor(Math.random() * activeCategories.length)];

  if (chosenCat === "books") {
    const book = RECOMMENDED_BOOKS[Math.floor(Math.random() * RECOMMENDED_BOOKS.length)];
    return {
      title: "Lucky AI · Book Pick 📚",
      body: `"${book.title}" by ${book.author}: ${book.keyTakeaway.slice(0, 110)}...`,
      data: { type: "books", item: book }
    };
  }

  if (chosenCat === "content") {
    const content = EDUCATIONAL_CONTENT[Math.floor(Math.random() * EDUCATIONAL_CONTENT.length)];
    return {
      title: "Lucky AI · Money Concept 💡",
      body: `${content.title}: ${content.keyPrinciple}`,
      data: { type: "content", item: content }
    };
  }

  // Default to quotes
  const quote = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
  return {
    title: "Lucky AI · Daily Motivation 🍀",
    body: `"${quote.quote}" — ${quote.author}`,
    data: { type: "quotes", item: quote }
  };
}

/**
 * Cancels all scheduled local notifications
 */
export async function cancelDailyNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (err) {
    console.warn("Failed to cancel scheduled notifications:", err);
  }
}

/**
 * Schedules daily local notifications according to preferences
 */
export async function scheduleDailyNotifications(
  prefs: NotificationPreferences
): Promise<{ success: boolean; message: string }> {
  if (Platform.OS === "web") {
    return {
      success: false,
      message: "Push notifications are not supported on Web. Use on iOS or Android for daily reminders."
    };
  }

  await initNotificationService();

  if (!prefs.enabled) {
    await cancelDailyNotifications();
    await saveNotificationPreferences(prefs);
    return {
      success: true,
      message: "Daily notifications have been disabled."
    };
  }

  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    return {
      success: false,
      message: "Notification permission was not granted by your device. Please enable notifications in your phone Settings."
    };
  }

  // Cancel prior scheduled jobs to avoid duplicates
  await cancelDailyNotifications();

  try {
    const content = buildDailyNotificationContent(prefs.categories);

    // Schedule repeating daily notification
    await Notifications.scheduleNotificationAsync({
      content: {
        title: content.title,
        body: content.body,
        sound: "default",
        data: content.data
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: prefs.hour,
        minute: prefs.minute,
        channelId: Platform.OS === "android" ? "lucky-daily" : undefined
      }
    });

    const updatedPrefs: NotificationPreferences = {
      ...prefs,
      enabled: true,
      lastScheduledAt: new Date().toISOString()
    };
    await saveNotificationPreferences(updatedPrefs);

    const timeStr = formatNotificationTime(prefs.hour, prefs.minute);
    const categoryNames = prefs.categories
      .map((c) => {
        if (c === "quotes") return "Motivational Quotes";
        if (c === "books") return "Finance Book Picks";
        if (c === "content") return "Educational Videos";
        return c;
      })
      .join(", ");

    return {
      success: true,
      message: `🔔 Daily Lucky AI alerts scheduled for **${timeStr}** every day!\n\n• **Categories**: ${categoryNames || "All Topics"}\n• You'll receive daily mindset boosts, financial literacy book summaries, or educational concepts directly to your home screen.`
    };
  } catch (err: any) {
    console.error("Failed to schedule daily notifications:", err);
    return {
      success: false,
      message: `Could not schedule notification: ${err?.message || "Unknown error"}`
    };
  }
}

/**
 * AI Tool Helper: Toggles or updates daily notifications based on natural language or tool params
 */
export async function toggleNotificationPreference(options: {
  enabled?: boolean;
  hour?: number;
  minute?: number;
  categories?: NotificationCategory[];
}): Promise<{ success: boolean; message: string; preferences: NotificationPreferences }> {
  const current = await getNotificationPreferences();

  const nextEnabled = options.enabled !== undefined ? options.enabled : !current.enabled;
  const nextHour = options.hour !== undefined ? Math.max(0, Math.min(23, options.hour)) : current.hour;
  const nextMinute = options.minute !== undefined ? Math.max(0, Math.min(59, options.minute)) : current.minute;
  const nextCategories = options.categories && options.categories.length > 0 ? options.categories : current.categories;

  const nextPrefs: NotificationPreferences = {
    enabled: nextEnabled,
    hour: nextHour,
    minute: nextMinute,
    categories: nextCategories
  };

  const scheduleResult = await scheduleDailyNotifications(nextPrefs);

  return {
    success: scheduleResult.success,
    message: scheduleResult.message,
    preferences: nextPrefs
  };
}

export function formatNotificationTime(hour: number, minute: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  const m = minute.toString().padStart(2, "0");
  const ampm = hour >= 12 ? "PM" : "AM";
  return `${h}:${m} ${ampm}`;
}

export function getRandomMotivationalQuote(): MotivationalQuote {
  return MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
}

export function getRandomBookRecommendation(): BookRecommendation {
  return RECOMMENDED_BOOKS[Math.floor(Math.random() * RECOMMENDED_BOOKS.length)];
}

export function getRandomEducationalContent(): EducationalContent {
  return EDUCATIONAL_CONTENT[Math.floor(Math.random() * EDUCATIONAL_CONTENT.length)];
}

/**
 * Schedule a friendly notification for an upcoming bill (e.g. Rent, Truck payment, Water)
 * Fires 1 day before the due date at 9:00 AM, or immediately on due morning if tomorrow is due.
 */
export async function scheduleBillReminderNotification(
  billId: string,
  title: string,
  amount: number,
  dueDateStr: string,
  currencySymbol = "$"
): Promise<boolean> {
  try {
    if (Platform.OS === "web") return false;

    const parts = dueDateStr.split("-").map(Number);
    if (parts.length !== 3) return false;
    const [year, month, day] = parts;
    
    // Set reminder for the morning before due date
    const triggerDate = new Date(year, month - 1, day - 1, 9, 0, 0);
    const now = new Date();

    // If day before has already passed, schedule for 8:00 AM on due day
    let finalTriggerDate = triggerDate;
    if (triggerDate.getTime() <= now.getTime()) {
      finalTriggerDate = new Date(year, month - 1, day, 8, 0, 0);
    }

    if (finalTriggerDate.getTime() <= now.getTime()) {
      // Due date is in the past
      return false;
    }

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      const request = await Notifications.requestPermissionsAsync();
      if (request.status !== "granted") return false;
    }

    await Notifications.scheduleNotificationAsync({
      identifier: `bill_reminder_${billId}`,
      content: {
        title: `📑 Bill Due Soon: ${title}`,
        body: `Reminder: Your ${title} payment of ${currencySymbol}${amount.toFixed(2)} is due on ${dueDateStr}. Keep your bingo bankroll secure!`,
        sound: true,
        data: { billId, type: "bill_reminder" }
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: finalTriggerDate
      }
    });

    return true;
  } catch (err) {
    console.warn("Failed to schedule bill reminder:", err);
    return false;
  }
}

export async function cancelBillReminderNotification(billId: string): Promise<void> {
  try {
    if (Platform.OS === "web") return;
    await Notifications.cancelScheduledNotificationAsync(`bill_reminder_${billId}`);
  } catch {
    // Ignore error if not found
  }
}

/**
 * Send an immediate alert when user reaches 80% or 100% of their monthly bingo spending limit
 */
export async function sendBudgetAlertNotification(
  level: 80 | 100,
  spent: number,
  limit: number,
  currency = "$"
): Promise<boolean> {
  try {
    if (Platform.OS === "web") return false;

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      const request = await Notifications.requestPermissionsAsync();
      if (request.status !== "granted") return false;
    }

    const is100 = level === 100;
    const title = is100
      ? "🚨 Monthly Bingo Limit Reached!"
      : "⚠️ Approaching Bingo Budget Limit (80%)";

    const body = is100
      ? `You have spent ${currency}${spent.toFixed(0)} of your ${currency}${limit.toFixed(0)} limit. Protect your rent & bills—lock in your bankroll!`
      : `You have spent ${currency}${spent.toFixed(0)} of your ${currency}${limit.toFixed(0)} limit (80% used). Play mindfully for the rest of the month!`;

    await Notifications.scheduleNotificationAsync({
      identifier: `budget_alert_${level}_${new Date().toISOString().slice(0, 7)}`,
      content: {
        title,
        body,
        sound: true,
        data: { type: "budget_limit_alert", level, spent, limit }
      },
      trigger: null // immediate delivery
    });

    return true;
  } catch (err) {
    console.warn("Failed to send budget alert notification:", err);
    return false;
  }
}
