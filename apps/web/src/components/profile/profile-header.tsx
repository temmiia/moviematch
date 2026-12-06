'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  CalendarDays,
  Mail,
  LogOut,
  Loader2,
} from 'lucide-react';

import { toast } from 'sonner';

import { authApi } from '@/lib/auth-api';
import type { User } from '@/types/api';

export function ProfileHeader({
  user,
}: {
  user: User;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const joined = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(user.createdAt));

  async function logout() {
    if (busy) return;

    setBusy(true);

    try {
      await authApi.logout();
      router.replace('/');
      toast.success('Signed out successfully');
    } catch {
      toast.error('Unable to sign out');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/60 to-zinc-900 p-6 sm:p-9">
      <div className="pointer-events-none absolute -right-20 -top-20 -z-10 size-72 rounded-full bg-violet-600/15 blur-[90px]" />

      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="flex size-24 shrink-0 items-center justify-center rounded-full border-4 border-violet-400/20 bg-gradient-to-br from-violet-600 to-fuchsia-600 text-4xl font-black text-white shadow-xl shadow-violet-600/20">
          {user.username.charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <p className="mb-2 text-xs font-medium tracking-widest text-violet-300">
            YOUR MOVIE JOURNEY
          </p>

          <h2 className="break-all text-3xl font-bold tracking-tight sm:text-4xl">
            {user.username}
          </h2>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm text-zinc-400">
            <span className="flex items-center gap-2 break-all">
              <Mail className="size-4 shrink-0" />
              {user.email}
            </span>

            <span className="flex items-center gap-2">
              <CalendarDays className="size-4" />
              Member since {joined}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void logout()}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 transition hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-50"
        >
          {busy
            ? <Loader2 className="size-4 animate-spin" />
            : <LogOut className="size-4" />}

          Sign out
        </button>
      </div>
    </section>
  );
}