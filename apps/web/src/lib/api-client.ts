import { useAuthStore } from '@/stores/auth-store';
import type { AuthResponse } from '@/types/api';

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:4000/api';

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

    throw new ApiError(
      response.status,
      message || `HTTP ${response.status}`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function refreshSession(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(
        `${BASE_URL}/auth/refresh`,
        {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
        },
      );

      const session =
        await parseResponse<AuthResponse>(response);

      useAuthStore.getState().setSession(session);

      return true;
    } catch {
      useAuthStore.getState().clearSession();
      return false;
    }
  })().finally(() => {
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

  if (request.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = useAuthStore.getState().accessToken;

  if (auth && token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...request,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  if (response.status === 401 && auth && retry) {
    const currentToken =
      useAuthStore.getState().accessToken;

    if (
      currentToken &&
      currentToken !== token
    ) {
      return api<T>(path, {
        ...options,
        retry: false,
      });
    }

    const refreshed = await refreshSession();

    if (refreshed) {
      return api<T>(path, {
        ...options,
        retry: false,
      });
    }
  }

  return parseResponse<T>(response);
}