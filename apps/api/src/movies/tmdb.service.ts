import {
  Injectable,
  BadGatewayException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../redis/redis.service.js';
import type {
  MediaType,
  MovieCard,
  TmdbItem,
  TmdbPage,
} from './tmdb.types.js';

type Params = Record<
  string,
  string | number | boolean | undefined
>;

@Injectable()
export class TmdbService {
  private readonly baseUrl =
    'https://api.themoviedb.org/3';

  private readonly imageUrl =
    'https://image.tmdb.org/t/p';

  constructor(
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  async request<T>(
    path: string,
    params: Params = {},
    ttl = 900,
  ): Promise<T> {
    const token = this.config.get<string>(
      'TMDB_ACCESS_TOKEN',
    );

    if (!token) {
      throw new ServiceUnavailableException(
        'TMDB is not configured',
      );
    }

    const query = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        query.set(key, String(value));
      }
    }

    query.sort();

    const url = `${this.baseUrl}${path}?${query}`;
    const cacheKey = `moviematch:tmdb:${path}?${query}`;

    const cached = await this.redis.get<T>(cacheKey);

    if (cached !== null) {
      return cached;
    }

    let response: Response;

    try {
      response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new BadGatewayException(
        'TMDB is currently unavailable',
      );
    }

    if (response.status === 404) {
      throw new NotFoundException('Movie not found');
    }

    if (response.status === 429) {
      throw new ServiceUnavailableException(
        'TMDB rate limit reached',
      );
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `TMDB request failed (${response.status})`,
      );
    }

    const data = (await response.json()) as T;

    await this.redis.set(cacheKey, data, ttl);

    return data;
  }

  normalize(
    item: TmdbItem,
    type: MediaType,
  ): MovieCard {
    const releaseDate =
      item.release_date ||
      item.first_air_date ||
      null;

    return {
      tmdbId: item.id,
      mediaType: type,
      title: item.title ?? item.name ?? '',
      originalTitle:
        item.original_title ??
        item.original_name ??
        '',
      overview: item.overview ?? '',
      posterPath: item.poster_path ?? null,
      backdropPath: item.backdrop_path ?? null,
      posterUrl: item.poster_path
        ? `${this.imageUrl}/w500${item.poster_path}`
        : null,
      backdropUrl: item.backdrop_path
        ? `${this.imageUrl}/w1280${item.backdrop_path}`
        : null,
      releaseDate,
      year: releaseDate
        ? Number(releaseDate.slice(0, 4))
        : null,
      voteAverage: item.vote_average ?? 0,
      voteCount: item.vote_count ?? 0,
      popularity: item.popularity ?? 0,
      genreIds:
        item.genre_ids ??
        item.genres?.map((genre) => genre.id) ??
        [],
    };
  }

  async getPage(
    path: string,
    params: Params,
    type: MediaType,
    ttl = 900,
  ) {
    const data = await this.request<TmdbPage>(
      path,
      params,
      ttl,
    );

    return {
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results
        .filter((item) => item.adult !== true)
        .map((item) => this.normalize(item, type)),
    };
  }
}