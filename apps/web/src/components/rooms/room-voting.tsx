'use client';

import { useRef, useState } from 'react';

import {
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { AnimatePresence } from 'motion/react';

import {
  Heart,
  X,
  SkipForward,
  Loader2,
  ArrowRight,
  Wifi,
  WifiOff,
} from 'lucide-react';

import { toast } from 'sonner';

import { roomsApi } from '@/lib/rooms-api';
import { useAuthStore } from '@/stores/auth-store';
import { SwipeCard } from '@/components/swipes/swipe-card';

import type {
  Room,
  Decision,
  MoviePage,
  VoteEvent,
} from '@/types/api';

export function RoomVoting({
  room,
  connected,
  progress,
}: {
  room: Room;
  connected: boolean;
  progress: VoteEvent | null;
}) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);

  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);

  const feedKey = ['room-feed', userId, room.id, page];

  const feed = useQuery({
    queryKey: feedKey,
    queryFn: () => roomsApi.feed(room.id, 'movie', page),
    enabled: !!userId && room.status === 'ACTIVE',
    refetchOnMount: 'always',
  });

  const currentMovie = feed.data?.results[0];

  async function vote(decision: Decision) {
    if (
      !currentMovie ||
      busyRef.current ||
      feed.isError ||
      room.status !== 'ACTIVE'
    ) {
      return;
    }

    busyRef.current = true;
    setBusy(true);

    try {
      const result = await roomsApi.vote(room.id, {
        tmdbId: currentMovie.tmdbId,
        type: currentMovie.mediaType,
        decision,
      });

      await queryClient.cancelQueries({
        queryKey: ['room-feed', userId, room.id],
      });

      queryClient.setQueriesData<MoviePage>(
        { queryKey: ['room-feed', userId, room.id] },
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

      if (result.match) {
        const match = result.match;

        queryClient.setQueryData<Room>(
          ['room', userId, room.id],
          (old) => old
            ? {
                ...old,
                status: 'MATCHED',
                matches: [
                  match,
                  ...old.matches.filter(
                    (item) => item.id !== match.id,
                  ),
                ],
              }
            : old,
        );
      } else {
        toast.success('Vote saved');
      }

      void queryClient.invalidateQueries({
        queryKey: ['room', userId, room.id],
      });

      void queryClient.invalidateQueries({
        queryKey: ['rooms', userId],
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to save vote',
      );

      void queryClient.invalidateQueries({
        queryKey: ['room', userId, room.id],
      });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const totalPages = Math.min(
    feed.data?.totalPages ?? 1,
    500,
  );

  const actions = [
    {
      decision: 'DISLIKE' as const,
      label: 'Dislike',
      icon: X,
      style: 'border-rose-500/30 bg-rose-500/10 text-rose-400',
    },
    {
      decision: 'SKIP' as const,
      label: 'Skip',
      icon: SkipForward,
      style: 'border-white/10 bg-white/5 text-zinc-400',
    },
    {
      decision: 'LIKE' as const,
      label: 'Like',
      icon: Heart,
      style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    },
  ];

  return (
    <section className="mx-auto max-w-2xl overflow-hidden">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-zinc-900/70 p-4">
        <div className="flex items-center gap-2 text-sm">
          {connected
            ? <Wifi className="size-4 text-emerald-400" />
            : <WifiOff className="size-4 text-amber-400" />}

          <span className={connected ? 'text-emerald-400' : 'text-amber-400'}>
            {connected ? 'Live connection' : 'Using automatic updates'}
          </span>
        </div>

        <span className="text-xs text-zinc-500">
          {room.members.length} participants
        </span>
      </div>

      <div className="mx-auto max-w-[360px]">
        <AnimatePresence mode="wait">
          {feed.isPending ? (
            <div
              key="loading"
              className="flex min-h-[440px] items-center justify-center rounded-3xl bg-zinc-900"
            >
              <Loader2 className="size-8 animate-spin text-violet-400" />
            </div>
          ) : feed.isError ? (
            <div key="error" className="rounded-3xl bg-zinc-900 p-10 text-center">
              <p>Unable to load movies.</p>

              <button
                onClick={() => void feed.refetch()}
                className="mt-4 text-violet-400"
              >
                Try again
              </button>
            </div>
          ) : currentMovie ? (
            <SwipeCard
              key={`${currentMovie.mediaType}-${currentMovie.tmdbId}`}
              movie={currentMovie}
              disabled={busy}
              onSwipe={(decision) => void vote(decision)}
            />
          ) : (
            <div
              key="empty"
              className="rounded-3xl border border-white/10 bg-zinc-900 p-10 text-center"
            >
              <h3 className="text-xl font-bold">
                {page < totalPages
                  ? 'Ready for more movies?'
                  : 'Waiting for a match'}
              </h3>

              <p className="mt-3 text-sm text-zinc-400">
                Your friends may still be voting.
              </p>

              {page < totalPages && (
                <button
                  disabled={busy}
                  onClick={() => setPage((old) => old + 1)}
                  className="mx-auto mt-6 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-medium"
                >
                  Load more
                  <ArrowRight className="size-4" />
                </button>
              )}
            </div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-8 flex justify-center gap-6">
        {actions.map((action) => (
          <div key={action.decision} className="text-center">
            <button
              disabled={busy || !currentMovie || feed.isError}
              aria-label={action.label}
              onClick={() => void vote(action.decision)}
              className={`flex size-16 items-center justify-center rounded-full border transition hover:scale-105 active:scale-90 disabled:opacity-30 ${action.style}`}
            >
              <action.icon className="size-7" />
            </button>

            <p className="mt-2 text-xs text-zinc-500">
              {action.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-white/5 bg-zinc-900/70 p-5 text-center">
        <Heart className="mx-auto mb-3 size-5 text-violet-400" />

        <h3 className="font-semibold">
          Find your common favorite
        </h3>

        <p className="mt-2 text-sm text-zinc-500">
          When everyone likes the same movie,
          you will get an instant match.
        </p>

        {progress && (
          <p className="mt-4 text-sm text-violet-300">
            Latest movie: {progress.totalVotes} of {progress.totalMembers} votes received
          </p>
        )}

        {busy && (
          <p className="mt-3 text-xs text-zinc-500">
            Saving your vote...
          </p>
        )}
      </div>
    </section>
  );
}