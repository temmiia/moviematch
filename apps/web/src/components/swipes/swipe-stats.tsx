import {
  Heart,
  X,
  SkipForward,
  Layers,
} from 'lucide-react';

import type { SwipeStats as Stats } from '@/types/api';

export function SwipeStats({
  stats,
}: {
  stats?: Stats;
}) {
  const items = [
    {
      label: 'Total swipes',
      value: stats?.total,
      icon: Layers,
      color: 'text-violet-400 bg-violet-500/10',
    },
    {
      label: 'Liked',
      value: stats?.likes,
      icon: Heart,
      color: 'text-emerald-400 bg-emerald-500/10',
    },
    {
      label: 'Disliked',
      value: stats?.dislikes,
      icon: X,
      color: 'text-rose-400 bg-rose-500/10',
    },
    {
      label: 'Skipped',
      value: stats?.skipped,
      icon: SkipForward,
      color: 'text-zinc-400 bg-zinc-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-1">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-3 rounded-2xl border border-white/5 bg-zinc-900/70 p-4"
        >
          <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
            <item.icon className="size-5" />
          </div>

          <div>
            <p className="text-2xl font-bold">
              {item.value ?? '-'}
            </p>
            <p className="text-xs text-zinc-500">
              {item.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}