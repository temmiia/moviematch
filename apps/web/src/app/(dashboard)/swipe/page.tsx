'use client';

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';

import Link from 'next/link';

import {
  AnimatePresence,
  motion,
} from 'motion/react';

import {
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  Loader2,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Info,
  Layers,
} from 'lucide-react';

import { toast } from 'sonner';

import { swipesApi } from '@/lib/swipes-api';
import { SaveMovieButton } from '@/components/movies/save-movie-button';
import { useAuthStore } from '@/stores/auth-store';
import { SwipeCard } from '@/components/swipes/swipe-card';
import { SwipeActions } from '@/components/swipes/swipe-actions';
import { SwipeStats } from '@/components/swipes/swipe-stats';

import type {
  MediaType,
  Decision,
  MovieCard,
  MoviePage,
  Swipe,
} from '@/types/api';

interface LastSwipe {
  swipe: Swipe;
  movie: MovieCard;
  page: number;
  type: MediaType;
}

export default function SwipePage() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);

  const [type, setType] = useState<MediaType>('movie');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [lastSwipe, setLastSwipe] = useState<LastSwipe | null>(null);

  const busyRef = useRef(false);

  const feedKey = ['swipe-feed', userId, type, page];

  const feed = useQuery({
    queryKey: feedKey,
    queryFn: () => swipesApi.feed(type, page),
    enabled: !!userId,
  });

  const stats = useQuery({
    queryKey: ['swipe-stats', userId],
    queryFn: () => swipesApi.stats(),
    enabled: !!userId,
  });

  const movies = feed.data?.results ?? [];
  const currentMovie = movies[0];

  const totalPages = Math.min(
    feed.data?.totalPages ?? 1,
    500,
  );

  const swipe = useCallback(
    async (decision: Decision) => {
      if (!currentMovie || busyRef.current || !userId) {
        return;
      }

      busyRef.current = true;
      setBusy(true);

      try {
        const result = await swipesApi.create({
          tmdbId: currentMovie.tmdbId,
          type: currentMovie.mediaType,
          decision,
        });

        await queryClient.cancelQueries({
          queryKey: ['swipe-feed', userId],
        });

        queryClient.setQueriesData<MoviePage>(
          { queryKey: ['swipe-feed', userId] },
          (old) => old
            ? {
                ...old,
                results: old.results.filter(
                  (movie) =>
                    movie.tmdbId !== currentMovie.tmdbId ||
                    movie.mediaType !== currentMovie.mediaType,
                ),
              }
            : old,
        );

        setLastSwipe({
          swipe: result,
          movie: currentMovie,
          page,
          type,
        });

        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ['swipe-stats', userId],
          }),
          queryClient.invalidateQueries({
            queryKey: ['swipe-history', userId],
          }),
          queryClient.invalidateQueries({
            queryKey: ['swipe-feed', userId],
            refetchType: 'none',
          }),
        ]);

        if (decision === 'LIKE') {
          toast.success(`Liked ${currentMovie.title}`);
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : 'Unable to save swipe',
        );
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [
      currentMovie,
      userId,
      page,
      type,
      queryClient,
    ],
  );

  const undo = useCallback(async () => {
    if (!lastSwipe || busyRef.current || !userId) {
      return;
    }

    busyRef.current = true;
    setBusy(true);

    try {
      await swipesApi.remove(lastSwipe.swipe.id);

      const key = [
        'swipe-feed',
        userId,
        lastSwipe.type,
        lastSwipe.page,
      ];

      await queryClient.cancelQueries({
        queryKey: ['swipe-feed', userId],
      });

      queryClient.setQueryData<MoviePage>(
        key,
        (old) => {
          if (!old) return old;

          return {
            ...old,
            results: [
              lastSwipe.movie,
              ...old.results.filter(
                (movie) =>
                  movie.tmdbId !== lastSwipe.movie.tmdbId ||
                  movie.mediaType !== lastSwipe.movie.mediaType,
              ),
            ],
          };
        },
      );

      setType(lastSwipe.type);
      setPage(lastSwipe.page);
      setLastSwipe(null);

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['swipe-stats', userId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['swipe-history', userId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['swipe-feed', userId],
        }),
      ]);

      toast.success('Last swipe undone');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to undo swipe',
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [lastSwipe, userId, queryClient]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;

      if (
        target?.closest(
          'input, textarea, select, button, a, [contenteditable="true"]',
        ) ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        void swipe('LIKE');
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        void swipe('DISLIKE');
      }

      if (event.code === 'Space') {
        event.preventDefault();
        void swipe('SKIP');
      }

      if (event.key.toLowerCase() === 'z') {
        void undo();
      }
    }

    window.addEventListener('keydown', handleKey);

    return () =>
      window.removeEventListener('keydown', handleKey);
  }, [swipe, undo]);

  function changeType(value: MediaType) {
    if (busyRef.current) return;

    setType(value);
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-7xl overflow-hidden px-5 py-8 sm:px-8 lg:py-12">
      <header className="mb-8">
        <p className="mb-2 flex items-center gap-2 text-sm text-violet-400">
          <Sparkles className="size-4" />
          Discover your taste
        </p>

        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Swipe & Discover
        </h1>

        <p className="mt-3 text-zinc-500">
          Swipe right on movies you love. Find something new.
        </p>
      </header>

      <div className="mb-8 flex justify-center">
        <div className="flex rounded-xl border border-white/10 bg-zinc-900 p-1">
          {(['movie', 'tv'] as const).map((value) => (
            <button
              key={value}
              disabled={busy}
              onClick={() => changeType(value)}
              className={`rounded-lg px-6 py-2.5 text-sm font-medium transition ${
                type === value
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {value === 'movie' ? 'Movies' : 'TV Shows'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-8 xl:grid-cols-[1fr_260px]">
        <section>
          <div className="relative mx-auto max-w-[360px]">
            {currentMovie && (
              <>
                <div className="absolute inset-x-4 -top-2 h-full rounded-3xl border border-white/5 bg-zinc-800/80" />
                <div className="absolute inset-x-2 -top-1 h-full rounded-3xl border border-white/5 bg-zinc-900" />
              </>
            )}

            <AnimatePresence mode="wait">
              {feed.isPending ? (
                <motion.div
                  key="loading"
                  className="flex min-h-[440px] items-center justify-center rounded-3xl border border-white/5 bg-zinc-900"
                >
                  <Loader2 className="size-8 animate-spin text-violet-400" />
                </motion.div>
              ) : feed.isError ? (
                <motion.div
                  key="error"
                  className="flex min-h-[440px] flex-col items-center justify-center gap-5 rounded-3xl border border-white/10 bg-zinc-900 p-8 text-center"
                >
                  <p className="text-zinc-400">
                    Unable to load movies.
                  </p>

                  <button
                    onClick={() => void feed.refetch()}
                    className="flex items-center gap-2 text-violet-400"
                  >
                    <RefreshCw className="size-4" />
                    Try again
                  </button>
                </motion.div>
              ) : currentMovie ? (
                <SwipeCard
                  key={`${currentMovie.mediaType}-${currentMovie.tmdbId}`}
                  movie={currentMovie}
                  disabled={busy}
                  onSwipe={(decision) => void swipe(decision)}
                />
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex min-h-[440px] flex-col items-center justify-center rounded-3xl border border-white/10 bg-zinc-900 p-8 text-center"
                >
                  <Layers className="mb-5 size-12 text-violet-400" />

                  <h2 className="text-2xl font-bold">
                    {page < totalPages
                      ? 'You finished this deck!'
                      : "You're all caught up!"}
                  </h2>

                  <p className="mt-3 text-sm text-zinc-500">
                    {page < totalPages
                      ? 'Ready to discover more movies?'
                      : 'Try another category or return later.'}
                  </p>

                  {page < totalPages && (
                    <button
                      disabled={busy}
                      onClick={() => setPage((old) => old + 1)}
                      className="mt-6 flex items-center gap-3 rounded-xl bg-violet-600 px-6 py-3 font-semibold hover:bg-violet-500"
                    >
                      Load more
                      <ArrowRight className="size-4" />
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-8">
            <SwipeActions
              disabled={busy || feed.isPending}
              hasMovie={!!currentMovie && !feed.isError}
              canUndo={!!lastSwipe}
              onSwipe={(decision) => void swipe(decision)}
              onUndo={() => void undo()}
            />
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-zinc-500">
            {busy ? (
              <>
                <Loader2 className="size-3 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <span>{movies.length} cards remaining</span>
                <span> / </span>
                <span>Page {page}</span>
              </>
            )}
          </div>

          {currentMovie && (
                        <div className="mt-4 flex flex-col items-center gap-4">
              <SaveMovieButton
                tmdbId={currentMovie.tmdbId}
                type={currentMovie.mediaType}
                title={currentMovie.title}
              />
              <Link
                href={`/movies/${currentMovie.mediaType}/${currentMovie.tmdbId}`}
                className="text-sm text-violet-400 hover:text-violet-300"
              >
                View movie details
              </Link>
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <h2 className="text-lg font-semibold">
            Your activity
          </h2>

          <SwipeStats stats={stats.data} />

          <div className="rounded-2xl border border-violet-500/15 bg-violet-500/5 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-violet-300">
              <Info className="size-4" />
              Quick tip
            </div>

            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Drag cards left or right, use the action
              buttons, or swipe using your keyboard.
              Every choice is saved to your account.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}