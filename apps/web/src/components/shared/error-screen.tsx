'use client';

import Link from 'next/link';

import {
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';

export function ErrorScreen({
  onRetry,
  digest,
}: {
  onRetry: () => void;
  digest?: string;
}) {
  return (
    <div
      role="alert"
      className="flex min-h-[65vh] flex-col items-center justify-center px-6 py-12 text-center text-white"
    >
      <div className="mb-6 flex size-20 items-center justify-center rounded-3xl bg-rose-500/10">
        <AlertTriangle className="size-9 text-rose-400" />
      </div>

      <h1 className="text-3xl font-bold">
        Something went wrong
      </h1>

      <p className="mt-4 max-w-md text-zinc-400">
        Even the best movies have unexpected plot twists.
        Please try again.
      </p>

      {digest && (
        <p className="mt-3 text-xs text-zinc-500">
          Error reference: {digest}
        </p>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold hover:bg-violet-500"
        >
          <RefreshCw className="size-4" />
          Try again
        </button>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-6 py-3 text-sm hover:bg-white/5"
        >
          <ArrowLeft className="size-4" />
          Back to home
        </Link>
      </div>
    </div>
  );
}