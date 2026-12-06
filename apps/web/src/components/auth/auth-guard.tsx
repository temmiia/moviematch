'use client';

import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';

export function AuthGuard({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore(
    (state) => state.initialized,
  );

  useEffect(() => {
    if (initialized && !user) {
      router.replace('/login');
    }
  }, [initialized, user, router]);

  if (!initialized || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <Loader2 className="size-8 animate-spin text-violet-500" />
      </div>
    );
  }

  return children;
}