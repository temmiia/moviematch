import { expect, test } from '@playwright/test';

import {
  API_URL,
  registerViaAPI,
  logoutViaAPI,
} from './helpers';

test.describe('Movie discovery', () => {
  test('opens movie details from Discover', async ({ page }) => {
    await registerViaAPI(page);

    const movieLink = page.locator(
      'a[href^="/movies/movie/"]',
    ).first();

    await expect(movieLink).toBeVisible();
    await movieLink.click();

    await expect(page).toHaveURL(/\/movies\/movie\/\d+$/);

    await logoutViaAPI(page);
  });

  test('searches for Interstellar', async ({ page }) => {
    await registerViaAPI(page);

    const search = page.locator(
      'main input',
    ).first();

    await expect(search).toBeVisible();

    await search.fill('Interstellar');

    const movie = page.locator(
      'a[href="/movies/movie/157336"]',
    ).first();

    await expect(movie).toBeVisible();

    await movie.click();

    await expect(page).toHaveURL(
      /\/movies\/movie\/157336$/,
    );

    await logoutViaAPI(page);
  });
});

test.describe('Personal watchlist', () => {
  test('saves and removes a movie using the bookmark button', async ({ page }) => {
    await registerViaAPI(page);

    await page.goto('/movies/movie/157336');

    const bookmark = page.locator(
      'main button[aria-pressed]',
    ).first();

    await expect(bookmark).toBeEnabled();

    await expect(bookmark).toHaveAttribute(
      'aria-pressed', 'false',
    );

    const saveResponse = page.waitForResponse(
      (response) =>
        response.url() === `${API_URL}/watchlist` &&
        response.request().method() === 'POST' &&
        response.ok(),
    );

    await bookmark.click();
    await saveResponse;

    await expect(bookmark).toHaveAttribute(
      'aria-pressed', 'true',
    );

    await page.goto('/watchlist');

    await expect(
      page.locator('a[href="/movies/movie/157336"]').first(),
    ).toBeVisible();

    await page.goto('/movies/movie/157336');

    await expect(bookmark).toHaveAttribute(
      'aria-pressed', 'true',
    );

    await bookmark.click();

    await expect(bookmark).toHaveAttribute(
      'aria-pressed', 'false',
    );

    await page.goto('/watchlist');

    await expect(
      page.locator('a[href="/movies/movie/157336"]'),
    ).toHaveCount(0);

    await logoutViaAPI(page);
  });
});

test.describe('Movie swiping', () => {
  test('likes a movie and records the swipe', async ({ page }) => {
    const { session } = await registerViaAPI(page);

    await page.goto('/swipe');

    const like = page.getByRole('button', {
      name: /^like\b/i,
    }).first();

    await expect(like).toBeEnabled();

    const voteResponse = page.waitForResponse(
      (response) =>
        response.url() === `${API_URL}/swipes` &&
        response.request().method() === 'POST' &&
        response.ok(),
    );

    await like.click();
    await voteResponse;

    const stats = await page.context().request.get(
      `${API_URL}/swipes/stats`,
      {
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
        },
      },
    );

    expect(stats.ok()).toBe(true);

    const data = await stats.json();

    expect(data.likes).toBe(1);
    expect(data.total).toBe(1);

    await logoutViaAPI(page);
  });
});