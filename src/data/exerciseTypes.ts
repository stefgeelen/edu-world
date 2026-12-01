import {
  Apple,
  BarChart3,
  Blocks,
  BookOpen,
  Boxes,
  Calculator,
  Camera,
  Clock,
  Coins,
  Dice5,
  Divide,
  Ear,
  Eye,
  Grid3x3,
  Hash,
  Home,
  Image,
  LayoutGrid,
  Link2,
  Music,
  Minus,
  Mic,
  PenTool,
  Scale,
  Pencil,
  Puzzle,
  Ruler,
  Search,
  SquareSplitHorizontal,
  Stethoscope,
  Target,
  Triangle,
  Type,
  type LucideIcon,
} from 'lucide-react';
import type { Subject } from '@/hooks/usePracticeMenu';

/** Icon per type of exercise, keyed by the route family ("/exercises/clock"). */
const TYPE_ICON: Record<string, LucideIcon> = {
  '/exercises/math': Calculator,
  '/exercises/bonds': Link2,
  '/exercises/dots': Hash,
  '/exercises/number-line': Ruler,
  '/exercises/comparison': BarChart3,
  '/exercises/compare-objects': Search,
  '/exercises/money': Coins,
  '/exercises/clock': Clock,
  '/exercises/split-box': Boxes,
  '/exercises/subtract-box': Minus,
  '/exercises/sum-split': Puzzle,
  '/exercises/even-odd': Divide,
  '/exercises/half-double': SquareSplitHorizontal,
  '/exercises/number-sense': LayoutGrid,
  '/exercises/times-tables': Grid3x3,
  '/exercises/geometry-terms': Triangle,
  '/exercises/near-far': Camera,
  '/exercises/viewpoint': Eye,
  '/exercises/write-number': Type,
  '/exercises/write-digit': Pencil,
  '/exercises/write-letter': PenTool,
  '/exercises/language': BookOpen,
  '/exercises/sentence-doctor': Stethoscope,
  '/exercises/sound-house': Home,
  '/exercises/picture-word': Image,
  '/exercises/word-maker': Blocks,
  '/exercises/how-many': Apple,
  '/exercises/more-less': Scale,
  '/exercises/number-match': Dice5,
  '/exercises/rhyme': Music,
  '/exercises/first-sound': Mic,
  '/exercises/blend': Ear,
};

export interface SubjectStyle {
  id: Subject;
  label: string;
  icon: LucideIcon;
  /** Header bar and icon squares. */
  gradient: string;
  /** Card background and border. */
  bg: string;
  border: string;
}

/** Same palette as the old trimester screens: one colour per subject. */
export const SUBJECTS: SubjectStyle[] = [
  { id: 'math', label: 'Rekenen', icon: Calculator, gradient: 'from-blue-500 to-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
  { id: 'reading', label: 'Lezen', icon: BookOpen, gradient: 'from-violet-500 to-violet-600', bg: 'bg-violet-50', border: 'border-violet-200' },
  { id: 'writing', label: 'Schrijven', icon: PenTool, gradient: 'from-orange-500 to-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' },
  { id: 'geometry', label: 'Meetkunde', icon: Triangle, gradient: 'from-pink-500 to-pink-600', bg: 'bg-pink-50', border: 'border-pink-200' },
  { id: 'other', label: 'Andere', icon: Target, gradient: 'from-teal-500 to-teal-600', bg: 'bg-teal-50', border: 'border-teal-200' },
];

export function subjectStyle(subject: Subject): SubjectStyle {
  return SUBJECTS.find((s) => s.id === subject) ?? SUBJECTS[SUBJECTS.length - 1];
}

export function exerciseTypeIcon(typeKey: string, subject: Subject): LucideIcon {
  return TYPE_ICON[typeKey] ?? subjectStyle(subject).icon;
}

/**
 * 3de kleuterklas: een prentje in plaats van een icoon, want een kleuter kan
 * de naam van de oefening niet lezen. Zo herkent hij ze aan het prentje.
 */
const TYPE_PICTURE: Record<string, string> = {
  '/exercises/how-many': '🍎',
  '/exercises/more-less': '⚖️',
  '/exercises/number-match': '🎲',
  '/exercises/rhyme': '🐭',
  '/exercises/first-sound': '🗣️',
  '/exercises/blend': '👂',
};

export function exerciseTypePicture(typeKey: string): string | undefined {
  return TYPE_PICTURE[typeKey];
}

/** "rekenoefeningen", "leesoefeningen", ... for "Nog 12 rekenoefeningen tot je ijsje". */
export const SUBJECT_EXERCISES: Record<Subject, string> = {
  math: 'rekenoefeningen',
  reading: 'leesoefeningen',
  writing: 'schrijfoefeningen',
  geometry: 'meetkundeoefeningen',
  other: 'oefeningen',
};

/**
 * Which calculations a type of exercise asks, so a tile can say whether it is
 * only plus, only min, or both mixed ("Sommen tot 10" alone does not say).
 * Sommen reads its row's config.operators (each question picks one at
 * random); the other types always ask the same: Splitsdoos, Getallen splitsen
 * and Splitsen over 10 build a sum, Aftrekdoos takes away.
 */
export interface ExerciseOperations {
  /** "+ en −", "alleen +", "alleen −" */
  label: string;
  /** For screen readers: "plus en min", "alleen plus" */
  spoken: string;
}

const OPERATION_NAMES: Record<string, { sign: string; spoken: string }> = {
  '+': { sign: '+', spoken: 'plus' },
  '-': { sign: '−', spoken: 'min' },
  '−': { sign: '−', spoken: 'min' },
  '*': { sign: '×', spoken: 'maal' },
  '×': { sign: '×', spoken: 'maal' },
  '/': { sign: ':', spoken: 'gedeeld door' },
  '÷': { sign: ':', spoken: 'gedeeld door' },
  ':': { sign: ':', spoken: 'gedeeld door' },
};

const FIXED_OPERATORS: Record<string, string[]> = {
  '/exercises/bonds': ['+'],
  '/exercises/split-box': ['+'],
  '/exercises/sum-split': ['+'],
  '/exercises/subtract-box': ['-'],
};

export function exerciseOperations(typeKey: string, config?: unknown): ExerciseOperations | null {
  let operators = FIXED_OPERATORS[typeKey];
  if (typeKey === '/exercises/math') {
    const fromConfig = config && typeof config === 'object' ? (config as { operators?: unknown }).operators : undefined;
    // Without a config the exercise falls back to plus and min (difficultyConfig).
    operators = Array.isArray(fromConfig) && fromConfig.length ? fromConfig.map(String) : ['+', '-'];
  }
  if (!operators) return null;
  const names = operators
    .map((o) => OPERATION_NAMES[o])
    .filter((n, i, all) => n && all.findIndex((m) => m?.sign === n.sign) === i);
  if (names.length === 0) return null;
  if (names.length === 1) return { label: `alleen ${names[0].sign}`, spoken: `alleen ${names[0].spoken}` };
  const join = (parts: string[]) => `${parts.slice(0, -1).join(', ')} en ${parts[parts.length - 1]}`;
  return { label: join(names.map((n) => n.sign)), spoken: join(names.map((n) => n.spoken)) };
}
