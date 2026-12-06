import { api } from './api-client';
import type {
  MediaType,
  MoviePage,
  MovieDetails,
  Genre,
} from '@/types/api';

export interface MovieFilters {
  type?: MediaType;
  page?: number;
  language?: string;
  query?: string;
  genres?: string;
  year?: number;
  minRating?: number;
  sortBy?: string;
}

function params(filters: MovieFilters = {}) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }

  return search.toString();
}

export const moviesApi = {
  popular(filters: MovieFilters = {}) {
    return api<MoviePage>(
      `/movies/popular?${params(filters)}`,
      { auth: false },
    );
  },

  trending(filters: MovieFilters = {}) {
    return api<MoviePage>(
      `/movies/trending?${params(filters)}`,
      { auth: false },
    );
  },

  topRated(filters: MovieFilters = {}) {
    return api<MoviePage>(
      `/movies/top-rated?${params(filters)}`,
      { auth: false },
    );
  },

  discover(filters: MovieFilters = {}) {
    return api<MoviePage>(
      `/movies/discover?${params(filters)}`,
      { auth: false },
    );
  },

  search(filters: MovieFilters) {
    return api<MoviePage>(
      `/movies/search?${params(filters)}`,
      { auth: false },
    );
  },

  genres(type: MediaType = 'movie') {
    return api<Genre[]>(
      `/movies/genres?type=${type}`,
      { auth: false },
    );
  },

  details(type: MediaType, id: number) {
    return api<MovieDetails>(
      `/movies/${type}/${id}`,
      { auth: false },
    );
  },
};