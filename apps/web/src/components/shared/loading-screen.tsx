import { Film } from 'lucide-react';

export function LoadingScreen({
  fullScreen = false,
}: {
  fullScreen?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-5 bg-zinc-950 text-white ${
        fullScreen ? 'min-h-dvh' : 'min-h-[65vh]'
      }`}
    >
      <div className="relative flex size-20 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-violet-500/15" />

        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-violet-400 motion-reduce:animate-none" />

        <Film className="size-8 text-violet-400" />
      </div>

      <div className="text-center">
        <p className="font-semibold">MovieMatch</p>

        <p className="mt-2 text-sm text-zinc-500">
          Preparing your next movie experience...
        </p>
      </div>
    </div>
  );
}