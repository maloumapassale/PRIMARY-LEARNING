import { onAuthStateChanged, User } from 'firebase/auth';
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  BookOpenCheck,
  Calculator,
  CalendarDays,
  GraduationCap,
  HeartHandshake,
  Home,
  LayoutGrid,
  PhoneCall,
  Play,
  PlayCircle,
  Sparkles,
  Users,
  Volume2,
  X,
  Clock,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClassroomTimer } from './components/ClassroomTimer';
import { KidsLearningApp } from './components/KidsLearningApp';
import { LessonJournalView } from './components/LessonJournalView';
import { MorningRitualsView } from './components/MorningRitualsView';
import { ParentPortalView } from './components/ParentPortalView';
import { TeacherClassHubView } from './components/TeacherClassHubView';
import { ClockTool } from './components/simulations/ClockTool';
import { FractionsTool } from './components/simulations/FractionsTool';
import { NumberLineTool } from './components/simulations/NumberLineTool';
import { INITIAL_LESSONS, INITIAL_STUDENTS } from './data/primaryData';
import { auth, signInWithGooglePopup, signOutFirebase } from './firebase';
import {
  getUserProfile,
  submitHomeworkResult,
  subscribeClassCourses,
  subscribeClassHomeworks,
  subscribeClassNotifications,
  subscribeClassStudents,
  subscribeMyLinkedStudent,
  subscribeSubmissionsForParent,
  subscribeSubmissionsForTeacher,
  subscribeTeachersDirectory,
  upsertUserProfile,
} from './services/classroomService';
import {
  AccountRole,
  AppMode,
  ClassNotificationRecord,
  ClassroomRecord,
  ClassroomToolId,
  ClassStudentRecord,
  GradeLevel,
  HomeworkAssignmentRecord,
  HomeworkSubmissionRecord,
  KidPage,
  LessonSession,
  MasteryStatus,
  StructuredCourseRecord,
  StudentRecord,
  TeacherSection,
} from './types/education';

const LESSONS_KEY = 'atelier_savoir_primaire_lessons_v1';
const STUDENTS_KEY = 'atelier_savoir_primaire_students_v1';
const ACK_ALERTS_KEY = 'passale_ack_homework_alerts_v1';

function speakCallNotification(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'fr-FR';
    utter.rate = 0.96;
    utter.pitch = 1.04;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis restrictions
  }
}

