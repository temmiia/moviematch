import { MatchingModule } from './matching/matching.module.js';
import { RoomsModule } from './rooms/rooms.module.js';
import { WatchlistModule } from './watchlist/watchlist.module.js';
import { SwipesModule } from './swipes/swipes.module.js';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { RedisModule } from './redis/redis.module.js';
import { MoviesModule } from './movies/movies.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
    }),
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
  providers: [AppService],
})
export class AppModule {}