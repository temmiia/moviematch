import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { MoviesService } from './movies.service.js';
import type { MediaType } from './tmdb.types.js';

@Injectable()
export class MoviePersistenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly movies: MoviesService,
  ) {}

  async ensureMovie(tmdbId: number, type: MediaType) {
    const mediaType = type === 'movie' ? 'MOVIE' : 'TV';

    const existing = await this.prisma.movie.findUnique({
      where: {
        tmdbId_mediaType: {
          tmdbId,
          mediaType,
        },
      },
    });

    if (existing) {
      return existing;
    }

    const movie = await this.movies.details(type, tmdbId);

    if (!movie.title) {
      throw new NotFoundException('Movie not found');
    }

    const releaseDate = movie.releaseDate
      ? new Date(movie.releaseDate)
      : null;

    const data = {
      title: movie.title,
      overview: movie.overview,
      posterPath: movie.posterPath,
      backdropPath: movie.backdropPath,
      releaseDate:
        releaseDate && !Number.isNaN(releaseDate.getTime())
          ? releaseDate
          : null,
      voteAverage: movie.voteAverage,
      genreIds: movie.genreIds,
    };

    return this.prisma.movie.upsert({
      where: {
        tmdbId_mediaType: {
          tmdbId,
          mediaType,
        },
      },
      create: {
        tmdbId,
        mediaType,
        ...data,
      },
      update: data,
    });
  }
}