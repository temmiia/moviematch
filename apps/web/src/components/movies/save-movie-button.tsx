'use client';

import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { Bookmark, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { watchlistApi } from '@/lib/watchlist-api';
import { useAuthStore } from '@/stores/auth-store';

import type {
  MediaType,
  WatchlistItem,
} from '@/types/api';

interface SaveMovieButtonProps {
  tmdbId: number;
  type: MediaType;
  title: string;
  compact?: boolean;
}

export function SaveMovieButton({
  tmdbId,
  type,
  title,
  compact = false,
}: SaveMovieButtonProps) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);

  const queryKey = ['watchlist', userId, 'saved-items'];

  const savedItems = useQuery({
    queryKey,
    queryFn: async () => {
      const first = await watchlistApi.list({
        page: 1,
        limit: 24,
      });

      const items = [...first.results];

      for (let page = 2; page <= first.totalPages; page++) {
        const next = await watchlistApi.list({
          page,
          limit: 24,
        });

        items.push(...next.results);
      }

      return items;
    },
    enabled: !!userId,
  });

  const saved = savedItems.data?.find(
    (item) =>
      item.movie.tmdbId === tmdbId &&
      item.movie.mediaType === type.toUpperCase(),
  );

  const isSaved = !!saved;

  const toggle = useMutation({
    mutationFn: async () => {
      if (saved) {
        await watchlistApi.remove(saved.id);

        return {
          removed: true as const,
          id: saved.id,
        };
      }

      const item = await watchlistApi.add(tmdbId, type);

      return {
        removed: false as const,
        item,
      };
    },

    onSuccess: async (result) => {
      await queryClient.cancelQueries({
        queryKey,
      });

      queryClient.setQueryData<WatchlistItem[]>(
        queryKey,
        (old = []) => {
          if (result.removed) {
            return old.filter(
              (item) => item.id !== result.id,
            );
          }

          return [
            ...old.filter(
              (item) => item.id !== result.item.id,
            ),
            result.item,
          ];
        },
      );

      toast.success(
        result.removed
          ? `${title} removed from watchlist`
          : `${title} added to watchlist`,
      );

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['watchlist', userId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['watchlist-stats', userId],
        }),
      ]);
    },

    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to update watchlist',
      );
    },
  });

  if (!userId) return null;

  const busy =
    toggle.isPending ||
    savedItems.isPending;

  const label = isSaved
    ? 'Remove from watchlist'
    : 'Save to watchlist';

  const baseClass = compact
    ? 'flex size-9 items-center justify-center rounded-full border backdrop-blur-md'
    : 'inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold';

  const colorClass = isSaved
    ? 'border-yellow-400/60 bg-yellow-500/20 text-yellow-400 shadow-[0_0_16px_rgba(250,204,21,0.35)] hover:bg-yellow-500/30'
    : compact
      ? 'border-white/15 bg-black/70 text-white hover:border-yellow-400/50 hover:text-yellow-400'
      : 'border-violet-600 bg-violet-600 text-white hover:bg-violet-500';

  return (
    <button
      type="button"
      disabled={busy || savedItems.isError}
      aria-label={`${label}: ${title}`}
      aria-pressed={isSaved}
      title={savedItems.isError ? 'Watchlist unavailable' : label}
      onClick={() => toggle.mutate()}
      className={`${baseClass} ${colorClass} transition-all duration-200 active:scale-90 disabled:opacity-50`}
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Bookmark
          className={`size-4 transition-all ${
            isSaved
              ? 'fill-yellow-400 text-yellow-400 drop-shadow-[0_0_5px_rgba(250,204,21,0.6)]'
              : ''
          }`}
        />
      )}

      {!compact && (
        isSaved
          ? 'Saved to watchlist'
          : 'Save to watchlist'
      )}
    </button>
  );
}