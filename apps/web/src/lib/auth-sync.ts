type AuthEvent = 'login' | 'logout';

const CHANNEL_NAME = 'moviematch-auth';
const LOCK_NAME = 'moviematch-auth-operation';

export async function withAuthLock<T>(
  operation: () => Promise<T>,
): Promise<T> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.locks
  ) {
    return navigator.locks.request(
      LOCK_NAME,
      { mode: 'exclusive' },
      operation,
    );
  }

  return operation();
}

export function publishAuthEvent(event: AuthEvent) {
  if (typeof BroadcastChannel === 'undefined') {
    return;
  }

  const channel = new BroadcastChannel(CHANNEL_NAME);

  channel.postMessage({ type: event });
  channel.close();
}

export function subscribeToAuthEvents(
  listener: (event: AuthEvent) => void,
): () => void {
  if (typeof BroadcastChannel === 'undefined') {
    return () => {};
  }

  const channel = new BroadcastChannel(CHANNEL_NAME);

  channel.onmessage = (event) => {
    const type = event.data?.type;

    if (type === 'login' || type === 'logout') {
      listener(type);
    }
  };

  return () => channel.close();
}