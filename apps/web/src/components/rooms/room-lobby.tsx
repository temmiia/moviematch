'use client';

import {
  Copy,
  Crown,
  Users,
  Play,
  Loader2,
} from 'lucide-react';

import { toast } from 'sonner';
import type { Room } from '@/types/api';

export function RoomLobby({
  room,
  isHost,
  busy,
  onStart,
}: {
  room: Room;
  isHost: boolean;
  busy: boolean;
  onStart: () => void;
}) {
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(room.code);
      toast.success('Invitation code copied');
    } catch {
      toast.error('Copy failed. Select the code manually.');
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/70 to-zinc-900 p-8 text-center">
        <p className="text-xs font-semibold tracking-widest text-violet-300">
          INVITATION CODE
        </p>

        <p className="my-5 select-all text-4xl font-black tracking-[0.2em] sm:text-5xl">
          {room.code}
        </p>

        <button
          onClick={() => void copyCode()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm hover:bg-white/10"
        >
          <Copy className="size-4" />
          Copy code
        </button>

        <p className="mt-5 text-sm text-zinc-400">
          Share this code with your friends to invite them.
        </p>
      </div>

      <div className="rounded-3xl border border-white/5 bg-zinc-900/70 p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Users className="size-5 text-violet-400" />
            Participants
          </h2>

          <span className="text-sm text-zinc-500">
            {room.members.length} / 10
          </span>
        </div>

        <div className="space-y-3">
          {room.members.map((member) => (
            <div
              key={member.userId}
              className="flex items-center gap-4 rounded-xl bg-white/5 p-3"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-violet-600/20 font-bold text-violet-300">
                {member.user.username.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {member.user.username}
                </p>

                <p className="text-xs text-zinc-500">
                  {room.hostId === member.userId
                    ? 'Room host'
                    : 'Participant'}
                </p>
              </div>

              {room.hostId === member.userId && (
                <Crown className="size-5 text-amber-400" />
              )}
            </div>
          ))}
        </div>
      </div>

      {isHost ? (
        <button
          disabled={busy || room.members.length < 2}
          onClick={onStart}
          className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-violet-600 font-semibold hover:bg-violet-500 disabled:opacity-40"
        >
          {busy
            ? <Loader2 className="size-5 animate-spin" />
            : <Play className="size-5" />}

          Start movie night
        </button>
      ) : (
        <div className="flex items-center justify-center gap-3 rounded-xl bg-white/5 p-5 text-sm text-zinc-400">
          <Loader2 className="size-4 animate-spin text-violet-400" />
          Waiting for the host to start...
        </div>
      )}

      {isHost && room.members.length < 2 && (
        <p className="text-center text-sm text-zinc-500">
          Invite at least one friend to start voting.
        </p>
      )}
    </div>
  );
}