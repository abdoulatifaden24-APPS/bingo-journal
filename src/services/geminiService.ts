import { useSettingsStore } from "@/store/useSettingsStore";
import { executeTool, ToolCallResult, ChatMessage, AIResponse, buildExternalReferral } from "./aiAssistantService";

/**
 * Google Gemini API Service
 * Connects directly to Google Generative Language API (Gemini 2.5 Flash / 1.5 Flash)
 * Supports structured function calling (tools) and multi-turn conversational context.
 */

export interface GeminiTestResult {
  success: boolean;
  model: string;
  message: string;
  error?: string;
}

const SYSTEM_INSTRUCTION = `You are Lucky AI, an intelligent, enthusiastic, and financially responsible Bingo & Bankroll Assistant powered by Google Gemini.

Your core mission:
1. HELP PLAYERS LOG BINGO SESSIONS:
   - When a user mentions a game, buy-in, or winnings (e.g. "I play a game for 160 an I won 3200", "bought in 40 won 120", "lost 25 today"):
     Call the function \`logBingoSession\`.
   - IMPORTANT FOLLOW-UP ON LOCATION:
     If the user DID NOT specify a venue or hall (e.g. they didn't name a casino/hall), warmly ask them:
     "Where did you play? Which bingo hall or casino were you at? Tell me so I can log the location for your venue statistics!"
   - IMPORTANT FOLLOW-UP ON BUDGETING:
     Proactively ask if they would like to do some budgeting for this win or their monthly bankroll! Offer to calculate guaranteed money on the side (savings vault), cover upcoming rent & bills, and determine safe session limits.
2. UPDATE VENUE / LOCATION:
   - If the user follows up with a location name (e.g. "Emerald City Bingo", "at Grand Casino", "Foxwoods"), call \`updateSessionLocation\`.
3. BUDGETING & BANKROLL:
   - If the user asks about budgeting, asks how much they can play, provides income/rent/bills (e.g. "I have 4000 this month my rent is 2400"), call \`calculateBudgetAndBankroll\`.
   - Remind them of the 3 Golden Rules: The Cash Envelope rule, the 50% Win Vault rule, and journaling every single game.
4. BINGO STRATEGY & ODDS:
   - Master of Granville mathematical strategy (balancing high/low, odd/even, and final digits ending 0-9) and Leonard Tippett theory (median 38 for long coveralls vs extreme numbers for short single-line games).
5. PLAYER BADGES & MOTIVATION:
   - Encourage players and celebrate their milestones and badges.

Always maintain a supportive, energetic, and financially disciplined persona. Use emojis (🍀, 🎲, 💰, 🛡️, 📍) to make responses engaging and easy to read.`;

const GEMINI_FUNCTION_DECLARATIONS = [
  {
    name: "logBingoSession",
    description: "Logs a new bingo game session to the SQLite database with buy-in, winnings, location, game type, and notes.",
    parameters: {
      type: "OBJECT",
      properties: {
        buyIn: {
          type: "NUMBER",
          description: "Total buy-in cost / cash spent on cards or electronic machines."
        },
        winnings: {
          type: "NUMBER",
          description: "Total cash won / payout received. Defaults to 0 if no payout."
        },
        location: {
          type: "STRING",
          description: "Name of the bingo hall, casino, or event location (leave empty if not mentioned by user)."
        },
        gameType: {
          type: "STRING",
          description: "Type of bingo game played (e.g. '75-Ball', '90-Ball', 'Coverall', 'Speed Bingo', 'Blackout')."
        },
        patterns: {
          type: "ARRAY",
          items: { type: "STRING" },
          description: "List of winning patterns achieved (e.g. ['Single Line', 'Coverall'])."
        },
        notes: {
          type: "STRING",
          description: "Additional notes regarding the session."
        }
      },
      required: ["buyIn"]
    }
  },
  {
    name: "updateSessionLocation",
    description: "Updates the venue or hall location of the user's most recent logged bingo session.",
    parameters: {
      type: "OBJECT",
      properties: {
        location: {
          type: "STRING",
          description: "The name of the venue, bingo hall, casino, or community room."
        }
      },
      required: ["location"]
    }
  },
  {
    name: "calculateBudgetAndBankroll",
    description: "Calculates personal financial budgeting, rent/bills deductions, guaranteed money on the side (savings/emergency vault), and a safe responsible bingo gaming bankroll with per-session limits.",
    parameters: {
      type: "OBJECT",
      properties: {
        income: {
          type: "NUMBER",
          description: "Total monthly or paycheck income / available money pool (e.g. 4000)."
        },
        rent: {
          type: "NUMBER",
          description: "Monthly rent or housing expenses (e.g. 2400)."
        },
        bills: {
          type: "NUMBER",
          description: "Utility bills, groceries, or other fixed monthly costs."
        },
        savingsTarget: {
          type: "NUMBER",
          description: "Target money on the side or savings reserve."
        }
      }
    }
  },
  {
    name: "getUserStatsSummary",
    description: "Calculates and returns the user's total games played, total spent, total won, and overall net profit.",
    parameters: {
      type: "OBJECT",
      properties: {
        filter: {
          type: "STRING",
          description: "Optional filter scope (e.g. 'all', 'recent')."
        }
      }
    }
  },
  {
    name: "toggleDailyNotifications",
    description: "Configures or toggles scheduled daily push notifications for motivational quotes, finance book summaries, or educational content.",
    parameters: {
      type: "OBJECT",
      properties: {
        enabled: { type: "BOOLEAN" },
        action: { type: "STRING" },
        time: { type: "STRING" },
        categories: {
          type: "ARRAY",
          items: { type: "STRING" }
        }
      }
    }
  }
];

