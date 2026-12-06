import Image from 'next/image';

export function TmdbAttribution() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <a
        href="https://www.themoviedb.org/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="The Movie Database"
        className="shrink-0"
      >
        <Image
          src="/branding/tmdb.svg"
          alt="The Movie Database"
          width={85}
          height={28}
          className="h-auto w-[85px]"
          unoptimized
        />
      </a>

      <p className="max-w-md text-xs leading-relaxed text-zinc-500">
        This product uses the TMDB API but is not
        endorsed or certified by TMDB.
      </p>
    </div>
  );
}