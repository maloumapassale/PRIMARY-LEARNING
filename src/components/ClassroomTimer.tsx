import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppPreferences } from '../contexts/AppPreferencesContext';

export function ClassroomTimer() {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';

  const [durationSeconds, setDurationSeconds] = useState(300); // 5 min default
  const [remaining, setRemaining] = useState(300);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const setPreset = (minutes: number) => {
    setRunning(false);
    const secs = minutes * 60;
    setDurationSeconds(secs);
    setRemaining(secs);
  };

  const reset = () => {
    setRunning(false);
    setRemaining(durationSeconds);
  };

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isFinished = remaining === 0;

  return (
    <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5">
      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
        <Timer className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
        <span className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
          {isEn ? 'Class timer' : 'Minuteur de classe'}
        </span>
      </div>

      <div
        className={`font-mono-tabular text-base font-semibold px-2.5 py-1 rounded-md border ${
          isFinished
            ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
            : 'bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700'
        }`}
        aria-live="polite"
      >
        {isFinished ? (isEn ? '00:00 · Time up' : '00:00 · Terminé') : formatted}
      </div>

      <div className="flex items-center gap-1">
        {[2, 5, 10, 15].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setPreset(m)}
            className={`min-h-[44px] px-3 py-1.5 text-xs font-medium rounded-lg transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
              durationSeconds === m * 60
                ? 'bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
            }`}
          >
            {m} min
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
        <button
          type="button"
          onClick={() => {
            if (remaining === 0) setRemaining(durationSeconds);
            setRunning((r) => !r);
          }}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-sky-600 text-white hover:bg-slate-800 dark:hover:bg-sky-500 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          {running ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>{isEn ? 'Start' : 'Démarrer'}</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label={isEn ? 'Reset timer' : 'Réinitialiser le minuteur'}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white active:scale-[0.98] transition-all cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
