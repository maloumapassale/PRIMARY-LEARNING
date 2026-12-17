import {
  ArrowLeft,
  BookOpen,
  BookOpenCheck,
  Calculator,
  CalendarDays,
  Clock,
  GraduationCap,
  Home,
  LayoutGrid,
  PlayCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ClassroomTimer } from './components/ClassroomTimer';
import { KidsLearningApp } from './components/KidsLearningApp';
import { LessonJournalView } from './components/LessonJournalView';
import { MorningRitualsView } from './components/MorningRitualsView';
import { StudentsTrackerView } from './components/StudentsTrackerView';
import { ClockTool } from './components/simulations/ClockTool';
import { FractionsTool } from './components/simulations/FractionsTool';
import { NumberLineTool } from './components/simulations/NumberLineTool';
import { INITIAL_LESSONS, INITIAL_STUDENTS } from './data/primaryData';
import {
  ClassroomToolId,
  GradeLevel,
  KidPage,
  LessonSession,
  MasteryStatus,
  StudentRecord,
  TeacherSection,
} from './types/education';

const LESSONS_KEY = 'atelier_savoir_primaire_lessons_v1';
const STUDENTS_KEY = 'atelier_savoir_primaire_students_v1';

export default function App() {
  const [mode, setMode] = useState<'kids' | 'teacher'>('kids');
  const [kidPage, setKidPage] = useState<KidPage>('accueil');
  const [teacherSection, setTeacherSection] =
    useState<TeacherSection>('tableau');
  const [activeTool, setActiveTool] = useState<ClassroomToolId>('fractions');

  const [lessons, setLessons] = useState<LessonSession[]>(() => {
    try {
      const saved = localStorage.getItem(LESSONS_KEY);
      return saved ? (JSON.parse(saved) as LessonSession[]) : INITIAL_LESSONS;
    } catch {
      return INITIAL_LESSONS;
    }
  });

  const [students, setStudents] = useState<StudentRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STUDENTS_KEY);
      return saved ? (JSON.parse(saved) as StudentRecord[]) : INITIAL_STUDENTS;
    } catch {
      return INITIAL_STUDENTS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LESSONS_KEY, JSON.stringify(lessons));
    } catch {
      // Ignore storage quota errors
    }
  }, [lessons]);

  useEffect(() => {
    try {
      localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
    } catch {
      // Ignore storage quota errors
    }
  }, [students]);

  const kidNavItems: {
    id: KidPage;
    label: string;
    mobileLabel: string;
    icon: typeof Home;
  }[] = [
    { id: 'accueil', label: '1. Accueil', mobileLabel: 'Accueil', icon: Home },
    {
      id: 'domaines',
      label: '2. Matières',
      mobileLabel: 'Matières',
      icon: LayoutGrid,
    },
    { id: 'etude', label: '3. Étudier', mobileLabel: 'Étudier', icon: BookOpen },
    { id: 'quiz', label: '4. Quiz', mobileLabel: 'Quiz', icon: PlayCircle },
  ];

  const teacherNavItems: {
    id: TeacherSection;
    label: string;
    icon: typeof Home;
  }[] = [
    { id: 'tableau', label: 'Tableau', icon: Calculator },
    { id: 'journal', label: 'Journal', icon: CalendarDays },
    { id: 'eleves', label: 'Élèves', icon: Users },
    { id: 'rituels', label: 'Rituels', icon: Sparkles },
  ];

  const tools: {
    id: ClassroomToolId;
    label: string;
    cycle: string;
    icon: typeof Calculator;
  }[] = [
    {
      id: 'fractions',
      label: 'Fractions visuelles',
      cycle: 'CM1–CM2',
      icon: Calculator,
    },
    {
      id: 'horloge',
      label: 'Horloge & Durées',
      cycle: 'CE1–CM1',
      icon: Clock,
    },
    {
      id: 'droite',
      label: 'Droite graduée',
      cycle: 'CP–CE2',
      icon: BookOpenCheck,
    },
  ];

  const mobileBackTarget = (): KidPage | null => {
    if (mode !== 'kids') return null;
    if (kidPage === 'domaines') return 'accueil';
    if (kidPage === 'etude') return 'domaines';
    if (kidPage === 'quiz') return 'etude';
    return null;
  };

  const backPage = mobileBackTarget();
  const activeKidTitle =
    kidNavItems.find((item) => item.id === kidPage)?.mobileLabel ?? 'Accueil';
  const activeTeacherTitle =
    teacherNavItems.find((item) => item.id === teacherSection)?.label ??
    'Tableau';

  return (
    <div
      className={`min-h-screen flex flex-col text-slate-900 ${
        mode === 'kids'
          ? 'bg-gradient-to-br from-pink-50/70 via-white to-sky-50/70'
          : 'bg-slate-50'
      }`}
    >
      {/* Android Top App Bar (Mobile) & 3-Zone Top Bar (Desktop) */}
      <header className="md:sticky md:top-0 z-30 bg-white/95 backdrop-blur-md border-b border-pink-200/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Back Arrow on mobile subpages + Brand wordmark */}
          <div className="flex items-center gap-2 min-w-0">
            {backPage && (
              <button
                type="button"
                onClick={() => {
                  setKidPage(backPage);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-label="Page précédente"
                className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-700 hover:bg-pink-50 active:scale-95 transition-transform cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMode('kids');
                setKidPage('accueil');
              }}
              className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer min-w-0"
            >
              <img
                src="/assets/aistudio/Capture_d__cran_2026-12-10_122106_67da315e.png"
                alt="Logo Passale"
                className="w-8 h-8 object-contain mix-blend-multiply shrink-0"
              />
              <span className="md:inline hidden">
                <span className="text-sky-600">Pas</span>
                <span className="text-pink-600">sale</span>
              </span>
              <span className="md:hidden truncate">
                {mode === 'kids'
                  ? `Passale · ${activeKidTitle}`
                  : `Passale · ${activeTeacherTitle}`}
              </span>
            </button>
          </div>

          {/* Zone 2 (Desktop): 4 concise single-line text nav links */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-7 text-sm font-semibold"
          >
            {mode === 'kids'
              ? kidNavItems.map((item, idx) => {
                  const isActive = kidPage === item.id;
                  const activeBorder =
                    idx % 2 === 0
                      ? 'border-pink-600 text-pink-700'
                      : 'border-sky-600 text-sky-700';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setKidPage(item.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                        isActive
                          ? activeBorder
                          : 'text-slate-600 border-transparent hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })
              : teacherNavItems.map((item) => {
                  const isActive = teacherSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTeacherSection(item.id)}
                      className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                        isActive
                          ? 'text-slate-900 border-sky-600'
                          : 'text-slate-600 border-transparent hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {mode === 'kids' ? (
              <button
                type="button"
                onClick={() => setMode('teacher')}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-800 bg-sky-50 border border-sky-200 rounded-full md:rounded-xl hover:bg-sky-100 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4 text-sky-700 md:hidden" />
                <span className="hidden sm:inline">Coin Enseignant</span>
                <span className="sm:hidden">Profs</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('kids');
                  setKidPage('accueil');
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-pink-600 to-sky-600 rounded-full md:rounded-xl hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Enfants</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content (bottom padding clears Android Fixed Bottom Tab Bar on mobile) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-5 pb-24 md:py-8 space-y-6 md:space-y-8">
        {mode === 'kids' ? (
          <KidsLearningApp page={kidPage} onNavigatePage={setKidPage} />
        ) : (
          <>
            {teacherSection === 'tableau' && (
              <section className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    Outils interactifs pour le tableau
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Manipulez les fractions, l’horloge et le calcul mental en
                    direct avec vos élèves (CP à CM2).
                  </p>
                </div>

                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit">
                    {tools.map((tool) => {
                      const Icon = tool.icon;
                      const active = activeTool === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => setActiveTool(tool.id)}
                          className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-sky-600 shrink-0" />
                          <span>{tool.label}</span>
                          <span className="text-xs font-normal text-slate-500 hidden sm:inline">
                            · {tool.cycle}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <ClassroomTimer />
                </div>

                {activeTool === 'fractions' && <FractionsTool />}
                {activeTool === 'horloge' && <ClockTool />}
                {activeTool === 'droite' && <NumberLineTool />}
              </section>
            )}

            {teacherSection === 'journal' && (
              <LessonJournalView
                lessons={lessons}
                onToggleComplete={(id) =>
                  setLessons((prev) =>
                    prev.map((l) =>
                      l.id === id ? { ...l, completed: !l.completed } : l
                    )
                  )
                }
                onAddLesson={(newItem) =>
                  setLessons((prev) => [
                    {
                      ...newItem,
                      id: `custom-${Date.now()}`,
                      completed: false,
                      isCustom: true,
                    },
                    ...prev,
                  ])
                }
                onDeleteLesson={(id) =>
                  setLessons((prev) => prev.filter((l) => l.id !== id))
                }
                onResetLessons={() => setLessons(INITIAL_LESSONS)}
                onOpenTool={(tool) => {
                  setActiveTool(tool);
                  setTeacherSection('tableau');
                }}
              />
            )}

            {teacherSection === 'eleves' && (
              <StudentsTrackerView
                students={students}
                onUpdateStatus={(studentId, field, next: MasteryStatus) =>
                  setStudents((prev) =>
                    prev.map((s) =>
                      s.id === studentId ? { ...s, [field]: next } : s
                    )
                  )
                }
                onUpdateNote={(studentId, note) =>
                  setStudents((prev) =>
                    prev.map((s) =>
                      s.id === studentId ? { ...s, note } : s
                    )
                  )
                }
                onAddStudent={(name, level: GradeLevel) =>
                  setStudents((prev) => [
                    ...prev,
                    {
                      id: `stu-${Date.now()}`,
                      name,
                      level,
                      lecture: 'en_cours',
                      calcul: 'en_cours',
                      ecriture: 'en_cours',
                      autonomie: 'en_cours',
                      note: '',
                    },
                  ])
                }
                onDeleteStudent={(studentId) =>
                  setStudents((prev) =>
                    prev.filter((s) => s.id !== studentId)
                  )
                }
                onResetStudents={() => setStudents(INITIAL_STUDENTS)}
              />
            )}

            {teacherSection === 'rituels' && (
              <MorningRitualsView
                projectionMode={false}
                onProjectRitual={() => setTeacherSection('tableau')}
              />
            )}
          </>
        )}
      </main>

      {/* Desktop Quiet Footer */}
      <footer className="hidden md:block border-t border-pink-200/60 bg-white/90 mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <img
              src="/assets/aistudio/Capture_d__cran_2026-12-10_122106_67da315e.png"
              alt="Logo Passale"
              className="w-5 h-5 object-contain mix-blend-multiply"
            />
            <span>
              Passale · Application éducative pour la maternelle et le primaire
            </span>
          </div>
          <span>
            Progression et étoiles enregistrées automatiquement sur cet appareil.
          </span>
        </div>
      </footer>

      {/* ANDROID MATERIAL 3 FIXED BOTTOM NAVIGATION BAR (Mobile & Touch Thumb Zone) */}
      <nav
        aria-label="Barre de navigation Android"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-pink-200/80 grid grid-cols-4 items-center px-1"
      >
        {mode === 'kids'
          ? kidNavItems.map((item, idx) => {
              const Icon = item.icon;
              const isActive = kidPage === item.id;
              const isPink = idx % 2 === 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setKidPage(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="flex flex-col items-center justify-center min-h-[48px] w-full active:scale-95 transition-transform cursor-pointer"
                >
                  <span
                    className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                      isActive
                        ? isPink
                          ? 'bg-pink-100 text-pink-700'
                          : 'bg-sky-100 text-sky-700'
                        : 'text-slate-500'
                    }`}
                  >
                    <Icon
                      className="w-[21px] h-[21px]"
                      strokeWidth={isActive ? 2.4 : 1.9}
                    />
                  </span>
                  <span
                    className={`text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap ${
                      isActive
                        ? isPink
                          ? 'text-pink-800'
                          : 'text-sky-800'
                        : 'text-slate-600'
                    }`}
                  >
                    {item.mobileLabel}
                  </span>
                </button>
              );
            })
          : teacherNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = teacherSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTeacherSection(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="flex flex-col items-center justify-center min-h-[48px] w-full active:scale-95 transition-transform cursor-pointer"
                >
                  <span
                    className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                      isActive ? 'bg-sky-100 text-sky-800' : 'text-slate-500'
                    }`}
                  >
                    <Icon
                      className="w-[21px] h-[21px]"
                      strokeWidth={isActive ? 2.4 : 1.9}
                    />
                  </span>
                  <span
                    className={`text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap ${
                      isActive ? 'text-sky-900' : 'text-slate-600'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
      </nav>
    </div>
  );
}
