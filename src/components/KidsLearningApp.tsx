import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Star,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import {
  DIFFICULTY_ORDER,
  DifficultyLevel,
  DomainId,
  DomainQuizQuestion,
  QuizOption,
} from '../data/maternelleDomains';
import { getLocalizedDomains } from '../data/maternelleDomainsEn';
import { HomeworkAssignmentRecord, KidPage } from '../types/education';
import { playHappyChime, speakKidVoice } from '../utils/kidAudio';
import { FlowerBlossom, FlowerGarland } from './GardenDecor';
import { ResilientImage } from './ResilientImage';

const WELCOME_SCENE_IMG =
  '/src/assets/images/welcome_truck_scene_1797499810354.jpg';
const TRUCK_PORTRAIT_IMG =
  '/src/assets/images/talking_truck_avatar_1797499810505.jpg';
const PILOT_PORTRAIT_IMG =
  '/src/assets/images/boy_driver_avatar_1797499810058.jpg';

const PROGRESS_STORAGE_KEY = 'atelier_savoir_maternelle_duolingo_v1';

interface LevelProgress {
  unlocked: boolean;
  completed: boolean;
  bestScore: number;
}

type DomainProgressMap = Record<
  DomainId,
  Record<DifficultyLevel, LevelProgress>
>;

function createInitialProgress(): DomainProgressMap {
  return {
    maths: {
      simple: { unlocked: true, completed: false, bestScore: 0 },
      intermediaire: { unlocked: false, completed: false, bestScore: 0 },
      expert: { unlocked: false, completed: false, bestScore: 0 },
    },
    francais: {
      simple: { unlocked: true, completed: false, bestScore: 0 },
      intermediaire: { unlocked: false, completed: false, bestScore: 0 },
      expert: { unlocked: false, completed: false, bestScore: 0 },
    },
    anglais: {
      simple: { unlocked: true, completed: false, bestScore: 0 },
      intermediaire: { unlocked: false, completed: false, bestScore: 0 },
      expert: { unlocked: false, completed: false, bestScore: 0 },
    },
    decouverte: {
      simple: { unlocked: true, completed: false, bestScore: 0 },
      intermediaire: { unlocked: false, completed: false, bestScore: 0 },
      expert: { unlocked: false, completed: false, bestScore: 0 },
    },
  };
}

