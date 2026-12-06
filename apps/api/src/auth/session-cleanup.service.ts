import { Injectable, Logger } from '@nestjs/common';

import { Cron } from '@nestjs/schedule';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SessionCleanupService {
  private readonly logger = new Logger(SessionCleanupService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('0 0 3 * * *', {
    name: 'expired-session-cleanup',
    timeZone: 'UTC',
    waitForCompletion: true,
  })
  async cleanupExpiredSessions(): Promise<void> {
    try {
      const result = await this.prisma.refreshToken.deleteMany({
        where: {
          expiresAt: {
            lte: new Date(),
          },
        },
      });

      this.logger.log(`Removed ${result.count} expired refresh tokens`);
    } catch (error) {
      this.logger.error(
        'Failed to clean up expired refresh tokens',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
