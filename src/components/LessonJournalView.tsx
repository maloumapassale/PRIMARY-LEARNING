import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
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

const DAY_EN: Record<SchoolDay, string> = {
  Lundi: 'Monday',
  Mardi: 'Tuesday',
  Jeudi: 'Thursday',
  Vendredi: 'Friday',
};

export function LessonJournalView({
  lessons,
  onToggleComplete,
  onAddLesson,
  onDeleteLesson,
  onResetLessons,
  onOpenTool,
}: LessonJournalViewProps) {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
            {isEn ? 'Weekly Lesson Planner' : 'Cahier journal de la semaine'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {isEn
              ? 'Plan Grades 1–5 lessons and launch interactive board tools directly.'
              : 'Organisez vos séances du CP au CM2 et lancez directement les outils du tableau.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-tabular text-xs font-medium text-slate-600 dark:text-slate-400">
            {completedCount} / {lessons.length}{' '}
            {isEn ? 'completed' : 'séances réalisées'}
          </span>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-sky-600 text-white hover:bg-slate-800 dark:hover:bg-sky-500 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? 'Add lesson' : 'Ajouter une séance'}</span>
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {isEn
                ? 'New lesson session'
                : 'Nouvelle séance dans le cahier journal'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              {isEn ? 'Cancel' : 'Annuler'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isEn ? 'Day' : 'Jour'}
              </label>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value as SchoolDay)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {isEn ? DAY_EN[d] : d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isEn ? 'Level' : 'Niveau'}
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as GradeLevel)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isEn ? 'Start' : 'Début'}
              </label>
              <input
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="09h00"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isEn ? 'End' : 'Fin'}
              </label>
              <input
                type="text"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="09h45"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isEn ? 'Subject' : 'Discipline'}
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Français, Maths..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isEn ? 'Lesson title *' : 'Titre de la séance *'}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isEn
                    ? 'e.g. Multiplying by 10'
                    : 'Ex. : Découverte de la multiplication par 10'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isEn ? 'Materials needed' : 'Matériel nécessaire'}
              </label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder={
                  isEn
                    ? 'Slates, flashcards, workbook...'
                    : 'Ardoises, étiquettes, manuel...'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {isEn ? 'Learning objective *' : 'Objectif d’apprentissage *'}
            </label>
            <input
              type="text"
              required
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder={
                isEn
                  ? 'What pupils should be able to do by the end of the session'
                  : 'Ce que les élèves doivent savoir faire en fin de séance'
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer"
            >
              {isEn ? 'Save session' : 'Enregistrer la séance'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1">
          {(['Tous', ...DAYS] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDay(d)}
              className={`min-h-[44px] px-3 py-1.5 text-xs font-medium rounded-lg transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                selectedDay === d
                  ? 'bg-slate-900 dark:bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {d === 'Tous' ? (isEn ? 'All' : 'Tous') : isEn ? DAY_EN[d] : d}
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
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {lv === 'Tous' ? (isEn ? 'All' : 'Tous') : lv}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onResetLessons}
            title={isEn ? 'Restore default week' : 'Restaurer la semaine type'}
            className="inline-flex items-center gap-1 min-h-[44px] px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isEn ? 'Sample week' : 'Semaine type'}</span>
          </button>
        </div>
      </div>

      {/* Lessons List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-600 dark:text-slate-400">
          {isEn
            ? 'No lessons match this filter. Add a session or widen your filters above.'
            : 'Aucune séance ne correspond à ce filtre. Ajoutez une séance ou élargissez les critères ci-dessus.'}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((lesson) => (
            <div
              key={lesson.id}
              className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                lesson.completed
                  ? 'bg-slate-50/70 dark:bg-slate-800/40'
                  : 'bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => onToggleComplete(lesson.id)}
                  aria-label={
                    lesson.completed
                      ? isEn
                        ? 'Mark as incomplete'
                        : 'Marquer comme non réalisée'
                      : isEn
                        ? 'Mark as completed'
                        : 'Marquer comme réalisée'
                  }
                  className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-slate-400 hover:text-sky-600 transition-colors cursor-pointer shrink-0"
                >
                  {lesson.completed ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="w-6 h-6" />
                  )}
                </button>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {isEn ? DAY_EN[lesson.day] : lesson.day}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {lesson.startTime}–{lesson.endTime}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-sky-700 dark:text-sky-400">
                      {lesson.level}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lesson.subject}</span>
                    {lesson.completed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          {isEn ? 'Done' : 'Séance faite'}
                        </span>
                      </>
                    )}
                  </div>

                  <h3
                    className={`font-display text-base font-semibold ${
                      lesson.completed
                        ? 'text-slate-500 dark:text-slate-400 line-through'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {lesson.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {lesson.objective}
                  </p>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {isEn ? 'Materials' : 'Matériel'} : {lesson.material}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                {lesson.linkedTool && (
                  <button
                    type="button"
                    onClick={() => onOpenTool(lesson.linkedTool!)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/60 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>
                      {isEn ? 'Open on board' : 'Ouvrir au tableau'}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {lesson.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteLesson(lesson.id)}
                    aria-label={isEn ? 'Delete lesson' : 'Supprimer cette séance'}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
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
