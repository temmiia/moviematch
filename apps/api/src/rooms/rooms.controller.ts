import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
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
import { RoomsService } from './rooms.service.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { JoinRoomDto } from './dto/join-room.dto.js';

@ApiTags('Rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a movie room' })
  create(
    @CurrentUser() userId: string,
    @Body() dto: CreateRoomDto,
  ) {
    return this.rooms.create(userId, dto);
  }

  @Post('join')
  @HttpCode(200)
  @ApiOperation({ summary: 'Join a room by invite code' })
  join(
    @CurrentUser() userId: string,
    @Body() dto: JoinRoomDto,
  ) {
    return this.rooms.join(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get personal rooms' })
  findAll(@CurrentUser() userId: string) {
    return this.rooms.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get room details' })
  findOne(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.rooms.findOne(userId, id);
  }

  @Post(':id/start')
  @HttpCode(200)
  @ApiOperation({ summary: 'Start movie voting' })
  start(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.rooms.start(userId, id);
  }

  @Post(':id/leave')
  @HttpCode(200)
  @ApiOperation({ summary: 'Leave a waiting room' })
  leave(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.rooms.leave(userId, id);
  }

  @Post(':id/close')
  @HttpCode(200)
  @ApiOperation({ summary: 'Close a room' })
  close(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.rooms.close(userId, id);
  }
}