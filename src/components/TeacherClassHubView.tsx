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
import {
  DIFFICULTY_ORDER,
  DifficultyLevel,
  DomainId,
  MATERNELLE_DOMAINS,
} from '../data/maternelleDomains';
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

const LEVEL_LABELS: Record<AllGradeLevel, string> = {
  PS: 'Petite Section',
  MS: 'Moyenne Section',
  GS: 'Grande Section',
  CP: 'CP',
  CE1: 'CE1',
  CE2: 'CE2',
  CM1: 'CM1',
  CM2: 'CM2',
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
  // Existing CP-CM2 competency tracker props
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
    'Écoute les cartes avec Camille et Léo, puis termine le quiz des 5 questions à la maison.'
  );
  const [hwDomain, setHwDomain] = useState<DomainId>('maths');
  const [hwLevel, setHwLevel] = useState<DifficultyLevel>('simple');
  const [hwDueLabel, setHwDueLabel] = useState('Pour jeudi');
  const [hwTargetStudentId, setHwTargetStudentId] = useState('ALL');
  const [hwImportedSource, setHwImportedSource] = useState('Création directe');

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
        teacherName: teacherNameInput || user.displayName || 'Enseignant',
        className: classNameInput || 'Ma Classe',
        schoolName: schoolNameInput || 'École Passale',
        gradeLevel: gradeLevelInput,
        classCode: classCodeInput || 'PASSALE1',
      });
      onSelectClassroomId(created.id);
      setShowCreateClass(false);
      showFeedback(
        `Classe « ${created.className} » créée (Code : ${created.classCode}).`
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
      showFeedback('Élève ajouté dans la grande liste de la classe.');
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
      showFeedback(`${count} élève(s) importé(s) dans la grande liste.`);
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
      showFeedback(`${count} élèves ajoutés à votre grande liste.`);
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
      'Prénom;Nom;Niveau;Parent connecté;Dernier devoir;Dernière note (/5);Points totaux\n';
    const rows = classStudents
      .map(
        (s) =>
          `${s.firstName};${s.lastName};${s.level};${s.parentLabel};${
            s.lastHomeworkTitle || 'Aucun'
          };${s.latestScore >= 0 ? s.latestScore : '-'};${s.totalPoints}`
      )
      .join('\n');
    const blob = new Blob([header + rows], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fiche_classe_${activeClassroom.classCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyClassSheet = async () => {
    if (!activeClassroom) return;
    const lines = [
      `PASSALE — Fiche de classe : ${activeClassroom.className} (${activeClassroom.schoolName})`,
      `Enseignant : ${activeClassroom.teacherName} · Code classe pour les parents : ${activeClassroom.classCode}`,
      '',
      ...classStudents.map(
        (s, idx) =>
          `${idx + 1}. ${s.fullName} (${s.level}) — Note : ${
            s.latestScore >= 0 ? `${s.latestScore}/5` : 'En attente'
          } · Total : ${s.totalPoints} pts`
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
        'Lis la fiche de devoir puis réponds aux 5 questions avec Camille et Léo.'
    );
    setHwImportedSource(file.name);
    showFeedback(`Devoir importé depuis « ${file.name} » !`);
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
        dueDateLabel: hwDueLabel.trim() || 'Pour cette semaine',
        importedSourceName: hwImportedSource,
        targetStudentId: hwTargetStudentId,
      });
      setHwTitle('');
      setHwImportedSource('Création directe');
      showFeedback(
        'Devoir déployé ! Tous les parents connectés de la classe reçoivent l’alerte en direct.'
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Espace Classe, Grande Liste &amp; Devoirs
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Gérez votre liste d’élèves, déployez des devoirs à la maison et
            suivez les points en direct.
          </p>
        </div>

        {user && (
          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="text-xs font-semibold text-slate-700">
              {user.displayName || user.email}
            </span>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:scale-[0.98] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Déconnexion</span>
            </button>
          </div>
        )}
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-2xl w-full sm:w-fit">
        <button
          type="button"
          onClick={() => setSubTab('classe')}
          className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            subTab === 'classe'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Grande Liste &amp; Devoirs
        </button>
        <button
          type="button"
          onClick={() => setSubTab('cours')}
          className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            subTab === 'cours'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Mon Cours Annuel · Android
        </button>
        <button
          type="button"
          onClick={() => setSubTab('enseignants')}
          className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            subTab === 'enseignants'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Tableau des Enseignants ({allClassrooms.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('competences')}
          className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            subTab === 'competences'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Suivi CP–CM2
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-semibold text-emerald-900"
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
        <div className="bg-white border-2 border-sky-200 rounded-3xl p-6 sm:p-10 text-center space-y-4 max-w-xl mx-auto">
          <GraduationCap className="w-12 h-12 text-sky-600 mx-auto" />
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Connectez votre compte Enseignant
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Connectez-vous avec Google pour créer votre classe, apparaître dans
            le tableau des enseignants, importer la fiche de vos élèves et
            déployer des devoirs vers les parents.
          </p>
          <button
            type="button"
            disabled={authLoading}
            onClick={() => void onSignIn()}
            className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-bold rounded-2xl bg-gradient-to-r from-sky-600 to-pink-600 text-white active:scale-[0.98] transition-all cursor-pointer"
          >
            <LogIn className="w-5 h-5" />
            <span>Se connecter avec Google (Enseignant)</span>
          </button>
        </div>
      ) : subTab === 'enseignants' ? (
        /* =============================================================== */
        /* TABLEAU DE TOUS LES ENSEIGNANTS (ANNUAIRE DES CLASSES)          */
        /* =============================================================== */
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Tableau de tous les enseignants et classes
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Les parents peuvent retrouver leur enseignant et son code classe
                dans ce tableau.
              </p>
            </div>
            <input
              type="text"
              value={directorySearch}
              onChange={(e) => setDirectorySearch(e.target.value)}
              placeholder="Rechercher enseignant, école, code..."
              className="min-h-[44px] px-4 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 w-full sm:w-72"
            />
          </div>

          {filteredDirectory.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Aucune classe enregistrée pour le moment. Créez la vôtre dans
              l’onglet « Grande Liste &amp; Devoirs ».
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-3">Enseignant</th>
                    <th className="py-3 px-3">Classe</th>
                    <th className="py-3 px-3">École</th>
                    <th className="py-3 px-3">Niveau</th>
                    <th className="py-3 px-3">Code Classe</th>
                    <th className="py-3 px-3 text-right">Élèves</th>
                    <th className="py-3 px-3 text-right">Devoirs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredDirectory.map((cls) => (
                    <tr key={cls.id} className="hover:bg-sky-50/40">
                      <td className="py-3.5 px-3 font-semibold text-slate-900">
                        {cls.teacherName}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">
                        {cls.className}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600">
                        {cls.schoolName}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-sky-700">
                        {LEVEL_LABELS[cls.gradeLevel] ?? cls.gradeLevel}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-mono-tabular font-bold text-pink-700 bg-pink-50 px-2.5 py-1 rounded-lg border border-pink-200">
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
        /* =============================================================== */
        /* GRANDE LISTE DES ÉLÈVES + IMPORT/EXPORT + DÉPLOIEMENT DEVOIR    */
        /* =============================================================== */
        <div className="space-y-6">
          {/* Classroom selector or creator */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-sky-700">
                  Ma classe active
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {activeClassroom
                    ? `${activeClassroom.className} (${activeClassroom.gradeLevel})`
                    : 'Créer votre première classe'}
                </h2>
                {activeClassroom && (
                  <p className="text-xs text-slate-600 mt-0.5">
                    {activeClassroom.schoolName} · Enseignant :{' '}
                    {activeClassroom.teacherName}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {myClassrooms.length > 1 && (
                  <select
                    value={activeClassroom?.id ?? ''}
                    onChange={(e) => onSelectClassroomId(e.target.value)}
                    aria-label="Choisir une classe"
                    className="min-h-[44px] px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50"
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
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-bold rounded-xl bg-pink-50 border border-pink-200 text-pink-800 active:scale-[0.98] cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Code copié : {activeClassroom.classCode}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Code parents : {activeClassroom.classCode}</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowCreateClass((s) => !s)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white active:scale-[0.98] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nouvelle classe</span>
                </button>
              </div>
            </div>

            {(showCreateClass || !activeClassroom) && (
              <form
                onSubmit={handleCreateClassroom}
                className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
              >
                <input
                  type="text"
                  required
                  value={teacherNameInput}
                  onChange={(e) => setTeacherNameInput(e.target.value)}
                  placeholder="Votre nom (ex. Mme Diallo)"
                  className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
                <input
                  type="text"
                  required
                  value={classNameInput}
                  onChange={(e) => setClassNameInput(e.target.value)}
                  placeholder="Nom de la classe"
                  className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
                <input
                  type="text"
                  required
                  value={schoolNameInput}
                  onChange={(e) => setSchoolNameInput(e.target.value)}
                  placeholder="Nom de l'école"
                  className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
                <select
                  value={gradeLevelInput}
                  onChange={(e) =>
                    setGradeLevelInput(e.target.value as AllGradeLevel)
                  }
                  className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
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
                    className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 w-full font-mono-tabular uppercase"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === 'create-class'}
                    className="min-h-[44px] px-4 py-2 text-xs font-bold rounded-xl bg-sky-600 text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Créer
                  </button>
                </div>
              </form>
            )}
          </div>

          {activeClassroom && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* LEFT: GRANDE LISTE DES ÉLÈVES & FICHE DE CLASSE */}
              <div className="xl:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                      <Users className="w-5 h-5 text-sky-600" />
                      <span>La Grande Liste des Élèves ({classStudents.length})</span>
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Les points s’affichent ici dès qu’un enfant termine son
                      devoir à la maison.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadClassSheet}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-sky-50 text-sky-900 active:scale-[0.98] cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Envoyer / CSV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyClassSheet()}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-pink-200 bg-pink-50 text-pink-900 active:scale-[0.98] cursor-pointer"
                    >
                      {copiedRoster ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>
                        {copiedRoster ? 'Fiche copiée !' : 'Copier fiche'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Add 1 student OR import roster sheet */}
                <form
                  onSubmit={handleAddSingleStudent}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200"
                >
                  <input
                    type="text"
                    required
                    value={newFirst}
                    onChange={(e) => setNewFirst(e.target.value)}
                    placeholder="Prénom de l'élève"
                    className="sm:col-span-4 min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    value={newLast}
                    onChange={(e) => setNewLast(e.target.value)}
                    placeholder="Nom de famille"
                    className="sm:col-span-4 min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                  />
                  <select
                    value={newLevel}
                    onChange={(e) =>
                      setNewLevel(e.target.value as AllGradeLevel)
                    }
                    className="sm:col-span-2 min-h-[44px] px-2.5 py-2 text-sm rounded-xl border border-slate-200 bg-white"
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
                    className="sm:col-span-2 min-h-[44px] px-3 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white active:scale-[0.98] cursor-pointer"
                  >
                    Ajouter
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-4 h-4 text-sky-600" />
                    <span>Importer fiche élèves (.csv / .txt)</span>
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
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Coller une liste</span>
                  </button>

                  {classStudents.length === 0 && (
                    <button
                      type="button"
                      disabled={busyAction === 'sample-roster'}
                      onClick={() => void handleLoadSampleRoster()}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-50 border border-amber-200 text-amber-900 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Charger 5 élèves exemple</span>
                    </button>
                  )}
                </div>

                {showImportRoster && (
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-3">
                    <div className="text-xs font-semibold text-sky-900">
                      Collez vos élèves (1 par ligne, ex. : Maya Dupont, PS)
                    </div>
                    <textarea
                      rows={4}
                      value={rosterPasteText}
                      onChange={(e) => setRosterPasteText(e.target.value)}
                      placeholder={'Maya Dupont, PS\nNoah Martin, PS\nLina Bernard, MS'}
                      className="w-full p-3 text-sm rounded-xl border border-sky-200 bg-white"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowImportRoster(false)}
                        className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        disabled={busyAction === 'import-roster'}
                        onClick={() => void handleBatchImportStudents()}
                        className="min-h-[44px] px-4 py-2 text-xs font-bold rounded-xl bg-sky-600 text-white cursor-pointer"
                      >
                        Importer dans la grande liste
                      </button>
                    </div>
                  </div>
                )}

                {/* Master Roster Table */}
                {classStudents.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-2xl">
                    Votre grande liste est vide. Ajoutez ou importez votre fiche
                    d’élèves ci-dessus pour que les parents puissent se
                    connecter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[580px]">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                          <th className="py-3 px-2.5">Élève</th>
                          <th className="py-3 px-2.5">Parent</th>
                          <th className="py-3 px-2.5">Dernier devoir</th>
                          <th className="py-3 px-2.5 text-right">Note</th>
                          <th className="py-3 px-2.5 text-right">Total</th>
                          <th className="py-3 px-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {classStudents.map((stu) => (
                          <tr key={stu.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-2.5">
                              <div className="font-semibold text-slate-900">
                                {stu.fullName}
                              </div>
                              <div className="text-xs text-slate-500">
                                {LEVEL_LABELS[stu.level] ?? stu.level}
                              </div>
                            </td>
                            <td className="py-3 px-2.5 text-xs">
                              <span
                                className={
                                  stu.parentUid
                                    ? 'font-semibold text-emerald-700'
                                    : 'text-slate-500'
                                }
                              >
                                {stu.parentUid
                                  ? stu.parentLabel
                                  : 'En attente'}
                              </span>
                            </td>
                            <td className="py-3 px-2.5 text-xs text-slate-600">
                              {stu.lastHomeworkTitle || '—'}
                            </td>
                            <td className="py-3 px-2.5 text-right font-mono-tabular font-bold">
                              {stu.latestScore >= 0 ? (
                                <span className="text-pink-700">
                                  {stu.latestScore} / 5
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-3 px-2.5 text-right font-mono-tabular font-bold text-amber-700">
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
                                aria-label={`Supprimer ${stu.fullName}`}
                                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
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

              {/* RIGHT: DÉPLOYER UN DEVOIR EN IMPORTANT + HISTORIQUE */}
              <div className="xl:col-span-5 space-y-6">
                <form
                  onSubmit={handleDeployHomework}
                  className="bg-white border-2 border-pink-200 rounded-3xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900">
                        Déployer un devoir à la maison
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Importez une fiche de devoir ou rédigez-la puis envoyez
                        l’alerte aux parents connectés.
                      </p>
                    </div>
                  </div>

                  {/* Import homework file */}
                  <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/60 text-xs font-bold text-sky-800 hover:bg-sky-50 active:scale-[0.98] transition-all cursor-pointer">
                    <FileUp className="w-4 h-4" />
                    <span>
                      Importer un devoir (.txt, .md, .csv, .json) —{' '}
                      {hwImportedSource}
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
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Matière
                      </label>
                      <select
                        value={hwDomain}
                        onChange={(e) =>
                          setHwDomain(e.target.value as DomainId)
                        }
                        className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                      >
                        {MATERNELLE_DOMAINS.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Niveau
                      </label>
                      <select
                        value={hwLevel}
                        onChange={(e) =>
                          setHwLevel(e.target.value as DifficultyLevel)
                        }
                        className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                      >
                        {DIFFICULTY_ORDER.map((lv) => (
                          <option key={lv} value={lv}>
                            {lv === 'simple'
                              ? '1. Simple'
                              : lv === 'intermediaire'
                                ? '2. Intermédiaire'
                                : '3. Expert'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Destinataire
                      </label>
                      <select
                        value={hwTargetStudentId}
                        onChange={(e) => setHwTargetStudentId(e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="ALL">Toute la classe</option>
                        {classStudents.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.fullName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pour quand ?
                      </label>
                      <input
                        type="text"
                        required
                        value={hwDueLabel}
                        onChange={(e) => setHwDueLabel(e.target.value)}
                        placeholder="Ex. : Pour jeudi"
                        className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Titre du devoir *
                    </label>
                    <input
                      type="text"
                      required
                      value={hwTitle}
                      onChange={(e) => setHwTitle(e.target.value)}
                      placeholder="Ex. : Compter jusqu'à 5 et reconnaître le rond"
                      className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Consigne pour l’enfant et les parents
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={hwInstructions}
                      onChange={(e) => setHwInstructions(e.target.value)}
                      className="w-full p-3 text-sm rounded-xl border border-slate-200"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busyAction === 'deploy-hw'}
                    className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Déployer le devoir et appeler les parents</span>
                  </button>
                </form>

                {/* Active Homeworks + Recent Submissions */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Devoirs déployés ({classHomeworks.length})
                  </h3>
                  {classHomeworks.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Aucun devoir déployé pour cette classe.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {classHomeworks.slice(0, 6).map((hw) => (
                        <div
                          key={hw.id}
                          className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-pink-700">
                              {hw.domainId.toUpperCase()} · {hw.level} ·{' '}
                              {hw.dueDateLabel}
                            </div>
                            <div className="font-semibold text-sm text-slate-900 truncate">
                              {hw.title}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {hw.status === 'archived'
                                ? 'Archivé'
                                : 'Actif à la maison'}
                            </div>
                          </div>
                          {hw.status === 'active' && (
                            <button
                              type="button"
                              onClick={() =>
                                void archiveHomework(activeClassroom.id, hw.id)
                              }
                              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer shrink-0"
                            >
                              Archiver
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {classSubmissions.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="text-xs font-bold text-emerald-800">
                        Derniers résultats reçus en direct
                      </div>
                      {classSubmissions.slice(0, 5).map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between text-xs bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2"
                        >
                          <span className="font-semibold text-slate-900 truncate">
                            {sub.studentName} · {sub.homeworkTitle}
                          </span>
                          <span className="font-mono-tabular font-bold text-emerald-800 shrink-0 ml-2">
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
