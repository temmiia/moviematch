'use client';

import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

import { Bookmark } from 'lucide-react';
import type { WatchlistStats } from '@/types/api';

export function WatchlistChart({
  stats,
}: {
  stats?: WatchlistStats;
}) {
  const watched = stats?.watched ?? 0;
  const unwatched = stats?.unwatched ?? 0;
  const total = stats?.total ?? 0;

  const completionRate = total > 0
    ? Math.round((watched / total) * 100)
    : 0;

  const data = [
    {
      name: 'To watch',
      count: unwatched,
      color: '#8b5cf6',
    },
    {
      name: 'Watched',
      count: watched,
      color: '#22c55e',
    },
  ];

  return (
    <section className="min-w-0 rounded-3xl border border-white/5 bg-zinc-900/70 p-6">
      <h2 className="text-xl font-bold">
        Watchlist activity
      </h2>

      <p className="mt-2 text-sm text-zinc-500">
        Track your personal movie collection.
      </p>

      {total > 0 ? (
        <div className="mt-5 h-[280px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 15, right: 10, left: -20, bottom: 10 }}
            >
              <CartesianGrid
                stroke="#ffffff0d"
                strokeDasharray="4 4"
                vertical={false}
              />

              <XAxis
                dataKey="name"
                tick={{ fill: '#a1a1aa', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                allowDecimals={false}
                tick={{ fill: '#71717a', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                cursor={{ fill: '#ffffff05' }}
                contentStyle={{
                  backgroundColor: '#18181b',
                  border: '1px solid #3f3f46',
                  borderRadius: '12px',
                  color: '#fafafa',
                }}
                itemStyle={{ color: '#fafafa' }}
              />

              <Bar
                dataKey="count"
                name="Titles"
                radius={[10, 10, 0, 0]}
                maxBarSize={65}
              >
                {data.map((item) => (
                  <Cell
                    key={item.name}
                    fill={item.color}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-[280px] flex-col items-center justify-center text-zinc-500">
          <Bookmark className="mb-4 size-10 text-zinc-700" />
          <p className="text-sm">
            {stats ? 'Save movies to start your collection.' : 'Statistics unavailable'}
          </p>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-zinc-400">
            Viewing progress
          </span>

          <span className="text-xl font-bold text-violet-400">
            {stats ? `${completionRate}%` : '-'}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Viewing progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completionRate}
          className="h-2.5 overflow-hidden rounded-full bg-zinc-800"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 transition-all duration-500"
            style={{ width: `${completionRate}%` }}
          />
        </div>

        <p className="text-xs text-zinc-500">
          {stats
            ? `${watched} of ${total} saved titles watched`
            : 'No statistics available'}
        </p>
      </div>
    </section>
  );
}