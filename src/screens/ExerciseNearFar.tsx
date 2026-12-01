import { useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useGame } from '@/context/GameContext';
import { ExerciseShell } from '@/components/exercise/ExerciseShell';
import { ExercisePrompt } from '@/components/exercise/ExerciseParts';
import { CardChoice, FigureCard, TryAgain, WordChoice } from '@/components/exercise/ChoiceButtons';
import { NearFarPhoto } from '@/components/exercise/NearFarPhoto';
import { useAnswerRun } from '@/hooks/useAnswerRun';
import { explainNearFar } from '@/data/exerciseExplanations';
import { generateNearFarRun, type NearFarQuestion, type NearFarWord } from '@/lib/nearFarQuestions';

/*
 * Dichtbij of ver? (Meetkunde, 2de leerjaar, worksheet "Blok 4"): photos of
 * the child's own Buddy, taken from close by or from far away. Six
 * questions: pick the photo from close by / far away out of two, name one
 * photo, and at the end pick the nearest / farthest out of three.
 */

type Answer = number | NearFarWord;

export function ExerciseNearFar() {
  const { buddy } = useGame();
  const buddyArt = buddy.art.happy;
  const [questions] = useState(generateNearFarRun);
  const run = useAnswerRun<NearFarQuestion, Answer>({ questions, isRight: (q, a) => a === q.answer });
  const { question, index, selected, status, lives } = run;

  return (
    <ExerciseShell progress={run.progress} lives={lives} onClose={run.close} explain={explainNearFar(question)}>
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="relative z-10 flex min-h-full flex-col items-center px-4 pb-10">
          <ExercisePrompt className="mb-6">{question?.prompt}</ExercisePrompt>

          {question && (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex w-full max-w-2xl flex-col items-center gap-6"
            >
              {question.format === 'pick' ? (
                <div className={cn('grid w-full gap-4', question.photos.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2')}>
                  {question.photos.map((distance, i) => (
                    <CardChoice
                      key={i}
                      label={`Foto ${i + 1}`}
                      look={run.look(selected === i)}
                      disabled={status !== 'idle'}
                      onClick={() => run.answer(i)}
                      className={question.photos.length === 3 ? 'mx-auto w-full max-w-[16rem] sm:max-w-none' : 'mx-auto w-full max-w-[20rem] sm:max-w-none'}
                    >
                      <NearFarPhoto scene={question.scene} distance={distance} buddyArt={buddyArt} />
                    </CardChoice>
                  ))}
                </div>
              ) : (
                <>
                  <FigureCard className="max-w-md">
                    <NearFarPhoto scene={question.scene} distance={question.distance} buddyArt={buddyArt} label="Foto" />
                  </FigureCard>
                  <div className="grid w-full max-w-md grid-cols-2 gap-3 md:gap-4">
                    {question.options.map((option, i) => (
                      <WordChoice
                        key={option}
                        index={i}
                        look={run.look(selected === option)}
                        disabled={status !== 'idle'}
                        onClick={() => run.answer(option)}
                      >
                        {option}
                      </WordChoice>
                    ))}
                  </div>
                </>
              )}

              {status === 'incorrect' && lives > 0 && <TryAgain />}
            </motion.div>
          )}
        </div>
      </div>
    </ExerciseShell>
  );
}
