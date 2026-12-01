import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';

// Question logic is covered in nearFarQuestions.test.ts; this file covers the
// photos of the child's own Buddy, both ways of answering and what a run pays.

const navigateMock = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateMock };
});
vi.mock('@/hooks/useExerciseId', () => ({ useExerciseId: () => 'ex-near' }));
vi.mock('@/hooks/useRecordIncompleteExercise', () => ({ useRecordIncompleteExercise: () => vi.fn() }));
const completeMock = vi.fn();
vi.mock('@/hooks/useCompleteExercise', () => ({
  useCompleteExercise: () => ({ mutate: completeMock }),
  useCurrentChild: () => ({ data: { id: 'child-1', grade: 2 } }),
}));
vi.mock('@/lib/confetti', () => ({ triggerConfetti: vi.fn() }));
vi.mock('@/context/GameContext', async () => {
  const { BUDDY_SPECIES } = await import('@/lib/buddy/species');
  return { useGame: () => ({ buddy: BUDDY_SPECIES.prikkel }) };
});
vi.mock('@/hooks/useBuddyMessage', () => ({ useBuddyMessage: () => ({ getMessage: () => null, hasAvatar: false }) }));

let runMock: unknown = null;
vi.mock('@/lib/nearFarQuestions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/nearFarQuestions')>();
  return { ...actual, generateNearFarRun: () => (runMock as ReturnType<typeof actual.generateNearFarRun>) ?? actual.generateNearFarRun() };
});

import { ExerciseNearFar } from '@/screens/ExerciseNearFar';
import { BUDDY_SPECIES } from '@/lib/buddy/species';
import { makeScene, nameQuestion, pickQuestion, type NearFarQuestion } from '@/lib/nearFarQuestions';

const pick2 = pickQuestion(makeScene('goal'), false, 'close');
const name = nameQuestion(makeScene('tree'), 'far');
const pick3 = pickQuestion(makeScene('house'), true, 'far');
const RUN: NearFarQuestion[] = [pick2, name, pick2, name, pick3, pick3];

function answerRight(q: NearFarQuestion) {
  if (q.format === 'name') fireEvent.click(screen.getByText(q.answer).closest('button')!);
  else fireEvent.click(screen.getByLabelText(`Foto ${q.answer + 1}`));
}

describe('ExerciseNearFar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    runMock = RUN;
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('shows photos of the child\'s own Buddy, close and far', () => {
    runMock = [pick2];
    render(<ExerciseNearFar />);
    expect(screen.getByText('Welke foto is van dichtbij getrokken?')).toBeInTheDocument();
    const photos = screen.getAllByTestId('near-far-photo');
    expect(photos.map((p) => p.getAttribute('data-distance')).sort()).toEqual(['close', 'far']);
    expect(photos[0].querySelector('image')).toHaveAttribute('href', BUDDY_SPECIES.prikkel.art.happy);
  });

  it('a wrong word costs a heart and the question stays', () => {
    runMock = [name];
    render(<ExerciseNearFar />);
    fireEvent.click(screen.getByText('van dichtbij').closest('button')!);
    expect(screen.getByText('Bijna! Probeer nog eens.')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1500); });
    expect(screen.getByText('Is deze foto van dichtbij of van ver getrokken?')).toBeInTheDocument();
  });

  it('six right answers pay through complete_exercise with 3 stars', () => {
    render(<ExerciseNearFar />);
    for (const q of RUN) {
      expect(screen.getByText(q.prompt)).toBeInTheDocument();
      answerRight(q);
      act(() => { vi.advanceTimersByTime(1200); });
    }
    expect(completeMock).toHaveBeenCalledWith(expect.objectContaining({ exerciseId: 'ex-near', stars: 3, score: 6, maxScore: 6 }));
    expect(navigateMock).toHaveBeenCalled();
  });

  it('three mistakes end the run without paying', () => {
    runMock = [name];
    render(<ExerciseNearFar />);
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByText('van dichtbij').closest('button')!);
      act(() => { vi.advanceTimersByTime(1500); });
    }
    expect(completeMock).not.toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalled();
  });
});
