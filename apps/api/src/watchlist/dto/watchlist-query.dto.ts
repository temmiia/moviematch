import { Type } from 'class-transformer';
import {
  IsOptional,
  IsInt,
  IsIn,
  Min,
  Max,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class WatchlistQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @ApiPropertyOptional({
    enum: ['all', 'watched', 'unwatched'],
  })
  @IsOptional()
  @IsIn(['all', 'watched', 'unwatched'])
  status = 'all';

  @ApiPropertyOptional({
    enum: ['all', 'movie', 'tv'],
  })
  @IsOptional()
  @IsIn(['all', 'movie', 'tv'])
  type = 'all';

  @ApiPropertyOptional({
    enum: ['newest', 'oldest', 'rating'],
  })
  @IsOptional()
  @IsIn(['newest', 'oldest', 'rating'])
  sortBy = 'newest';
}