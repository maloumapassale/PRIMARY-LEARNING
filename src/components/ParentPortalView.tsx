import {
  Award,
  BellRing,
  BookOpen,
  CheckCircle2,
  LogIn,
  LogOut,
  PhoneCall,
  Play,
  Star,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { User } from 'firebase/auth';
import { MATERNELLE_DOMAINS } from '../data/maternelleDomains';
import {
  linkParentToStudent,
  loadUnclaimedStudents,
} from '../services/classroomService';
import {
  ClassNotificationRecord,
  ClassroomRecord,
  ClassStudentRecord,
  HomeworkAssignmentRecord,
  HomeworkSubmissionRecord,
} from '../types/education';

interface ParentPortalViewProps {
  user: User | null;
  authLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  allClassrooms: ClassroomRecord[];
  linkedClassroom: ClassroomRecord | null;
  linkedStudent: ClassStudentRecord | null;
  homeworks: HomeworkAssignmentRecord[];
  submissions: HomeworkSubmissionRecord[];
  notifications: ClassNotificationRecord[];
  onLinkedSuccess: (classId: string) => void;
  onStartHomework: (homework: HomeworkAssignmentRecord) => void;
}

export function ParentPortalView({
  user,
  authLoading,
  onSignIn,
  onSignOut,
  allClassrooms,
  linkedClassroom,
  linkedStudent,
  homeworks,
  submissions,
  notifications,
  onLinkedSuccess,
  onStartHomework,
}: ParentPortalViewProps) {
  const [searchCode, setSearchCode] = useState('');
  const [selectedClass, setSelectedClass] = useState<ClassroomRecord | null>(
    null
  );
  const [unclaimedStudents, setUnclaimedStudents] = useState<
    ClassStudentRecord[]
  >([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [errorNote, setErrorNote] = useState<string | null>(null);

  const speakAlert = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'fr-FR';
      utter.rate = 0.96;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech block
    }
  };

  const handleSelectClassForLinking = async (cls: ClassroomRecord) => {
    setSelectedClass(cls);
    setLoadingRoster(true);
    setErrorNote(null);
    try {
      const list = await loadUnclaimedStudents(cls.id);
      setUnclaimedStudents(list);
    } catch {
      setErrorNote('Impossible de charger la liste de cette classe.');
    } finally {
      setLoadingRoster(false);
    }
  };

  const handleClaimStudent = async (student: ClassStudentRecord) => {
    if (!user || !selectedClass) return;
    setLinkingId(student.id);
    setErrorNote(null);
    try {
      await linkParentToStudent(
        selectedClass.id,
        user.uid,
        user.displayName || 'Parent',
        student
      );
      onLinkedSuccess(selectedClass.id);
    } catch {
      setErrorNote(
        'Connexion à cet élève impossible. Vérifiez votre compte Google.'
      );
    } finally {
      setLinkingId(null);
    }
  };

  const matchingClasses = allClassrooms.filter((c) => {
    const q = searchCode.trim().toLowerCase();
    if (!q) return true;
    return (
      c.classCode.toLowerCase().includes(q) ||
      c.teacherName.toLowerCase().includes(q) ||
      c.className.toLowerCase().includes(q)
    );
  });

  const relevantHomeworks = linkedStudent
    ? homeworks.filter(
        (hw) =>
          hw.status === 'active' &&
          (hw.targetStudentId === 'ALL' ||
            hw.targetStudentId === linkedStudent.id)
      )
    : [];

  const relevantAlerts = linkedStudent
    ? notifications.filter(
        (n) =>
          n.type === 'homework_deployed' &&
          (n.studentId === 'ALL' || n.studentId === linkedStudent.id)
      )
    : [];

  if (!user) {
    return (
      <div className="bg-white border-2 border-pink-200 rounded-3xl p-6 sm:p-10 text-center space-y-5 max-w-xl mx-auto">
        <PhoneCall className="w-12 h-12 text-pink-600 mx-auto" />
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Espace Parents · Devoirs &amp; Résultats
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Connectez-vous avec votre compte Google pour retrouver votre enfant
          dans la liste de sa classe, recevoir un appel dès qu’un devoir est
          envoyé et consulter ses points en direct.
        </p>
        <button
          type="button"
          disabled={authLoading}
          onClick={() => void onSignIn()}
          className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-bold rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white active:scale-[0.98] transition-all cursor-pointer"
        >
          <LogIn className="w-5 h-5" />
          <span>Se connecter avec Google (Parent)</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Espace Parents · Suivi à la maison
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Alertes en direct, devoirs envoyés par l’enseignant et résultats de
            votre enfant.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Déconnexion ({user.displayName || 'Parent'})</span>
        </button>
      </div>

      {!linkedStudent ? (
        /* STEP 1: FIND TEACHER'S CLASS & CLAIM CHILD FROM ROSTER */
        <div className="bg-white border-2 border-sky-200 rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                1. Retrouvez la classe de votre enfant
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Tapez le code classe ou le nom de l’enseignant puis sélectionnez
                votre enfant dans la liste.
              </p>
            </div>
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Code classe (ex. PASSALE1) ou enseignant"
              className="min-h-[44px] px-4 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 w-full sm:w-72"
            />
          </div>

          {errorNote && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
              {errorNote}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {matchingClasses.map((cls) => {
              const isSel = selectedClass?.id === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => void handleSelectClassForLinking(cls)}
                  className={`min-h-[72px] p-4 rounded-2xl border-2 text-left transition-all active:scale-[0.98] cursor-pointer flex items-center justify-between gap-3 ${
                    isSel
                      ? 'bg-sky-50 border-sky-400'
                      : 'bg-slate-50/60 border-slate-200 hover:bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-display font-bold text-slate-900 truncate">
                      {cls.className} ({cls.gradeLevel})
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      Enseignant : {cls.teacherName} · {cls.schoolName}
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold px-2.5 py-1 rounded-lg bg-pink-50 text-pink-800 border border-pink-200 shrink-0">
                    {cls.classCode}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedClass && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                2. Sélectionnez votre enfant dans « {selectedClass.className} »
              </h3>
              {loadingRoster ? (
                <p className="text-sm text-slate-500">
                  Chargement de la liste des élèves…
                </p>
              ) : unclaimedStudents.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Aucun élève en attente dans cette classe. Demandez à
                  l’enseignant d’ajouter votre enfant à la grande liste.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {unclaimedStudents.map((stu) => (
                    <button
                      key={stu.id}
                      type="button"
                      disabled={linkingId === stu.id}
                      onClick={() => void handleClaimStudent(stu)}
                      className="min-h-[64px] p-4 rounded-2xl border-2 border-pink-200 bg-pink-50/40 hover:bg-pink-50 text-left flex items-center justify-between gap-3 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <div>
                        <div className="font-display font-bold text-slate-900">
                          {stu.fullName}
                        </div>
                        <div className="text-xs text-slate-600">
                          Niveau {stu.level}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-pink-700 shrink-0">
                        <UserCheck className="w-4 h-4" />
                        <span>Connecter</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* STEP 2: CONNECTED CHILD DASHBOARD + CALL ALERTS + HOMEWORK + RESULTS */
        <div className="space-y-6">
          {/* Child summary bar */}
          <div className="bg-white border-2 border-pink-200 rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-pink-700">
                Enfant connecté · {linkedClassroom?.className} (
                {linkedClassroom?.teacherName})
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                {linkedStudent.fullName}{' '}
                <span className="text-sky-600 text-lg">
                  ({linkedStudent.level})
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] font-semibold text-amber-800">
                  Total points
                </div>
                <div className="font-mono-tabular text-xl font-bold text-amber-700">
                  {linkedStudent.totalPoints} ★
                </div>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] font-semibold text-emerald-800">
                  Devoirs finis
                </div>
                <div className="font-mono-tabular text-xl font-bold text-emerald-700">
                  {linkedStudent.completedHomeworks}
                </div>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-sky-50 border border-sky-200">
                <div className="text-[11px] font-semibold text-sky-800">
                  Dernière note
                </div>
                <div className="font-mono-tabular text-xl font-bold text-sky-700">
                  {linkedStudent.latestScore >= 0
                    ? `${linkedStudent.latestScore} / 5`
                    : '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Incoming Call / Alert Feed */}
          {relevantAlerts.length > 0 && (
            <div className="bg-gradient-to-r from-pink-50 to-sky-50 border-2 border-pink-300 rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-pink-800 font-display font-bold text-lg">
                  <BellRing className="w-5 h-5 text-pink-600" />
                  <span>Appels &amp; alertes de l’enseignant</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speakAlert(
                      `Appel Passale pour ${linkedStudent.firstName}. ${relevantAlerts[0].message}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-bold rounded-xl bg-white border border-pink-200 text-pink-800 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Écouter l’appel</span>
                </button>
              </div>
              <p className="text-sm font-medium text-slate-800">
                {relevantAlerts[0].message}
              </p>
            </div>
          )}

          {/* Homeworks & Results 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Active Homeworks */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sky-600" />
                <span>Devoirs envoyés à faire ({relevantHomeworks.length})</span>
              </h3>

              {relevantHomeworks.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 text-sm text-slate-600">
                  Aucun devoir actif pour le moment. Dès que l’enseignant
                  déploie un devoir, vous recevrez une alerte ici !
                </div>
              ) : (
                <div className="space-y-3">
                  {relevantHomeworks.map((hw) => {
                    const domainMeta = MATERNELLE_DOMAINS.find(
                      (d) => d.id === hw.domainId
                    );
                    const doneSub = submissions.find(
                      (s) => s.homeworkId === hw.id
                    );
                    return (
                      <div
                        key={hw.id}
                        className="p-4 rounded-2xl border-2 border-sky-200 bg-sky-50/30 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-sky-800">
                            {domainMeta?.title ?? hw.domainId} · {hw.level} ·{' '}
                            {hw.dueDateLabel}
                          </span>
                          {doneSub && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                Terminé ({doneSub.score}/{doneSub.maxScore} ★)
                              </span>
                            </span>
                          )}
                        </div>
                        <h4 className="font-display text-lg font-bold text-slate-900">
                          {hw.title}
                        </h4>
                        <p className="text-sm text-slate-700">
                          {hw.instructions}
                        </p>
                        <button
                          type="button"
                          onClick={() => onStartHomework(hw)}
                          className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white active:scale-[0.98] transition-all cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>
                            {doneSub
                              ? 'Refaire ce devoir'
                              : `Faire le devoir (${linkedStudent.firstName})`}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Child's Results */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <span>Résultats de {linkedStudent.firstName}</span>
              </h3>

              {submissions.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 text-sm text-slate-600">
                  Les points apparaîtront automatiquement ici dès que{' '}
                  {linkedStudent.firstName} aura fini son premier quiz devoir !
                </div>
              ) : (
                <div className="space-y-2.5">
                  {submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 truncate">
                          {sub.homeworkTitle}
                        </div>
                        <div className="text-xs text-slate-500">
                          {sub.domainId} · {sub.level}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 font-mono-tabular text-sm font-bold text-amber-700 shrink-0">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                        <span>
                          {sub.score} / {sub.maxScore}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
