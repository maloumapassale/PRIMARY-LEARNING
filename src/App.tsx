import { onAuthStateChanged, User } from 'firebase/auth';
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  BookOpenCheck,
  Calculator,
  CalendarDays,
  Clock,
  GraduationCap,
  HeartHandshake,
  Home,
  LayoutGrid,
  Menu,
  Moon,
  PhoneCall,
  Play,
  PlayCircle,
  Sparkles,
  Sun,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClassroomTimer } from './components/ClassroomTimer';
import { KidsLearningApp } from './components/KidsLearningApp';
import { LessonJournalView } from './components/LessonJournalView';
import { MorningRitualsView } from './components/MorningRitualsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ParentPortalView } from './components/ParentPortalView';
import { PrivacyAndStoreModal } from './components/PrivacyAndStoreModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { TeacherClassHubView } from './components/TeacherClassHubView';
import { ClockTool } from './components/simulations/ClockTool';
import { FractionsTool } from './components/simulations/FractionsTool';
import { NumberLineTool } from './components/simulations/NumberLineTool';
import { useAppPreferences } from './contexts/AppPreferencesContext';
import { usePWAInstall } from './hooks/usePWAInstall';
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
import { welcomeMusicBox } from './utils/kidAudio';

const LESSONS_KEY = 'atelier_savoir_primaire_lessons_v1';
const STUDENTS_KEY = 'atelier_savoir_primaire_students_v1';
const ACK_ALERTS_KEY = 'passale_ack_homework_alerts_v1';

function speakCallNotification(text: string, lang: 'fr' | 'en') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'en' ? 'en-US' : 'fr-FR';
    utter.rate = 0.96;
    utter.pitch = 1.04;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis restrictions
  }
}

