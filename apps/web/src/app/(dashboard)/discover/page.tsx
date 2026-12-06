'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Film,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  RefreshCw,
  X,
} from 'lucide-react';

import { moviesApi } from '@/lib/movies-api';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/stores/auth-store';
import { MovieCard } from '@/components/movies/movie-card';
import { MovieGridSkeleton } from '@/components/movies/movie-grid-skeleton';
import type { MediaType } from '@/types/api';

const selectClass =
  'h-11 rounded-xl border border-white/10 bg-zinc-900 px-4 text-sm text-zinc-300 outline-none focus:border-violet-500';

export default function DiscoverPage() {
  const user = useAuthStore((state) => state.user);

  const [search, setSearch] = useState('');
  const [type, setType] = useState<MediaType>('movie');
  const [genre, setGenre] = useState('');
  const [year, setYear] = useState('');
  const [rating, setRating] = useState('');
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [page, setPage] = useState(1);

  const query = useDebounce(search.trim(), 400);

  const genres = useQuery({
    queryKey: ['genres', type],
    queryFn: () => moviesApi.genres(type),
  });

  const movies = useQuery({
    queryKey: [
      'discover',
      type,
      query,
      query ? '' : genre,
      query ? '' : year,
      query ? '' : rating,
      query ? '' : sortBy,
      page,
    ],
    queryFn: () => {
      if (query) {
        return moviesApi.search({
          query,
          type,
          page,
        });
      }

      return moviesApi.discover({
        type,
        page,
        genres: genre || undefined,
        year: year ? Number(year) : undefined,
        minRating: rating ? Number(rating) : undefined,
        sortBy,
      });
    },
  });

  const results = movies.data?.results ?? [];
  const totalPages = Math.min(
    movies.data?.totalPages ?? 1,
    500,
  );

  function resetFilters() {
    setSearch('');
    setGenre('');
    setYear('');
    setRating('');
    setSortBy('popularity.desc');
    setPage(1);
  }

  function changePage(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="mx-auto max-w-[1800px] px-5 py-8 sm:px-8 lg:py-12">
      <div className="mb-8">
        <p className="mb-2 text-sm text-violet-400">
          Welcome back, {user?.username}
        </p>

        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Discover
        </h1>

        <p className="mt-3 text-zinc-500">
          Your next favorite movie is waiting.
        </p>
      </div>

      <div className="relative mb-6 max-w-2xl">
        <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-zinc-500" />

        <input
          value={search}
          maxLength={200}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search movies and TV shows..."
          aria-label="Search movies and TV shows"
          className="h-14 w-full rounded-2xl border border-white/10 bg-zinc-900 pl-12 pr-12 outline-none transition focus:border-violet-500"
        />

        {search && (
          <button
            aria-label="Clear search"
            onClick={() => {
              setSearch('');
              setPage(1);
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      <div className="mb-8 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-white/10 bg-zinc-900 p-1">
          {(['movie', 'tv'] as const).map((value) => (
            <button
              key={value}
              onClick={() => {
                setType(value);
                setGenre('');
                setPage(1);
              }}
              className={`rounded-lg px-5 py-2 text-sm font-medium transition ${
                type === value
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {value === 'movie' ? 'Movies' : 'TV Shows'}
            </button>
          ))}
        </div>

        {!query && (
          <>
            <SlidersHorizontal className="hidden size-4 text-zinc-500 sm:block" />

            <select
              aria-label="Genre"
              value={genre}
              onChange={(event) => {
                setGenre(event.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All genres</option>
              {genres.data?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Release year"
              value={year}
              onChange={(event) => {
                setYear(event.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All years</option>
              {Array.from({ length: 47 }, (_, i) => 2026 - i)
                .map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
            </select>

            <select
              aria-label="Minimum rating"
              value={rating}
              onChange={(event) => {
                setRating(event.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">Any rating</option>
              <option value="6">6+ rating</option>
              <option value="7">7+ rating</option>
              <option value="8">8+ rating</option>
              <option value="9">9+ rating</option>
            </select>

            <select
              aria-label="Sort movies"
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="popularity.desc">Popular</option>
              <option value="vote_average.desc">Top rated</option>
              <option value="vote_count.desc">Most voted</option>
            </select>

            <button
              onClick={resetFilters}
              className="text-sm text-zinc-500 hover:text-white"
            >
              Reset
            </button>
          </>
        )}
      </div>

      <div className="mb-6 flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-bold">
            {query ? `Results for "${query}"` : 'Explore the catalog'}
          </h2>

          {movies.data && (
            <p className="mt-2 text-sm text-zinc-500">
              {movies.data.totalResults.toLocaleString('en-US')} results
            </p>
          )}
        </div>
      </div>

      {movies.isPending ? (
        <MovieGridSkeleton />
      ) : movies.isError ? (
        <div className="rounded-2xl border border-white/10 p-12 text-center">
          <p className="text-zinc-400">
            Unable to load movies.
          </p>

          <button
            onClick={() => void movies.refetch()}
            className="mx-auto mt-5 flex items-center gap-2 text-violet-400"
          >
            <RefreshCw className="size-4" />
            Try again
          </button>
        </div>
      ) : results.length === 0 ? (
        <div className="py-24 text-center">
          <Film className="mx-auto mb-4 size-12 text-zinc-700" />
          <h3 className="text-xl font-semibold">No movies found</h3>
          <p className="mt-2 text-zinc-500">
            Try a different search or adjust your filters.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
            {results.map((movie) => (
              <MovieCard
                key={`${movie.mediaType}-${movie.tmdbId}`}
                movie={movie}
              />
            ))}
          </div>

          <div className="mt-12 flex items-center justify-center gap-5">
            <button
              disabled={page <= 1}
              onClick={() => changePage(page - 1)}
              className="rounded-xl border border-white/10 p-3 hover:bg-white/5 disabled:opacity-30"
              aria-label="Previous page"
            >
              <ChevronLeft className="size-5" />
            </button>

            <span className="text-sm text-zinc-400">
              Page {page} of {totalPages}
            </span>

            <button
              disabled={page >= totalPages}
              onClick={() => changePage(page + 1)}
              className="rounded-xl border border-white/10 p-3 hover:bg-white/5 disabled:opacity-30"
              aria-label="Next page"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </>
      )}

      <footer className="mt-16 border-t border-white/5 py-6 text-xs text-zinc-600">
        This product uses the TMDB API but is not
        endorsed or certified by TMDB.
      </footer>
    </div>
  );
}