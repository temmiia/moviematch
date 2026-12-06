import { expect, test } from '@playwright/test';

test.describe('Public pages', () => {
  test('renders the cinematic landing page', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/MovieMatch/i);

    await expect(
      page.getByText(/Less scrolling/i).first(),
    ).toBeVisible();

    await expect(
      page.getByRole('link', { name: /get started/i }).first(),
    ).toBeVisible();
  });

  test('navigates to registration', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', {
      name: /get started/i,
    }).first().click();

    await expect(page).toHaveURL(/\/register$/);
    await expect(page.locator('form')).toBeVisible();
  });

  test('navigates to login', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', {
      name: /sign in/i,
    }).first().click();

    await expect(page).toHaveURL(/\/login$/);
  });

  for (const route of [
    '/discover',
    '/swipe',
    '/watchlist',
    '/rooms',
    '/profile',
  ]) {
    test(`protects ${route} from guests`, async ({ page }) => {
      await page.goto(route);

      await expect(page).toHaveURL(/\/login(?:\?.*)?$/);
    });
  }

  test('renders without horizontal mobile overflow', async ({ page }) => {
    await page.setViewportSize({
      width: 390,
      height: 844,
    });

    await page.goto('/');

    await expect(
      page.getByText(/Less scrolling/i).first(),
    ).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth >
        window.innerWidth,
    );

    expect(hasOverflow).toBe(false);
  });
});