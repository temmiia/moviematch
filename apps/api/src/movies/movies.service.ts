import { Injectable } from '@nestjs/common';
import { TmdbService } from './tmdb.service.js';
import type {
  MovieQueryDto,
  SearchQueryDto,
  DiscoverQueryDto,
} from './dto/movie-query.dto.js';
import type {
  MediaType,
  TmdbItem,
} from './tmdb.types.js';

@Injectable()
export class MoviesService {
  constructor(private readonly tmdb: TmdbService) {}

  trending(dto: MovieQueryDto) {
    return this.tmdb.getPage(
      `/trending/${dto.type}/week`,
      {
        page: dto.page,
        language: dto.language,
      },
      dto.type,
    );
  }

  popular(dto: MovieQueryDto) {
    return this.tmdb.getPage(
      `/${dto.type}/popular`,
      {
        page: dto.page,
        language: dto.language,
      },
      dto.type,
    );
  }

  topRated(dto: MovieQueryDto) {
    return this.tmdb.getPage(
      `/${dto.type}/top_rated`,
      {
        page: dto.page,
        language: dto.language,
      },
      dto.type,
    );
  }

  search(dto: SearchQueryDto) {
    return this.tmdb.getPage(
      `/search/${dto.type}`,
      {
        query: dto.query,
        page: dto.page,
        language: dto.language,
        include_adult: false,
      },
      dto.type,
      300,
    );
  }

  discover(dto: DiscoverQueryDto) {
    return this.tmdb.getPage(
      `/discover/${dto.type}`,
      {
        page: dto.page,
        language: dto.language,
        include_adult: false,
        sort_by: dto.sortBy,
        with_genres: dto.genres,
        'vote_average.gte': dto.minRating,
        'vote_count.gte':
          dto.minRating !== undefined ||
          dto.sortBy === 'vote_average.desc'
            ? 50
            : undefined,
        primary_release_year:
          dto.type === 'movie'
            ? dto.year
            : undefined,
        first_air_date_year:
          dto.type === 'tv'
            ? dto.year
            : undefined,
      },
      dto.type,
    );
  }

  async genres(dto: MovieQueryDto) {
    const data = await this.tmdb.request<{
      genres: { id: number; name: string }[];
    }>(
      `/genre/${dto.type}/list`,
      { language: dto.language },
      86400,
    );

    return data.genres;
  }

  async details(
    type: MediaType,
    id: number,
    language = 'en-US',
  ) {
    const item = await this.tmdb.request<TmdbItem>(
      `/${type}/${id}`,
      { language },
      86400,
    );

    return {
      ...this.tmdb.normalize(item, type),
      genres: item.genres ?? [],
      runtime: item.runtime ?? null,
      seasons: item.number_of_seasons ?? null,
      tagline: item.tagline ?? '',
      status: item.status ?? '',
    };
  }
}