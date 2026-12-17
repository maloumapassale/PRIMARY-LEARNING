import { Clock, RotateCcw, Sun, Sunset } from 'lucide-react';
import { useState } from 'react';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';

interface ClockToolProps {
  projectionMode?: boolean;
}

function describeTime(
  hours24: number,
  minutes: number,
  lang: 'fr' | 'en'
): string {
  const h12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const nextH12 = (hours24 + 1) % 12 === 0 ? 12 : (hours24 + 1) % 12;

  if (lang === 'en') {
    if (minutes === 0) {
      if (hours24 === 12) return 'Twelve noon';
      if (hours24 === 0) return 'Midnight';
      return `${h12} o’clock`;
    }
    if (minutes === 15) return `Quarter past ${h12}`;
    if (minutes === 30) return `Half past ${h12}`;
    if (minutes === 45) return `Quarter to ${nextH12}`;
    return `${String(hours24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  if (minutes === 0) {
    if (hours24 === 12) return 'Midi pile';
    if (hours24 === 0) return 'Minuit pile';
    return `${hours24} heure${hours24 > 1 ? 's' : ''} pile`;
  }
  if (minutes === 15) return `${h12} heure${h12 > 1 ? 's' : ''} et quart`;
  if (minutes === 30) return `${h12} heure${h12 > 1 ? 's' : ''} et demie`;
  if (minutes === 45) return `${nextH12} heure${nextH12 > 1 ? 's' : ''} moins le quart`;
  return `${hours24} h ${String(minutes).padStart(2, '0')}`;
}

export function ClockTool({ projectionMode = false }: ClockToolProps) {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';

  const [totalMinutes, setTotalMinutes] = useState(9 * 60 + 15);
  const [showMinuteHelpers, setShowMinuteHelpers] = useState(true);
  const [afternoon, setAfternoon] = useState(false);

  const [startAnchor, setStartAnchor] = useState<number | null>(8 * 60 + 30);

  const clampedMinutes = ((totalMinutes % (12 * 60)) + 12 * 60) % (12 * 60);
  const hours12 = Math.floor(clampedMinutes / 60);
  const minutes = clampedMinutes % 60;
  const hours24 = afternoon
    ? hours12 === 0
      ? 12
      : hours12 + 12
    : hours12 === 0
      ? 0
      : hours12;

  const minuteAngle = minutes * 6;
  const hourAngle = (hours12 + minutes / 60) * 30;

  const adjustMinutes = (delta: number) => {
    setTotalMinutes((prev) => prev + delta);
  };

  const elapsed =
    startAnchor !== null
      ? (hours24 * 60 + minutes - startAnchor + 24 * 60) % (24 * 60)
      : null;

  const presets = [
    { label: isEn ? 'Start · 08:30' : 'Entrée · 08h30', mins: 8 * 60 + 30, pm: false },
    { label: isEn ? 'Recess · 10:15' : 'Récré · 10h15', mins: 10 * 60 + 15, pm: false },
    { label: isEn ? 'Noon · 12:00' : 'Midi · 12h00', mins: 12 * 60, pm: true },
    { label: isEn ? 'Dismiss · 16:30' : 'Sortie · 16h30', mins: 4 * 60 + 30, pm: true },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Stage */}
      <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2
              className={`font-display font-semibold text-slate-900 dark:text-slate-100 ${
                projectionMode ? 'text-2xl' : 'text-xl'
              }`}
            >
              {isEn
                ? 'Telling time & elapsed duration'
                : 'Lecture de l’heure et calcul de durées'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {isEn
                ? 'Short dark hand for hours, long blue hand for minutes.'
                : 'Petite aiguille sombre pour les heures, grande aiguille bleue pour les minutes.'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            {afternoon ? (
              <Sunset className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            ) : (
              <Sun className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            )}
            <span>
              {afternoon
                ? isEn
                  ? 'Afternoon / Evening'
                  : 'Après-midi / Soir'
                : isEn
                  ? 'Morning'
                  : 'Matin'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          {/* Analog Clock SVG (clean light face ensures crisp readability in both themes) */}
          <div className="flex justify-center">
            <svg
              viewBox="0 0 300 300"
              className="w-72 h-72 select-none"
              role="img"
              aria-label={`Clock showing ${describeTime(hours24, minutes, lang)}`}
            >
              <circle
                cx="150"
                cy="150"
                r="134"
                fill="#ffffff"
                stroke="#cbd5e1"
                strokeWidth="3"
              />
              <circle
                cx="150"
                cy="150"
                r="118"
                fill="#f8fafc"
                stroke="#e2e8f0"
                strokeWidth="1"
              />

              {Array.from({ length: 60 }, (_, i) => {
                const rad = ((i * 6 - 90) * Math.PI) / 180;
                const isMajor = i % 5 === 0;
                const rOuter = 114;
                const rInner = isMajor ? 103 : 109;
                return (
                  <line
                    key={i}
                    x1={150 + rInner * Math.cos(rad)}
                    y1={150 + rInner * Math.sin(rad)}
                    x2={150 + rOuter * Math.cos(rad)}
                    y2={150 + rOuter * Math.sin(rad)}
                    stroke={isMajor ? '#0f172a' : '#94a3b8'}
                    strokeWidth={isMajor ? 2.5 : 1.2}
                    strokeLinecap="round"
                  />
                );
              })}

              {Array.from({ length: 12 }, (_, idx) => {
                const num = idx + 1;
                const rad = ((num * 30 - 90) * Math.PI) / 180;
                const x = 150 + 84 * Math.cos(rad);
                const y = 150 + 84 * Math.sin(rad);
                return (
                  <text
                    key={num}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono-tabular fill-slate-900 font-semibold text-base"
                  >
                    {num}
                  </text>
                );
              })}

              {showMinuteHelpers &&
                Array.from({ length: 12 }, (_, idx) => {
                  const minsVal = idx * 5;
                  const rad = ((idx * 30 - 90) * Math.PI) / 180;
                  const x = 150 + 125 * Math.cos(rad);
                  const y = 150 + 125 * Math.sin(rad);
                  return (
                    <text
                      key={minsVal}
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono-tabular fill-sky-700 font-medium text-[10px]"
                    >
                      {String(minsVal).padStart(2, '0')}
                    </text>
                  );
                })}

              <g transform={`rotate(${hourAngle} 150 150)`}>
                <line
                  x1="150"
                  y1="158"
                  x2="150"
                  y2="88"
                  stroke="#0f172a"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </g>

              <g transform={`rotate(${minuteAngle} 150 150)`}>
                <line
                  x1="150"
                  y1="164"
                  x2="150"
                  y2="48"
                  stroke="#0284c7"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </g>

              <circle cx="150" cy="150" r="6" fill="#0f172a" />
              <circle cx="150" cy="150" r="2.5" fill="#ffffff" />
            </svg>
          </div>

          {/* Synchronized Digital & Spoken Time */}
          <div className="space-y-5">
            <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {isEn ? 'Digital readout' : 'Affichage numérique'}
              </div>
              <div
                className={`font-mono-tabular font-bold text-slate-900 dark:text-slate-100 tracking-tight ${
                  projectionMode ? 'text-6xl' : 'text-5xl'
                }`}
              >
                {String(hours24).padStart(2, '0')}:
                {String(minutes).padStart(2, '0')}
              </div>
              <div className="text-base font-semibold text-sky-700 dark:text-sky-400 pt-1">
                « {describeTime(hours24, minutes, lang)} »
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>
                    {isEn ? 'Elapsed time' : 'Calculer une durée'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStartAnchor(hours24 * 60 + minutes)}
                  className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 underline cursor-pointer"
                >
                  {isEn ? 'Set start time here' : 'Fixer cette heure comme départ'}
                </button>
              </div>
              {startAnchor !== null && elapsed !== null && (
                <div className="text-sm text-slate-700 dark:text-slate-300 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700">
                  <span>
                    {isEn ? 'Since' : 'Depuis'}{' '}
                    <span className="font-mono-tabular font-semibold">
                      {String(Math.floor(startAnchor / 60)).padStart(2, '0')}h
                      {String(startAnchor % 60).padStart(2, '0')}
                    </span>
                  </span>
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                    + {Math.floor(elapsed / 60)} h{' '}
                    {String(elapsed % 60).padStart(2, '0')} min
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right Control Deck */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {isEn ? 'Move the hands' : 'Manipuler les aiguilles'}
          </h3>
          <button
            type="button"
            onClick={() => {
              setTotalMinutes(9 * 60 + 15);
              setAfternoon(false);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isEn ? 'Reset' : 'Réinitialiser'}</span>
          </button>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
            {isEn ? 'School day moments' : 'Moments de la journée d’école'}
          </span>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setTotalMinutes(p.mins);
                  setAfternoon(p.pm);
                }}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-left transition-colors cursor-pointer whitespace-nowrap truncate"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
            {isEn ? 'Step forward or back' : 'Avancer ou reculer le temps'}
          </span>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: '−15 m', delta: -15 },
              { label: '−5 m', delta: -5 },
              { label: '+5 m', delta: 5 },
              { label: '+15 m', delta: 15 },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => adjustMinutes(btn.delta)}
                className="py-2 text-xs font-mono-tabular font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <label
                htmlFor="clockHours"
                className="font-medium text-slate-700 dark:text-slate-300"
              >
                {isEn ? 'Hours (short hand)' : 'Heures (petite aiguille)'}
              </label>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {hours24} h
              </span>
            </div>
            <input
              id="clockHours"
              type="range"
              min={0}
              max={11}
              value={hours12}
              onChange={(e) =>
                setTotalMinutes(Number(e.target.value) * 60 + minutes)
              }
              className="w-full accent-slate-900 dark:accent-sky-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <label
                htmlFor="clockMinutes"
                className="font-medium text-slate-700 dark:text-slate-300"
              >
                {isEn ? 'Minutes (long hand)' : 'Minutes (grande aiguille)'}
              </label>
              <span className="font-mono-tabular font-semibold text-sky-700 dark:text-sky-400">
                {minutes} min
              </span>
            </div>
            <input
              id="clockMinutes"
              type="range"
              min={0}
              max={59}
              value={minutes}
              onChange={(e) =>
                setTotalMinutes(hours12 * 60 + Number(e.target.value))
              }
              className="w-full accent-sky-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setShowMinuteHelpers((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <span>
              {isEn ? 'Minute guides (05, 10, 15…)' : 'Repères des minutes (05, 10, 15…)'}
            </span>
            <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
              {showMinuteHelpers
                ? isEn
                  ? 'Shown'
                  : 'Affichés'
                : isEn
                  ? 'Hidden'
                  : 'Masqués'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAfternoon((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <span>
              {isEn ? 'Afternoon mode (+12 h)' : 'Mode Après-midi (+12 h)'}
            </span>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              {afternoon
                ? isEn
                  ? 'PM'
                  : 'Après-midi'
                : isEn
                  ? 'AM'
                  : 'Matin'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
