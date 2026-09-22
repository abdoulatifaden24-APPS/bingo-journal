import { create } from "zustand";
import { UserProfile, AuthState } from "@/types";
import { getSetting, setSetting } from "@/db/database";

interface AuthStoreState extends AuthState {
  loadAuth: () => Promise<void>;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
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

  logout: async () => {
    await setSetting("auth_user", null);
    set({
      isAuthenticated: false,
      user: null,
      isLoading: false
    });
  }
}));
