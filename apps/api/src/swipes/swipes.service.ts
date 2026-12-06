import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { MoviesService } from '../movies/movies.service.js';
import { MoviePersistenceService } from '../movies/movie-persistence.service.js';
import type { MovieQueryDto } from '../movies/dto/movie-query.dto.js';
import type { CreateSwipeDto } from './dto/create-swipe.dto.js';
import type { SwipeQueryDto } from './dto/swipe-query.dto.js';

@Injectable()
export class SwipesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly movies: MoviesService,
    private readonly moviePersistence: MoviePersistenceService,
  ) {}

  async create(userId: string, dto: CreateSwipeDto) {
    const movie = await this.moviePersistence.ensureMovie(
      dto.tmdbId,
      dto.type,
    );

    return this.prisma.swipe.upsert({
      where: {
        userId_movieId: {
          userId,
          movieId: movie.id,
        },
      },
      create: {
        userId,
        movieId: movie.id,
        decision: dto.decision,
      },
      update: {
        decision: dto.decision,
      },
      include: {
        movie: true,
      },
    });
  }

  async history(userId: string, dto: SwipeQueryDto) {
    const where = {
      userId,
      decision: dto.decision,
    };

    const [results, total] = await this.prisma.$transaction([
      this.prisma.swipe.findMany({
        where,
        include: { movie: true },
        orderBy: { updatedAt: 'desc' },
        skip: (dto.page - 1) * dto.limit,
        take: dto.limit,
      }),
      this.prisma.swipe.count({ where }),
    ]);

    return {
      page: dto.page,
      limit: dto.limit,
      total,
      totalPages: Math.ceil(total / dto.limit),
      results,
    };
  }

  async feed(userId: string, dto: MovieQueryDto) {
    const catalog = await this.movies.popular(dto);

    const mediaType =
      dto.type === 'movie' ? 'MOVIE' : 'TV';

    const swipes = await this.prisma.swipe.findMany({
      where: {
        userId,
        movie: {
          mediaType,
          tmdbId: {
            in: catalog.results.map(
              (movie) => movie.tmdbId,
            ),
          },
        },
      },
      select: {
        movie: {
          select: { tmdbId: true },
        },
      },
    });

    const seen = new Set(
      swipes.map((swipe) => swipe.movie.tmdbId),
    );

    return {
      ...catalog,
      results: catalog.results.filter(
        (movie) => !seen.has(movie.tmdbId),
      ),
    };
  }

  async stats(userId: string) {
    const groups = await this.prisma.swipe.groupBy({
      by: ['decision'],
      where: { userId },
      _count: { _all: true },
    });

    const counts = {
      LIKE: 0,
      DISLIKE: 0,
      SKIP: 0,
    };

    for (const group of groups) {
      counts[group.decision] = group._count._all;
    }

    return {
      total: counts.LIKE + counts.DISLIKE + counts.SKIP,
      likes: counts.LIKE,
      dislikes: counts.DISLIKE,
      skipped: counts.SKIP,
    };
  }

  async remove(userId: string, swipeId: string) {
    const result = await this.prisma.swipe.deleteMany({
      where: {
        id: swipeId,
        userId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Swipe not found');
    }

    return { success: true };
  }
}