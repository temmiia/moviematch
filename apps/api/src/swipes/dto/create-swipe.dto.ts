import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Min } from 'class-validator';
import type { MediaType } from '../../movies/tmdb.types.js';

export class CreateSwipeDto {
  @ApiProperty({ example: 157336 })
  @IsInt()
  @Min(1)
  tmdbId!: number;

  @ApiProperty({ enum: ['movie', 'tv'] })
  @IsIn(['movie', 'tv'])
  type!: MediaType;

  @ApiProperty({
    enum: ['LIKE', 'DISLIKE', 'SKIP'],
  })
  @IsIn(['LIKE', 'DISLIKE', 'SKIP'])
  decision!: 'LIKE' | 'DISLIKE' | 'SKIP';
}