/**
 * Auth store — persists JWT tokens and user data in localStorage.
 * Uses Zustand for lightweight global state management.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type UserRole = "teacher" | "student" | null;

interface UserData {
  id: number;
  name: string;
  username?: string;
  [key: string]: unknown;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  role: UserRole;
  user: UserData | null;
  isAuthenticated: boolean;

  setTokens: (access: string, refresh: string, role: UserRole, user: UserData) => void;
  clearAuth: () => void;
  updateAccessToken: (token: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      role: null,
      user: null,
      isAuthenticated: false,

      setTokens: (access, refresh, role, user) =>
        set({ accessToken: access, refreshToken: refresh, role, user, isAuthenticated: true }),

      clearAuth: () =>
        set({ accessToken: null, refreshToken: null, role: null, user: null, isAuthenticated: false }),

      updateAccessToken: (token) =>
        set({ accessToken: token }),
    }),
    {
      name: "snapclass-auth",
      // Only persist tokens and role — not transient UI state
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        role: state.role,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
