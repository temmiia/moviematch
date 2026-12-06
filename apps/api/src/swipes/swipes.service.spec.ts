import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';

import { SwipesService } from './swipes.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { MoviesService } from '../movies/movies.service.js';
import type { MoviePersistenceService } from '../movies/movie-persistence.service.js';
import type { MovieQueryDto } from '../movies/dto/movie-query.dto.js';
import type { SwipeQueryDto } from './dto/swipe-query.dto.js';

const userId = 'user-1';
const movie = { id: 'movie-1', tmdbId: 157336 };
const swipe = { id: 'swipe-1', userId, movieId: movie.id };

describe('SwipesService', () => {
  const prisma = {
    $transaction: vi.fn(),
    swipe: {
      upsert: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  const movies = { popular: vi.fn() };
  const persistence = { ensureMovie: vi.fn() };

  let service: SwipesService;

  beforeEach(() => {
    vi.resetAllMocks();

    persistence.ensureMovie.mockResolvedValue(movie);
    prisma.swipe.upsert.mockResolvedValue(swipe);
    prisma.swipe.findMany.mockResolvedValue([swipe]);
    prisma.swipe.count.mockResolvedValue(1);
    prisma.swipe.deleteMany.mockResolvedValue({ count: 1 });

    prisma.$transaction.mockImplementation((queries: Promise<unknown>[]) =>
      Promise.all(queries),
    );

    service = new SwipesService(
      prisma as unknown as PrismaService,
      movies as unknown as MoviesService,
      persistence as unknown as MoviePersistenceService,
    );
  });

  it.each(['LIKE', 'DISLIKE', 'SKIP'] as const)(
    'persists a %s decision without duplicate swipes',
    async (decision) => {
      await service.create(userId, {
        tmdbId: movie.tmdbId,
        type: 'movie',
        decision,
      });

      expect(persistence.ensureMovie).toHaveBeenCalledWith(
        movie.tmdbId,
        'movie',
      );

      expect(prisma.swipe.upsert).toHaveBeenCalledWith({
        where: {
          userId_movieId: { userId, movieId: movie.id },
        },
        create: { userId, movieId: movie.id, decision },
        update: { decision },
        include: { movie: true },
      });
    },
  );

  it('returns paginated and filtered history', async () => {
    prisma.swipe.count.mockResolvedValue(25);

    const result = await service.history(userId, {
      page: 2,
      limit: 10,
      decision: 'LIKE',
    } as SwipeQueryDto);

    expect(result).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
      results: [swipe],
    });

    expect(prisma.swipe.findMany).toHaveBeenCalledWith({
      where: { userId, decision: 'LIKE' },
      include: { movie: true },
      orderBy: { updatedAt: 'desc' },
      skip: 10,
      take: 10,
    });
  });

  it.each([
    ['movie', 'MOVIE'],
    ['tv', 'TV'],
  ] as const)(
    'excludes previously swiped %s titles',
    async (type, mediaType) => {
      movies.popular.mockResolvedValue({
        page: 1,
        totalPages: 5,
        totalResults: 100,
        results: [{ tmdbId: 157336 }, { tmdbId: 27205 }],
      });

      prisma.swipe.findMany.mockResolvedValue([{ movie: { tmdbId: 157336 } }]);

      const result = await service.feed(userId, {
        type,
        page: 1,
        language: 'en-US',
      } as MovieQueryDto);

      expect(result.results).toEqual([{ tmdbId: 27205 }]);
      expect(result.totalPages).toBe(5);

      expect(prisma.swipe.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId,
            movie: {
              mediaType,
              tmdbId: { in: [157336, 27205] },
            },
          },
        }),
      );
    },
  );

  it('aggregates all swipe decisions', async () => {
    prisma.swipe.groupBy.mockResolvedValue([
      { decision: 'LIKE', _count: { _all: 5 } },
      { decision: 'DISLIKE', _count: { _all: 3 } },
      { decision: 'SKIP', _count: { _all: 2 } },
    ]);

    await expect(service.stats(userId)).resolves.toEqual({
      total: 10,
      likes: 5,
      dislikes: 3,
      skipped: 2,
    });
  });

  it('returns zero statistics for a new user', async () => {
    prisma.swipe.groupBy.mockResolvedValue([]);

    await expect(service.stats(userId)).resolves.toEqual({
      total: 0,
      likes: 0,
      dislikes: 0,
      skipped: 0,
    });
  });

  it('removes a swipe belonging to the current user', async () => {
    await expect(service.remove(userId, swipe.id)).resolves.toEqual({
      success: true,
    });

    expect(prisma.swipe.deleteMany).toHaveBeenCalledWith({
      where: { id: swipe.id, userId },
    });
  });

  it('rejects removal of missing or unauthorized swipes', async () => {
    prisma.swipe.deleteMany.mockResolvedValue({ count: 0 });

    await expect(service.remove(userId, 'unknown')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
