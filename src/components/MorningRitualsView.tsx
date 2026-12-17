import { Eye, EyeOff, Lightbulb, MonitorPlay, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import { MORNING_RITUALS } from '../data/primaryData';
import { MorningRitual } from '../types/education';

interface MorningRitualsViewProps {
  projectionMode: boolean;
  onProjectRitual: () => void;
}

export function MorningRitualsView({
  projectionMode,
  onProjectRitual,
}: MorningRitualsViewProps) {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';

  const [rituals] = useState<MorningRitual[]>(MORNING_RITUALS);
  const [activeId, setActiveId] = useState<string>(MORNING_RITUALS[0].id);
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [customNumber, setCustomNumber] = useState<number>(348);

  const activeRitual =
    rituals.find((r) => r.id === activeId) ?? rituals[0];

  const isNumberRitual = activeRitual.category === 'Nombre du jour';

  const generateNumber = (max: number, min: number) => {
    const n = Math.floor(Math.random() * (max - min + 1)) + min;
    setCustomNumber(n);
    setShowAnswer(false);
    setShowHint(false);
  };

  const hundreds = Math.floor(customNumber / 100);
  const tens = Math.floor((customNumber % 100) / 10);
  const units = customNumber % 10;

  return (
    <div className="space-y-6">
      {!projectionMode && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
              {isEn ? 'Morning Warmup Rituals' : 'Fiches & rituels du matin'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {isEn
                ? 'Quick 10-minute board activities ready to project as pupils arrive.'
                : 'Des activités courtes de 10 minutes prêtes à projeter au tableau dès l’arrivée des élèves.'}
            </p>
          </div>
        </div>
      )}

      {/* Ritual Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {rituals.map((rit) => (
            <button
              key={rit.id}
              type="button"
              onClick={() => {
                setActiveId(rit.id);
                setShowHint(false);
                setShowAnswer(false);
              }}
              className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-lg transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                activeRitual.id === rit.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {rit.category}
            </button>
          ))}
        </div>

        {!projectionMode && (
          <button
            type="button"
            onClick={onProjectRitual}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MonitorPlay className="w-4 h-4" />
            <span>{isEn ? 'Project on board' : 'Projeter en grand'}</span>
          </button>
        )}
      </div>

      {/* Main Ritual Board Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {activeRitual.category} · {activeRitual.cycle}
            </div>
            <h2
              className={`font-display font-bold text-slate-900 dark:text-slate-100 mt-1 ${
                projectionMode ? 'text-3xl sm:text-4xl' : 'text-2xl'
              }`}
            >
              {isNumberRitual
                ? isEn
                  ? `Number of the day: ${customNumber}`
                  : `Le nombre du jour : ${customNumber}`
                : activeRitual.title}
            </h2>
          </div>

          {isNumberRitual && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => generateNumber(99, 12)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-[0.98] text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>CP–CE1 (10–99)</span>
              </button>
              <button
                type="button"
                onClick={() => generateNumber(999, 100)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-[0.98] text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>CE2–CM1 (100–999)</span>
              </button>
            </div>
          )}
        </div>

        {/* Prompt Display */}
        <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 sm:p-8">
          {isNumberRitual ? (
            <div className="space-y-4">
              <div
                className={`font-mono-tabular font-bold text-sky-700 dark:text-sky-400 ${
                  projectionMode ? 'text-6xl' : 'text-5xl'
                }`}
              >
                {customNumber}
              </div>
              <p
                className={`text-slate-800 dark:text-slate-200 leading-relaxed ${
                  projectionMode ? 'text-xl' : 'text-base sm:text-lg'
                }`}
              >
                {isEn ? (
                  <>
                    On your slate: break down <strong>{customNumber}</strong>{' '}
                    into hundreds, tens, and ones, tell if it is even or odd,
                    and find the number right before and after.
                  </>
                ) : (
                  <>
                    Sur ton ardoise : décompose <strong>{customNumber}</strong>{' '}
                    en centaines, dizaines et unités, indique s’il est pair ou
                    impair, et trouve le nombre juste avant et juste après.
                  </>
                )}
              </p>
            </div>
          ) : (
            <p
              className={`text-slate-900 dark:text-slate-100 font-medium leading-relaxed ${
                projectionMode ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
              }`}
            >
              {activeRitual.prompt}
            </p>
          )}
        </div>

        {/* Action Buttons for Hint & Correction */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>
              {showHint
                ? isEn
                  ? 'Hide hint'
                  : 'Masquer l’indice'
                : isEn
                  ? 'Show hint'
                  : 'Donner un indice'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowAnswer((a) => !a)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-sky-600 text-white hover:bg-slate-800 dark:hover:bg-sky-500 active:scale-[0.98] transition-all cursor-pointer"
          >
            {showAnswer ? (
              <>
                <EyeOff className="w-4 h-4" />
                <span>
                  {isEn ? 'Hide answer' : 'Masquer la correction'}
                </span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                <span>
                  {isEn
                    ? 'Show answer on board'
                    : 'Afficher la correction au tableau'}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Hint Box */}
        {showHint && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-sm text-amber-950 dark:text-amber-200">
            <strong className="font-semibold">
              {isEn ? 'Hint: ' : 'Indice : '}
            </strong>
            {isNumberRitual
              ? isEn
                ? `This number has ${hundreds} hundred(s), ${tens} ten(s), and ${units} one(s).`
                : `Ce nombre comporte ${hundreds} centaine(s), ${tens} dizaine(s) et ${units} unité(s).`
              : activeRitual.hint}
          </div>
        )}

        {/* Answer Box */}
        {showAnswer && (
          <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 space-y-3 text-emerald-950 dark:text-emerald-100">
            <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {isEn ? 'Class answer key' : 'Correction collective'}
            </div>
            {isNumberRitual ? (
              <ul className="space-y-1.5 text-sm sm:text-base font-medium">
                <li>
                  • {isEn ? 'Expanded form:' : 'Décomposition :'}{' '}
                  <span className="font-mono-tabular">
                    {hundreds > 0 ? `${hundreds * 100} + ` : ''}
                    {tens * 10} + {units}
                  </span>{' '}
                  ({hundreds} c · {tens} d · {units} u)
                </li>
                <li>
                  • {isEn ? 'Neighbors:' : 'Encadrement :'}{' '}
                  <span className="font-mono-tabular">
                    {customNumber - 1} &lt; {customNumber} &lt;{' '}
                    {customNumber + 1}
                  </span>
                </li>
                <li>
                  • {isEn ? 'Parity:' : 'Parité :'}{' '}
                  {customNumber % 2 === 0
                    ? isEn
                      ? 'Even number'
                      : 'Nombre pair'
                    : isEn
                      ? 'Odd number'
                      : 'Nombre impair'}
                </li>
              </ul>
            ) : (
              <div className="space-y-2">
                <p className="text-sm sm:text-base font-semibold">
                  {activeRitual.answer}
                </p>
                {activeRitual.steps && (
                  <ul className="space-y-1 text-sm text-emerald-900 dark:text-emerald-200 pt-1">
                    {activeRitual.steps.map((st, idx) => (
                      <li key={idx}>• {st}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
