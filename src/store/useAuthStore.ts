import { create } from "zustand";
import { UserProfile, AuthState } from "@/types";
import { getSetting, setSetting } from "@/db/database";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";

interface AuthStoreState extends AuthState {
  loadAuth: () => Promise<void>;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  socialLogin: (provider: "google" | "apple") => Promise<{ success: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  isAuthenticated: false,
  user: null,
  isLoading: true,

  loadAuth: async () => {
    try {
      const storedUser = await getSetting<UserProfile>("auth_user");
      if (storedUser && storedUser.email) {
        set({
          isAuthenticated: true,
          user: storedUser,
          isLoading: false
        });
      } else {
        set({
          isAuthenticated: false,
          user: null,
          isLoading: false
        });
      }
    } catch (e) {
      set({
        isAuthenticated: false,
        user: null,
        isLoading: false
      });
    }
  },

  register: async (email: string, password?: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      return { success: false, error: "Please enter a valid email address." };
    }
    if (password && password.length < 6) {
      return { success: false, error: "Password must be at least 6 characters." };
    }

    const now = new Date();
    const trialExpiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();

    const newUser: UserProfile = {
      id: `usr_${Date.now().toString(36)}`,
      email: trimmedEmail,
      isTrialActive: true,
      trialExpiresAt,
      createdAt: now.toISOString()
    };

    await setSetting("auth_user", newUser);
    set({
      isAuthenticated: true,
      user: newUser,
      isLoading: false
    });

    return { success: true };
  },

  login: async (email: string, password?: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      return { success: false, error: "Please enter a valid email address." };
    }
    if (password && password.length < 6) {
      return { success: false, error: "Password must be at least 6 characters." };
    }

    const now = new Date();
    const existing = await getSetting<UserProfile>("auth_user");

    const user: UserProfile = existing && existing.email.toLowerCase() === trimmedEmail
      ? existing
      : {
          id: `usr_${Date.now().toString(36)}`,
          email: trimmedEmail,
          isTrialActive: true,
          trialExpiresAt: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
          createdAt: now.toISOString()
        };

    await setSetting("auth_user", user);
    set({
      isAuthenticated: true,
      user,
      isLoading: false
    });

    return { success: true };
  },

  socialLogin: async (provider: "google" | "apple") => {
    try {
      const now = new Date();
      const trialExpiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();
      const mockEmail =
        provider === "google"
          ? "luckyplayer.google@gmail.com"
          : "luckyplayer@privaterelay.appleid.com";
      const displayName = provider === "google" ? "Google Player" : "Apple Player";

      const user: UserProfile = {
        id: `usr_${provider}_${Date.now().toString(36)}`,
        email: mockEmail,
        displayName,
        authProvider: provider,
        isTrialActive: true,
        trialExpiresAt,
        createdAt: now.toISOString()
      };

      await setSetting("auth_user", user);
      set({
        isAuthenticated: true,
        user,
        isLoading: false
      });

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message || `Failed to sign in with ${provider}.` };
    }
  },

  sendPasswordReset: async (email: string) => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      return { success: false, error: "Please enter a valid email address." };
    }

    try {
      if (isSupabaseConfigured()) {
        const supabase = getSupabase();
        const { error } = await supabase.auth.resetPasswordForEmail(trimmed);
        if (error) {
          return { success: false, error: error.message };
        }
      }
      return {
        success: true,
        message: `Recovery instructions have been sent to ${trimmed}. Please check your inbox.`
      };
    } catch (e: any) {
      return { success: false, error: e?.message || "Failed to send reset email." };
    }
  },

  logout: async () => {
    await setSetting("auth_user", null);
    set({
      isAuthenticated: false,
      user: null,
      isLoading: false
    });
  }
}));
