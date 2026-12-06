import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  BadGatewayException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { TmdbService } from './tmdb.service.js';
import type { ConfigService } from '@nestjs/config';
import type { RedisService } from '../redis/redis.service.js';
import type { TmdbItem } from './tmdb.types.js';

describe('TmdbService', () => {
  const config = { get: vi.fn() };
  const redis = { get: vi.fn(), set: vi.fn() };
  const fetchMock = vi.fn();

  let service: TmdbService;

  beforeEach(() => {
    vi.resetAllMocks();

    config.get.mockReturnValue('test-tmdb-token');
    redis.get.mockResolvedValue(null);
    redis.set.mockResolvedValue(undefined);

    vi.stubGlobal('fetch', fetchMock);

    service = new TmdbService(
      config as unknown as ConfigService,
      redis as unknown as RedisService,
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mockResponse(data: unknown, status = 200) {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(data), { status }));
  }

  it('rejects requests without a configured token', async () => {
    config.get.mockReturnValue(undefined);

    await expect(service.request('/movie/popular')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns cached data without a network request', async () => {
    const cached = { results: [{ id: 1 }] };

    redis.get.mockResolvedValue(cached);

    await expect(
      service.request('/movie/popular', { page: 1 }),
    ).resolves.toEqual(cached);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(redis.set).not.toHaveBeenCalled();
  });

  it('fetches and caches data on a cache miss', async () => {
    const payload = { results: [{ id: 1 }] };

    mockResponse(payload);

    await expect(
      service.request('/movie/popular', { page: 1 }, 300),
    ).resolves.toEqual(payload);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.themoviedb.org/3/movie/popular?page=1',
      expect.objectContaining({
        headers: {
          Authorization: 'Bearer test-tmdb-token',
          Accept: 'application/json',
        },
        signal: expect.any(AbortSignal),
      }),
    );

    expect(redis.set).toHaveBeenCalledWith(
      'moviematch:tmdb:/movie/popular?page=1',
      payload,
      300,
    );
  });

  it('sorts cache parameters and excludes undefined values', async () => {
    redis.get.mockResolvedValue({});

    await service.request('/search/movie', {
      query: 'Star Wars',
      page: 1,
      include_adult: false,
      year: undefined,
    });

    expect(redis.get).toHaveBeenCalledWith(
      'moviematch:tmdb:/search/movie?include_adult=false&page=1&query=Star+Wars',
    );
  });

  it.each([
    [404, NotFoundException],
    [429, ServiceUnavailableException],
    [401, BadGatewayException],
    [500, BadGatewayException],
  ] as const)(
    'maps TMDB HTTP %s to the correct exception',
    async (status, exception) => {
      mockResponse({}, status);

      await expect(service.request('/movie/1')).rejects.toBeInstanceOf(
        exception,
      );

      expect(redis.set).not.toHaveBeenCalled();
    },
  );

  it('handles network failures', async () => {
    fetchMock.mockRejectedValue(new Error('Network failed'));

    await expect(service.request('/movie/popular')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('normalizes movie metadata and poster URLs', () => {
    const result = service.normalize(
      {
        id: 157336,
        title: 'Interstellar',
        original_title: 'Interstellar',
        release_date: '2014-11-07',
        poster_path: '/poster.jpg',
        backdrop_path: '/backdrop.jpg',
        vote_average: 8.5,
        genre_ids: [878, 12],
      } as TmdbItem,
      'movie',
    );

    expect(result).toMatchObject({
      tmdbId: 157336,
      mediaType: 'movie',
      title: 'Interstellar',
      year: 2014,
      voteAverage: 8.5,
      genreIds: [878, 12],
      posterUrl: 'https://image.tmdb.org/t/p/w500/poster.jpg',
      backdropUrl: 'https://image.tmdb.org/t/p/w1280/backdrop.jpg',
    });
  });

  it('normalizes TV-specific fields', () => {
    const result = service.normalize(
      {
        id: 1,
        name: 'Test Series',
        original_name: 'Original Series',
        first_air_date: '2025-03-01',
        genres: [{ id: 18, name: 'Drama' }],
      } as TmdbItem,
      'tv',
    );

    expect(result).toMatchObject({
      mediaType: 'tv',
      title: 'Test Series',
      originalTitle: 'Original Series',
      year: 2025,
      genreIds: [18],
    });
  });

  it('handles missing metadata safely', () => {
    const result = service.normalize({ id: 1 } as TmdbItem, 'movie');

    expect(result).toMatchObject({
      title: '',
      overview: '',
      posterUrl: null,
      backdropUrl: null,
      releaseDate: null,
      year: null,
      voteAverage: 0,
      voteCount: 0,
      popularity: 0,
      genreIds: [],
    });
  });

  it('normalizes pages and removes adult content', async () => {
    mockResponse({
      page: 1,
      total_pages: 2,
      total_results: 40,
      results: [
        { id: 1, title: 'Allowed movie', adult: false },
        { id: 2, title: 'Restricted movie', adult: true },
      ],
    });

    const result = await service.getPage(
      '/movie/popular',
      { page: 1 },
      'movie',
    );

    expect(result.page).toBe(1);
    expect(result.totalPages).toBe(2);
    expect(result.totalResults).toBe(40);
    expect(result.results).toHaveLength(1);
    expect(result.results[0].tmdbId).toBe(1);
  });
});
