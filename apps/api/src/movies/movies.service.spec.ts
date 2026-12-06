import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MoviesService } from './movies.service.js';
import type { TmdbService } from './tmdb.service.js';

import type {
  MovieQueryDto,
  SearchQueryDto,
  DiscoverQueryDto,
} from './dto/movie-query.dto.js';

const query = {
  type: 'movie',
  page: 1,
  language: 'en-US',
} satisfies MovieQueryDto;

describe('MoviesService', () => {
  const tmdb = {
    getPage: vi.fn(),
    request: vi.fn(),
    normalize: vi.fn(),
  };

  let service: MoviesService;

  beforeEach(() => {
    vi.resetAllMocks();

    service = new MoviesService(tmdb as unknown as TmdbService);
  });

  it.each([
    ['trending', '/trending/movie/week'],
    ['popular', '/movie/popular'],
    ['topRated', '/movie/top_rated'],
  ] as const)('requests the correct %s endpoint', async (method, path) => {
    await service[method](query);

    expect(tmdb.getPage).toHaveBeenCalledWith(
      path,
      { page: 1, language: 'en-US' },
      'movie',
    );
  });

  it('searches movies with adult content disabled', async () => {
    await service.search({
      ...query,
      query: 'Interstellar',
    } as SearchQueryDto);

    expect(tmdb.getPage).toHaveBeenCalledWith(
      '/search/movie',
      {
        query: 'Interstellar',
        page: 1,
        language: 'en-US',
        include_adult: false,
      },
      'movie',
      300,
    );
  });

  it('applies movie discovery filters', async () => {
    await service.discover({
      ...query,
      genres: '28',
      year: 2025,
      minRating: 7,
      sortBy: 'vote_average.desc',
    } as DiscoverQueryDto);

    expect(tmdb.getPage).toHaveBeenCalledWith(
      '/discover/movie',
      expect.objectContaining({
        with_genres: '28',
        'vote_average.gte': 7,
        'vote_count.gte': 50,
        primary_release_year: 2025,
        first_air_date_year: undefined,
        include_adult: false,
      }),
      'movie',
    );
  });

  it('uses the TV release year filter', async () => {
    await service.discover({
      ...query,
      type: 'tv',
      year: 2025,
      sortBy: 'popularity.desc',
    } as DiscoverQueryDto);

    expect(tmdb.getPage).toHaveBeenCalledWith(
      '/discover/tv',
      expect.objectContaining({
        primary_release_year: undefined,
        first_air_date_year: 2025,
        'vote_count.gte': undefined,
      }),
      'tv',
    );
  });

  it('applies a minimum vote count when sorting by rating', async () => {
    await service.discover({
      ...query,
      sortBy: 'vote_average.desc',
    } as DiscoverQueryDto);

    expect(tmdb.getPage).toHaveBeenCalledWith(
      '/discover/movie',
      expect.objectContaining({
        'vote_count.gte': 50,
      }),
      'movie',
    );
  });

  it('returns genres with a 24-hour cache TTL', async () => {
    const genres = [{ id: 28, name: 'Action' }];

    tmdb.request.mockResolvedValue({ genres });

    await expect(service.genres(query)).resolves.toEqual(genres);

    expect(tmdb.request).toHaveBeenCalledWith(
      '/genre/movie/list',
      { language: 'en-US' },
      86400,
    );
  });

  it('returns extended movie details', async () => {
    tmdb.request.mockResolvedValue({
      id: 157336,
      runtime: 169,
      genres: [{ id: 878, name: 'Science Fiction' }],
      tagline: 'Go further',
      status: 'Released',
    });

    tmdb.normalize.mockReturnValue({
      tmdbId: 157336,
      title: 'Interstellar',
    });

    const result = await service.details('movie', 157336);

    expect(result).toMatchObject({
      tmdbId: 157336,
      title: 'Interstellar',
      runtime: 169,
      seasons: null,
      tagline: 'Go further',
      status: 'Released',
    });

    expect(tmdb.request).toHaveBeenCalledWith(
      '/movie/157336',
      { language: 'en-US' },
      86400,
    );
  });

  it('provides safe defaults for missing movie details', async () => {
    tmdb.request.mockResolvedValue({ id: 1 });
    tmdb.normalize.mockReturnValue({ tmdbId: 1 });

    expect(await service.details('tv', 1)).toMatchObject({
      genres: [],
      runtime: null,
      seasons: null,
      tagline: '',
      status: '',
    });
  });
});