function PromptIllustration({
  type,
}: {
  type: DomainQuizQuestion['promptVisual'];
}) {
  if (!type) return null;

  if (type === 'strawberry') {
    return (
      <svg viewBox="0 0 120 110" className="w-24 h-24 shrink-0" aria-hidden="true">
        <path
          d="M44 26 C40 16, 52 14, 60 22 C68 14, 80 16, 76 26"
          fill="#16a34a"
          stroke="#15803d"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M60 24 C85 24, 96 48, 84 74 C76 92, 66 98, 60 98 C54 98, 44 92, 36 74 C24 48, 35 24, 60 24 Z"
          fill="#dc2626"
          stroke="#991b1b"
          strokeWidth="2.5"
        />
        <circle cx="48" cy="46" r="2.2" fill="#fef08a" />
        <circle cx="62" cy="42" r="2.2" fill="#fef08a" />
        <circle cx="72" cy="52" r="2.2" fill="#fef08a" />
        <circle cx="52" cy="64" r="2.2" fill="#fef08a" />
        <circle cx="66" cy="68" r="2.2" fill="#fef08a" />
        <circle cx="58" cy="82" r="2.2" fill="#fef08a" />
      </svg>
    );
  }

  if (type === 'apples4') {
    return (
      <svg viewBox="0 0 260 80" className="w-56 h-20 shrink-0" aria-hidden="true">
        {[35, 95, 155, 215].map((cx) => (
          <g key={cx}>
            <path
              d={`M ${cx} 22 Q ${cx + 4} 10 ${cx + 10} 12`}
              fill="none"
              stroke="#78350f"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <ellipse cx={cx + 7} cy="16" rx="6" ry="3.5" fill="#16a34a" />
            <circle cx={cx} cy="44" r="20" fill="#ef4444" stroke="#b91c1c" strokeWidth="2" />
            <circle cx={cx - 6} cy="38" r="4" fill="#fca5a5" opacity="0.6" />
          </g>
        ))}
      </svg>
    );
  }

  if (type === 'apples7') {
    return (
      <svg viewBox="0 0 320 110" className="w-60 h-22 shrink-0" aria-hidden="true">
        {[40, 100, 160, 220].map((cx) => (
          <g key={`top-${cx}`}>
            <path d={`M ${cx} 14 Q ${cx + 3} 6 ${cx + 8} 8`} fill="none" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx={cx} cy="30" r="15" fill="#ef4444" stroke="#b91c1c" strokeWidth="2" />
          </g>
        ))}
        {[70, 130, 190].map((cx) => (
          <g key={`bot-${cx}`}>
            <path d={`M ${cx} 62 Q ${cx + 3} 54 ${cx + 8} 56`} fill="none" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx={cx} cy="78" r="15" fill="#ef4444" stroke="#b91c1c" strokeWidth="2" />
          </g>
        ))}
      </svg>
    );
  }

  if (type === 'add2plus3') {
    return (
      <div className="flex items-center gap-2 shrink-0 bg-pink-50 dark:bg-pink-950/40 border border-pink-200 dark:border-pink-800 rounded-xl px-3 py-2">
        <div className="flex gap-1">
          {[0, 1].map((i) => (
            <span key={i} className="w-6 h-6 rounded-full bg-pink-500 border border-pink-700 inline-block" />
          ))}
        </div>
        <span className="font-mono-tabular font-bold text-lg text-slate-900 dark:text-slate-100">+</span>
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="w-6 h-6 rounded-full bg-sky-500 border border-sky-700 inline-block" />
          ))}
        </div>
      </div>
    );
  }

  if (type === 'clock3') {
    return (
      <svg viewBox="0 0 100 100" className="w-20 h-20 shrink-0" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="#ffffff" stroke="#0f172a" strokeWidth="3" />
        <text x="50" y="18" textAnchor="middle" className="font-mono-tabular text-[10px] font-bold fill-slate-700">12</text>
        <text x="84" y="53" textAnchor="middle" className="font-mono-tabular text-[10px] font-bold fill-slate-700">3</text>
        <text x="50" y="88" textAnchor="middle" className="font-mono-tabular text-[10px] font-bold fill-slate-700">6</text>
        <text x="16" y="53" textAnchor="middle" className="font-mono-tabular text-[10px] font-bold fill-slate-700">9</text>
        <line x1="50" y1="50" x2="50" y2="22" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
        <line x1="50" y1="50" x2="72" y2="50" stroke="#db2777" strokeWidth="4" strokeLinecap="round" />
        <circle cx="50" cy="50" r="3" fill="#0f172a" />
      </svg>
    );
  }

  if (type === 'rain') {
    return (
      <svg viewBox="0 0 120 90" className="w-24 h-20 shrink-0" aria-hidden="true">
        <path
          d="M28 46 A18 18 0 0 1 62 32 A20 20 0 0 1 94 46 Z"
          fill="#cbd5e1"
          stroke="#64748b"
          strokeWidth="2.5"
        />
        <line x1="36" y1="56" x2="32" y2="72" stroke="#0284c7" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="58" y1="56" x2="54" y2="76" stroke="#0284c7" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="80" y1="56" x2="76" y2="72" stroke="#0284c7" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'sun') {
    return (
      <svg viewBox="0 0 100 100" className="w-20 h-20 shrink-0" aria-hidden="true">
        <circle cx="50" cy="50" r="22" fill="#facc15" stroke="#ca8a04" strokeWidth="2.5" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={50 + 28 * Math.cos(rad)}
              y1={50 + 28 * Math.sin(rad)}
              x2={50 + 38 * Math.cos(rad)}
              y2={50 + 38 * Math.sin(rad)}
              stroke="#eab308"
              strokeWidth="4"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    );
  }

  if (type === 'star') {
    return (
      <svg viewBox="0 0 100 100" className="w-20 h-20 shrink-0" aria-hidden="true">
        <polygon
          points="50,10 61,36 89,38 67,56 74,84 50,69 26,84 33,56 11,38 39,36"
          fill="#fde047"
          stroke="#ca8a04"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === 'letterA') {
    return (
      <div className="w-20 h-20 rounded-2xl bg-pink-50 dark:bg-pink-950/60 border border-pink-200 dark:border-pink-800 flex items-center justify-center font-display text-4xl font-bold text-pink-700 dark:text-pink-300 shrink-0">
        A
      </div>
    );
  }

  if (type === 'cat') {
    return (
      <svg viewBox="0 0 64 64" className="w-20 h-20 shrink-0" aria-hidden="true">
        <polygon points="16,28 20,12 28,22" fill="#fb923c" stroke="#9a3412" strokeWidth="2" />
        <polygon points="48,28 44,12 36,22" fill="#fb923c" stroke="#9a3412" strokeWidth="2" />
        <circle cx="32" cy="36" r="16" fill="#fdba74" stroke="#9a3412" strokeWidth="2.5" />
        <circle cx="26" cy="33" r="2.2" fill="#1e293b" />
        <circle cx="38" cy="33" r="2.2" fill="#1e293b" />
        <polygon points="32,37 29,40 35,40" fill="#be185d" />
      </svg>
    );
  }

  return null;
}

function OptionVisual({ option }: { option: QuizOption }) {
  if (option.visualType === 'color') {
    return (
      <span
        className="w-12 h-12 rounded-xl border-2 border-slate-200 dark:border-slate-700 shrink-0"
        style={{ backgroundColor: option.visualValue.trim() }}
      />
    );
  }

  if (option.visualType === 'number') {
    return (
      <span className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 font-mono-tabular text-xl font-bold text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
        {option.visualValue}
      </span>
    );
  }

  if (option.visualType === 'letter' || option.visualType === 'word') {
    return (
      <span className="w-12 h-12 rounded-xl bg-pink-50 dark:bg-pink-950/60 border border-pink-200 dark:border-pink-800 font-display text-lg font-bold text-pink-800 dark:text-pink-300 flex items-center justify-center shrink-0">
        {option.visualValue}
      </span>
    );
  }

  if (option.visualType === 'shape') {
    return (
      <svg viewBox="0 0 60 60" className="w-14 h-14 shrink-0" aria-hidden="true">
        {option.visualValue === 'square' && (
          <rect
            x="10"
            y="10"
            width="40"
            height="40"
            rx="4"
            fill="#f472b6"
            stroke="#be185d"
            strokeWidth="2.5"
          />
        )}
        {option.visualValue === 'circle' && (
          <circle
            cx="30"
            cy="30"
            r="21"
            fill="#0284c7"
            stroke="#0369a1"
            strokeWidth="2.5"
          />
        )}
        {option.visualValue === 'triangle' && (
          <polygon
            points="30,8 52,50 8,50"
            fill="#10b981"
            stroke="#047857"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
      </svg>
    );
  }

  if (option.visualType === 'animal') {
    return (
      <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0" aria-hidden="true">
        {option.visualValue === 'cow' && (
          <g>
            <ellipse cx="32" cy="36" rx="18" ry="15" fill="#ffffff" stroke="#1e293b" strokeWidth="2.5" />
            <circle cx="24" cy="30" r="4" fill="#1e293b" />
            <ellipse cx="32" cy="42" rx="11" ry="7" fill="#fbcfe8" stroke="#be185d" strokeWidth="1.5" />
            <circle cx="28" cy="42" r="1.5" fill="#831843" />
            <circle cx="36" cy="42" r="1.5" fill="#831843" />
            <circle cx="26" cy="31" r="2" fill="#ffffff" />
            <circle cx="38" cy="31" r="2" fill="#1e293b" />
            <ellipse cx="14" cy="24" rx="5" ry="3" fill="#1e293b" />
            <ellipse cx="50" cy="24" rx="5" ry="3" fill="#1e293b" />
          </g>
        )}
        {option.visualValue === 'cat' && (
          <g>
            <polygon points="16,28 20,12 28,22" fill="#fb923c" stroke="#9a3412" strokeWidth="2" />
            <polygon points="48,28 44,12 36,22" fill="#fb923c" stroke="#9a3412" strokeWidth="2" />
            <circle cx="32" cy="36" r="16" fill="#fdba74" stroke="#9a3412" strokeWidth="2.5" />
            <circle cx="26" cy="33" r="2.2" fill="#1e293b" />
            <circle cx="38" cy="33" r="2.2" fill="#1e293b" />
            <polygon points="32,37 29,40 35,40" fill="#be185d" />
          </g>
        )}
        {option.visualValue === 'duck' && (
          <g>
            <circle cx="32" cy="34" r="16" fill="#facc15" stroke="#a16207" strokeWidth="2.5" />
            <circle cx="26" cy="30" r="2.2" fill="#1e293b" />
            <circle cx="38" cy="30" r="2.2" fill="#1e293b" />
            <ellipse cx="32" cy="39" rx="9" ry="4.5" fill="#f97316" stroke="#c2410c" strokeWidth="1.5" />
          </g>
        )}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0" aria-hidden="true">
      {option.visualValue === 'umbrella' && (
        <g>
          <path d="M12 34 A20 20 0 0 1 52 34 Z" fill="#0284c7" stroke="#0369a1" strokeWidth="2.5" />
          <path d="M32 34 L32 50 A4 4 0 0 0 40 50" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {option.visualValue === 'sunglasses' && (
        <g>
          <rect x="10" y="24" width="18" height="14" rx="5" fill="#1e293b" />
          <rect x="36" y="24" width="18" height="14" rx="5" fill="#1e293b" />
          <line x1="28" y1="29" x2="36" y2="29" stroke="#1e293b" strokeWidth="3" />
        </g>
      )}
      {option.visualValue === 'ball' && (
        <g>
          <circle cx="32" cy="32" r="18" fill="#fef08a" stroke="#ca8a04" strokeWidth="2.5" />
          <path d="M32 14 Q42 32 32 50" fill="none" stroke="#ec4899" strokeWidth="3" />
          <path d="M32 14 Q22 32 32 50" fill="none" stroke="#0284c7" strokeWidth="3" />
        </g>
      )}
    </svg>
  );
}

interface KidsLearningAppProps {
  page: KidPage;
  onNavigatePage: (page: KidPage) => void;
  activeHomework?: HomeworkAssignmentRecord | null;
  linkedStudentName?: string;
  onHomeworkCompleted?: (
    score: number,
    homework: HomeworkAssignmentRecord
  ) => Promise<void> | void;
  onClearHomework?: () => void;
  onQuizSessionCompleted?: () => void;
}

const SECTION_CLASSES = [
  { key: 'Petite Section', fr: 'Petite Section', en: 'Nursery' },
  { key: 'Moyenne Section', fr: 'Moyenne Section', en: 'Pre-K' },
  { key: 'Grande Section', fr: 'Grande Section', en: 'Kindergarten' },
] as const;

export function KidsLearningApp({
  page,
  onNavigatePage,
  activeHomework = null,
  linkedStudentName = '',
  onHomeworkCompleted,
  onClearHomework,
  onQuizSessionCompleted,
}: KidsLearningAppProps) {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';
  const speechLang = isEn ? 'en-US' : 'fr-FR';
  const domains = getLocalizedDomains(lang);

  const [childName, setChildName] = useState(linkedStudentName || '');
  const [homeworkSentStatus, setHomeworkSentStatus] = useState<
    'idle' | 'sending' | 'sent'
  >('idle');
  const [sectionClass, setSectionClass] = useState<
    'Petite Section' | 'Moyenne Section' | 'Grande Section'
  >('Petite Section');
  const [greetingSpeaker, setGreetingSpeaker] = useState<
    'intro' | 'girl' | 'boy'
  >('intro');

  // Persistent Duolingo-style Progression
  const [progress, setProgress] = useState<DomainProgressMap>(() => {
    try {
      const saved = localStorage.getItem(PROGRESS_STORAGE_KEY);
      return saved
        ? (JSON.parse(saved) as DomainProgressMap)
        : createInitialProgress();
    } catch {
      return createInitialProgress();
    }
  });
  const [freePlayMode, setFreePlayMode] = useState(false);

  // Active Domain & Level
  const [selectedDomainId, setSelectedDomainId] = useState<DomainId>('maths');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('simple');
  const [activeCardId, setActiveCardId] = useState<string>('ms-1');

  // Interactive Video Quiz State
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [showCelebrationClip, setShowCelebrationClip] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [newlyUnlockedLevel, setNewlyUnlockedLevel] =
    useState<DifficultyLevel | null>(null);

  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage errors
    }
  }, [progress]);

  // Prime speech synthesis voices for young girl & young boy child voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.getVoices();
    const handleVoicesChanged = () => {
      window.speechSynthesis.getVoices();
    };
    window.speechSynthesis.addEventListener?.(
      'voiceschanged',
      handleVoicesChanged
    );
    return () => {
      window.speechSynthesis.removeEventListener?.(
        'voiceschanged',
        handleVoicesChanged
      );
    };
  }, []);

  // Preload and decode all domain & character illustrations on boot for instant page switching
  useEffect(() => {
    const urls = [
      WELCOME_SCENE_IMG,
      TRUCK_PORTRAIT_IMG,
      PILOT_PORTRAIT_IMG,
      ...domains.map((d) => d.imageUrl),
    ];
    urls.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {
          // Ignore decode interruptions
        });
      }
    });
  }, [domains]);

  // Sync active homework into domain, level, and child name
  useEffect(() => {
    if (linkedStudentName && !childName) {
      setChildName(linkedStudentName);
    }
  }, [linkedStudentName, childName]);

  useEffect(() => {
    if (!activeHomework) return;
    setSelectedDomainId(activeHomework.domainId);
    setSelectedLevel(activeHomework.level);
    const dom =
      domains.find((d) => d.id === activeHomework.domainId) ?? domains[0];
    setActiveCardId(dom.levels[activeHomework.level].cards[0]?.id ?? '');
    setHomeworkSentStatus('idle');
    setQuizFinished(false);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setShowCelebrationClip(false);
    setScore(0);
  }, [activeHomework, domains]);

  const activeDomain =
    domains.find((d) => d.id === selectedDomainId) ?? domains[0];
  const activeLevelContent = activeDomain.levels[selectedLevel];
  const domainQuestions = activeLevelContent.questions;
  const currentQuestion = domainQuestions[currentIndex] ?? domainQuestions[0];
  const isGirlTurn = currentQuestion.speaker === 'girl';
  const hasAnswered = selectedOptionId !== null;
  const isCorrect =
    hasAnswered && selectedOptionId === currentQuestion.correctOptionId;

  const totalStars = domains.reduce(
    (sum, d) =>
      sum +
      DIFFICULTY_ORDER.reduce(
        (lvSum, lv) => lvSum + (progress[d.id]?.[lv]?.bestScore ?? 0),
        0
      ),
    0
  );
  const completedLevelsCount = domains.reduce(
    (sum, d) =>
      sum +
      DIFFICULTY_ORDER.filter((lv) => progress[d.id]?.[lv]?.completed).length,
    0
  );

  const greetingBanner = (() => {
    const prenom = childName.trim() ? ` ${childName.trim()}` : '';
    if (greetingSpeaker === 'girl') {
      return isEn
        ? `Vroom! Hi${prenom}! I am Bolide the floral truck! Tap any subject with me to learn!`
        : `Vroum ! Coucou${prenom} ! Moi c’est Bolide le bolide fleuri ! Touche une matière avec moi pour apprendre !`;
    }
    if (greetingSpeaker === 'boy') {
      return isEn
        ? `Hey${prenom}! I am Sami, Bolide’s friend and driver! Let’s study and play the video quiz!`
        : `Salut${prenom} ! Moi c’est Sami, le pilote ami de Bolide ! On part étudier et jouer au quiz vidéo !`;
    }
    return isEn
      ? 'Vroom and hello friends! Come learn with Bolide the floral truck and his buddy Sami!'
      : 'Vroum et bonjour les copains ! Viens apprendre avec Bolide le bolide fleuri et son ami Sami le pilote !';
  })();

  const clearPendingAdvance = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearPendingAdvance();
  }, [clearPendingAdvance]);

  const resetQuizState = useCallback(() => {
    clearPendingAdvance();
    setQuizFinished(false);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setShowCelebrationClip(false);
    setScore(0);
    setNewlyUnlockedLevel(null);
  }, [clearPendingAdvance]);

  // Page 2 -> Page 3 when clicking a domain block
  const handleSelectDomainAndStudy = (domainId: DomainId) => {
    const nextDomain = domains.find((d) => d.id === domainId) ?? domains[0];

    const domProg = progress[domainId];
    let targetLevel: DifficultyLevel = 'simple';
    for (const lv of DIFFICULTY_ORDER) {
      if (domProg[lv].unlocked || freePlayMode) {
        targetLevel = lv;
        if (!domProg[lv].completed) break;
      }
    }

    setSelectedDomainId(domainId);
    setSelectedLevel(targetLevel);
    setActiveCardId(nextDomain.levels[targetLevel].cards[0]?.id ?? '');
    resetQuizState();

    onNavigatePage('etude');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    speakKidVoice(
      isEn
        ? `Welcome to ${nextDomain.title}, ${nextDomain.levels[targetLevel].label} level.`
        : `Bienvenue dans ${nextDomain.title}, niveau ${nextDomain.levels[targetLevel].label}.`,
      soundEnabled,
      speechLang,
      'girl'
    );
  };

  const handleSelectLevel = (level: DifficultyLevel) => {
    const isUnlocked =
      progress[selectedDomainId][level].unlocked || freePlayMode;
    if (!isUnlocked) return;
    setSelectedLevel(level);
    setActiveCardId(activeDomain.levels[level].cards[0]?.id ?? '');
    resetQuizState();
    speakKidVoice(
      isEn
        ? `${activeDomain.levels[level].label} level: ${activeDomain.levels[level].lessonTitle}`
        : `Niveau ${activeDomain.levels[level].label} : ${activeDomain.levels[level].lessonTitle}`,
      soundEnabled,
      speechLang,
      'boy'
    );
  };

  const handleLaunchQuizPage = () => {
    resetQuizState();
    onNavigatePage('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const firstQ = domainQuestions[0];
    speakKidVoice(
      isEn
        ? `${activeDomain.title} Quiz, ${activeLevelContent.label} level! ${firstQ.speakerName} starts: ${firstQ.question}`
        : `Quiz ${activeDomain.title}, niveau ${activeLevelContent.label} ! ${firstQ.speakerName} commence : ${firstQ.question}`,
      soundEnabled,
      speechLang,
      firstQ.speaker
    );
  };

  const finalizeQuizResults = useCallback(
    (finalScore: number) => {
      const passed = finalScore >= 3;
      const currentIdxInOrder = DIFFICULTY_ORDER.indexOf(selectedLevel);
      const nextLevel =
        currentIdxInOrder >= 0 && currentIdxInOrder + 1 < DIFFICULTY_ORDER.length
          ? DIFFICULTY_ORDER[currentIdxInOrder + 1]
          : null;

      let unlockedNext: DifficultyLevel | null = null;

      setProgress((prev) => {
        const domProg = prev[selectedDomainId];
        const prevLevelProg = domProg[selectedLevel];
        const updatedDomain = {
          ...domProg,
          [selectedLevel]: {
            unlocked: true,
            completed: prevLevelProg.completed || passed,
            bestScore: Math.max(prevLevelProg.bestScore, finalScore),
          },
        };
        if (passed && nextLevel && !domProg[nextLevel].unlocked) {
          unlockedNext = nextLevel;
          updatedDomain[nextLevel] = {
            ...domProg[nextLevel],
            unlocked: true,
          };
        }
        return {
          ...prev,
          [selectedDomainId]: updatedDomain,
        };
      });

      setNewlyUnlockedLevel(unlockedNext);
    },
    [selectedDomainId, selectedLevel]
  );

  const goToNextStep = useCallback(
    (overrideScore?: number) => {
      clearPendingAdvance();
      setShowCelebrationClip(false);
      if (currentIndex + 1 >= domainQuestions.length) {
        const finalScore = overrideScore ?? score;
        finalizeQuizResults(finalScore);
        setQuizFinished(true);
        onQuizSessionCompleted?.();
        if (activeHomework && onHomeworkCompleted) {
          setHomeworkSentStatus('sending');
          Promise.resolve(onHomeworkCompleted(finalScore, activeHomework))
            .then(() => setHomeworkSentStatus('sent'))
            .catch(() => setHomeworkSentStatus('idle'));
        }
        speakKidVoice(
          isEn
            ? `Congratulations${
                childName.trim() ? ` ${childName.trim()}` : ''
              }! You scored ${finalScore} out of 5 on ${
                activeLevelContent.label
              } level!`
            : `Félicitations${
                childName.trim() ? ` ${childName.trim()}` : ''
              } ! Tu as obtenu ${finalScore} sur 5 au niveau ${
                activeLevelContent.label
              } !`,
          soundEnabled,
          speechLang,
          'girl'
        );
        playHappyChime(true, soundEnabled);
      } else {
        const nextIdx = currentIndex + 1;
        setCurrentIndex(nextIdx);
        setSelectedOptionId(null);
        const nextQ = domainQuestions[nextIdx];
        speakKidVoice(
          isEn
            ? `${nextQ.speakerName} asks you: ${nextQ.question}`
            : `${nextQ.speakerName} te demande : ${nextQ.question}`,
          soundEnabled,
          speechLang,
          nextQ.speaker
        );
      }
    },
    [
      clearPendingAdvance,
      currentIndex,
      domainQuestions,
      score,
      finalizeQuizResults,
      onQuizSessionCompleted,
      activeHomework,
      onHomeworkCompleted,
      childName,
      activeLevelContent.label,
      soundEnabled,
      isEn,
      speechLang,
    ]
  );

  const handleGreet = (who: 'girl' | 'boy') => {
    setGreetingSpeaker(who);
    const prenom = childName.trim() ? ` ${childName.trim()}` : '';
    const msg =
      who === 'girl'
        ? isEn
          ? `Vroom! Hi${prenom}! I am Bolide the floral truck! Tap any subject with me to learn!`
          : `Vroum ! Coucou${prenom} ! Moi c’est Bolide le bolide fleuri ! Touche une matière avec moi pour apprendre !`
        : isEn
          ? `Hey${prenom}! I am Sami, Bolide’s friend and driver! Let’s study and play the video quiz!`
          : `Salut${prenom} ! Moi c’est Sami, le pilote ami de Bolide ! On part étudier et jouer au quiz vidéo !`;
    speakKidVoice(msg, soundEnabled, speechLang, who);
  };

  const handleSelectAnswer = (optionId: string) => {
    if (hasAnswered) return;

    setSelectedOptionId(optionId);
    setShowCelebrationClip(true);

    const right = optionId === currentQuestion.correctOptionId;
    const nextScore = right ? score + 1 : score;
    if (right) {
      setScore(nextScore);
      playHappyChime(true, soundEnabled);
      speakKidVoice(
        currentQuestion.successMessage,
        soundEnabled,
        speechLang,
        currentQuestion.speaker
      );
    } else {
      playHappyChime(false, soundEnabled);
      speakKidVoice(
        currentQuestion.retryHint,
        soundEnabled,
        speechLang,
        currentQuestion.speaker
      );
    }

    if (autoAdvance) {
      clearPendingAdvance();
      advanceTimerRef.current = window.setTimeout(() => {
        goToNextStep(nextScore);
      }, 2350);
    }
  };

  const handleRestartQuiz = () => {
    resetQuizState();
    const firstQ = domainQuestions[0];
    speakKidVoice(
      isEn
        ? `${firstQ.speakerName} starts: ${firstQ.question}`
        : `${firstQ.speakerName} commence : ${firstQ.question}`,
      soundEnabled,
      speechLang,
      firstQ.speaker
    );
  };

  return (
    <div className="space-y-6 md:space-y-8 pb-6 md:pb-14">
      {activeHomework && (
        <div className="bg-gradient-to-r from-pink-50 to-sky-50 dark:from-pink-950/50 dark:to-sky-950/50 border-2 border-pink-300 dark:border-pink-800 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-pink-700 dark:text-pink-300">
              {isEn ? 'Homework at home' : 'Devoir à la maison'} ·{' '}
              {activeHomework.teacherName} ({activeHomework.dueDateLabel})
            </div>
            <div className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {activeHomework.title}
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              {activeHomework.instructions}
            </p>
          </div>
          {onClearHomework && (
            <button
              type="button"
              onClick={onClearHomework}
              className="self-start sm:self-center min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl border border-pink-200 dark:border-pink-800 bg-white dark:bg-slate-900 text-pink-900 dark:text-pink-200 cursor-pointer shrink-0"
            >
              {isEn ? 'Exit homework' : 'Quitter le devoir'}
            </button>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* PAGE 1 : WELCOME WITH BOLIDE & SAMI                               */}
      {/* ================================================================= */}
      {page === 'accueil' && (
        <section className="space-y-4 sm:space-y-8">
          <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-pink-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-3.5 sm:p-10 flex flex-col justify-between gap-3.5 sm:gap-6">
              <div className="space-y-3 sm:space-y-5">
                <div className="grid grid-cols-12 gap-2.5 items-center lg:block">
                  <div className="col-span-7 lg:col-span-12 space-y-1.5 sm:space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <FlowerBlossom variant="pink" className="w-4 h-4 sm:w-6 sm:h-6" />
                        <FlowerBlossom variant="blue" className="w-4 h-4 sm:w-5 sm:h-5" />
                        <span className="text-[10px] sm:text-xs font-semibold text-pink-800 dark:text-pink-300">
                          {isEn
                            ? 'Welcome Garden · Preschool'
                            : 'Jardin d’accueil · Maternelle'}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-[10px] sm:text-xs font-bold text-sky-800 dark:text-sky-300">
                        {totalStars} / 60 ★ · {completedLevelsCount} / 12{' '}
                        {isEn ? 'lessons' : 'leçons'}
                      </span>
                    </div>

                    <h1 className="font-display text-lg sm:text-4xl lg:text-5xl font-bold text-slate-900 dark:text-slate-100 leading-tight text-balance">
                      {isEn ? (
                        <>
                          Welcome!{' '}
                          <span className="text-pink-600 dark:text-pink-400">
                            Bolide
                          </span>{' '}
                          and{' '}
                          <span className="text-sky-600 dark:text-sky-400">
                            Sami
                          </span>{' '}
                          are waiting for you
                        </>
                      ) : (
                        <>
                          Bienvenue !{' '}
                          <span className="text-pink-600 dark:text-pink-400">
                            Bolide
                          </span>{' '}
                          et{' '}
                          <span className="text-sky-600 dark:text-sky-400">
                            Sami
                          </span>{' '}
                          t’attendent
                        </>
                      )}
                    </h1>
                  </div>

                  {/* Mobile/Tablet Right-Side Welcome Scene (Mirrors PC Right-Side Placement) */}
                  <div className="col-span-5 lg:hidden aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden bg-pink-50/40 dark:bg-slate-800 border border-pink-100 dark:border-slate-700">
                    <ResilientImage
                      src={WELCOME_SCENE_IMG}
                      alt={
                        isEn
                          ? 'Bolide the smiling red truck and his buddy Sami welcome children'
                          : 'Bolide le bolide rouge souriant et son ami Sami accueillent les enfants'
                      }
                      priority="high"
                      className="w-full h-full object-cover animate-video-pan"
                    />
                  </div>
                </div>

                {/* Talking Red Car (Bolide - Girl Child Voice) & Boy Pilot (Sami - Boy Child Voice) */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleGreet('girl')}
                    className="flex items-center gap-2 sm:gap-3 bg-transparent border-0 p-1 sm:p-1.5 min-h-[54px] sm:min-h-[68px] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="w-12 h-12 sm:w-20 sm:h-20 animate-kid-wave shrink-0">
                      <ResilientImage
                        src={TRUCK_PORTRAIT_IMG}
                        alt={
                          isEn
                            ? 'Bolide the smiling red truck moves and speaks with a girl child voice'
                            : "Bolide le camion rouge souriant bouge et parle avec sa voix d'enfant"
                        }
                        priority="high"
                        className="w-full h-full object-cover rounded-xl sm:rounded-2xl shadow-sm"
                      />
                    </div>
                    <div className="text-left min-w-0">
                      <div className="font-display text-sm sm:text-lg font-bold text-pink-700 dark:text-pink-400 leading-tight">
                        Bolide
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-pink-900 dark:text-pink-200 leading-tight">
                        {isEn
                          ? 'Girl voice · Tap!'
                          : 'Voix fille · Touche !'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleGreet('boy')}
                    className="flex items-center gap-2 sm:gap-3 bg-transparent border-0 p-1 sm:p-1.5 min-h-[54px] sm:min-h-[68px] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="w-12 h-12 sm:w-20 sm:h-20 animate-kid-float shrink-0">
                      <ResilientImage
                        src={PILOT_PORTRAIT_IMG}
                        alt={
                          isEn
                            ? 'Sami the young pilot in blue moves and says hello'
                            : 'Sami le petit pilote en bleu bouge et dit bonjour'
                        }
                        priority="high"
                        className="w-full h-full object-cover rounded-xl sm:rounded-2xl shadow-sm"
                      />
                    </div>
                    <div className="text-left min-w-0">
                      <div className="font-display text-sm sm:text-lg font-bold text-sky-700 dark:text-sky-400 leading-tight">
                        Sami
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-sky-900 dark:text-sky-200 leading-tight">
                        {isEn
                          ? 'Boy voice · Tap!'
                          : 'Voix garçon · Touche !'}
                      </div>
                    </div>
                  </button>
                </div>

                {/* Child Name + Class Section */}
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder={
                      isEn ? 'Your first name (e.g. Maya)' : 'Ton prénom (ex. : Maya)'
                    }
                    aria-label={isEn ? 'Your first name' : 'Ton prénom'}
                    className="min-h-[42px] sm:min-h-[48px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm rounded-xl sm:rounded-2xl border-2 border-pink-200 dark:border-slate-700 bg-pink-50/40 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 w-full sm:max-w-xs focus:bg-white dark:focus:bg-slate-800 focus:border-sky-400 focus:outline-none"
                  />
                  <div
                    role="group"
                    aria-label={
                      isEn ? 'Your preschool class' : 'Ta classe de maternelle'
                    }
                    className="grid grid-cols-3 gap-1 sm:gap-1.5 p-1 sm:p-1.5 bg-sky-50 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-xl sm:rounded-2xl w-full sm:w-fit"
                  >
                    {SECTION_CLASSES.map((sec) => (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => setSectionClass(sec.key)}
                        className={`min-h-[38px] sm:min-h-[44px] px-1.5 sm:px-3.5 py-1.5 text-[10px] sm:text-sm font-bold rounded-lg sm:rounded-xl transition-all active:scale-[0.98] cursor-pointer text-center leading-tight ${
                          sectionClass === sec.key
                            ? 'bg-sky-600 text-white'
                            : 'text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {isEn ? sec.en : sec.fr}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-r from-pink-50 to-sky-50 dark:from-pink-950/40 dark:to-sky-950/40 border border-pink-200/70 dark:border-slate-700">
                  <p className="text-xs sm:text-base font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                    « {greetingBanner} »
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onNavigatePage('domaines');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full sm:w-auto justify-center inline-flex items-center gap-2.5 min-h-[44px] sm:min-h-[52px] px-4 sm:px-6 py-2.5 sm:py-4 text-sm sm:text-base font-bold rounded-xl sm:rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>
                    {isEn
                      ? 'Choose a subject to study'
                      : 'Choisir une matière à étudier'}
                  </span>
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-6 lg:min-h-[300px] bg-pink-50/40 dark:bg-slate-800 overflow-hidden">
              <ResilientImage
                src={WELCOME_SCENE_IMG}
                alt={
                  isEn
                    ? 'Bolide the smiling red truck and his buddy Sami welcome children in the flower garden'
                    : 'Bolide le bolide rouge souriant et son ami Sami accueillent les enfants au jardin fleuri'
                }
                fallbackTitle={
                  isEn ? 'Welcome to Preschool' : "Bienvenue à l'école maternelle"
                }
                priority="high"
                className="w-full h-full object-cover animate-video-pan"
              />
            </div>
          </div>

          <FlowerGarland />
        </section>
      )}

      {/* ================================================================= */}
      {/* PAGE 2 : SUBJECT GARDEN                                           */}
      {/* ================================================================= */}
      {page === 'domaines' && (
        <section className="space-y-4 sm:space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white/95 dark:bg-slate-900/95 border-2 border-sky-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-8">
            <div className="space-y-1 sm:space-y-2">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <FlowerBlossom variant="pink" className="w-5 h-5 sm:w-6 sm:h-6" />
                <FlowerBlossom variant="blue" className="w-5 h-5 sm:w-6 sm:h-6" />
                <span className="text-[11px] sm:text-xs font-semibold text-sky-800 dark:text-sky-300">
                  {isEn
                    ? 'Page 2 · The Subject Garden'
                    : 'Page 2 · Le jardin des matières'}
                </span>
              </div>
              <h1 className="font-display text-xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {isEn
                  ? 'Which subject do you want to explore today?'
                  : 'Quelle matière veux-tu explorer aujourd’hui ?'}
              </h1>
              <p className="text-xs sm:text-base text-slate-600 dark:text-slate-400">
                {isEn
                  ? 'Tap any floral card to open your study corner and play the quiz!'
                  : 'Clique sur une image fleurie pour ouvrir ton espace d’étude puis jouer au quiz !'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigatePage('accueil')}
                className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[44px] px-3 sm:px-4 py-2 text-xs font-semibold rounded-xl border border-pink-200 dark:border-pink-800 bg-pink-50 dark:bg-pink-950/50 text-pink-900 dark:text-pink-200 hover:bg-pink-100 dark:hover:bg-pink-900/50 active:scale-[0.98] transition-all cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>{isEn ? 'Back to home' : 'Retour à l’accueil'}</span>
              </button>
            </div>
          </div>

          {/* 4 Domain Blocks — 2x2 Grid Preserved on Android & PC */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:gap-6">
            {domains.map((domain, index) => {
              const isGirlTheme = index % 2 === 1;
              const domProg = progress[domain.id];
              const domainStars = DIFFICULTY_ORDER.reduce(
                (acc, lv) => acc + (domProg[lv]?.bestScore ?? 0),
                0
              );
              const highestLevelLabel = domProg.expert.unlocked
                ? domain.levels.expert.label
                : domProg.intermediaire.unlocked
                  ? domain.levels.intermediaire.label
                  : domain.levels.simple.label;

              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => handleSelectDomainAndStudy(domain.id)}
                  className={`group relative rounded-2xl sm:rounded-3xl border-2 overflow-hidden text-left transition-all md:hover:-translate-y-1 active:scale-[0.98] cursor-pointer flex flex-col bg-white dark:bg-slate-900 ${
                    isGirlTheme
                      ? 'border-pink-300 dark:border-pink-800/80 hover:border-pink-400'
                      : 'border-sky-300 dark:border-sky-800/80 hover:border-sky-400'
                  }`}
                >
                  {/* Contextual Illustration Image */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50 dark:bg-slate-800">
                    <ResilientImage
                      src={domain.imageUrl}
                      alt={domain.imageAlt}
                      fallbackTitle={domain.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute top-2 left-2 sm:top-3 sm:left-3 pointer-events-none">
                      <FlowerBlossom
                        variant={isGirlTheme ? 'pink' : 'blue'}
                        className="w-6 h-6 sm:w-9 sm:h-9 animate-kid-float"
                      />
                    </div>
                    <div className="absolute top-2 right-2 sm:top-3 sm:right-3 pointer-events-none">
                      <FlowerBlossom
                        variant={isGirlTheme ? 'blue' : 'pink'}
                        className="w-5 h-5 sm:w-8 sm:h-8 animate-kid-wave"
                      />
                    </div>
                  </div>

                  {/* Card Body */}
                  <div
                    className={`p-2.5 sm:p-6 flex-1 flex flex-col justify-between gap-2 sm:gap-4 ${
                      isGirlTheme
                        ? 'bg-pink-50/40 dark:bg-pink-950/20'
                        : 'bg-sky-50/40 dark:bg-sky-950/20'
                    }`}
                  >
                    <div className="space-y-1 sm:space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-xs font-semibold">
                        <span
                          className={
                            isGirlTheme
                              ? 'text-pink-800 dark:text-pink-300'
                              : 'text-sky-800 dark:text-sky-300'
                          }
                        >
                          {highestLevelLabel}
                        </span>
                        <span className="font-mono-tabular text-amber-700 dark:text-amber-400">
                          {domainStars} / 15 ★
                        </span>
                      </div>
                      <h2 className="font-display text-sm sm:text-2xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
                        {domain.title}
                      </h2>
                      <p className="text-[11px] sm:text-sm text-slate-600 dark:text-slate-400 leading-snug line-clamp-2 sm:line-clamp-none">
                        {domain.shortDesc}
                      </p>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1 sm:gap-2 text-[11px] sm:text-sm font-bold ${
                        isGirlTheme
                          ? 'text-pink-700 dark:text-pink-400'
                          : 'text-sky-700 dark:text-sky-400'
                      }`}
                    >
                      <span>{isEn ? 'Study' : 'Étudier'}</span>
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <FlowerGarland />
        </section>
      )}

      {/* ================================================================= */}
      {/* PAGE 3 : STUDY AREA                                               */}
      {/* ================================================================= */}
      {page === 'etude' && (
        <section className="space-y-4 sm:space-y-6">
          <div className="bg-white dark:bg-slate-900 border-2 border-pink-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl overflow-hidden grid grid-cols-12 items-stretch sm:items-center">
            <div className="col-span-4 min-h-[120px] sm:h-full bg-slate-50 dark:bg-slate-800 relative">
              <ResilientImage
                src={activeDomain.imageUrl}
                alt={activeDomain.imageAlt}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-2 left-2 sm:top-3 sm:left-3 pointer-events-none">
                <FlowerBlossom variant="pink" className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
            </div>

            <div className="col-span-8 p-3 sm:p-8 space-y-2 sm:space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => onNavigatePage('domaines')}
                  className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[44px] px-1.5 sm:px-2 text-[11px] sm:text-xs font-bold text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{isEn ? 'Subjects' : 'Matières'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFreePlayMode((m) => !m)}
                    className={`inline-flex items-center gap-1 min-h-[34px] sm:min-h-[44px] px-2.5 sm:px-3.5 py-1 text-[10px] sm:text-xs font-semibold rounded-lg sm:rounded-xl border active:scale-[0.98] transition-all cursor-pointer ${
                      freePlayMode
                        ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-200'
                        : 'bg-pink-50 dark:bg-pink-950/60 border-pink-200 dark:border-pink-800 text-pink-900 dark:text-pink-200'
                    }`}
                  >
                    {freePlayMode ? (
                      <>
                        <Unlock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>
                          {isEn ? 'Free Mode' : 'Mode Libre'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>
                          {isEn ? 'Progressive' : 'Progressif'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[10px] sm:text-xs font-semibold text-pink-700 dark:text-pink-400">
                  {activeDomain.title}
                </div>
                <h1 className="font-display text-base sm:text-4xl font-bold text-slate-900 dark:text-slate-100 mt-0.5 leading-tight">
                  {activeLevelContent.lessonTitle}
                </h1>
                <p className="text-[11px] sm:text-base text-slate-600 dark:text-slate-400 mt-0.5 sm:mt-1 line-clamp-2 sm:line-clamp-none">
                  {activeLevelContent.lessonSubtitle}
                </p>
              </div>
            </div>
          </div>

          {/* 3-Level Path — 3 Columns Horizontal on Android & PC */}
          <div className="bg-white dark:bg-slate-900 border-2 border-sky-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 space-y-3 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <FlowerBlossom variant="blue" className="w-5 h-5 sm:w-6 sm:h-6" />
                <h2 className="font-display text-sm sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                  {isEn
                    ? 'Easy → Intermediate → Expert'
                    : 'Simple → Intermédiaire → Expert'}
                </h2>
              </div>
              <span className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
                {isEn ? (
                  <>
                    <strong className="text-pink-700 dark:text-pink-400">3 / 5 ★</strong> to unlock next
                  </>
                ) : (
                  <>
                    <strong className="text-pink-700 dark:text-pink-400">3 / 5 ★</strong> pour débloquer
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:gap-4">
              {DIFFICULTY_ORDER.map((lv, idx) => {
                const lvlMeta = activeDomain.levels[lv];
                const lvlProg = progress[selectedDomainId][lv];
                const isUnlocked = lvlProg.unlocked || freePlayMode;
                const isCurrent = selectedLevel === lv;

                return (
                  <button
                    key={lv}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => handleSelectLevel(lv)}
                    className={`min-h-[82px] sm:min-h-[64px] p-2 sm:p-4 rounded-xl sm:rounded-2xl border-2 text-center sm:text-left transition-all active:scale-[0.98] flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-3 ${
                      !isUnlocked
                        ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed'
                        : isCurrent
                          ? idx % 2 === 0
                            ? 'bg-pink-50 dark:bg-pink-950/50 border-pink-400 dark:border-pink-600 cursor-pointer'
                            : 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-600 cursor-pointer'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-sky-300 dark:hover:border-sky-600 cursor-pointer'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center font-display text-sm sm:text-lg font-bold shrink-0 ${
                          !isUnlocked
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                            : lvlProg.completed
                              ? 'bg-emerald-600 text-white'
                              : isCurrent
                                ? idx % 2 === 0
                                  ? 'bg-pink-600 text-white'
                                  : 'bg-sky-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {!isUnlocked ? (
                          <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
                        ) : lvlProg.completed ? (
                          <CheckCircle2 className="w-4 h-4 sm:w-6 sm:h-6" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-[11px] sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                          {lvlMeta.label}
                        </div>
                        <div className="hidden sm:block text-xs text-slate-600 dark:text-slate-400 truncate">
                          {lvlMeta.cycleHint}
                        </div>
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <div className="font-mono-tabular text-[10px] sm:text-xs font-bold text-amber-700 dark:text-amber-400">
                        {lvlProg.bestScore} / 5 ★
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Study Cards — 2 Columns on Android, 3 on PC */}
          <div className="bg-white dark:bg-slate-900 border-2 border-pink-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-8 space-y-3.5 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                {isEn
                  ? `Tap & listen (${activeLevelContent.label})`
                  : `Cartes à écouter (${activeLevelContent.label})`}
              </h2>
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border border-sky-200 dark:border-sky-800 active:scale-[0.98] transition-transform cursor-pointer"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>{isEn ? 'Voice on' : 'Voix activée'}</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-slate-400" />
                    <span>{isEn ? 'Voice muted' : 'Voix coupée'}</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3.5 md:gap-4">
              {activeLevelContent.cards.map((card, idx) => {
                const isCardActive = activeCardId === card.id;
                const isPink = idx % 2 === 0;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setActiveCardId(card.id);
                      speakKidVoice(
                        card.speakText,
                        soundEnabled,
                        card.speakLang ?? speechLang,
                        isPink ? 'girl' : 'boy'
                      );
                    }}
                    className={`min-h-[60px] sm:min-h-[72px] p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border-2 text-left transition-all active:scale-[0.98] cursor-pointer flex items-center gap-2 sm:gap-4 ${
                      isCardActive
                        ? isPink
                          ? 'bg-pink-50 dark:bg-pink-950/50 border-pink-400 dark:border-pink-600'
                          : 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-600'
                        : 'bg-slate-50/70 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    {card.colorHex ? (
                      <span
                        className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl border-2 border-white dark:border-slate-700 shrink-0 shadow-sm"
                        style={{ backgroundColor: card.colorHex }}
                      />
                    ) : (
                      <span
                        className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl font-display text-sm sm:text-lg font-bold flex items-center justify-center shrink-0 border ${
                          isPink
                            ? 'bg-pink-100 dark:bg-pink-950/70 border-pink-200 dark:border-pink-800 text-pink-900 dark:text-pink-200'
                            : 'bg-sky-100 dark:bg-sky-950/70 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200'
                        }`}
                      >
                        {card.badgeText}
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="font-display text-xs sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">
                        {card.title}
                      </div>
                      <div className="text-[11px] sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-tight line-clamp-2">
                        {card.subtitle}
                      </div>
                    </div>

                    <Volume2 className="hidden sm:block w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* Bottom Call to Action to Page 4 (Quiz) */}
            <div className="pt-4 border-t border-pink-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FlowerBlossom variant="pink" className="w-7 h-7" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {isEn
                    ? 'Once you have listened to every card, play the video quiz with Bolide and Sami!'
                    : 'Quand tu as bien écouté toutes les cartes, passe au quiz vidéo avec Bolide et Sami !'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleLaunchQuizPage}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-3 min-h-[52px] px-6 py-3.5 text-sm sm:text-base font-bold rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>
                  {isEn
                    ? `Start Quiz (${activeDomain.title})`
                    : `Aller au Quiz (${activeDomain.title})`}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* PAGE 4 : VIDEO QUIZ                                               */}
      {/* ================================================================= */}
      {page === 'quiz' && (
        <section className="space-y-4 sm:space-y-6">
          <div className="bg-white dark:bg-slate-900 border-2 border-sky-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-8 space-y-3.5 sm:space-y-6">
            {/* Top Header & Video Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
              <div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <FlowerBlossom variant="pink" className="w-4 h-4 sm:w-5 sm:h-5" />
                  <FlowerBlossom variant="blue" className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {activeDomain.title} ·{' '}
                    {isEn
                      ? `${activeLevelContent.label} level`
                      : `Niveau ${activeLevelContent.label}`}
                  </span>
                </div>
                <h1 className="font-display text-lg sm:text-3xl font-bold text-slate-900 dark:text-slate-100 mt-0.5 sm:mt-1">
                  {isEn ? (
                    <>
                      <span className="text-pink-600 dark:text-pink-400">Bolide</span> (3) &amp;{' '}
                      <span className="text-sky-600 dark:text-sky-400">Sami</span> (2) Quiz
                    </>
                  ) : (
                    <>
                      Quiz de <span className="text-pink-600 dark:text-pink-400">Bolide</span> (3) et{' '}
                      <span className="text-sky-600 dark:text-sky-400">Sami</span> (2)
                    </>
                  )}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => onNavigatePage('etude')}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Review lesson' : 'Revoir la leçon'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAutoAdvance((a) => !a)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/60 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {autoAdvance ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>
                        {isEn ? 'Auto-next: On' : 'Passage auto : Activé'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {isEn ? 'Auto-next: Manual' : 'Passage auto : Manuel'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-pink-50 dark:bg-pink-950/60 border border-pink-200 dark:border-pink-800 text-pink-900 dark:text-pink-200 hover:bg-pink-100 dark:hover:bg-pink-900/60 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {soundEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
                      <span>{isEn ? 'Sound on' : 'Son activé'}</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                      <span>{isEn ? 'Muted' : 'Muet'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 5-segment Video Progress Bar */}
            <div
              className="grid grid-cols-5 gap-2"
              aria-label={isEn ? 'Video quiz progress' : 'Progression du quiz vidéo'}
            >
              {domainQuestions.map((q, idx) => {
                const passed = quizFinished || idx < currentIndex;
                const current = !quizFinished && idx === currentIndex;
                return (
                  <div
                    key={q.id}
                    className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                  >
                    <div
                      className={`h-full transition-all duration-300 ${
                        passed
                          ? 'w-full bg-emerald-500'
                          : current
                            ? q.speaker === 'girl'
                              ? 'w-full bg-pink-500'
                              : 'w-full bg-sky-500'
                            : 'w-0'
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {/* Quiz Final Result */}
            {quizFinished ? (
              <div className="bg-gradient-to-br from-pink-50/60 via-white to-sky-50/60 dark:from-pink-950/30 dark:via-slate-900 dark:to-sky-950/30 border border-pink-200 dark:border-slate-700 rounded-2xl p-6 sm:p-10 space-y-6 text-center">
                <div className="flex items-center justify-center gap-6 pt-2">
                  <div className="w-28 h-28 animate-kid-jump">
                    <ResilientImage
                      src={TRUCK_PORTRAIT_IMG}
                      alt={isEn ? 'Bolide jumps for joy' : 'Bolide saute de joie'}
                      className="w-full h-full object-cover rounded-2xl shadow-sm"
                    />
                  </div>
                  <Award className="w-12 h-12 text-amber-500 animate-kid-float" />
                  <div
                    className="w-28 h-28 animate-kid-jump"
                    style={{ animationDelay: '0.2s' }}
                  >
                    <ResilientImage
                      src={PILOT_PORTRAIT_IMG}
                      alt={isEn ? 'Sami jumps for joy' : 'Sami saute de joie'}
                      className="w-full h-full object-cover rounded-2xl shadow-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100">
                    {score >= 3
                      ? isEn
                        ? `Congratulations${childName.trim() ? ` ${childName.trim()}` : ''}!`
                        : `Félicitations${childName.trim() ? ` ${childName.trim()}` : ''} !`
                      : isEn
                        ? `Nice try${childName.trim() ? ` ${childName.trim()}` : ''}! Keep going!`
                        : `Bien joué${childName.trim() ? ` ${childName.trim()}` : ''} ! Continue !`}
                  </h2>
                  <p className="text-base text-slate-700 dark:text-slate-300">
                    {newlyUnlockedLevel
                      ? isEn
                        ? `Yay! You unlocked ${activeDomain.levels[newlyUnlockedLevel].label} level in ${activeDomain.title}!`
                        : `Bravo ! Tu as débloqué le niveau ${activeDomain.levels[newlyUnlockedLevel].label} en ${activeDomain.title} !`
                      : score >= 3
                        ? isEn
                          ? `You mastered ${activeLevelContent.label} level in ${activeDomain.title}.`
                          : `Tu maîtrises le niveau ${activeLevelContent.label} en ${activeDomain.title}.`
                        : isEn
                          ? 'Score 3 right answers to unlock the next level.'
                          : 'Obtiens 3 bonnes réponses pour débloquer le niveau suivant.'}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2">
                  {Array.from({ length: 5 }, (_, idx) => (
                    <Star
                      key={idx}
                      className={`w-10 h-10 ${
                        idx < score
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                  ))}
                </div>

                <div className="font-mono-tabular text-xl font-bold text-slate-900 dark:text-slate-100">
                  {score} / 5 {isEn ? 'correct answers' : 'bonnes réponses'}
                </div>

                {activeHomework && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm font-semibold text-emerald-900 dark:text-emerald-200 max-w-md mx-auto">
                    {homeworkSentStatus === 'sending'
                      ? isEn
                        ? 'Sending your score to the class Grande Liste…'
                        : 'Envoi de ta note dans la grande liste de la classe…'
                      : isEn
                        ? `Score (${score}/5) saved in ${activeHomework.teacherName}'s Grande Liste and visible to your parents!`
                        : `Note (${score}/5) enregistrée dans la grande liste de ${activeHomework.teacherName} et visible par tes parents !`}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleRestartQuiz}
                    className="w-full sm:w-auto justify-center inline-flex items-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{isEn ? 'Play again' : 'Rejouer'}</span>
                  </button>

                  {score >= 3 &&
                    DIFFICULTY_ORDER.indexOf(selectedLevel) <
                      DIFFICULTY_ORDER.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextLv =
                            DIFFICULTY_ORDER[
                              DIFFICULTY_ORDER.indexOf(selectedLevel) + 1
                            ];
                          handleSelectLevel(nextLv);
                          onNavigatePage('etude');
                        }}
                        className="w-full sm:w-auto justify-center inline-flex items-center gap-2 min-h-[48px] px-6 py-3 text-sm font-bold rounded-xl bg-gradient-to-r from-pink-600 to-sky-600 text-white hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <span>
                          {isEn
                            ? `Study ${
                                activeDomain.levels[
                                  DIFFICULTY_ORDER[
                                    DIFFICULTY_ORDER.indexOf(selectedLevel) + 1
                                  ]
                                ].label
                              } level`
                            : `Étudier le niveau ${
                                activeDomain.levels[
                                  DIFFICULTY_ORDER[
                                    DIFFICULTY_ORDER.indexOf(selectedLevel) + 1
                                  ]
                                ].label
                              }`}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={() => onNavigatePage('domaines')}
                    className="w-full sm:w-auto justify-center inline-flex items-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/60 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span>
                      {isEn
                        ? 'Choose another subject'
                        : 'Choisir une autre matière'}
                    </span>
                  </button>
                </div>
              </div>
            ) : showCelebrationClip ? (
              <div
                className={`rounded-2xl border p-6 sm:p-10 space-y-6 text-center ${
                  isGirlTurn
                    ? 'bg-pink-50/60 dark:bg-pink-950/30 border-pink-200 dark:border-pink-800'
                    : 'bg-sky-50/60 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800'
                }`}
              >
                <div
                  className="flex items-center justify-center gap-8 pointer-events-none"
                  aria-hidden="true"
                >
                  <Star className="w-7 h-7 fill-pink-400 text-pink-500 animate-star-up" />
                  <Star
                    className="w-9 h-9 fill-amber-400 text-amber-500 animate-star-up"
                    style={{ animationDelay: '0.2s' }}
                  />
                  <Star
                    className="w-7 h-7 fill-sky-400 text-sky-500 animate-star-up"
                    style={{ animationDelay: '0.4s' }}
                  />
                </div>

                <div className="flex flex-col items-center gap-3">
                  <div className="w-28 h-28 animate-kid-jump">
                    <ResilientImage
                      src={isGirlTurn ? TRUCK_PORTRAIT_IMG : PILOT_PORTRAIT_IMG}
                      alt={
                        isEn
                          ? `${currentQuestion.speakerName} jumps for joy`
                          : `${currentQuestion.speakerName} saute de joie`
                      }
                      className="w-full h-full object-cover rounded-2xl shadow-sm"
                    />
                  </div>

                  <div className="space-y-1.5 max-w-lg">
                    <div
                      className={`font-display text-2xl sm:text-3xl font-bold ${
                        isCorrect
                          ? isGirlTurn
                            ? 'text-pink-700 dark:text-pink-400'
                            : 'text-sky-700 dark:text-sky-400'
                          : 'text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {isCorrect
                        ? isEn
                          ? 'Awesome! Great job!'
                          : 'Félicitations ! Bravo !'
                        : isEn
                          ? 'Good try! Let’s keep going!'
                          : 'Bien essayé ! On continue !'}
                    </div>
                    <p className="text-base font-medium text-slate-700 dark:text-slate-300">
                      {isCorrect
                        ? currentQuestion.successMessage
                        : currentQuestion.retryHint}
                    </p>
                  </div>
                </div>

                <div className="max-w-md mx-auto space-y-3">
                  {autoAdvance && (
                    <div className="space-y-1">
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        {currentIndex + 1 >= domainQuestions.length
                          ? isEn
                            ? 'Preparing final score…'
                            : 'Préparation du résultat final…'
                          : isEn
                            ? `Switching to ${
                                isGirlTurn ? 'Sami (blue)' : 'Bolide (pink)'
                              }…`
                            : `La vidéo passe à ${
                                isGirlTurn ? 'Sami (bleu)' : 'Bolide (rose)'
                              }…`}
                      </div>
                      <div className="h-2.5 rounded-full bg-white dark:bg-slate-800 overflow-hidden">
                        <div
                          key={`clip-${selectedDomainId}-${selectedLevel}-${currentIndex}`}
                          className={`h-full animate-progress-fill ${
                            isGirlTurn ? 'bg-pink-500' : 'bg-sky-500'
                          }`}
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => goToNextStep()}
                    className="w-full sm:w-auto justify-center inline-flex items-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold rounded-xl bg-slate-900 dark:bg-sky-600 text-white hover:bg-slate-800 dark:hover:bg-sky-500 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span>
                      {currentIndex + 1 >= domainQuestions.length
                        ? isEn
                          ? 'See final celebration'
                          : 'Voir les félicitations finales'
                        : isEn
                          ? `Next: ${isGirlTurn ? 'Sami' : 'Bolide'}`
                          : `Passer à ${isGirlTurn ? 'Sami' : 'Bolide'}`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* ACTIVE VIDEO QUESTION SLIDE */
              <div
                className={`rounded-xl sm:rounded-2xl border p-3 sm:p-8 ${
                  isGirlTurn
                    ? 'bg-pink-50/40 dark:bg-pink-950/25 border-pink-200 dark:border-pink-800'
                    : 'bg-sky-50/40 dark:bg-sky-950/25 border-sky-200 dark:border-sky-800'
                }`}
              >
                <div className="grid grid-cols-12 gap-2.5 sm:gap-4 md:gap-6 items-center">
                  {/* Talking Car Host (Bolide — Left) */}
                  <div
                    className={`col-span-6 order-1 sm:col-span-3 sm:order-1 flex sm:flex-col items-center gap-2 sm:gap-3 text-center transition-opacity ${
                      isGirlTurn ? 'opacity-100' : 'opacity-40'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 sm:w-20 sm:h-20 md:w-28 md:h-28 shrink-0 ${
                        isGirlTurn ? 'animate-kid-wave' : ''
                      }`}
                    >
                      <ResilientImage
                        src={TRUCK_PORTRAIT_IMG}
                        alt={
                          isEn
                            ? 'Bolide asks this question'
                            : 'Bolide pose sa question'
                        }
                        className="w-full h-full object-cover rounded-xl sm:rounded-2xl shadow-sm"
                      />
                    </div>
                    <div className="text-left sm:text-center min-w-0">
                      <div className="font-display text-sm sm:text-base font-bold text-pink-700 dark:text-pink-400 leading-tight">
                        Bolide
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-pink-900 dark:text-pink-200 leading-tight">
                        {isGirlTurn
                          ? isEn
                            ? 'Asks!'
                            : 'Pose !'
                          : isEn
                            ? 'Waits'
                            : 'Attend'}
                      </div>
                    </div>
                  </div>

                  {/* Center Question Card */}
                  <div className="col-span-12 order-3 sm:col-span-6 sm:order-2 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 sm:p-6 space-y-3 sm:space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-[11px] sm:text-xs font-bold ${
                          isGirlTurn
                            ? 'text-pink-700 dark:text-pink-400'
                            : 'text-sky-700 dark:text-sky-400'
                        }`}
                      >
                        {currentQuestion.speakerRole} ·{' '}
                        {isEn
                          ? `Question ${currentIndex + 1} / ${domainQuestions.length}`
                          : `Question ${currentIndex + 1} / ${domainQuestions.length}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          speakKidVoice(
                            currentQuestion.question,
                            true,
                            speechLang,
                            currentQuestion.speaker
                          )
                        }
                        className="inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-[44px] px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                        <span>{isEn ? 'Listen' : 'Réécouter'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4">
                      <PromptIllustration type={currentQuestion.promptVisual} />
                      <h2 className="font-display text-base sm:text-2xl font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {currentQuestion.question}
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:gap-3 pt-0.5">
                      {currentQuestion.options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectAnswer(opt.id)}
                          className={`min-h-[52px] sm:min-h-[64px] flex items-center justify-between gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 bg-white dark:bg-slate-800 text-left transition-all active:scale-[0.98] cursor-pointer ${
                            isGirlTurn
                              ? 'border-pink-200 dark:border-pink-900 hover:border-pink-400 dark:hover:border-pink-600 hover:bg-pink-50/40 dark:hover:bg-pink-950/30'
                              : 'border-sky-200 dark:border-sky-900 hover:border-sky-400 dark:hover:border-sky-600 hover:bg-sky-50/40 dark:hover:bg-sky-950/30'
                          }`}
                        >
                          <div className="flex items-center gap-3 sm:gap-4">
                            <OptionVisual option={opt} />
                            <span className="font-display text-sm sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                              {opt.label}
                            </span>
                          </div>
                          <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-slate-200 dark:text-slate-700 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Boy Pilot Host (Sami — Right) */}
                  <div
                    className={`col-span-6 order-2 sm:col-span-3 sm:order-3 flex flex-row-reverse sm:flex-col items-center gap-2 sm:gap-3 text-center transition-opacity ${
                      !isGirlTurn ? 'opacity-100' : 'opacity-40'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 sm:w-20 sm:h-20 md:w-28 md:h-28 shrink-0 ${
                        !isGirlTurn ? 'animate-kid-wave' : ''
                      }`}
                    >
                      <ResilientImage
                        src={PILOT_PORTRAIT_IMG}
                        alt={
                          isEn
                            ? 'Sami asks this question'
                            : 'Sami pose sa question'
                        }
                        className="w-full h-full object-cover rounded-xl sm:rounded-2xl shadow-sm"
                      />
                    </div>
                    <div className="text-right sm:text-center min-w-0">
                      <div className="font-display text-sm sm:text-base font-bold text-sky-700 dark:text-sky-400 leading-tight">
                        Sami
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-sky-900 dark:text-sky-200 leading-tight">
                        {!isGirlTurn
                          ? isEn
                            ? 'Asks!'
                            : 'Pose !'
                          : isEn
                            ? 'Waits'
                            : 'Attend'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* JUMPING MASCOT AT BOTTOM-RIGHT */}
          {!quizFinished && (
            <div
              className="fixed bottom-3 right-2.5 md:bottom-5 md:right-5 z-30 flex items-end gap-2 pointer-events-none select-none"
              aria-live="polite"
            >
              <span
                className={`hidden md:inline-block text-xs font-bold px-3 py-1 rounded-xl ${
                  isGirlTurn
                    ? 'bg-pink-100/95 dark:bg-pink-950/90 text-pink-900 dark:text-pink-200'
                    : 'bg-sky-100/95 dark:bg-sky-950/90 text-sky-900 dark:text-sky-200'
                }`}
              >
                {showCelebrationClip
                  ? isCorrect
                    ? isEn
                      ? `Bravo! ${currentQuestion.speakerName} jumps for joy!`
                      : `Bravo ! ${currentQuestion.speakerName} saute de joie !`
                    : isEn
                      ? `${currentQuestion.speakerName} cheers you on!`
                      : `${currentQuestion.speakerName} t’encourage !`
                  : isEn
                    ? `${currentQuestion.speakerName}’s question`
                    : `Question de ${currentQuestion.speakerName}`}
              </span>

              <div className="w-12 h-12 md:w-28 md:h-28 animate-kid-jump">
                <ResilientImage
                  src={isGirlTurn ? TRUCK_PORTRAIT_IMG : PILOT_PORTRAIT_IMG}
                  alt={
                    isEn
                      ? `${currentQuestion.speakerName} jumps at bottom right`
                      : `${currentQuestion.speakerName} saute en bas à droite de la page`
                  }
                  className="w-full h-full object-cover rounded-xl sm:rounded-2xl shadow-md"
                />
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