export default function App() {
  const { lang, toggleLang, theme, toggleTheme } = useAppPreferences();
  const isEn = lang === 'en';

  const [mode, setMode] = useState<AppMode>('kids');
  const [kidPage, setKidPage] = useState<KidPage>('accueil');
  const [teacherSection, setTeacherSection] =
    useState<TeacherSection>('tableau');
  const [activeTool, setActiveTool] = useState<ClassroomToolId>('fractions');
  const [storeModalTab, setStoreModalTab] = useState<'privacy' | 'stores' | null>(
    null
  );
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showPostQuizInstallModal, setShowPostQuizInstallModal] =
    useState(false);
  const [installPromptDismissed, setInstallPromptDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const postQuizTimerRef = useRef<number | null>(null);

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

  // Soft background music integrated silently across all child & follow-up pages (disabled in Teacher mode)
  useEffect(() => {
    if (mode === 'teacher') {
      welcomeMusicBox.stop();
      return;
    }

    welcomeMusicBox.start();
    const resumeOnInteraction = () => {
      welcomeMusicBox.start();
    };

    window.addEventListener('pointerdown', resumeOnInteraction, {
      passive: true,
    });
    window.addEventListener('keydown', resumeOnInteraction, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', resumeOnInteraction);
      window.removeEventListener('keydown', resumeOnInteraction);
    };
  }, [mode]);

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

  const handleSignInWithRole = useCallback(
    async (role: AccountRole) => {
      setAuthLoading(true);
      setAuthError(null);
      try {
        const cred = await signInWithGooglePopup();
        await upsertUserProfile(
          cred.user.uid,
          cred.user.displayName ||
            (role === 'teacher'
              ? isEn
                ? 'Passale Teacher'
                : 'Enseignant Passale'
              : isEn
                ? 'Passale Parent'
                : 'Parent Passale'),
          role
        );
      } catch {
        setAuthError(
          isEn
            ? 'Google sign-in was canceled or blocked. Allow popups and try again.'
            : 'Connexion Google annulée ou bloquée. Autorisez la fenêtre popup puis réessayez.'
        );
      } finally {
        setAuthLoading(false);
      }
    },
    [isEn]
  );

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
    {
      id: 'accueil',
      label: isEn ? '1. Home' : '1. Accueil',
      mobileLabel: isEn ? 'Home' : 'Accueil',
      icon: Home,
    },
    {
      id: 'domaines',
      label: isEn ? '2. Subjects' : '2. Matières',
      mobileLabel: isEn ? 'Subjects' : 'Matières',
      icon: LayoutGrid,
    },
    {
      id: 'etude',
      label: isEn ? '3. Study' : '3. Étudier',
      mobileLabel: isEn ? 'Study' : 'Étudier',
      icon: BookOpen,
    },
    {
      id: 'quiz',
      label: '4. Quiz',
      mobileLabel: 'Quiz',
      icon: PlayCircle,
    },
  ];

  const teacherNavItems: {
    id: TeacherSection;
    label: string;
    mobileLabel: string;
    icon: typeof Home;
  }[] = [
    {
      id: 'tableau',
      label: isEn ? 'Board' : 'Tableau',
      mobileLabel: isEn ? 'Board' : 'Tableau',
      icon: Calculator,
    },
    {
      id: 'classe',
      label: isEn ? 'Class & Homework' : 'Classe & Devoirs',
      mobileLabel: isEn ? 'Class' : 'Classe',
      icon: Users,
    },
    {
      id: 'journal',
      label: isEn ? 'Planner' : 'Journal',
      mobileLabel: isEn ? 'Planner' : 'Journal',
      icon: CalendarDays,
    },
    {
      id: 'rituels',
      label: isEn ? 'Rituals' : 'Rituels',
      mobileLabel: isEn ? 'Rituals' : 'Rituels',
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
      label: isEn ? 'Visual Fractions' : 'Fractions visuelles',
      cycle: isEn ? 'Grades 4–5' : 'CM1–CM2',
      icon: Calculator,
    },
    {
      id: 'horloge',
      label: isEn ? 'Clock & Elapsed Time' : 'Horloge & Durées',
      cycle: isEn ? 'Grades 2–4' : 'CE1–CM1',
      icon: Clock,
    },
    {
      id: 'droite',
      label: isEn ? 'Number Line' : 'Droite graduée',
      cycle: isEn ? 'Grades 1–3' : 'CP–CE2',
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

  useEffect(() => {
    return () => {
      if (postQuizTimerRef.current !== null) {
        window.clearTimeout(postQuizTimerRef.current);
      }
    };
  }, []);

  const handleQuizSessionCompleted = useCallback(() => {
    if (isInstalled || installPromptDismissed) return;
    if (postQuizTimerRef.current !== null) {
      window.clearTimeout(postQuizTimerRef.current);
    }
    postQuizTimerRef.current = window.setTimeout(() => {
      setShowPostQuizInstallModal(true);
    }, 1300);
  }, [isInstalled, installPromptDismissed]);

  return (
    <div
      className={`min-h-screen flex flex-col text-slate-900 dark:text-slate-100 transition-colors ${
        mode === 'kids'
          ? 'bg-gradient-to-br from-pink-50/70 via-white to-sky-50/70 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950'
          : 'bg-slate-50 dark:bg-slate-950'
      }`}
    >
      {/* Android Material 3 Top App Bar (Clean & Spacious) & Desktop 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-pink-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-5">
          {/* Zone 1: Back Arrow on mobile subpages + Clean Brand Wordmark */}
          <div className="flex items-center gap-2 min-w-0 shrink">
            {backPage && (
              <button
                type="button"
                onClick={() => {
                  setKidPage(backPage);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-label={isEn ? 'Previous page' : 'Page précédente'}
                className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-700 dark:text-slate-200 hover:bg-pink-50 dark:hover:bg-slate-800 active:scale-95 transition-transform cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMode('kids');
                setKidPage('accueil');
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer min-w-0"
            >
              <span className="w-8 h-8 rounded-lg dark:bg-white/95 dark:p-0.5 flex items-center justify-center shrink-0">
                <img
                  src="/assets/aistudio/Capture_d__cran_2026-12-10_122106_67da315e.png"
                  alt="Logo Passale"
                  className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal"
                />
              </span>
              <span>
                <span className="text-sky-600 dark:text-sky-400">Pas</span>
                <span className="text-pink-600 dark:text-pink-400">sale</span>
              </span>
            </button>
          </div>

          {/* Zone 2 (Desktop): Context-aware navigation links */}
          <nav
            aria-label={isEn ? 'Main navigation' : 'Navigation principale'}
            className="hidden md:flex items-center gap-5 text-sm font-semibold"
          >
            {mode === 'kids' &&
              kidNavItems.map((item, idx) => {
                const isActive = kidPage === item.id;
                const activeBorder =
                  idx % 2 === 0
                    ? 'border-pink-600 text-pink-700 dark:border-pink-400 dark:text-pink-300'
                    : 'border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-300';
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
                        : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100'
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
                        ? 'text-slate-900 dark:text-white border-sky-600 dark:border-sky-400'
                        : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

            {mode === 'parent' && (
              <span className="text-sm font-semibold text-pink-700 dark:text-pink-300">
                {isEn
                  ? 'Family tracking, homework & live scores'
                  : 'Suivi familial, devoirs & résultats en direct'}
              </span>
            )}
          </nav>

          {/* Mobile Only: Single Clean Menu Trigger (Eliminates Header Crowding) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={isEn ? 'Open spaces & settings menu' : 'Ouvrir le menu espaces et réglages'}
            className="md:hidden relative inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold active:scale-95 transition-transform cursor-pointer shrink-0"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                mode === 'kids'
                  ? 'bg-pink-500'
                  : mode === 'parent'
                    ? 'bg-pink-600'
                    : 'bg-sky-600'
              }`}
            />
            <span>
              {mode === 'kids'
                ? isEn
                  ? 'Kids'
                  : 'Enfants'
                : mode === 'parent'
                  ? 'Parents'
                  : isEn
                    ? 'Teachers'
                    : 'Profs'}
            </span>
            {incomingCallAlert && (
              <span
                className="w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-800"
                aria-label={isEn ? 'New homework alert' : 'Nouveau devoir reçu'}
              />
            )}
            <Menu className="w-4 h-4 text-slate-600 dark:text-slate-300" />
          </button>

          {/* Desktop Zone 3: Language (FR/EN), Theme (Light/Dark), and 3-Space Mode Switcher */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {/* Language Toggle (FR / EN) */}
            <button
              type="button"
              onClick={toggleLang}
              aria-label={
                isEn ? 'Switch language to French' : 'Passer la langue en anglais'
              }
              title={isEn ? 'Français / English' : 'Français / English'}
              className="min-h-[38px] px-2.5 py-1 text-[11px] font-bold rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className={lang === 'fr' ? 'text-pink-600 dark:text-pink-400' : 'opacity-60'}>
                FR
              </span>
              <span className="mx-0.5 opacity-40">/</span>
              <span className={lang === 'en' ? 'text-sky-600 dark:text-sky-400' : 'opacity-60'}>
                EN
              </span>
            </button>

            {/* Theme Toggle (Light / Dark) */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? isEn
                    ? 'Switch to light mode'
                    : 'Passer en mode clair'
                  : isEn
                    ? 'Switch to dark mode'
                    : 'Passer en mode sombre'
              }
              title={
                theme === 'dark'
                  ? isEn
                    ? 'Light mode'
                    : 'Mode clair'
                  : isEn
                    ? 'Dark mode'
                    : 'Mode sombre'
              }
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Mode Switcher */}
            <div
              role="group"
              aria-label={isEn ? 'Choose space' : "Choisir l'espace"}
              className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full shrink-0"
            >
              <button
                type="button"
                onClick={() => {
                  setMode('kids');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`min-h-[36px] px-3 py-1 text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'kids'
                    ? 'bg-gradient-to-r from-pink-600 to-sky-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isEn ? 'Kids' : 'Enfants'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('parent');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative inline-flex items-center gap-1 min-h-[36px] px-3 py-1 text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'parent'
                    ? 'bg-pink-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <HeartHandshake className="w-3.5 h-3.5 hidden lg:inline shrink-0" />
                <span>Parents</span>
                {incomingCallAlert && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-900"
                    aria-label={isEn ? 'New homework alert' : 'Nouveau devoir reçu'}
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
                className={`inline-flex items-center gap-1 min-h-[36px] px-3 py-1 text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'teacher'
                    ? 'bg-sky-700 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 hidden lg:inline shrink-0" />
                <span>{isEn ? 'Pro' : 'Profs'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 pt-4 pb-24 md:py-8 space-y-5 md:space-y-8">
        {authError && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3 text-sm font-semibold text-amber-900 dark:text-amber-200"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/60 cursor-pointer"
              aria-label={isEn ? 'Close message' : 'Fermer le message'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* LIVE PARENT INCOMING CALL / HOMEWORK NOTIFICATION BANNER */}
        {incomingCallAlert && linkedStudent && (
          <section
            role="status"
            aria-label={
              isEn
                ? 'Live call: new homework sent'
                : 'Appel en direct : nouveau devoir envoyé'
            }
            className="bg-gradient-to-r from-pink-600 via-pink-500 to-sky-600 text-white rounded-3xl p-4 sm:p-5 shadow-lg border-2 border-white dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 animate-pulse">
                <PhoneCall className="w-6 h-6 text-white" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pink-100">
                  <BellRing className="w-3.5 h-3.5" />
                  <span>
                    {isEn
                      ? `Passale Call for ${linkedStudent.firstName} · Homework sent`
                      : `Appel Passale pour ${linkedStudent.firstName} · Devoir envoyé`}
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
                    isEn
                      ? `Passale Call for ${linkedStudent.firstName}. ${incomingCallAlert.message}`
                      : `Appel Passale pour ${linkedStudent.firstName}. ${incomingCallAlert.message}`,
                    lang
                  )
                }
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-white/20 hover:bg-white/30 text-white cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>{isEn ? 'Listen to call' : 'Écouter l’appel'}</span>
              </button>

              {matchedHomeworkForCall && (
                <button
                  type="button"
                  onClick={() => handleStartHomework(matchedHomeworkForCall)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-white text-pink-700 hover:bg-pink-50 active:scale-[0.98] cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {isEn ? 'Start homework now' : 'Faire le devoir maintenant'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDismissAlert(incomingCallAlert.id)}
                aria-label={isEn ? 'Dismiss alert' : "Fermer l'alerte"}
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
            onQuizSessionCompleted={handleQuizSessionCompleted}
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
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
                    {isEn
                      ? 'Interactive Classroom Board Tools'
                      : 'Outils interactifs pour le tableau'}
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {isEn
                      ? 'Demonstrate fractions, time telling, and mental math live with your Grades 1–5 pupils.'
                      : 'Manipulez les fractions, l’horloge et le calcul mental en direct avec vos élèves (CP à CM2).'}
                  </p>
                </div>

                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl w-fit">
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
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                          <span>{tool.label}</span>
                          <span className="text-xs font-normal text-slate-500 dark:text-slate-400 hidden sm:inline">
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

        {(mode === 'parent' || mode === 'teacher') && (
          <div className="md:hidden pt-2 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setStoreModalTab('privacy')}
              className="underline-offset-4 hover:underline cursor-pointer"
            >
              {isEn ? 'Privacy Policy' : 'Confidentialité'}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setStoreModalTab('stores')}
              className="underline-offset-4 hover:underline cursor-pointer"
            >
              {isEn ? 'App Store & Google Play' : 'Publier sur Stores'}
            </button>
          </div>
        )}
      </main>

      {/* Desktop Quiet Footer */}
      <footer className="hidden md:block border-t border-pink-200/60 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded dark:bg-white/95 dark:p-0.5 flex items-center justify-center">
              <img
                src="/assets/aistudio/Capture_d__cran_2026-12-10_122106_67da315e.png"
                alt="Logo Passale"
                className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal"
              />
            </span>
            <span>
              {isEn
                ? 'Passale · Educational app for preschool and primary learning'
                : 'Passale · Application éducative pour la maternelle et le primaire'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setStoreModalTab('privacy')}
              className="hover:text-slate-900 dark:hover:text-white underline-offset-4 hover:underline cursor-pointer"
            >
              {isEn ? 'Privacy Policy' : 'Confidentialité'}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setStoreModalTab('stores')}
              className="hover:text-slate-900 dark:hover:text-white underline-offset-4 hover:underline cursor-pointer"
            >
              {isEn ? 'App Store & Google Play' : 'Publier sur Stores'}
            </button>
          </div>
        </div>
      </footer>

      {/* ANDROID MATERIAL 3 FIXED BOTTOM NAVIGATION BAR (Mobile & Touch Thumb Zone) */}
      <nav
        aria-label={isEn ? 'Android navigation bar' : 'Barre de navigation Android'}
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-pink-200/80 dark:border-slate-800 grid items-center px-1 ${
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
                        ? 'bg-pink-100 dark:bg-pink-950/70 text-pink-700 dark:text-pink-300'
                        : 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                      : 'text-slate-500 dark:text-slate-400'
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
                        ? 'text-pink-800 dark:text-pink-300'
                        : 'text-sky-800 dark:text-sky-300'
                      : 'text-slate-600 dark:text-slate-400'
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
                    isActive
                      ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300'
                      : 'text-slate-500 dark:text-slate-400'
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
                      ? 'text-sky-900 dark:text-sky-200'
                      : 'text-slate-600 dark:text-slate-400'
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
              <span className="w-14 h-7 rounded-full flex items-center justify-center bg-pink-100 dark:bg-pink-950/70 text-pink-700 dark:text-pink-300">
                <HeartHandshake className="w-[21px] h-[21px]" strokeWidth={2.4} />
              </span>
              <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap text-pink-800 dark:text-pink-300">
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
              <span className="w-14 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400">
                <BookOpen className="w-[21px] h-[21px]" strokeWidth={1.9} />
              </span>
              <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap text-slate-600 dark:text-slate-400">
                {isEn ? 'Study' : 'Étudier'}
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
              <span className="w-14 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400">
                <PlayCircle className="w-[21px] h-[21px]" strokeWidth={1.9} />
              </span>
              <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap text-slate-600 dark:text-slate-400">
                Quiz
              </span>
            </button>
          </>
        )}
      </nav>

      {/* Android Spacious Drawer / Menu Sheet for Spaces, Language & Theme */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Spaces and settings' : 'Espaces et réglages'}
          className="md:hidden fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-5 pb-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {isEn ? 'Menu · Passale' : 'Menu · Passale'}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={isEn ? 'Close' : 'Fermer'}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isEn ? 'Choose space' : 'Choisir votre espace'}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('kids');
                    setMobileMenuOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`min-h-[52px] px-3 py-2 rounded-2xl font-bold text-sm transition-all cursor-pointer ${
                    mode === 'kids'
                      ? 'bg-gradient-to-r from-pink-600 to-sky-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {isEn ? 'Kids' : 'Enfants'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('parent');
                    setMobileMenuOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`min-h-[52px] px-3 py-2 rounded-2xl font-bold text-sm transition-all cursor-pointer ${
                    mode === 'parent'
                      ? 'bg-pink-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  Parents
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('teacher');
                    setTeacherSection('classe');
                    setMobileMenuOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`min-h-[52px] px-3 py-2 rounded-2xl font-bold text-sm transition-all cursor-pointer ${
                    mode === 'teacher'
                      ? 'bg-sky-700 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {isEn ? 'Teachers' : 'Enseignants'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={toggleLang}
                className="min-h-[52px] px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{lang === 'fr' ? 'Langue : Français' : 'Language: English'}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="min-h-[52px] px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400" />
                    <span>{isEn ? 'Light mode' : 'Mode clair'}</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-sky-600" />
                    <span>{isEn ? 'Dark mode' : 'Mode sombre'}</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-6 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setStoreModalTab('privacy');
                }}
                className="py-2 underline-offset-4 hover:underline cursor-pointer"
              >
                {isEn ? 'Privacy Policy' : 'Confidentialité'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setStoreModalTab('stores');
                }}
                className="py-2 underline-offset-4 hover:underline cursor-pointer"
              >
                {isEn ? 'App Store & Google Play' : 'Publier sur Stores'}
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />

      <PrivacyAndStoreModal
        open={storeModalTab !== null}
        initialTab={storeModalTab ?? 'privacy'}
        onClose={() => setStoreModalTab(null)}
      />

      <PWAInstallModal
        open={showPostQuizInstallModal}
        isInstallable={isInstallable}
        isIOS={isIOS}
        onInstall={install}
        onClose={() => {
          setShowPostQuizInstallModal(false);
          setInstallPromptDismissed(true);
        }}
      />
    </div>
  );
}
