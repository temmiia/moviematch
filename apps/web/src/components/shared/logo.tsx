import Image from 'next/image';
import Link from 'next/link';

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="MovieMatch home"
      className="group inline-flex shrink-0 items-center gap-2.5"
    >
      <Image
        src="/branding/moviematch.svg"
        alt=""
        width={40}
        height={40}
        unoptimized
        className="shrink-0 transition-transform duration-500 ease-out group-hover:-rotate-6 group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none"
      />

      <span className="text-xl font-extrabold tracking-tight text-white">
        Movie<span className="text-violet-400">Match</span>
      </span>
    </Link>
  );
}