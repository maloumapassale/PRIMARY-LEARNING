import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileUp,
  Home,
  LayoutGrid,
  PlayCircle,
  Save,
  Send,
  Smartphone,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import { DifficultyLevel, DomainId } from '../data/maternelleDomains';
import { getLocalizedDomains } from '../data/maternelleDomainsEn';
import {
  deleteStructuredCourse,
  deployHomework,
  saveStructuredCourse,
} from '../services/classroomService';
import {
  AllGradeLevel,
  ClassroomRecord,
  StructuredCourseRecord,
  StructuredCourseUnit,
} from '../types/education';
import { FlowerBlossom } from './GardenDecor';

interface TeacherCourseStudioViewProps {
  activeClassroom: ClassroomRecord | null;
  savedCourses: StructuredCourseRecord[];
}

const SAMPLE_ANNUAL_WORK = `Trimestre 1 : Compter les petits nombres de 1 à 5 avec des objets et reconnaître le rond et le triangle.
Trimestre 1 : Comparer deux quantités (beaucoup / pas beaucoup) et trier les fleurs roses et bleues par taille.
Trimestre 2 : Dénombrer jusqu'à 10 sur ses doigts et découvrir la droite des nombres.
Trimestre 2 : Premières petites additions concrètes (2 pommes + 3 pommes) avec l'aide des mains.
Trimestre 3 : Lire l'heure pile sur la grande horloge et repérer les formes (carré, rond, triangle) dans la classe.
Trimestre 3 : Résoudre de petites histoires mathématiques du quotidien pour préparer la suite.`;

function simplifyForChildren(rawLine: string, idx: number, total: number): StructuredCourseUnit {
  const cleaned = rawLine.replace(/^[-*•\d.)\s]+/, '').trim();
  let period = `Trimestre ${Math.min(3, Math.floor((idx / Math.max(1, total)) * 3) + 1)}`;
  let body = cleaned;

  const colonIdx = cleaned.indexOf(':');
  if (colonIdx > 2 && colonIdx < 28) {
    const prefix = cleaned.slice(0, colonIdx).trim();
    if (/trimestre|période|mois|semaine|unité|chapitre|term|unit/i.test(prefix)) {
      period = prefix;
      body = cleaned.slice(colonIdx + 1).trim();
    }
  }

  const shortWords = body.split(/\s+/).slice(0, 7).join(' ');
  const title = shortWords.length < body.length ? `${shortWords}…` : shortWords;

  const kidExplanation = body
    .replace(/dénombrer/gi, 'compter doucement')
    .replace(/quantités/gi, 'groupes d’objets')
    .replace(/additions/gi, 'petits calculs pour mettre ensemble')
    .replace(/soustractions/gi, 'petits calculs pour enlever')
    .replace(/comparer/gi, 'regarder ce qui est plus grand ou plus petit');

  const level: DifficultyLevel =
    idx < Math.ceil(total / 3)
      ? 'simple'
      : idx < Math.ceil((2 * total) / 3)
        ? 'intermediaire'
        : 'expert';

  return {
    period,
    title: title.charAt(0).toUpperCase() + title.slice(1),
    kidExplanation: `Expliqué simplement : ${kidExplanation}`,
    level,
  };
}

function encodeUnit(u: StructuredCourseUnit): string {
  return `${u.period} :: ${u.title} :: ${u.kidExplanation} :: ${u.level}`;
}

function decodeUnit(raw: string, idx: number): StructuredCourseUnit {
  const parts = raw.split(' :: ');
  if (parts.length >= 4) {
    const lv = parts[3] as DifficultyLevel;
    return {
      period: parts[0],
      title: parts[1],
      kidExplanation: parts[2],
      level:
        lv === 'intermediaire' || lv === 'expert' ? lv : 'simple',
    };
  }
  return {
    period: `Étape ${idx + 1}`,
    title: raw.slice(0, 60),
    kidExplanation: raw,
    level: 'simple',
  };
}

