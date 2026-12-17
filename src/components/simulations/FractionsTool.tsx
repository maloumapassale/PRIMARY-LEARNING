import { CheckCircle2, RotateCcw, Scale } from 'lucide-react';
import { useState } from 'react';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';

interface FractionsToolProps {
  projectionMode?: boolean;
}

const FRACTION_NAMES_FR: Record<number, string> = {
  1: 'entier',
  2: 'demi',
  3: 'tiers',
  4: 'quart',
  5: 'cinquième',
  6: 'sixième',
  8: 'huitième',
  10: 'dixième',
  12: 'douzième',
};

const FRACTION_NAMES_EN: Record<number, string> = {
  1: 'whole',
  2: 'half',
  3: 'third',
  4: 'quarter',
  5: 'fifth',
  6: 'sixth',
  8: 'eighth',
  10: 'tenth',
  12: 'twelfth',
};

const DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12];

function getFractionName(num: number, den: number, lang: 'fr' | 'en'): string {
  if (lang === 'en') {
    const unit = FRACTION_NAMES_EN[den] ?? `${den}th`;
    if (num === 0) return `zero ${unit}s`;
    if (den === 1) return num === 1 ? 'one whole' : `${num} wholes`;
    if (den === 2 && num > 1) return `${num} halves`;
    return `${num} ${unit}${num > 1 ? 's' : ''}`;
  }
  const unit = FRACTION_NAMES_FR[den] ?? `${den}e`;
  if (num === 0) return `zéro ${unit}`;
  if (den === 1) return num === 1 ? 'une unité' : `${num} unités`;
  const plural = num > 1 && unit !== 'tiers' ? 's' : '';
  return `${num} ${unit}${plural}`;
}

