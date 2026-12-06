import { describe, expect, it } from 'vitest';

import { validateEnvironment } from './env.validation.js';

function validConfig(): Record<string, unknown> {
  return {
    NODE_ENV: 'development',
    PORT: '4000',
    DATABASE_URL: 'postgresql://test:test@localhost:5432/moviematch',
    REDIS_URL: 'redis://localhost:6379',
    FRONTEND_URL: 'http://localhost:3000',
    JWT_SECRET: 'a'.repeat(64),
    TMDB_ACCESS_TOKEN: 'test-tmdb-token',
  };
}

describe('Environment validation', () => {
  it('accepts a valid configuration', () => {
    const result = validateEnvironment(validConfig());

    expect(result.PORT).toBe(4000);
    expect(result.NODE_ENV).toBe('development');
  });

  it('applies development defaults', () => {
    const config = validConfig();

    delete config.NODE_ENV;
    delete config.PORT;
    delete config.REDIS_URL;
    delete config.FRONTEND_URL;

    const result = validateEnvironment(config);

    expect(result.NODE_ENV).toBe('development');
    expect(result.PORT).toBe(4000);
    expect(result.REDIS_URL).toBe('redis://localhost:6379');
    expect(result.FRONTEND_URL).toBe('http://localhost:3000');
  });

  it('rejects an invalid NODE_ENV', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        NODE_ENV: 'invalid',
      }),
    ).toThrow('NODE_ENV');
  });

  it.each(['0', '-1', '65536', 'abc', '4000.5'])(
    'rejects invalid port %s',
    (port) => {
      expect(() =>
        validateEnvironment({
          ...validConfig(),
          PORT: port,
        }),
      ).toThrow('PORT');
    },
  );

  it('rejects a missing database URL', () => {
    const config = validConfig();

    delete config.DATABASE_URL;

    expect(() => validateEnvironment(config)).toThrow('DATABASE_URL');
  });

  it('rejects an invalid database protocol', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        DATABASE_URL: 'https://localhost/database',
      }),
    ).toThrow('DATABASE_URL');
  });

  it('rejects a database URL without a database name', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        DATABASE_URL: 'postgresql://localhost/',
      }),
    ).toThrow('database name');
  });

  it('rejects an invalid Redis URL', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        REDIS_URL: 'invalid-redis-url',
      }),
    ).toThrow('REDIS_URL');
  });

  it('rejects a frontend URL containing a path', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        FRONTEND_URL: 'http://localhost:3000/discover',
      }),
    ).toThrow('FRONTEND_URL');
  });

  it('rejects a short JWT secret', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        JWT_SECRET: 'short',
      }),
    ).toThrow('JWT_SECRET');
  });

  it('rejects a missing TMDB token', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        TMDB_ACCESS_TOKEN: '',
      }),
    ).toThrow('TMDB_ACCESS_TOKEN');
  });

  it('requires HTTPS in production', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        NODE_ENV: 'production',
      }),
    ).toThrow('HTTPS');
  });

  it('rejects placeholder secrets in production', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        NODE_ENV: 'production',
        FRONTEND_URL: 'https://moviematch.test',
        JWT_SECRET: 'change-me-development-secret'.repeat(3),
      }),
    ).toThrow('placeholder');
  });

  it('accepts a valid production configuration', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig(),
        NODE_ENV: 'production',
        FRONTEND_URL: 'https://moviematch.test',
      }),
    ).not.toThrow();
  });

  it('does not expose secrets in error messages', () => {
    const secret = 'private-secret';

    expect(() =>
      validateEnvironment({
        ...validConfig(),
        JWT_SECRET: secret,
      }),
    ).toThrow('JWT_SECRET');

    try {
      validateEnvironment({
        ...validConfig(),
        JWT_SECRET: secret,
      });
    } catch (error) {
      expect(String(error)).not.toContain(secret);
    }
  });
});
