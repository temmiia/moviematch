'use client';

import Link from 'next/link';
import { motion } from 'motion/react';

import {
  Clapperboard,
  ArrowRight,
  Users,
  Crown,
} from 'lucide-react';

import { RoomStatusBadge } from './room-status-badge';
import type { Room } from '@/types/api';

export function RoomCard({
  room,
  userId,
}: {
  room: Room;
  userId?: string;
}) {
  return (
    <motion.article
      whileHover={{ y: -3 }}
      className="rounded-2xl border border-white/5 bg-zinc-900/70 p-6 transition hover:border-violet-500/30"
    >
      <div className="flex items-start gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
          <Clapperboard className="size-6" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-bold">
            {room.name || 'Movie night'}
          </h3>

          <p className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
            <Users className="size-3" />
            {room.members.length} participants
          </p>
        </div>

        <RoomStatusBadge status={room.status} />
      </div>

      <div className="mt-6 flex items-center justify-between">
        <div className="flex -space-x-2">
          {room.members.slice(0, 5).map((member, index) => (
            <div
              key={member.userId}
              title={member.user.username}
              className={`flex size-9 items-center justify-center rounded-full border-2 border-zinc-900 text-xs font-bold ${
                index % 2 === 0
                  ? 'bg-violet-600 text-white'
                  : 'bg-fuchsia-600 text-white'
              }`}
            >
              {member.user.username.charAt(0).toUpperCase()}
            </div>
          ))}

          {room.members.length > 5 && (
            <div className="flex size-9 items-center justify-center rounded-full border-2 border-zinc-900 bg-zinc-800 text-xs">
              +{room.members.length - 5}
            </div>
          )}
        </div>

        {room.hostId === userId && (
          <span className="flex items-center gap-1.5 text-xs text-amber-400">
            <Crown className="size-3.5" />
            Host
          </span>
        )}
      </div>

      {room.matches.length > 0 && (
        <div className="mt-5 rounded-xl bg-violet-500/10 p-3 text-sm text-violet-300">
          Matched: {room.matches[0].movie.title}
        </div>
      )}

      <Link
        href={`/rooms/${room.id}`}
        className="mt-6 flex items-center justify-between border-t border-white/5 pt-4 text-sm font-medium text-violet-400 hover:text-violet-300"
      >
        Open room
        <ArrowRight className="size-4" />
      </Link>
    </motion.article>
  );
}