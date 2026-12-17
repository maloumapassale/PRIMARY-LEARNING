import {
  Check,
  Copy,
  Download,
  FileUp,
  GraduationCap,
  LogIn,
  LogOut,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { User } from 'firebase/auth';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import {
  DIFFICULTY_ORDER,
  DifficultyLevel,
  DomainId,
} from '../data/maternelleDomains';
import { getLocalizedDomains } from '../data/maternelleDomainsEn';
import {
  archiveHomework,
  createClassroom,
  deleteStudentFromClassroom,
  deployHomework,
  importStudentsToClassroom,
} from '../services/classroomService';
import {
  AllGradeLevel,
  ClassroomRecord,
  ClassStudentRecord,
  GradeLevel,
  HomeworkAssignmentRecord,
  HomeworkSubmissionRecord,
  MasteryStatus,
  StudentRecord,
  StructuredCourseRecord,
} from '../types/education';
import { StudentsTrackerView } from './StudentsTrackerView';
import { TeacherCourseStudioView } from './TeacherCourseStudioView';

const ALL_LEVELS: AllGradeLevel[] = [
  'PS',
  'MS',
  'GS',
  'CP',
  'CE1',
  'CE2',
  'CM1',
  'CM2',
];

const LEVEL_LABELS_FR: Record<AllGradeLevel, string> = {
  PS: 'Petite Section',
  MS: 'Moyenne Section',
  GS: 'Grande Section',
  CP: 'CP',
  CE1: 'CE1',
  CE2: 'CE2',
  CM1: 'CM1',
  CM2: 'CM2',
};

const LEVEL_LABELS_EN: Record<AllGradeLevel, string> = {
  PS: 'Nursery',
  MS: 'Pre-K',
  GS: 'Kindergarten',
  CP: 'Grade 1',
  CE1: 'Grade 2',
  CE2: 'Grade 3',
  CM1: 'Grade 4',
  CM2: 'Grade 5',
};

interface TeacherClassHubViewProps {
  user: User | null;
  authLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  allClassrooms: ClassroomRecord[];
  activeClassroom: ClassroomRecord | null;
  onSelectClassroomId: (id: string) => void;
  classStudents: ClassStudentRecord[];
  classHomeworks: HomeworkAssignmentRecord[];
  classSubmissions: HomeworkSubmissionRecord[];
  savedCourses: StructuredCourseRecord[];
  localStudents: StudentRecord[];
  onUpdateLocalStatus: (
    studentId: string,
    field: 'lecture' | 'calcul' | 'ecriture' | 'autonomie',
    next: MasteryStatus
  ) => void;
  onUpdateLocalNote: (studentId: string, note: string) => void;
  onAddLocalStudent: (name: string, level: GradeLevel) => void;
  onDeleteLocalStudent: (studentId: string) => void;
  onResetLocalStudents: () => void;
}

export function TeacherClassHubView({
  user,
  authLoading,
  onSignIn,
  onSignOut,
  allClassrooms,
  activeClassroom,
  onSelectClassroomId,
  classStudents,
  classHomeworks,
  classSubmissions,
  savedCourses,
  localStudents,
  onUpdateLocalStatus,
  onUpdateLocalNote,
  onAddLocalStudent,
  onDeleteLocalStudent,
  onResetLocalStudents,
}: TeacherClassHubViewProps) {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';
  const domains = getLocalizedDomains(lang);
  const LEVEL_LABELS = isEn ? LEVEL_LABELS_EN : LEVEL_LABELS_FR;

  const [subTab, setSubTab] = useState<
    'classe' | 'cours' | 'enseignants' | 'competences'
  >('classe');
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [teacherNameInput, setTeacherNameInput] = useState(
    user?.displayName || ''
  );
  const [classNameInput, setClassNameInput] = useState(
    'Maternelle · Classe des Fleurs'
  );
  const [schoolNameInput, setSchoolNameInput] = useState('École Passale');
  const [gradeLevelInput, setGradeLevelInput] = useState<AllGradeLevel>('PS');
  const [classCodeInput, setClassCodeInput] = useState('PASSALE1');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Single student & batch import state
  const [newFirst, setNewFirst] = useState('');
  const [newLast, setNewLast] = useState('');
  const [newLevel, setNewLevel] = useState<AllGradeLevel>('PS');
  const [showImportRoster, setShowImportRoster] = useState(false);
  const [rosterPasteText, setRosterPasteText] = useState('');
  const [copiedRoster, setCopiedRoster] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Homework deploy state
  const [hwTitle, setHwTitle] = useState('');
  const [hwInstructions, setHwInstructions] = useState(
    'Écoute les cartes avec Bolide et Sami, puis termine le quiz des 5 questions à la maison.'
  );
  const [hwDomain, setHwDomain] = useState<DomainId>('maths');
  const [hwLevel, setHwLevel] = useState<DifficultyLevel>('simple');
  const [hwDueLabel, setHwDueLabel] = useState('Pour jeudi');
  const [hwTargetStudentId, setHwTargetStudentId] = useState('ALL');
  const [hwImportedSource, setHwImportedSource] = useState('Direct');

  // Teachers table search
  const [directorySearch, setDirectorySearch] = useState('');

  const myClassrooms = user
    ? allClassrooms.filter((c) => c.teacherUid === user.uid)
    : [];

  const showFeedback = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusyAction('create-class');
    try {
      const created = await createClassroom(user.uid, {
        teacherName: teacherNameInput || user.displayName || 'Teacher',
        className: classNameInput || 'My Class',
        schoolName: schoolNameInput || 'Passale School',
        gradeLevel: gradeLevelInput,
        classCode: classCodeInput || 'PASSALE1',
      });
      onSelectClassroomId(created.id);
      setShowCreateClass(false);
      showFeedback(
        isEn
          ? `Class “${created.className}” created (Code: ${created.classCode}).`
          : `Classe « ${created.className} » créée (Code : ${created.classCode}).`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const parseRosterLines = (
    rawText: string
  ): { firstName: string; lastName: string; level: AllGradeLevel }[] => {
    return rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.toLowerCase().startsWith('prenom'))
      .map((line) => {
        const parts = line.split(/[;,\t]+/).map((p) => p.trim());
        const namePart = parts[0] || '';
        const nameTokens = namePart.split(/\s+/);
        const firstName = nameTokens[0] || '';
        const lastName =
          parts.length >= 3
            ? parts[1]
            : nameTokens.slice(1).join(' ');
        const rawLevel = (parts[parts.length - 1] || '').toUpperCase();
        const level = ALL_LEVELS.includes(rawLevel as AllGradeLevel)
          ? (rawLevel as AllGradeLevel)
          : activeClassroom?.gradeLevel || 'PS';
        return { firstName, lastName, level };
      })
      .filter((item) => item.firstName.length > 0);
  };

  const handleAddSingleStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClassroom || !newFirst.trim()) return;
    setBusyAction('add-student');
    try {
      await importStudentsToClassroom(activeClassroom, [
        {
          firstName: newFirst.trim(),
          lastName: newLast.trim(),
          level: newLevel,
        },
      ]);
      setNewFirst('');
      setNewLast('');
      showFeedback(
        isEn
          ? 'Pupil added to the class Grande Liste.'
          : 'Élève ajouté dans la grande liste de la classe.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleBatchImportStudents = async () => {
    if (!activeClassroom) return;
    const parsed = parseRosterLines(rosterPasteText);
    if (parsed.length === 0) return;
    setBusyAction('import-roster');
    try {
      const count = await importStudentsToClassroom(activeClassroom, parsed);
      setRosterPasteText('');
      setShowImportRoster(false);
      showFeedback(
        isEn
          ? `${count} pupil(s) imported into the Grande Liste.`
          : `${count} élève(s) importé(s) dans la grande liste.`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleLoadSampleRoster = async () => {
    if (!activeClassroom) return;
    setBusyAction('sample-roster');
    try {
      const lv = activeClassroom.gradeLevel;
      const count = await importStudentsToClassroom(activeClassroom, [
        { firstName: 'Maya', lastName: 'Dupont', level: lv },
        { firstName: 'Noah', lastName: 'Martin', level: lv },
        { firstName: 'Lina', lastName: 'Bernard', level: lv },
        { firstName: 'Adam', lastName: 'Petit', level: lv },
        { firstName: 'Chloé', lastName: 'Robert', level: lv },
      ]);
      showFeedback(
        isEn
          ? `${count} sample pupils added to your Grande Liste.`
          : `${count} élèves ajoutés à votre grande liste.`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRosterFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRosterPasteText(text);
    setShowImportRoster(true);
    e.target.value = '';
  };

  const handleDownloadClassSheet = () => {
    if (!activeClassroom) return;
    const header =
      'FirstName;LastName;Level;LinkedParent;LastHomework;LatestScore(/5);TotalPoints\n';
    const rows = classStudents
      .map(
        (s) =>
          `${s.firstName};${s.lastName};${s.level};${s.parentLabel};${
            s.lastHomeworkTitle || 'None'
          };${s.latestScore >= 0 ? s.latestScore : '-'};${s.totalPoints}`
      )
      .join('\n');
    const blob = new Blob([header + rows], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `class_sheet_${activeClassroom.classCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyClassSheet = async () => {
    if (!activeClassroom) return;
    const lines = [
      `PASSALE — ${activeClassroom.className} (${activeClassroom.schoolName})`,
      `${isEn ? 'Teacher' : 'Enseignant'}: ${activeClassroom.teacherName} · ${isEn ? 'Class Code' : 'Code classe'}: ${activeClassroom.classCode}`,
      '',
      ...classStudents.map(
        (s, idx) =>
          `${idx + 1}. ${s.fullName} (${s.level}) — ${
            s.latestScore >= 0 ? `${s.latestScore}/5` : isEn ? 'Pending' : 'En attente'
          } · ${s.totalPoints} pts`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedRoster(true);
      window.setTimeout(() => setCopiedRoster(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleHomeworkFileImport = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    const cleanedLines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const fileBaseName = file.name.replace(/\.[^.]+$/, '');
    let parsedTitle = fileBaseName;
    let parsedInstructions = cleanedLines.join(' ').slice(0, 480);

    if (file.name.toLowerCase().endsWith('.json')) {
      try {
        const obj = JSON.parse(raw) as {
          title?: string;
          instructions?: string;
          domainId?: DomainId;
          level?: DifficultyLevel;
          dueDateLabel?: string;
        };
        if (obj.title) parsedTitle = obj.title;
        if (obj.instructions) parsedInstructions = obj.instructions;
        if (obj.domainId) setHwDomain(obj.domainId);
        if (obj.level) setHwLevel(obj.level);
        if (obj.dueDateLabel) setHwDueLabel(obj.dueDateLabel);
      } catch {
        // Fallback to raw text
      }
    } else if (cleanedLines.length >= 2) {
      parsedTitle = cleanedLines[0].replace(/^#+\s*/, '').slice(0, 120);
      parsedInstructions = cleanedLines.slice(1).join(' ').slice(0, 480);
    }

    const lowerAll = (parsedTitle + ' ' + parsedInstructions).toLowerCase();
    if (lowerAll.includes('anglais') || lowerAll.includes('english')) {
      setHwDomain('anglais');
    } else if (
      lowerAll.includes('français') ||
      lowerAll.includes('francais') ||
      lowerAll.includes('lecture') ||
      lowerAll.includes('syllabe')
    ) {
      setHwDomain('francais');
    } else if (
      lowerAll.includes('découverte') ||
      lowerAll.includes('animaux') ||
      lowerAll.includes('météo')
    ) {
      setHwDomain('decouverte');
    }

    setHwTitle(parsedTitle.slice(0, 120));
    setHwInstructions(
      parsedInstructions ||
        (isEn
          ? 'Listen to the cards with Bolide and Sami, then complete the 5-question quiz.'
          : 'Lis la fiche de devoir puis réponds aux 5 questions avec Bolide et Sami.')
    );
    setHwImportedSource(file.name);
    showFeedback(
      isEn
        ? `Homework imported from “${file.name}”!`
        : `Devoir importé depuis « ${file.name} » !`
    );
    e.target.value = '';
  };

  const handleDeployHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClassroom || !hwTitle.trim()) return;
    setBusyAction('deploy-hw');
    try {
      await deployHomework(activeClassroom, {
        title: hwTitle.trim(),
        instructions: hwInstructions.trim(),
        domainId: hwDomain,
        level: hwLevel,
        dueDateLabel: hwDueLabel.trim() || (isEn ? 'This week' : 'Pour cette semaine'),
        importedSourceName: hwImportedSource,
        targetStudentId: hwTargetStudentId,
      });
      setHwTitle('');
      setHwImportedSource('Direct');
      showFeedback(
        isEn
          ? 'Homework deployed! Connected parents in this class will receive a live alert.'
          : 'Devoir déployé ! Tous les parents connectés de la classe reçoivent l’alerte en direct.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const filteredDirectory = allClassrooms.filter((c) => {
    const q = directorySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.teacherName.toLowerCase().includes(q) ||
      c.className.toLowerCase().includes(q) ||
      c.schoolName.toLowerCase().includes(q) ||
      c.classCode.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
            {isEn
              ? 'Classroom Space, Grande Liste & Homework'
              : 'Espace Classe, Grande Liste & Devoirs'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {isEn
              ? 'Manage your student roster, deploy homework home, and track scores live.'
              : 'Gérez votre liste d’élèves, déployez des devoirs à la maison et suivez les points en direct.'}
          </p>
        </div>

        {user && (
          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {user.displayName || user.email}
            </span>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isEn ? 'Sign out' : 'Déconnexion'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 dark:bg-slate-800 rounded-2xl w-full sm:w-fit">
        <button
          type="button"
          onClick={() => setSubTab('classe')}
          className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            subTab === 'classe'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {isEn ? 'Grande Liste & Homework' : 'Grande Liste & Devoirs'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('cours')}
          className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            subTab === 'cours'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {isEn
            ? 'My Annual Course · Android'
            : 'Mon Cours Annuel · Android'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('enseignants')}
          className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            subTab === 'enseignants'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {isEn ? 'Teachers Directory' : 'Tableau des Enseignants'} (
          {allClassrooms.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('competences')}
          className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            subTab === 'competences'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {isEn ? 'Grades 1–5 Skills' : 'Suivi CP–CM2'}
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm font-semibold text-emerald-900 dark:text-emerald-200"
        >
          {statusMessage}
        </div>
      )}

      {subTab === 'cours' ? (
        <TeacherCourseStudioView
          activeClassroom={activeClassroom}
          savedCourses={savedCourses}
        />
      ) : subTab === 'competences' ? (
        <StudentsTrackerView
          students={localStudents}
          onUpdateStatus={onUpdateLocalStatus}
          onUpdateNote={onUpdateLocalNote}
          onAddStudent={onAddLocalStudent}
          onDeleteStudent={onDeleteLocalStudent}
          onResetStudents={onResetLocalStudents}
        />
      ) : !user ? (
        <div className="bg-white dark:bg-slate-900 border-2 border-sky-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 text-center space-y-4 max-w-xl mx-auto">
          <GraduationCap className="w-12 h-12 text-sky-600 dark:text-sky-400 mx-auto" />
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            {isEn
              ? 'Sign in with your Teacher account'
              : 'Connectez votre compte Enseignant'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {isEn
              ? 'Sign in with Google to create your classroom, appear in the teachers directory, import your pupil sheet, and deploy homework to parents.'
              : 'Connectez-vous avec Google pour créer votre classe, apparaître dans le tableau des enseignants, importer la fiche de vos élèves et déployer des devoirs vers les parents.'}
          </p>
          <button
            type="button"
            disabled={authLoading}
            onClick={() => void onSignIn()}
            className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-bold rounded-2xl bg-gradient-to-r from-sky-600 to-pink-600 text-white active:scale-[0.98] transition-all cursor-pointer"
          >
            <LogIn className="w-5 h-5" />
            <span>
              {isEn
                ? 'Sign in with Google (Teacher)'
                : 'Se connecter avec Google (Enseignant)'}
            </span>
          </button>
        </div>
      ) : subTab === 'enseignants' ? (
        /* TEACHERS DIRECTORY */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                {isEn
                  ? 'Directory of all Teachers & Classrooms'
                  : 'Tableau de tous les enseignants et classes'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {isEn
                  ? 'Parents can look up their teacher and class code in this table.'
                  : 'Les parents peuvent retrouver leur enseignant et son code classe dans ce tableau.'}
              </p>
            </div>
            <input
              type="text"
              value={directorySearch}
              onChange={(e) => setDirectorySearch(e.target.value)}
              placeholder={
                isEn
                  ? 'Search teacher, school, code...'
                  : 'Rechercher enseignant, école, code...'
              }
              className="min-h-[44px] px-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 w-full sm:w-72"
            />
          </div>

          {filteredDirectory.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {isEn
                ? 'No classroom registered yet. Create yours in “Grande Liste & Homework”.'
                : 'Aucune classe enregistrée pour le moment. Créez la vôtre dans l’onglet « Grande Liste & Devoirs ».'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-3">
                      {isEn ? 'Teacher' : 'Enseignant'}
                    </th>
                    <th className="py-3 px-3">{isEn ? 'Class' : 'Classe'}</th>
                    <th className="py-3 px-3">{isEn ? 'School' : 'École'}</th>
                    <th className="py-3 px-3">{isEn ? 'Level' : 'Niveau'}</th>
                    <th className="py-3 px-3">
                      {isEn ? 'Class Code' : 'Code Classe'}
                    </th>
                    <th className="py-3 px-3 text-right">
                      {isEn ? 'Pupils' : 'Élèves'}
                    </th>
                    <th className="py-3 px-3 text-right">
                      {isEn ? 'Homework' : 'Devoirs'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredDirectory.map((cls) => (
                    <tr
                      key={cls.id}
                      className="hover:bg-sky-50/40 dark:hover:bg-slate-800/60"
                    >
                      <td className="py-3.5 px-3 font-semibold text-slate-900 dark:text-slate-100">
                        {cls.teacherName}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 dark:text-slate-300">
                        {cls.className}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 dark:text-slate-400">
                        {cls.schoolName}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-sky-700 dark:text-sky-400">
                        {LEVEL_LABELS[cls.gradeLevel] ?? cls.gradeLevel}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-mono-tabular font-bold text-pink-700 dark:text-pink-300 bg-pink-50 dark:bg-pink-950/60 px-2.5 py-1 rounded-lg border border-pink-200 dark:border-pink-800">
                          {cls.classCode}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-tabular font-semibold">
                        {cls.studentCount}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-tabular font-semibold">
                        {cls.homeworkCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* GRANDE LISTE + HOMEWORK DEPLOYMENT */
        <div className="space-y-4 sm:space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 space-y-3.5 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  {isEn ? 'My active class' : 'Ma classe active'}
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                  {activeClassroom
                    ? `${activeClassroom.className} (${
                        LEVEL_LABELS[activeClassroom.gradeLevel] ??
                        activeClassroom.gradeLevel
                      })`
                    : isEn
                      ? 'Create your first classroom'
                      : 'Créer votre première classe'}
                </h2>
                {activeClassroom && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {activeClassroom.schoolName} ·{' '}
                    {isEn ? 'Teacher' : 'Enseignant'} :{' '}
                    {activeClassroom.teacherName}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {myClassrooms.length > 1 && (
                  <select
                    value={activeClassroom?.id ?? ''}
                    onChange={(e) => onSelectClassroomId(e.target.value)}
                    aria-label={isEn ? 'Select a class' : 'Choisir une classe'}
                    className="min-h-[44px] px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {myClassrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.className} ({c.classCode})
                      </option>
                    ))}
                  </select>
                )}

                {activeClassroom && (
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        activeClassroom.classCode
                      );
                      setCopiedCode(true);
                      window.setTimeout(() => setCopiedCode(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-bold rounded-xl bg-pink-50 dark:bg-pink-950/50 border border-pink-200 dark:border-pink-800 text-pink-800 dark:text-pink-300 active:scale-[0.98] cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>
                          {isEn ? 'Copied:' : 'Code copié :'}{' '}
                          {activeClassroom.classCode}
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>
                          {isEn ? 'Parent code:' : 'Code parents :'}{' '}
                          {activeClassroom.classCode}
                        </span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowCreateClass((s) => !s)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-sky-600 text-white active:scale-[0.98] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isEn ? 'New class' : 'Nouvelle classe'}</span>
                </button>
              </div>
            </div>

            {(showCreateClass || !activeClassroom) && (
              <form
                onSubmit={handleCreateClassroom}
                className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
              >
                <input
                  type="text"
                  required
                  value={teacherNameInput}
                  onChange={(e) => setTeacherNameInput(e.target.value)}
                  placeholder={
                    isEn ? 'Your name (e.g. Ms. Diallo)' : 'Votre nom (ex. Mme Diallo)'
                  }
                  className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  required
                  value={classNameInput}
                  onChange={(e) => setClassNameInput(e.target.value)}
                  placeholder={isEn ? 'Class name' : 'Nom de la classe'}
                  className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  required
                  value={schoolNameInput}
                  onChange={(e) => setSchoolNameInput(e.target.value)}
                  placeholder={isEn ? 'School name' : "Nom de l'école"}
                  className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <select
                  value={gradeLevelInput}
                  onChange={(e) =>
                    setGradeLevelInput(e.target.value as AllGradeLevel)
                  }
                  className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {ALL_LEVELS.map((lv) => (
                    <option key={lv} value={lv}>
                      {LEVEL_LABELS[lv]}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={classCodeInput}
                    onChange={(e) =>
                      setClassCodeInput(e.target.value.toUpperCase())
                    }
                    placeholder="Code (PASSALE1)"
                    className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 w-full font-mono-tabular uppercase"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === 'create-class'}
                    className="min-h-[44px] px-4 py-2 text-xs font-bold rounded-xl bg-sky-600 text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isEn ? 'Create' : 'Créer'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {activeClassroom && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-start">
              {/* LEFT: GRANDE LISTE */}
              <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 space-y-4 sm:space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Users className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                      <span>
                        {isEn
                          ? `Class Grande Liste (${classStudents.length})`
                          : `La Grande Liste des Élèves (${classStudents.length})`}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {isEn
                        ? 'Scores update automatically here as soon as a pupil completes homework at home.'
                        : 'Les points s’affichent ici dès qu’un enfant termine son devoir à la maison.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadClassSheet}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 active:scale-[0.98] cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{isEn ? 'Export CSV' : 'Envoyer / CSV'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyClassSheet()}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-pink-200 dark:border-pink-800 bg-pink-50 dark:bg-pink-950/60 text-pink-900 dark:text-pink-200 active:scale-[0.98] cursor-pointer"
                    >
                      {copiedRoster ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>
                        {copiedRoster
                          ? isEn
                            ? 'Copied!'
                            : 'Fiche copiée !'
                          : isEn
                            ? 'Copy sheet'
                            : 'Copier fiche'}
                      </span>
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={handleAddSingleStudent}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-slate-50 dark:bg-slate-800/70 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700"
                >
                  <input
                    type="text"
                    required
                    value={newFirst}
                    onChange={(e) => setNewFirst(e.target.value)}
                    placeholder={isEn ? 'First name' : "Prénom de l'élève"}
                    className="sm:col-span-4 min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={newLast}
                    onChange={(e) => setNewLast(e.target.value)}
                    placeholder={isEn ? 'Last name' : 'Nom de famille'}
                    className="sm:col-span-4 min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                  <select
                    value={newLevel}
                    onChange={(e) =>
                      setNewLevel(e.target.value as AllGradeLevel)
                    }
                    className="sm:col-span-2 min-h-[44px] px-2.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {ALL_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {LEVEL_LABELS[lv]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={busyAction === 'add-student'}
                    className="sm:col-span-2 min-h-[44px] px-3 py-2 text-xs font-bold rounded-xl bg-slate-900 dark:bg-sky-600 text-white active:scale-[0.98] cursor-pointer"
                  >
                    {isEn ? 'Add' : 'Ajouter'}
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
                    <Upload className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>
                      {isEn
                        ? 'Import roster (.csv / .txt)'
                        : 'Importer fiche élèves (.csv / .txt)'}
                    </span>
                    <input
                      type="file"
                      accept=".csv,.txt"
                      onChange={(e) => void handleRosterFileUpload(e)}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowImportRoster((s) => !s)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isEn ? 'Paste a list' : 'Coller une liste'}</span>
                  </button>

                  {classStudents.length === 0 && (
                    <button
                      type="button"
                      disabled={busyAction === 'sample-roster'}
                      onClick={() => void handleLoadSampleRoster()}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {isEn
                          ? 'Load 5 sample pupils'
                          : 'Charger 5 élèves exemple'}
                      </span>
                    </button>
                  )}
                </div>

                {showImportRoster && (
                  <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-3">
                    <div className="text-xs font-semibold text-sky-900 dark:text-sky-200">
                      {isEn
                        ? 'Paste pupils (1 per line, e.g.: Maya Dupont, PS)'
                        : 'Collez vos élèves (1 par ligne, ex. : Maya Dupont, PS)'}
                    </div>
                    <textarea
                      rows={4}
                      value={rosterPasteText}
                      onChange={(e) => setRosterPasteText(e.target.value)}
                      placeholder={'Maya Dupont, PS\nNoah Martin, PS\nLina Bernard, MS'}
                      className="w-full p-3 text-sm rounded-xl border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowImportRoster(false)}
                        className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 cursor-pointer"
                      >
                        {isEn ? 'Cancel' : 'Annuler'}
                      </button>
                      <button
                        type="button"
                        disabled={busyAction === 'import-roster'}
                        onClick={() => void handleBatchImportStudents()}
                        className="min-h-[44px] px-4 py-2 text-xs font-bold rounded-xl bg-sky-600 text-white cursor-pointer"
                      >
                        {isEn
                          ? 'Import to Grande Liste'
                          : 'Importer dans la grande liste'}
                      </button>
                    </div>
                  </div>
                )}

                {classStudents.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                    {isEn
                      ? 'Your Grande Liste is empty. Add or import your student roster above so parents can connect.'
                      : 'Votre grande liste est vide. Ajoutez ou importez votre fiche d’élèves ci-dessus pour que les parents puissent se connecter.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[580px]">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          <th className="py-3 px-2.5">
                            {isEn ? 'Pupil' : 'Élève'}
                          </th>
                          <th className="py-3 px-2.5">Parent</th>
                          <th className="py-3 px-2.5">
                            {isEn ? 'Last homework' : 'Dernier devoir'}
                          </th>
                          <th className="py-3 px-2.5 text-right">
                            {isEn ? 'Score' : 'Note'}
                          </th>
                          <th className="py-3 px-2.5 text-right">Total</th>
                          <th className="py-3 px-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                        {classStudents.map((stu) => (
                          <tr
                            key={stu.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                          >
                            <td className="py-3 px-2.5">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">
                                {stu.fullName}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {LEVEL_LABELS[stu.level] ?? stu.level}
                              </div>
                            </td>
                            <td className="py-3 px-2.5 text-xs">
                              <span
                                className={
                                  stu.parentUid
                                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-500 dark:text-slate-400'
                                }
                              >
                                {stu.parentUid
                                  ? stu.parentLabel
                                  : isEn
                                    ? 'Pending'
                                    : 'En attente'}
                              </span>
                            </td>
                            <td className="py-3 px-2.5 text-xs text-slate-600 dark:text-slate-400">
                              {stu.lastHomeworkTitle || '—'}
                            </td>
                            <td className="py-3 px-2.5 text-right font-mono-tabular font-bold">
                              {stu.latestScore >= 0 ? (
                                <span className="text-pink-700 dark:text-pink-400">
                                  {stu.latestScore} / 5
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-3 px-2.5 text-right font-mono-tabular font-bold text-amber-700 dark:text-amber-400">
                              {stu.totalPoints} ★
                            </td>
                            <td className="py-3 px-2.5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  void deleteStudentFromClassroom(
                                    activeClassroom.id,
                                    stu.id
                                  )
                                }
                                aria-label={`Delete ${stu.fullName}`}
                                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* RIGHT: DEPLOY HOMEWORK */}
              <div className="xl:col-span-5 space-y-6">
                <form
                  onSubmit={handleDeployHomework}
                  className="bg-white dark:bg-slate-900 border-2 border-pink-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4"
                >
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                      {isEn
                        ? 'Deploy homework to families'
                        : 'Déployer un devoir à la maison'}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {isEn
                        ? 'Import a homework sheet or write one, then alert all linked parents.'
                        : 'Importez une fiche de devoir ou rédigez-la puis envoyez l’alerte aux parents connectés.'}
                    </p>
                  </div>

                  <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-2xl border-2 border-dashed border-sky-300 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/40 text-xs font-bold text-sky-800 dark:text-sky-200 hover:bg-sky-50 dark:hover:bg-sky-950/60 active:scale-[0.98] transition-all cursor-pointer">
                    <FileUp className="w-4 h-4" />
                    <span>
                      {isEn ? 'Import homework' : 'Importer un devoir'} (.txt,
                      .md, .csv, .json) — {hwImportedSource}
                    </span>
                    <input
                      type="file"
                      accept=".txt,.md,.csv,.json"
                      onChange={(e) => void handleHomeworkFileImport(e)}
                      className="sr-only"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isEn ? 'Subject' : 'Matière'}
                      </label>
                      <select
                        value={hwDomain}
                        onChange={(e) =>
                          setHwDomain(e.target.value as DomainId)
                        }
                        className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      >
                        {domains.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isEn ? 'Level' : 'Niveau'}
                      </label>
                      <select
                        value={hwLevel}
                        onChange={(e) =>
                          setHwLevel(e.target.value as DifficultyLevel)
                        }
                        className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      >
                        {DIFFICULTY_ORDER.map((lv) => (
                          <option key={lv} value={lv}>
                            {lv === 'simple'
                              ? isEn
                                ? '1. Easy'
                                : '1. Simple'
                              : lv === 'intermediaire'
                                ? isEn
                                  ? '2. Intermediate'
                                  : '2. Intermédiaire'
                                : '3. Expert'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isEn ? 'Recipient' : 'Destinataire'}
                      </label>
                      <select
                        value={hwTargetStudentId}
                        onChange={(e) => setHwTargetStudentId(e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      >
                        <option value="ALL">
                          {isEn ? 'Whole class' : 'Toute la classe'}
                        </option>
                        {classStudents.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.fullName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isEn ? 'Due date' : 'Pour quand ?'}
                      </label>
                      <input
                        type="text"
                        required
                        value={hwDueLabel}
                        onChange={(e) => setHwDueLabel(e.target.value)}
                        placeholder={isEn ? 'e.g. For Thursday' : 'Ex. : Pour jeudi'}
                        className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isEn ? 'Homework title *' : 'Titre du devoir *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={hwTitle}
                      onChange={(e) => setHwTitle(e.target.value)}
                      placeholder={
                        isEn
                          ? 'e.g. Count to 5 and spot the circle'
                          : "Ex. : Compter jusqu'à 5 et reconnaître le rond"
                      }
                      className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isEn
                        ? 'Instructions for child and parents'
                        : 'Consigne pour l’enfant et les parents'}
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={hwInstructions}
                      onChange={(e) => setHwInstructions(e.target.value)}
                      className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busyAction === 'deploy-hw'}
                    className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {isEn
                        ? 'Deploy homework & alert parents'
                        : 'Déployer le devoir et appeler les parents'}
                    </span>
                  </button>
                </form>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-4">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    {isEn ? 'Deployed homework' : 'Devoirs déployés'} (
                    {classHomeworks.length})
                  </h3>
                  {classHomeworks.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isEn
                        ? 'No homework deployed for this class yet.'
                        : 'Aucun devoir déployé pour cette classe.'}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {classHomeworks.slice(0, 6).map((hw) => (
                        <div
                          key={hw.id}
                          className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-pink-700 dark:text-pink-400">
                              {hw.domainId.toUpperCase()} · {hw.level} ·{' '}
                              {hw.dueDateLabel}
                            </div>
                            <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                              {hw.title}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {hw.status === 'archived'
                                ? isEn
                                  ? 'Archived'
                                  : 'Archivé'
                                : isEn
                                  ? 'Active at home'
                                  : 'Actif à la maison'}
                            </div>
                          </div>
                          {hw.status === 'active' && (
                            <button
                              type="button"
                              onClick={() =>
                                void archiveHomework(activeClassroom.id, hw.id)
                              }
                              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                            >
                              {isEn ? 'Archive' : 'Archiver'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {classSubmissions.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        {isEn
                          ? 'Latest live results received'
                          : 'Derniers résultats reçus en direct'}
                      </div>
                      {classSubmissions.slice(0, 5).map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between text-xs bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2"
                        >
                          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {sub.studentName} · {sub.homeworkTitle}
                          </span>
                          <span className="font-mono-tabular font-bold text-emerald-800 dark:text-emerald-300 shrink-0 ml-2">
                            {sub.score} / {sub.maxScore} ★
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
