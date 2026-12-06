import { expect, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';

export const API_URL = 'http://localhost:4000/api';

export function createCredentials() {
  const suffix = randomBytes(5).toString('hex');

  return {
    email: `e2e-${suffix}@example.com`,
    username: `e2e_${suffix}`,
    password: `MovieMatch_${suffix}Aa1!`,
  };
}

export async function registerViaUI(page: Page) {
  const credentials = createCredentials();

  await page.goto('/register');

  await page.locator('input[type="email"]').fill(
    credentials.email,
  );

  await page.locator('input[name="username"]').fill(
    credentials.username,
  );

  await page.locator('input[type="password"]').first().fill(
    credentials.password,
  );

  await page.locator('form button[type="submit"]').click();

  await expect(page).toHaveURL(/\/discover$/);

  return credentials;
}

export async function registerViaAPI(page: Page) {
  const credentials = createCredentials();

  const response = await page.context().request.post(
    `${API_URL}/auth/register`,
    { data: credentials },
  );

  expect(response.status()).toBe(201);

  const session = await response.json();

  await page.goto('/discover');
  await expect(page).toHaveURL(/\/discover$/);

  return { credentials, session };
}

export async function loginViaUI(
  page: Page,
  credentials: ReturnType<typeof createCredentials>,
) {
  await page.goto('/login');

  await page.locator('input[type="email"]').fill(
    credentials.email,
  );

  await page.locator('input[type="password"]').first().fill(
    credentials.password,
  );

  await page.locator('form button[type="submit"]').click();

  await expect(page).toHaveURL(/\/discover$/);
}

export async function logoutViaAPI(page: Page) {
  await page.context().request.post(
    `${API_URL}/auth/logout`,
  );
}