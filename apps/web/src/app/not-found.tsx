import Link from 'next/link';
import {
  Clapperboard,
  ArrowLeft,
  Compass,
} from 'lucide-react';

import { Logo } from '@/components/shared/logo';

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-zinc-950 px-6 py-12 text-center text-white">
      <div className="absolute -z-10 size-96 rounded-full bg-violet-600/10 blur-[120px]" />

      <div className="mb-12">
        <Logo />
      </div>

      <Clapperboard className="mb-5 size-16 text-violet-400" />

      <p className="text-gradient text-8xl font-black tracking-tighter sm:text-9xl">
        404
      </p>

      <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
        This scene is missing.
      </h1>

      <p className="mt-4 max-w-md leading-relaxed text-zinc-400">
        The page you are looking for did not make
        the final cut. Let&apos;s find something better.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3.5 text-sm font-semibold hover:bg-violet-500"
        >
          <ArrowLeft className="size-4" />
          Back to home
        </Link>

        <Link
          href="/discover"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-medium hover:bg-white/10"
        >
          <Compass className="size-4" />
          Discover movies
        </Link>
      </div>
    </main>
  );
}