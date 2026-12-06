import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { MoviePersistenceService } from '../movies/movie-persistence.service.js';
import type { CreateWatchlistDto } from './dto/create-watchlist.dto.js';
import type { UpdateWatchlistDto } from './dto/update-watchlist.dto.js';
import type { WatchlistQueryDto } from './dto/watchlist-query.dto.js';

@Injectable()
export class WatchlistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly moviePersistence: MoviePersistenceService,
  ) {}

  async create(userId: string, dto: CreateWatchlistDto) {
    const movie = await this.moviePersistence.ensureMovie(
      dto.tmdbId,
      dto.type,
    );

    return this.prisma.watchlist.upsert({
      where: {
        userId_movieId: {
          userId,
          movieId: movie.id,
        },
      },
      create: {
        userId,
        movieId: movie.id,
      },
      update: {},
      include: {
        movie: true,
      },
    });
  }

  async findAll(userId: string, dto: WatchlistQueryDto) {
    const where: Prisma.WatchlistWhereInput = {
      userId,
    };

    if (dto.status === 'watched') {
      where.watched = true;
    }

    if (dto.status === 'unwatched') {
      where.watched = false;
    }

    if (dto.type !== 'all') {
      where.movie = {
        mediaType: dto.type === 'movie' ? 'MOVIE' : 'TV',
      };
    }

    let orderBy: Prisma.WatchlistOrderByWithRelationInput[];

    switch (dto.sortBy) {
      case 'oldest':
        orderBy = [{ createdAt: 'asc' }, { id: 'asc' }];
        break;
      case 'rating':
        orderBy = [
          { movie: { voteAverage: 'desc' } },
          { id: 'asc' },
        ];
        break;
      default:
        orderBy = [{ createdAt: 'desc' }, { id: 'asc' }];
    }

    const [results, total] = await this.prisma.$transaction([
      this.prisma.watchlist.findMany({
        where,
        include: { movie: true },
        orderBy,
        skip: (dto.page - 1) * dto.limit,
        take: dto.limit,
      }),
      this.prisma.watchlist.count({ where }),
    ]);

    return {
      page: dto.page,
      limit: dto.limit,
      total,
      totalPages: Math.ceil(total / dto.limit),
      results,
    };
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateWatchlistDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.watchlist.updateMany({
        where: { id, userId },
        data: { watched: dto.watched },
      });

      if (result.count === 0) {
        throw new NotFoundException('Watchlist item not found');
      }

      return tx.watchlist.findUniqueOrThrow({
        where: { id },
        include: { movie: true },
      });
    });
  }

  async remove(userId: string, id: string) {
    const result = await this.prisma.watchlist.deleteMany({
      where: { id, userId },
    });

    if (result.count === 0) {
      throw new NotFoundException('Watchlist item not found');
    }

    return { success: true };
  }

  async stats(userId: string) {
    const groups = await this.prisma.watchlist.groupBy({
      by: ['watched'],
      where: { userId },
      _count: { _all: true },
    });

    const watched =
      groups.find((group) => group.watched)?._count._all ?? 0;

    const unwatched =
      groups.find((group) => !group.watched)?._count._all ?? 0;

    const total = watched + unwatched;

    return {
      total,
      watched,
      unwatched,
      completionRate:
        total > 0
          ? Math.round((watched / total) * 100)
          : 0,
    };
  }
}