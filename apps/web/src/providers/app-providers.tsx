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

import { refreshSession } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

function AuthInitializer() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = useAuthStore.subscribe(
      (state, previous) => {
        if (state.user?.id !== previous.user?.id) {
          queryClient.clear();
        }
      },
    );

    if (!useAuthStore.getState().initialized) {
      void refreshSession();
    }

    return unsubscribe;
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
            retry: 1,
            refetchOnWindowFocus: false,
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
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
        <Toaster
          position="top-right"
          richColors
          theme="dark"
        />
      </QueryClientProvider>
    </ThemeProvider>
  );
}