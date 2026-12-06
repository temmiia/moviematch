import { api } from './api-client';

import type {
  Room,
  Match,
  MediaType,
  MoviePage,
  Decision,
  VoteResponse,
} from '@/types/api';

export interface VoteInput {
  tmdbId: number;
  type: MediaType;
  decision: Decision;
}

export const roomsApi = {
  list() {
    return api<Room[]>('/rooms');
  },

  get(id: string) {
    return api<Room>(`/rooms/${id}`);
  },

  create(name: string) {
    return api<Room>('/rooms', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  join(code: string) {
    return api<Room>('/rooms/join', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },

  start(id: string) {
    return api<Room>(`/rooms/${id}/start`, {
      method: 'POST',
    });
  },

  close(id: string) {
    return api<Room>(`/rooms/${id}/close`, {
      method: 'POST',
    });
  },

  leave(id: string) {
    return api<{ success: boolean }>(
      `/rooms/${id}/leave`,
      { method: 'POST' },
    );
  },

  feed(
    id: string,
    type: MediaType = 'movie',
    page = 1,
  ) {
    return api<MoviePage>(
      `/rooms/${id}/feed?type=${type}&page=${page}`,
    );
  },

  vote(id: string, input: VoteInput) {
    return api<VoteResponse>(`/rooms/${id}/votes`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  matches(id: string) {
    return api<Match[]>(`/rooms/${id}/matches`);
  },
};