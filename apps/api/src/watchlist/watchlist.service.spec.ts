import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';

import { WatchlistService } from './watchlist.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { MoviePersistenceService } from '../movies/movie-persistence.service.js';
import type { WatchlistQueryDto } from './dto/watchlist-query.dto.js';

const userId = 'user-1';
const movie = { id: 'movie-1', tmdbId: 157336 };
const item = {
  id: 'watchlist-1',
  userId,
  movieId: movie.id,
  watched: false,
};

const query = {
  page: 1,
  limit: 10,
  status: 'all',
  type: 'all',
  sortBy: 'newest',
} satisfies WatchlistQueryDto;

describe('WatchlistService', () => {
  const watchlist = {
    upsert: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    updateMany: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    deleteMany: vi.fn(),
    groupBy: vi.fn(),
  };

  const tx = { watchlist };
  const prisma = { watchlist, $transaction: vi.fn() };
  const persistence = { ensureMovie: vi.fn() };

  let service: WatchlistService;

  beforeEach(() => {
    vi.resetAllMocks();

    persistence.ensureMovie.mockResolvedValue(movie);
    watchlist.upsert.mockResolvedValue(item);
    watchlist.findMany.mockResolvedValue([item]);
    watchlist.count.mockResolvedValue(1);
    watchlist.updateMany.mockResolvedValue({ count: 1 });
    watchlist.deleteMany.mockResolvedValue({ count: 1 });

    watchlist.findUniqueOrThrow.mockResolvedValue({
      ...item,
      watched: true,
    });

    prisma.$transaction.mockImplementation(
      async (
        operation:
          Promise<unknown>[] | ((client: typeof tx) => Promise<unknown>),
      ) =>
        typeof operation === 'function'
          ? operation(tx)
          : Promise.all(operation),
    );

    service = new WatchlistService(
      prisma as unknown as PrismaService,
      persistence as unknown as MoviePersistenceService,
    );
  });

  it('adds a movie without resetting an existing watched status', async () => {
    await service.create(userId, {
      tmdbId: movie.tmdbId,
      type: 'movie',
    });

    expect(watchlist.upsert).toHaveBeenCalledWith({
      where: {
        userId_movieId: { userId, movieId: movie.id },
      },
      create: { userId, movieId: movie.id },
      update: {},
      include: { movie: true },
    });
  });

  it('returns paginated watchlist results', async () => {
    watchlist.count.mockResolvedValue(24);

    const result = await service.findAll(userId, {
      ...query,
      page: 2,
    });

    expect(result.totalPages).toBe(3);
    expect(result.total).toBe(24);
    expect(result.results).toEqual([item]);

    expect(watchlist.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId },
        skip: 10,
        take: 10,
      }),
    );
  });

  it.each([
    ['watched', true],
    ['unwatched', false],
  ] as const)('filters %s titles', async (status, watched) => {
    await service.findAll(userId, { ...query, status });

    expect(watchlist.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId, watched },
      }),
    );
  });

  it.each([
    ['movie', 'MOVIE'],
    ['tv', 'TV'],
  ] as const)('filters %s media type', async (type, mediaType) => {
    await service.findAll(userId, { ...query, type });

    expect(watchlist.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId, movie: { mediaType } },
      }),
    );
  });

  it.each([
    ['newest', [{ createdAt: 'desc' }, { id: 'asc' }]],
    ['oldest', [{ createdAt: 'asc' }, { id: 'asc' }]],
    ['rating', [{ movie: { voteAverage: 'desc' } }, { id: 'asc' }]],
  ] as const)('sorts by %s with stable ordering', async (sortBy, orderBy) => {
    await service.findAll(userId, { ...query, sortBy });

    expect(watchlist.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy }),
    );
  });

  it('updates the watched status of an owned item', async () => {
    const result = await service.update(userId, item.id, {
      watched: true,
    });

    expect(result.watched).toBe(true);

    expect(watchlist.updateMany).toHaveBeenCalledWith({
      where: { id: item.id, userId },
      data: { watched: true },
    });
  });

  it('rejects unauthorized updates', async () => {
    watchlist.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.update(userId, 'unknown', { watched: true }),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(watchlist.findUniqueOrThrow).not.toHaveBeenCalled();
  });

  it('removes an owned item', async () => {
    await expect(service.remove(userId, item.id)).resolves.toEqual({
      success: true,
    });

    expect(watchlist.deleteMany).toHaveBeenCalledWith({
      where: { id: item.id, userId },
    });
  });

  it('rejects unauthorized removal', async () => {
    watchlist.deleteMany.mockResolvedValue({ count: 0 });

    await expect(service.remove(userId, 'unknown')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('calculates and rounds completion percentage', async () => {
    watchlist.groupBy.mockResolvedValue([
      { watched: true, _count: { _all: 2 } },
      { watched: false, _count: { _all: 1 } },
    ]);

    await expect(service.stats(userId)).resolves.toEqual({
      total: 3,
      watched: 2,
      unwatched: 1,
      completionRate: 67,
    });
  });

  it('returns zero statistics for an empty watchlist', async () => {
    watchlist.groupBy.mockResolvedValue([]);

    await expect(service.stats(userId)).resolves.toEqual({
      total: 0,
      watched: 0,
      unwatched: 0,
      completionRate: 0,
    });
  });

  it('returns 100 percent for a completed watchlist', async () => {
    watchlist.groupBy.mockResolvedValue([
      { watched: true, _count: { _all: 5 } },
    ]);

    expect((await service.stats(userId)).completionRate).toBe(100);
  });
});
