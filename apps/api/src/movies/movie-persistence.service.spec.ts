import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';

import { MoviePersistenceService } from './movie-persistence.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { MoviesService } from './movies.service.js';

const details = {
  title: 'Interstellar',
  overview: 'Space exploration',
  posterPath: '/poster.jpg',
  backdropPath: '/backdrop.jpg',
  releaseDate: '2014-11-07',
  voteAverage: 8.5,
  genreIds: [878],
};

describe('MoviePersistenceService', () => {
  const prisma = {
    movie: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  };

  const movies = { details: vi.fn() };

  let service: MoviePersistenceService;

  beforeEach(() => {
    vi.resetAllMocks();

    prisma.movie.findUnique.mockResolvedValue(null);
    prisma.movie.upsert.mockResolvedValue({
      id: 'movie-1',
      tmdbId: 157336,
    });

    movies.details.mockResolvedValue(details);

    service = new MoviePersistenceService(
      prisma as unknown as PrismaService,
      movies as unknown as MoviesService,
    );
  });

  it('reuses an existing movie without calling TMDB', async () => {
    const existing = { id: 'movie-1', tmdbId: 157336 };

    prisma.movie.findUnique.mockResolvedValue(existing);

    await expect(service.ensureMovie(157336, 'movie')).resolves.toEqual(
      existing,
    );

    expect(movies.details).not.toHaveBeenCalled();
    expect(prisma.movie.upsert).not.toHaveBeenCalled();
  });

  it.each([
    ['movie', 'MOVIE'],
    ['tv', 'TV'],
  ] as const)(
    'persists %s using the composite media key',
    async (type, mediaType) => {
      await service.ensureMovie(157336, type);

      const key = {
        tmdbId_mediaType: {
          tmdbId: 157336,
          mediaType,
        },
      };

      expect(prisma.movie.findUnique).toHaveBeenCalledWith({
        where: key,
      });

      expect(movies.details).toHaveBeenCalledWith(type, 157336);

      expect(prisma.movie.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: key,
          create: expect.objectContaining({
            tmdbId: 157336,
            mediaType,
            title: details.title,
          }),
        }),
      );
    },
  );

  it('converts valid release dates to Date objects', async () => {
    await service.ensureMovie(157336, 'movie');

    expect(prisma.movie.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          releaseDate: new Date('2014-11-07'),
        }),
      }),
    );
  });

  it.each([null, '', 'invalid-date'])(
    'stores null for an invalid release date: %s',
    async (releaseDate) => {
      movies.details.mockResolvedValue({
        ...details,
        releaseDate,
      });

      await service.ensureMovie(157336, 'movie');

      expect(prisma.movie.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            releaseDate: null,
          }),
          update: expect.objectContaining({
            releaseDate: null,
          }),
        }),
      );
    },
  );

  it('rejects movies without a title', async () => {
    movies.details.mockResolvedValue({
      ...details,
      title: '',
    });

    await expect(service.ensureMovie(157336, 'movie')).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(prisma.movie.upsert).not.toHaveBeenCalled();
  });

  it('propagates external catalog failures', async () => {
    movies.details.mockRejectedValue(new Error('TMDB unavailable'));

    await expect(service.ensureMovie(157336, 'movie')).rejects.toThrow(
      'TMDB unavailable',
    );

    expect(prisma.movie.upsert).not.toHaveBeenCalled();
  });
});
