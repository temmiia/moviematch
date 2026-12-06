import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Min,
  Max,
  Matches,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import type { MediaType } from '../tmdb.types.js';

export class MovieQueryDto {
  @ApiPropertyOptional({ enum: ['movie', 'tv'] })
  @IsOptional()
  @IsIn(['movie', 'tv'])
  type: MediaType = 'movie';

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  page = 1;

  @ApiPropertyOptional({ default: 'en-US' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z]{2}-[A-Z]{2}$/)
  language = 'en-US';
}

export class SearchQueryDto extends MovieQueryDto {
  @IsString()
  @Length(1, 200)
  query!: string;
}

export class DiscoverQueryDto extends MovieQueryDto {
  @ApiPropertyOptional({ example: '28,12' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(,\d+)*$/)
  genres?: string;

  @ApiPropertyOptional({ example: 2025 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1870)
  @Max(2100)
  year?: number;

  @ApiPropertyOptional({ example: 7 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10)
  minRating?: number;

  @ApiPropertyOptional({
    enum: [
      'popularity.desc',
      'vote_average.desc',
      'vote_count.desc',
    ],
  })
  @IsOptional()
  @IsIn([
    'popularity.desc',
    'vote_average.desc',
    'vote_count.desc',
  ])
  sortBy = 'popularity.desc';
}