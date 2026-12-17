import { ArrowRight, RotateCcw, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';

interface NumberLineToolProps {
  projectionMode?: boolean;
}

interface JumpStep {
  from: number;
  to: number;
  delta: number;
  label: string;
}

function computeMentalJumps(
  start: number,
  amount: number,
  op: 'add' | 'sub',
  lang: 'fr' | 'en'
): JumpStep[] {
  const steps: JumpStep[] = [];
  if (amount === 0) return steps;
  const isEn = lang === 'en';

  let current = start;
  const tens = Math.floor(amount / 10) * 10;
  const units = amount % 10;

  if (op === 'add') {
    if (tens > 0) {
      const next = current + tens;
      steps.push({
        from: current,
        to: next,
        delta: tens,
        label: `+ ${tens} (${isEn ? 'tens' : 'dizaines'})`,
      });
      current = next;
    }
    if (units > 0) {
      const nextTen = Math.ceil((current + 0.1) / 10) * 10;
      const toNextTen = nextTen - current;
      if (current % 10 !== 0 && units > toNextTen) {
        steps.push({
          from: current,
          to: nextTen,
          delta: toNextTen,
          label: `+ ${toNextTen} (${isEn ? 'to next ten' : 'à la dizaine'})`,
        });
        const rem = units - toNextTen;
        steps.push({
          from: nextTen,
          to: nextTen + rem,
          delta: rem,
          label: `+ ${rem}`,
        });
      } else {
        steps.push({
          from: current,
          to: current + units,
          delta: units,
          label: `+ ${units}`,
        });
      }
    }
  } else {
    if (tens > 0) {
      const next = current - tens;
      steps.push({
        from: current,
        to: next,
        delta: -tens,
        label: `− ${tens} (${isEn ? 'tens' : 'dizaines'})`,
      });
      current = next;
    }
    if (units > 0) {
      const prevTen = Math.floor(current / 10) * 10;
      const toPrevTen = current - prevTen;
      if (current % 10 !== 0 && units > toPrevTen) {
        steps.push({
          from: current,
          to: prevTen,
          delta: -toPrevTen,
          label: `− ${toPrevTen} (${isEn ? 'to ten' : 'à la dizaine'})`,
        });
        const rem = units - toPrevTen;
        steps.push({
          from: prevTen,
          to: prevTen - rem,
          delta: -rem,
          label: `− ${rem}`,
        });
      } else {
        steps.push({
          from: current,
          to: current - units,
          delta: -units,
          label: `− ${units}`,
        });
      }
    }
  }

  return steps;
}

export function NumberLineTool({
  projectionMode = false,
}: NumberLineToolProps) {
  const { lang, theme } = useAppPreferences();
  const isEn = lang === 'en';
  const axisStroke = theme === 'dark' ? '#cbd5e1' : '#0f172a';

  const [op, setOp] = useState<'add' | 'sub'>('add');
  const [startVal, setStartVal] = useState(24);
  const [deltaVal, setDeltaVal] = useState(18);
  const [visibleSteps, setVisibleSteps] = useState(3);

  const safeStart = op === 'sub' && deltaVal > startVal ? deltaVal : startVal;
  const result = op === 'add' ? safeStart + deltaVal : safeStart - deltaVal;
  const steps = computeMentalJumps(safeStart, deltaVal, op, lang);
  const shownSteps = steps.slice(0, visibleSteps);

  const minBound = 0;
  const maxBound = Math.max(60, Math.ceil((Math.max(safeStart, result) + 8) / 10) * 10);

  const mapX = (val: number) => {
    const pad = 42;
    const width = 760 - pad * 2;
    return pad + ((val - minBound) / (maxBound - minBound)) * width;
  };

  const randomize = () => {
    const nextOp = Math.random() > 0.4 ? 'add' : 'sub';
    if (nextOp === 'add') {
      const a = Math.floor(Math.random() * 45) + 12;
      const b = Math.floor(Math.random() * 28) + 6;
      setOp('add');
      setStartVal(a);
      setDeltaVal(b);
    } else {
      const a = Math.floor(Math.random() * 45) + 32;
      const b = Math.floor(Math.random() * 24) + 6;
      setOp('sub');
      setStartVal(a);
      setDeltaVal(b);
    }
    setVisibleSteps(10);
  };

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
                ? 'Mental Math by Jumps on the Number Line'
                : 'Calcul mental par sauts sur la droite graduée'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {isEn
                ? 'Break down tens and bridge through friendly round numbers.'
                : 'Décomposer les dizaines et passer par la dizaine entière pour calculer de tête sans poser.'}
            </p>
          </div>
          <div
            className={`font-mono-tabular font-bold text-sky-700 dark:text-sky-400 ${
              projectionMode ? 'text-3xl' : 'text-2xl'
            }`}
          >
            {safeStart} {op === 'add' ? '+' : '−'} {deltaVal} = {result}
          </div>
        </div>

        {/* SVG Number Line */}
        <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-4 overflow-x-auto">
          <svg
            viewBox="0 0 760 230"
            className="w-full min-w-[600px] h-auto select-none"
            role="img"
            aria-label={`Number line ${safeStart} ${op} ${deltaVal} = ${result}`}
          >
            <line
              x1={mapX(minBound)}
              y1="165"
              x2={mapX(maxBound)}
              y2="165"
              stroke={axisStroke}
              strokeWidth="2.5"
            />

            {Array.from({ length: maxBound / 5 + 1 }, (_, i) => {
              const v = i * 5;
              const x = mapX(v);
              const isTen = v % 10 === 0;
              return (
                <g key={v}>
                  <line
                    x1={x}
                    y1={isTen ? 154 : 159}
                    x2={x}
                    y2={isTen ? 176 : 171}
                    stroke={isTen ? axisStroke : '#94a3b8'}
                    strokeWidth={isTen ? 2 : 1.2}
                  />
                  {isTen && (
                    <text
                      x={x}
                      y="196"
                      textAnchor="middle"
                      className="font-mono-tabular fill-slate-700 dark:fill-slate-300 text-xs font-medium"
                    >
                      {v}
                    </text>
                  )}
                </g>
              );
            })}

            <circle
              cx={mapX(safeStart)}
              cy="165"
              r="6"
              fill={axisStroke}
            />
            <text
              x={mapX(safeStart)}
              y="214"
              textAnchor="middle"
              className="font-mono-tabular fill-slate-900 dark:fill-slate-100 text-xs font-bold"
            >
              {isEn ? 'Start' : 'Départ'} : {safeStart}
            </text>

            {shownSteps.map((step, index) => {
              const x1 = mapX(step.from);
              const x2 = mapX(step.to);
              const midX = (x1 + x2) / 2;
              const span = Math.abs(x2 - x1);
              const arcHeight = Math.min(95, Math.max(38, span * 0.45));
              const ctrlY = 165 - arcHeight;
              const isTens = Math.abs(step.delta) >= 10;
              const color = isTens ? '#0ea5e9' : '#f59e0b';

              return (
                <g key={`${step.from}-${step.to}-${index}`}>
                  <path
                    d={`M ${x1} 160 Q ${midX} ${ctrlY} ${x2} 160`}
                    fill="none"
                    stroke={color}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle cx={x2} cy="165" r="5" fill={color} />
                  <text
                    x={midX}
                    y={ctrlY + arcHeight * 0.35}
                    textAnchor="middle"
                    className="font-mono-tabular text-xs font-bold"
                    fill={color}
                  >
                    {step.label}
                  </text>
                  <text
                    x={x2}
                    y="146"
                    textAnchor="middle"
                    className="font-mono-tabular text-xs font-semibold fill-slate-800 dark:fill-slate-200"
                  >
                    {step.to}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
            {isEn ? 'Step-by-step breakdown' : 'Décomposition pas à pas'}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {shownSteps.map((step, idx) => (
              <div
                key={idx}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
                  {step.from}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-mono-tabular font-bold text-sky-700 dark:text-sky-400">
                  {step.to}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ({step.label})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Control Deck */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {isEn ? 'Calculation settings' : 'Paramètres du calcul'}
          </h3>
          <button
            type="button"
            onClick={() => {
              setOp('add');
              setStartVal(24);
              setDeltaVal(18);
              setVisibleSteps(10);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isEn ? 'Reset' : 'Réinitialiser'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setOp('add')}
            className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              op === 'add'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Addition (+)
          </button>
          <button
            type="button"
            onClick={() => setOp('sub')}
            className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              op === 'sub'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isEn ? 'Subtraction (−)' : 'Soustraction (−)'}
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <label
                htmlFor="nlStart"
                className="font-medium text-slate-700 dark:text-slate-300"
              >
                {isEn ? 'Starting number' : 'Nombre de départ'}
              </label>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {safeStart}
              </span>
            </div>
            <input
              id="nlStart"
              type="range"
              min={op === 'sub' ? deltaVal : 0}
              max={75}
              value={safeStart}
              onChange={(e) => {
                setStartVal(Number(e.target.value));
                setVisibleSteps(10);
              }}
              className="w-full accent-slate-900 dark:accent-sky-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <label
                htmlFor="nlDelta"
                className="font-medium text-slate-700 dark:text-slate-300"
              >
                {op === 'add'
                  ? isEn
                    ? 'Amount to add'
                    : 'Quantité à ajouter'
                  : isEn
                    ? 'Amount to subtract'
                    : 'Quantité à retirer'}
              </label>
              <span className="font-mono-tabular font-semibold text-sky-700 dark:text-sky-400">
                {deltaVal}
              </span>
            </div>
            <input
              id="nlDelta"
              type="range"
              min={1}
              max={35}
              value={deltaVal}
              onChange={(e) => {
                setDeltaVal(Number(e.target.value));
                setVisibleSteps(10);
              }}
              className="w-full accent-sky-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
            {isEn ? 'Classroom reveal pace' : 'Rythme d’explication en classe'}
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                setVisibleSteps((v) => (v >= steps.length ? 1 : v + 1))
              }
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {isEn ? 'Next jump' : 'Saut suivant'} (
              {Math.min(visibleSteps, steps.length)}/{steps.length})
            </button>
            <button
              type="button"
              onClick={() => setVisibleSteps(steps.length)}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-sky-600 text-white hover:bg-slate-800 dark:hover:bg-sky-500 transition-colors cursor-pointer"
            >
              {isEn ? 'Show all' : 'Tout afficher'}
            </button>
          </div>
          <button
            type="button"
            onClick={randomize}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'New random calculation' : 'Nouveau calcul aléatoire'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
