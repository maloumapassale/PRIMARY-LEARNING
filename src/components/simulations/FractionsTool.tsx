import { CheckCircle2, RotateCcw, Scale } from 'lucide-react';
import { useState } from 'react';

interface FractionsToolProps {
  projectionMode?: boolean;
}

const FRACTION_NAMES: Record<number, string> = {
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

const DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12];

function getFractionFrenchName(num: number, den: number): string {
  const unit = FRACTION_NAMES[den] ?? `${den}e`;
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
    ? `${numA}/${denA} est égale à ${numB}/${denB}`
    : valA > valB
      ? `${numA}/${denA} est plus grande que ${numB}/${denB}`
      : `${numA}/${denA} est plus petite que ${numB}/${denB}`;

  const presets = [
    { label: 'Un demi (1/2)', n: 1, d: 2 },
    { label: 'Un tiers (1/3)', n: 1, d: 3 },
    { label: 'Trois quarts (3/4)', n: 3, d: 4 },
    { label: 'Cinq huitièmes (5/8)', n: 5, d: 8 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Zone: Interactive Visual Stage (65%) */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2
              className={`font-display font-semibold text-slate-900 ${
                projectionMode ? 'text-2xl' : 'text-xl'
              }`}
            >
              Représentation des fractions (Disque &amp; Barre)
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Cliquez directement sur les parts du disque ou de la barre pour
              colorier ou retirer une fraction.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <CheckCircle2 className="w-4 h-4 text-sky-600" />
            <span className="font-medium">
              {getFractionFrenchName(numA, denA)}
            </span>
          </div>
        </div>

        {/* Main Fraction Display */}
        <div
          className={`grid gap-8 ${
            compareMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 items-center'
          }`}
        >
          {/* Fraction A: Pie + Bar */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                {compareMode ? 'Fraction A' : 'Partage du disque'}
              </span>
              <span className="font-mono-tabular text-sm font-semibold text-sky-700">
                {numA}/{denA} · {(valA * 100).toFixed(0)} % ·{' '}
                {valA.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex justify-center">
              <svg
                viewBox="0 0 220 220"
                className="w-56 h-56 select-none"
                role="img"
                aria-label={`Disque partagé en ${denA} parts égales dont ${numA} sont coloriées`}
              >
                {Array.from({ length: denA }, (_, i) => {
                  const filled = i < numA;
                  return (
                    <path
                      key={i}
                      d={buildSlicePath(110, 110, 96, i, denA)}
                      fill={filled ? '#0284c7' : '#f1f5f9'}
                      stroke="#ffffff"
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
                  stroke="#cbd5e1"
                  strokeWidth={1.5}
                  pointerEvents="none"
                />
              </svg>
            </div>

            {/* Linear Fraction Bar */}
            <div>
              <div className="text-xs text-slate-500 mb-1.5">
                Même fraction sur une barre unité (= 1)
              </div>
              <div className="grid gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200" style={{ gridTemplateColumns: `repeat(${denA}, minmax(0, 1fr))` }}>
                {Array.from({ length: denA }, (_, i) => {
                  const filled = i < numA;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setNumA(filled && numA === i + 1 ? i : i + 1)}
                      aria-label={`Part ${i + 1} sur ${denA}`}
                      className={`h-9 rounded transition-colors cursor-pointer ${
                        filled
                          ? 'bg-sky-600 hover:bg-sky-700'
                          : 'bg-white hover:bg-slate-50 border border-slate-200'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right side of stage: either Fraction B (Compare) or Big Mathematical Notation */}
          {compareMode ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">
                  Fraction B (à comparer)
                </span>
                <span className="font-mono-tabular text-sm font-semibold text-amber-700">
                  {numB}/{denB} · {(valB * 100).toFixed(0)} % ·{' '}
                  {valB.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-center">
                <svg
                  viewBox="0 0 220 220"
                  className="w-56 h-56 select-none"
                  role="img"
                  aria-label={`Disque B partagé en ${denB} parts égales dont ${numB} sont coloriées`}
                >
                  {Array.from({ length: denB }, (_, i) => {
                    const filled = i < numB;
                    return (
                      <path
                        key={i}
                        d={buildSlicePath(110, 110, 96, i, denB)}
                        fill={filled ? '#d97706' : '#f1f5f9'}
                        stroke="#ffffff"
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
                    stroke="#cbd5e1"
                    strokeWidth={1.5}
                    pointerEvents="none"
                  />
                </svg>
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-1.5">
                  Barre unité de la fraction B
                </div>
                <div className="grid gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200" style={{ gridTemplateColumns: `repeat(${denB}, minmax(0, 1fr))` }}>
                  {Array.from({ length: denB }, (_, i) => {
                    const filled = i < numB;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          setNumB(filled && numB === i + 1 ? i : i + 1)
                        }
                        aria-label={`Part B ${i + 1} sur ${denB}`}
                        className={`h-9 rounded transition-colors cursor-pointer ${
                          filled
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-white hover:bg-slate-50 border border-slate-200'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-center gap-6">
                <div className="flex flex-col items-center">
                  <span
                    className={`font-mono-tabular font-bold text-sky-700 ${
                      projectionMode ? 'text-6xl' : 'text-5xl'
                    }`}
                  >
                    {numA}
                  </span>
                  <div className="w-16 h-1 bg-slate-900 my-2 rounded-full" />
                  <span
                    className={`font-mono-tabular font-bold text-slate-900 ${
                      projectionMode ? 'text-6xl' : 'text-5xl'
                    }`}
                  >
                    {denA}
                  </span>
                </div>

                <div className="space-y-2 text-sm text-slate-700">
                  <div>
                    <span className="font-semibold text-sky-700">
                      Numérateur ({numA})
                    </span>
                    <p className="text-slate-600">
                      Nombre de parts coloriées / prises.
                    </p>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900">
                      Dénominateur ({denA})
                    </span>
                    <p className="text-slate-600">
                      Nombre total de parts égales dans l’unité.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-xs text-slate-500">En lettres</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5 capitalize">
                    {getFractionFrenchName(numA, denA)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Écriture décimale</div>
                  <div className="font-mono-tabular text-sm font-semibold text-slate-900 mt-0.5">
                    {valA.toLocaleString('fr-FR', { maximumFractionDigits: 3 })}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Part de l’unité</div>
                  <div className="font-mono-tabular text-sm font-semibold text-slate-900 mt-0.5">
                    {(valA * 100).toFixed(0)} %
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {compareMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2.5 text-slate-900">
              <Scale className="w-5 h-5 text-sky-600 shrink-0" />
              <span className="font-medium text-sm sm:text-base">
                Comparaison : {comparisonLabel}
              </span>
            </div>
            <span className="font-mono-tabular text-lg font-bold text-slate-900">
              {numA}/{denA}{' '}
              {isEqual ? '=' : valA > valB ? '>' : '<'} {numB}/{denB}
            </span>
          </div>
        )}
      </div>

      {/* Right Zone: Teacher Controls & Concept Deck (35%) */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Réglages au tableau
          </h3>
          <button
            type="button"
            onClick={() => {
              setNumA(3);
              setDenA(4);
              setCompareMode(false);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
        </div>

        {/* Presets */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-600 block">
            Fractions courantes (Cycle 3)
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
                      ? 'bg-sky-50 border-sky-300 text-sky-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Fraction A Controls */}
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <label htmlFor="numA" className="font-medium text-slate-700">
                Numérateur (parts prises)
              </label>
              <span className="font-mono-tabular font-semibold text-sky-700">
                {numA} parts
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
              <span className="font-medium text-slate-700">
                Dénominateur (partage)
              </span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {denA} parts égales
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
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  /{d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Compare Mode Toggle */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <button
            type="button"
            onClick={() => setCompareMode((m) => !m)}
            className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
              compareMode
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>Comparer deux fractions</span>
            <span className="text-xs font-semibold">
              {compareMode ? 'Activé' : 'Désactivé'}
            </span>
          </button>

          {compareMode && (
            <div className="space-y-3 pt-1">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="numB" className="font-medium text-slate-700">
                    Numérateur B
                  </label>
                  <span className="font-mono-tabular font-semibold text-amber-700">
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
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    /{d}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Pedagogical Tip */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
          <strong className="text-slate-900 block mb-1">
            Astuce pédagogique (CM1–CM2)
          </strong>
          Activez la comparaison avec <span className="font-mono-tabular font-semibold">1/2</span> et{' '}
          <span className="font-mono-tabular font-semibold">2/4</span> ou{' '}
          <span className="font-mono-tabular font-semibold">4/8</span> pour montrer que des partages différents peuvent recouvrir exactement la même quantité.
        </div>
      </div>
    </div>
  );
}
