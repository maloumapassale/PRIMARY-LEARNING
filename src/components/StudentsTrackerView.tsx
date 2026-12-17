import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  GradeLevel,
  MasteryStatus,
  StudentRecord,
} from '../types/education';

interface StudentsTrackerViewProps {
  students: StudentRecord[];
  onUpdateStatus: (
    studentId: string,
    field: 'lecture' | 'calcul' | 'ecriture' | 'autonomie',
    next: MasteryStatus
  ) => void;
  onUpdateNote: (studentId: string, note: string) => void;
  onAddStudent: (name: string, level: GradeLevel) => void;
  onDeleteStudent: (studentId: string) => void;
  onResetStudents: () => void;
}

const LEVELS: GradeLevel[] = ['CP', 'CE1', 'CE2', 'CM1', 'CM2'];

const STATUS_META: Record<
  MasteryStatus,
  {
    label: string;
    next: MasteryStatus;
    textClass: string;
    bgClass: string;
  }
> = {
  acquis: {
    label: 'Acquis',
    next: 'en_cours',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100',
  },
  en_cours: {
    label: 'En cours',
    next: 'a_consolider',
    textClass: 'text-sky-800',
    bgClass: 'bg-sky-50 border-sky-200 hover:bg-sky-100',
  },
  a_consolider: {
    label: 'À consolider',
    next: 'acquis',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50 border-amber-200 hover:bg-amber-100',
  },
};

function StatusIcon({ status }: { status: MasteryStatus }) {
  if (status === 'acquis') return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
  if (status === 'en_cours') return <Clock className="w-3.5 h-3.5 shrink-0" />;
  return <AlertCircle className="w-3.5 h-3.5 shrink-0" />;
}

export function StudentsTrackerView({
  students,
  onUpdateStatus,
  onUpdateNote,
  onAddStudent,
  onDeleteStudent,
  onResetStudents,
}: StudentsTrackerViewProps) {
  const [filterLevel, setFilterLevel] = useState<'Tous' | GradeLevel>('Tous');
  const [selectedId, setSelectedId] = useState<string>(students[0]?.id ?? '');
  const [newName, setNewName] = useState('');
  const [newLevel, setNewLevel] = useState<GradeLevel>('CE2');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleStudents = students.filter(
    (s) => filterLevel === 'Tous' || s.level === filterLevel
  );

  const selectedStudent =
    students.find((s) => s.id === selectedId) ?? visibleStudents[0] ?? null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddStudent(newName.trim(), newLevel);
    setNewName('');
  };

  const copyParentSummary = async (student: StudentRecord) => {
    const text = [
      `Bilan scolaire — ${student.name} (${student.level})`,
      `• Lecture & Compréhension : ${STATUS_META[student.lecture].label}`,
      `• Calcul & Nombres : ${STATUS_META[student.calcul].label}`,
      `• Écriture & Soin : ${STATUS_META[student.ecriture].label}`,
      `• Autonomie en classe : ${STATUS_META[student.autonomie].label}`,
      student.note ? `Observation : ${student.note}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(student.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  const domains: {
    key: 'lecture' | 'calcul' | 'ecriture' | 'autonomie';
    label: string;
  }[] = [
    { key: 'lecture', label: 'Lecture' },
    { key: 'calcul', label: 'Calcul' },
    { key: 'ecriture', label: 'Écriture' },
    { key: 'autonomie', label: 'Autonomie' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Suivi simple des élèves
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Cliquez sur une compétence pour changer son niveau de maîtrise
            (Acquis → En cours → À consolider).
          </p>
        </div>

        <button
          type="button"
          onClick={onResetStudents}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Réinitialiser la classe exemple</span>
        </button>
      </div>

      {/* Add Student + Level Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1">
          {(['Tous', ...LEVELS] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setFilterLevel(lv)}
              className={`min-h-[44px] px-3 py-1.5 text-xs font-medium rounded-lg transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                filterLevel === lv
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {lv}
            </button>
          ))}
        </div>

        <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Prénom et nom de l’élève"
            className="min-h-[44px] px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-900 w-48"
          />
          <select
            value={newLevel}
            onChange={(e) => setNewLevel(e.target.value as GradeLevel)}
            aria-label="Niveau de l'élève"
            className="min-h-[44px] px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-900"
          >
            {LEVELS.map((lv) => (
              <option key={lv} value={lv}>
                {lv}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ajouter</span>
          </button>
        </form>
      </div>

      {/* Main Split: Roster Table + Selected Pupil Note */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[620px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3.5 px-4">Élève</th>
                {domains.map((d) => (
                  <th key={d.key} className="py-3.5 px-3">
                    {d.label}
                  </th>
                ))}
                <th className="py-3.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visibleStudents.map((stu) => {
                const isSelected = selectedStudent?.id === stu.id;
                return (
                  <tr
                    key={stu.id}
                    onClick={() => setSelectedId(stu.id)}
                    className={`transition-colors cursor-pointer ${
                      isSelected ? 'bg-sky-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {stu.name}
                      </div>
                      <div className="text-xs text-slate-500">{stu.level}</div>
                    </td>
                    {domains.map((d) => {
                      const val = stu[d.key];
                      const meta = STATUS_META[val];
                      return (
                        <td key={d.key} className="py-3 px-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateStatus(stu.id, d.key, meta.next);
                            }}
                            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer ${meta.bgClass} ${meta.textClass}`}
                          >
                            <StatusIcon status={val} />
                            <span>{meta.label}</span>
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteStudent(stu.id);
                        }}
                        aria-label={`Retirer ${stu.name}`}
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Selected Student Observation Panel */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          {selectedStudent ? (
            <>
              <div className="pb-3 border-b border-slate-100">
                <div className="text-xs text-slate-500">
                  Fiche d’observation · {selectedStudent.level}
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  {selectedStudent.name}
                </h2>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="pupilNote"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Observation de l’enseignant (enregistrée automatiquement)
                </label>
                <textarea
                  id="pupilNote"
                  rows={5}
                  value={selectedStudent.note}
                  onChange={(e) =>
                    onUpdateNote(selectedStudent.id, e.target.value)
                  }
                  placeholder="Notez ici les progrès, besoins d'accompagnement ou points positifs..."
                  className="w-full p-3 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <button
                type="button"
                onClick={() => copyParentSummary(selectedStudent)}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.98] transition-all cursor-pointer"
              >
                {copiedId === selectedStudent.id ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Bilan copié pour les parents</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copier le bilan pour les parents</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <div className="text-sm text-slate-600">
              Sélectionnez ou ajoutez un élève pour rédiger une observation.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
