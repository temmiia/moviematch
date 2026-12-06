'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence } from 'motion/react';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  RefreshCw,
  Trash2,
} from 'lucide-react';

import { toast } from 'sonner';

import {
  watchlistApi,
  type WatchlistFilters,
} from '@/lib/watchlist-api';

import { useAuthStore } from '@/stores/auth-store';
import { WatchlistCard } from '@/components/movies/watchlist-card';
import { WatchlistStats } from '@/components/movies/watchlist-stats';
import { MovieGridSkeleton } from '@/components/movies/movie-grid-skeleton';

import type { WatchlistItem } from '@/types/api';

type Status = NonNullable<WatchlistFilters['status']>;
type ContentType = NonNullable<WatchlistFilters['type']>;
type SortBy = NonNullable<WatchlistFilters['sortBy']>;

const tabs: { value: Status; label: string }[] = [
  { value: 'all', label: 'All movies' },
  { value: 'unwatched', label: 'To watch' },
  { value: 'watched', label: 'Watched' },
];

export default function WatchlistPage() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);

  const [status, setStatus] = useState<Status>('all');
  const [type, setType] = useState<ContentType>('all');
  const [sortBy, setSortBy] = useState<SortBy>('newest');
  const [page, setPage] = useState(1);

  const [removeItem, setRemoveItem] =
    useState<WatchlistItem | null>(null);

  const list = useQuery({
    queryKey: [
      'watchlist',
      userId,
      status,
      type,
      sortBy,
      page,
    ],
    queryFn: () =>
      watchlistApi.list({
        status,
        type,
        sortBy,
        page,
        limit: 24,
      }),
    enabled: !!userId,
  });

  const stats = useQuery({
    queryKey: ['watchlist-stats', userId],
    queryFn: () => watchlistApi.stats(),
    enabled: !!userId,
  });

  async function refreshData() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['watchlist', userId],
      }),
      queryClient.invalidateQueries({
        queryKey: ['watchlist-stats', userId],
      }),
    ]);
  }

  const update = useMutation({
    mutationFn: (item: WatchlistItem) =>
      watchlistApi.update(item.id, !item.watched),

    onSuccess: async (item) => {
      setPage(1);
      await refreshData();

      toast.success(
        item.watched
          ? 'Marked as watched'
          : 'Marked as unwatched',
      );
    },

    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => watchlistApi.remove(id),

    onSuccess: async () => {
      setRemoveItem(null);
      setPage(1);
      await refreshData();

      toast.success('Removed from your watchlist');
    },

    onError: (error) => toast.error(error.message),
  });

  const items = list.data?.results ?? [];
  const totalPages = list.data?.totalPages ?? 1;
  const busy = update.isPending || remove.isPending;

  return (
    <div className="mx-auto max-w-[1800px] px-5 py-8 sm:px-8 lg:py-12">
      <header className="mb-8">
        <p className="mb-2 flex items-center gap-2 text-sm text-violet-400">
          <Bookmark className="size-4" />
          Your personal collection
        </p>

        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          My Watchlist
        </h1>

        <p className="mt-3 text-zinc-500">
          Save the movies you love. Watch them when you are ready.
        </p>
      </header>

      <WatchlistStats stats={stats.data} />

      <section className="mt-10">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex rounded-xl border border-white/10 bg-zinc-900 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatus(tab.value);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-2.5 text-xs font-medium transition sm:px-5 sm:text-sm ${
                  status === tab.value
                    ? 'bg-violet-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Content type"
              value={type}
              onChange={(event) => {
                setType(event.target.value as ContentType);
                setPage(1);
              }}
              className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm text-zinc-300 outline-none"
            >
              <option value="all">All content</option>
              <option value="movie">Movies</option>
              <option value="tv">TV Shows</option>
            </select>

            <select
              aria-label="Sort watchlist"
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value as SortBy);
                setPage(1);
              }}
              className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm text-zinc-300 outline-none"
            >
              <option value="newest">Recently added</option>
              <option value="oldest">Oldest first</option>
              <option value="rating">Highest rated</option>
            </select>
          </div>
        </div>

        {list.isPending ? (
          <MovieGridSkeleton />
        ) : list.isError ? (
          <div className="rounded-2xl border border-white/10 p-12 text-center">
            <p className="text-zinc-400">
              Unable to load your watchlist.
            </p>

            <button
              onClick={() => void list.refetch()}
              className="mx-auto mt-5 flex items-center gap-2 text-violet-400"
            >
              <RefreshCw className="size-4" />
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-zinc-900/40 px-6 py-24 text-center">
            <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-3xl bg-violet-500/10">
              <Bookmark className="size-9 text-violet-400" />
            </div>

            <h2 className="text-2xl font-bold">
              {stats.data?.total === 0
                ? 'Your watchlist is empty'
                : 'No movies match these filters'}
            </h2>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-zinc-500">
              Discover movies and save something
              for your next movie night.
            </p>

            <Link
              href="/discover"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold hover:bg-violet-500"
            >
              Discover movies
              <ArrowRight className="size-4" />
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-zinc-500">
              {list.data?.total ?? items.length} saved titles
            </p>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
              <AnimatePresence>
                {items.map((item) => (
                  <WatchlistCard
                    key={item.id}
                    item={item}
                    disabled={busy}
                    onToggle={() => update.mutate(item)}
                    onRemove={() => setRemoveItem(item)}
                  />
                ))}
              </AnimatePresence>
            </div>
          </>
        )}

        {!list.isPending && !list.isError && (totalPages > 1 || page > 1) && (
          <div className="mt-10 flex items-center justify-center gap-5">
            <button
              aria-label="Previous page"
              disabled={page <= 1 || busy}
              onClick={() => setPage((old) => old - 1)}
              className="rounded-xl border border-white/10 p-3 hover:bg-white/5 disabled:opacity-30"
            >
              <ChevronLeft className="size-5" />
            </button>

            <span className="text-sm text-zinc-400">
              Page {page} of {Math.max(totalPages, 1)}
            </span>

            <button
              aria-label="Next page"
              disabled={page >= totalPages || busy}
              onClick={() => setPage((old) => old + 1)}
              className="rounded-xl border border-white/10 p-3 hover:bg-white/5 disabled:opacity-30"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        )}
      </section>

      {removeItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-title"
            className="w-full max-w-sm rounded-3xl border border-white/10 bg-zinc-900 p-7 shadow-2xl"
          >
            <Trash2 className="mb-4 size-8 text-rose-400" />

            <h2 id="remove-title" className="text-xl font-bold">
              Remove from watchlist?
            </h2>

            <p className="mt-3 text-sm text-zinc-400">
              {removeItem.movie.title} will be removed
              from your collection.
            </p>

            <div className="mt-7 flex gap-3">
              <button
                autoFocus
                disabled={remove.isPending}
                onClick={() => setRemoveItem(null)}
                className="flex-1 rounded-xl border border-white/10 py-3 text-sm hover:bg-white/5"
              >
                Cancel
              </button>

              <button
                disabled={remove.isPending}
                onClick={() => remove.mutate(removeItem.id)}
                className="flex-1 rounded-xl bg-rose-600 py-3 text-sm font-semibold hover:bg-rose-500 disabled:opacity-50"
              >
                {remove.isPending ? 'Removing...' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}