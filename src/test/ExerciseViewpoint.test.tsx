import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';

// Question logic is covered in viewpointQuestions.test.ts; this file covers
// the three ways of answering, the Buddy on the plan and what a run pays.

const navigateMock = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateMock };
});
vi.mock('@/hooks/useExerciseId', () => ({ useExerciseId: () => 'ex-view' }));
vi.mock('@/hooks/useRecordIncompleteExercise', () => ({ useRecordIncompleteExercise: () => vi.fn() }));
const completeMock = vi.fn();
vi.mock('@/hooks/useCompleteExercise', () => ({
  useCompleteExercise: () => ({ mutate: completeMock }),
  useCurrentChild: () => ({ data: { id: 'child-1', grade: 2 } }),
}));
vi.mock('@/lib/confetti', () => ({ triggerConfetti: vi.fn() }));
vi.mock('@/context/GameContext', async () => {
  const { BUDDY_SPECIES } = await import('@/lib/buddy/species');
  return { useGame: () => ({ buddy: BUDDY_SPECIES.vosje }) };
});
vi.mock('@/hooks/useBuddyMessage', () => ({ useBuddyMessage: () => ({ getMessage: () => null, hasAvatar: false }) }));

let runMock: unknown = null;
vi.mock('@/lib/viewpointQuestions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/viewpointQuestions')>();
  return { ...actual, generateViewpointRun: () => (runMock as ReturnType<typeof actual.generateViewpointRun>) ?? actual.generateViewpointRun() };
});

import { ExerciseViewpoint } from '@/screens/ExerciseViewpoint';
import { sideQuestion, whatQuestion, whereQuestion, type Layout, type ViewpointQuestion } from '@/lib/viewpointQuestions';

const WORKSHEET: Layout = [
  { kind: 'bottle', x: 0, y: -1 },
  { kind: 'box', x: 0, y: 0 },
  { kind: 'apple', x: 0, y: 1 },
];
const what = whatQuestion(WORKSHEET, 3);
const where = whereQuestion(WORKSHEET, 1);
const side = sideQuestion(WORKSHEET)!;
const RUN: ViewpointQuestion[] = [side, what, where, side, what, where];

function answerRight(q: ViewpointQuestion) {
  if (q.format === 'side') fireEvent.click(screen.getByText(q.answer).closest('button')!);
  if (q.format === 'what') fireEvent.click(screen.getByLabelText(`Tekening ${q.answer + 1}`));
  if (q.format === 'where') fireEvent.click(screen.getByTestId(`spot-${q.answer}`));
}

describe('ExerciseViewpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    runMock = RUN;
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('"what": the Buddy stands on the spot and four drawings of the table are offered', () => {
    runMock = [what];
    render(<ExerciseViewpoint />);
    expect(screen.getByText('Je staat op 3. Wat zie je?')).toBeInTheDocument();
    expect(screen.getByTestId('plan-buddy')).toBeInTheDocument();
    expect(screen.getAllByTestId('table-side-view')).toHaveLength(4);
    // The right drawing from 3: appel left, doos in the middle, fles right.
    if (what.format !== 'what') throw new Error();
    const right = screen.getByLabelText(`Tekening ${what.answer + 1}`);
    expect(right.querySelector('[data-testid="table-side-view"]')).toHaveAttribute('data-view', 'apple|box|bottle');
  });

  it('"side": the Buddy looks over the table and the two named things are ringed and named', () => {
    runMock = [side];
    render(<ExerciseViewpoint />);
    if (side.format !== 'side') throw new Error();
    expect(screen.getByTestId('look-beam')).toBeInTheDocument();
    for (const kind of side.things) {
      expect(screen.getByTestId(`plan-thing-${kind}`)).toHaveAttribute('data-highlight', 'true');
    }
    const other = WORKSHEET.find((t) => !side.things.includes(t.kind))!;
    expect(screen.getByTestId(`plan-thing-${other.kind}`)).not.toHaveAttribute('data-highlight');
  });

  it('"where": tapping the wrong number costs a heart and the question stays', () => {
    runMock = [where];
    render(<ExerciseViewpoint />);
    expect(screen.queryByTestId('plan-buddy')).not.toBeInTheDocument();
    expect(screen.queryByTestId('look-beam')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('spot-3'));
    expect(screen.getByText('Bijna! Probeer nog eens.')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1500); });
    expect(screen.getByText('Op welk nummer sta je als je dit ziet?')).toBeInTheDocument();
    expect(screen.queryByText('Bijna! Probeer nog eens.')).not.toBeInTheDocument();
  });

  it('six right answers (word, drawing, number) pay through complete_exercise with 3 stars', () => {
    render(<ExerciseViewpoint />);
    for (const q of RUN) {
      expect(screen.getByText(q.prompt)).toBeInTheDocument();
      answerRight(q);
      act(() => { vi.advanceTimersByTime(1200); });
    }
    expect(completeMock).toHaveBeenCalledWith(expect.objectContaining({ exerciseId: 'ex-view', stars: 3, score: 6, maxScore: 6 }));
    expect(navigateMock).toHaveBeenCalled();
  });

  it('three mistakes end the run without paying', () => {
    runMock = [where];
    render(<ExerciseViewpoint />);
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByTestId('spot-2'));
      act(() => { vi.advanceTimersByTime(1500); });
    }
    expect(completeMock).not.toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalled();
  });
});
