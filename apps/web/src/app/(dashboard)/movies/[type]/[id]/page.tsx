'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Star,
  CalendarDays,
  Clock,
  Film,
  Loader2,
} from 'lucide-react';

import { moviesApi } from '@/lib/movies-api';
import { SaveMovieButton } from '@/components/movies/save-movie-button';

function MovieDetailsContent() {
  const params = useParams<{
    type: string;
    id: string;
  }>();

  const type = params.type === 'tv' ? 'tv' : 'movie';
  const id = Number(params.id);

  const valid =
    (params.type === 'movie' || params.type === 'tv') &&
    Number.isInteger(id) &&
    id > 0;

  const details = useQuery({
    queryKey: ['movie-details', type, id],
    queryFn: () => moviesApi.details(type, id),
    enabled: valid,
  });

  if (!valid || details.isError) {
    return (
      <div className="p-12 text-center">
        <h1 className="text-2xl font-bold">
          Movie unavailable
        </h1>
        <Link
          href="/discover"
          className="mt-5 inline-block text-violet-400"
        >
          Back to discover
        </Link>
      </div>
    );
  }

  if (details.isPending) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-violet-500" />
      </div>
    );
  }

  const movie = details.data;

  return (
    <div>
      <section className="relative isolate overflow-hidden">
        {movie.backdropUrl && (
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-20 bg-cover bg-center opacity-30"
            style={{
              backgroundImage: `url("${movie.backdropUrl}")`,
            }}
          />
        )}

        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-zinc-950/30" />

        <div className="mx-auto max-w-7xl px-6 py-10 sm:px-10">
          <Link
            href="/discover"
            className="mb-10 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="size-4" />
            Back to discover
          </Link>

          <div className="grid items-start gap-10 md:grid-cols-[240px_1fr]">
            <div className="relative mx-auto aspect-[2/3] w-full max-w-[280px] overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-2xl">
              {movie.posterUrl ? (
                <div
                  role="img"
                  aria-label={`${movie.title} poster`}
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: `url("${movie.posterUrl}")`,
                  }}
                />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Film className="size-12 text-zinc-700" />
                </div>
              )}
            </div>

            <div className="py-4">
              <div className="mb-4 flex flex-wrap gap-2">
                {movie.genres.map((genre) => (
                  <span
                    key={genre.id}
                    className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs text-violet-300"
                  >
                    {genre.name}
                  </span>
                ))}
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">
                {movie.title}
              </h1>

              {movie.tagline && (
                <p className="mt-4 text-lg italic text-zinc-400">
                  {movie.tagline}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-5 text-sm text-zinc-300">
                <span className="flex items-center gap-2">
                  <Star className="size-5 fill-amber-400 text-amber-400" />
                  {movie.voteAverage.toFixed(1)} / 10
                </span>

                <span className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-zinc-500" />
                  {movie.year ?? 'TBA'}
                </span>

                {movie.runtime !== null && (
                  <span className="flex items-center gap-2">
                    <Clock className="size-4 text-zinc-500" />
                    {movie.runtime} min
                  </span>
                )}

                {movie.seasons !== null && (
                  <span>{movie.seasons} seasons</span>
                )}
              </div>

              <h2 className="mb-3 mt-10 text-xl font-bold">
                Overview
              </h2>

              <p className="max-w-3xl leading-relaxed text-zinc-400">
                {movie.overview || 'No overview available.'}
              </p>

                            <div className="mt-8">
                <SaveMovieButton
                  tmdbId={movie.tmdbId}
                  type={movie.mediaType}
                  title={movie.title}
                />
              </div>

              <div className="mt-8 flex flex-wrap gap-4">
                <span className="rounded-lg bg-white/5 px-4 py-2 text-sm text-zinc-400">
                  Status: {movie.status || 'Unknown'}
                </span>

                <span className="rounded-lg bg-white/5 px-4 py-2 text-sm text-zinc-400">
                  {movie.voteCount} ratings
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function MovieDetailsPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-violet-500" />
      </div>
    }>
      <MovieDetailsContent />
    </Suspense>
  );
}