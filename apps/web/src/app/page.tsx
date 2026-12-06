'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { useQuery } from '@tanstack/react-query';

import {
  ArrowRight,
  Play,
  Heart,
  Users,
  Sparkles,
  Bookmark,
  Film,
  Star,
  Clapperboard,
  RefreshCw,
} from 'lucide-react';

import { Navbar } from '@/components/layout/navbar';
import { Logo } from '@/components/shared/logo';
import { api } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import type { MoviePage } from '@/types/api';

const features = [
  {
    icon: Heart,
    title: 'Swipe your favorites',
    description:
      'Discover new movies with intuitive like, dislike and skip gestures.',
  },
  {
    icon: Users,
    title: 'Watch together',
    description:
      'Create a private room and invite your friends using a simple code.',
  },
  {
    icon: Sparkles,
    title: 'Find your match',
    description:
      'Get an instant match when everyone likes the same movie.',
  },
  {
    icon: Bookmark,
    title: 'Build your watchlist',
    description:
      'Save movies for later and keep track of everything you have watched.',
  },
];

export default function Home() {
  const user = useAuthStore((state) => state.user);

  const trending = useQuery({
    queryKey: ['movies', 'trending', 'movie'],
    queryFn: () =>
      api<MoviePage>('/movies/trending', {
        auth: false,
      }),
  });

  const movies = trending.data?.results ?? [];
  const heroMovie = movies.find((movie) => movie.backdropUrl);

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <Navbar />

      <main>
        <section className="relative isolate flex min-h-[680px] items-center overflow-hidden">
          {heroMovie?.backdropUrl && (
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-20 bg-cover bg-center opacity-35"
              style={{
                backgroundImage: `url("${heroMovie.backdropUrl}")`,
              }}
            />
          )}

          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-zinc-950 via-zinc-950/85 to-zinc-950/30" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-zinc-950 via-transparent to-zinc-950/30" />
          <div className="absolute -left-32 top-20 -z-10 size-96 rounded-full bg-violet-700/15 blur-[120px]" />

          <div className="mx-auto w-full max-w-7xl px-6 py-24 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-3xl"
            >
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/10 px-4 py-2 text-xs font-medium text-violet-300">
                <Sparkles className="size-3.5" />
                A better way to choose movies
              </div>

              <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-7xl lg:text-8xl">
                Less scrolling.
                <br />
                <span className="text-gradient">
                  More watching.
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-lg leading-relaxed text-zinc-400">
                Discover movies, swipe your favorites and
                find the perfect movie to watch with friends.
                No more endless debates about what to watch.
              </p>

              <div className="mt-9 flex flex-wrap gap-4">
                <Link
                  href={user ? '/discover' : '/register'}
                  className="inline-flex items-center gap-3 rounded-xl bg-violet-600 px-7 py-4 font-semibold shadow-xl shadow-violet-600/20 transition hover:bg-violet-500"
                >
                  {user ? 'Explore movies' : 'Start matching'}
                  <ArrowRight className="size-5" />
                </Link>

                <Link
                  href="#how-it-works"
                  className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-7 py-4 font-medium backdrop-blur transition hover:bg-white/10"
                >
                  <Play className="size-4" />
                  How it works
                </Link>
              </div>

              <p className="mt-5 text-sm text-zinc-500">
                Free to use. Better with friends.
              </p>
            </motion.div>
          </div>
        </section>

        <section
          id="trending"
          className="mx-auto max-w-7xl scroll-mt-24 px-6 py-14 sm:px-8"
        >
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-medium text-violet-400">
                EXPLORE
              </p>
              <h2 className="text-3xl font-bold tracking-tight">
                Trending this week
              </h2>
              <p className="mt-2 text-zinc-500">
                Discover what everyone is watching.
              </p>
            </div>

            <Clapperboard className="hidden size-8 text-zinc-600 sm:block" />
          </div>

          {trending.isPending ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="aspect-[2/3] animate-pulse rounded-2xl bg-zinc-800"
                />
              ))}
            </div>
          ) : trending.isError ? (
            <div className="rounded-2xl border border-white/10 p-8 text-center">
              <p className="text-zinc-400">
                Unable to load movies right now.
              </p>
              <button
                onClick={() => void trending.refetch()}
                className="mx-auto mt-4 flex items-center gap-2 text-violet-400"
              >
                <RefreshCw className="size-4" />
                Try again
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {movies.slice(0, 6).map((movie, index) => (
                <motion.article
                  key={`${movie.mediaType}-${movie.tmdbId}`}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.07 }}
                  className="group"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/5 bg-zinc-900">
                    {movie.posterUrl ? (
                      <div
                        role="img"
                        aria-label={`${movie.title} poster`}
                        className="absolute inset-0 bg-cover bg-center transition duration-500 group-hover:scale-105"
                        style={{
                          backgroundImage: `url("${movie.posterUrl}")`,
                        }}
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center">
                        <Film className="size-10 text-zinc-700" />
                      </div>
                    )}

                    <div className="absolute right-2 top-2 flex items-center gap-1 rounded-lg bg-black/75 px-2 py-1 text-xs backdrop-blur">
                      <Star className="size-3 fill-amber-400 text-amber-400" />
                      {movie.voteAverage.toFixed(1)}
                    </div>
                  </div>

                  <h3 className="mt-3 truncate font-semibold">
                    {movie.title}
                  </h3>
                  <p className="mt-1 text-sm text-zinc-500">
                    {movie.year ?? 'Coming soon'}
                  </p>
                </motion.article>
              ))}
            </div>
          )}
        </section>

        <section
          id="features"
          className="mx-auto max-w-7xl scroll-mt-24 px-6 py-24 sm:px-8"
        >
          <div className="mx-auto mb-12 max-w-xl text-center">
            <p className="mb-3 text-sm font-semibold text-violet-400">
              BUILT FOR MOVIE LOVERS
            </p>
            <h2 className="text-4xl font-bold tracking-tight">
              Movie nights, reinvented.
            </h2>
            <p className="mt-4 text-zinc-400">
              Everything you need to make choosing a movie
              as enjoyable as watching one.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                whileHover={{ y: -5 }}
                className="rounded-2xl border border-white/5 bg-zinc-900/70 p-6 transition hover:border-violet-500/30"
              >
                <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
                  <feature.icon className="size-6" />
                </div>
                <h3 className="text-lg font-bold">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        <section
          id="how-it-works"
          className="border-y border-white/5 bg-zinc-900/30 py-24"
        >
          <div className="mx-auto max-w-7xl px-6 sm:px-8">
            <h2 className="mb-12 text-center text-4xl font-bold">
              Three steps. One movie.
            </h2>

            <div className="grid gap-10 text-center md:grid-cols-3">
              {[
                ['01', 'Create a room', 'Invite your friends with a unique room code.'],
                ['02', 'Start swiping', 'Like the movies you would love to watch.'],
                ['03', 'Get a match', 'When everyone agrees, movie night begins.'],
              ].map(([number, title, description]) => (
                <div key={number}>
                  <span className="text-6xl font-extrabold text-violet-500/30">
                    {number}
                  </span>
                  <h3 className="mt-4 text-xl font-bold">
                    {title}
                  </h3>
                  <p className="mx-auto mt-3 max-w-xs text-zinc-400">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {!user && (
          <section className="mx-auto max-w-7xl px-6 py-24">
            <div className="relative overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/70 to-zinc-900 p-10 text-center sm:p-16">
              <Sparkles className="mx-auto mb-5 size-10 text-violet-400" />
              <h2 className="text-4xl font-bold tracking-tight">
                Ready for your next movie night?
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-zinc-400">
                Join MovieMatch and spend less time choosing,
                more time watching.
              </p>
              <Link
                href="/register"
                className="mt-8 inline-flex items-center gap-3 rounded-xl bg-violet-600 px-7 py-4 font-semibold hover:bg-violet-500"
              >
                Create free account
                <ArrowRight className="size-5" />
              </Link>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
          <Logo />
          <p className="text-xs text-zinc-500">
            This product uses the TMDB API but is not
            endorsed or certified by TMDB.
          </p>
          <p className="text-xs text-zinc-500">
            MovieMatch 2026
          </p>
        </div>
      </footer>
    </div>
  );
}