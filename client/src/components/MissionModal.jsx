import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CloudOff, CloudUpload, Lock, Navigation, RefreshCw, X } from 'lucide-react';
import { useGame, calculateMissionPoints } from '../context/GameContext';
import { useToast } from '../context/ToastContext';
import { SCORING } from '../config';
import { formatDistance } from '../utils/geo';
import BadgeIcon from './BadgeIcon';

const LETTERS = ['A', 'B', 'C', 'D'];

function useCountUp(target, duration = 900, delay = 600) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame;
    let start;
    const timer = setTimeout(() => {
      const tick = (t) => {
        if (start === undefined) start = t;
        const p = Math.min(1, (t - start) / duration);
        setValue(Math.round(target * (1 - (1 - p) ** 3)));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [target, duration, delay]);
  return value;
}

function CloseButton({ onClose, label = 'Close' }) {
  return (
    <button
      type="button"
      onClick={onClose}
      className="grid size-9 place-items-center rounded-sm text-ink hover:bg-ink/5"
      aria-label={label}
    >
      <X className="size-5" />
    </button>
  );
}

function StoryStep({ state, onStartQuiz, onClose }) {
  const { teleportTo, locationMode } = useGame();
  const { poi, status, distance, record, index } = state;
  const maxPoints = calculateMissionPoints(poi, poi.quiz.length);

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <div className="flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
          <span className="label-caps pl-2 text-ink-soft">
            No. {index + 1} · {poi.category}
          </span>
          <CloseButton onClose={onClose} label="Close mission" />
        </div>

        <header className="rule-double mx-5 flex items-end gap-4 pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[2rem] leading-[1.05] font-semibold">{poi.name}</h2>
            <p className="mt-2 font-display text-sm text-ink-soft italic">{poi.era}</p>
          </div>
          <BadgeIcon badge={poi.badge} earned={status === 'completed'} size="md" />
        </header>

        <p className="mx-5 mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
          <span>{formatDistance(distance)} from you</span>
          <span>{poi.quiz.length} questions</span>
          <span>up to {maxPoints} pts</span>
        </p>

        <article className="px-5 pt-4 pb-2">
          {poi.story.map((paragraph, i) => (
            <p
              key={i}
              className={`font-display text-[16.5px] leading-[1.6] text-ink ${i > 0 ? 'mt-3 indent-5' : ''} ${
                i === 0
                  ? 'first-letter:float-left first-letter:mt-1 first-letter:mr-1.5 first-letter:text-[3.3rem] first-letter:leading-[0.8] first-letter:font-semibold first-letter:text-accent-500'
                  : ''
              }`}
            >
              {paragraph}
            </p>
          ))}

          <aside className="mt-5 border-l-[3px] border-gold-500 bg-gold-300/20 py-3 pr-3 pl-4">
            <p className="label-caps text-gold-600">Did you know?</p>
            <p className="mt-1 text-sm leading-relaxed">{poi.funFact}</p>
          </aside>

          <p className="mt-5 mb-3 text-sm text-ink-soft">
            <span className="font-semibold text-ink">Stamp for this place:</span> {poi.badge.name} — {poi.badge.description}
          </p>
        </article>
      </div>

      <footer className="shrink-0 border-t border-ink bg-limestone-50 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.9rem)]">
        {status === 'completed' && (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold">Visited — {record.correct} of {record.total} correct</p>
              <p className="text-xs text-ink-soft">
                +{record.pointsEarned} pts · {record.synced ? 'synced' : record.rejected ? 'not accepted by server' : 'waiting to sync'}
              </p>
            </div>
            <button type="button" onClick={onClose} className="rounded-sm border border-ink px-4 py-2.5 text-sm font-bold">
              Close
            </button>
          </div>
        )}

        {status === 'available' && (
          <button
            type="button"
            onClick={onStartQuiz}
            className="flex w-full items-center justify-between rounded-sm bg-accent-500 px-5 py-3.5 text-white hover:bg-accent-600 active:translate-y-px"
          >
            <span className="font-display text-lg font-semibold">Answer the questions</span>
            <ArrowRight className="size-5" />
          </button>
        )}

        {status === 'locked' && (
          <div className="space-y-2">
            <p className="flex items-start gap-2 text-sm text-ink-soft">
              <Lock className="mt-0.5 size-4 shrink-0" />
              The questions open when you are within {poi.radius} m. You are {formatDistance(distance)} away.
            </p>
            {locationMode === 'demo' && (
              <button
                type="button"
                onClick={() => teleportTo(poi.id)}
                className="flex w-full items-center justify-center gap-2 rounded-sm bg-ink py-3 text-sm font-bold text-limestone-50"
              >
                <Navigation className="size-4" /> Teleport there (demo)
              </button>
            )}
          </div>
        )}
      </footer>
    </>
  );
}

