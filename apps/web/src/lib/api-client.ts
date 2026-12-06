import { useAuthStore } from '@/stores/auth-store';
import type { AuthResponse } from '@/types/api';

import { withAuthLock } from './auth-sync';
import { fetchWithTimeout } from './http-client';

const BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:4000/api'
).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function parseResponse<T>(
  response: Response,
): Promise<T> {
  if (!response.ok) {
    const data = await response.json().catch(() => null);

    const message = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message;

    const fallback =
      response.status === 429
        ? 'Too many requests. Please try again later.'
        : response.status >= 500
          ? 'The server is temporarily unavailable.'
          : `HTTP ${response.status}`;

    throw new ApiError(
      response.status,
      response.status >= 500
        ? fallback
        : message || fallback,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();

  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export function refreshSession(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = withAuthLock(async () => {
    const previous = useAuthStore.getState();

    try {
      const response = await fetchWithTimeout(
        `${BASE_URL}/auth/refresh`,
        {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
        },
      );

      const session =
        await parseResponse<AuthResponse>(response);

      if (
        useAuthStore.getState().accessToken !==
        previous.accessToken
      ) {
        return !!useAuthStore.getState().accessToken;
      }

      useAuthStore.getState().setSession(session);

      return true;
    } catch (error) {
      if (
        useAuthStore.getState().accessToken !==
        previous.accessToken
      ) {
        return !!useAuthStore.getState().accessToken;
      }

      if (
        error instanceof ApiError &&
        error.status === 401
      ) {
        useAuthStore.getState().clearSession();

        return false;
      }

      throw error;
    }
  }).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

interface ApiOptions extends RequestInit {
  auth?: boolean;
  retry?: boolean;
}

export async function api<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const {
    auth = true,
    retry = true,
    ...request
  } = options;

  const headers = new Headers(request.headers);

  if (
    request.body &&
    !headers.has('Content-Type') &&
    !(request.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const token = useAuthStore.getState().accessToken;
  const userId = useAuthStore.getState().user?.id;

  if (auth && token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetchWithTimeout(
    `${BASE_URL}${path}`,
    {
      ...request,
      headers,
      credentials: 'include',
      cache: 'no-store',
    },
  );

  if (response.status === 401 && auth && retry) {
    const current = useAuthStore.getState();

    if (userId && current.user?.id !== userId) {
      throw new ApiError(401, 'Your session has changed.');
    }

    if (
      current.accessToken &&
      current.accessToken !== token
    ) {
      return api<T>(path, {
        ...options,
        retry: false,
      });
    }

    const refreshed = await refreshSession();

    if (refreshed) {
      if (
        userId &&
        useAuthStore.getState().user?.id !== userId
      ) {
        throw new ApiError(401, 'Your session has changed.');
      }

      return api<T>(path, {
        ...options,
        retry: false,
      });
    }
  }

  return parseResponse<T>(response);
}