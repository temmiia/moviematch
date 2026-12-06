import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { MoviesModule } from '../movies/movies.module.js';
import { WatchlistController } from './watchlist.controller.js';
import { WatchlistService } from './watchlist.service.js';

@Module({
  imports: [AuthModule, MoviesModule],
  controllers: [WatchlistController],
  providers: [WatchlistService],
  exports: [WatchlistService],
})
export class WatchlistModule {}