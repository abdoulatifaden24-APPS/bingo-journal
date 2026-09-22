import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { getSetting, setSetting } from "@/db/database";

/**
 * ============================================================================
 * SUPABASE SQL SCHEMA (Run this in your Supabase SQL Editor to setup tables):
 * ============================================================================
 *
 * -- 1. Games Table
 * CREATE TABLE IF NOT EXISTS public.games (
 *   id TEXT PRIMARY KEY NOT NULL,
 *   user_id TEXT,
 *   date_time TEXT NOT NULL,
 *   location TEXT NOT NULL,
 *   game_type TEXT NOT NULL,
 *   buy_in NUMERIC NOT NULL DEFAULT 0,
 *   winnings NUMERIC NOT NULL DEFAULT 0,
 *   patterns JSONB NOT NULL DEFAULT '[]'::jsonb,
 *   notes TEXT NOT NULL DEFAULT '',
 *   photo_uri TEXT,
 *   created_at TEXT NOT NULL,
 *   updated_at TEXT NOT NULL,
 *   synced_at TEXT
 * );
 *
 * CREATE INDEX IF NOT EXISTS idx_games_user_id ON public.games (user_id);
 * CREATE INDEX IF NOT EXISTS idx_games_updated_at ON public.games (updated_at);
 *
 * -- 2. Calendar Notes Table
 * CREATE TABLE IF NOT EXISTS public.calendar_notes (
 *   date TEXT NOT NULL,
 *   user_id TEXT NOT NULL DEFAULT 'default_user',
 *   note TEXT NOT NULL DEFAULT '',
 *   planned_budget NUMERIC,
 *   updated_at TEXT NOT NULL,
 *   synced_at TEXT,
 *   PRIMARY KEY (date, user_id)
 * );
 *
 * -- 3. Enable RLS (Row Level Security) if needed or allow public access for anon key:
 * ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
 * ALTER TABLE public.calendar_notes ENABLE ROW LEVEL SECURITY;
 *
 * CREATE POLICY "Allow all actions for anon" ON public.games FOR ALL USING (true) WITH CHECK (true);
 * CREATE POLICY "Allow all actions for anon" ON public.calendar_notes FOR ALL USING (true) WITH CHECK (true);
 * ============================================================================
 */

// Default environment variable fallbacks (can also be set via Expo env or in Settings)
const DEFAULT_SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || "https://your-project.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy";

let supabaseClient: SupabaseClient | null = null;
let currentUrl: string = DEFAULT_SUPABASE_URL;
let currentKey: string = DEFAULT_SUPABASE_ANON_KEY;

export async function initSupabase(): Promise<SupabaseClient> {
  try {
    const customUrl = await getSetting<string>("supabase_url");
    const customKey = await getSetting<string>("supabase_anon_key");

    const url = customUrl?.trim() || DEFAULT_SUPABASE_URL;
    const key = customKey?.trim() || DEFAULT_SUPABASE_ANON_KEY;

    currentUrl = url;
    currentKey = key;

    supabaseClient = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });
  } catch (error) {
    console.warn("Failed to initialize custom Supabase client, using fallback:", error);
    supabaseClient = createClient(DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });
  }
  return supabaseClient;
}

export function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    supabaseClient = createClient(currentUrl, currentKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });
  }
  return supabaseClient;
}

export function isSupabaseConfigured(): boolean {
  if (!currentUrl || !currentKey) return false;
  const isDefaultDummy =
    currentUrl.includes("your-project.supabase.co") ||
    currentKey.includes("dummy") ||
    currentKey.length < 20;
  return !isDefaultDummy;
}

export async function updateSupabaseConfig(url: string, anonKey: string): Promise<boolean> {
  const trimmedUrl = url.trim();
  const trimmedKey = anonKey.trim();

  await setSetting("supabase_url", trimmedUrl);
  await setSetting("supabase_anon_key", trimmedKey);

  currentUrl = trimmedUrl || DEFAULT_SUPABASE_URL;
  currentKey = trimmedKey || DEFAULT_SUPABASE_ANON_KEY;

  supabaseClient = createClient(currentUrl, currentKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });

  return isSupabaseConfigured();
}

export function getSupabaseCredentials(): { url: string; anonKey: string; isConfigured: boolean } {
  return {
    url: currentUrl === DEFAULT_SUPABASE_URL && !process.env.EXPO_PUBLIC_SUPABASE_URL ? "" : currentUrl,
    anonKey: currentKey === DEFAULT_SUPABASE_ANON_KEY && !process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ? "" : currentKey,
    isConfigured: isSupabaseConfigured()
  };
}

export async function testSupabaseConnection(): Promise<{ success: boolean; message: string }> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      message: "Supabase URL and Anon Key are not yet configured."
    };
  }

  try {
    const client = getSupabase();
    // Test simple select on games table
    const { error } = await client.from("games").select("id").limit(1);

    if (error) {
      // If table doesn't exist yet, it's still a valid connection to Supabase
      if (error.code === "PGRST205" || error.message?.includes("relation \"public.games\" does not exist")) {
        return {
          success: true,
          message: "Connected to Supabase! (Note: 'games' table needs to be created in Supabase SQL editor)"
        };
      }
      return {
        success: false,
        message: error.message || "Could not query Supabase."
      };
    }

    return {
      success: true,
      message: "Connected to Supabase successfully!"
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Connection failed";
    return {
      success: false,
      message: msg
    };
  }
}
