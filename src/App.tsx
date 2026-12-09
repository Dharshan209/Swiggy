import { MotionConfig } from 'framer-motion';
import { useState } from 'react';
import { startAudio } from './audio';
import { TopBar } from './components/TopBar';
import { OTHERS_LABEL, QUESTIONS, joinAnswers } from './data/questions';
import { hasSubmitted, markSubmitted } from './lib/device';
import { submitResponse, type ResponseInput } from './lib/supabase';
import { Game } from './game/Game';
import { Already } from './screens/Already';
import { ErrorScreen } from './screens/ErrorScreen';
import { QuestionScreen } from './screens/QuestionScreen';
import { Submitting } from './screens/Submitting';
import { Thanks } from './screens/Thanks';
import { Welcome } from './screens/Welcome';

type Screen = 'welcome' | 'q' | 'submitting' | 'thanks' | 'already' | 'error' | 'game';
type Answers = Record<'q1' | 'q2' | 'q3' | 'q4', string[]>;

export function App() {
  const [screen, setScreen] = useState<Screen>(() => (hasSubmitted() ? 'already' : 'welcome'));
  const [step, setStep] = useState(0);
  const [gameFrom, setGameFrom] = useState<'thanks' | 'already'>('already');
  const [answers, setAnswers] = useState<Answers>({ q1: [], q2: [], q3: [], q4: [] });
  const [other, setOther] = useState('');

  function buildPayload(a: Answers): ResponseInput {
    const trimmed = other.trim();
    return {
      q1: joinAnswers('q1', a.q1),
      q2: a.q2[0],
      q3: joinAnswers('q3', a.q3),
      q3_other: a.q3.includes(OTHERS_LABEL) && trimmed ? trimmed.slice(0, 140) : null,
      q4: a.q4[0],
    };
  }

  async function submit(a: Answers) {
    setScreen('submitting');
    const result = await submitResponse(buildPayload(a));
    if (result === 'ok') {
      markSubmitted();
      setScreen('thanks');
    } else if (result === 'already') {
      markSubmitted();
      setScreen('already');
    } else {
      setScreen('error');
    }
  }

  function next() {
    // Guard: only advance when the current question has a valid answer.
    if (answers[QUESTIONS[step].id].length === 0) return;
    if (step < 3) setStep(step + 1);
    else void submit(answers);
  }

  function back() {
    if (step === 0) setScreen('welcome');
    else setStep(step - 1);
  }

  const q = QUESTIONS[step];
  const filled = screen === 'thanks' || screen === 'submitting' || screen === 'error' ? 4 : screen === 'q' ? step : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`mx-auto flex w-full max-w-[440px] flex-col pb-[env(safe-area-inset-bottom)] ${
          screen === 'thanks' ? 'h-dvh overflow-hidden' : 'min-h-dvh'
        }`}
      >
        <TopBar filled={screen === 'already' || screen === 'game' ? 4 : filled} showPlate={screen !== 'welcome'} />
        {screen === 'welcome' && (
          <Welcome
            onStart={() => {
              startAudio();
              setScreen('q');
              setStep(0);
            }}
          />
        )}
        {screen === 'q' && (
          <QuestionScreen
            key={q.id}
            question={q}
            index={step}
            selected={answers[q.id]}
            other={other}
            onChange={(sel) => setAnswers((a) => ({ ...a, [q.id]: sel }))}
            onOtherChange={setOther}
            onNext={next}
            onBack={back}
          />
        )}
        {screen === 'submitting' && <Submitting />}
        {screen === 'thanks' && <Thanks q1={answers.q1} onPlay={() => { setGameFrom('thanks'); setScreen('game'); }} />}
        {screen === 'already' && <Already onPlay={() => { setGameFrom('already'); setScreen('game'); }} />}
        {screen === 'game' && <Game onExit={() => setScreen(gameFrom)} />}
        {screen === 'error' && <ErrorScreen onRetry={() => void submit(answers)} />}
      </div>
    </MotionConfig>
  );
}