function buildSlicePath(
  cx: number,
  cy: number,
  r: number,
  index: number,
  total: number
): string {
  if (total === 1) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  }
  const startAngle = (index * 2 * Math.PI) / total - Math.PI / 2;
  const endAngle = ((index + 1) * 2 * Math.PI) / total - Math.PI / 2;
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export function FractionsTool({ projectionMode = false }: FractionsToolProps) {
  const { lang, theme } = useAppPreferences();
  const isEn = lang === 'en';
  const emptySliceFill = theme === 'dark' ? '#1e293b' : '#f1f5f9';
  const sliceStroke = theme === 'dark' ? '#0f172a' : '#ffffff';

  const [numA, setNumA] = useState(3);
  const [denA, setDenA] = useState(4);
  const [compareMode, setCompareMode] = useState(false);
  const [numB, setNumB] = useState(6);
  const [denB, setDenB] = useState(8);

  const handleDenAChange = (nextDen: number) => {
    setDenA(nextDen);
    if (numA > nextDen) setNumA(nextDen);
  };

  const handleDenBChange = (nextDen: number) => {
    setDenB(nextDen);
    if (numB > nextDen) setNumB(nextDen);
  };

  const valA = numA / denA;
  const valB = numB / denB;
  const isEqual = Math.abs(valA - valB) < 1e-6;
  const comparisonLabel = isEqual
    ? isEn
      ? `${numA}/${denA} equals ${numB}/${denB}`
      : `${numA}/${denA} est égale à ${numB}/${denB}`
    : valA > valB
      ? isEn
        ? `${numA}/${denA} is greater than ${numB}/${denB}`
        : `${numA}/${denA} est plus grande que ${numB}/${denB}`
      : isEn
        ? `${numA}/${denA} is less than ${numB}/${denB}`
        : `${numA}/${denA} est plus petite que ${numB}/${denB}`;

  const presets = [
    { label: isEn ? 'One half (1/2)' : 'Un demi (1/2)', n: 1, d: 2 },
    { label: isEn ? 'One third (1/3)' : 'Un tiers (1/3)', n: 1, d: 3 },
    { label: isEn ? 'Three quarters (3/4)' : 'Trois quarts (3/4)', n: 3, d: 4 },
    { label: isEn ? 'Five eighths (5/8)' : 'Cinq huitièmes (5/8)', n: 5, d: 8 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2
              className={`font-display font-semibold text-slate-900 dark:text-slate-100 ${
                projectionMode ? 'text-2xl' : 'text-xl'
              }`}
            >
              {isEn
                ? 'Visual Fractions (Circle & Bar)'
                : 'Représentation des fractions (Disque & Barre)'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {isEn
                ? 'Click directly on slices of the circle or bar to shade or clear parts.'
                : 'Cliquez directement sur les parts du disque ou de la barre pour colorier ou retirer une fraction.'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span className="font-medium capitalize">
              {getFractionName(numA, denA, lang)}
            </span>
          </div>
        </div>

        <div className="grid gap-8 grid-cols-1 md:grid-cols-2 items-center">
          {/* Fraction A */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {compareMode
                  ? 'Fraction A'
                  : isEn
                    ? 'Circle parts'
                    : 'Partage du disque'}
              </span>
              <span className="font-mono-tabular text-sm font-semibold text-sky-700 dark:text-sky-400">
                {numA}/{denA} · {(valA * 100).toFixed(0)} % ·{' '}
                {valA.toLocaleString(isEn ? 'en-US' : 'fr-FR', {
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>

            <div className="flex justify-center">
              <svg
                viewBox="0 0 220 220"
                className="w-56 h-56 select-none"
                role="img"
                aria-label={`${numA} out of ${denA} slices filled`}
              >
                {Array.from({ length: denA }, (_, i) => {
                  const filled = i < numA;
                  return (
                    <path
                      key={i}
                      d={buildSlicePath(110, 110, 96, i, denA)}
                      fill={filled ? '#0284c7' : emptySliceFill}
                      stroke={sliceStroke}
                      strokeWidth={2.5}
                      onClick={() => setNumA(filled && numA === i + 1 ? i : i + 1)}
                      className="cursor-pointer transition-opacity hover:opacity-90"
                    />
                  );
                })}
                <circle
                  cx="110"
                  cy="110"
                  r="96"
                  fill="none"
                  stroke={theme === 'dark' ? '#475569' : '#cbd5e1'}
                  strokeWidth={1.5}
                  pointerEvents="none"
                />
              </svg>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {isEn
                  ? 'Same fraction on a unit bar (= 1)'
                  : 'Même fraction sur une barre unité (= 1)'}
              </div>
              <div
                className="grid gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
                style={{ gridTemplateColumns: `repeat(${denA}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: denA }, (_, i) => {
                  const filled = i < numA;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setNumA(filled && numA === i + 1 ? i : i + 1)}
                      aria-label={`Part ${i + 1} / ${denA}`}
                      className={`h-9 rounded transition-colors cursor-pointer ${
                        filled
                          ? 'bg-sky-600 hover:bg-sky-700'
                          : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {compareMode ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {isEn ? 'Fraction B (compare)' : 'Fraction B (à comparer)'}
                </span>
                <span className="font-mono-tabular text-sm font-semibold text-amber-700 dark:text-amber-400">
                  {numB}/{denB} · {(valB * 100).toFixed(0)} % ·{' '}
                  {valB.toLocaleString(isEn ? 'en-US' : 'fr-FR', {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>

              <div className="flex justify-center">
                <svg
                  viewBox="0 0 220 220"
                  className="w-56 h-56 select-none"
                  role="img"
                  aria-label={`${numB} out of ${denB} slices filled`}
                >
                  {Array.from({ length: denB }, (_, i) => {
                    const filled = i < numB;
                    return (
                      <path
                        key={i}
                        d={buildSlicePath(110, 110, 96, i, denB)}
                        fill={filled ? '#d97706' : emptySliceFill}
                        stroke={sliceStroke}
                        strokeWidth={2.5}
                        onClick={() =>
                          setNumB(filled && numB === i + 1 ? i : i + 1)
                        }
                        className="cursor-pointer transition-opacity hover:opacity-90"
                      />
                    );
                  })}
                  <circle
                    cx="110"
                    cy="110"
                    r="96"
                    fill="none"
                    stroke={theme === 'dark' ? '#475569' : '#cbd5e1'}
                    strokeWidth={1.5}
                    pointerEvents="none"
                  />
                </svg>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  {isEn ? 'Unit bar for Fraction B' : 'Barre unité de la fraction B'}
                </div>
                <div
                  className="grid gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
                  style={{ gridTemplateColumns: `repeat(${denB}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: denB }, (_, i) => {
                    const filled = i < numB;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          setNumB(filled && numB === i + 1 ? i : i + 1)
                        }
                        aria-label={`Part B ${i + 1} / ${denB}`}
                        className={`h-9 rounded transition-colors cursor-pointer ${
                          filled
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-center gap-6">
                <div className="flex flex-col items-center">
                  <span
                    className={`font-mono-tabular font-bold text-sky-700 dark:text-sky-400 ${
                      projectionMode ? 'text-6xl' : 'text-5xl'
                    }`}
                  >
                    {numA}
                  </span>
                  <div className="w-16 h-1 bg-slate-900 dark:bg-slate-200 my-2 rounded-full" />
                  <span
                    className={`font-mono-tabular font-bold text-slate-900 dark:text-slate-100 ${
                      projectionMode ? 'text-6xl' : 'text-5xl'
                    }`}
                  >
                    {denA}
                  </span>
                </div>

                <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  <div>
                    <span className="font-semibold text-sky-700 dark:text-sky-400">
                      {isEn ? `Numerator (${numA})` : `Numérateur (${numA})`}
                    </span>
                    <p className="text-slate-600 dark:text-slate-400">
                      {isEn
                        ? 'Number of shaded / taken parts.'
                        : 'Nombre de parts coloriées / prises.'}
                    </p>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {isEn
                        ? `Denominator (${denA})`
                        : `Dénominateur (${denA})`}
                    </span>
                    <p className="text-slate-600 dark:text-slate-400">
                      {isEn
                        ? 'Total equal parts in one whole.'
                        : 'Nombre total de parts égales dans l’unité.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {isEn ? 'In words' : 'En lettres'}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 capitalize">
                    {getFractionName(numA, denA, lang)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {isEn ? 'Decimal' : 'Écriture décimale'}
                  </div>
                  <div className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {valA.toLocaleString(isEn ? 'en-US' : 'fr-FR', {
                      maximumFractionDigits: 3,
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {isEn ? 'Percentage' : 'Part de l’unité'}
                  </div>
                  <div className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {(valA * 100).toFixed(0)} %
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {compareMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100">
              <Scale className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
              <span className="font-medium text-sm sm:text-base">
                {isEn ? 'Comparison:' : 'Comparaison :'} {comparisonLabel}
              </span>
            </div>
            <span className="font-mono-tabular text-lg font-bold text-slate-900 dark:text-slate-100">
              {numA}/{denA}{' '}
              {isEqual ? '=' : valA > valB ? '>' : '<'} {numB}/{denB}
            </span>
          </div>
        )}
      </div>

      {/* Right Control Deck */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {isEn ? 'Board controls' : 'Réglages au tableau'}
          </h3>
          <button
            type="button"
            onClick={() => {
              setNumA(3);
              setDenA(4);
              setCompareMode(false);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isEn ? 'Reset' : 'Réinitialiser'}</span>
          </button>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
            {isEn ? 'Common fractions' : 'Fractions courantes (Cycle 3)'}
          </span>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((p) => {
              const active = numA === p.n && denA === p.d;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setDenA(p.d);
                    setNumA(p.n);
                  }}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer whitespace-nowrap truncate ${
                    active
                      ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-200'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <label
                htmlFor="numA"
                className="font-medium text-slate-700 dark:text-slate-300"
              >
                {isEn ? 'Numerator (parts taken)' : 'Numérateur (parts prises)'}
              </label>
              <span className="font-mono-tabular font-semibold text-sky-700 dark:text-sky-400">
                {numA} {isEn ? 'parts' : 'parts'}
              </span>
            </div>
            <input
              id="numA"
              type="range"
              min={0}
              max={denA}
              value={numA}
              onChange={(e) => setNumA(Number(e.target.value))}
              className="w-full accent-sky-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {isEn ? 'Denominator (total parts)' : 'Dénominateur (partage)'}
              </span>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {denA} {isEn ? 'equal parts' : 'parts égales'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {DENOMINATORS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDenAChange(d)}
                  className={`py-1.5 text-xs font-mono-tabular font-medium rounded-md border transition-colors cursor-pointer ${
                    denA === d
                      ? 'bg-slate-900 dark:bg-sky-600 text-white border-slate-900 dark:border-sky-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  /{d}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <button
            type="button"
            onClick={() => setCompareMode((m) => !m)}
            className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
              compareMode
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <span>
              {isEn ? 'Compare two fractions' : 'Comparer deux fractions'}
            </span>
            <span className="text-xs font-semibold">
              {compareMode
                ? isEn
                  ? 'On'
                  : 'Activé'
                : isEn
                  ? 'Off'
                  : 'Désactivé'}
            </span>
          </button>

          {compareMode && (
            <div className="space-y-3 pt-1">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label
                    htmlFor="numB"
                    className="font-medium text-slate-700 dark:text-slate-300"
                  >
                    {isEn ? 'Numerator B' : 'Numérateur B'}
                  </label>
                  <span className="font-mono-tabular font-semibold text-amber-700 dark:text-amber-400">
                    {numB} / {denB}
                  </span>
                </div>
                <input
                  id="numB"
                  type="range"
                  min={0}
                  max={denB}
                  value={numB}
                  onChange={(e) => setNumB(Number(e.target.value))}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {DENOMINATORS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDenBChange(d)}
                    className={`py-1 text-xs font-mono-tabular font-medium rounded-md border transition-colors cursor-pointer ${
                      denB === d
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    /{d}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          <strong className="text-slate-900 dark:text-slate-100 block mb-1">
            {isEn
              ? 'Teaching tip (Grades 4–5)'
              : 'Astuce pédagogique (CM1–CM2)'}
          </strong>
          {isEn ? (
            <>
              Enable comparison with <span className="font-mono-tabular font-semibold">1/2</span> and{' '}
              <span className="font-mono-tabular font-semibold">2/4</span> or{' '}
              <span className="font-mono-tabular font-semibold">4/8</span> to show equivalent fractions cover the exact same area.
            </>
          ) : (
            <>
              Activez la comparaison avec <span className="font-mono-tabular font-semibold">1/2</span> et{' '}
              <span className="font-mono-tabular font-semibold">2/4</span> ou{' '}
              <span className="font-mono-tabular font-semibold">4/8</span> pour montrer que des partages différents peuvent recouvrir exactement la même quantité.
            </>
          )}
        </div>
      </div>
    </div>
  );
}
