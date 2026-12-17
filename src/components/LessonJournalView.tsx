import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  ClassroomToolId,
  GradeLevel,
  LessonSession,
  SchoolDay,
} from '../types/education';

interface LessonJournalViewProps {
  lessons: LessonSession[];
  onToggleComplete: (id: string) => void;
  onAddLesson: (lesson: Omit<LessonSession, 'id' | 'completed' | 'isCustom'>) => void;
  onDeleteLesson: (id: string) => void;
  onResetLessons: () => void;
  onOpenTool: (tool: ClassroomToolId) => void;
}

const DAYS: SchoolDay[] = ['Lundi', 'Mardi', 'Jeudi', 'Vendredi'];
const LEVELS: GradeLevel[] = ['CP', 'CE1', 'CE2', 'CM1', 'CM2'];

export function LessonJournalView({
  lessons,
  onToggleComplete,
  onAddLesson,
  onDeleteLesson,
  onResetLessons,
  onOpenTool,
}: LessonJournalViewProps) {
  const [selectedDay, setSelectedDay] = useState<'Tous' | SchoolDay>('Tous');
  const [selectedLevel, setSelectedLevel] = useState<'Tous' | GradeLevel>('Tous');
  const [showForm, setShowForm] = useState(false);

  const [day, setDay] = useState<SchoolDay>('Lundi');
  const [startTime, setStartTime] = useState('09h00');
  const [endTime, setEndTime] = useState('09h45');
  const [level, setLevel] = useState<GradeLevel>('CE2');
  const [subject, setSubject] = useState('Mathématiques');
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [material, setMaterial] = useState('Ardoises · Cahier du jour');

  const filtered = lessons.filter((l) => {
    const matchDay = selectedDay === 'Tous' || l.day === selectedDay;
    const matchLevel = selectedLevel === 'Tous' || l.level === selectedLevel;
    return matchDay && matchLevel;
  });

  const completedCount = lessons.filter((l) => l.completed).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !objective.trim()) return;
    onAddLesson({
      day,
      startTime: startTime.trim() || '09h00',
      endTime: endTime.trim() || '09h45',
      level,
      subject: subject.trim() || 'Français',
      title: title.trim(),
      objective: objective.trim(),
      material: material.trim() || 'Cahier',
    });
    setTitle('');
    setObjective('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Cahier journal de la semaine
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Organisez vos séances du CP au CM2 et lancez directement les outils
            du tableau.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-tabular text-xs font-medium text-slate-600">
            {completedCount} / {lessons.length} séances réalisées
          </span>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une séance</span>
          </button>
        </div>
      </div>

      {/* Add Lesson Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Nouvelle séance dans le cahier journal
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Annuler
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jour
              </label>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value as SchoolDay)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Niveau
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as GradeLevel)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
              >
                {LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Début
              </label>
              <input
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="09h00"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Fin
              </label>
              <input
                type="text"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="09h45"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Discipline
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Français, Maths..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Titre de la séance *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. : Découverte de la multiplication par 10"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Matériel nécessaire
              </label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="Ardoises, étiquettes, manuel..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Objectif d’apprentissage *
            </label>
            <input
              type="text"
              required
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Ce que les élèves doivent savoir faire en fin de séance"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer"
            >
              Enregistrer la séance
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1">
          {(['Tous', ...DAYS] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDay(d)}
              className={`min-h-[44px] px-3 py-1.5 text-xs font-medium rounded-lg transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                selectedDay === d
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {(['Tous', ...LEVELS] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setSelectedLevel(lv)}
                className={`min-h-[44px] px-3 py-1.5 text-xs font-medium rounded-lg transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedLevel === lv
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lv}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onResetLessons}
            title="Restaurer la semaine type"
            className="inline-flex items-center gap-1 min-h-[44px] px-3 py-1.5 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Semaine type</span>
          </button>
        </div>
      </div>

      {/* Lessons List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-600">
          Aucune séance ne correspond à ce filtre. Ajoutez une séance ou
          élargissez les critères ci-dessus.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {filtered.map((lesson) => (
            <div
              key={lesson.id}
              className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                lesson.completed ? 'bg-slate-50/70' : 'bg-white'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => onToggleComplete(lesson.id)}
                  aria-label={
                    lesson.completed
                      ? 'Marquer comme non réalisée'
                      : 'Marquer comme réalisée'
                  }
                  className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-slate-400 hover:text-sky-600 transition-colors cursor-pointer shrink-0"
                >
                  {lesson.completed ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  ) : (
                    <Circle className="w-6 h-6" />
                  )}
                </button>

                <div className="space-y-1">
                  {/* Unboxed clean metadata with typographic separators */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">
                      {lesson.day}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {lesson.startTime}–{lesson.endTime}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-sky-700">
                      {lesson.level}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lesson.subject}</span>
                    {lesson.completed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-emerald-700">
                          Séance faite
                        </span>
                      </>
                    )}
                  </div>

                  <h3
                    className={`font-display text-base font-semibold ${
                      lesson.completed
                        ? 'text-slate-500 line-through'
                        : 'text-slate-900'
                    }`}
                  >
                    {lesson.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {lesson.objective}
                  </p>
                  <div className="text-xs text-slate-500">
                    Matériel : {lesson.material}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                {lesson.linkedTool && (
                  <button
                    type="button"
                    onClick={() => onOpenTool(lesson.linkedTool!)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-lg border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Ouvrir au tableau</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {lesson.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteLesson(lesson.id)}
                    aria-label="Supprimer cette séance"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