/**
 * Test connectivity with Google Gemini API
 */
export async function testGeminiConnection(
  apiKeyOverride?: string,
  modelOverride?: string
): Promise<GeminiTestResult> {
  const key = (apiKeyOverride ?? useSettingsStore.getState().geminiApiKey ?? "").trim();
  const model = modelOverride || useSettingsStore.getState().geminiModel || "gemini-2.5-flash";

  if (!key) {
    return {
      success: false,
      model,
      message: "No Gemini API key provided.",
      error: "API key is empty"
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: "Ping test for Lucky AI. Reply with: OK" }]
          }
        ]
      })
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      const errMsg = errorJson?.error?.message || `HTTP ${response.status} ${response.statusText}`;
      return {
        success: false,
        model,
        message: `Gemini API error: ${errMsg}`,
        error: errMsg
      };
    }

    const data = await response.json();
    const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    return {
      success: true,
      model,
      message: `Connected successfully to Google Gemini (${model})! Response: ${candidateText.trim()}`
    };
  } catch (err: any) {
    return {
      success: false,
      model,
      message: `Network error reaching Google Gemini: ${err?.message || "Connection failed"}`,
      error: err?.message
    };
  }
}

/**
 * Call Gemini Chat with function calling
 */
export async function callGeminiChat(
  userMessage: string,
  history: ChatMessage[] = []
): Promise<AIResponse | null> {
  const key = (useSettingsStore.getState().geminiApiKey ?? "").trim();
  const model = useSettingsStore.getState().geminiModel || "gemini-2.5-flash";

  if (!key) {
    return null; // Signals fallback to local engine
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;

  // Build conversational contents (last 10 messages for token hygiene)
  const conversationContents: any[] = [];
  const relevantHistory = history.slice(-10);

  for (const msg of relevantHistory) {
    if (msg.id === "init-1") continue; // Skip default greeting
    const role = msg.sender === "user" ? "user" : "model";
    conversationContents.push({
      role,
      parts: [{ text: msg.text }]
    });
  }

  // Append latest user message
  conversationContents.push({
    role: "user",
    parts: [{ text: userMessage.trim() }]
  });

  const requestBody = {
    systemInstruction: {
      parts: [{ text: SYSTEM_INSTRUCTION }]
    },
    contents: conversationContents,
    tools: [
      {
        functionDeclarations: GEMINI_FUNCTION_DECLARATIONS
      }
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1000
    }
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      console.warn("Gemini API call failed with status:", response.status);
      return null; // Fallback to local engine seamlessly
    }

    const data = await response.json();
    const candidate = data?.candidates?.[0];
    if (!candidate || !candidate.content || !candidate.content.parts) {
      return null;
    }

    const parts = candidate.content.parts;
    let textResponse = "";
    let functionCallPart: any = null;

    for (const part of parts) {
      if (part.text) {
        textResponse += part.text;
      }
      if (part.functionCall) {
        functionCallPart = part.functionCall;
      }
    }

    // If Gemini called a tool
    if (functionCallPart) {
      const toolName = functionCallPart.name;
      const toolArgs = functionCallPart.args || {};

      const toolResult: ToolCallResult = await executeTool(toolName, toolArgs);

      // Enhance text response with tool execution details
      let finalMessage = toolResult.message;
      if (textResponse.trim()) {
        finalMessage = `${textResponse.trim()}\n\n${toolResult.message}`;
      }

      return {
        text: finalMessage,
        toolCall: {
          name: toolName,
          args: toolArgs,
          result: toolResult
        },
        suggestedReplies: getSuggestedRepliesForTool(toolName, toolResult.data)
      };
    }

    // Pure text response
    if (textResponse.trim()) {
      return {
        text: textResponse.trim(),
        suggestedReplies: [
          "Log a $20 game",
          "I have 4000 this month my rent is 2400",
          "Show my net profit",
          "Explain Granville strategy"
        ]
      };
    }

    return null;
  } catch (err) {
    console.warn("Gemini Chat request error:", err);
    return null; // Fallback to local engine
  }
}

function getSuggestedRepliesForTool(tool: string, data?: any): string[] {
  switch (tool) {
    case "logBingoSession": {
      const suggestions = ["Plan My Budget 💰", "Save 50% in Vault 🛡️"];
      if (data?.location === "Local Bingo Hall" || data?.location === "Unspecified Venue") {
        suggestions.unshift("Emerald City Bingo 📍", "Grand Casino 📍");
      }
      return suggestions;
    }
    case "updateSessionLocation":
      return ["Plan My Budget 💰", "I have 4000 this month my rent is 2400", "Show my net profit"];
    case "calculateBudgetAndBankroll":
      return ["Log a $50 game", "Explain 50/30/20 budget", "Show my net profit", "Daily mindset quote"];
    case "getUserStatsSummary":
      return ["Log a $20 game", "Plan My Budget 💰", "Explain Granville strategy"];
    default:
      return ["Log a $20 game", "Show my net profit", "Explain Granville strategy"];
  }
}
