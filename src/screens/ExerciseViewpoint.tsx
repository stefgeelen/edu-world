import { useState } from 'react';
import { motion } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { ExerciseShell } from '@/components/exercise/ExerciseShell';
import { ExercisePrompt } from '@/components/exercise/ExerciseParts';
import { CardChoice, FigureCard, TryAgain, WordChoice } from '@/components/exercise/ChoiceButtons';
import { TablePlan, TableSideView } from '@/components/exercise/ViewpointFigures';
import { useAnswerRun } from '@/hooks/useAnswerRun';
import { explainViewpoint } from '@/data/exerciseExplanations';
import { generateViewpointRun, type SideWord, type Spot, type ViewpointQuestion } from '@/lib/viewpointQuestions';

/*
 * Wat zie je? (Meetkunde, 2de leerjaar, worksheet "Blok 4": "Wat zie je als
 * je op nummer … staat?"). A table from above with four numbered spots.
 * Six questions, first with two things on the table, then with three:
 *   - side:  the Buddy stands on a spot; is this thing left or right of that one?
 *   - what:  the Buddy stands on a spot; which of the four drawings do you see?
 *   - where: one drawing; tap the number you stand on.
 */

type Answer = number | Spot | SideWord;

export function ExerciseViewpoint() {
  const { buddy } = useGame();
  const buddyArt = buddy.art.happy;
  const [questions] = useState(generateViewpointRun);
  const run = useAnswerRun<ViewpointQuestion, Answer>({ questions, isRight: (q, a) => a === q.answer });
  const { question, index, selected, status, lives } = run;

  return (
    <ExerciseShell progress={run.progress} lives={lives} onClose={run.close} explain={explainViewpoint(question)}>
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="relative z-10 flex min-h-full flex-col items-center px-4 pb-10">
          <ExercisePrompt className="mb-4">{question?.prompt}</ExercisePrompt>

          {question && (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex w-full max-w-2xl flex-col items-center gap-5"
            >
              <FigureCard className="max-w-[17rem] p-2 md:max-w-xs md:p-3">
                <TablePlan
                  layout={question.layout}
                  standOn={question.format === 'where' ? undefined : question.spot}
                  buddyArt={buddyArt}
                  highlight={question.format === 'side' ? question.things : undefined}
                  tap={question.format === 'where'
                    ? { onTap: run.answer, tapped: selected as Spot | null, status }
                    : undefined}
                />
              </FigureCard>

              {question.format === 'what' && (
                <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
                  {question.options.map((spot, i) => (
                    <CardChoice
                      key={spot}
                      label={`Tekening ${i + 1}`}
                      look={run.look(selected === i)}
                      disabled={status !== 'idle'}
                      onClick={() => run.answer(i)}
                    >
                      <TableSideView layout={question.layout} spot={spot} />
                    </CardChoice>
                  ))}
                </div>
              )}

              {question.format === 'where' && (
                <FigureCard className="max-w-xs border-[#a78bfa]/60">
                  <TableSideView layout={question.layout} spot={question.spot} label="Wat je ziet" />
                </FigureCard>
              )}

              {question.format === 'side' && (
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
              )}

              {status === 'incorrect' && lives > 0 && <TryAgain />}
            </motion.div>
          )}
        </div>
      </div>
    </ExerciseShell>
  );
}
