import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio';
import { Check } from '../components/Check';
import { Mascot } from '../components/Mascot';
import { Sticker } from '../components/Sticker';
import { OTHERS_LABEL, OTHERS_MAX_LEN, type Question } from '../data/questions';

interface Props {
  question: Question;
  index: number;
  selected: string[];
  other: string;
  onChange: (selected: string[]) => void;
  onOtherChange: (v: string) => void;
  onNext: () => void;
  onBack: () => void;
}

const AUTO_ADVANCE_MS = 350;

export function QuestionScreen({ question, index, selected, other, onChange, onOtherChange, onNext, onBack }: Props) {
  const [pulse, setPulse] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const nextRef = useRef(onNext);
  nextRef.current = onNext; // auto-advance must see the latest answers, not the stale closure
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const isQ3 = question.id === 'q3';
  const showOther = question.multi && selected.includes(OTHERS_LABEL);

  function pick(label: string) {
    // Neutral feedback: same sound + same animation for every option of a question.
    // Q3 uses one mild "hmm" for all options; Q1/Q2/Q4 use the same "added to plate" pop.
    if (isQ3) sfx.hmm();
    else sfx.select();
    setPulse((p) => p + 1);

    if (question.multi) {
      onChange(selected.includes(label) ? selected.filter((l) => l !== label) : [...selected, label]);
    } else {
      onChange([label]);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => nextRef.current(), AUTO_ADVANCE_MS);
    }
  }

  const layout =
    question.id === 'q1' ? 'grid' : question.id === 'q3' ? 'chips' : 'list';

  return (
    <motion.div
      key={question.id}
      className="flex flex-1 flex-col px-4 pb-6"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="flex items-center gap-3 py-2">
        <Mascot name={question.mascot} size={80} pulse={pulse} reaction={isQ3 ? 'hmm' : 'bounce'} />
        <div>
          <p className="text-sm font-bold text-forest">Question {index + 1} of 4</p>
          <h2 className={`font-extrabold leading-snug text-ink ${question.text.length > 60 ? 'text-lg' : 'text-xl'}`}>{question.text}</h2>
          <p className="text-sm text-gray-600">{question.multi ? 'Pick all that apply' : 'Pick one'}</p>
        </div>
      </div>

      <div
        role={question.multi ? 'group' : 'radiogroup'}
        aria-label={question.text}
        className={
          layout === 'grid'
            ? 'mt-3 grid grid-cols-2 gap-3'
            : layout === 'chips'
              ? 'mt-3 flex flex-wrap gap-2.5'
              : 'mt-3 flex flex-col gap-3'
        }
      >
        {question.options.map((o) => {
          const on = selected.includes(o.label);
          const base = on ? 'border-forest bg-mintlight' : 'border-gray-200 bg-white';
          if (layout === 'grid') {
            return (
              <button
                key={o.label}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => pick(o.label)}
                className={`relative flex min-h-[132px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-3 text-center shadow-sm active:scale-[0.98] ${base}`}
              >
                {on && <Check className="absolute right-2 top-2" />}
                {o.sticker && <Sticker name={o.sticker} size={64} />}
                <span className="text-[15px] font-bold leading-tight text-ink">{o.label}</span>
              </button>
            );
          }
          if (layout === 'chips') {
            return (
              <button
                key={o.label}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => pick(o.label)}
                className={`flex min-h-[52px] items-center gap-2 rounded-full border-2 px-5 text-base font-bold text-ink active:scale-[0.98] ${base}`}
              >
                {on && <Check />}
                {o.label}
              </button>
            );
          }
          return (
            <button
              key={o.label}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => pick(o.label)}
              className={`flex min-h-[64px] items-center gap-4 rounded-2xl border-2 px-5 text-lg font-bold text-ink shadow-sm transition-colors active:scale-[0.98] ${base}`}
            >
              {/* Radio circle: shows it's a one-tap choice; fills with a check when picked. */}
              {on ? (
                <Check size={24} />
              ) : (
                <span aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full border-2 border-gray-300 bg-white" />
              )}
              {o.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {showOther && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 overflow-hidden"
          >
            <label className="block text-sm font-bold text-forest" htmlFor="q3-other">
              Tell us more (optional)
            </label>
            <input
              id="q3-other"
              type="text"
              value={other}
              maxLength={OTHERS_MAX_LEN}
              onChange={(e) => onOtherChange(e.target.value)}
              className="mt-1 h-12 w-full rounded-xl border-2 border-gray-200 bg-white px-3 text-base text-ink focus:border-forest focus:outline-none"
            />
            <p className="mt-1 text-right text-xs text-gray-500">
              {other.length}/{OTHERS_MAX_LEN}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-auto flex gap-3 pt-6">
        <button
          type="button"
          onClick={() => {
            sfx.tap();
            onBack();
          }}
          className="h-14 flex-1 rounded-2xl border-2 border-gray-300 bg-white text-base font-extrabold text-ink active:scale-[0.98]"
        >
          Back
        </button>
        {question.multi && (
          <motion.button
            type="button"
            disabled={selected.length === 0}
            onClick={() => {
              sfx.next();
              onNext();
            }}
            // Small pop when it becomes enabled (MotionConfig turns this off for reduced motion).
            animate={{ scale: selected.length > 0 ? [1, 1.06, 1] : 1 }}
            transition={{ duration: 0.3 }}
            whileTap={{ scale: 0.98 }}
            className="h-14 flex-[2] rounded-2xl bg-mint text-lg font-extrabold text-ink shadow-md transition-colors duration-200 disabled:bg-gray-200 disabled:text-gray-500 disabled:shadow-none"
          >
            Next
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
