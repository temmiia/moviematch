'use client';

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/auth-store';
import { refreshSession } from '@/lib/api-client';

import type {
  Room,
  MatchEvent,
  VoteEvent,
} from '@/types/api';

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ??
  'http://localhost:4000';

export function useRoomSocket(
  roomId: string,
  enabled: boolean,
) {
  const queryClient = useQueryClient();

  const token = useAuthStore(
    (state) => state.accessToken,
  );

  const userId = useAuthStore(
    (state) => state.user?.id,
  );

  const [connection, setConnection] = useState<{
    token: string;
    roomId: string;
  } | null>(null);

  const [progress, setProgress] =
    useState<VoteEvent | null>(null);

  useEffect(() => {
    if (!enabled || !token || !userId) return;

    let disposed = false;

    const socket = io(`${WS_URL}/matching`, {
      auth: { token },
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 8,
      timeout: 5000,
    });

    socket.on('connect', async () => {
      try {
        const response = await socket
          .timeout(5000)
          .emitWithAck('room:subscribe', roomId);

        if (disposed || !socket.connected) return;

        if (response?.success) {
          setConnection({ token, roomId });

          void queryClient.invalidateQueries({
            queryKey: ['room', userId, roomId],
          });
        }
      } catch {
        if (!disposed) setConnection(null);
      }
    });

    socket.on('disconnect', (reason) => {
      if (disposed) return;

      setConnection(null);

      if (reason === 'io server disconnect') {
        void refreshSession().catch(() => { /* REST polling remains available */ });
      }
    });

    socket.on('connect_error', (error) => {
      if (disposed) return;

      setConnection(null);

      if (error.message === 'Unauthorized') {
        void refreshSession().catch(() => { /* REST polling remains available */ });
      }
    });

    socket.on('vote:updated', (event: VoteEvent) => {
      if (!disposed && event.roomId === roomId) {
        setProgress(event);
      }
    });

    socket.on('match:found', (event: MatchEvent) => {
      if (disposed || event.roomId !== roomId) return;

      queryClient.setQueryData<Room>(
        ['room', userId, roomId],
        (old) => old
          ? {
              ...old,
              status: 'MATCHED',
              matches: [
                event.match,
                ...old.matches.filter(
                  (match) => match.id !== event.match.id,
                ),
              ],
            }
          : old,
      );

      void queryClient.invalidateQueries({
        queryKey: ['room', userId, roomId],
      });

      void queryClient.invalidateQueries({
        queryKey: ['rooms', userId],
      });
    });

    socket.connect();

    return () => {
      disposed = true;
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [
    roomId,
    enabled,
    token,
    userId,
    queryClient,
  ]);

  return {
    connected:
      enabled &&
      connection?.token === token &&
      connection?.roomId === roomId,

    progress:
      progress?.roomId === roomId
        ? progress
        : null,
  };
}