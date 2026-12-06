import { create } from 'zustand';
import type { User, AuthResponse } from '@/types/api';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  initialized: boolean;

  setSession: (session: AuthResponse) => void;
  clearSession: () => void;
  setInitialized: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  initialized: false,

  setSession: (session) =>
    set({
      user: session.user,
      accessToken: session.accessToken,
      initialized: true,
    }),

  clearSession: () =>
    set({
      user: null,
      accessToken: null,
      initialized: true,
    }),

  setInitialized: (value) =>
    set({ initialized: value }),
}));