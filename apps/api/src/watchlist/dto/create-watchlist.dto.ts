import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Min } from 'class-validator';
import type { MediaType } from '../../movies/tmdb.types.js';

export class CreateWatchlistDto {
  @ApiProperty({ example: 157336 })
  @IsInt()
  @Min(1)
  tmdbId!: number;

  @ApiProperty({ enum: ['movie', 'tv'] })
  @IsIn(['movie', 'tv'])
  type!: MediaType;
}