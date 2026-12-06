'use client';

import { motion } from 'motion/react';
import {
  Undo2,
  X,
  SkipForward,
  Heart,
} from 'lucide-react';

import type { Decision } from '@/types/api';

interface SwipeActionsProps {
  disabled: boolean;
  canUndo: boolean;
  hasMovie: boolean;
  onSwipe: (decision: Decision) => void;
  onUndo: () => void;
}

export function SwipeActions({
  disabled,
  canUndo,
  hasMovie,
  onSwipe,
  onUndo,
}: SwipeActionsProps) {
  const actions = [
    {
      label: 'Undo',
      shortcut: 'Z',
      icon: Undo2,
      color: 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20',
      action: onUndo,
      disabled: !canUndo,
    },
    {
      label: 'Dislike',
      shortcut: 'Left',
      icon: X,
      color: 'border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20',
      action: () => onSwipe('DISLIKE'),
      disabled: !hasMovie,
    },
    {
      label: 'Skip',
      shortcut: 'Space',
      icon: SkipForward,
      color: 'border-zinc-700 bg-zinc-800/50 text-zinc-400 hover:bg-zinc-800',
      action: () => onSwipe('SKIP'),
      disabled: !hasMovie,
    },
    {
      label: 'Like',
      shortcut: 'Right',
      icon: Heart,
      color: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20',
      action: () => onSwipe('LIKE'),
      disabled: !hasMovie,
    },
  ];

  return (
    <div className="flex items-start justify-center gap-4 sm:gap-6">
      {actions.map((action) => (
        <div
          key={action.label}
          className="flex flex-col items-center gap-2"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            whileHover={{ scale: 1.07 }}
            disabled={disabled || action.disabled}
            onClick={action.action}
            aria-label={action.label}
            className={`flex size-14 items-center justify-center rounded-full border transition disabled:opacity-30 sm:size-16 ${action.color}`}
          >
            <action.icon className="size-6 sm:size-7" />
          </motion.button>

          <span className="text-xs font-medium text-zinc-400">
            {action.label}
          </span>

          <kbd className="hidden rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-600 sm:block">
            {action.shortcut}
          </kbd>
        </div>
      ))}
    </div>
  );
}