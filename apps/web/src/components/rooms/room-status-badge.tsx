import type { RoomStatus } from '@/types/api';

const styles = {
  WAITING: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  ACTIVE: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  MATCHED: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
  CLOSED: 'bg-zinc-800 text-zinc-400 border-white/10',
};

const labels = {
  WAITING: 'Waiting',
  ACTIVE: 'Active',
  MATCHED: 'Matched',
  CLOSED: 'Closed',
};

export function RoomStatusBadge({
  status,
}: {
  status: RoomStatus;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${styles[status]}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {labels[status]}
    </span>
  );
}