export function TeacherCourseStudioView({
  activeClassroom,
  savedCourses,
}: TeacherCourseStudioViewProps) {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';
  const domains = getLocalizedDomains(lang);

  const [courseTitle, setCourseTitle] = useState(
    'Programme de l’année · Découverte joyeuse'
  );
  const [domainId, setDomainId] = useState<DomainId>('maths');
  const [gradeLevel, setGradeLevel] = useState<AllGradeLevel>(
    activeClassroom?.gradeLevel ?? 'PS'
  );
  const [rawAnnualWork, setRawAnnualWork] = useState(SAMPLE_ANNUAL_WORK);
  const [units, setUnits] = useState<StructuredCourseUnit[]>(() =>
    SAMPLE_ANNUAL_WORK.split(/\r?\n/)
      .filter(Boolean)
      .map((line, i, arr) => simplifyForChildren(line, i, arr.length))
  );
  const [summaryForKids, setSummaryForKids] = useState(
    'Suis les fleurs étape par étape avec Bolide et Sami pour réussir toute ton année !'
  );
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [previewTab, setPreviewTab] = useState<'etude' | 'quiz'>('etude');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  };

  const speakPreview = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = isEn ? 'en-US' : 'fr-FR';
      utter.rate = 0.94;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech block
    }
  };

  const handleStructureAnnualWork = (textToParse = rawAnnualWork) => {
    const lines = textToParse
      .split(/\r?\n|(?<=[.!?])\s+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 4)
      .slice(0, 10);

    if (lines.length === 0) return;

    const lowerAll = textToParse.toLowerCase();
    if (lowerAll.includes('anglais') || lowerAll.includes('english')) {
      setDomainId('anglais');
    } else if (
      lowerAll.includes('syllabe') ||
      lowerAll.includes('voyelle') ||
      lowerAll.includes('lecture') ||
      lowerAll.includes('français')
    ) {
      setDomainId('francais');
    } else if (
      lowerAll.includes('animal') ||
      lowerAll.includes('météo') ||
      lowerAll.includes('saison')
    ) {
      setDomainId('decouverte');
    }

    const structured = lines.map((line, i, arr) =>
      simplifyForChildren(line, i, arr.length)
    );
    setUnits(structured);
    setActivePreviewIdx(0);
    setPreviewTab('etude');
    showToast(
      isEn
        ? `Syllabus structured into ${structured.length} child-friendly steps!`
        : `Programme structuré en ${structured.length} leçons simples adaptées aux élèves !`
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawAnnualWork(text);
    const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    if (cleanTitle.trim()) {
      setCourseTitle(`Programme : ${cleanTitle.slice(0, 80)}`);
    }
    handleStructureAnnualWork(text);
    e.target.value = '';
  };

  const handleSaveToClassroom = async () => {
    if (!activeClassroom) {
      showToast(
        isEn
          ? 'Create or select your class first in “Grande Liste & Homework”.'
          : 'Créez ou sélectionnez d’abord votre classe dans « Grande Liste & Devoirs ».'
      );
      return;
    }
    setBusy(true);
    try {
      await saveStructuredCourse(activeClassroom, {
        courseTitle,
        gradeLevel,
        domainId,
        summaryForKids,
        units: units.map(encodeUnit),
      });
      showToast(
        isEn
          ? 'Annual course saved to your class workspace!'
          : 'Cours annuel enregistré dans votre environnement de classe !'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeployUnitAsHomework = async (unit: StructuredCourseUnit) => {
    if (!activeClassroom) {
      showToast(
        isEn
          ? 'Create your class first to send homework to parents.'
          : 'Créez d’abord votre classe pour envoyer un devoir aux parents.'
      );
      return;
    }
    setBusy(true);
    try {
      await deployHomework(activeClassroom, {
        title: `${unit.period} : ${unit.title}`.slice(0, 115),
        instructions: unit.kidExplanation,
        domainId,
        level: unit.level,
        dueDateLabel: unit.period,
        importedSourceName: courseTitle,
        targetStudentId: 'ALL',
      });
      showToast(
        isEn
          ? `Lesson “${unit.title}” deployed to linked parents!`
          : `Leçon « ${unit.title} » déployée aux parents connectés !`
      );
    } finally {
      setBusy(false);
    }
  };

  const activeDomain =
    domains.find((d) => d.id === domainId) ?? domains[0];
  const selectedUnit = units[activePreviewIdx] ?? units[0];

  return (
    <div className="space-y-6">
      {toast && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm font-semibold text-emerald-900 dark:text-emerald-200"
        >
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: TEACHER WORKSPACE & ANNUAL WORK STRUCTURER */}
        <div className="xl:col-span-7 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
            <div>
              <div className="text-xs font-bold text-pink-700 dark:text-pink-400">
                {isEn
                  ? 'Teacher Course Workspace'
                  : 'Environnement de travail Enseignant'}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {isEn
                  ? 'Send your annual syllabus to structure it simply'
                  : 'Envoyez votre travail de l’année pour le structurer simplement'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                {isEn
                  ? 'Import your yearly plan (or paste chapters): Passale breaks it into child-friendly steps and previews the Android layout live.'
                  : 'Importez votre programme annuel (ou collez vos chapitres) : Passale le découpe en cours clairs, adaptés aux enfants, et affiche le rendu exact en mode Android juste à côté.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-bold rounded-xl border-2 border-dashed border-sky-300 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200 hover:bg-sky-50 dark:hover:bg-sky-950/60 cursor-pointer">
                <FileUp className="w-4 h-4" />
                <span>
                  {isEn
                    ? 'Import syllabus (.txt, .md, .csv)'
                    : 'Importer mon programme (.txt, .md, .csv)'}
                </span>
                <input
                  type="file"
                  accept=".txt,.md,.csv"
                  onChange={(e) => void handleFileUpload(e)}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setRawAnnualWork(SAMPLE_ANNUAL_WORK);
                  handleStructureAnnualWork(SAMPLE_ANNUAL_WORK);
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>{isEn ? 'Sample syllabus' : 'Programme exemple'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isEn ? 'Annual course title' : 'Nom du cours annuel'}
                </label>
                <input
                  type="text"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isEn ? 'Subject' : 'Matière'}
                </label>
                <select
                  value={domainId}
                  onChange={(e) => setDomainId(e.target.value as DomainId)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isEn ? 'Class level' : 'Niveau de classe'}
                </label>
                <select
                  value={gradeLevel}
                  onChange={(e) =>
                    setGradeLevel(e.target.value as AllGradeLevel)
                  }
                  className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {(
                    [
                      { value: 'PS', label: isEn ? 'Nursery' : 'Petite Section' },
                      { value: 'MS', label: isEn ? 'Pre-K' : 'Moyenne Section' },
                      { value: 'GS', label: isEn ? 'Kindergarten' : 'Grande Section' },
                      { value: 'CP', label: isEn ? 'Grade 1' : 'CP' },
                      { value: 'CE1', label: isEn ? 'Grade 2' : 'CE1' },
                      { value: 'CE2', label: isEn ? 'Grade 3' : 'CE2' },
                      { value: 'CM1', label: isEn ? 'Grade 4' : 'CM1' },
                      { value: 'CM2', label: isEn ? 'Grade 5' : 'CM2' },
                    ] as const
                  ).map((lv) => (
                    <option key={lv.value} value={lv.value}>
                      {lv.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isEn
                    ? 'Simple welcome note for children'
                    : 'Mot d’accueil simple pour les élèves'}
                </label>
                <input
                  type="text"
                  value={summaryForKids}
                  onChange={(e) => setSummaryForKids(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isEn
                  ? 'Your annual work (1 line per topic or term)'
                  : 'Votre travail de l’année (1 ligne par notion ou trimestre)'}
              </label>
              <textarea
                rows={5}
                value={rawAnnualWork}
                onChange={(e) => setRawAnnualWork(e.target.value)}
                placeholder={
                  isEn
                    ? 'Paste your annual objectives or chapters here...'
                    : 'Collez ici les objectifs ou chapitres de votre année...'
                }
                className="w-full p-3 text-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => handleStructureAnnualWork()}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-2xl bg-slate-900 dark:bg-sky-600 text-white active:scale-[0.98] transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>
                  {isEn
                    ? 'Structure into simple course'
                    : 'Structurer en cours simple'}
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveToClassroom()}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white active:scale-[0.98] transition-all cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isEn ? 'Save to my class' : 'Enregistrer dans ma classe'}
                </span>
              </button>
            </div>
          </div>

          {savedCourses.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-3">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                {isEn
                  ? `Saved courses in workspace (${savedCourses.length})`
                  : `Cours enregistrés dans votre environnement (${savedCourses.length})`}
              </h3>
              <div className="space-y-2.5">
                {savedCourses.map((crs) => (
                  <div
                    key={crs.id}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCourseTitle(crs.courseTitle);
                        setDomainId(crs.domainId);
                        setGradeLevel(crs.gradeLevel);
                        setSummaryForKids(crs.summaryForKids);
                        setUnits(crs.units.map(decodeUnit));
                        setActivePreviewIdx(0);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-sky-700 dark:text-sky-400">
                        {crs.gradeLevel} · {crs.domainId.toUpperCase()} ·{' '}
                        {crs.units.length} {isEn ? 'steps' : 'étapes'}
                      </div>
                      <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                        {crs.courseTitle}
                      </div>
                    </button>
                    {activeClassroom && (
                      <button
                        type="button"
                        onClick={() =>
                          void deleteStructuredCourse(activeClassroom.id, crs.id)
                        }
                        aria-label={`Delete ${crs.courseTitle}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: LIVE ANDROID PREVIEW */}
        <div className="xl:col-span-5 flex flex-col items-center space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
            <Smartphone className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>
              {isEn
                ? 'Live Android mobile preview for pupils'
                : 'Aperçu réel en mode Android pour l’élève'}
            </span>
          </div>

          <div className="w-full max-w-[375px] rounded-[2.25rem] border-[8px] border-slate-900 dark:border-slate-700 bg-gradient-to-br from-pink-50 via-white to-sky-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 overflow-hidden shadow-xl flex flex-col">
            <div className="h-12 px-3 bg-white/95 dark:bg-slate-900/95 border-b border-pink-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ArrowLeft className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
                <span className="w-5 h-5 rounded dark:bg-white/95 dark:p-0.5 flex items-center justify-center shrink-0">
                  <img
                    src="/assets/aistudio/Capture_d__cran_2026-12-10_122106_67da315e.png"
                    alt="Passale"
                    className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal"
                  />
                </span>
                <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  Passale · {gradeLevel}
                </span>
              </div>
              <span className="text-[11px] font-bold text-pink-700 dark:text-pink-400 shrink-0">
                {activeDomain.title}
              </span>
            </div>

            <div className="p-3.5 space-y-3.5 max-h-[560px] overflow-y-auto">
              <div className="relative rounded-2xl overflow-hidden border border-pink-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <img
                  src={activeDomain.imageUrl}
                  alt={activeDomain.title}
                  className="w-full h-28 object-cover"
                />
                <div className="absolute top-2 left-2">
                  <FlowerBlossom variant="pink" className="w-6 h-6" />
                </div>
                <div className="absolute top-2 right-2">
                  <FlowerBlossom variant="blue" className="w-6 h-6" />
                </div>
                <div className="p-3">
                  <div className="text-[11px] font-bold text-pink-700 dark:text-pink-400">
                    {isEn ? 'Adapted lesson' : 'Cours adapté'} · {gradeLevel}
                  </div>
                  <div className="font-display text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {courseTitle}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {summaryForKids}
                  </p>
                </div>
              </div>

              {previewTab === 'etude' ? (
                <>
                  <div className="space-y-2">
                    {units.map((u, idx) => {
                      const isPink = idx % 2 === 0;
                      const isActive = activePreviewIdx === idx;
                      return (
                        <button
                          key={`${u.title}-${idx}`}
                          type="button"
                          onClick={() => {
                            setActivePreviewIdx(idx);
                            speakPreview(`${u.title}. ${u.kidExplanation}`);
                          }}
                          className={`w-full min-h-[60px] p-3 rounded-2xl border-2 text-left transition-all active:scale-[0.98] flex items-start gap-2.5 cursor-pointer ${
                            isActive
                              ? isPink
                                ? 'bg-pink-50 dark:bg-pink-950/50 border-pink-400 dark:border-pink-600'
                                : 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-600'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-xl text-xs font-bold text-white flex items-center justify-center shrink-0 mt-0.5 ${
                              isPink ? 'bg-pink-600' : 'bg-sky-600'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                              {u.period} ·{' '}
                              {u.level === 'simple'
                                ? isEn
                                  ? 'Easy'
                                  : 'Simple'
                                : u.level === 'intermediaire'
                                  ? isEn
                                    ? 'Intermediate'
                                    : 'Intermédiaire'
                                  : 'Expert'}
                            </div>
                            <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                              {u.title}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                              {u.kidExplanation}
                            </div>
                          </div>
                          <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-1" />
                        </button>
                      );
                    })}
                  </div>

                  {selectedUnit && (
                    <div className="space-y-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPreviewTab('quiz')}
                        className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>
                          {isEn
                            ? 'Test Android Quiz screen'
                            : 'Tester l’écran Quiz Android'}
                        </span>
                      </button>

                      {activeClassroom && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleDeployUnitAsHomework(selectedUnit)
                          }
                          className="w-full min-h-[44px] rounded-2xl border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {isEn
                              ? `Send step ${activePreviewIdx + 1} as homework`
                              : `Envoyer l’étape ${activePreviewIdx + 1} en devoir`}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-white dark:bg-slate-900 border-2 border-pink-200 dark:border-pink-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-pink-700 dark:text-pink-400">
                    <span>
                      {isEn ? 'Bolide Question 1' : 'Question 1 de Bolide'} ·{' '}
                      {selectedUnit?.period}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewTab('etude')}
                      className="text-sky-700 dark:text-sky-400 underline cursor-pointer"
                    >
                      {isEn ? 'Back to lesson' : 'Retour cours'}
                    </button>
                  </div>
                  <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isEn
                      ? `Did you understand: “${selectedUnit?.title}”?`
                      : `As-tu bien compris : « ${selectedUnit?.title} » ?`}
                  </div>
                  <div className="space-y-2">
                    {(isEn
                      ? [
                          'Yes, I understood the simple example!',
                          'I want to listen again with Sami',
                        ]
                      : [
                          'Oui, j’ai compris l’exemple simple !',
                          'Je veux réécouter avec Sami',
                        ]
                    ).map((opt, i) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          speakPreview(
                            isEn
                              ? 'Great job! You are learning fast!'
                              : 'Bravo ! Tu progresses vite !'
                          )
                        }
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-pink-200 dark:border-pink-900 bg-pink-50/40 dark:bg-pink-950/30 text-left text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center justify-between cursor-pointer"
                      >
                        <span>
                          {i === 0 ? '★ ' : ''}
                          {opt}
                        </span>
                        <CheckCircle2 className="w-4 h-4 text-pink-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="h-14 bg-white dark:bg-slate-900 border-t border-pink-200 dark:border-slate-800 grid grid-cols-4 items-center px-1">
              {[
                { label: isEn ? 'Home' : 'Accueil', icon: Home, active: false },
                {
                  label: isEn ? 'Subjects' : 'Matières',
                  icon: LayoutGrid,
                  active: false,
                },
                {
                  label: isEn ? 'Study' : 'Étudier',
                  icon: BookOpen,
                  active: previewTab === 'etude',
                },
                {
                  label: 'Quiz',
                  icon: PlayCircle,
                  active: previewTab === 'quiz',
                },
              ].map((nav, idx) => {
                const Icon = nav.icon;
                const isPink = idx % 2 === 0;
                return (
                  <button
                    key={nav.label}
                    type="button"
                    onClick={() =>
                      setPreviewTab(nav.label === 'Quiz' ? 'quiz' : 'etude')
                    }
                    className="flex flex-col items-center justify-center cursor-pointer"
                  >
                    <span
                      className={`w-10 h-5 rounded-full flex items-center justify-center ${
                        nav.active
                          ? isPink
                            ? 'bg-pink-100 dark:bg-pink-950/70 text-pink-700 dark:text-pink-300'
                            : 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                          : 'text-slate-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 mt-0.5">
                      {nav.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
