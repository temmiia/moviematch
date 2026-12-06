import { api } from './api-client';

import {
  withAuthLock,
  publishAuthEvent,
} from './auth-sync';

import { useAuthStore } from '@/stores/auth-store';
import type { AuthResponse, User } from '@/types/api';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  username: string;
}

export const authApi = {
  async login(input: LoginInput) {
    return withAuthLock(async () => {
      const session = await api<AuthResponse>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(input),
          auth: false,
        },
      );

      useAuthStore.getState().setSession(session);
      publishAuthEvent('login');

      return session;
    });
  },

  async register(input: RegisterInput) {
    return withAuthLock(async () => {
      const session = await api<AuthResponse>(
        '/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(input),
          auth: false,
        },
      );

      useAuthStore.getState().setSession(session);
      publishAuthEvent('login');

      return session;
    });
  },

  async logout() {
    return withAuthLock(async () => {
      await api('/auth/logout', {
        method: 'POST',
        auth: false,
      });

      useAuthStore.getState().clearSession();
      publishAuthEvent('logout');
    });
  },

  me() {
    return api<User>('/auth/me');
  },
};