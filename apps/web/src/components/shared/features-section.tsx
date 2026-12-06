'use client';

import { motion, useReducedMotion } from 'motion/react';
import {
  Heart,
  Users,
  Sparkles,
  Bookmark,
} from 'lucide-react';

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

const ease = [0.22, 1, 0.36, 1] as const;

export function FeaturesSection() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="features"
      className="relative isolate mx-auto max-w-7xl scroll-mt-24 px-6 py-24 sm:px-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-72 w-2/3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/[0.05] blur-[120px]"
      />

      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.8, ease }}
        className="mx-auto mb-14 max-w-2xl text-center"
      >
        <p className="mb-3 text-xs font-bold tracking-[0.18em] text-violet-400">
          BUILT FOR MOVIE LOVERS
        </p>

        <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Movie nights, reinvented.
        </h2>

        <p className="mt-5 leading-relaxed text-zinc-400">
          Everything you need to make choosing a movie
          as enjoyable as watching one.
        </p>
      </motion.div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 28, scale: 0.97 }
            }
            whileInView={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: 0.8,
              delay: reducedMotion ? 0 : index * 0.12,
              ease,
            }}
            className="group relative"
          >
            <motion.article
              whileHover={reducedMotion ? undefined : { y: -7 }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 23,
              }}
              className="relative h-full overflow-hidden rounded-3xl border border-white/[0.06] bg-gradient-to-br from-zinc-800/60 via-zinc-900/90 to-zinc-950 p-7 transition-[border-color,box-shadow] duration-500 hover:border-violet-500/40 hover:shadow-[0_16px_50px_-15px_rgba(124,58,237,0.28)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(139,92,246,0.14),transparent_65%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />

              <div
                aria-hidden="true"
                className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/50 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />

              <div className="relative mb-6 flex size-14 items-center justify-center rounded-2xl border border-violet-500/10 bg-violet-500/10 text-violet-400 transition-all duration-500 ease-out group-hover:-rotate-6 group-hover:scale-110 group-hover:border-violet-400/30 group-hover:bg-violet-500/20 group-hover:text-violet-300 motion-reduce:transform-none motion-reduce:transition-none">
                <feature.icon
                  className="size-6"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>

              <h3 className="relative text-lg font-bold tracking-tight">
                {feature.title}
              </h3>

              <p className="relative mt-3 text-sm leading-relaxed text-zinc-400">
                {feature.description}
              </p>
            </motion.article>
          </motion.div>
        ))}
      </div>
    </section>
  );
}