function QuizStep({ poi, onFinish, onClose, saving }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);

  const question = poi.quiz[index];
  const answered = selected !== null;
  const isCorrect = answered && selected === question.correctIndex;
  const last = index === poi.quiz.length - 1;

  function choose(optionIndex) {
    if (answered) return;
    setSelected(optionIndex);
    setAnswers((a) => [...a, optionIndex === question.correctIndex]);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(optionIndex === question.correctIndex ? 40 : [30, 40, 30]);
    }
  }

  function next() {
    if (last) {
      onFinish(answers.filter(Boolean).length);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  }

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <div className="flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
          <span className="label-caps pl-2 text-ink-soft">{poi.shortName} — questions</span>
          <CloseButton onClose={onClose} label="Quit quiz" />
        </div>

        <div className="mx-5 flex items-center gap-3 border-b border-ink pb-3">
          <span className="font-display text-sm text-ink-soft italic">
            {index + 1} of {poi.quiz.length}
          </span>
          <div className="flex flex-1 gap-1">
            {poi.quiz.map((_, i) => (
              <span
                key={i}
                className={`h-1 flex-1 ${
                  i < answers.length ? (answers[i] ? 'bg-olive-500' : 'bg-rust-500') : i === index ? 'bg-ink' : 'bg-ink/15'
                }`}
              />
            ))}
          </div>
        </div>

        <h3 key={index} className="mx-5 mt-5 animate-rise font-display text-[1.55rem] leading-snug font-semibold">
          {question.question}
        </h3>

        <ul className="mx-5 mt-5 divide-y divide-ink/15 border-y border-ink/15" key={`opts-${index}`}>
          {question.options.map((option, i) => {
            const correctOption = i === question.correctIndex;
            const chosen = i === selected;
            let row = 'hover:bg-ink/[0.04]';
            let letter = 'border border-ink text-ink';
            if (answered) {
              if (correctOption) {
                row = 'bg-olive-500/10';
                letter = 'bg-olive-500 text-white border border-olive-500';
              } else if (chosen) {
                row = 'bg-rust-500/10 animate-shake';
                letter = 'bg-rust-500 text-white border border-rust-500';
              } else {
                row = 'opacity-45';
              }
            }
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={answered}
                  onClick={() => choose(i)}
                  className={`flex w-full items-center gap-3 px-1 py-3.5 text-left transition disabled:cursor-default ${row}`}
                >
                  <span className={`grid size-7 shrink-0 place-items-center rounded-sm text-xs font-bold ${letter}`}>
                    {answered && correctOption ? <Check className="size-4" strokeWidth={3} /> : answered && chosen ? <X className="size-4" strokeWidth={3} /> : LETTERS[i]}
                  </span>
                  <span className="text-[15.5px]">{option}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {answered && (
          <div className="mx-5 mt-4 mb-4 animate-rise">
            <p className={`font-display text-lg font-semibold ${isCorrect ? 'text-olive-600' : 'text-rust-600'}`}>
              {isCorrect ? `Right — +${SCORING.pointsPerCorrectAnswer} pts` : 'Not quite.'}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{question.explanation}</p>
          </div>
        )}
      </div>

      <footer className="shrink-0 border-t border-ink bg-limestone-50 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.9rem)]">
        <button
          type="button"
          onClick={next}
          disabled={!answered || saving}
          className="flex w-full items-center justify-between rounded-sm bg-ink px-5 py-3.5 text-limestone-50 transition disabled:bg-ink/15 disabled:text-ink-soft"
        >
          <span className="font-display text-lg font-semibold">
            {saving ? 'Saving…' : last ? 'Finish' : 'Next question'}
          </span>
          {saving ? <RefreshCw className="size-5 animate-spin" /> : <ArrowRight className="size-5" />}
        </button>
      </footer>
    </>
  );
}

function ResultStep({ state, result, onClose, onOpenProfile }) {
  const { sync, net } = useGame();
  const { poi, record } = state;
  const correct = result.correct;
  const total = poi.quiz.length;
  const points = useCountUp(result.pointsEarned);
  const perfect = correct === total;
  const synced = record?.synced;

  const rows = [
    { label: 'Visit', value: poi.points },
    { label: `${correct} correct × ${SCORING.pointsPerCorrectAnswer}`, value: correct * SCORING.pointsPerCorrectAnswer },
    ...(perfect ? [{ label: 'All three right', value: SCORING.perfectQuizBonus }] : []),
  ];

  let syncLine;
  if (synced) {
    syncLine = { icon: Check, cls: 'text-olive-600', text: 'Saved and synced with the server.' };
  } else if (record?.rejected) {
    syncLine = {
      icon: CloudOff,
      cls: 'text-rust-600',
      text: 'Saved on this phone, but the server could not confirm you were at the site.',
    };
  } else if (!net.online) {
    syncLine = {
      icon: CloudOff,
      cls: 'text-rust-600',
      text: `Saved on this phone. ${sync.pending} ${sync.pending === 1 ? 'entry' : 'entries'} will sync when you're back online.`,
    };
  } else {
    syncLine = { icon: CloudUpload, cls: 'text-sea-600', text: 'Saved — uploading…', pulse: true };
  }
  const SyncIcon = syncLine.icon;

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <div className="flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
          <span className="label-caps pl-2 text-ink-soft">Passport · page {state.index + 1}</span>
          <CloseButton onClose={onClose} />
        </div>

        <div className="mx-5 mt-2 border border-ink/30 bg-limestone-50 px-5 pt-6 pb-5">
          <p className="text-center font-display text-sm text-ink-soft italic">You visited</p>
          <p className="text-center font-display text-2xl font-semibold">{poi.name}</p>

          <div className="mt-4 flex justify-center">
            <BadgeIcon badge={poi.badge} size="lg" animate />
          </div>

          <p className="mt-4 text-center font-display text-lg font-semibold">{poi.badge.name}</p>
          <p className="mx-auto mt-0.5 max-w-xs text-center text-sm text-ink-soft">{poi.badge.description}</p>
          <p className="mt-3 text-center text-[11px] text-ink-soft">
            {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        <div className="mx-5 mt-5">
          <ul className="space-y-1 text-sm">
            {rows.map((row) => (
              <li key={row.label} className="flex items-end">
                <span>{row.label}</span>
                <span className="leader" />
                <span className="font-semibold tabular-nums">+{row.value}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-baseline justify-between border-t-2 border-ink pt-2">
            <span className="font-display text-lg">
              Total{' '}
              <span className="text-sm text-ink-soft">
                ({correct}/{total} correct)
              </span>
            </span>
            <span className="font-display text-3xl font-semibold text-accent-600 tabular-nums">+{points}</span>
          </div>

          <p className={`mt-4 mb-4 flex items-start gap-2 text-xs ${syncLine.cls}`}>
            <SyncIcon className={`mt-px size-4 shrink-0 ${syncLine.pulse ? 'animate-pulse' : ''}`} />
            {syncLine.text}
          </p>
        </div>
      </div>

      <footer className="grid shrink-0 grid-cols-2 gap-2 border-t border-ink bg-limestone-50 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.9rem)]">
        <button
          type="button"
          onClick={onOpenProfile}
          className="rounded-sm border border-ink py-3 text-sm font-bold hover:bg-ink/5"
        >
          Open passport
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center gap-2 rounded-sm bg-ink py-3 text-sm font-bold text-limestone-50"
        >
          <ArrowLeft className="size-4" /> Back to map
        </button>
      </footer>
    </>
  );
}

function MissionContent({ state, onClose, onOpenProfile }) {
  const { completeMission } = useGame();
  const toast = useToast();
  const [step, setStep] = useState('story');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  async function finish(correct) {
    setSaving(true);
    try {
      const res = await completeMission(state.poi.id, correct);
      setResult({ correct, pointsEarned: res.alreadyCompleted ? 0 : res.pointsEarned });
      setStep('result');
    } catch (error) {
      console.error(error);
      toast.show({ variant: 'warning', title: 'Could not save', message: error.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="paper-texture absolute inset-0 z-[1300] flex animate-sheet-up flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={state.poi.name}
    >
      {step === 'story' && <StoryStep state={state} onStartQuiz={() => setStep('quiz')} onClose={onClose} />}
      {step === 'quiz' && <QuizStep poi={state.poi} onFinish={finish} onClose={onClose} saving={saving} />}
      {step === 'result' && result && (
        <ResultStep state={state} result={result} onClose={onClose} onOpenProfile={onOpenProfile} />
      )}
    </div>
  );
}

export default function MissionModal({ onOpenProfile }) {
  const { activeMissionId, closeMission, poiStates } = useGame();
  const state = poiStates.find((s) => s.poi.id === activeMissionId);

  useEffect(() => {
    if (!activeMissionId) return undefined;
    const onKey = (e) => e.key === 'Escape' && closeMission();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeMissionId, closeMission]);

  if (!state) return null;

  return (
    <MissionContent
      key={state.poi.id}
      state={state}
      onClose={closeMission}
      onOpenProfile={() => {
        closeMission();
        onOpenProfile();
      }}
    />
  );
}
