import { io } from 'socket.io-client';

const base = 'http://localhost:4000/api';
const roomId = process.argv[2];

if (!roomId) {
  throw new Error('Room ID is required');
}

async function request(path, token, body) {
  const response = await fetch(`${base}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
    },
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }

  return response.json();
}

async function login(email, password) {
  return request('/auth/login', null, { email, password });
}

async function connect(token) {
  const socket = io('http://localhost:4000/matching', {
    auth: { token },
    reconnection: false,
    autoConnect: false,
    timeout: 5000,
  });

  try {
    await new Promise((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
      socket.connect();
    });

    const result = await socket
      .timeout(5000)
      .emitWithAck('room:subscribe', roomId);

    if (!result.success) {
      throw new Error('Subscription failed');
    }

    return socket;
  } catch (error) {
    socket.disconnect();
    throw error;
  }
}

function waitForMatch(socket) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Match event timeout')),
      15000,
    );

    socket.once('match:found', (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

let hostSocket;
let guestSocket;

try {
  const host = await login(
    'test@moviematch.local',
    'MovieMatch123!',
  );

  const guest = await login(
    'friend@moviematch.local',
    'MovieFriend123!',
  );

  hostSocket = await connect(host.accessToken);
  guestSocket = await connect(guest.accessToken);

  console.log('PASS: Both clients subscribed');

  hostSocket.on('vote:updated', (data) => {
    console.log('Host received vote update:', data);
  });

  guestSocket.on('vote:updated', (data) => {
    console.log('Guest received vote update:', data);
  });

  const vote = {
    tmdbId: 157336,
    type: 'movie',
    decision: 'LIKE',
  };

  const first = await request(
    `/rooms/${roomId}/votes`,
    host.accessToken,
    vote,
  );

  if (first.matched) {
    throw new Error('Unexpected early match');
  }

  console.log('PASS: First vote did not create a match');

  const [hostEvent, guestEvent, second] = await Promise.all([
    waitForMatch(hostSocket),
    waitForMatch(guestSocket),
    request(
      `/rooms/${roomId}/votes`,
      guest.accessToken,
      vote,
    ),
  ]);

  if (
    !second.matched ||
    !second.match ||
    hostEvent.match.id !== second.match.id ||
    guestEvent.match.id !== second.match.id
  ) {
    throw new Error('Match verification failed');
  }

  const room = await request(
    `/rooms/${roomId}`,
    host.accessToken,
  );

  if (room.status !== 'MATCHED') {
    throw new Error('Invalid final room status');
  }

  console.log('PASS: Both clients received match:found');
  console.log("IT'S A MATCH:", second.match.movie.title);
  console.log('PASS: Room status is MATCHED');
} finally {
  hostSocket?.disconnect();
  guestSocket?.disconnect();
}