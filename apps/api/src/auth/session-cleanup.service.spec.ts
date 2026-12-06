import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Logger } from '@nestjs/common';

import { SessionCleanupService } from './session-cleanup.service.js';

import type { PrismaService } from '../prisma/prisma.service.js';

describe('SessionCleanupService', () => {
  const now = new Date('2026-01-15T03:00:00.000Z');

  const deleteMany = vi.fn();

  let service: SessionCleanupService;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);

    deleteMany.mockReset();

    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});

    errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

    const prisma = {
      refreshToken: {
        deleteMany,
      },
    } as unknown as PrismaService;

    service = new SessionCleanupService(prisma);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('deletes only expired refresh tokens', async () => {
    deleteMany.mockResolvedValue({
      count: 3,
    });

    await service.cleanupExpiredSessions();

    expect(deleteMany).toHaveBeenCalledTimes(1);

    expect(deleteMany).toHaveBeenCalledWith({
      where: {
        expiresAt: {
          lte: now,
        },
      },
    });
  });

  it('handles an empty expired session list', async () => {
    deleteMany.mockResolvedValue({
      count: 0,
    });

    await expect(service.cleanupExpiredSessions()).resolves.toBeUndefined();
  });

  it('handles database failures without crashing', async () => {
    deleteMany.mockRejectedValue(new Error('Database unavailable'));

    await expect(service.cleanupExpiredSessions()).resolves.toBeUndefined();

    expect(errorSpy).toHaveBeenCalled();
  });
});
