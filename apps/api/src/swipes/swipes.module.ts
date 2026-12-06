import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { MoviesModule } from '../movies/movies.module.js';
import { SwipesController } from './swipes.controller.js';
import { SwipesService } from './swipes.service.js';

@Module({
  imports: [AuthModule, MoviesModule],
  controllers: [SwipesController],
  providers: [SwipesService],
  exports: [SwipesService],
})
export class SwipesModule {}