import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { MoviesService } from '../movies/movies.service.js';
import { MoviePersistenceService } from '../movies/movie-persistence.service.js';
import type { MovieQueryDto } from '../movies/dto/movie-query.dto.js';
import type { CreateVoteDto } from './dto/create-vote.dto.js';

@Injectable()
export class MatchingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rooms: RoomsService,
    private readonly movies: MoviesService,
    private readonly persistence: MoviePersistenceService,
  ) {}

  async feed(
    userId: string,
    roomId: string,
    dto: MovieQueryDto,
  ) {
    const room = await this.rooms.findOne(userId, roomId);

    if (room.status !== 'ACTIVE') {
      throw new ConflictException('Room is not active');
    }

    const catalog = await this.movies.popular(dto);

    const votes = await this.prisma.vote.findMany({
      where: {
        roomId,
        userId,
        movie: {
          mediaType: dto.type === 'movie' ? 'MOVIE' : 'TV',
        },
      },
      select: {
        movie: { select: { tmdbId: true } },
      },
    });

    const seen = new Set(
      votes.map((vote) => vote.movie.tmdbId),
    );

    return {
      ...catalog,
      results: catalog.results.filter(
        (movie) => !seen.has(movie.tmdbId),
      ),
    };
  }

  async vote(
    userId: string,
    roomId: string,
    dto: CreateVoteDto,
  ) {
    const room = await this.rooms.findOne(userId, roomId);

    if (room.status !== 'ACTIVE') {
      throw new ConflictException('Room is not active');
    }

    const movie = await this.persistence.ensureMovie(
      dto.tmdbId,
      dto.type,
    );

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id FROM "Room"
        WHERE id = ${roomId}
        FOR UPDATE
      `;

      const currentRoom = await tx.room.findUnique({
        where: { id: roomId },
      });

      if (!currentRoom) {
        throw new NotFoundException('Room not found');
      }

      if (currentRoom.status !== 'ACTIVE') {
        throw new ConflictException('Room is not active');
      }

      const member = await tx.roomMember.findUnique({
        where: {
          roomId_userId: { roomId, userId },
        },
      });

      if (!member) {
        throw new NotFoundException('Room not found');
      }

      const vote = await tx.vote.upsert({
        where: {
          roomId_userId_movieId: {
            roomId,
            userId,
            movieId: movie.id,
          },
        },
        create: {
          roomId,
          userId,
          movieId: movie.id,
          decision: dto.decision,
        },
        update: {
          decision: dto.decision,
        },
      });

      const totalMembers = await tx.roomMember.count({
        where: { roomId },
      });

      const likes = await tx.vote.count({
        where: {
          roomId,
          movieId: movie.id,
          decision: 'LIKE',
        },
      });

      const totalVotes = await tx.vote.count({
        where: {
          roomId,
          movieId: movie.id,
        },
      });

      const match =
        totalMembers >= 2 && likes === totalMembers
          ? await tx.match.create({
              data: {
                roomId,
                movieId: movie.id,
              },
              include: { movie: true },
            })
          : null;

      if (match) {
        await tx.room.update({
          where: { id: roomId },
          data: { status: 'MATCHED' },
        });
      }

      return {
        vote,
        progress: {
          totalMembers,
          totalVotes,
        },
        matched: match !== null,
        match,
      };
    });
  }

  async matches(userId: string, roomId: string) {
    await this.rooms.findOne(userId, roomId);

    return this.prisma.match.findMany({
      where: { roomId },
      include: { movie: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}