'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{
        margin: 0,
        background: '#09090b',
        color: '#fafafa',
        fontFamily: 'Arial, sans-serif',
      }}>
        <main style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          textAlign: 'center',
          padding: 24,
          boxSizing: 'border-box',
        }}>
          <h1 style={{ color: '#a78bfa' }}>
            MovieMatch
          </h1>

          <h2>Unexpected application error</h2>

          <p style={{ color: '#a1a1aa' }}>
            Please try restarting this page.
          </p>

          <button
            onClick={reset}
            style={{
              marginTop: 16,
              padding: '14px 28px',
              borderRadius: 12,
              border: 0,
              color: 'white',
              background: '#7c3aed',
              cursor: 'pointer',
            }}
          >
            Try again
          </button>

          {error.digest && (
            <p style={{
              color: '#71717a',
              fontSize: 12,
            }}>
              Reference: {error.digest}
            </p>
          )}
        </main>
      </body>
    </html>
  );
}