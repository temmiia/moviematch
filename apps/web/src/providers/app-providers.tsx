'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { Toaster } from 'sonner';

import { refreshSession } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

function AuthInitializer() {
  useEffect(() => {
    if (!useAuthStore.getState().initialized) {
      void refreshSession();
    }
  }, []);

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
        {children}
        <Toaster
          position="top-right"
          richColors
          theme="dark"
        />
      </QueryClientProvider>
    </ThemeProvider>
  );
}