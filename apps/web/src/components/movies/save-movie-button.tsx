'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { watchlistApi } from '@/lib/watchlist-api';
import { useAuthStore } from '@/stores/auth-store';
import type { MediaType } from '@/types/api';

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

  const save = useMutation({
    mutationFn: () => watchlistApi.add(tmdbId, type),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['watchlist', userId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['watchlist-stats', userId],
        }),
      ]);

      toast.success(`${title} is in your watchlist`);
    },

    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to save movie',
      );
    },
  });

  if (!userId) return null;

  return (
    <button
      type="button"
      disabled={save.isPending}
      aria-label={`Save ${title} to watchlist`}
      title="Save to watchlist"
      onClick={() => save.mutate()}
      className={
        compact
          ? 'flex size-9 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white backdrop-blur-md transition hover:bg-violet-600 disabled:opacity-50'
          : 'inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50'
      }
    >
      {save.isPending
        ? <Loader2 className="size-4 animate-spin" />
        : <Bookmark className="size-4" />}

      {!compact && 'Save to watchlist'}
    </button>
  );
}