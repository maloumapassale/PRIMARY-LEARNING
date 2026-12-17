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
import {
  DIFFICULTY_ORDER,
  DifficultyLevel,
  DomainId,
  DomainQuizQuestion,
  MATERNELLE_DOMAINS,
  QuizOption,
} from '../data/maternelleDomains';
import { HomeworkAssignmentRecord, KidPage } from '../types/education';
import { FlowerBlossom, FlowerGarland } from './GardenDecor';
import { ResilientImage } from './ResilientImage';

const WELCOME_SCENE_IMG =
  '/src/assets/images/accueil_enfants_maternelle_1797434579477.jpg';
const GIRL_PORTRAIT_IMG =
  '/src/assets/images/fille_accueil_maternelle_1797434580004.jpg';
const BOY_PORTRAIT_IMG =
  '/src/assets/images/garcon_accueil_maternelle_1797434582197.jpg';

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

function speakText(
  text: string,
  enabled = true,
  lang: 'fr-FR' | 'en-US' = 'fr-FR'
) {
  if (
    !enabled ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = lang === 'en-US' ? 0.86 : 0.94;
    utter.pitch = 1.08;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore if speech synthesis is blocked
  }
}

function playHappyChime(isSuccess: boolean, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = isSuccess
      ? [523.25, 659.25, 783.99, 1046.5]
      : [440, 523.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.09;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  } catch {
    // Ignore audio context restrictions
  }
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
      <div className="flex items-center gap-2 shrink-0 bg-pink-50 border border-pink-200 rounded-xl px-3 py-2">
        <div className="flex gap-1">
          {[0, 1].map((i) => (
            <span key={i} className="w-6 h-6 rounded-full bg-pink-500 border border-pink-700 inline-block" />
          ))}
        </div>
        <span className="font-mono-tabular font-bold text-lg text-slate-900">+</span>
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
      <div className="w-20 h-20 rounded-2xl bg-pink-50 border border-pink-200 flex items-center justify-center font-display text-4xl font-bold text-pink-700 shrink-0">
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
        className="w-12 h-12 rounded-xl border-2 border-slate-200 shrink-0"
        style={{ backgroundColor: option.visualValue.trim() }}
      />
    );
  }

  if (option.visualType === 'number') {
    return (
      <span className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 font-mono-tabular text-xl font-bold text-sky-700 flex items-center justify-center shrink-0">
        {option.visualValue}
      </span>
    );
  }

  if (option.visualType === 'letter' || option.visualType === 'word') {
    return (
      <span className="w-12 h-12 rounded-xl bg-pink-50 border border-pink-200 font-display text-lg font-bold text-pink-800 flex items-center justify-center shrink-0">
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
}

export function KidsLearningApp({
  page,
  onNavigatePage,
  activeHomework = null,
  linkedStudentName = '',
  onHomeworkCompleted,
  onClearHomework,
}: KidsLearningAppProps) {
  const [childName, setChildName] = useState(linkedStudentName || '');
  const [homeworkSentStatus, setHomeworkSentStatus] = useState<
    'idle' | 'sending' | 'sent'
  >('idle');
  const [sectionClass, setSectionClass] = useState<
    'Petite Section' | 'Moyenne Section' | 'Grande Section'
  >('Petite Section');
  const [greetingBanner, setGreetingBanner] = useState(
    'Bonjour les copains ! Viens découvrir les fleurs, les jeux et les quiz avec Camille en rose et Léo en bleu !'
  );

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

  // Preload and decode all domain & character illustrations on boot for instant page switching
  useEffect(() => {
    const urls = [
      WELCOME_SCENE_IMG,
      GIRL_PORTRAIT_IMG,
      BOY_PORTRAIT_IMG,
      ...MATERNELLE_DOMAINS.map((d) => d.imageUrl),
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
  }, []);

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
      MATERNELLE_DOMAINS.find((d) => d.id === activeHomework.domainId) ??
      MATERNELLE_DOMAINS[0];
    setActiveCardId(dom.levels[activeHomework.level].cards[0]?.id ?? '');
    setHomeworkSentStatus('idle');
    setQuizFinished(false);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setShowCelebrationClip(false);
    setScore(0);
  }, [activeHomework]);

  const activeDomain =
    MATERNELLE_DOMAINS.find((d) => d.id === selectedDomainId) ??
    MATERNELLE_DOMAINS[0];
  const activeLevelContent = activeDomain.levels[selectedLevel];
  const domainQuestions = activeLevelContent.questions;
  const currentQuestion = domainQuestions[currentIndex] ?? domainQuestions[0];
  const isGirlTurn = currentQuestion.speaker === 'girl';
  const hasAnswered = selectedOptionId !== null;
  const isCorrect =
    hasAnswered && selectedOptionId === currentQuestion.correctOptionId;

  const totalStars = MATERNELLE_DOMAINS.reduce(
    (sum, d) =>
      sum +
      DIFFICULTY_ORDER.reduce(
        (lvSum, lv) => lvSum + (progress[d.id]?.[lv]?.bestScore ?? 0),
        0
      ),
    0
  );
  const completedLevelsCount = MATERNELLE_DOMAINS.reduce(
    (sum, d) =>
      sum +
      DIFFICULTY_ORDER.filter((lv) => progress[d.id]?.[lv]?.completed).length,
    0
  );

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
    const nextDomain =
      MATERNELLE_DOMAINS.find((d) => d.id === domainId) ??
      MATERNELLE_DOMAINS[0];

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
    speakText(
      `Bienvenue dans ${nextDomain.title}, niveau ${nextDomain.levels[targetLevel].label}.`,
      soundEnabled
    );
  };

  const handleSelectLevel = (level: DifficultyLevel) => {
    const isUnlocked =
      progress[selectedDomainId][level].unlocked || freePlayMode;
    if (!isUnlocked) return;
    setSelectedLevel(level);
    setActiveCardId(activeDomain.levels[level].cards[0]?.id ?? '');
    resetQuizState();
    speakText(
      `Niveau ${activeDomain.levels[level].label} : ${activeDomain.levels[level].lessonTitle}`,
      soundEnabled
    );
  };

  const handleLaunchQuizPage = () => {
    resetQuizState();
    onNavigatePage('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const firstQ = domainQuestions[0];
    speakText(
      `Quiz ${activeDomain.title}, niveau ${activeLevelContent.label} ! ${firstQ.speakerName} commence : ${firstQ.question}`,
      soundEnabled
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
        if (activeHomework && onHomeworkCompleted) {
          setHomeworkSentStatus('sending');
          Promise.resolve(onHomeworkCompleted(finalScore, activeHomework))
            .then(() => setHomeworkSentStatus('sent'))
            .catch(() => setHomeworkSentStatus('idle'));
        }
        speakText(
          `Félicitations${
            childName.trim() ? ` ${childName.trim()}` : ''
          } ! Tu as obtenu ${finalScore} sur 5 au niveau ${
            activeLevelContent.label
          } !`,
          soundEnabled
        );
        playHappyChime(true, soundEnabled);
      } else {
        const nextIdx = currentIndex + 1;
        setCurrentIndex(nextIdx);
        setSelectedOptionId(null);
        const nextQ = domainQuestions[nextIdx];
        speakText(
          `${nextQ.speakerName} te demande : ${nextQ.question}`,
          soundEnabled
        );
      }
    },
    [
      clearPendingAdvance,
      currentIndex,
      domainQuestions,
      score,
      finalizeQuizResults,
      activeHomework,
      onHomeworkCompleted,
      childName,
      activeLevelContent.label,
      soundEnabled,
    ]
  );

  const handleGreet = (who: 'girl' | 'boy') => {
    const prenom = childName.trim() ? ` ${childName.trim()}` : '';
    const msg =
      who === 'girl'
        ? `Coucou${prenom} ! Moi c’est Camille, en rose ! Viens choisir une matière fleurie avec moi !`
        : `Salut${prenom} ! Moi c’est Léo, en bleu ! On va s’amuser à étudier et faire le quiz vidéo !`;
    setGreetingBanner(msg);
    speakText(msg, soundEnabled);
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
      speakText(currentQuestion.successMessage, soundEnabled);
    } else {
      playHappyChime(false, soundEnabled);
      speakText(currentQuestion.retryHint, soundEnabled);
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
    speakText(
      `${firstQ.speakerName} commence : ${firstQ.question}`,
      soundEnabled
    );
  };

  return (
    <div className="space-y-6 md:space-y-8 pb-6 md:pb-14">
      {activeHomework && (
        <div className="bg-gradient-to-r from-pink-50 to-sky-50 border-2 border-pink-300 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-pink-700">
              Devoir à la maison · {activeHomework.teacherName} (
              {activeHomework.dueDateLabel})
            </div>
            <div className="font-display text-lg font-bold text-slate-900">
              {activeHomework.title}
            </div>
            <p className="text-xs sm:text-sm text-slate-700">
              {activeHomework.instructions}
            </p>
          </div>
          {onClearHomework && (
            <button
              type="button"
              onClick={onClearHomework}
              className="self-start sm:self-center min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl border border-pink-200 bg-white text-pink-900 cursor-pointer shrink-0"
            >
              Quitter le devoir
            </button>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* PAGE 1 : ACCUEIL DES DEUX ENFANTS (ROSE POUR LA FILLE, BLEU GARÇON) */}
      {/* ================================================================= */}
      {page === 'accueil' && (
        <section className="space-y-8">
          <div className="bg-white/95 border-2 border-pink-200 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FlowerBlossom variant="pink" className="w-6 h-6" />
                    <FlowerBlossom variant="blue" className="w-5 h-5" />
                    <span className="text-xs font-semibold text-pink-800">
                      Jardin d’accueil · Maternelle
                    </span>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-sky-800">
                    {totalStars} / 60 ★ · {completedLevelsCount} / 12 leçons
                  </span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-bold text-slate-900 leading-tight text-balance">
                  Bienvenue !{' '}
                  <span className="text-pink-600">Camille</span> et{' '}
                  <span className="text-sky-600">Léo</span> t’attendent
                </h1>

                {/* Frameless Animated Children Portraits (Pink for Girl, Blue for Boy) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleGreet('girl')}
                    className="flex items-center gap-3 bg-transparent border-0 p-1.5 min-h-[68px] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="w-20 h-20 animate-kid-wave shrink-0">
                      <ResilientImage
                        src={GIRL_PORTRAIT_IMG}
                        alt="Camille en rose bouge et dit bonjour"
                        priority="high"
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </div>
                    <div className="text-left">
                      <div className="font-display text-lg font-bold text-pink-700">
                        Camille
                      </div>
                      <div className="text-xs font-medium text-pink-900">
                        Touche-moi pour écouter !
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleGreet('boy')}
                    className="flex items-center gap-3 bg-transparent border-0 p-1.5 min-h-[68px] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="w-20 h-20 animate-kid-float shrink-0">
                      <ResilientImage
                        src={BOY_PORTRAIT_IMG}
                        alt="Léo en bleu bouge et dit bonjour"
                        priority="high"
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </div>
                    <div className="text-left">
                      <div className="font-display text-lg font-bold text-sky-700">
                        Léo
                      </div>
                      <div className="text-xs font-medium text-sky-900">
                        Touche-moi pour écouter !
                      </div>
                    </div>
                  </button>
                </div>

                {/* Child Name + Class Section */}
                <div className="flex flex-col gap-2.5">
                  <input
                    type="text"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder="Ton prénom (ex. : Maya)"
                    aria-label="Ton prénom"
                    className="min-h-[48px] px-4 py-2.5 text-sm rounded-2xl border-2 border-pink-200 bg-pink-50/40 text-slate-900 w-full sm:max-w-xs focus:bg-white focus:border-sky-400 focus:outline-none"
                  />
                  <div
                    role="group"
                    aria-label="Ta classe de maternelle"
                    className="flex flex-wrap items-center gap-1.5 p-1.5 bg-sky-50 border border-sky-200 rounded-2xl w-full sm:w-fit"
                  >
                    {(
                      [
                        'Petite Section',
                        'Moyenne Section',
                        'Grande Section',
                      ] as const
                    ).map((fullLabel) => (
                      <button
                        key={fullLabel}
                        type="button"
                        onClick={() => setSectionClass(fullLabel)}
                        className={`flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                          sectionClass === fullLabel
                            ? 'bg-sky-600 text-white'
                            : 'text-sky-900 hover:bg-sky-100'
                        }`}
                      >
                        {fullLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-50 to-sky-50 border border-pink-200/70">
                  <p className="text-sm sm:text-base font-medium text-slate-800 leading-relaxed">
                    « {greetingBanner} »
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onNavigatePage('domaines');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full sm:w-auto justify-center inline-flex items-center gap-3 min-h-[52px] px-6 py-4 text-base font-bold rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Choisir une matière à étudier</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[300px] bg-pink-50/40 overflow-hidden">
              <ResilientImage
                src={WELCOME_SCENE_IMG}
                alt="Camille et Léo accueillent les enfants à la porte de la classe de maternelle"
                fallbackTitle="Bienvenue à l'école maternelle"
                priority="high"
                className="w-full h-full object-cover animate-video-pan"
              />
            </div>
          </div>

          <FlowerGarland />
        </section>
      )}

      {/* ================================================================= */}
      {/* PAGE 2 : LES DOMAINES D'ÉTUDE (FLEURS & IMAGES CONTEXTUELLES)     */}
      {/* ================================================================= */}
      {page === 'domaines' && (
        <section className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white/95 border-2 border-sky-200 rounded-3xl p-6 sm:p-8">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FlowerBlossom variant="pink" className="w-6 h-6" />
                <FlowerBlossom variant="blue" className="w-6 h-6" />
                <span className="text-xs font-semibold text-sky-800">
                  Page 2 · Le jardin des matières
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                Quelle matière veux-tu explorer aujourd’hui ?
              </h1>
              <p className="text-sm sm:text-base text-slate-600">
                Clique sur une image fleurie pour ouvrir ton espace d’étude puis
                jouer au quiz !
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigatePage('accueil')}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-xs font-semibold rounded-xl border border-pink-200 bg-pink-50 text-pink-900 hover:bg-pink-100 active:scale-[0.98] transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Retour à l’accueil</span>
              </button>
            </div>
          </div>

          {/* 4 Domain Blocks with Contextual Floral Artwork */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            {MATERNELLE_DOMAINS.map((domain, index) => {
              const isGirlTheme = index % 2 === 1; // Alternating pink & blue blocks!
              const domProg = progress[domain.id];
              const domainStars = DIFFICULTY_ORDER.reduce(
                (acc, lv) => acc + (domProg[lv]?.bestScore ?? 0),
                0
              );
              const highestLevelLabel = domProg.expert.unlocked
                ? 'Expert'
                : domProg.intermediaire.unlocked
                  ? 'Intermédiaire'
                  : 'Simple';

              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => handleSelectDomainAndStudy(domain.id)}
                  className={`group relative rounded-3xl border-2 overflow-hidden text-left transition-all md:hover:-translate-y-1 active:scale-[0.98] cursor-pointer flex flex-col bg-white ${
                    isGirlTheme
                      ? 'border-pink-300 hover:border-pink-400'
                      : 'border-sky-300 hover:border-sky-400'
                  }`}
                >
                  {/* Contextual Illustration Image */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50">
                    <ResilientImage
                      src={domain.imageUrl}
                      alt={domain.imageAlt}
                      fallbackTitle={domain.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {/* Decorative SVG Flowers on Card Corners */}
                    <div className="absolute top-3 left-3 pointer-events-none">
                      <FlowerBlossom
                        variant={isGirlTheme ? 'pink' : 'blue'}
                        className="w-9 h-9 animate-kid-float"
                      />
                    </div>
                    <div className="absolute top-3 right-3 pointer-events-none">
                      <FlowerBlossom
                        variant={isGirlTheme ? 'blue' : 'pink'}
                        className="w-8 h-8 animate-kid-wave"
                      />
                    </div>
                  </div>

                  {/* Card Body */}
                  <div
                    className={`p-6 flex-1 flex flex-col justify-between gap-4 ${
                      isGirlTheme ? 'bg-pink-50/40' : 'bg-sky-50/40'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span
                          className={
                            isGirlTheme ? 'text-pink-800' : 'text-sky-800'
                          }
                        >
                          Niveau atteint : {highestLevelLabel}
                        </span>
                        <span className="font-mono-tabular text-amber-700">
                          {domainStars} / 15 ★
                        </span>
                      </div>
                      <h2 className="font-display text-2xl font-bold text-slate-900">
                        {domain.title}
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {domain.shortDesc}
                      </p>
                    </div>

                    <div
                      className={`inline-flex items-center gap-2 text-sm font-bold ${
                        isGirlTheme ? 'text-pink-700' : 'text-sky-700'
                      }`}
                    >
                      <span>Entrer et étudier ce domaine</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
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
      {/* PAGE 3 : LA PLACE D'ÉTUDE DU DOMAINE CHOISI (NIVEAUX + LEÇONS)    */}
      {/* ================================================================= */}
      {page === 'etude' && (
        <section className="space-y-6">
          {/* Domain Study Banner with Illustration & Flowers */}
          <div className="bg-white border-2 border-pink-200 rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-4 h-48 md:h-full bg-slate-50 relative">
              <ResilientImage
                src={activeDomain.imageUrl}
                alt={activeDomain.imageAlt}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 pointer-events-none">
                <FlowerBlossom variant="pink" className="w-8 h-8" />
              </div>
            </div>

            <div className="md:col-span-8 p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onNavigatePage('domaines')}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-2 -ml-2 text-xs font-bold text-sky-700 hover:text-sky-900 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Changer de matière</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFreePlayMode((m) => !m)}
                    className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border active:scale-[0.98] transition-all cursor-pointer ${
                      freePlayMode
                        ? 'bg-sky-50 border-sky-300 text-sky-900'
                        : 'bg-pink-50 border-pink-200 text-pink-900'
                    }`}
                  >
                    {freePlayMode ? (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Mode Libre (tout ouvert)</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Parcours progressif</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-pink-700">
                  Page 3 · Espace d’étude · {activeDomain.title}
                </div>
                <h1 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 mt-0.5">
                  {activeLevelContent.lessonTitle}
                </h1>
                <p className="text-sm sm:text-base text-slate-600 mt-1">
                  {activeLevelContent.lessonSubtitle}
                </p>
              </div>
            </div>
          </div>

          {/* Duolingo-Style 3-Level Path */}
          <div className="bg-white border-2 border-sky-200 rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FlowerBlossom variant="blue" className="w-6 h-6" />
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Ton chemin de progression : Simple → Intermédiaire → Expert
                </h2>
              </div>
              <span className="text-xs text-slate-600">
                Obtiens <strong className="text-pink-700">3 / 5 ★</strong> au
                quiz pour débloquer le niveau suivant
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                    className={`min-h-[64px] p-4 rounded-2xl border-2 text-left transition-all active:scale-[0.98] flex items-center justify-between gap-3 ${
                      !isUnlocked
                        ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                        : isCurrent
                          ? idx % 2 === 0
                            ? 'bg-pink-50 border-pink-400 cursor-pointer'
                            : 'bg-sky-50 border-sky-400 cursor-pointer'
                          : 'bg-white border-slate-200 hover:border-sky-300 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center font-display text-lg font-bold shrink-0 ${
                          !isUnlocked
                            ? 'bg-slate-100 text-slate-400'
                            : lvlProg.completed
                              ? 'bg-emerald-600 text-white'
                              : isCurrent
                                ? idx % 2 === 0
                                  ? 'bg-pink-600 text-white'
                                  : 'bg-sky-600 text-white'
                                : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {!isUnlocked ? (
                          <Lock className="w-5 h-5" />
                        ) : lvlProg.completed ? (
                          <CheckCircle2 className="w-6 h-6" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-base font-bold text-slate-900 truncate">
                          {idx + 1}. {lvlMeta.label}
                        </div>
                        <div className="text-xs text-slate-600 truncate">
                          {lvlMeta.cycleHint}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono-tabular text-xs font-bold text-amber-700">
                        {lvlProg.bestScore} / 5 ★
                      </div>
                      <div className="text-[11px] font-medium text-slate-500">
                        {!isUnlocked
                          ? 'Verrouillé'
                          : lvlProg.completed
                            ? 'Réussi'
                            : 'À jouer'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Study Cards */}
          <div className="bg-white border-2 border-pink-200 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Cartes à toucher et écouter ({activeLevelContent.label})
              </h2>
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-sky-50 text-sky-900 border border-sky-200 active:scale-[0.98] transition-transform cursor-pointer"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-sky-600" />
                    <span>Voix activée</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-slate-400" />
                    <span>Voix coupée</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 md:gap-4">
              {activeLevelContent.cards.map((card, idx) => {
                const isCardActive = activeCardId === card.id;
                const isPink = idx % 2 === 0;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setActiveCardId(card.id);
                      speakText(
                        card.speakText,
                        soundEnabled,
                        card.speakLang ?? 'fr-FR'
                      );
                    }}
                    className={`min-h-[72px] p-4 sm:p-5 rounded-2xl border-2 text-left transition-all active:scale-[0.98] cursor-pointer flex items-center gap-4 ${
                      isCardActive
                        ? isPink
                          ? 'bg-pink-50 border-pink-400'
                          : 'bg-sky-50 border-sky-400'
                        : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    {card.colorHex ? (
                      <span
                        className="w-14 h-14 rounded-2xl border-2 border-white shrink-0 shadow-sm"
                        style={{ backgroundColor: card.colorHex }}
                      />
                    ) : (
                      <span
                        className={`w-14 h-14 rounded-2xl font-display text-lg font-bold flex items-center justify-center shrink-0 border ${
                          isPink
                            ? 'bg-pink-100 border-pink-200 text-pink-900'
                            : 'bg-sky-100 border-sky-200 text-sky-900'
                        }`}
                      >
                        {card.badgeText}
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="font-display text-lg font-bold text-slate-900">
                        {card.title}
                      </div>
                      <div className="text-sm text-slate-600 mt-0.5">
                        {card.subtitle}
                      </div>
                    </div>

                    <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* Bottom Call to Action to Page 4 (Quiz) */}
            <div className="pt-4 border-t border-pink-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FlowerBlossom variant="pink" className="w-7 h-7" />
                <p className="text-sm font-medium text-slate-700">
                  Quand tu as bien écouté toutes les cartes, passe au quiz vidéo
                  avec Camille et Léo !
                </p>
              </div>

              <button
                type="button"
                onClick={handleLaunchQuizPage}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-3 min-h-[52px] px-6 py-3.5 text-sm sm:text-base font-bold rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Aller au Quiz ({activeDomain.title})</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* PAGE 4 : LE QUIZ VIDÉO DU DOMAINE OÙ SE TROUVE L'ENFANT           */}
      {/* ================================================================= */}
      {page === 'quiz' && (
        <section className="space-y-6">
          <div className="bg-white border-2 border-sky-200 rounded-3xl p-6 sm:p-8 space-y-6">
            {/* Top Header & Video Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <FlowerBlossom variant="pink" className="w-5 h-5" />
                  <FlowerBlossom variant="blue" className="w-5 h-5" />
                  <span className="text-xs font-semibold text-slate-600">
                    Page 4 · Quiz Vidéo · {activeDomain.title} · Niveau{' '}
                    {activeLevelContent.label}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                  Quiz de <span className="text-pink-600">Camille</span> (3) et{' '}
                  <span className="text-sky-600">Léo</span> (2)
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigatePage('etude')}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Revoir la leçon</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAutoAdvance((a) => !a)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-sky-50 border border-sky-200 text-sky-900 hover:bg-sky-100 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {autoAdvance ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Passage auto : Activé</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Passage auto : Manuel</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-pink-50 border border-pink-200 text-pink-900 hover:bg-pink-100 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {soundEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-pink-600" />
                      <span>Son activé</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                      <span>Muet</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 5-segment Video Progress Bar (Pink for Camille, Blue for Léo) */}
            <div
              className="grid grid-cols-5 gap-2"
              aria-label="Progression du quiz vidéo"
            >
              {domainQuestions.map((q, idx) => {
                const passed = quizFinished || idx < currentIndex;
                const current = !quizFinished && idx === currentIndex;
                return (
                  <div
                    key={q.id}
                    className="h-3 rounded-full bg-slate-100 overflow-hidden"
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
              <div className="bg-gradient-to-br from-pink-50/60 via-white to-sky-50/60 border border-pink-200 rounded-2xl p-6 sm:p-10 space-y-6 text-center">
                {/* Frameless jumping kids celebrating */}
                <div className="flex items-center justify-center gap-6 pt-2">
                  <div className="w-28 h-28 animate-kid-jump">
                    <ResilientImage
                      src={GIRL_PORTRAIT_IMG}
                      alt="Camille saute de joie"
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <Award className="w-12 h-12 text-amber-500 animate-kid-float" />
                  <div
                    className="w-28 h-28 animate-kid-jump"
                    style={{ animationDelay: '0.2s' }}
                  >
                    <ResilientImage
                      src={BOY_PORTRAIT_IMG}
                      alt="Léo saute de joie"
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="font-display text-3xl font-bold text-slate-900">
                    {score >= 3
                      ? `Félicitations${childName.trim() ? ` ${childName.trim()}` : ''} !`
                      : `Bien joué${childName.trim() ? ` ${childName.trim()}` : ''} ! Continue !`}
                  </h2>
                  <p className="text-base text-slate-700">
                    {newlyUnlockedLevel
                      ? `Bravo ! Tu as débloqué le niveau ${activeDomain.levels[newlyUnlockedLevel].label} en ${activeDomain.title} !`
                      : score >= 3
                        ? `Tu maîtrises le niveau ${activeLevelContent.label} en ${activeDomain.title}.`
                        : `Obtiens 3 bonnes réponses pour débloquer le niveau suivant.`}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2">
                  {Array.from({ length: 5 }, (_, idx) => (
                    <Star
                      key={idx}
                      className={`w-10 h-10 ${
                        idx < score
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>

                <div className="font-mono-tabular text-xl font-bold text-slate-900">
                  {score} / 5 bonnes réponses
                </div>

                {activeHomework && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-semibold text-emerald-900 max-w-md mx-auto">
                    {homeworkSentStatus === 'sending'
                      ? 'Envoi de ta note dans la grande liste de la classe…'
                      : `Note (${score}/5) enregistrée dans la grande liste de ${activeHomework.teacherName} et visible par tes parents !`}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleRestartQuiz}
                    className="w-full sm:w-auto justify-center inline-flex items-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Rejouer</span>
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
                          Étudier le niveau{' '}
                          {
                            activeDomain.levels[
                              DIFFICULTY_ORDER[
                                DIFFICULTY_ORDER.indexOf(selectedLevel) + 1
                              ]
                            ].label
                          }
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={() => onNavigatePage('domaines')}
                    className="w-full sm:w-auto justify-center inline-flex items-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold rounded-xl bg-sky-50 border border-sky-200 text-sky-900 hover:bg-sky-100 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span>Choisir une autre matière</span>
                  </button>
                </div>
              </div>
            ) : showCelebrationClip ? (
              /* INSTANT FÉLICITATION CLIP THAT PASSES TO NEXT QUESTION */
              <div
                className={`rounded-2xl border p-6 sm:p-10 space-y-6 text-center ${
                  isGirlTurn
                    ? 'bg-pink-50/60 border-pink-200'
                    : 'bg-sky-50/60 border-sky-200'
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
                  {/* Frameless jumping child */}
                  <div className="w-28 h-28 animate-kid-jump">
                    <ResilientImage
                      src={isGirlTurn ? GIRL_PORTRAIT_IMG : BOY_PORTRAIT_IMG}
                      alt={`${currentQuestion.speakerName} saute de joie`}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </div>

                  <div className="space-y-1.5 max-w-lg">
                    <div
                      className={`font-display text-2xl sm:text-3xl font-bold ${
                        isCorrect
                          ? isGirlTurn
                            ? 'text-pink-700'
                            : 'text-sky-700'
                          : 'text-amber-800'
                      }`}
                    >
                      {isCorrect
                        ? 'Félicitations ! Bravo !'
                        : 'Bien essayé ! On continue !'}
                    </div>
                    <p className="text-base font-medium text-slate-700">
                      {isCorrect
                        ? currentQuestion.successMessage
                        : currentQuestion.retryHint}
                    </p>
                  </div>
                </div>

                <div className="max-w-md mx-auto space-y-3">
                  {autoAdvance && (
                    <div className="space-y-1">
                      <div className="text-xs text-slate-600">
                        {currentIndex + 1 >= domainQuestions.length
                          ? 'Préparation du résultat final…'
                          : `La vidéo passe à ${
                              isGirlTurn ? 'Léo (bleu)' : 'Camille (rose)'
                            }…`}
                      </div>
                      <div className="h-2.5 rounded-full bg-white overflow-hidden">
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
                    className="w-full sm:w-auto justify-center inline-flex items-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span>
                      {currentIndex + 1 >= domainQuestions.length
                        ? 'Voir les félicitations finales'
                        : `Passer à ${isGirlTurn ? 'Léo' : 'Camille'}`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* ACTIVE VIDEO QUESTION SLIDE */
              <div
                className={`rounded-2xl border p-6 sm:p-8 ${
                  isGirlTurn
                    ? 'bg-pink-50/40 border-pink-200'
                    : 'bg-sky-50/40 border-sky-200'
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  {/* Girl Host (Camille - Pink, Frameless) */}
                  <div
                    className={`md:col-span-3 flex md:flex-col items-center gap-3 text-center transition-opacity ${
                      isGirlTurn ? 'opacity-100' : 'opacity-40'
                    }`}
                  >
                    <div
                      className={`w-24 h-24 sm:w-28 sm:h-28 shrink-0 ${
                        isGirlTurn ? 'animate-kid-wave' : ''
                      }`}
                    >
                      <ResilientImage
                        src={GIRL_PORTRAIT_IMG}
                        alt="Camille pose sa question"
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </div>
                    <div className="text-left md:text-center">
                      <div className="font-display font-bold text-pink-700">
                        Camille
                      </div>
                      <div className="text-xs font-medium text-pink-900">
                        {isGirlTurn ? 'Pose cette question !' : 'Attend son tour'}
                      </div>
                    </div>
                  </div>

                  {/* Center Question Card */}
                  <div className="md:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold ${
                          isGirlTurn ? 'text-pink-700' : 'text-sky-700'
                        }`}
                      >
                        {currentQuestion.speakerRole} · Question{' '}
                        {currentIndex + 1} sur {domainQuestions.length}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(currentQuestion.question, true)
                        }
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-sky-600" />
                        <span>Réécouter</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <PromptIllustration type={currentQuestion.promptVisual} />
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                        {currentQuestion.question}
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 gap-3 pt-1">
                      {currentQuestion.options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectAnswer(opt.id)}
                          className={`min-h-[64px] flex items-center justify-between gap-4 p-3.5 rounded-2xl border-2 bg-white text-left transition-all active:scale-[0.98] cursor-pointer ${
                            isGirlTurn
                              ? 'border-pink-200 hover:border-pink-400 hover:bg-pink-50/40'
                              : 'border-sky-200 hover:border-sky-400 hover:bg-sky-50/40'
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <OptionVisual option={opt} />
                            <span className="font-display text-lg font-semibold text-slate-900">
                              {opt.label}
                            </span>
                          </div>
                          <CheckCircle2 className="w-5 h-5 text-slate-200 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Boy Host (Léo - Blue, Frameless) */}
                  <div
                    className={`md:col-span-3 flex md:flex-col items-center gap-3 text-center transition-opacity ${
                      !isGirlTurn ? 'opacity-100' : 'opacity-40'
                    }`}
                  >
                    <div
                      className={`w-24 h-24 sm:w-28 sm:h-28 shrink-0 ${
                        !isGirlTurn ? 'animate-kid-wave' : ''
                      }`}
                    >
                      <ResilientImage
                        src={BOY_PORTRAIT_IMG}
                        alt="Léo pose sa question"
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </div>
                    <div className="text-left md:text-center">
                      <div className="font-display font-bold text-sky-700">
                        Léo
                      </div>
                      <div className="text-xs font-medium text-sky-900">
                        {!isGirlTurn ? 'Pose cette question !' : 'Attend son tour'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* PERSONNAGE QUI SAUTE EN BAS À DROITE (SANS CADRE, AU-DESSUS DE LA BARRE ANDROID) */}
          {!quizFinished && (
            <div
              className="fixed bottom-20 right-3 md:bottom-5 md:right-5 z-30 flex items-end gap-2 pointer-events-none select-none"
              aria-live="polite"
            >
              <span
                className={`hidden md:inline-block text-xs font-bold px-3 py-1 rounded-xl ${
                  isGirlTurn
                    ? 'bg-pink-100/95 text-pink-900'
                    : 'bg-sky-100/95 text-sky-900'
                }`}
              >
                {showCelebrationClip
                  ? isCorrect
                    ? `Bravo ! ${currentQuestion.speakerName} saute de joie !`
                    : `${currentQuestion.speakerName} t’encourage !`
                  : `Question de ${currentQuestion.speakerName}`}
              </span>

              <div className="w-16 h-16 md:w-28 md:h-28 animate-kid-jump">
                <ResilientImage
                  src={isGirlTurn ? GIRL_PORTRAIT_IMG : BOY_PORTRAIT_IMG}
                  alt={`${currentQuestion.speakerName} saute en bas à droite de la page`}
                  className="w-full h-full object-contain mix-blend-multiply"
                />
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
