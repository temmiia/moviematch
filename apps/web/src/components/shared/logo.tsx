import Link from 'next/link';
import { Film } from 'lucide-react';

export function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-3"
    >
      <div className="flex size-10 items-center justify-center rounded-xl bg-violet-600 shadow-lg shadow-violet-600/25">
        <Film className="size-5 text-white" />
      </div>

      <span className="text-xl font-bold tracking-tight text-white">
        Movie<span className="text-violet-400">Match</span>
      </span>
    </Link>
  );
}