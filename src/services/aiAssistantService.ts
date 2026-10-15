import { useGameStore } from "@/store/useGameStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAchievementStore } from "@/store/useAchievementStore";
import { GameSession, GameType, NewGameSession, WinningPattern } from "@/types";
import { GAME_TYPES, WINNING_PATTERNS } from "@/constants/options";
import { formatCurrency, formatSignedCurrency, toPercent } from "@/utils/format";
import {
  toggleNotificationPreference,
  getNotificationPreferences,
  formatNotificationTime,
  NotificationCategory,
  getRandomMotivationalQuote,
  getRandomBookRecommendation,
  getRandomEducationalContent,
  MOTIVATIONAL_QUOTES,
  RECOMMENDED_BOOKS,
  EDUCATIONAL_CONTENT
} from "./notificationService";

// -------------------------------------------------------------
// STRUCTURED FUNCTION CALLING TOOL DEFINITIONS
// -------------------------------------------------------------

export interface AIToolParameterProperty {
  type: string;
  description: string;
  enum?: string[];
  items?: { type: string };
}

export interface AIToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, AIToolParameterProperty>;
    required: string[];
  };
}

export const aiTools: AIToolDefinition[] = [
  {
    name: "logBingoSession",
    description: "Logs a new bingo game session to the journal with location, game type, buy-in amount, winnings, patterns, and notes.",
    parameters: {
      type: "object",
      properties: {
        location: {
          type: "string",
          description: "Name of the bingo hall, casino, or event location (e.g. 'Emerald City Bingo', 'Grand Casino')."
        },
        gameType: {
          type: "string",
          enum: ["75-Ball", "90-Ball", "Coverall", "Speed Bingo", "Blackout", "Custom"],
          description: "Type of bingo game played."
        },
        buyIn: {
          type: "number",
          description: "Total buy-in cost / cash spent on cards or electronic machines."
        },
        winnings: {
          type: "number",
          description: "Total cash won / payout received. Defaults to 0 if no payout."
        },
        patterns: {
          type: "array",
          items: { type: "string" },
          description: "List of winning patterns achieved (e.g., ['Single Line', 'Four Corners'])."
        },
        notes: {
          type: "string",
          description: "Additional session notes, lucky numbers, or table memories."
        }
      },
      required: ["buyIn"]
    }
  },
  {
    name: "getUserStatsSummary",
    description: "Calculates and returns the user's total games played, total spent, total won, and overall net profit directly from useGameStore.",
    parameters: {
      type: "object",
      properties: {
        filter: {
          type: "string",
          description: "Optional filter scope (e.g., 'all', 'recent')."
        }
      },
      required: []
    }
  },
  {
    name: "toggleDailyNotifications",
    description: "Configures or toggles scheduled daily push notifications for motivational quotes, finance book summaries, or educational YouTube video concepts.",
    parameters: {
      type: "object",
      properties: {
        enabled: {
          type: "boolean",
          description: "Whether to enable (true) or disable (false) daily push notifications."
        },
        action: {
          type: "string",
          enum: ["enable", "disable", "toggle", "status"],
          description: "The intended action for daily notifications."
        },
        time: {
          type: "string",
          description: "Preferred delivery time in format '09:00', '9 AM', or '21:00'."
        },
        categories: {
          type: "array",
          items: { type: "string" },
          description: "Categories to subscribe to: 'quotes', 'books', 'content'."
        }
      },
      required: []
    }
  },
  {
    name: "getGeneralAdvice",
    description: "Returns structured expertise and practical advice on bingo probability math, bankroll management, financial mindset, book summaries, or motivational encouragement.",
    parameters: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: ["bingo_math", "money_mindset", "motivation", "book_summary", "educational_content", "general"],
          description: "The domain of advice requested."
        },
        topic: {
          type: "string",
          description: "Specific topic (e.g. 'Granville strategy', 'Tippett theory', '50/30/20 budget', 'The Psychology of Money', 'streak recovery')."
        },
        query: {
          type: "string",
          description: "The full user query."
        }
      },
      required: ["category"]
    }
  },
  {
    name: "getAppHelp",
    description: "Answers user questions regarding app features including exporting CSVs, calendar challenges, custom lucky symbols, and journal tracking.",
    parameters: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          enum: ["csv_export", "calendar_challenges", "lucky_symbols", "logging_games", "general"],
          description: "The specific feature topic the user is asking about."
        },
        question: {
          type: "string",
          description: "The user query or question text."
        }
      },
      required: ["topic"]
    }
  },
  {
    name: "calculateBudgetAndBankroll",
    description: "Calculates personal financial budgeting, rent/bills deductions, guaranteed money on the side (savings/emergency vault), and a safe responsible bingo gaming bankroll with per-session limits.",
    parameters: {
      type: "object",
      properties: {
        income: {
          type: "number",
          description: "Total monthly or paycheck income / available money pool (e.g. 4000)."
        },
        rent: {
          type: "number",
          description: "Monthly rent or housing expenses (e.g. 2400)."
        },
        bills: {
          type: "number",
          description: "Utility bills, groceries, or other fixed monthly costs."
        },
        savingsTarget: {
          type: "number",
          description: "Target money on the side or savings reserve."
        }
      },
      required: []
    }
  },
  {
    name: "updateSessionLocation",
    description: "Updates the venue or hall location of the user's most recent logged bingo session.",
    parameters: {
      type: "object",
      properties: {
        location: {
          type: "string",
          description: "Name of the venue, bingo hall, casino, or community room."
        }
      },
      required: ["location"]
    }
  }
];

export interface ExternalReferralProvider {
  name: "ChatGPT" | "Claude" | "DeepSeek";
  url: string;
  badge: string;
  color: string;
}

export interface ExternalReferralData {
  query: string;
  prompt: string;
  providers: ExternalReferralProvider[];
}

export interface ToolCallResult {
  tool: string;
  success: boolean;
  message: string;
  data?: any;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant" | "system";
  text: string;
  timestamp: string;
  toolExecution?: {
    toolName: string;
    success: boolean;
    data?: any;
  };
  externalReferral?: ExternalReferralData;
  isError?: boolean;
}

export interface AIResponse {
  text: string;
  toolCall?: {
    name: string;
    args: Record<string, any>;
    result: ToolCallResult;
  };
  externalReferral?: ExternalReferralData;
  suggestedReplies?: string[];
  isError?: boolean;
}

// -------------------------------------------------------------
// HELPER TO CONSTRUCT EXTERNAL REFERRAL DEEP LINKS
// -------------------------------------------------------------

export function buildExternalReferral(userQuery: string): ExternalReferralData {
  const query = userQuery.trim();
  const encodedQuery = encodeURIComponent(query);

  return {
    query,
    prompt: query,
    providers: [
      {
        name: "ChatGPT",
        url: `https://chatgpt.com/?q=${encodedQuery}`,
        badge: "OpenAI",
        color: "#10A37F"
      },
      {
        name: "Claude",
        url: `https://claude.ai/new?q=${encodedQuery}`,
        badge: "Anthropic",
        color: "#D97706"
      },
      {
        name: "DeepSeek",
        url: `https://chat.deepseek.com/`,
        badge: "DeepSeek",
        color: "#3B82F6"
      }
    ]
  };
}

// -------------------------------------------------------------
// TOOL EXECUTORS
// -------------------------------------------------------------

/**
 * Tool 1: logBingoSession
 */
