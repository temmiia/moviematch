import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RoomsModule } from '../rooms/rooms.module.js';
import { MoviesModule } from '../movies/movies.module.js';
import { MatchingService } from './matching.service.js';
import { MatchingController } from './matching.controller.js';
import { MatchingGateway } from './matching.gateway.js';

@Module({
  imports: [
    AuthModule,
    RoomsModule,
    MoviesModule,
  ],
  controllers: [MatchingController],
  providers: [
    MatchingService,
    MatchingGateway,
  ],
  exports: [MatchingService],
})
export class MatchingModule {}