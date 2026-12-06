import { api } from './api-client';

import type {
  MediaType,
  Paginated,
  WatchlistItem,
  WatchlistStats,
} from '@/types/api';

export interface WatchlistFilters {
  page?: number;
  limit?: number;
  status?: 'all' | 'watched' | 'unwatched';
  type?: 'all' | MediaType;
  sortBy?: 'newest' | 'oldest' | 'rating';
}

export const watchlistApi = {
  list(filters: WatchlistFilters = {}) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined) {
        params.set(key, String(value));
      }
    }

    return api<Paginated<WatchlistItem>>(
      `/watchlist?${params}`,
    );
  },

  add(tmdbId: number, type: MediaType) {
    return api<WatchlistItem>('/watchlist', {
      method: 'POST',
      body: JSON.stringify({ tmdbId, type }),
    });
  },

  update(id: string, watched: boolean) {
    return api<WatchlistItem>(`/watchlist/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ watched }),
    });
  },

  remove(id: string) {
    return api<{ success: boolean }>(
      `/watchlist/${id}`,
      { method: 'DELETE' },
    );
  },

  stats() {
    return api<WatchlistStats>('/watchlist/stats');
  },
};