import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';

import { createHash } from 'node:crypto';
import * as argon2 from 'argon2';

import { AuthService } from './auth.service.js';
import { Prisma } from '../generated/prisma/client.js';

import type { PrismaService } from '../prisma/prisma.service.js';
import type { JwtService } from '@nestjs/jwt';

const PASSWORD = 'TestPassword123!';

const user = {
  id: 'user-1',
  email: 'test@example.com',
  username: 'movielover',
  avatarUrl: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
};

const registerDto = {
  email: 'TEST@EXAMPLE.COM',
  username: 'MovieLover',
  password: PASSWORD,
};

const loginDto = {
  email: 'TEST@EXAMPLE.COM',
  password: PASSWORD,
};

function hashToken(token: string) {
  return createHash('sha256')
    .update(token)
    .digest('hex');
}

describe('AuthService', () => {
  let passwordHash: string;
  let service: AuthService;

  const tx = {
    refreshToken: {
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
      create: vi.fn(),
    },
  };

  const prisma = {
    $transaction: vi.fn(),

    user: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },

    refreshToken: {
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  const jwt = {
    signAsync: vi.fn(),
  };

  beforeAll(async () => {
    passwordHash = await argon2.hash(PASSWORD, {
      type: argon2.argon2id,
    });
  });

  beforeEach(() => {
    vi.resetAllMocks();

    prisma.user.create.mockResolvedValue(user);
    prisma.user.findUnique.mockResolvedValue(user);

    jwt.signAsync.mockResolvedValue('test-access-token');

    prisma.$transaction.mockImplementation(
      async (callback: (client: typeof tx) => Promise<unknown>) =>
        callback(tx),
    );

    tx.refreshToken.findUnique.mockResolvedValue({
      id: 'session-1',
      userId: user.id,
      expiresAt: new Date(Date.now() + 60_000),
      user,
    });

    tx.refreshToken.deleteMany.mockResolvedValue({
      count: 1,
    });

    service = new AuthService(
      prisma as unknown as PrismaService,
      jwt as unknown as JwtService,
    );
  });

  describe('register', () => {
    it('normalizes email and username', async () => {
      await service.register(registerDto);

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'test@example.com',
            username: 'movielover',
          }),
        }),
      );
    });

    it('stores an Argon2id password hash', async () => {
      await service.register(registerDto);

      const data =
        prisma.user.create.mock.calls[0][0].data;

      expect(data.passwordHash).not.toBe(PASSWORD);
      expect(data.passwordHash).toMatch(/^\$argon2id\$/);

      await expect(
        argon2.verify(data.passwordHash, PASSWORD),
      ).resolves.toBe(true);
    });

    it('returns a public user and session tokens', async () => {
      const result = await service.register(registerDto);

      expect(result.user).toEqual(user);
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.accessToken).toBe('test-access-token');
      expect(result.refreshToken).toHaveLength(64);

      expect(jwt.signAsync).toHaveBeenCalledWith({
        sub: user.id,
      });
    });

    it('stores only the hash of the refresh token', async () => {
      const result = await service.register(registerDto);

      expect(prisma.refreshToken.create).toHaveBeenCalledWith({
        data: {
          userId: user.id,
          tokenHash: hashToken(result.refreshToken),
          expiresAt: expect.any(Date),
        },
      });
    });

    it('rejects duplicate email or username', async () => {
      prisma.user.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          'Duplicate user',
          {
            code: 'P2002',
            clientVersion: '7.10.1',
          },
        ),
      );

      await expect(
        service.register(registerDto),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(prisma.refreshToken.create).not.toHaveBeenCalled();
    });

    it('propagates unexpected database failures', async () => {
      prisma.user.create.mockRejectedValue(
        new Error('Database unavailable'),
      );

      await expect(
        service.register(registerDto),
      ).rejects.toThrow('Database unavailable');
    });
  });

  describe('login', () => {
    it('accepts valid credentials', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce({
          ...user,
          passwordHash,
        })
        .mockResolvedValueOnce(user);

      const result = await service.login(loginDto);

      expect(result.user).toEqual(user);
      expect(result.accessToken).toBe('test-access-token');

      expect(prisma.user.findUnique).toHaveBeenNthCalledWith(
        1,
        {
          where: { email: 'test@example.com' },
        },
      );
    });

    it('rejects unknown users', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login(loginDto),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(jwt.signAsync).not.toHaveBeenCalled();
    });

    it('rejects incorrect passwords', async () => {
      prisma.user.findUnique.mockResolvedValue({
        ...user,
        passwordHash,
      });

      await expect(
        service.login({
          ...loginDto,
          password: 'IncorrectPassword123!',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(prisma.refreshToken.create).not.toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    it('rotates a valid refresh token', async () => {
      const result = await service.refresh('old-token');

      expect(result.user).toEqual(user);
      expect(result.accessToken).toBe('test-access-token');
      expect(result.refreshToken).not.toBe('old-token');

      expect(tx.refreshToken.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            tokenHash: hashToken('old-token'),
          },
        }),
      );

      expect(tx.refreshToken.deleteMany).toHaveBeenCalledWith({
        where: {
          id: 'session-1',
          expiresAt: { gt: expect.any(Date) },
        },
      });

      expect(tx.refreshToken.create).toHaveBeenCalledWith({
        data: {
          userId: user.id,
          tokenHash: hashToken(result.refreshToken),
          expiresAt: expect.any(Date),
        },
      });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);

      expect(
        tx.refreshToken.deleteMany.mock.invocationCallOrder[0],
      ).toBeLessThan(
        tx.refreshToken.create.mock.invocationCallOrder[0],
      );
    });

    it('rejects unknown refresh tokens', async () => {
      tx.refreshToken.findUnique.mockResolvedValue(null);

      await expect(
        service.refresh('invalid-token'),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(tx.refreshToken.create).not.toHaveBeenCalled();
    });

    it('rejects expired refresh tokens', async () => {
      tx.refreshToken.findUnique.mockResolvedValue({
        id: 'session-1',
        expiresAt: new Date(Date.now() - 60_000),
        user,
      });

      await expect(
        service.refresh('expired-token'),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(tx.refreshToken.deleteMany).not.toHaveBeenCalled();
    });

    it('rejects a token already consumed by another request', async () => {
      tx.refreshToken.deleteMany.mockResolvedValue({
        count: 0,
      });

      await expect(
        service.refresh('consumed-token'),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(tx.refreshToken.create).not.toHaveBeenCalled();
      expect(jwt.signAsync).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('revokes the refresh token by its hash', async () => {
      await service.logout('refresh-token');

      expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({
        where: {
          tokenHash: hashToken('refresh-token'),
        },
      });
    });

    it('handles logout without a refresh token', async () => {
      await service.logout();

      expect(prisma.refreshToken.deleteMany).not.toHaveBeenCalled();
    });
  });

  describe('me', () => {
    it('returns the authenticated user profile', async () => {
      await expect(
        service.me(user.id),
      ).resolves.toEqual(user);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: user.id },
        select: {
          id: true,
          email: true,
          username: true,
          avatarUrl: true,
          createdAt: true,
        },
      });
    });

    it('rejects a deleted or unknown user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.me('unknown-user'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});