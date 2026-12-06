'use client';

import {
  motion,
  useMotionValue,
  useTransform,
} from 'motion/react';

import {
  Film,
  Star,
  CalendarDays,
} from 'lucide-react';

import type {
  MovieCard,
  Decision,
} from '@/types/api';

interface SwipeCardProps {
  movie: MovieCard;
  disabled: boolean;
  onSwipe: (decision: Decision) => void;
}

export function SwipeCard({
  movie,
  disabled,
  onSwipe,
}: SwipeCardProps) {
  const x = useMotionValue(0);

  const rotate = useTransform(
    x,
    [-200, 200],
    [-18, 18],
  );

  const likeOpacity = useTransform(
    x,
    [0, 100],
    [0, 1],
  );

  const dislikeOpacity = useTransform(
    x,
    [-100, 0],
    [1, 0],
  );

  return (
    <motion.article
      drag={disabled ? false : 'x'}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      dragMomentum={false}
      style={{
        x,
        rotate,
        touchAction: 'pan-y',
      }}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{
        type: 'spring',
        stiffness: 280,
        damping: 24,
      }}
      onDragEnd={(_, info) => {
        if (disabled) return;

        if (info.offset.x > 100) {
          onSwipe('LIKE');
        } else if (info.offset.x < -100) {
          onSwipe('DISLIKE');
        }
      }}
      className="relative z-10 w-full select-none overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 shadow-2xl shadow-black/50"
    >
      <div className="relative aspect-[2/3] max-h-[500px] overflow-hidden bg-zinc-800">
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
            <Film className="size-16 text-zinc-700" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />

        <motion.div
          style={{ opacity: likeOpacity }}
          className="absolute left-5 top-8 -rotate-12 rounded-lg border-4 border-emerald-400 px-5 py-2 text-3xl font-black tracking-widest text-emerald-400"
        >
          LIKE
        </motion.div>

        <motion.div
          style={{ opacity: dislikeOpacity }}
          className="absolute right-5 top-8 rotate-12 rounded-lg border-4 border-rose-400 px-5 py-2 text-3xl font-black tracking-widest text-rose-400"
        >
          NOPE
        </motion.div>

        <div className="absolute bottom-0 left-0 right-0 p-6">
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-zinc-300">
            <span className="flex items-center gap-1.5 rounded-lg bg-black/50 px-2 py-1 backdrop-blur">
              <Star className="size-4 fill-amber-400 text-amber-400" />
              {movie.voteAverage.toFixed(1)}
            </span>

            <span className="flex items-center gap-2">
              <CalendarDays className="size-4" />
              {movie.year ?? 'TBA'}
            </span>

            <span>
              {movie.mediaType === 'tv' ? 'TV Series' : 'Movie'}
            </span>
          </div>

          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            {movie.title}
          </h2>

          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-zinc-300">
            {movie.overview || 'No overview available.'}
          </p>
        </div>
      </div>
    </motion.article>
  );
}