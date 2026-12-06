import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, createHash } from 'node:crypto';
import * as argon2 from 'argon2';

import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

const publicUserSelect = {
  id: true,
  email: true,
  username: true,
  avatarUrl: true,
  createdAt: true,
} as const;

const REFRESH_TTL = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username.toLowerCase();

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    try {
      const user = await this.prisma.user.create({
        data: { email, username, passwordHash },
        select: publicUserSelect,
      });

      const tokens = await this.createSession(user.id);

      return { user, ...tokens };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Email or username already exists',
        );
      }

      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.createSession(user.id);
    const publicUser = await this.me(user.id);

    return { user: publicUser, ...tokens };
  }

  async refresh(rawToken: string) {
    const tokenHash = this.hashToken(rawToken);

    const replacement = randomBytes(48).toString('base64url');

    const user = await this.prisma.$transaction(async (tx) => {
      const session = await tx.refreshToken.findUnique({
        where: { tokenHash },
        include: {
          user: { select: publicUserSelect },
        },
      });

      if (!session || session.expiresAt <= new Date()) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const consumed = await tx.refreshToken.deleteMany({
        where: {
          id: session.id,
          expiresAt: { gt: new Date() },
        },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      await tx.refreshToken.create({
        data: {
          userId: session.userId,
          tokenHash: this.hashToken(replacement),
          expiresAt: new Date(Date.now() + REFRESH_TTL),
        },
      });

      return session.user;
    });

    return {
      user,
      accessToken: await this.signAccessToken(user.id),
      refreshToken: replacement,
    };
  }

  async logout(rawToken?: string) {
    if (rawToken) {
      await this.prisma.refreshToken.deleteMany({
        where: {
          tokenHash: this.hashToken(rawToken),
        },
      });
    }
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    return user;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private signAccessToken(userId: string) {
    return this.jwt.signAsync({ sub: userId });
  }

  private async createSession(userId: string) {
    const refreshToken = randomBytes(48).toString('base64url');

    const accessToken = await this.signAccessToken(userId);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL),
      },
    });

    return { accessToken, refreshToken };
  }
}