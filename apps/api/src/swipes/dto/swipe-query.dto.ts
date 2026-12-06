import { Type } from 'class-transformer';
import {
  IsOptional,
  IsInt,
  IsIn,
  Min,
  Max,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class SwipeQueryDto {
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
    enum: ['LIKE', 'DISLIKE', 'SKIP'],
  })
  @IsOptional()
  @IsIn(['LIKE', 'DISLIKE', 'SKIP'])
  decision?: 'LIKE' | 'DISLIKE' | 'SKIP';
}