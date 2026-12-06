'use client';

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

import { Heart } from 'lucide-react';

import type { SwipeStats } from '@/types/api';

export function SwipeChart({
  stats,
}: {
  stats?: SwipeStats;
}) {
  const data = [
    {
      name: 'Liked',
      value: stats?.likes ?? 0,
      color: '#22c55e',
    },
    {
      name: 'Disliked',
      value: stats?.dislikes ?? 0,
      color: '#f43f5e',
    },
    {
      name: 'Skipped',
      value: stats?.skipped ?? 0,
      color: '#71717a',
    },
  ];

  const total = stats?.total ?? 0;

  const likeRate = total > 0
    ? Math.round((stats!.likes / total) * 100)
    : 0;

  return (
    <section className="min-w-0 rounded-3xl border border-white/5 bg-zinc-900/70 p-6">
      <h2 className="text-xl font-bold">
        Your movie taste
      </h2>

      <p className="mt-2 text-sm text-zinc-500">
        How you rate movies and TV shows.
      </p>

      {total > 0 ? (
        <div className="relative mt-5 h-[260px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data.filter((item) => item.value > 0)}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={75}
                outerRadius={105}
                paddingAngle={3}
                stroke="none"
              >
                {data.filter((item) => item.value > 0).map((item) => (
                  <Cell
                    key={item.name}
                    fill={item.color}
                  />
                ))}
              </Pie>

              <Tooltip
                contentStyle={{
                  backgroundColor: '#18181b',
                  border: '1px solid #3f3f46',
                  borderRadius: '12px',
                  color: '#fafafa',
                }}
                itemStyle={{ color: '#fafafa' }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold">{total}</span>
            <span className="mt-1 text-xs text-zinc-500">
              Total swipes
            </span>
          </div>
        </div>
      ) : (
        <div className="flex h-[280px] flex-col items-center justify-center text-zinc-500">
          <Heart className="mb-4 size-10 text-zinc-700" />
          <p className="text-sm">
            {stats ? 'Start swiping to see your stats.' : 'Statistics unavailable'}
          </p>
        </div>
      )}

      <div className="space-y-3">
        {data.map((item) => (
          <div key={item.name} className="flex items-center gap-3">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />

            <span className="flex-1 text-sm text-zinc-400">
              {item.name}
            </span>

            <span className="text-sm font-semibold">
              {stats ? item.value : '-'}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-white/5 pt-5">
        <span className="text-sm text-zinc-400">
          Like rate
        </span>

        <span className="font-bold text-emerald-400">
          {stats ? `${likeRate}%` : '-'}
        </span>
      </div>
    </section>
  );
}