export async function executeLogBingoSession(args: {
  location?: string;
  gameType?: string;
  buyIn?: number;
  winnings?: number;
  patterns?: string[];
  notes?: string;
}): Promise<ToolCallResult> {
  try {
    const buyIn = Math.max(0, Number(args.buyIn) || 0);
    const winnings = Math.max(0, Number(args.winnings) || 0);
    const isLocationMissing =
      !args.location ||
      args.location.trim().length === 0 ||
      args.location === "Local Bingo Hall" ||
      args.location === "Unspecified Venue";
    const location = !isLocationMissing ? args.location!.trim() : "Unspecified Venue";

    const gameType: GameType = GAME_TYPES.includes(args.gameType as GameType)
      ? (args.gameType as GameType)
      : "75-Ball";

    let patterns: WinningPattern[] = [];
    if (Array.isArray(args.patterns) && args.patterns.length > 0) {
      patterns = args.patterns.filter((p): p is WinningPattern =>
        WINNING_PATTERNS.includes(p as WinningPattern) || p === "None"
      );
    }
    if (patterns.length === 0) {
      patterns = winnings > 0 ? (winnings >= 1000 ? ["Coverall", "Single Line"] : ["Single Line"]) : ["None"];
    }

    const notes = args.notes?.trim() || "Logged via Lucky AI 🍀";

    const newSession: NewGameSession = {
      dateTime: new Date().toISOString(),
      location,
      gameType,
      buyIn,
      winnings,
      patterns,
      notes,
      photoUri: null
    };

    const store = useGameStore.getState();
    let createdGame: GameSession;
    if (typeof store.addGameSession === "function") {
      createdGame = await store.addGameSession(newSession);
    } else {
      createdGame = await store.addGame(newSession);
    }

    await store.refresh();

    const currency = useSettingsStore.getState().currencySymbol;
    const netProfit = winnings - buyIn;

    let confirmationText = "";
    if (netProfit > 0) {
      confirmationText = `🎉 **BINGO WIN!** I've logged your ${gameType} session${!isLocationMissing ? ` at "${location}"` : ""}.\n\n• **Buy-in:** ${formatCurrency(buyIn, currency)}\n• **Cash Won:** ${formatCurrency(winnings, currency)}\n• **Net Profit:** ${formatSignedCurrency(netProfit, currency)} (In the green! 🍀)`;
    } else if (netProfit === 0) {
      confirmationText = `⚖️ **Break-even session** logged${!isLocationMissing ? ` at "${location}"` : ""}.\n\n• **Buy-in:** ${formatCurrency(buyIn, currency)}\n• **Cash Won:** ${formatCurrency(winnings, currency)}\n• **Net:** ${formatCurrency(0, currency)}`;
    } else {
      confirmationText = `📝 **Session recorded**${!isLocationMissing ? ` at "${location}"` : ""}.\n\n• **Buy-in:** ${formatCurrency(buyIn, currency)}\n• **Winnings:** ${formatCurrency(winnings, currency)}\n• **Net:** ${formatSignedCurrency(netProfit, currency)}\n\nEvery session sharpens your skills for the next jackpot! ✨`;
    }

    // Follow-up question 1: Ask for location if not specified
    if (isLocationMissing) {
      confirmationText += `\n\n📍 **Where did you play?** Which bingo hall or casino were you at? Tell me the venue name so I can log it for your location statistics!`;
    }

    // Follow-up question 2: Proactively offer budgeting
    confirmationText += `\n\n💰 **Would you like me to calculate a budget for this win?** I can help you safely put money on the side for your savings vault, budget for upcoming rent & bills, and determine your safe bankroll for future bingo sessions!`;

    return {
      tool: "logBingoSession",
      success: true,
      message: confirmationText,
      data: {
        ...createdGame,
        needsLocation: isLocationMissing,
        proposeBudgeting: true
      }
    };
  } catch (error: any) {
    console.error("Error executing logBingoSession:", error);
    return {
      tool: "logBingoSession",
      success: false,
      message: `Failed to log bingo session: ${error?.message || "Unknown storage error."}`
    };
  }
}

/**
 * Tool: updateSessionLocation
 * Updates venue of the latest logged game session
 */
export async function executeUpdateSessionLocation(args: {
  location?: string;
}): Promise<ToolCallResult> {
  try {
    const rawLoc = (args.location || "").trim();
    const cleanLoc = rawLoc
      .replace(/^(?:it was at|it was in|was at|at the|in the|at|in)\s+/i, "")
      .replace(/[📍🎯]+$/g, "")
      .trim();

    if (!cleanLoc) {
      return {
        tool: "updateSessionLocation",
        success: false,
        message: "Please tell me the name of the bingo hall or casino where you played!"
      };
    }

    const updated = await useGameStore.getState().updateLatestGameLocation(cleanLoc);
    if (!updated) {
      return {
        tool: "updateSessionLocation",
        success: false,
        message: "No recent bingo sessions found in your journal to update."
      };
    }

    const currency = useSettingsStore.getState().currencySymbol;
    return {
      tool: "updateSessionLocation",
      success: true,
      message: `📍 **Venue Recorded: "${cleanLoc}"!**\n\nI've updated your latest session (${formatCurrency(updated.buyIn, currency)} buy-in / ${formatCurrency(updated.winnings, currency)} won) with the location **${cleanLoc}**! 🎯\n\n💰 **Would you like to do some budgeting now?** Just tell me your monthly income, rent, or upcoming bills (e.g. *"I have 4000 this month my rent is 2400"*), and I will calculate your safe bankroll and savings vault!`,
      data: updated
    };
  } catch (err: any) {
    return {
      tool: "updateSessionLocation",
      success: false,
      message: `Failed to update venue location: ${err?.message || "Unknown error"}`
    };
  }
}

/**
 * Tool 2: getUserStatsSummary
 */
export function executeGetUserStatsSummary(): ToolCallResult {
  try {
    const games = useGameStore.getState().games;
    const currency = useSettingsStore.getState().currencySymbol;

    const totalGames = games.length;
    if (totalGames === 0) {
      return {
        tool: "getUserStatsSummary",
        success: true,
        message: "📊 You haven't recorded any bingo games yet!\n\nTap 'Log New Game' on the dashboard or tell me 'Log a $20 game' to record your first session.",
        data: {
          totalGames: 0,
          totalSpent: 0,
          totalWon: 0,
          netProfit: 0,
          winRate: 0
        }
      };
    }

    const totalSpent = games.reduce((acc, g) => acc + (Number(g.buyIn) || 0), 0);
    const totalWon = games.reduce((acc, g) => acc + (Number(g.winnings) || 0), 0);
    const netProfit = totalWon - totalSpent;
    const winningGames = games.filter((g) => (Number(g.winnings) || 0) > (Number(g.buyIn) || 0)).length;
    const winRate = totalGames > 0 ? (winningGames / totalGames) * 100 : 0;

    const bestWinSession = [...games].sort((a, b) => b.winnings - a.winnings)[0];
    const evaluation = useAchievementStore.getState().evaluation;

    const message = [
      "📊 **Your Lucky Bingo Performance Summary:**",
      `• **Player Rank:** Level ${evaluation.rank.level} · ${evaluation.rank.title} ${evaluation.rank.badgeEmoji} (${evaluation.rank.currentXP} XP)`,
      `• **Badges Unlocked:** ${evaluation.unlockedCount} of ${evaluation.totalCount} achievements`,
      `• **Total Games Played:** ${totalGames} sessions`,
      `• **Total Spent (Buy-ins):** ${formatCurrency(totalSpent, currency)}`,
      `• **Total Cash Won:** ${formatCurrency(totalWon, currency)}`,
      `• **Overall Net Profit:** ${formatSignedCurrency(netProfit, currency)} ${netProfit >= 0 ? "🍀 (Profitable!)" : "📉"}`,
      `• **Win Rate:** ${toPercent(winRate)} (${winningGames} profitable sessions out of ${totalGames})`,
      bestWinSession && bestWinSession.winnings > 0
        ? `• **Best Win:** ${formatCurrency(bestWinSession.winnings, currency)} at ${bestWinSession.location}`
        : null
    ]
      .filter(Boolean)
      .join("\n");

    return {
      tool: "getUserStatsSummary",
      success: true,
      message,
      data: {
        totalGames,
        totalSpent,
        totalWon,
        netProfit,
        winRate,
        winningGames
      }
    };
  } catch (error: any) {
    console.error("Error executing getUserStatsSummary:", error);
    return {
      tool: "getUserStatsSummary",
      success: false,
      message: `Failed to calculate user stats: ${error?.message || "Store query error."}`
    };
  }
}

