import { useSearchParams } from 'react-router-dom';
import { useCurrentChild } from '@/hooks/useCompleteExercise';

/** Query parameter that opens an exercise from a lower grade (Herhalen). */
export const REVIEW_GRADE_PARAM = 'leerjaar';

/**
 * The grade whose version of the exercise to load: the child's own grade, or
 * the lower grade a Herhalen tile asked for (`?leerjaar=1`). Grade alone
 * tells two rows with the same route apart.
 */
export function useExerciseGrade(): number {
  return useExerciseGradeState().grade;
}

/**
 * The grade plus whether it is final: false while the child is still loading
 * (the grade is then a guess of 1). A failed or offline load counts as final.
 */
export function useExerciseGradeState(): { grade: number; ready: boolean } {
  const childQuery = useCurrentChild();
  const [params] = useSearchParams();
  const asked = Number(params.get(REVIEW_GRADE_PARAM));
  if (Number.isInteger(asked) && asked >= 1 && asked <= 6) return { grade: asked, ready: true };
  return { grade: childQuery.data?.grade ?? 1, ready: settled(childQuery) };
}

/** A query whose answer will not change any more: loaded, failed once, or paused offline. */
export function settled(query: { isPending: boolean; failureCount: number; fetchStatus: string }): boolean {
  return !query.isPending || query.failureCount > 0 || query.fetchStatus === 'paused';
}
