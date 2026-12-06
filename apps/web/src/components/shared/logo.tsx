import Link from 'next/link';

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="MovieMatch home"
      className="inline-flex shrink-0 items-center gap-3"
    >
      <div className="size-10 shrink-0 drop-shadow-lg">
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="size-full"
        >
          <rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            fill="#7c3aed"
          />

          <rect
            x="15"
            y="14"
            width="34"
            height="36"
            rx="4"
            fill="none"
            stroke="white"
            strokeWidth="2.8"
          />

          <path
            d="M22 14 V50 M42 14 V50 M15 25 H22 M15 39 H22 M42 25 H49 M42 39 H49"
            stroke="white"
            strokeWidth="2.5"
          />

          <path
            d="M32 40 L25 33 C20 26 29 23 32 29 C35 23 44 26 39 33 Z"
            fill="white"
          />
        </svg>
      </div>

      <span className="text-xl font-bold tracking-tight text-white">
        Movie<span className="text-violet-400">Match</span>
      </span>
    </Link>
  );
}