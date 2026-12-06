import { create } from 'zustand';
import type { User, AuthResponse } from '@/types/api';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  initialized: boolean;
  initializationError: boolean;

  setSession: (session: AuthResponse) => void;
  clearSession: () => void;
  resetSession: () => void;
  setInitializationError: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  initialized: false,
  initializationError: false,

  setSession: (session) =>
    set({
      user: session.user,
      accessToken: session.accessToken,
      initialized: true,
      initializationError: false,
    }),

  clearSession: () =>
    set({
      user: null,
      accessToken: null,
      initialized: true,
      initializationError: false,
    }),

  resetSession: () =>
    set({
      user: null,
      accessToken: null,
      initialized: false,
      initializationError: false,
    }),

  setInitializationError: (value) =>
    set({
      initializationError: value,
    }),
}));