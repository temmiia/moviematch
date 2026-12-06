import { api } from './api-client';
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
    const session = await api<AuthResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(input),
        auth: false,
      },
    );

    useAuthStore.getState().setSession(session);

    return session;
  },

  async register(input: RegisterInput) {
    const session = await api<AuthResponse>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(input),
        auth: false,
      },
    );

    useAuthStore.getState().setSession(session);

    return session;
  },

  async logout() {
    await api('/auth/logout', {
      method: 'POST',
      auth: false,
    });

    useAuthStore.getState().clearSession();
  },

  me() {
    return api<User>('/auth/me');
  },
};