/**
 * Tool 3: toggleDailyNotifications
 */
export async function executeToggleDailyNotifications(args: {
  enabled?: boolean;
  action?: string;
  time?: string;
  categories?: string[];
}): Promise<ToolCallResult> {
  try {
    const current = await getNotificationPreferences();

    let shouldEnable = current.enabled;
    if (args.action === "enable") shouldEnable = true;
    else if (args.action === "disable") shouldEnable = false;
    else if (args.action === "toggle") shouldEnable = !current.enabled;
    else if (args.enabled !== undefined) shouldEnable = args.enabled;

    // Parse time if provided (e.g. "9 AM", "09:30", "14:00")
    let hour = current.hour;
    let minute = current.minute;

    if (args.time) {
      const parsedTime = parseTimeString(args.time);
      if (parsedTime) {
        hour = parsedTime.hour;
        minute = parsedTime.minute;
        shouldEnable = true; // Setting a specific time implies enabling
      }
    }

    // Parse categories if provided
    let categories: NotificationCategory[] = current.categories;
    if (args.categories && args.categories.length > 0) {
      const valid = args.categories.filter(
        (c): c is NotificationCategory => c === "quotes" || c === "books" || c === "content"
      );
      if (valid.length > 0) {
        categories = valid;
        shouldEnable = true;
      }
    }

    if (args.action === "status") {
      const timeStr = formatNotificationTime(current.hour, current.minute);
      return {
        tool: "toggleDailyNotifications",
        success: true,
        message: current.enabled
          ? `🔔 Daily notifications are **Enabled** at **${timeStr}**.\n\n• **Active Categories**: ${current.categories.join(", ")}\n• To change time or disable, say "Turn off notifications" or "Change notification time to 8 AM".`
          : `🔕 Daily notifications are currently **Disabled**.\n\nSay "Enable daily mindset tips at 9 AM" or "Turn on daily notifications" anytime to start receiving motivational & finance insights.`,
        data: current
      };
    }

    const res = await toggleNotificationPreference({
      enabled: shouldEnable,
      hour,
      minute,
      categories
    });

    return {
      tool: "toggleDailyNotifications",
      success: res.success,
      message: res.message,
      data: res.preferences
    };
  } catch (error: any) {
    console.error("Error executing toggleDailyNotifications:", error);
    return {
      tool: "toggleDailyNotifications",
      success: false,
      message: `Failed to configure notifications: ${error?.message || "Internal error."}`
    };
  }
}

/**
 * Parses time strings like "9 AM", "9:30am", "21:00", "8:15"
 */
function parseTimeString(raw: string): { hour: number; minute: number } | null {
  const clean = raw.trim().toLowerCase();
  const match = clean.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (!match) return null;

  let hour = parseInt(match[1], 10);
  const minute = match[2] ? parseInt(match[2], 10) : 0;
  const ampm = match[3];

  if (ampm === "pm" && hour < 12) hour += 12;
  if (ampm === "am" && hour === 12) hour = 0;

  if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
    return { hour, minute };
  }
  return null;
}

/**
 * Tool 4: getGeneralAdvice
 * Rich structured advice across Bingo Math, Financial Mindset, Motivation, Books, & Content
 */
