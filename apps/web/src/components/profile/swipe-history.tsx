'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';

import {
  Heart,
  X,
  SkipForward,
  Film,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react';

import { swipesApi } from '@/lib/swipes-api';
import { useAuthStore } from '@/stores/auth-store';
import { SaveMovieButton } from '@/components/movies/save-movie-button';

import type { Decision } from '@/types/api';

const filters: {
  value: Decision | 'all';
  label: string;
}[] = [
  { value: 'all', label: 'All' },
  { value: 'LIKE', label: 'Liked' },
  { value: 'DISLIKE', label: 'Disliked' },
  { value: 'SKIP', label: 'Skipped' },
];

const decisions = {
  LIKE: {
    label: 'Liked',
    icon: Heart,
    color: 'text-emerald-400 bg-emerald-500/10',
  },
  DISLIKE: {
    label: 'Disliked',
    icon: X,
    color: 'text-rose-400 bg-rose-500/10',
  },
  SKIP: {
    label: 'Skipped',
    icon: SkipForward,
    color: 'text-zinc-400 bg-white/5',
  },
};

export function SwipeHistory() {
  const userId = useAuthStore((state) => state.user?.id);

  const [filter, setFilter] =
    useState<Decision | 'all'>('all');

  const [page, setPage] = useState(1);

  const history = useQuery({
    queryKey: ['swipe-history', userId, filter, page],
    queryFn: () =>
      swipesApi.history(
        page,
        10,
        filter === 'all' ? undefined : filter,
      ),
    enabled: !!userId,
  });

  const items = history.data?.results ?? [];
  const totalPages = history.data?.totalPages ?? 1;

  return (
    <section className="rounded-3xl border border-white/5 bg-zinc-900/70 p-4 sm:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Swipe history</h2>

          <p className="mt-2 text-sm text-zinc-500">
            Revisit your movie decisions.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl bg-black/20 p-1">
          {filters.map((item) => (
            <button
              key={item.value}
              onClick={() => {
                setFilter(item.value);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                filter === item.value
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {history.isPending ? (
        <div className="py-12">
          <Loader2 className="mx-auto size-7 animate-spin text-violet-400" />
        </div>
      ) : history.isError ? (
        <div className="py-12 text-center">
          <p className="text-sm text-zinc-400">
            Unable to load your history.
          </p>

          <button
            onClick={() => void history.refetch()}
            className="mt-4 text-sm text-violet-400"
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center">
          <Layers className="mx-auto mb-4 size-10 text-zinc-700" />

          <p className="text-sm text-zinc-400">
            No swipe history for this filter.
          </p>

          <Link
            href="/swipe"
            className="mt-4 inline-block text-sm text-violet-400"
          >
            Start swiping
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-white/5">
          {items.map((item) => {
            const movie = item.movie;
            const decision = decisions[item.decision];

            const type =
              movie.mediaType === 'TV' ? 'tv' : 'movie';

            const poster = movie.posterPath
              ? `https://image.tmdb.org/t/p/w185${movie.posterPath}`
              : null;

            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-3 py-4 sm:flex-nowrap"
              >
                <Link
                  href={`/movies/${type}/${movie.tmdbId}`}
                  className="relative aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-800 sm:w-14"
                >
                  {poster ? (
                    <div
                      role="img"
                      aria-label={`${movie.title} poster`}
                      className="absolute inset-0 bg-cover bg-center"
                      style={{ backgroundImage: `url("${poster}")` }}
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center">
                      <Film className="size-5 text-zinc-600" />
                    </div>
                  )}
                </Link>

                <div className="min-w-[100px] flex-1">
                  <Link
                    href={`/movies/${type}/${movie.tmdbId}`}
                    className="block truncate text-sm font-semibold hover:text-violet-400"
                  >
                    {movie.title}
                  </Link>

                  <p className="mt-1 text-xs text-zinc-500">
                    {movie.releaseDate?.slice(0, 4) ?? 'TBA'}
                    {' / '}
                    {type === 'tv' ? 'TV Series' : 'Movie'}
                  </p>

                  <p className="mt-1 text-xs text-zinc-600">
                    {new Intl.DateTimeFormat('en-US', {
                      dateStyle: 'medium',
                      timeZone: 'UTC',
                    }).format(new Date(item.createdAt))}
                  </p>
                </div>

                <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium ${decision.color}`}>
                  <decision.icon className="size-3.5" />
                  {decision.label}
                </span>

                <SaveMovieButton
                  tmdbId={movie.tmdbId}
                  type={type}
                  title={movie.title}
                  compact
                />
              </div>
            );
          })}
        </div>
      )}

      {!history.isPending && !history.isError && totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            disabled={page <= 1}
            onClick={() => setPage((old) => old - 1)}
            aria-label="Previous page"
            className="rounded-lg border border-white/10 p-2.5 disabled:opacity-30"
          >
            <ChevronLeft className="size-4" />
          </button>

          <span className="text-xs text-zinc-400">
            Page {page} of {totalPages}
          </span>

          <button
            disabled={page >= totalPages}
            onClick={() => setPage((old) => old + 1)}
            aria-label="Next page"
            className="rounded-lg border border-white/10 p-2.5 disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </section>
  );
}