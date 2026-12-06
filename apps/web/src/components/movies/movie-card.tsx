'use client';

import Link from 'next/link';
import { SaveMovieButton } from './save-movie-button';
import { Film, Star, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import type { MovieCard as Movie } from '@/types/api';

export function MovieCard({
  movie,
}: {
  movie: Movie;
}) {
  return (
    <motion.article
      whileHover={{ y: -4 }}
      className="group relative min-w-0"
    >
      <Link
        href={`/movies/${movie.mediaType}/${movie.tmdbId}`}
        className="block"
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-white/5 bg-zinc-900">
          {movie.posterUrl ? (
            <div
              role="img"
              aria-label={`${movie.title} poster`}
              className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
              style={{
                backgroundImage: `url("${movie.posterUrl}")`,
              }}
            />
          ) : (
            <div className="flex size-full items-center justify-center">
              <Film className="size-12 text-zinc-700" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 transition group-hover:opacity-100" />

          <div className="absolute right-2 top-2 flex items-center gap-1 rounded-lg bg-black/75 px-2 py-1 text-xs backdrop-blur-md">
            <Star className="size-3 fill-amber-400 text-amber-400" />
            {movie.voteAverage.toFixed(1)}
          </div>

          <div className="absolute bottom-3 right-3 rounded-full bg-white/15 p-2 opacity-0 backdrop-blur-xl transition group-hover:opacity-100">
            <ArrowUpRight className="size-5" />
          </div>
        </div>

        <h3
          className="mt-3 truncate text-sm font-semibold group-hover:text-violet-300"
          title={movie.title}
        >
          {movie.title}
        </h3>

        <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
          <span>{movie.year ?? 'TBA'}</span>
          <span>·</span>
          <span>
            {movie.mediaType === 'tv' ? 'TV Series' : 'Movie'}
          </span>
        </div>
      </Link>
          <div className="absolute left-2 top-2 z-10">
        <SaveMovieButton
          tmdbId={movie.tmdbId}
          type={movie.mediaType}
          title={movie.title}
          compact
        />
      </div>
    </motion.article>
  );
}