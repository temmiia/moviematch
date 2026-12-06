export function validateEnvironment(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const errors: string[] = [];

  function optionalString(key: string, fallback: string): string {
    const value = config[key];

    if (value === undefined || value === null) {
      return fallback;
    }

    if (typeof value !== 'string' || value.trim().length === 0) {
      errors.push(`${key} must be a non-empty string`);
      return fallback;
    }

    return value;
  }

  const nodeEnv = optionalString('NODE_ENV', 'development');

  const isProduction = nodeEnv === 'production';

  if (!['development', 'production', 'test'].includes(nodeEnv)) {
    errors.push('NODE_ENV must be development, production or test');
  }

  const port = Number(config.PORT ?? 4000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push('PORT must be an integer between 1 and 65535');
  }

  function requiredString(key: string): string {
    const value = config[key];

    if (typeof value !== 'string' || value.trim().length === 0) {
      errors.push(`${key} is required`);
      return '';
    }

    return value;
  }

  function validateUrl(
    key: string,
    value: string,
    protocols: string[],
  ): URL | null {
    if (!value) return null;

    try {
      const url = new URL(value);

      if (!protocols.includes(url.protocol) || !url.hostname) {
        errors.push(`${key} has an invalid URL protocol`);
        return null;
      }

      return url;
    } catch {
      errors.push(`${key} must be a valid URL`);
      return null;
    }
  }

  const databaseUrl = requiredString('DATABASE_URL');

  const database = validateUrl('DATABASE_URL', databaseUrl, [
    'postgresql:',
    'postgres:',
  ]);

  if (database && database.pathname.length <= 1) {
    errors.push('DATABASE_URL must include a database name');
  }

  const redisUrl = isProduction
    ? requiredString('REDIS_URL')
    : optionalString('REDIS_URL', 'redis://localhost:6379');

  validateUrl('REDIS_URL', redisUrl, ['redis:', 'rediss:']);

  const frontendUrl = isProduction
    ? requiredString('FRONTEND_URL')
    : optionalString('FRONTEND_URL', 'http://localhost:3000');

  const frontend = validateUrl('FRONTEND_URL', frontendUrl, [
    'http:',
    'https:',
  ]);

  if (frontend) {
    if (frontendUrl !== frontend.origin) {
      errors.push(
        'FRONTEND_URL must be an origin without a trailing slash, path or credentials',
      );
    }

    if (isProduction && frontend.protocol !== 'https:') {
      errors.push('FRONTEND_URL must use HTTPS in production');
    }
  }

  const jwtSecret = requiredString('JWT_SECRET');

  if (jwtSecret && Buffer.byteLength(jwtSecret, 'utf8') < 32) {
    errors.push('JWT_SECRET must be at least 32 bytes long');
  }

  if (
    isProduction &&
    /change[-_ ]?me|your[-_ ]?secret|placeholder|example|development|replace[-_ ]?me/i.test(
      jwtSecret,
    )
  ) {
    errors.push('JWT_SECRET must not contain a placeholder in production');
  }

  const tmdbToken = requiredString('TMDB_ACCESS_TOKEN');

  if (
    isProduction &&
    /change[-_ ]?me|placeholder|your[-_ ]?token|replace[-_ ]?me/i.test(
      tmdbToken,
    )
  ) {
    errors.push('TMDB_ACCESS_TOKEN must not be a placeholder');
  }

  if (errors.length > 0) {
    throw new Error(
      `Invalid environment configuration:\n${errors
        .map((error) => ` - ${error}`)
        .join('\n')}`,
    );
  }

  return {
    ...config,
    NODE_ENV: nodeEnv,
    PORT: port,
    DATABASE_URL: databaseUrl,
    REDIS_URL: redisUrl,
    FRONTEND_URL: frontendUrl,
    JWT_SECRET: jwtSecret,
    TMDB_ACCESS_TOKEN: tmdbToken,
  };
}
