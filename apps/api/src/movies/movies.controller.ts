import {
  Controller,
  Get,
  Query,
  Param,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { MoviesService } from './movies.service.js';
import {
  MovieQueryDto,
  SearchQueryDto,
  DiscoverQueryDto,
} from './dto/movie-query.dto.js';

@ApiTags('Movies')
@Controller('movies')
export class MoviesController {
  constructor(
    private readonly movies: MoviesService,
  ) {}

  @Get('trending')
  @ApiOperation({ summary: 'Trending movies or TV shows' })
  trending(@Query() dto: MovieQueryDto) {
    return this.movies.trending(dto);
  }

  @Get('popular')
  @ApiOperation({ summary: 'Popular movies or TV shows' })
  popular(@Query() dto: MovieQueryDto) {
    return this.movies.popular(dto);
  }

  @Get('top-rated')
  @ApiOperation({ summary: 'Top rated content' })
  topRated(@Query() dto: MovieQueryDto) {
    return this.movies.topRated(dto);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search movies or TV shows' })
  search(@Query() dto: SearchQueryDto) {
    return this.movies.search(dto);
  }

  @Get('discover')
  @ApiOperation({ summary: 'Discover and filter content' })
  discover(@Query() dto: DiscoverQueryDto) {
    return this.movies.discover(dto);
  }

  @Get('genres')
  @ApiOperation({ summary: 'Get available genres' })
  genres(@Query() dto: MovieQueryDto) {
    return this.movies.genres(dto);
  }

  @Get(':type/:id')
  @ApiParam({ name: 'type', enum: ['movie', 'tv'] })
  @ApiOperation({ summary: 'Get movie or TV show details' })
  details(
    @Param('type') type: string,
    @Param('id', ParseIntPipe) id: number,
    @Query() dto: MovieQueryDto,
  ) {
    if (type !== 'movie' && type !== 'tv') {
      throw new BadRequestException('Invalid media type');
    }

    if (id < 1) {
      throw new BadRequestException('Invalid TMDB ID');
    }

    return this.movies.details(type, id, dto.language);
  }
}