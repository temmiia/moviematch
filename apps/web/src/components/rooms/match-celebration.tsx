'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';

import {
  Heart,
  Sparkles,
  Film,
  ArrowRight,
  Star,
} from 'lucide-react';

import { SaveMovieButton } from '@/components/movies/save-movie-button';
import type { Room, Match } from '@/types/api';

const colors = [
  '#8b5cf6',
  '#ec4899',
  '#fbbf24',
  '#34d399',
];

export function MatchCelebration({
  room,
  match,
}: {
  room: Room;
  match: Match;
}) {
  const movie = match.movie;
  const reducedMotion = useReducedMotion();

  const type =
    movie.mediaType === 'TV' ? 'tv' : 'movie';

  const posterUrl = movie.posterPath
    ? `https://image.tmdb.org/t/p/w500${movie.posterPath}`
    : null;

  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-b from-violet-950/70 to-zinc-950 px-5 py-12 text-center sm:px-10">
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          {Array.from({ length: 60 }, (_, index) => (
            <motion.div
              key={index}
              initial={{
                y: -60,
                opacity: 1,
                rotate: 0,
              }}
              animate={{
                y: 900,
                opacity: [1, 1, 0],
                rotate: 360 + index * 13,
              }}
              transition={{
                duration: 2.5 + (index % 5) * 0.4,
                delay: (index % 12) * 0.08,
              }}
              className="absolute top-0 h-3 w-2 rounded-sm"
              style={{
                left: `${(index * 37) % 100}%`,
                backgroundColor: colors[index % colors.length],
              }}
            />
          ))}
        </div>
      )}

      <motion.div
        initial={reducedMotion ? false : { scale: 0 }}
        animate={{ scale: 1 }}
        transition={{
          type: 'spring',
          stiffness: 200,
          damping: 12,
        }}
        className="mx-auto mb-6 flex size-20 items-center justify-center rounded-full bg-pink-500/15 text-pink-400"
      >
        <Heart className="size-10 fill-current" />
      </motion.div>

      <motion.h1
        initial={reducedMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-gradient text-5xl font-black tracking-tight sm:text-7xl"
      >
        IT&apos;S A MATCH!
      </motion.h1>

      <p className="mt-4 text-zinc-400">
        You and your friends found the perfect movie.
      </p>

      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: reducedMotion ? 0 : 0.3 }}
        className="relative mx-auto mt-9 aspect-[2/3] w-48 overflow-hidden rounded-2xl border-2 border-violet-400/50 bg-zinc-900 shadow-2xl shadow-violet-600/30 sm:w-56"
      >
        {posterUrl ? (
          <div
            role="img"
            aria-label={`${movie.title} poster`}
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url("${posterUrl}")`,
            }}
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Film className="size-12 text-zinc-600" />
          </div>
        )}
      </motion.div>

      <h2 className="mt-6 text-3xl font-bold">
        {movie.title}
      </h2>

      <div className="mt-3 flex items-center justify-center gap-4 text-sm text-zinc-400">
        <span>{movie.releaseDate?.slice(0, 4) ?? 'TBA'}</span>

        <span className="flex items-center gap-1.5">
          <Star className="size-4 fill-amber-400 text-amber-400" />
          {movie.voteAverage?.toFixed(1) ?? 'N/A'}
        </span>
      </div>

      <div className="mt-6 flex justify-center -space-x-2">
        {room.members.map((member, index) => (
          <div
            key={member.userId}
            title={member.user.username}
            className={`flex size-11 items-center justify-center rounded-full border-2 border-zinc-950 text-sm font-bold ${
              index % 2 === 0
                ? 'bg-violet-600'
                : 'bg-fuchsia-600'
            }`}
          >
            {member.user.username.charAt(0).toUpperCase()}
          </div>
        ))}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-emerald-400">
        <Sparkles className="size-4" />
        {room.members.length} of {room.members.length} participants liked this movie
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <SaveMovieButton
          tmdbId={movie.tmdbId}
          type={type}
          title={movie.title}
        />

        <Link
          href={`/movies/${type}/${movie.tmdbId}`}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium hover:bg-white/10"
        >
          View movie details
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <Link
        href="/rooms"
        className="mt-8 inline-block text-sm text-zinc-500 hover:text-white"
      >
        Back to rooms
      </Link>
    </section>
  );
}