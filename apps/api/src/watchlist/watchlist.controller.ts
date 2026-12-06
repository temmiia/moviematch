import {
  Controller,
  Get,
  Post,
  Patch,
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
import { WatchlistService } from './watchlist.service.js';
import { CreateWatchlistDto } from './dto/create-watchlist.dto.js';
import { UpdateWatchlistDto } from './dto/update-watchlist.dto.js';
import { WatchlistQueryDto } from './dto/watchlist-query.dto.js';

@ApiTags('Watchlist')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('watchlist')
export class WatchlistController {
  constructor(
    private readonly watchlist: WatchlistService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Add movie to personal watchlist' })
  create(
    @CurrentUser() userId: string,
    @Body() dto: CreateWatchlistDto,
  ) {
    return this.watchlist.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get personal watchlist' })
  findAll(
    @CurrentUser() userId: string,
    @Query() dto: WatchlistQueryDto,
  ) {
    return this.watchlist.findAll(userId, dto);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get watchlist statistics' })
  stats(@CurrentUser() userId: string) {
    return this.watchlist.stats(userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update watched status' })
  update(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateWatchlistDto,
  ) {
    return this.watchlist.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove movie from watchlist' })
  remove(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.watchlist.remove(userId, id);
  }
}