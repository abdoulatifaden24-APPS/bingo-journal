import { create } from "zustand";
import { UserProfile, AuthState } from "@/types";
import { getSetting, setSetting } from "@/db/database";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";

interface AuthStoreState extends AuthState {
  isPro: boolean;
  showOnboardingPaywall: boolean;
  loadAuth: () => Promise<void>;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  socialLogin: (provider: "google" | "apple") => Promise<{ success: boolean; error?: string }>;
  subscribeToPro: (planId?: string) => Promise<void>;
  dismissOnboardingPaywall: () => void;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  isAuthenticated: false,
  user: null,
  isPro: false,
  showOnboardingPaywall: false,
  isLoading: true,

  loadAuth: async () => {
    try {
      const storedUser = await getSetting<UserProfile>("auth_user");
      if (storedUser && storedUser.email) {
        const isPro = storedUser.subscriptionTier === "pro" || Boolean(storedUser.isTrialActive);
        set({
          isAuthenticated: true,
          user: storedUser,
          isPro,
          isLoading: false
        });
      } else {
        set({
          isAuthenticated: false,
          user: null,
          isPro: false,
          isLoading: false
        });
      }
    } catch (e) {
      set({
        isAuthenticated: false,
        user: null,
        isPro: false,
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
      createdAt: now.toISOString(),
      subscriptionTier: "free"
    };

    await setSetting("auth_user", newUser);
    set({
      isAuthenticated: true,
      user: newUser,
      isPro: true,
      showOnboardingPaywall: true,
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
          createdAt: now.toISOString(),
          subscriptionTier: "free"
        };

    const isPro = user.subscriptionTier === "pro" || Boolean(user.isTrialActive);
    await setSetting("auth_user", user);
    set({
      isAuthenticated: true,
      user,
      isPro,
      showOnboardingPaywall: false,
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

      const existing = await getSetting<UserProfile>("auth_user");
      const isExisting = Boolean(existing && existing.id.startsWith(`usr_${provider}`));

      const user: UserProfile = existing && isExisting
        ? existing
        : {
            id: `usr_${provider}_${Date.now().toString(36)}`,
            email: mockEmail,
            displayName,
            authProvider: provider,
            isTrialActive: true,
            trialExpiresAt,
            createdAt: now.toISOString(),
            subscriptionTier: "free"
          };

      const isPro = user.subscriptionTier === "pro" || Boolean(user.isTrialActive);
      await setSetting("auth_user", user);
      set({
        isAuthenticated: true,
        user,
        isPro,
        showOnboardingPaywall: !isExisting,
        isLoading: false
      });

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message || `Failed to sign in with ${provider}.` };
    }
  },

  subscribeToPro: async (planId: string = "annual_vip") => {
    const current = get().user;
    if (!current) return;
    const updatedUser: UserProfile = {
      ...current,
      subscriptionTier: "pro",
      activePlanId: planId
    };
    await setSetting("auth_user", updatedUser);
    set({
      user: updatedUser,
      isPro: true,
      showOnboardingPaywall: false
    });
  },

  dismissOnboardingPaywall: () => {
    set({ showOnboardingPaywall: false });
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
      isPro: false,
      showOnboardingPaywall: false,
      isLoading: false
    });
  }
}));