export function executeGetGeneralAdvice(args: {
  category: "bingo_math" | "money_mindset" | "motivation" | "book_summary" | "educational_content" | "general";
  topic?: string;
  query?: string;
}): ToolCallResult {
  const { category, topic, query = "" } = args;
  const lowerQuery = (query + " " + (topic || "")).toLowerCase();

  let adviceMessage = "";

  switch (category) {
    case "bingo_math": {
      if (lowerQuery.includes("granville")) {
        adviceMessage = [
          "📐 **Joseph E. Granville's Bingo Strategy:**",
          "",
          "Joseph Granville, a renowned financial analyst, discovered that bingo drawings obey natural statistical dispersion in the long run. His 3 Golden Rules for choosing cards:",
          "",
          "1. **High vs. Low Balance**: Choose cards with an equal split of numbers below 38 and numbers 38 through 75.",
          "2. **Odd vs. Even Balance**: A winning card typically features an even distribution of odd and even digits (e.g., three odds, two evens per column).",
          "3. **Ending Digit Diversity**: Ensure the last digits of your numbers vary across 0 through 9 (avoid cards with multiple numbers ending in the same digit like 13, 23, 43, 63).",
          "",
          "💡 **Lucky AI Takeaway**: When selecting paper cards at the counter, scan for variety across endings and odd/even balance."
        ].join("\n");
      } else if (lowerQuery.includes("tippett")) {
        adviceMessage = [
          "🎯 **L.H.C. Tippett's Bingo Theory:**",
          "",
          "British statistician L.H.C. Tippett applied the Law of Large Numbers to 75-ball bingo. The median number is **38**.",
          "",
          "• **Short Games (Single Line, 4 Corners, Speed Bingo)**:",
          "  Fewer balls are drawn (usually 10 to 20 calls). Drawn numbers are statistically more clustered near the extremes (1–20 and 60–75). Pick cards with extreme numbers!",
          "",
          "• **Long Games (Coverall, Blackout, Complex Shapes)**:",
          "  Many balls are drawn (50 to 65+ calls). The drawn numbers gravitate strongly towards the median (38). Pick cards with numbers tightly centered between 30 and 45!",
          "",
          "💡 **Lucky AI Tip**: Check the hall's game schedule before each round to adapt your card selections between short lines and coveralls."
        ].join("\n");
      } else if (lowerQuery.includes("card") || lowerQuery.includes("probability") || lowerQuery.includes("odds")) {
        adviceMessage = [
          "🎲 **Bingo Odds & Card Selection Math:**",
          "",
          "• **The Core Winning Formula**:",
          "  `Your Win Chance = (Cards You Play) ÷ (Total Cards in Play in the Hall)`",
          "",
          "• **Hall Crowd Sizing**:",
          "  Playing 10 cards in a local session with 100 total cards in play gives you a **10% chance** of winning each pot.",
          "  Playing 50 cards in a massive hall with 2,000 cards in play gives you only a **2.5% chance**.",
          "",
          "• **The Daubing Threshold**:",
          "  Never buy more paper cards than your eyes can comfortably scan (usually 4 to 6 for standard players, 9 to 12 for veterans). Missing one called number reduces your card's value to zero!",
          "  Consider electronic handheld units (TEDs) if you want 30+ card coverage without daub fatigue."
        ].join("\n");
      } else {
        adviceMessage = [
          "🍀 **Smart Bankroll Management for Bingo:**",
          "",
          "1. **The 5% Session Rule**: Never allocate more than 5% of your monthly recreational fund to a single evening.",
          "2. **Strict Stop-Loss**: Bring only cash in an entertainment envelope. Leave debit/credit cards in your glove compartment.",
          "3. **The 'Vault' Rule for Wins**: If you hit a jackpot, immediately pocket your initial buy-in. Only play from excess profit!",
          "4. **Split Pots Awareness**: In crowded halls, coverall jackpots often get split 2 or 3 ways. Keep expected value in mind before buying high-dollar extra specials."
        ].join("\n");
      }
      break;
    }

    case "money_mindset": {
      if (lowerQuery.includes("50/30/20") || lowerQuery.includes("budget")) {
        adviceMessage = [
          "💰 **The 50/30/20 Budgeting Rule for Players:**",
          "",
          "• **50% Needs**: Essential living expenses (housing, utilities, groceries, healthcare).",
          "• **30% Wants & Play**: Entertainment, dining out, and your dedicated bingo journal bankroll.",
          "• **20% Financial Freedom**: Emergency savings, debt retirement, and broad market investments.",
          "",
          "✨ **How to Apply It**:",
          "When your bingo bankroll lives entirely within your pre-allocated 30% 'Wants' bucket, you can enjoy every session with zero financial stress or guilt!"
        ].join("\n");
      } else if (lowerQuery.includes("house money") || lowerQuery.includes("streak") || lowerQuery.includes("fallacy")) {
        adviceMessage = [
          "🧠 **The 'House Money' Trap & Streak Psychology:**",
          "",
          "• **The Illusion**: Gamblers often think, *'I just won $300, so I'm playing with house money — it doesn't matter if I lose it.'*",
          "• **The Reality**: The moment the caller announces your winning card and the cashier hands you cash, that money is **100% YOUR money**.",
          "• **The Sunk Cost Fallacy**: Trying to 'win back' money spent on earlier games by buying expensive pull-tabs or extra cards is the fastest way to deplete your funds. Accept variance and stick to your limits."
        ].join("\n");
      } else {
        adviceMessage = [
          "📈 **Building Long-Term Wealth While Enjoying Games:**",
          "",
          "• **Pay Yourself First**: Divert money into savings on payday before spending on recreational hobbies.",
          "• **Rule of 72**: Divide 72 by your annual interest/return rate to see how quickly your money doubles (e.g. 72 ÷ 8% = 9 years).",
          "• **Low-Cost Index Funds**: Over long horizons, broad market index funds (like total stock market or S&P 500) average 7-10% annual historical returns.",
          "• **Emergency Buffer**: Maintain 3 to 6 months of living expenses in a High-Yield Savings Account (HYSA)."
        ].join("\n");
      }
      break;
    }

    case "motivation": {
      const quote = getRandomMotivationalQuote();
      adviceMessage = [
        "🌟 **Mindset Boost & Daily Motivation:**",
        "",
        `> "${quote.quote}"`,
        `> — **${quote.author}**`,
        "",
        `✨ **Mindset Insight:** ${quote.mindsetTip}`,
        "",
        "**Today's Growth Action**: Remember that luck is where preparation meets opportunity. Stay disciplined, track every session, and enjoy the journey!"
      ].join("\n");
      break;
    }

    case "book_summary": {
      const matchedBook = RECOMMENDED_BOOKS.find((b) =>
        lowerQuery.includes(b.title.toLowerCase()) || lowerQuery.includes(b.author.toLowerCase())
      ) || getRandomBookRecommendation();

      adviceMessage = [
        `📚 **Recommended Reading: "${matchedBook.title}"**`,
        `*by ${matchedBook.author}*`,
        "",
        `🏷️ **Theme**: ${matchedBook.tagline}`,
        "",
        `🔑 **Core Takeaway**: ${matchedBook.keyTakeaway}`,
        "",
        `🎯 **Actionable Habit**: ${matchedBook.suggestedAction}`
      ].join("\n");
      break;
    }

    case "educational_content": {
      const content = getRandomEducationalContent();
      adviceMessage = [
        `💡 **Educational Spotlight: ${content.title}**`,
        `*Source: ${content.creatorOrTopic}*`,
        "",
        `📖 **Overview**: ${content.summary}`,
        "",
        `🔑 **Key Principle**: ${content.keyPrinciple}`,
        "",
        `🔍 **Search on YouTube**: "${content.youtubeQuery}"`
      ].join("\n");
      break;
    }

    default: {
      adviceMessage = [
        "🍀 **Lucky AI Personal Development & Game Intelligence:**",
        "",
        "I provide deep assistance across 3 core pillars:",
        "1. **Bingo Math & Strategy**: Granville system, Tippett theory, card density odds, and bankroll protection.",
        "2. **Financial Literacy**: 50/30/20 budgeting, compound interest, emergency reserves, and overcoming the 'house money' fallacy.",
        "3. **Daily Motivation & Habits**: Atomic habits, stoic resilience through streaks, and daily push notification boosts.",
        "",
        "What specific topic or question can I break down for you?"
      ].join("\n");
      break;
    }
  }

  return {
    tool: "getGeneralAdvice",
    success: true,
    message: adviceMessage,
    data: { category, topic }
  };
}

/**
 * Tool 5: getAppHelp
 */
export function executeGetAppHelp(topic: string, _userQuery?: string): ToolCallResult {
  let helpContent = "";

  switch (topic) {
    case "csv_export":
      helpContent = [
        "📂 **How to Export Your Bingo Records (CSV / JSON):**",
        "",
        "1. Open the **Settings** tab in the bottom navigation bar.",
        "2. Scroll down to the **Data & Storage** section.",
        "3. Tap **Export CSV (Spreadsheet)** to generate a `.csv` file perfect for Microsoft Excel, Apple Numbers, or Google Sheets.",
        "4. Tap **Export JSON (Backup)** if you want a complete raw data backup of your sessions.",
        "5. The native device Share Sheet will pop up allowing you to AirDrop, save to Files, email, or message your file instantly!"
      ].join("\n");
      break;

    case "calendar_challenges":
      helpContent = [
        "🏆 **How Bingo Calendar Challenges Work:**",
        "",
        "• **Bingo Challenge Card**: A gamified 5x5 board filled with 25 real-world bingo milestones (e.g., 'Log First Win', 'Play Weekend Session', 'Try New Bingo Hall', 'Snap Lucky Dauber Photo').",
        "• **FREE SPACE**: Center tile is unlocked by default!",
        "• **Tap to Complete**: Simply tap any challenge tile to mark it complete and attach photo evidence from your device camera or library.",
        "• **Hit a Bingo**: Connect 5 completed squares in any row, column, or diagonal to score an official Bingo!"
      ].join("\n");
      break;

    case "lucky_symbols":
      helpContent = [
        "🍀 **How Custom Lucky Symbols & Rituals Work:**",
        "",
        "Navigate to the **Lucky** tab (Sparkles icon) to discover dedicated superstitious tools:",
        "1. **Charms**: Add personal charms, talismans, or daubers with custom emojis, photo attachments, and active toggles.",
        "2. **Books**: Keep a study log of bingo strategy guides, books, and tactics with star ratings and key takeaways.",
        "3. **Reminders**: Set scheduled alerts for your personal lucky playing days and hours.",
        "4. **Notes**: Journal your lucky seat numbers, table habits, and rituals."
      ].join("\n");
      break;

    case "logging_games":
      helpContent = [
        "🎲 **Logging Bingo Games:**",
        "",
        "You have two fast ways to log sessions:",
        "1. **Right here with Lucky AI**: Just tell me 'Log a $20 game at Elks Lodge with $100 win' or 'Spent $15 at Palace'.",
        "2. **Log Game Screen**: Tap the big **Log New Game** button on the Dashboard for full photo capture, custom date/time picking, and specific winning pattern tags."
      ].join("\n");
      break;

    default:
      helpContent = [
        "✨ **Welcome to My Lucky Bingo Journal!**",
        "",
        "Here are the core features you can explore:",
        "• **Dashboard**: Track your real-time net profit, win rate, and monthly spend vs earnings.",
        "• **Calendar**: Daily financial diary with budget planning and day-by-day notes.",
        "• **History**: Searchable list of past games with filters for wins, losses, and game types.",
        "• **Statistics**: Detailed win/loss distribution, analytics by location and day of the week.",
        "• **Lucky Tab**: Manage lucky charms, rituals, and bingo strategy books.",
        "• **Data Export**: Export your entire history to CSV in Settings."
      ].join("\n");
      break;
  }

  return {
    tool: "getAppHelp",
    success: true,
    message: helpContent,
    data: { topic }
  };
}

