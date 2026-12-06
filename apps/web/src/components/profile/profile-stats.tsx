'use client';

import { motion } from 'motion/react';

import {
  Layers,
  Heart,
  Bookmark,
  Sparkles,
} from 'lucide-react';

import type {
  SwipeStats,
  WatchlistStats,
} from '@/types/api';

interface ProfileStatsProps {
  swipes?: SwipeStats;
  watchlist?: WatchlistStats;
  matches?: number;
}

export function ProfileStats({
  swipes,
  watchlist,
  matches,
}: ProfileStatsProps) {
  const items = [
    {
      label: 'Total swipes',
      value: swipes?.total,
      icon: Layers,
      color: 'bg-violet-500/10 text-violet-400',
    },
    {
      label: 'Liked titles',
      value: swipes?.likes,
      icon: Heart,
      color: 'bg-emerald-500/10 text-emerald-400',
    },
    {
      label: 'Saved titles',
      value: watchlist?.total,
      icon: Bookmark,
      color: 'bg-blue-500/10 text-blue-400',
    },
    {
      label: 'Room matches',
      value: matches,
      icon: Sparkles,
      color: 'bg-pink-500/10 text-pink-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {items.map((item, index) => (
        <motion.article
          key={item.label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.08 }}
          className="rounded-2xl border border-white/5 bg-zinc-900/70 p-4 sm:p-6"
        >
          <div className={`mb-5 flex size-11 items-center justify-center rounded-xl ${item.color}`}>
            <item.icon className="size-5" />
          </div>

          <p className="text-3xl font-bold tracking-tight sm:text-4xl">
            {item.value?.toLocaleString('en-US') ?? '-'}
          </p>

          <p className="mt-2 text-xs text-zinc-500 sm:text-sm">
            {item.label}
          </p>
        </motion.article>
      ))}
    </div>
  );
}