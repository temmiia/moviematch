import { expect, test } from '@playwright/test';

import {
  API_URL,
  registerViaAPI,
  logoutViaAPI,
} from './helpers';

test('two users receive the same movie match', async ({ browser }) => {
  const hostContext = await browser.newContext();
  const guestContext = await browser.newContext();

  try {
    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    const host = await registerViaAPI(hostPage);
    const guest = await registerViaAPI(guestPage);

    const hostHeaders = {
      Authorization: `Bearer ${host.session.accessToken}`,
    };

    const guestHeaders = {
      Authorization: `Bearer ${guest.session.accessToken}`,
    };

    const created = await hostContext.request.post(
      `${API_URL}/rooms`,
      {
        headers: hostHeaders,
        data: { name: 'Playwright Movie Night' },
      },
    );

    expect(created.ok()).toBe(true);

    const room = await created.json();

    const joined = await guestContext.request.post(
      `${API_URL}/rooms/join`,
      {
        headers: guestHeaders,
        data: { code: room.code },
      },
    );

    expect(joined.ok()).toBe(true);

    await Promise.all([
      hostPage.goto(`http://localhost:3000/rooms/${room.id}`),
      guestPage.goto(`http://localhost:3000/rooms/${room.id}`),
    ]);

    await expect(
      hostPage.getByText(guest.credentials.username, {
        exact: true,
      }).first(),
    ).toBeVisible();

    await expect(
      guestPage.getByText(host.credentials.username, {
        exact: true,
      }).first(),
    ).toBeVisible();

    const started = await hostContext.request.post(
      `${API_URL}/rooms/${room.id}/start`,
      { headers: hostHeaders },
    );

    expect(started.ok()).toBe(true);

    const vote = {
      tmdbId: 157336,
      type: 'movie',
      decision: 'LIKE',
    };

    const first = await hostContext.request.post(
      `${API_URL}/rooms/${room.id}/votes`,
      {
        headers: hostHeaders,
        data: vote,
      },
    );

    expect(first.ok()).toBe(true);
    expect((await first.json()).matched).toBe(false);

    const second = await guestContext.request.post(
      `${API_URL}/rooms/${room.id}/votes`,
      {
        headers: guestHeaders,
        data: vote,
      },
    );

    expect(second.ok()).toBe(true);
    expect((await second.json()).matched).toBe(true);

    for (const page of [hostPage, guestPage]) {
      await expect(
        page.getByText('Interstellar', { exact: true }).first(),
      ).toBeVisible();

      await expect(
        page.getByText(/match found|it's a match|matched/i).first(),
      ).toBeVisible();
    }

    await logoutViaAPI(hostPage);
    await logoutViaAPI(guestPage);
  } finally {
    await hostContext.close();
    await guestContext.close();
  }
});