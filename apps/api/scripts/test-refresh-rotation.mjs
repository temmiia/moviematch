import assert from 'node:assert/strict';

const BASE_URL = 'http://localhost:4000/api';

function getCookie(response) {
  const header = response.headers.getSetCookie().find(
    (value) => value.startsWith('refresh_token='),
  );

  assert.ok(header, 'Refresh cookie is missing');

  return header.split(';')[0];
}

async function post(path, options = {}) {
  return fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
    ...options,
  });
}

let activeCookie;

try {
  const login = await post('/auth/login', {
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: process.env.TEST_EMAIL,
      password: process.env.TEST_PASSWORD,
    }),
  });

  assert.equal(login.status, 200, 'Login failed');

  const oldCookie = getCookie(login);
  activeCookie = oldCookie;

  console.log('PASS: Login successful');

  const responses = await Promise.all([
    post('/auth/refresh', {
      headers: { Cookie: oldCookie },
    }),
    post('/auth/refresh', {
      headers: { Cookie: oldCookie },
    }),
  ]);

  const successful = responses.find(
    (response) => response.status === 200,
  );

  if (successful) {
    activeCookie = getCookie(successful);
  }

  const statuses = responses.map(
    (response) => response.status,
  ).sort((a, b) => a - b);

  console.log('Concurrent refresh statuses:', statuses);

  assert.deepEqual(statuses, [200, 401]);

  console.log('PASS: Only one refresh succeeded');

  const reused = await post('/auth/refresh', {
    headers: { Cookie: oldCookie },
  });

  assert.equal(reused.status, 401);

  console.log('PASS: Old refresh token rejected');

  const rotated = await post('/auth/refresh', {
    headers: { Cookie: activeCookie },
  });

  assert.equal(rotated.status, 200);

  activeCookie = getCookie(rotated);

  console.log('PASS: Replacement token is valid');

  const logout = await post('/auth/logout', {
    headers: { Cookie: activeCookie },
  });

  assert.equal(logout.status, 200);

  const revoked = await post('/auth/refresh', {
    headers: { Cookie: activeCookie },
  });

  assert.equal(revoked.status, 401);

  console.log('PASS: Logout revoked the refresh token');

  activeCookie = undefined;

  console.log('\nAll refresh rotation tests passed.');
} finally {
  if (activeCookie) {
    await post('/auth/logout', {
      headers: { Cookie: activeCookie },
    }).catch(() => {});
  }
}