/**
 * Tool 6: calculateBudgetAndBankroll
 * Calculates personal financial budgeting, rent/bills deductions, guaranteed money on the side
 * (savings & emergency cushion), and a safe responsible bingo gaming bankroll with per-session limits.
 */
export function executeCalculateBudgetAndBankroll(args: {
  income?: number;
  rent?: number;
  bills?: number;
  savingsTarget?: number;
  rawQuery?: string;
}): ToolCallResult {
  const currency = useSettingsStore.getState().currencySymbol;
  let income = Math.max(0, Number(args.income) || 0);
  let rent = Math.max(0, Number(args.rent) || 0);
  let bills = Math.max(0, Number(args.bills) || 0);

  // If no numbers were provided at all
  if (income === 0 && rent === 0) {
    return {
      tool: "calculateBudgetAndBankroll",
      success: true,
      message: [
        "💰 **Lucky AI Budget & Bingo Bankroll Planner**",
        "",
        "I'm ready to calculate your exact financial breakdown! Just tell me your numbers in a sentence like:",
        "",
        "• *\"I have $4,000 this month and my rent is $2,400\"*",
        "• *\"Income $3,500, rent $1,500, bills $300, how much can I play?\"*",
        "",
        "I will calculate:",
        "1. 🏠 **Rent & Bills Deductions** (Essentials secured first)",
        "2. 🛡️ **Money on the Side** (Guaranteed savings & emergency cushion)",
        "3. ⚡ **Living Expenses Buffer** (Groceries & daily household bills)",
        "4. 🎲 **Safe Bingo Bankroll** (Weekly & per-session buy-in limits so you never overspend!)"
      ].join("\n"),
      data: { income: 0, rent: 0, bills: 0 }
    };
  }

  // If user only provided rent but not income
  if (income === 0 && rent > 0) {
    return {
      tool: "calculateBudgetAndBankroll",
      success: true,
      message: [
        `🏠 **Got it! Your rent is ${formatCurrency(rent, currency)}.**`,
        "",
        "To calculate how much you can safely play and how much to stash on the side, how much is your total monthly take-home income?",
        "",
        `💡 *For example: "I have $4,000 this month, rent is ${formatCurrency(rent, currency)}"*`
      ].join("\n"),
      data: { income: 0, rent, bills }
    };
  }

  // When income is provided
  const totalFixed = rent + bills;
  const isDeficit = totalFixed >= income;

  if (isDeficit) {
    return {
      tool: "calculateBudgetAndBankroll",
      success: true,
      message: [
        "⚠️ **Financial Caution: Housing & Bills Exceed Income**",
        "",
        `• **Total Monthly Income:** ${formatCurrency(income, currency)}`,
        `• **Rent & Bills:** ${formatCurrency(totalFixed, currency)} (${toPercent((totalFixed / income) * 100)} of income)`,
        `• **Deficit:** -${formatCurrency(totalFixed - income, currency)}`,
        "",
        "🛑 **Lucky AI Recommendation:**",
        "Your essential housing and bills consume 100% or more of your cash flow this month. **We strongly recommend $0 for recreational gaming or bingo** until essential shelter and bills are completely covered and stabilized.",
        "",
        "Focus on securing living necessities first—the bingo halls will always be there when your bankroll is healthy and stress-free! 🍀"
      ].join("\n"),
      data: {
        income,
        rent,
        bills,
        netAfterRentAndBills: income - totalFixed,
        monthlyBingoBankroll: 0
      }
    };
  }

  const leftover = income - totalFixed;
  const rentPercent = Math.round((rent / income) * 100);

  // Financial allocation based on sound financial literacy:
  // 1. Money on the Side (Savings & Emergency Vault): ~40% of leftover
  // 2. Variable Buffer (Groceries, utilities buffer, transit): ~40% of leftover (or 25% if bills given)
  // 3. Safe Bingo Play Bankroll: ~15% to 20% of leftover (typically 5% - 8% of total income)
  let savingsPercent = 40;
  let bufferPercent = bills > 0 ? 35 : 40;
  let bankrollPercent = 100 - savingsPercent - bufferPercent; // 20%

  if (args.savingsTarget && args.savingsTarget > 0 && args.savingsTarget < 100) {
    savingsPercent = args.savingsTarget;
    bankrollPercent = Math.min(25, Math.max(5, Math.round((100 - savingsPercent) * 0.25)));
    bufferPercent = 100 - savingsPercent - bankrollPercent;
  }

  const moneyOnTheSideSavings = Math.round(leftover * (savingsPercent / 100));
  const livingBuffer = Math.round(leftover * (bufferPercent / 100));
  const monthlyBingoBankroll = Math.max(0, leftover - moneyOnTheSideSavings - livingBuffer);

  const perSessionWeekly = Math.round(monthlyBingoBankroll / 4); // 4 sessions / month (1 per week)
  const perSessionBiWeekly = Math.max(10, Math.round(monthlyBingoBankroll / 8)); // 8 sessions / month (2 per week)

  const message = [
    "💰 **Your Personalized Budget & Bingo Bankroll Plan:**",
    "",
    "💵 **1. Monthly Income & Fixed Essentials**",
    `• **Total Monthly Income:** ${formatCurrency(income, currency)}`,
    rent > 0 ? `• **Rent / Housing:** -${formatCurrency(rent, currency)} (${rentPercent}% of income)` : null,
    bills > 0 ? `• **Utility & Other Bills:** -${formatCurrency(bills, currency)}` : null,
    `• **Remaining Disposable Pool:** **${formatCurrency(leftover, currency)}**`,
    "",
    "---",
    "",
    "🛡️ **2. Money on the Side (Guaranteed Savings Vault)**",
    `• **Recommended Savings:** **${formatCurrency(moneyOnTheSideSavings, currency)}** (~${savingsPercent}% of leftover funds)`,
    "💡 *Golden Rule*: Transfer this money on the side *immediately* on payday before entertainment. This guarantees financial security regardless of luck at the tables!",
    "",
    "---",
    "",
    "⚡ **3. Utilities, Groceries & Flexible Living Buffer**",
    `• **Reserved Living Buffer:** **${formatCurrency(livingBuffer, currency)}**`,
    "Covers food, gas/transportation, electric, phone, and daily household needs.",
    "",
    "---",
    "",
    "🎲 **4. Safe Bingo Play Bankroll (Guilt-Free Fun)**",
    `• **Total Monthly Bingo Bankroll:** **${formatCurrency(monthlyBingoBankroll, currency)}** (~${toPercent((monthlyBingoBankroll / income) * 100)} of income)`,
    "Because your rent, bills, and savings are 100% locked away, you can play with zero guilt or financial anxiety!",
    "",
    "🎯 **Your Recommended Session Limits:**",
    `• **If you play 1x a week (4 sessions):** Max **${formatCurrency(perSessionWeekly, currency)}** buy-in per session`,
    `• **If you play 2x a week (8 sessions):** Max **${formatCurrency(perSessionBiWeekly, currency)}** buy-in per session`,
    "",
    "---",
    "",
    "🍀 **Lucky AI 3 Golden Rules for Smart Players:**",
    "1. **Cash Envelope Only**: Withdraw only your single-session allowance in physical cash. Never withdraw at the venue ATM.",
    "2. **The 50% Win Vault Rule**: Whenever you hit a jackpot or line win, immediately tuck 50% of the payout into your savings vault, and only re-play with the rest!",
    "3. **Journal Every Game**: Log each session right here in My Bingo Journal to watch your real ROI and protect your bankroll!",
    "",
    "📊 *Tip*: Check out your new **Budget Tab** in the bottom bar to track all your recurring bills (rent, truck payment, water) in a calendar and Excel spreadsheet!"
  ]
    .filter(Boolean)
    .join("\n");

  return {
    tool: "calculateBudgetAndBankroll",
    success: true,
    message,
    data: {
      income,
      rent,
      bills,
      netAfterRentAndBills: leftover,
      moneyOnTheSideSavings,
      livingBuffer,
      monthlyBingoBankroll,
      perSessionWeekly,
      perSessionBiWeekly
    }
  };
}

