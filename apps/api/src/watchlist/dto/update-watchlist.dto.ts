import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateWatchlistDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  watched!: boolean;
}