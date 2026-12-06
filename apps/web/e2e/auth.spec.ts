import { expect, test } from '@playwright/test';

import {
  createCredentials,
  registerViaUI,
  loginViaUI,
  logoutViaAPI,
} from './helpers';

test.describe('Authentication', () => {
  test('registers a user and restores the session after reload', async ({ page }) => {
    const credentials = await registerViaUI(page);

    const cookies = await page.context().cookies();

    const refreshCookie = cookies.find(
      (cookie) => cookie.name === 'refresh_token',
    );

    expect(refreshCookie).toBeDefined();
    expect(refreshCookie?.httpOnly).toBe(true);
    expect(refreshCookie?.sameSite).toBe('Strict');

    await page.reload();

    await expect(page).toHaveURL(/\/discover$/);

    await page.goto('/profile');

    await expect(
      page.getByText(credentials.email, { exact: true }).first(),
    ).toBeVisible();

    await logoutViaAPI(page);
  });

  test('logs out and signs back in', async ({ page }) => {
    const credentials = await registerViaUI(page);

    await page.goto('/profile');

    await page.getByRole('button', {
      name: /sign out|log out|logout/i,
    }).first().click();

    await expect(page).toHaveURL(/\/(?:login)?$/);

    await page.goto('/watchlist');
    await expect(page).toHaveURL(/\/login$/);

    await loginViaUI(page, credentials);

    await page.goto('/profile');

    await expect(
      page.getByText(credentials.email, { exact: true }).first(),
    ).toBeVisible();

    await logoutViaAPI(page);
  });

  test('rejects invalid credentials', async ({ page }) => {
    const credentials = createCredentials();

    await page.goto('/login');

    await page.locator('input[type="email"]').fill(
      credentials.email,
    );

    await page.locator('input[type="password"]').fill(
      credentials.password,
    );

    await page.locator('form button[type="submit"]').click();

    await expect(
      page.getByText(/invalid credentials/i).first(),
    ).toBeVisible();

    await expect(page).toHaveURL(/\/login$/);
  });
});