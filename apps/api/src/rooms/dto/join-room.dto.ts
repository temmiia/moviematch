import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

export class JoinRoomDto {
  @ApiProperty({ example: 'K7X9B2' })
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().toUpperCase()
      : value,
  )
  @IsString()
  @Matches(/^[A-Z2-9]{6}$/)
  code!: string;
}