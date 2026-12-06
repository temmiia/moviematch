'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import {
  ArrowLeft,
  Loader2,
  LogOut,
  Lock,
  Clapperboard,
} from 'lucide-react';

import { toast } from 'sonner';

import { roomsApi } from '@/lib/rooms-api';
import { useAuthStore } from '@/stores/auth-store';
import { useRoomSocket } from '@/hooks/use-room-socket';

import { RoomLobby } from '@/components/rooms/room-lobby';
import { RoomVoting } from '@/components/rooms/room-voting';
import { RoomStatusBadge } from '@/components/rooms/room-status-badge';
import { MatchCelebration } from '@/components/rooms/match-celebration';

function LoadingRoom() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <Loader2 className="size-8 animate-spin text-violet-400" />
    </div>
  );
}

function RoomContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const userId = useAuthStore((state) => state.user?.id);
  const roomId = params.id;

  const [confirmClose, setConfirmClose] = useState(false);

  const roomQuery = useQuery({
    queryKey: ['room', userId, roomId],
    queryFn: () => roomsApi.get(roomId),
    enabled: !!userId && !!roomId,

    refetchInterval: (query) => {
      const status = query.state.data?.status;

      return status === 'CLOSED'
        ? false
        : 2500;
    },
  });

  const room = roomQuery.data;

  const socket = useRoomSocket(
    roomId,
    room?.status === 'ACTIVE',
  );

  const start = useMutation({
    mutationFn: () => roomsApi.start(roomId),

    onSuccess: (updated) => {
      queryClient.setQueryData(
        ['room', userId, roomId],
        updated,
      );

      void queryClient.invalidateQueries({
        queryKey: ['rooms', userId],
      });

      toast.success('Movie night started');
    },

    onError: (error) => {
      toast.error(error.message);
      void roomQuery.refetch();
    },
  });

  const leave = useMutation({
    mutationFn: () => roomsApi.leave(roomId),

    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['rooms', userId],
      });

      router.replace('/rooms');
      toast.success('Room left');
    },

    onError: (error) => toast.error(error.message),
  });

  const close = useMutation({
    mutationFn: () => roomsApi.close(roomId),

    onSuccess: (updated) => {
      setConfirmClose(false);

      queryClient.setQueryData(
        ['room', userId, roomId],
        updated,
      );

      void queryClient.invalidateQueries({
        queryKey: ['rooms', userId],
      });

      toast.success('Room closed');
    },

    onError: (error) => toast.error(error.message),
  });

  if (roomQuery.isPending) {
    return <LoadingRoom />;
  }

  if (roomQuery.isError || !room) {
    return (
      <div className="p-12 text-center">
        <Lock className="mx-auto mb-5 size-10 text-zinc-600" />

        <h1 className="text-2xl font-bold">
          Room unavailable
        </h1>

        <p className="mt-3 text-zinc-500">
          This room may not exist, or you do not have access.
        </p>

        <button
          onClick={() => void roomQuery.refetch()}
          className="mt-6 mr-4 text-violet-400"
        >
          Try again
        </button>

        <Link href="/rooms" className="text-violet-400">
          Back to rooms
        </Link>
      </div>
    );
  }

  const isHost = room.hostId === userId;

  const busy =
    start.isPending ||
    leave.isPending ||
    close.isPending;

  const match = room.matches[0];

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-12">
      <Link
        href="/rooms"
        className="mb-7 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Back to rooms
      </Link>

      <header className="mb-8 flex flex-wrap items-center justify-between gap-5">
        <div>
          <div className="mb-3">
            <RoomStatusBadge status={room.status} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {room.name || 'Movie Night'}
          </h1>

          <p className="mt-2 text-sm text-zinc-500">
            Hosted by {room.host.username}
          </p>
        </div>

        {isHost && room.status !== 'CLOSED' ? (
          <button
            disabled={busy}
            onClick={() => setConfirmClose(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/20 px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10 disabled:opacity-40"
          >
            <Lock className="size-4" />
            Close room
          </button>
        ) : !isHost && room.status === 'WAITING' ? (
          <button
            disabled={busy}
            onClick={() => leave.mutate()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-zinc-400 hover:text-white"
          >
            <LogOut className="size-4" />
            Leave room
          </button>
        ) : null}
      </header>

      {room.status === 'WAITING' && (
        <RoomLobby
          room={room}
          isHost={isHost}
          busy={busy}
          onStart={() => start.mutate()}
        />
      )}

      {room.status === 'ACTIVE' && (
        <RoomVoting
          key={room.id}
          room={room}
          connected={socket.connected}
          progress={socket.progress}
        />
      )}

      {(room.status === 'MATCHED' || room.status === 'CLOSED') && match && (
        <MatchCelebration
          key={match.id}
          room={room}
          match={match}
        />
      )}

      {room.status === 'MATCHED' && !match && (
        <div className="rounded-2xl bg-zinc-900 p-10 text-center">
          <p>Match found. Loading your result...</p>

          <button
            className="mt-4 text-violet-400"
            onClick={() => void roomQuery.refetch()}
          >
            Refresh result
          </button>
        </div>
      )}

      {room.status === 'CLOSED' && !match && (
        <div className="rounded-3xl border border-white/5 bg-zinc-900/70 py-20 text-center">
          <Clapperboard className="mx-auto mb-5 size-12 text-zinc-600" />

          <h2 className="text-2xl font-bold">
            Movie night ended
          </h2>

          <p className="mt-3 text-zinc-500">
            This room is closed.
          </p>

          <Link
            href="/rooms"
            className="mt-6 inline-block rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold"
          >
            Explore your rooms
          </Link>
        </div>
      )}

      {confirmClose && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="close-room-title"
            className="w-full max-w-sm rounded-3xl border border-white/10 bg-zinc-900 p-7"
          >
            <Lock className="mb-4 size-8 text-rose-400" />

            <h2 id="close-room-title" className="text-xl font-bold">
              Close this room?
            </h2>

            <p className="mt-3 text-sm text-zinc-400">
              Participants will no longer be able to vote.
              Existing matches will be saved.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                disabled={close.isPending}
                onClick={() => setConfirmClose(false)}
                className="flex-1 rounded-xl border border-white/10 py-3 text-sm"
              >
                Cancel
              </button>

              <button
                disabled={close.isPending}
                onClick={() => close.mutate()}
                className="flex-1 rounded-xl bg-rose-600 py-3 text-sm font-semibold disabled:opacity-50"
              >
                {close.isPending ? 'Closing...' : 'Close room'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RoomPage() {
  return (
    <Suspense fallback={<LoadingRoom />}>
      <RoomContent />
    </Suspense>
  );
}