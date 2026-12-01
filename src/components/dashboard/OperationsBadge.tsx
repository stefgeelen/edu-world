import { cn } from '@/lib/utils';
import type { ExerciseOperations } from '@/data/exerciseTypes';

/**
 * Small pill under a calculating exercise's title: "+ en −", "alleen +",
 * "alleen −". The tile's aria-label says it in words (operations.spoken).
 */
export function OperationsBadge({ operations, muted = false, className }: {
  operations: ExerciseOperations;
  muted?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-black leading-none whitespace-nowrap',
        muted ? 'border-white/10 text-white/40' : 'border-sky-300/40 bg-sky-400/10 text-sky-200',
        className
      )}
    >
      {operations.label}
    </span>
  );
}
