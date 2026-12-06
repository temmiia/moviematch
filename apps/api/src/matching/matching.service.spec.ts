import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConflictException, NotFoundException } from '@nestjs/common';

import { MatchingService } from './matching.service.js';

import type { PrismaService } from '../prisma/prisma.service.js';
import type { RoomsService } from '../rooms/rooms.service.js';
import type { MoviesService } from '../movies/movies.service.js';
import type { MoviePersistenceService } from '../movies/movie-persistence.service.js';
import type { MovieQueryDto } from '../movies/dto/movie-query.dto.js';
import type { CreateVoteDto } from './dto/create-vote.dto.js';

const USER_ID = 'user-1';
const ROOM_ID = 'room-1';
const MOVIE_ID = 'movie-1';
const TMDB_ID = 157336;

const movie = {
  id: MOVIE_ID,
  tmdbId: TMDB_ID,
  title: 'Interstellar',
  mediaType: 'MOVIE',
};

const room = {
  id: ROOM_ID,
  status: 'ACTIVE',
};

const voteDto = {
  tmdbId: TMDB_ID,
  type: 'movie',
  decision: 'LIKE',
} satisfies CreateVoteDto;

describe('MatchingService', () => {
  const tx = {
    $queryRaw: vi.fn(),

    room: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },

    roomMember: {
      findUnique: vi.fn(),
      count: vi.fn(),
    },

    vote: {
      upsert: vi.fn(),
      count: vi.fn(),
    },

    match: {
      create: vi.fn(),
    },
  };

  const prisma = {
    $transaction: vi.fn(),

    vote: {
      findMany: vi.fn(),
    },

    match: {
      findMany: vi.fn(),
    },
  };

  const rooms = {
    findOne: vi.fn(),
  };

  const movies = {
    popular: vi.fn(),
  };

  const persistence = {
    ensureMovie: vi.fn(),
  };

  let service: MatchingService;

  beforeEach(() => {
    vi.resetAllMocks();

    prisma.$transaction.mockImplementation(
      async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
    );

    rooms.findOne.mockResolvedValue(room);
    persistence.ensureMovie.mockResolvedValue(movie);

    tx.$queryRaw.mockResolvedValue([{ id: ROOM_ID }]);

    tx.room.findUnique.mockResolvedValue(room);

    tx.roomMember.findUnique.mockResolvedValue({
      roomId: ROOM_ID,
      userId: USER_ID,
    });

    tx.roomMember.count.mockResolvedValue(2);

    tx.vote.upsert.mockResolvedValue({
      id: 'vote-1',
      userId: USER_ID,
      roomId: ROOM_ID,
      movieId: MOVIE_ID,
      decision: 'LIKE',
    });

    tx.vote.count.mockImplementation(
      async (args: { where: { decision?: string } }) =>
        args.where.decision === 'LIKE' ? 1 : 2,
    );

    tx.match.create.mockResolvedValue({
      id: 'match-1',
      roomId: ROOM_ID,
      movieId: MOVIE_ID,
      movie,
    });

    service = new MatchingService(
      prisma as unknown as PrismaService,
      rooms as unknown as RoomsService,
      movies as unknown as MoviesService,
      persistence as unknown as MoviePersistenceService,
    );
  });

  describe('feed', () => {
    const query = {
      type: 'movie',
      page: 1,
      language: 'en-US',
    } as MovieQueryDto;

    it('filters movies already voted on', async () => {
      movies.popular.mockResolvedValue({
        page: 1,
        totalPages: 5,
        totalResults: 100,
        results: [{ tmdbId: TMDB_ID }, { tmdbId: 27205 }],
      });

      prisma.vote.findMany.mockResolvedValue([{ movie: { tmdbId: TMDB_ID } }]);

      const result = await service.feed(USER_ID, ROOM_ID, query);

      expect(result.results).toEqual([{ tmdbId: 27205 }]);

      expect(result.totalPages).toBe(5);

      expect(prisma.vote.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            roomId: ROOM_ID,
            userId: USER_ID,
            movie: { mediaType: 'MOVIE' },
          },
        }),
      );
    });

    it('rejects feed access in a waiting room', async () => {
      rooms.findOne.mockResolvedValue({
        ...room,
        status: 'WAITING',
      });

      await expect(
        service.feed(USER_ID, ROOM_ID, query),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(movies.popular).not.toHaveBeenCalled();
    });

    it('rejects access for a non-member', async () => {
      rooms.findOne.mockRejectedValue(new NotFoundException());

      await expect(
        service.feed(USER_ID, ROOM_ID, query),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('vote', () => {
    it('creates a match when all members like the movie', async () => {
      tx.vote.count.mockResolvedValue(2);

      const result = await service.vote(USER_ID, ROOM_ID, voteDto);

      expect(result.matched).toBe(true);
      expect(result.match).not.toBeNull();

      expect(result.progress).toEqual({
        totalMembers: 2,
        totalVotes: 2,
      });

      expect(tx.match.create).toHaveBeenCalledWith({
        data: {
          roomId: ROOM_ID,
          movieId: MOVIE_ID,
        },
        include: { movie: true },
      });

      expect(tx.room.update).toHaveBeenCalledWith({
        where: { id: ROOM_ID },
        data: { status: 'MATCHED' },
      });
    });

    it('does not match when only one member likes the movie', async () => {
      const result = await service.vote(USER_ID, ROOM_ID, voteDto);

      expect(result.matched).toBe(false);
      expect(result.match).toBeNull();

      expect(tx.match.create).not.toHaveBeenCalled();
      expect(tx.room.update).not.toHaveBeenCalled();
    });

    it.each([
      { decision: 'LIKE', likes: 1, totalVotes: 1 },
      { decision: 'DISLIKE', likes: 0, totalVotes: 2 },
      { decision: 'SKIP', likes: 1, totalVotes: 2 },
    ] as const)(
      'does not match with $decision and $likes likes',
      async ({ decision, likes, totalVotes }) => {
        tx.vote.count.mockImplementation(
          async (args: { where: { decision?: string } }) =>
            args.where.decision === 'LIKE' ? likes : totalVotes,
        );

        const result = await service.vote(USER_ID, ROOM_ID, {
          ...voteDto,
          decision,
        });

        expect(result.matched).toBe(false);
        expect(tx.match.create).not.toHaveBeenCalled();

        expect(tx.vote.upsert).toHaveBeenCalledWith(
          expect.objectContaining({
            create: expect.objectContaining({
              decision,
            }),
            update: { decision },
          }),
        );
      },
    );

    it('requires at least two members for a match', async () => {
      tx.roomMember.count.mockResolvedValue(1);
      tx.vote.count.mockResolvedValue(1);

      const result = await service.vote(USER_ID, ROOM_ID, voteDto);

      expect(result.matched).toBe(false);
      expect(tx.match.create).not.toHaveBeenCalled();
    });

    it.each(['WAITING', 'MATCHED', 'CLOSED'])(
      'rejects votes in a %s room',
      async (status) => {
        rooms.findOne.mockResolvedValue({
          ...room,
          status,
        });

        await expect(
          service.vote(USER_ID, ROOM_ID, voteDto),
        ).rejects.toBeInstanceOf(ConflictException);

        expect(prisma.$transaction).not.toHaveBeenCalled();
      },
    );

    it('rechecks room status inside the transaction', async () => {
      tx.room.findUnique.mockResolvedValue({
        ...room,
        status: 'CLOSED',
      });

      await expect(
        service.vote(USER_ID, ROOM_ID, voteDto),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.vote.upsert).not.toHaveBeenCalled();
    });

    it('rejects voting when the room no longer exists', async () => {
      tx.room.findUnique.mockResolvedValue(null);

      await expect(
        service.vote(USER_ID, ROOM_ID, voteDto),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(tx.vote.upsert).not.toHaveBeenCalled();
    });

    it('rechecks room membership inside the transaction', async () => {
      tx.roomMember.findUnique.mockResolvedValue(null);

      await expect(
        service.vote(USER_ID, ROOM_ID, voteDto),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(tx.vote.upsert).not.toHaveBeenCalled();
    });

    it('requests a room lock before reading its state', async () => {
      await service.vote(USER_ID, ROOM_ID, voteDto);

      expect(tx.$queryRaw).toHaveBeenCalledTimes(1);

      expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        tx.room.findUnique.mock.invocationCallOrder[0],
      );
    });

    it('persists votes using the composite unique key', async () => {
      await service.vote(USER_ID, ROOM_ID, voteDto);

      expect(tx.vote.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            roomId_userId_movieId: {
              roomId: ROOM_ID,
              userId: USER_ID,
              movieId: MOVIE_ID,
            },
          },
        }),
      );
    });
  });

  describe('matches', () => {
    it('returns room matches ordered by creation date', async () => {
      const matches = [{ id: 'match-1', movie }];

      prisma.match.findMany.mockResolvedValue(matches);

      await expect(service.matches(USER_ID, ROOM_ID)).resolves.toEqual(matches);

      expect(prisma.match.findMany).toHaveBeenCalledWith({
        where: { roomId: ROOM_ID },
        include: { movie: true },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('does not expose matches to non-members', async () => {
      rooms.findOne.mockRejectedValue(new NotFoundException());

      await expect(service.matches(USER_ID, ROOM_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(prisma.match.findMany).not.toHaveBeenCalled();
    });
  });
});