/**
 * Structured tool dispatcher: takes tool name and args, routes to correct executor.
 */
export async function executeTool(name: string, args: Record<string, any>): Promise<ToolCallResult> {
  switch (name) {
    case "calculateBudgetAndBankroll":
      return executeCalculateBudgetAndBankroll(args);
    case "logBingoSession":
      return await executeLogBingoSession(args);
    case "updateSessionLocation":
      return await executeUpdateSessionLocation(args);
    case "getUserStatsSummary":
      return executeGetUserStatsSummary();
    case "toggleDailyNotifications":
      return await executeToggleDailyNotifications(args);
    case "getGeneralAdvice":
      return executeGetGeneralAdvice(args as any);
    case "getAppHelp":
      return executeGetAppHelp(args.topic || "general", args.question);
    default:
      return {
        tool: name,
        success: false,
        message: `Unknown tool: ${name}`
      };
  }
}

// -------------------------------------------------------------
// NATURAL LANGUAGE INTENT & FUNCTION CALLING ENGINE
// -------------------------------------------------------------

interface ExtractedIntent {
  tool: string;
  args: Record<string, any>;
  wantsExternalDelegation?: boolean;
}

/**
 * Parses user text using semantic entity extraction to detect structured tool calls.
 */
function extractToolIntent(userText: string, history: ChatMessage[] = []): ExtractedIntent | null {
  const text = userText.trim().toLowerCase();

  // 0. Multi-Turn Context Follow-Ups
  const lastAssistant = [...history].reverse().find((m) => m.sender === "assistant");
  if (lastAssistant) {
    // 0A. Did the previous assistant turn ask for venue/location?
    const askedForLocation =
      lastAssistant.text.includes("Where did you play") ||
      lastAssistant.text.includes("Which bingo hall") ||
      lastAssistant.toolExecution?.data?.needsLocation;

    if (askedForLocation) {
      const isNotVenue =
        /^(hi|hello|hey|what|how|why|who|thanks|thank you|no|yes|sure|budget|calculate|show|log)\b/i.test(text) ||
        /\b(budget|net profit|stats|quote|strategy|bankroll)\b/i.test(text);

      if (!isNotVenue && userText.trim().length >= 2 && userText.trim().length <= 60) {
        const cleanLoc = userText
          .replace(/^(?:it was at|it was in|was at|at the|in the|at|in)\s+/i, "")
          .replace(/[📍🎯]+$/g, "")
          .trim();

        if (cleanLoc.length >= 2) {
          return {
            tool: "updateSessionLocation",
            args: { location: cleanLoc }
          };
        }
      }
    }

    // 0B. Did the previous assistant turn offer budgeting?
    const askedForBudget =
      lastAssistant.text.includes("calculate a budget") ||
      lastAssistant.text.includes("do some budgeting") ||
      lastAssistant.text.includes("plan your budget") ||
      lastAssistant.toolExecution?.data?.proposeBudgeting;

    if (askedForBudget) {
      const isAffirmative =
        /^(yes|yeah|yep|sure|ok|okay|please|do it|let's do it|lets do it|do budgeting|help me budget|plan my budget|calculate budget)\b/i.test(text) ||
        text.includes("save 50%") ||
        text.includes("plan my budget");

      if (isAffirmative && !/\d+/.test(text)) {
        return {
          tool: "calculateBudgetAndBankroll",
          args: { income: 0, rent: 0, bills: 0 }
        };
      }
    }
  }

  // 0C. Explicit Location Update Intent
  const explicitLocMatch = userText.match(/(?:update|change|set|record)\s+(?:the\s+)?(?:location|venue|hall)\s+(?:to|as)\s+([A-Za-z0-9\s'-]+)/i);
  if (explicitLocMatch && explicitLocMatch[1].trim().length > 1) {
    return {
      tool: "updateSessionLocation",
      args: { location: explicitLocMatch[1].trim() }
    };
  }

  // 1. External AI Model Delegation Intent (e.g. "ask chatgpt", "compare with claude", "deepseek")
  const externalKeywords = ["chatgpt", "claude", "deepseek", "second opinion", "external ai", "ask ai", "another model"];
  const wantsExternalDelegation = externalKeywords.some((kw) => text.includes(kw));

  // 2. Daily Notification Intent
  // e.g. "enable daily notifications", "remind me at 9am", "turn off notifications", "daily quotes"
  const notifKeywords = ["notification", "notif", "daily quote", "daily reminder", "mindset tip", "remind me at", "schedule notification"];
  if (notifKeywords.some((kw) => text.includes(kw))) {
    const isDisable = text.includes("disable") || text.includes("turn off") || text.includes("stop") || text.includes("cancel");
    const isStatus = text.includes("status") || text.includes("check") || text.includes("when is");

    // Extract categories
    const categories: string[] = [];
    if (text.includes("quote") || text.includes("motivation")) categories.push("quotes");
    if (text.includes("book") || text.includes("read")) categories.push("books");
    if (text.includes("video") || text.includes("concept") || text.includes("youtube") || text.includes("content")) categories.push("content");

    // Extract time
    let timeStr: string | undefined;
    const timeMatch = userText.match(/\b(?:at\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\b/i);
    if (timeMatch && (timeMatch[1].toLowerCase().includes("am") || timeMatch[1].toLowerCase().includes("pm") || text.includes("at "))) {
      timeStr = timeMatch[1];
    }

    return {
      tool: "toggleDailyNotifications",
      args: {
        action: isDisable ? "disable" : isStatus ? "status" : "enable",
        enabled: !isDisable,
        time: timeStr,
        categories: categories.length > 0 ? categories : undefined
      }
    };
  }

  // 3. Budget & Bankroll Calculation Intent (Income, Rent, Bills, Savings on the side, Playing limits)
  // e.g. "I have 4000 this month my rent is 2400 please calculate for me"
  // "rent is 1500, income 3500, calculate how much I can play"
  const budgetKeywords = [
    "calculate",
    "budget",
    "budgeting",
    "rent",
    "mortgage",
    "bills",
    "money on the side",
    "how much can i play",
    "how much to play",
    "how much can i spend",
    "afford to play",
    "afford",
    "bankroll for",
    "safe bankroll",
    "play this time",
    "on the side"
  ];

  const hasBudgetContext = budgetKeywords.some((kw) => text.includes(kw));
  const hasNumbers = /\d+/.test(text);

  if (hasBudgetContext && (hasNumbers || text.includes("how much") || text.includes("budget") || text.includes("calculate"))) {
    let income = 0;
    let rent = 0;
    let bills = 0;

    // Match Income
    const incomeMatch =
      text.match(/(?:have|income|salary|earn|make|got|take[\s-]?home|total|pool)\s*(?:of|is|:)?\s*\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i) ||
      text.match(/\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:this\s+month|income|salary|total|in\s+the\s+bank)/i) ||
      text.match(/(?:starting\s+with|\$)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i);
    if (incomeMatch) {
      income = parseFloat(incomeMatch[1].replace(/,/g, ""));
    }

    // Match Rent
    const rentMatch =
      text.match(/(?:rent|mortgage|housing|apartment|lease)(?:\s+(?:is|of|=|costs|:))?\s*\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i) ||
      text.match(/\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:for\s+rent|on\s+rent|\s+rent)/i);
    if (rentMatch) {
      rent = parseFloat(rentMatch[1].replace(/,/g, ""));
    }

    // Match Bills
    const billsMatch =
      text.match(/(?:bills?|utilities|electric|water|groceries|expenses?|debt)(?:\s+(?:are|is|=|of|:))?\s*\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i) ||
      text.match(/\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:for\s+bills|on\s+bills|\s+bills)/i);
    if (billsMatch) {
      bills = parseFloat(billsMatch[1].replace(/,/g, ""));
    }

    // Disambiguate if multiple numbers exist and rent was captured but income wasn't:
    const allNumbers = [...text.matchAll(/\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/g)].map((m) =>
      parseFloat(m[1].replace(/,/g, ""))
    );
    if (allNumbers.length >= 2 && (income === 0 || income === rent)) {
      const distinct = [...new Set(allNumbers)];
      if (distinct.length >= 2) {
        if (rent > 0) {
          income = distinct.find((n) => n !== rent) || distinct[0];
        } else {
          income = Math.max(...distinct);
          rent = Math.min(...distinct);
        }
      }
    }

    return {
      tool: "calculateBudgetAndBankroll",
      args: {
        income,
        rent,
        bills,
        rawQuery: userText
      },
      wantsExternalDelegation
    };
  }

  // 4. Stats Summary Intent
  const statsKeywords = [
    "net profit",
    "profit",
    "stats",
    "statistics",
    "how much did i make",
    "how much have i won",
    "how much have i spent",
    "what is my total",
    "my balance",
    "summary",
    "win rate",
    "how am i doing",
    "total won",
    "total spent"
  ];
  if (statsKeywords.some((kw) => text.includes(kw))) {
    return {
      tool: "getUserStatsSummary",
      args: {}
    };
  }

  // 5. Robust Log Bingo Session Intent
  // Supports: "I play a game for 160 an I won 3200", "played for 50 and won 150", "lost 40", "bought in 100 payout 500"
  const isGameLogCandidate =
    /\b(play|played|game|session|log|record|spent|buy[\s-]?in|bought|cost|put\s*in|won|win|winnings|payout|cashed|lost|down)\b/i.test(text) &&
    /\d+/.test(text);

  // Exclude if it's purely personal rent/income budgeting calculation
  const isPureBudget =
    (text.includes("rent") || text.includes("bills")) &&
    (text.includes("income") || text.includes("month") || text.includes("calculate"));

  if (!isPureBudget && isGameLogCandidate) {
    let buyIn = 0;
    let winnings = 0;

    // 1. Extract Buy-In: "for 160", "spent 160", "buy in 160", "play a game for 160", "$160 game"
    const spentMatch =
      text.match(/(?:for|spent|buy[\s-]?in\s*(?:of)?|bought\s*(?:for)?|cost|put\s*in|\$)\s*\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i) ||
      text.match(/(?:play|played|game)\s*(?:a\s*game\s*)?(?:for\s*)?\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i) ||
      text.match(/\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:game|session|buy[\s-]?in)/i);

    if (spentMatch) {
      buyIn = parseFloat(spentMatch[1].replace(/,/g, ""));
    }

    // 2. Extract Winnings: "won 3200", "winnings 3200", "payout 3200", "cashed out 3200", "made 3200"
    const winMatch =
      text.match(/(?:won|winnings?|payout|cashed(?:\s*out)?|made|got\s*back)\s*(?:of)?\s*\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i);

    if (winMatch) {
      winnings = parseFloat(winMatch[1].replace(/,/g, ""));
    }

    // 3. Check for "lost 50" (buyIn = 50, winnings = 0)
    const lostMatch = text.match(/\b(?:lost|down)\s*\$?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i);
    if (lostMatch && buyIn === 0) {
      buyIn = parseFloat(lostMatch[1].replace(/,/g, ""));
      winnings = 0;
    }

    if (buyIn > 0 || winnings > 0) {
      let location = "Unspecified Venue";
      const locMatch = userText.match(/\b(?:at|in)\s+([A-Za-z0-9\s'-]+?)(?:\s+(?:with|for|and|an|where|won|spent|\$|\.|$))/i);
      if (locMatch) {
        const candidateLoc = locMatch[1].trim();
        if (!/^\d|^(?:a\s*game|the\s*game|cash|total)$/i.test(candidateLoc) && candidateLoc.length > 2) {
          location = candidateLoc;
        }
      }

      let gameType: GameType = "75-Ball";
      if (text.includes("90") || text.includes("90-ball")) gameType = "90-Ball";
      else if (text.includes("coverall")) gameType = "Coverall";
      else if (text.includes("speed")) gameType = "Speed Bingo";
      else if (text.includes("blackout")) gameType = "Blackout";
      else if (text.includes("custom")) gameType = "Custom";

      let patterns: WinningPattern[] = winnings > 0 ? (winnings >= 1000 ? ["Coverall", "Single Line"] : ["Single Line"]) : ["None"];
      if (text.includes("four corners") || text.includes("4 corners")) patterns = ["Four Corners"];
      else if (text.includes("double line")) patterns = ["Double Line"];
      else if (text.includes("coverall")) patterns = ["Coverall"];
      else if (text.includes("postage stamp")) patterns = ["Postage Stamp"];
      else if (text.includes("x pattern")) patterns = ["X Pattern"];
      else if (text.includes("blackout")) patterns = ["Blackout"];

      return {
        tool: "logBingoSession",
        args: {
          location,
          gameType,
          buyIn,
          winnings,
          patterns,
          notes: `Logged via Lucky AI prompt: "${userText}"`
        }
      };
    }
  }

  // 5. Bingo Math & Strategy Advice
  const bingoMathKeywords = [
    "granville",
    "tippett",
    "strategy",
    "strategies",
    "odds",
    "probability",
    "how many cards",
    "card count",
    "blackout strategy",
    "coverall strategy",
    "payout math",
    "bankroll tip",
    "loss limit"
  ];
  if (bingoMathKeywords.some((kw) => text.includes(kw))) {
    return {
      tool: "getGeneralAdvice",
      args: {
        category: "bingo_math",
        topic: text,
        query: userText
      },
      wantsExternalDelegation
    };
  }

  // 6. Financial & Mindset Advice
  const moneyMindsetKeywords = [
    "50/30/20",
    "budget",
    "budgeting",
    "house money",
    "streak",
    "losing streak",
    "winning streak",
    "compound interest",
    "invest",
    "investing",
    "financial literacy",
    "emergency fund",
    "rule of 72",
    "wealth",
    "money advice",
    "sunk cost"
  ];
  if (moneyMindsetKeywords.some((kw) => text.includes(kw))) {
    return {
      tool: "getGeneralAdvice",
      args: {
        category: "money_mindset",
        topic: text,
        query: userText
      },
      wantsExternalDelegation
    };
  }

  // 7. Motivation & Daily Inspiration
  const motivationKeywords = [
    "motivate",
    "motivation",
    "mindset",
    "quote",
    "encouragement",
    "cheer me up",
    "bad luck",
    "unlucky",
    "growth mindset",
    "habit"
  ];
  if (motivationKeywords.some((kw) => text.includes(kw))) {
    return {
      tool: "getGeneralAdvice",
      args: {
        category: "motivation",
        topic: text,
        query: userText
      },
      wantsExternalDelegation
    };
  }

  // 8. Book Summaries
  const bookKeywords = [
    "book",
    "reading",
    "psychology of money",
    "richest man in babylon",
    "atomic habits",
    "your money or your life",
    "millionaire next door",
    "thinking fast and slow"
  ];
  if (bookKeywords.some((kw) => text.includes(kw))) {
    return {
      tool: "getGeneralAdvice",
      args: {
        category: "book_summary",
        topic: text,
        query: userText
      },
      wantsExternalDelegation
    };
  }

  // 9. Educational YouTube Videos & Content
  const educationalKeywords = [
    "youtube",
    "video",
    "educational",
    "khan academy",
    "two cents",
    "plain bagel",
    "learn finance"
  ];
  if (educationalKeywords.some((kw) => text.includes(kw))) {
    return {
      tool: "getGeneralAdvice",
      args: {
        category: "educational_content",
        topic: text,
        query: userText
      },
      wantsExternalDelegation
    };
  }

  // 10. App Help Intent - CSV Export
  const csvKeywords = ["export", "csv", "excel", "spreadsheet", "download data", "backup"];
  if (csvKeywords.some((kw) => text.includes(kw))) {
    return {
      tool: "getAppHelp",
      args: { topic: "csv_export", question: userText }
    };
  }

  // 11. App Help Intent - Calendar Challenge
  const challengeKeywords = ["challenge", "calendar challenge", "challenge card", "board", "5x5", "milestone"];
  if (challengeKeywords.some((kw) => text.includes(kw))) {
    return {
      tool: "getAppHelp",
      args: { topic: "calendar_challenges", question: userText }
    };
  }

  // 12. App Help Intent - Lucky Symbols
  const luckyKeywords = ["lucky symbol", "charm", "charms", "ritual", "superstition", "lucky book", "lucky habit"];
  if (luckyKeywords.some((kw) => text.includes(kw))) {
    return {
      tool: "getAppHelp",
      args: { topic: "lucky_symbols", question: userText }
    };
  }

  // 13. Generic Help
  if (text.includes("help") || text.includes("how do i") || text.includes("features") || text.includes("what can you do")) {
    return {
      tool: "getAppHelp",
      args: { topic: "general", question: userText }
    };
  }

  return null;
}

/**
 * Main service handler for processing messages sent to Lucky AI.
 */
export async function sendMessageToLuckyAI(
  userMessage: string,
  _history: ChatMessage[] = []
): Promise<AIResponse> {
  await new Promise((resolve) => setTimeout(resolve, 300));

  try {
    const trimmed = userMessage.trim();
    if (!trimmed) {
      return {
        text: "I'm ready when you are! Ask me for your net profit, bingo math strategy, financial literacy tips, or say 'Schedule daily motivation at 9 AM'. 🍀",
        suggestedReplies: [
          "Show my net profit",
          "Explain Granville strategy",
          "Enable daily motivation at 9 AM",
          "Recommend a finance book"
        ]
      };
    }

    // 1. Attempt Google Gemini first if user has configured API key in Settings
    try {
      const { callGeminiChat } = require("./geminiService");
      const geminiResponse = await callGeminiChat(trimmed, _history);
      if (geminiResponse) {
        return geminiResponse;
      }
    } catch (geminiError) {
      console.warn("Gemini service fallback to local engine:", geminiError);
    }

    // 2. Intelligent Local Rule & Function-Calling Engine
    const intent = extractToolIntent(trimmed, _history);

    if (intent) {
      const toolResult = await executeTool(intent.tool, intent.args);

      // If user explicitly asked for external model delegation or general advice
      const referral = (intent.wantsExternalDelegation || intent.tool === "getGeneralAdvice")
        ? buildExternalReferral(trimmed)
        : undefined;

      return {
        text: toolResult.message,
        toolCall: {
          name: intent.tool,
          args: intent.args,
          result: toolResult
        },
        externalReferral: referral,
        suggestedReplies: getSuggestedRepliesForTool(intent.tool, toolResult.data)
      };
    }

    // Friendly conversational handlers (use word boundary so words like 'this' or 'which' don't falsely trigger)
    const lower = trimmed.toLowerCase();
    const isGreeting =
      /\b(hi|hello|hey|howdy|greetings|sup)\b/i.test(trimmed) &&
      trimmed.split(/\s+/).length <= 4;

    if (isGreeting) {
      return {
        text: "Hey there, Lucky Player! 🍀 I'm **Lucky AI**, your full-spectrum Bingo, Financial & Mindset Assistant.\n\nI can:\n• 🎲 **Log sessions & track profits** in one sentence\n• 📐 **Share Bingo math** (Granville system, Tippett theory, odds)\n• 💰 **Provide money & bankroll advice** (50/30/20 rule, house money trap)\n• 🔔 **Schedule daily motivation & book picks** to your lock screen\n\nWhat are we focusing on today?",
        suggestedReplies: [
          "Explain Granville strategy",
          "Show my net profit",
          "Enable daily motivation at 9 AM",
          "Recommend a finance book"
        ]
      };
    }

    if (lower.includes("thank")) {
      return {
        text: "You're very welcome! Keep your daubers fast, your mind focused, and your bankroll protected. Let me know whenever you want to log a game or explore a strategy! 🍀✨",
        suggestedReplies: ["Show my net profit", "Daily mindset quote", "Bingo Challenge Card"]
      };
    }

    // Smart Graceful Fallback:
    // Provide a direct, helpful solution first rather than declining the query,
    // and offer inline referral to external frontier models (ChatGPT, Claude, DeepSeek).
    const referral = buildExternalReferral(trimmed);

    const fallbackResponse = [
      `🍀 **Lucky AI Perspective on:** "${trimmed}"`,
      "",
      "While my built-in specialty centers around bingo mathematics, journal finances, bankroll allocation, and motivational mindset habits, here is a foundational perspective:",
      "",
      "• **Core Principle**: Clear planning, consistent tracking, and emotional discipline yield compound rewards across all decisions.",
      "• **Action Step**: Break down complex choices into measurable, low-risk steps—just like allocating a conservative session bankroll.",
      "",
      "✨ *Need an in-depth second opinion, research paper breakdown, or advanced analytical perspective? You can delegate this exact query directly to ChatGPT, Claude, or DeepSeek below!*"
    ].join("\n");

    return {
      text: fallbackResponse,
      externalReferral: referral,
      suggestedReplies: [
        "Explain Granville strategy",
        "Enable daily motivation at 9 AM",
        "Show my net profit",
        "Recommend a finance book"
      ]
    };
  } catch (error: any) {
    console.error("Lucky AI Service Error:", error);
    return {
      text: `⚠️ I encountered a temporary issue: ${error?.message || "Service unavailable"}. Please rest assured that your journal data is safe. Would you like to try again?`,
      isError: true,
      suggestedReplies: ["Try again", "Show my net profit", "Log a $20 game"]
    };
  }
}

function getSuggestedRepliesForTool(tool: string, data?: any): string[] {
  switch (tool) {
    case "calculateBudgetAndBankroll":
      return [
        "Log a $50 game",
        "Explain 50/30/20 budget",
        "Show my net profit",
        "Bankroll management tips"
      ];
    case "logBingoSession": {
      const recent = useGameStore
        .getState()
        .recentLocations.filter((l) => l !== "Local Bingo Hall" && l !== "Unspecified Venue")
        .slice(0, 2);
      const suggestions: string[] = [];
      if (recent.length > 0) {
        recent.forEach((loc) => suggestions.push(`${loc} 📍`));
      } else {
        suggestions.push("Emerald City Bingo 📍", "Grand Casino 📍");
      }
      suggestions.push("Plan My Budget 💰", "Save 50% in Vault 🛡️");
      return suggestions;
    }
    case "updateSessionLocation":
      return [
        "Plan My Budget 💰",
        "I have 4000 this month my rent is 2400",
        "Show my net profit",
        "Explain Granville strategy"
      ];
    case "getUserStatsSummary":
      return ["Log a $20 game", "Plan My Budget 💰", "Enable daily motivation at 9 AM"];
    case "toggleDailyNotifications":
      return ["Notification status", "Daily mindset quote", "Recommend a finance book"];
    case "getGeneralAdvice":
      return ["Tippett theory", "50/30/20 budget", "Recommend a finance book", "Educational videos"];
    case "getAppHelp":
      return ["Show my net profit", "Log a $20 game", "Tell me about Lucky Symbols"];
    default:
      return ["Log a $20 game", "Show my net profit", "Explain Granville strategy"];
  }
}