export default function App() {
  const [mode, setMode] = useState<AppMode>('kids');
  const [kidPage, setKidPage] = useState<KidPage>('accueil');
  const [teacherSection, setTeacherSection] =
    useState<TeacherSection>('tableau');
  const [activeTool, setActiveTool] = useState<ClassroomToolId>('fractions');

  // Firebase Auth State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Classroom / Roster / Homework / Course Live Firestore State
  const [allClassrooms, setAllClassrooms] = useState<ClassroomRecord[]>([]);
  const [selectedTeacherClassId, setSelectedTeacherClassId] =
    useState<string>('');
  const [classStudents, setClassStudents] = useState<ClassStudentRecord[]>([]);
  const [classHomeworks, setClassHomeworks] = useState<
    HomeworkAssignmentRecord[]
  >([]);
  const [classSubmissions, setClassSubmissions] = useState<
    HomeworkSubmissionRecord[]
  >([]);
  const [savedCourses, setSavedCourses] = useState<StructuredCourseRecord[]>(
    []
  );

  // Parent-linked state
  const [linkedParentClassId, setLinkedParentClassId] = useState<string>('');
  const [linkedStudent, setLinkedStudent] = useState<ClassStudentRecord | null>(
    null
  );
  const [parentHomeworks, setParentHomeworks] = useState<
    HomeworkAssignmentRecord[]
  >([]);
  const [parentSubmissions, setParentSubmissions] = useState<
    HomeworkSubmissionRecord[]
  >([]);
  const [parentNotifications, setParentNotifications] = useState<
    ClassNotificationRecord[]
  >([]);
  const [activeHomework, setActiveHomework] =
    useState<HomeworkAssignmentRecord | null>(null);

  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(ACK_ALERTS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const lastSpokenAlertRef = useRef<string>('');

  // Local Teacher Journal & CP-CM2 Competency Tracker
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

  useEffect(() => {
    try {
      localStorage.setItem(
        ACK_ALERTS_KEY,
        JSON.stringify(dismissedAlertIds.slice(-30))
      );
    } catch {
      // Ignore storage errors
    }
  }, [dismissedAlertIds]);

  // 1. Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setAllClassrooms([]);
        setClassStudents([]);
        setClassHomeworks([]);
        setClassSubmissions([]);
        setSavedCourses([]);
        setLinkedParentClassId('');
        setLinkedStudent(null);
        setParentHomeworks([]);
        setParentSubmissions([]);
        setParentNotifications([]);
      }
    });
    return () => unsub();
  }, []);

  // 2. Load User Profile once authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    void (async () => {
      try {
        const profile = await getUserProfile(user.uid);
        if (!cancelled && profile?.linkedClassId) {
          setLinkedParentClassId(profile.linkedClassId);
        }
      } catch {
        // Profile may not exist yet before explicit role sign-in
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // 3. Subscribe to public Teachers & Classrooms directory when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    const unsub = subscribeTeachersDirectory(
      (rows) => setAllClassrooms(rows),
      () => {
        // Handled via global ErrorBoundary / console logging
      }
    );
    return () => unsub();
  }, [authReady, user]);

  const myClassrooms = useMemo(
    () =>
      user ? allClassrooms.filter((c) => c.teacherUid === user.uid) : [],
    [allClassrooms, user]
  );

  const activeTeacherClassroom = useMemo(
    () =>
      myClassrooms.find((c) => c.id === selectedTeacherClassId) ??
      myClassrooms[0] ??
      null,
    [myClassrooms, selectedTeacherClassId]
  );

  // 4. Teacher Live Subscriptions (Grande Liste, Homeworks, Submissions, Courses)
  useEffect(() => {
    if (!authReady || !user || !activeTeacherClassroom) {
      setClassStudents([]);
      setClassHomeworks([]);
      setClassSubmissions([]);
      setSavedCourses([]);
      return;
    }

    const classId = activeTeacherClassroom.id;
    const unsubStudents = subscribeClassStudents(classId, setClassStudents);
    const unsubHomeworks = subscribeClassHomeworks(classId, setClassHomeworks);
    const unsubSubmissions = subscribeSubmissionsForTeacher(
      classId,
      setClassSubmissions
    );
    const unsubCourses = subscribeClassCourses(classId, setSavedCourses);

    return () => {
      unsubStudents();
      unsubHomeworks();
      unsubSubmissions();
      unsubCourses();
    };
  }, [authReady, user, activeTeacherClassroom]);

  // 5. Parent Live Subscription to Linked Student
  useEffect(() => {
    if (!authReady || !user || !linkedParentClassId) {
      setLinkedStudent(null);
      return;
    }
    const unsub = subscribeMyLinkedStudent(
      linkedParentClassId,
      user.uid,
      setLinkedStudent
    );
    return () => unsub();
  }, [authReady, user, linkedParentClassId]);

  // 6. Parent Live Subscriptions (Homeworks, Submissions, Call Notifications)
  // Guarded on `linkedStudent` so Firestore `isClassParent(classId)` holds strictly
  useEffect(() => {
    if (!authReady || !user || !linkedParentClassId || !linkedStudent) {
      setParentHomeworks([]);
      setParentSubmissions([]);
      setParentNotifications([]);
      return;
    }

    const unsubHw = subscribeClassHomeworks(
      linkedParentClassId,
      setParentHomeworks
    );
    const unsubSub = subscribeSubmissionsForParent(
      linkedParentClassId,
      user.uid,
      setParentSubmissions
    );
    const unsubNotif = subscribeClassNotifications(
      linkedParentClassId,
      setParentNotifications
    );

    return () => {
      unsubHw();
      unsubSub();
      unsubNotif();
    };
  }, [authReady, user, linkedParentClassId, linkedStudent]);

  const linkedParentClassroom = useMemo(
    () =>
      allClassrooms.find((c) => c.id === linkedParentClassId) ?? null,
    [allClassrooms, linkedParentClassId]
  );

  // Determine the latest unacknowledged Homework Call Alert for the connected parent
  const incomingCallAlert = useMemo(() => {
    if (!linkedStudent || parentNotifications.length === 0) return null;
    return (
      parentNotifications.find(
        (n) =>
          n.type === 'homework_deployed' &&
          (n.studentId === 'ALL' || n.studentId === linkedStudent.id) &&
          !dismissedAlertIds.includes(n.id)
      ) ?? null
    );
  }, [linkedStudent, parentNotifications, dismissedAlertIds]);

  const matchedHomeworkForCall = useMemo(() => {
    if (!incomingCallAlert) return null;
    return (
      parentHomeworks.find(
        (hw) => hw.id === incomingCallAlert.homeworkId && hw.status === 'active'
      ) ?? null
    );
  }, [incomingCallAlert, parentHomeworks]);

  // Gently ring/announce when a brand-new homework alert arrives for the connected parent
  useEffect(() => {
    if (!incomingCallAlert || !linkedStudent) return;
    if (lastSpokenAlertRef.current === incomingCallAlert.id) return;
    lastSpokenAlertRef.current = incomingCallAlert.id;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        [659.25, 880, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const start = ctx.currentTime + idx * 0.12;
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.26);
        });
      }
    } catch {
      // Ignore autoplay restrictions before gesture
    }
  }, [incomingCallAlert, linkedStudent]);

  const handleSignInWithRole = useCallback(async (role: AccountRole) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithGooglePopup();
      await upsertUserProfile(
        cred.user.uid,
        cred.user.displayName ||
          (role === 'teacher' ? 'Enseignant Passale' : 'Parent Passale'),
        role
      );
    } catch {
      setAuthError(
        'Connexion Google annulée ou bloquée. Autorisez la fenêtre popup puis réessayez.'
      );
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutFirebase();
    setActiveHomework(null);
  }, []);

  const handleDismissAlert = (alertId: string) => {
    setDismissedAlertIds((prev) =>
      prev.includes(alertId) ? prev : [...prev, alertId]
    );
  };

  const handleStartHomework = (hw: HomeworkAssignmentRecord) => {
    setActiveHomework(hw);
    setMode('kids');
    setKidPage('etude');
    if (incomingCallAlert && incomingCallAlert.homeworkId === hw.id) {
      handleDismissAlert(incomingCallAlert.id);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHomeworkCompleted = useCallback(
    async (finalScore: number, hw: HomeworkAssignmentRecord) => {
      if (!user || !linkedStudent) return;
      await submitHomeworkResult({
        classId: linkedStudent.classId,
        homework: hw,
        student: linkedStudent,
        parentUid: user.uid,
        score: finalScore,
      });
    },
    [user, linkedStudent]
  );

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
    mobileLabel: string;
    icon: typeof Home;
  }[] = [
    {
      id: 'tableau',
      label: 'Tableau',
      mobileLabel: 'Tableau',
      icon: Calculator,
    },
    {
      id: 'classe',
      label: 'Classe & Devoirs',
      mobileLabel: 'Classe',
      icon: Users,
    },
    {
      id: 'journal',
      label: 'Journal',
      mobileLabel: 'Journal',
      icon: CalendarDays,
    },
    {
      id: 'rituels',
      label: 'Rituels',
      mobileLabel: 'Rituels',
      icon: Sparkles,
    },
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
    teacherNavItems.find((item) => item.id === teacherSection)?.mobileLabel ??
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
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2 md:gap-6">
          {/* Zone 1: Back Arrow on mobile subpages + Brand wordmark */}
          <div className="flex items-center gap-1.5 min-w-0">
            {backPage && (
              <button
                type="button"
                onClick={() => {
                  setKidPage(backPage);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-label="Page précédente"
                className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-700 hover:bg-pink-50 active:scale-95 transition-transform cursor-pointer shrink-0"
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
              className="flex items-center gap-2 font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer min-w-0"
            >
              <img
                src="/assets/aistudio/Capture_d__cran_2026-12-10_122106_67da315e.png"
                alt="Logo Passale"
                className="w-8 h-8 object-contain mix-blend-multiply shrink-0"
              />
              <span className="hidden md:inline">
                <span className="text-sky-600">Pas</span>
                <span className="text-pink-600">sale</span>
              </span>
              <span className="md:hidden truncate max-w-[115px] text-sm">
                {mode === 'kids'
                  ? activeKidTitle
                  : mode === 'parent'
                    ? 'Parents'
                    : activeTeacherTitle}
              </span>
            </button>
          </div>

          {/* Zone 2 (Desktop): Context-aware navigation links */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-semibold"
          >
            {mode === 'kids' &&
              kidNavItems.map((item, idx) => {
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
              })}

            {mode === 'teacher' &&
              teacherNavItems.map((item) => {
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

            {mode === 'parent' && (
              <span className="text-sm font-semibold text-pink-700">
                Suivi familial, devoirs &amp; résultats en direct
              </span>
            )}
          </nav>

          {/* Zone 3: 3-Space Segmented Switcher (Enfants | Parents | Profs) */}
          <div
            role="group"
            aria-label="Choisir l'espace"
            className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-full shrink-0"
          >
            <button
              type="button"
              onClick={() => {
                setMode('kids');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'kids'
                  ? 'bg-gradient-to-r from-pink-600 to-sky-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Enfants
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('parent');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative inline-flex items-center gap-1 min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'parent'
                  ? 'bg-pink-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5 hidden sm:inline shrink-0" />
              <span>Parents</span>
              {incomingCallAlert && (
                <span
                  className="w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white"
                  aria-label="Nouveau devoir reçu"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('teacher');
                setTeacherSection('classe');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`inline-flex items-center gap-1 min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'teacher'
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5 hidden sm:inline shrink-0" />
              <span>Profs</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-5 pb-24 md:py-8 space-y-6 md:space-y-8">
        {authError && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-sm font-semibold text-amber-900"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-amber-100 cursor-pointer"
              aria-label="Fermer le message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* LIVE PARENT INCOMING CALL / HOMEWORK NOTIFICATION BANNER */}
        {incomingCallAlert && linkedStudent && (
          <section
            role="status"
            aria-label="Appel en direct : nouveau devoir envoyé"
            className="bg-gradient-to-r from-pink-600 via-pink-500 to-sky-600 text-white rounded-3xl p-4 sm:p-5 shadow-lg border-2 border-white flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 animate-pulse">
                <PhoneCall className="w-6 h-6 text-white" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pink-100">
                  <BellRing className="w-3.5 h-3.5" />
                  <span>
                    Appel Passale pour {linkedStudent.firstName} · Devoir envoyé
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold leading-snug">
                  {incomingCallAlert.title}
                </h2>
                <p className="text-xs sm:text-sm text-white/95">
                  {incomingCallAlert.message}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  speakCallNotification(
                    `Appel Passale pour ${linkedStudent.firstName}. ${incomingCallAlert.message}`
                  )
                }
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-white/20 hover:bg-white/30 text-white cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Écouter l’appel</span>
              </button>

              {matchedHomeworkForCall && (
                <button
                  type="button"
                  onClick={() => handleStartHomework(matchedHomeworkForCall)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-white text-pink-700 hover:bg-pink-50 active:scale-[0.98] cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Faire le devoir maintenant</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDismissAlert(incomingCallAlert.id)}
                aria-label="Fermer l'alerte"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {mode === 'kids' && (
          <KidsLearningApp
            page={kidPage}
            onNavigatePage={setKidPage}
            activeHomework={activeHomework}
            linkedStudentName={linkedStudent?.fullName ?? ''}
            onHomeworkCompleted={handleHomeworkCompleted}
            onClearHomework={() => setActiveHomework(null)}
          />
        )}

        {mode === 'parent' && (
          <ParentPortalView
            user={user}
            authLoading={authLoading}
            onSignIn={() => handleSignInWithRole('parent')}
            onSignOut={handleSignOut}
            allClassrooms={allClassrooms}
            linkedClassroom={linkedParentClassroom}
            linkedStudent={linkedStudent}
            homeworks={parentHomeworks}
            submissions={parentSubmissions}
            notifications={parentNotifications}
            onLinkedSuccess={(classId) => setLinkedParentClassId(classId)}
            onStartHomework={handleStartHomework}
          />
        )}

        {mode === 'teacher' && (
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

            {teacherSection === 'classe' && (
              <TeacherClassHubView
                user={user}
                authLoading={authLoading}
                onSignIn={() => handleSignInWithRole('teacher')}
                onSignOut={handleSignOut}
                allClassrooms={allClassrooms}
                activeClassroom={activeTeacherClassroom}
                onSelectClassroomId={setSelectedTeacherClassId}
                classStudents={classStudents}
                classHomeworks={classHomeworks}
                classSubmissions={classSubmissions}
                savedCourses={savedCourses}
                localStudents={students}
                onUpdateLocalStatus={(studentId, field, next: MasteryStatus) =>
                  setStudents((prev) =>
                    prev.map((s) =>
                      s.id === studentId ? { ...s, [field]: next } : s
                    )
                  )
                }
                onUpdateLocalNote={(studentId, note) =>
                  setStudents((prev) =>
                    prev.map((s) =>
                      s.id === studentId ? { ...s, note } : s
                    )
                  )
                }
                onAddLocalStudent={(name, level: GradeLevel) =>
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
                onDeleteLocalStudent={(studentId) =>
                  setStudents((prev) =>
                    prev.filter((s) => s.id !== studentId)
                  )
                }
                onResetLocalStudents={() => setStudents(INITIAL_STUDENTS)}
              />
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
            Progression, grande liste des classes et devoirs synchronisés en
            direct.
          </span>
        </div>
      </footer>

      {/* ANDROID MATERIAL 3 FIXED BOTTOM NAVIGATION BAR (Mobile & Touch Thumb Zone) */}
      <nav
        aria-label="Barre de navigation Android"
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-pink-200/80 grid items-center px-1 ${
          mode === 'parent' ? 'grid-cols-3' : 'grid-cols-4'
        }`}
      >
        {mode === 'kids' &&
          kidNavItems.map((item, idx) => {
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
          })}

        {mode === 'teacher' &&
          teacherNavItems.map((item) => {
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
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}

        {mode === 'parent' && (
          <>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex flex-col items-center justify-center min-h-[48px] w-full active:scale-95 transition-transform cursor-pointer"
            >
              <span className="w-14 h-7 rounded-full flex items-center justify-center bg-pink-100 text-pink-700">
                <HeartHandshake className="w-[21px] h-[21px]" strokeWidth={2.4} />
              </span>
              <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap text-pink-800">
                Parents
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('kids');
                setKidPage('etude');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex flex-col items-center justify-center min-h-[48px] w-full active:scale-95 transition-transform cursor-pointer"
            >
              <span className="w-14 h-7 rounded-full flex items-center justify-center text-slate-500">
                <BookOpen className="w-[21px] h-[21px]" strokeWidth={1.9} />
              </span>
              <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap text-slate-600">
                Étudier
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('kids');
                setKidPage('quiz');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex flex-col items-center justify-center min-h-[48px] w-full active:scale-95 transition-transform cursor-pointer"
            >
              <span className="w-14 h-7 rounded-full flex items-center justify-center text-slate-500">
                <PlayCircle className="w-[21px] h-[21px]" strokeWidth={1.9} />
              </span>
              <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap text-slate-600">
                Quiz
              </span>
            </button>
          </>
        )}
      </nav>
    </div>
  );
}
