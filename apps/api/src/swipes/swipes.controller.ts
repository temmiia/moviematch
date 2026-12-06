import {
  Controller,
  Get,
  Post,
  Delete,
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
import { CreateSwipeDto } from './dto/create-swipe.dto.js';
import { SwipeQueryDto } from './dto/swipe-query.dto.js';
import { SwipesService } from './swipes.service.js';

@ApiTags('Swipes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('swipes')
export class SwipesController {
  constructor(
    private readonly swipes: SwipesService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Swipe a movie or TV show' })
  create(
    @CurrentUser() userId: string,
    @Body() dto: CreateSwipeDto,
  ) {
    return this.swipes.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get personal swipe history' })
  history(
    @CurrentUser() userId: string,
    @Query() dto: SwipeQueryDto,
  ) {
    return this.swipes.history(userId, dto);
  }

  @Get('feed')
  @ApiOperation({ summary: 'Get unswiped movies' })
  feed(
    @CurrentUser() userId: string,
    @Query() dto: MovieQueryDto,
  ) {
    return this.swipes.feed(userId, dto);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get swipe statistics' })
  stats(@CurrentUser() userId: string) {
    return this.swipes.stats(userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Undo a swipe' })
  remove(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.swipes.remove(userId, id);
  }
}