'use client';

import Link from 'next/link';
import { motion } from 'motion/react';

import {
  Film,
  Star,
  Check,
  Trash2,
  Clock,
} from 'lucide-react';

import type { WatchlistItem } from '@/types/api';

interface WatchlistCardProps {
  item: WatchlistItem;
  disabled: boolean;
  onToggle: () => void;
  onRemove: () => void;
}

export function WatchlistCard({
  item,
  disabled,
  onToggle,
  onRemove,
}: WatchlistCardProps) {
  const movie = item.movie;

  const type =
    movie.mediaType === 'TV' ? 'tv' : 'movie';

  const posterUrl = movie.posterPath
    ? `https://image.tmdb.org/t/p/w500${movie.posterPath}`
    : null;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group min-w-0 overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/70"
    >
      <div className="relative">
        <Link
          href={`/movies/${type}/${movie.tmdbId}`}
          className="block"
        >
          <div className="relative aspect-[2/3] overflow-hidden bg-zinc-800">
            {posterUrl ? (
              <div
                role="img"
                aria-label={`${movie.title} poster`}
                className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                style={{
                  backgroundImage: `url("${posterUrl}")`,
                }}
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <Film className="size-12 text-zinc-600" />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

            <div className="absolute left-3 top-3 flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-xs backdrop-blur">
              <Star className="size-3 fill-amber-400 text-amber-400" />
              {movie.voteAverage?.toFixed(1) ?? 'N/A'}
            </div>

            {item.watched && (
              <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-lg bg-emerald-500 px-2 py-1 text-xs font-semibold text-black">
                <Check className="size-3" />
                Watched
              </span>
            )}
          </div>
        </Link>

        <button
          type="button"
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Remove ${movie.title} from watchlist`}
          className="absolute right-3 top-3 rounded-full bg-black/70 p-2 text-zinc-300 backdrop-blur transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
        >
          <Trash2 className="size-4" />
        </button>
      </div>

      <div className="p-3 sm:p-4">
        <Link
          href={`/movies/${type}/${movie.tmdbId}`}
          title={movie.title}
          className="block truncate text-sm font-semibold hover:text-violet-400"
        >
          {movie.title}
        </Link>

        <p className="mt-1 text-xs text-zinc-500">
          {movie.releaseDate?.slice(0, 4) ?? 'TBA'}
          {' / '}
          {type === 'tv' ? 'TV Series' : 'Movie'}
        </p>

        <button
          type="button"
          disabled={disabled}
          onClick={onToggle}
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-lg border px-2 py-2.5 text-xs font-medium transition disabled:opacity-50 ${
            item.watched
              ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
              : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
          }`}
        >
          {item.watched
            ? <Check className="size-4" />
            : <Clock className="size-4" />}

          {item.watched ? 'Watched' : 'Mark watched'}
        </button>
      </div>
    </motion.article>
  );
}