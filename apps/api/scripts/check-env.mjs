import 'dotenv/config';

const keys = [
  'NODE_ENV',
  'PORT',
  'DATABASE_URL',
  'REDIS_URL',
  'FRONTEND_URL',
  'JWT_SECRET',
  'TMDB_ACCESS_TOKEN',
];

console.log('MovieMatch environment check\n');

let valid = true;

for (const key of keys) {
  const present = Boolean(process.env[key]?.trim());

  console.log(
    `${present ? 'PASS' : 'FAIL'}: ${key}`,
  );

  if (!present) {
    valid = false;
  }
}

const secretLength = Buffer.byteLength(
  process.env.JWT_SECRET ?? '',
  'utf8',
);

console.log(
  `\nJWT_SECRET length: ${secretLength} bytes`,
);

if (secretLength < 32) {
  console.error(
    'FAIL: JWT_SECRET must be at least 32 bytes',
  );

  valid = false;
}

if (!valid) {
  process.exitCode = 1;
} else {
  console.log('\nAll required environment variables are present.');
}