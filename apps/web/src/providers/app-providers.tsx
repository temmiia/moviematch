'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import {
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from '@tanstack/react-query';

import { ThemeProvider } from 'next-themes';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';

import {
  ApiError,
  refreshSession,
} from '@/lib/api-client';

import { subscribeToAuthEvents } from '@/lib/auth-sync';
import { useAuthStore } from '@/stores/auth-store';

function AuthInitializer() {
  const queryClient = useQueryClient();

  useEffect(() => {
    function restore() {
      useAuthStore.getState()
        .setInitializationError(false);

      void refreshSession().catch(() => {
        if (!useAuthStore.getState().initialized) {
          useAuthStore.getState()
            .setInitializationError(true);
        }
      });
    }

    const unsubscribeStore = useAuthStore.subscribe(
      (state, previous) => {
        if (
          state.user?.id !== previous.user?.id
        ) {
          queryClient.clear();
        }
      },
    );

    const unsubscribeEvents = subscribeToAuthEvents(
      (event) => {
        if (event === 'logout') {
          useAuthStore.getState().clearSession();
          queryClient.clear();
        }

        if (event === 'login') {
          useAuthStore.getState().resetSession();
          queryClient.clear();
          restore();
        }
      },
    );

    function handleOnline() {
      if (!useAuthStore.getState().initialized) {
        restore();
      }
    }

    window.addEventListener('online', handleOnline);

    if (!useAuthStore.getState().initialized) {
      restore();
    }

    return () => {
      unsubscribeStore();
      unsubscribeEvents();

      window.removeEventListener(
        'online',
        handleOnline,
      );
    };
  }, [queryClient]);

  return null;
}

export function AppProviders({
  children,
}: {
  children: ReactNode;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,

            retry: (failureCount, error) => {
              if (
                error instanceof ApiError &&
                error.status >= 400 &&
                error.status < 500
              ) {
                return false;
              }

              return failureCount < 1;
            },

            refetchOnWindowFocus: false,
            refetchOnReconnect: true,
          },

          mutations: {
            retry: false,
          },
        },
      }),
  );

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
    >
      <QueryClientProvider client={queryClient}>
        <AuthInitializer />

        <MotionConfig reducedMotion="user">
          {children}
        </MotionConfig>

        <Toaster
          position="top-right"
          richColors
          theme="dark"
        />
      </QueryClientProvider>
    </ThemeProvider>
  );
}