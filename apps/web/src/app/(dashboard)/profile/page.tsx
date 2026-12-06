'use client';

import { useQuery } from '@tanstack/react-query';

import {
  BarChart3,
  Loader2,
  RefreshCw,
} from 'lucide-react';

import { useAuthStore } from '@/stores/auth-store';

import { swipesApi } from '@/lib/swipes-api';
import { watchlistApi } from '@/lib/watchlist-api';
import { roomsApi } from '@/lib/rooms-api';

import { ProfileHeader } from '@/components/profile/profile-header';
import { ProfileStats } from '@/components/profile/profile-stats';
import { SwipeChart } from '@/components/profile/swipe-chart';
import { WatchlistChart } from '@/components/profile/watchlist-chart';
import { SwipeHistory } from '@/components/profile/swipe-history';

import {
  MatchHistory,
  type MatchHistoryItem,
} from '@/components/profile/match-history';

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const userId = user?.id;

  const swipes = useQuery({
    queryKey: ['swipe-stats', userId],
    queryFn: () => swipesApi.stats(),
    enabled: !!userId,
  });

  const watchlist = useQuery({
    queryKey: ['watchlist-stats', userId],
    queryFn: () => watchlistApi.stats(),
    enabled: !!userId,
  });

  const rooms = useQuery({
    queryKey: ['rooms', userId],
    queryFn: () => roomsApi.list(),
    enabled: !!userId,
  });

  const matches: MatchHistoryItem[] = (
    rooms.data ?? []
  ).flatMap((room) =>
    room.matches.map((match) => ({
      match,
      room,
    })),
  );

  const uniqueMatches = Array.from(
    new Map(
      matches.map((item) => [item.match.id, item]),
    ).values(),
  ).sort(
    (a, b) =>
      Date.parse(b.match.createdAt) -
      Date.parse(a.match.createdAt),
  );

  const refreshing =
    swipes.isFetching ||
    watchlist.isFetching ||
    rooms.isFetching;

  const hasError =
    swipes.isError ||
    watchlist.isError ||
    rooms.isError;

  async function refresh() {
    await Promise.all([
      swipes.refetch(),
      watchlist.refetch(),
      rooms.refetch(),
    ]);
  }

  if (!user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-violet-400" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm text-violet-400">
            <BarChart3 className="size-4" />
            Your movie journey
          </p>

          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            My Profile
          </h1>

          <p className="mt-3 text-zinc-500">
            Explore your movie taste and track your activity.
          </p>
        </div>

        <button
          disabled={refreshing}
          onClick={() => void refresh()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-400 hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh stats
        </button>
      </header>

      <div className="space-y-7">
        <ProfileHeader user={user} />

        {hasError && (
          <div role="alert" className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300">
            Some statistics could not be loaded.
            Use Refresh stats to try again.
          </div>
        )}

        <ProfileStats
          swipes={swipes.data}
          watchlist={watchlist.data}
          matches={rooms.data ? uniqueMatches.length : undefined}
        />

        <div className="grid gap-5 xl:grid-cols-2">
          <SwipeChart stats={swipes.data} />
          <WatchlistChart stats={watchlist.data} />
        </div>

        <SwipeHistory />

        <MatchHistory
          items={uniqueMatches}
          loading={rooms.isPending}
          error={rooms.isError}
          onRetry={() => void rooms.refetch()}
        />
      </div>
    </div>
  );
}