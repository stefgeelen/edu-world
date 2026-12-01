import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { triggerConfetti } from '@/lib/confetti';
import { useCompleteExercise } from '@/hooks/useCompleteExercise';
import { useExerciseId } from '@/hooks/useExerciseId';
import { exerciseExitPath } from '@/routes/paths';

/**
 * The game loop of a tap-the-answer exercise without a mode picker (Dichtbij
 * of ver, Wat zie je?): a fixed run of questions, 3 hearts, one tap per try.
 * A right answer moves on; a wrong one costs a heart and the question stays.
 * All right → complete_exercise with 1–3 stars. Game-over pays nothing (the
 * screen just goes back; ExerciseShell keeps it for the parent portal).
 * Unlike useTapRounds (kleuters) the Buddy says nothing by itself.
 */
export function useAnswerRun<Q, A>({ questions, isRight }: {
  questions: Q[];
  isRight: (question: Q, answer: A) => boolean;
}) {
  const navigate = useNavigate();
  const exerciseId = useExerciseId();
  const completeExercise = useCompleteExercise();

  const startTime = useRef(Date.now());
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<A | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [lives, setLives] = useState(3);

  const question = questions[index] as Q | undefined;
  const progress = questions.length ? (index + (status === 'correct' ? 1 : 0)) * (100 / questions.length) : 0;

  const answer = (value: A) => {
    if (!question || status !== 'idle') return;
    setSelected(value);
    if (isRight(question, value)) {
      setStatus('correct');
      triggerConfetti('small', { colors: ['#ec4899', '#22d3ee', '#fbbf24'], originY: 0.5 });
      timer.current = setTimeout(() => {
        if (index + 1 >= questions.length) {
          if (exerciseId) {
            const timeSpent = Math.round((Date.now() - startTime.current) / 1000);
            completeExercise.mutate({ exerciseId, score: questions.length, maxScore: questions.length, stars: lives, timeSpent });
          }
          navigate(exerciseExitPath());
        } else {
          setIndex(index + 1);
          setSelected(null);
          setStatus('idle');
        }
      }, 1200);
    } else {
      setStatus('incorrect');
      const nextLives = lives - 1;
      setLives(nextLives);
      timer.current = setTimeout(() => {
        if (nextLives <= 0) {
          navigate(exerciseExitPath());
        } else {
          setSelected(null);
          setStatus('idle');
        }
      }, 1500);
    }
  };

  /** How an answer looks right now: green when it was right, red when it was wrong. */
  const look = (isSelected: boolean): 'idle' | 'correct' | 'wrong' =>
    status === 'correct' && isSelected ? 'correct' : status === 'incorrect' && isSelected ? 'wrong' : 'idle';

  return {
    question,
    index,
    selected,
    status,
    lives,
    progress,
    answer,
    look,
    close: () => navigate(exerciseExitPath()),
  };
}
