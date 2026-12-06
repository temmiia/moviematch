import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

const BASE = 'http://localhost:4000/api';

const suffix = randomBytes(5).toString('hex');

let accessToken;
let refreshCookie;
let swipeId;
let watchlistId;
let passed = 0;

function pass(message) {
  passed++;
  console.log(`PASS: ${message}`);
}

async function request(
  path,
  {
    method = 'GET',
    body,
    auth = true,
    cookie = false,
    status = 200,
  } = {},
) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth && accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  if (cookie && refreshCookie) {
    headers.Cookie = refreshCookie;
  }

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });

  const text = await response.text();

  assert.equal(
    response.status,
    status,
    `${method} ${path}: expected HTTP ${status}`,
  );

  const newCookie = response.headers.getSetCookie().find(
    (value) => value.startsWith('refresh_token='),
  );

  if (newCookie) {
    refreshCookie = newCookie.split(';')[0];
  }

  return text ? JSON.parse(text) : undefined;
}

const movie = {
  tmdbId: 157336,
  type: 'movie',
};

try {
  await request('/health', { auth: false });

  pass('Health endpoint');

  await request('/auth/me', {
    auth: false,
    status: 401,
  });

  pass('Protected endpoints reject anonymous users');

  const credentials = {
    email: `smoke-${suffix}@example.com`,
    username: `smoke_${suffix}`,
    password: randomBytes(24).toString('hex') + 'Aa1!',
  };

  const registration = await request('/auth/register', {
    method: 'POST',
    body: credentials,
    auth: false,
    status: 201,
  });

  accessToken = registration.accessToken;

  assert.ok(accessToken);
  assert.ok(refreshCookie);
  assert.equal(registration.user.email, credentials.email);

  pass('User registration');

  const me = await request('/auth/me');

  assert.equal(me.id, registration.user.id);
  assert.equal(me.username, credentials.username);
  assert.ok(!('passwordHash' in me));

  pass('Authenticated profile');

  const catalog = await request('/movies/popular?type=movie');

  assert.ok(Array.isArray(catalog.results));
  assert.ok(catalog.results.length > 0);

  pass('TMDB popular catalog');

  const details = await request('/movies/movie/157336');

  assert.equal(details.tmdbId, movie.tmdbId);
  assert.ok(details.title);

  pass('Movie details');

  const search = await request(
    '/movies/search?type=movie&query=Interstellar',
  );

  assert.ok(
    search.results.some(
      (item) => item.tmdbId === movie.tmdbId,
    ),
  );

  pass('Movie search');

  const swipe = await request('/swipes', {
    method: 'POST',
    body: {
      ...movie,
      decision: 'LIKE',
    },
    status: 201,
  });

  swipeId = swipe.id;

  assert.equal(swipe.decision, 'LIKE');

  pass('Create movie swipe');

  const swipeStats = await request('/swipes/stats');

  assert.equal(swipeStats.total, 1);
  assert.equal(swipeStats.likes, 1);

  pass('Swipe statistics');

  const history = await request('/swipes?decision=LIKE');

  assert.ok(
    history.results.some(
      (item) => item.id === swipeId,
    ),
  );

  pass('Swipe history filtering');

  await request(`/swipes/${swipeId}`, {
    method: 'DELETE',
  });

  swipeId = undefined;

  const emptyStats = await request('/swipes/stats');

  assert.equal(emptyStats.total, 0);

  pass('Undo swipe');

  const saved = await request('/watchlist', {
    method: 'POST',
    body: movie,
    status: 201,
  });

  watchlistId = saved.id;

  assert.equal(saved.watched, false);

  pass('Add movie to watchlist');

  await request('/watchlist', {
    method: 'POST',
    body: movie,
    status: 201,
  });

  const savedList = await request('/watchlist');

  assert.equal(savedList.total, 1);

  pass('Duplicate watchlist entries prevented');

  const watched = await request(
    `/watchlist/${watchlistId}`,
    {
      method: 'PATCH',
      body: { watched: true },
    },
  );

  assert.equal(watched.watched, true);

  pass('Mark movie as watched');

  const watchlistStats = await request('/watchlist/stats');

  assert.equal(watchlistStats.total, 1);
  assert.equal(watchlistStats.watched, 1);
  assert.equal(watchlistStats.completionRate, 100);

  pass('Watchlist statistics');

  const watchedList = await request(
    '/watchlist?status=watched',
  );

  assert.equal(watchedList.total, 1);

  const unwatchedList = await request(
    '/watchlist?status=unwatched',
  );

  assert.equal(unwatchedList.total, 0);

  pass('Watchlist filters');

  await request(`/watchlist/${watchlistId}`, {
    method: 'DELETE',
  });

  watchlistId = undefined;

  const emptyWatchlist = await request('/watchlist');

  assert.equal(emptyWatchlist.total, 0);

  pass('Remove saved movie');

  const refreshed = await request('/auth/refresh', {
    method: 'POST',
    auth: false,
    cookie: true,
  });

  accessToken = refreshed.accessToken;

  assert.ok(accessToken);

  pass('Refresh authenticated session');

  const previousCookie = refreshCookie;

  await request('/auth/logout', {
    method: 'POST',
    auth: false,
    cookie: true,
  });

  refreshCookie = previousCookie;

  await request('/auth/refresh', {
    method: 'POST',
    auth: false,
    cookie: true,
    status: 401,
  });

  refreshCookie = undefined;

  pass('Logout revokes refresh token');

  console.log(`\nAll ${passed} API smoke checks passed.`);
} finally {
  if (swipeId) {
    await request(`/swipes/${swipeId}`, {
      method: 'DELETE',
    }).catch(() => {});
  }

  if (watchlistId) {
    await request(`/watchlist/${watchlistId}`, {
      method: 'DELETE',
    }).catch(() => {});
  }

  if (refreshCookie) {
    await request('/auth/logout', {
      method: 'POST',
      auth: false,
      cookie: true,
    }).catch(() => {});
  }
}