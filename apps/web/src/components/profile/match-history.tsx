'use client';

import { useState } from 'react';
import Link from 'next/link';

import {
  Sparkles,
  Users,
  Film,
  ArrowRight,
} from 'lucide-react';

import { SaveMovieButton } from '@/components/movies/save-movie-button';

import type { Match, Room } from '@/types/api';

export interface MatchHistoryItem {
  match: Match;
  room: Room;
}

export function MatchHistory({
  items,
  loading,
  error,
  onRetry,
}: {
  items: MatchHistoryItem[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const [limit, setLimit] = useState(6);

  return (
    <section className="rounded-3xl border border-white/5 bg-zinc-900/70 p-4 sm:p-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-xl bg-pink-500/10 text-pink-400">
          <Sparkles className="size-5" />
        </div>

        <div>
          <h2 className="text-xl font-bold">
            Your matches
          </h2>

          <p className="mt-1 text-sm text-zinc-500">
            Movies you and your friends agreed on.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-zinc-500">
          Loading matches...
        </p>
      ) : error ? (
        <div className="py-10 text-center">
          <p className="text-sm text-zinc-400">
            Unable to load your matches.
          </p>

          <button
            onClick={onRetry}
            className="mt-4 text-sm text-violet-400"
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center">
          <Users className="mx-auto mb-4 size-10 text-zinc-700" />

          <p className="text-zinc-400">
            No matches yet.
          </p>

          <Link
            href="/rooms"
            className="mt-4 inline-flex items-center gap-2 text-sm text-violet-400"
          >
            Create a movie room
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {items.slice(0, limit).map(({ match, room }) => {
              const movie = match.movie;

              const type =
                movie.mediaType === 'TV' ? 'tv' : 'movie';

              const poster = movie.posterPath
                ? `https://image.tmdb.org/t/p/w185${movie.posterPath}`
                : null;

              return (
                <article
                  key={match.id}
                  className="flex gap-4 rounded-2xl border border-violet-500/10 bg-violet-500/5 p-4"
                >
                  <Link
                    href={`/movies/${type}/${movie.tmdbId}`}
                    className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-800"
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
                        <Film className="size-6 text-zinc-600" />
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-pink-400">
                      <Sparkles className="size-3.5" />
                      MATCHED
                    </p>

                    <h3 className="truncate font-semibold">
                      {movie.title}
                    </h3>

                    <p className="mt-1 truncate text-xs text-zinc-400">
                      {room.name || 'Movie night'}
                    </p>

                    <p className="mt-2 text-xs text-zinc-500">
                      {new Intl.DateTimeFormat('en-US', {
                        dateStyle: 'medium',
                        timeZone: 'UTC',
                      }).format(new Date(match.createdAt))}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <Link
                        href={`/rooms/${room.id}`}
                        className="text-xs font-medium text-violet-400 hover:text-violet-300"
                      >
                        View room
                      </Link>

                      <SaveMovieButton
                        tmdbId={movie.tmdbId}
                        type={type}
                        title={movie.title}
                        compact
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {items.length > limit && (
            <button
              onClick={() => setLimit((old) => old + 6)}
              className="mx-auto mt-6 block rounded-xl border border-white/10 px-5 py-3 text-sm text-zinc-300 hover:bg-white/5"
            >
              Show more matches
            </button>
          )}
        </>
      )}
    </section>
  );
}