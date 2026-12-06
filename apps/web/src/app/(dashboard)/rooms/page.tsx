'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import {
  Users,
  PlusCircle,
  LogIn,
  Loader2,
  Clapperboard,
  RefreshCw,
} from 'lucide-react';

import { toast } from 'sonner';

import { roomsApi } from '@/lib/rooms-api';
import { useAuthStore } from '@/stores/auth-store';
import { RoomCard } from '@/components/rooms/room-card';

export default function RoomsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const userId = useAuthStore(
    (state) => state.user?.id,
  );

  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  const rooms = useQuery({
    queryKey: ['rooms', userId],
    queryFn: () => roomsApi.list(),
    enabled: !!userId,
    refetchInterval: 10000,
  });

  const create = useMutation({
    mutationFn: () =>
      roomsApi.create(name.trim() || 'Movie Night'),

    onSuccess: (room) => {
      void queryClient.invalidateQueries({
        queryKey: ['rooms', userId],
      });

      toast.success('Room created');
      router.push(`/rooms/${room.id}`);
    },

    onError: (error) => toast.error(error.message),
  });

  const join = useMutation({
    mutationFn: () => roomsApi.join(code.trim().toUpperCase()),

    onSuccess: (room) => {
      void queryClient.invalidateQueries({
        queryKey: ['rooms', userId],
      });

      toast.success('Room joined');
      router.push(`/rooms/${room.id}`);
    },

    onError: (error) => toast.error(error.message),
  });

  const busy = create.isPending || join.isPending;

  const inputClass =
    'h-12 w-full rounded-xl border border-white/10 bg-black/20 px-4 text-sm outline-none focus:border-violet-500';

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-12">
      <header className="mb-10">
        <p className="mb-2 flex items-center gap-2 text-sm text-violet-400">
          <Users className="size-4" />
          Better together
        </p>

        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Movie Rooms
        </h1>

        <p className="mt-3 text-zinc-500">
          Find a movie everyone loves. Together.
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-2">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) create.mutate();
          }}
          className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/60 to-zinc-900 p-7"
        >
          <PlusCircle className="mb-5 size-9 text-violet-400" />

          <h2 className="text-2xl font-bold">Create a room</h2>

          <p className="mb-6 mt-2 text-sm text-zinc-400">
            Host your own movie night and invite friends.
          </p>

          <label htmlFor="room-name" className="text-sm text-zinc-300">
            Room name
          </label>

          <input
            id="room-name"
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
            placeholder="Friday Movie Night"
            className={`mt-2 ${inputClass}`}
          />

          <button
            disabled={busy}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50"
          >
            {create.isPending
              ? <Loader2 className="size-4 animate-spin" />
              : <PlusCircle className="size-4" />}

            Create room
          </button>
        </form>

        <form
          onSubmit={(event) => {
            event.preventDefault();

            if (!busy && /^[A-Z2-9]{6}$/.test(code)) {
              join.mutate();
            }
          }}
          className="rounded-3xl border border-white/10 bg-zinc-900/70 p-7"
        >
          <LogIn className="mb-5 size-9 text-violet-400" />

          <h2 className="text-2xl font-bold">Join friends</h2>

          <p className="mb-6 mt-2 text-sm text-zinc-400">
            Enter the invitation code shared by your friend.
          </p>

          <label htmlFor="room-code" className="text-sm text-zinc-300">
            Invitation code
          </label>

          <input
            id="room-code"
            value={code}
            autoComplete="off"
            maxLength={6}
            onChange={(event) =>
              setCode(
                event.target.value
                  .toUpperCase()
                  .replace(/[^A-Z2-9]/g, ''),
              )
            }
            placeholder="K7X9B2"
            className={`mt-2 tracking-[0.3em] ${inputClass}`}
          />

          <button
            disabled={busy || !/^[A-Z2-9]{6}$/.test(code)}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 text-sm font-semibold text-violet-300 hover:bg-violet-500/20 disabled:opacity-40"
          >
            {join.isPending
              ? <Loader2 className="size-4 animate-spin" />
              : <LogIn className="size-4" />}

            Join room
          </button>
        </form>
      </div>

      <section className="mt-12">
        <h2 className="mb-6 text-2xl font-bold">Your rooms</h2>

        {rooms.isPending ? (
          <div className="py-16 text-center">
            <Loader2 className="mx-auto size-8 animate-spin text-violet-400" />
          </div>
        ) : rooms.isError ? (
          <div className="rounded-2xl border border-white/10 p-10 text-center">
            <p className="text-zinc-400">Unable to load rooms.</p>

            <button
              onClick={() => void rooms.refetch()}
              className="mx-auto mt-4 flex items-center gap-2 text-violet-400"
            >
              <RefreshCw className="size-4" />
              Try again
            </button>
          </div>
        ) : !rooms.data?.length ? (
          <div className="rounded-3xl border border-dashed border-white/10 py-20 text-center">
            <Clapperboard className="mx-auto mb-4 size-12 text-zinc-600" />

            <h3 className="text-xl font-semibold">No rooms yet</h3>

            <p className="mt-2 text-sm text-zinc-500">
              Create a room or join your friends.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {rooms.data.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                userId={userId}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}