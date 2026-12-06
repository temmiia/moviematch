import { api } from './api-client';

import type {
  Decision,
  MediaType,
  MoviePage,
  Paginated,
  Swipe,
  SwipeStats,
} from '@/types/api';

export interface SwipeInput {
  tmdbId: number;
  type: MediaType;
  decision: Decision;
}

export const swipesApi = {
  feed(type: MediaType = 'movie', page = 1) {
    return api<MoviePage>(
      `/swipes/feed?type=${type}&page=${page}`,
    );
  },

  create(input: SwipeInput) {
    return api<Swipe>('/swipes', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  history(
    page = 1,
    limit = 20,
    decision?: Decision,
  ) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    if (decision) {
      params.set('decision', decision);
    }

    return api<Paginated<Swipe>>(
      `/swipes?${params}`,
    );
  },

  stats() {
    return api<SwipeStats>('/swipes/stats');
  },

  remove(id: string) {
    return api<{ success: boolean }>(
      `/swipes/${id}`,
      { method: 'DELETE' },
    );
  },
};