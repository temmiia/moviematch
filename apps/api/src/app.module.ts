import { validateEnvironment } from './config/env.validation.js';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';

import { ScheduleModule } from '@nestjs/schedule';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { RedisModule } from './redis/redis.module.js';
import { MoviesModule } from './movies/movies.module.js';
import { SwipesModule } from './swipes/swipes.module.js';
import { WatchlistModule } from './watchlist/watchlist.module.js';
import { RoomsModule } from './rooms/rooms.module.js';
import { MatchingModule } from './matching/matching.module.js';

import { SessionCleanupService } from './auth/session-cleanup.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnvironment,
    }),

    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),

    ScheduleModule.forRoot(),

    PrismaModule,
    AuthModule,
    RedisModule,
    MoviesModule,
    SwipesModule,
    WatchlistModule,
    RoomsModule,
    MatchingModule,
  ],

  controllers: [AppController],

  providers: [
    AppService,
    SessionCleanupService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
