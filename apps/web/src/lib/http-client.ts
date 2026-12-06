export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NetworkError';
  }
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout = 20_000,
): Promise<Response> {
  const timeoutSignal = AbortSignal.timeout(timeout);

  const signal = options.signal
    ? AbortSignal.any([
        options.signal,
        timeoutSignal,
      ])
    : timeoutSignal;

  try {
    const response = await fetch(url, {
      ...options,
      signal,
    });

    return response;
  } catch (error) {
    if (options.signal?.aborted) {
      throw error;
    }

    if (timeoutSignal.aborted) {
      throw new NetworkError(
        'The request timed out. Please try again.',
      );
    }

    throw new NetworkError(
      'Unable to reach the server. Check your connection.',
    );
  }
}