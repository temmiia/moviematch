'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';

import {
  Compass,
  Layers,
  Bookmark,
  Users,
  BarChart3,
  LogOut,
} from 'lucide-react';

import { Logo } from '@/components/shared/logo';
import { useAuthStore } from '@/stores/auth-store';
import { authApi } from '@/lib/auth-api';

const navigation = [
  { href: '/discover', label: 'Discover', icon: Compass, ready: true },
  { href: '/swipe', label: 'Swipe', icon: Layers, ready: true },
  { href: '/watchlist', label: 'Watchlist', icon: Bookmark, ready: true },
  { href: '/rooms', label: 'Rooms', icon: Users, ready: true },
  { href: '/profile', label: 'Profile', icon: BarChart3, ready: true },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  async function logout() {
    try {
      await authApi.logout();
      router.replace('/');
      toast.success('Signed out');
    } catch {
      toast.error('Unable to sign out');
    }
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/5 bg-zinc-950 lg:flex">
      <div className="px-6 py-7">
        <Logo />
      </div>

      <div className="flex-1 px-4 py-8">
        <p className="mb-4 px-3 text-xs font-semibold tracking-widest text-zinc-600">
          MENU
        </p>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const active =
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`);

            const className =
              `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                active
                  ? 'bg-violet-500/15 text-violet-300'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-white'
              }`;

            if (!item.ready) {
              return (
                <button
                  key={item.href}
                  disabled
                  className={`${className} w-full opacity-35`}
                >
                  <item.icon className="size-5" />
                  {item.label}
                </button>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={className}
              >
                <item.icon className="size-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/5 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-violet-600/20 font-bold text-violet-300">
            {user?.username.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {user?.username}
            </p>
            <p className="truncate text-xs text-zinc-500">
              Movie lover
            </p>
          </div>

          <button
            onClick={() => void logout()}
            aria-label="Sign out"
            className="text-zinc-500 hover:text-white"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

export function MobileNavigation() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t border-white/10 bg-zinc-950/95 safe-bottom px-2 pt-3 backdrop-blur-xl lg:hidden">
      {navigation.map((item) => {
        const active = pathname.startsWith(item.href);

        const content = (
          <>
            <item.icon className="size-5" />
            <span className="text-[10px]">{item.label}</span>
          </>
        );

        const className =
          `flex flex-col items-center gap-1 ${
            active ? 'text-violet-400' : 'text-zinc-500'
          }`;

        return item.ready ? (
          <Link
            key={item.href}
            href={item.href}
            className={className}
          >
            {content}
          </Link>
        ) : (
          <button
            key={item.href}
            disabled
            className={`${className} opacity-40`}
          >
            {content}
          </button>
        );
      })}
    </nav>
  );
}