import {
  Bookmark,
  CheckCircle,
  Clock,
} from 'lucide-react';

import type {
  WatchlistStats as Stats,
} from '@/types/api';

export function WatchlistStats({
  stats,
}: {
  stats?: Stats;
}) {
  const items = [
    {
      label: 'Total saved',
      value: stats?.total,
      icon: Bookmark,
      color: 'bg-violet-500/10 text-violet-400',
    },
    {
      label: 'Watched',
      value: stats?.watched,
      icon: CheckCircle,
      color: 'bg-emerald-500/10 text-emerald-400',
    },
    {
      label: 'To watch',
      value: stats?.unwatched,
      icon: Clock,
      color: 'bg-amber-500/10 text-amber-400',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-4 rounded-2xl border border-white/5 bg-zinc-900/70 p-5"
          >
            <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
              <item.icon className="size-6" />
            </div>

            <div>
              <p className="text-3xl font-bold">
                {item.value ?? '-'}
              </p>

              <p className="text-sm text-zinc-500">
                {item.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-white/5 bg-zinc-900/70 p-5">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium">
            Viewing progress
          </p>

          <p className="text-sm font-semibold text-violet-400">
            {stats ? `${stats.completionRate}%` : '-'}
          </p>
        </div>

        <div
          role="progressbar"
          aria-label="Viewing progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={stats?.completionRate ?? 0}
          className="h-2 overflow-hidden rounded-full bg-zinc-800"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 transition-all duration-500"
            style={{
              width: `${stats?.completionRate ?? 0}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}