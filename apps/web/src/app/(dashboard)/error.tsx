'use client';

import { useEffect } from 'react';
import { ErrorScreen } from '@/components/shared/error-screen';

export default function ErrorBoundary({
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
    <ErrorScreen
      onRetry={reset}
      digest={error.digest}
    />
  );
}