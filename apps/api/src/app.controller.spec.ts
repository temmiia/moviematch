import { Test, TestingModule } from '@nestjs/testing';
import { describe, beforeEach, it, expect, vi } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma/prisma.service.js';

describe('AppController', () => {
  let appController: AppController;

  const prismaMock = {
    $queryRaw: vi.fn().mockResolvedValue([{ result: 1 }]),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('should return Hello World', () => {
    expect(appController.getHello()).toBe('Hello World!');
  });

  it('should report a healthy database connection', async () => {
    const result = await appController.getHealth();

    expect(result).toMatchObject({
      status: 'ok',
      service: 'moviematch-api',
      database: 'connected',
    });

    expect(prismaMock.$queryRaw).toHaveBeenCalledOnce();
  });
});