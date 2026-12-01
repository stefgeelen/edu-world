import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/*
 * The two kinds of answer buttons of the tap-the-answer exercises: a word
 * (coloured, like Lijnen en hoeken) and a picture card. Both turn green when
 * right and red when wrong.
 */

type Look = 'idle' | 'correct' | 'wrong';

const WORD_COLOURS = [
  'from-blue-500 to-blue-600 border-blue-700',
  'from-violet-500 to-violet-600 border-violet-700',
  'from-teal-500 to-teal-600 border-teal-700',
];

export function WordChoice({ children, look, index, disabled, onClick }: {
  children: ReactNode;
  look: Look;
  index: number;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'relative flex min-h-16 items-center justify-center overflow-hidden rounded-3xl border-b-[6px] px-3 py-2 text-lg font-black text-white shadow-lg md:min-h-20 md:text-xl',
        look === 'correct' ? 'border-green-700 bg-gradient-to-br from-green-400 to-emerald-600' :
        look === 'wrong' ? 'border-red-800 bg-gradient-to-br from-rose-500 to-red-700' :
        `bg-gradient-to-br ${WORD_COLOURS[index % WORD_COLOURS.length]}`,
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 rounded-t-3xl bg-white/20" />
      <span className="relative z-10 drop-shadow-sm">{children}</span>
    </motion.button>
  );
}

export function CardChoice({ children, look, label, disabled, onClick, className }: {
  children: ReactNode;
  look: Look;
  label: string;
  disabled: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        'overflow-hidden rounded-3xl border-4 bg-[#1c1134]/70 p-1.5 shadow-lg transition-colors',
        look === 'correct' ? 'border-emerald-400 bg-emerald-500/20' :
        look === 'wrong' ? 'border-rose-400 bg-rose-500/20' :
        'border-[#3b2d71] hover:border-[#a78bfa]',
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

/** The big dark card a drawing sits on. */
export function FigureCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('w-full overflow-hidden rounded-[2.5rem] border-2 border-[#3b2d71] bg-[#1c1134]/60 p-3 shadow-[0_20px_60px_rgba(0,0,0,0.3)] backdrop-blur-sm md:p-4', className)}>
      {children}
    </div>
  );
}

export function TryAgain() {
  return <p className="text-sm font-bold uppercase tracking-wide text-orange-300">Bijna! Probeer nog eens.</p>;
}
