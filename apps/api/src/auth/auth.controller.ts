import { Throttle } from '@nestjs/throttler';
import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  HttpCode,
  UseGuards,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import type { Request, Response, CookieOptions } from 'express';

import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { CurrentUser } from './decorators/current-user.decorator.js';

const COOKIE_NAME = 'refresh_token';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/auth',
    };
  }

  private setRefreshCookie(response: Response, token: string) {
    response.cookie(COOKIE_NAME, token, {
      ...this.cookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  private checkOrigin(request: Request) {
    const origin = request.headers.origin;
    const allowed = process.env.FRONTEND_URL ?? 'http://localhost:3000';

    if (origin && origin !== allowed) {
      throw new ForbiddenException('Invalid request origin');
    }
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  async register(
    @Body() dto: RegisterDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.checkOrigin(request);

    const { refreshToken, ...result } = await this.auth.register(dto);

    this.setRefreshCookie(response, refreshToken);

    return result;
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login to MovieMatch' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.checkOrigin(request);

    const { refreshToken, ...result } = await this.auth.login(dto);

    this.setRefreshCookie(response, refreshToken);

    return result;
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.checkOrigin(request);

    const token = request.cookies?.[COOKIE_NAME];

    if (typeof token !== 'string') {
      throw new UnauthorizedException('Refresh token missing');
    }

    const { refreshToken, ...result } = await this.auth.refresh(token);

    this.setRefreshCookie(response, refreshToken);

    return result;
  }

  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Revoke current session' })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.checkOrigin(request);

    const token = request.cookies?.[COOKIE_NAME];

    await this.auth.logout(typeof token === 'string' ? token : undefined);

    response.clearCookie(COOKIE_NAME, this.cookieOptions());

    return { success: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  me(@CurrentUser() userId: string) {
    return this.auth.me(userId);
  }
}
