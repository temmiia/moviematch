import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { MovieQueryDto } from '../movies/dto/movie-query.dto.js';
import { CreateVoteDto } from './dto/create-vote.dto.js';
import { MatchingService } from './matching.service.js';
import { MatchingGateway } from './matching.gateway.js';

@ApiTags('Matching')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rooms/:roomId')
export class MatchingController {
  constructor(
    private readonly matching: MatchingService,
    private readonly gateway: MatchingGateway,
  ) {}

  @Get('feed')
  @ApiOperation({ summary: 'Get movies for room voting' })
  feed(
    @CurrentUser() userId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Query() dto: MovieQueryDto,
  ) {
    return this.matching.feed(userId, roomId, dto);
  }

  @Post('votes')
  @ApiOperation({ summary: 'Vote and check for a match' })
  async vote(
    @CurrentUser() userId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body() dto: CreateVoteDto,
  ) {
    const result = await this.matching.vote(
      userId,
      roomId,
      dto,
    );

    this.gateway.emitVote(roomId, {
      roomId,
      movieId: result.vote.movieId,
      tmdbId: dto.tmdbId,
      mediaType: dto.type,
      ...result.progress,
    });

    if (result.match) {
      this.gateway.emitMatch(roomId, {
        roomId,
        match: result.match,
      });
    }

    return result;
  }

  @Get('matches')
  @ApiOperation({ summary: 'Get room matches' })
  matches(
    @CurrentUser() userId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
  ) {
    return this.matching.matches(userId, roomId);
  }
}