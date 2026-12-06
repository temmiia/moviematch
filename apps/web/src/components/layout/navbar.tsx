'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';

import { Logo } from '@/components/shared/logo';
import { useAuthStore } from '@/stores/auth-store';
import { authApi } from '@/lib/auth-api';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore(
    (state) => state.initialized,
  );

  async function logout() {
    try {
      await authApi.logout();
      toast.success('Signed out successfully');
      router.push('/');
    } catch {
      toast.error('Unable to sign out');
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-zinc-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        <Logo />

        <nav className="hidden items-center gap-8 text-sm text-zinc-400 md:flex">
          <Link href="/#features" className="transition hover:text-white">
            Features
          </Link>
          <Link href="/#how-it-works" className="transition hover:text-white">
            How it works
          </Link>
          <Link href="/#trending" className="transition hover:text-white">
            Trending
          </Link>
        </nav>

        {initialized && (
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden text-sm font-medium text-zinc-300 sm:block">
                  <Link href="/discover" className="hover:text-violet-400">{user.username}</Link>
                </span>

                <div className="flex size-9 items-center justify-center rounded-full bg-violet-500/20 font-bold text-violet-300">
                  {user.username.charAt(0).toUpperCase()}
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => void logout()}
                  aria-label="Sign out"
                >
                  <LogOut className="size-4" />
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-zinc-300 hover:text-white"
                >
                  Sign in
                </Link>

                <Link
                  href="/register"
                  className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}