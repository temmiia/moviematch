'use client';

import { useEffect } from 'react';
import type { ReactNode } from 'react';

import { useRouter } from 'next/navigation';

import {
  WifiOff,
  RefreshCw,
} from 'lucide-react';

import { refreshSession } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { LoadingScreen } from '@/components/shared/loading-screen';

export function AuthGuard({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();

  const user = useAuthStore(
    (state) => state.user,
  );

  const initialized = useAuthStore(
    (state) => state.initialized,
  );

  const initializationError = useAuthStore(
    (state) => state.initializationError,
  );

  useEffect(() => {
    if (initialized && !user) {
      router.replace('/login');
    }
  }, [initialized, user, router]);

  async function reconnect() {
    useAuthStore.getState()
      .setInitializationError(false);

    try {
      await refreshSession();
    } catch {
      useAuthStore.getState()
        .setInitializationError(true);
    }
  }

  if (!initialized && initializationError) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-zinc-950 px-6 text-center text-white">
        <div className="mb-6 flex size-20 items-center justify-center rounded-3xl bg-amber-500/10">
          <WifiOff className="size-9 text-amber-400" />
        </div>

        <h1 className="text-2xl font-bold">
          Connection interrupted
        </h1>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
          We could not restore your session.
          Check your connection and try again.
        </p>

        <button
          type="button"
          onClick={() => void reconnect()}
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold hover:bg-violet-500"
        >
          <RefreshCw className="size-4" />
          Reconnect
        </button>
      </main>
    );
  }

  if (!initialized || !user) {
    return <LoadingScreen fullScreen />;
  }

  return children;
}