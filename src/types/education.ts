export type GradeLevel = 'CP' | 'CE1' | 'CE2' | 'CM1' | 'CM2';

export type AllGradeLevel =
  | 'PS'
  | 'MS'
  | 'GS'
  | 'CP'
  | 'CE1'
  | 'CE2'
  | 'CM1'
  | 'CM2';

export type MasteryStatus = 'acquis' | 'en_cours' | 'a_consolider';

export type SchoolDay = 'Lundi' | 'Mardi' | 'Jeudi' | 'Vendredi';

export type ClassroomToolId = 'fractions' | 'horloge' | 'droite';

export type AppMode = 'kids' | 'parent' | 'teacher';

export type KidPage = 'accueil' | 'domaines' | 'etude' | 'quiz';

export type TeacherSection = 'tableau' | 'classe' | 'journal' | 'rituels';

export interface LessonSession {
  id: string;
  day: SchoolDay;
  startTime: string;
  endTime: string;
  level: GradeLevel;
  subject: string;
  title: string;
  objective: string;
  material: string;
  linkedTool?: ClassroomToolId;
  completed: boolean;
  isCustom?: boolean;
}

export interface StudentRecord {
  id: string;
  name: string;
  level: GradeLevel;
  lecture: MasteryStatus;
  calcul: MasteryStatus;
  ecriture: MasteryStatus;
  autonomie: MasteryStatus;
  note: string;
}

export interface MorningRitual {
  id: string;
  category:
    | 'Calcul mental'
    | 'Phrase du jour'
    | 'Nombre du jour'
    | 'Problème du matin'
    | 'Énigme';
  cycle: string;
  title: string;
  prompt: string;
  hint: string;
  answer: string;
  steps?: string[];
}

export type AccountRole = 'teacher' | 'parent';

export interface UserProfile {
  uid: string;
  displayName: string;
  accountType: AccountRole;
  linkedClassId?: string;
  linkedStudentId?: string;
}

export interface ClassroomRecord {
  id: string;
  teacherUid: string;
  teacherName: string;
  className: string;
  schoolName: string;
  gradeLevel: AllGradeLevel;
  classCode: string;
  isPublicDirectory: boolean;
  studentCount: number;
  homeworkCount: number;
}

export interface ClassStudentRecord {
  id: string;
  classId: string;
  teacherUid: string;
  firstName: string;
  lastName: string;
  fullName: string;
  level: AllGradeLevel;
  parentUid: string;
  parentLabel: string;
  latestScore: number;
  totalPoints: number;
  completedHomeworks: number;
  lastHomeworkTitle: string;
  lastActivityAtMs?: number;
}

export interface ParentLinkRecord {
  uid: string;
  classId: string;
  studentId: string;
  studentName: string;
  parentName: string;
}

export interface HomeworkAssignmentRecord {
  id: string;
  classId: string;
  teacherUid: string;
  teacherName: string;
  title: string;
  instructions: string;
  domainId: 'maths' | 'francais' | 'anglais' | 'decouverte';
  level: 'simple' | 'intermediaire' | 'expert';
  dueDateLabel: string;
  importedSourceName: string;
  targetStudentId: string;
  status: 'active' | 'archived';
  createdAtMs: number;
}

export interface HomeworkSubmissionRecord {
  id: string;
  classId: string;
  homeworkId: string;
  homeworkTitle: string;
  studentId: string;
  studentName: string;
  parentUid: string;
  domainId: 'maths' | 'francais' | 'anglais' | 'decouverte';
  level: 'simple' | 'intermediaire' | 'expert';
  score: number;
  maxScore: number;
  completedAtMs: number;
}

export interface ClassNotificationRecord {
  id: string;
  classId: string;
  homeworkId: string;
  studentId: string;
  senderUid: string;
  type: 'homework_deployed' | 'score_submitted';
  title: string;
  message: string;
  domainId: 'maths' | 'francais' | 'anglais' | 'decouverte';
  level: 'simple' | 'intermediaire' | 'expert';
  score: number;
  createdAtMs: number;
}

export interface StructuredCourseUnit {
  period: string;
  title: string;
  kidExplanation: string;
  level: 'simple' | 'intermediaire' | 'expert';
}

export interface StructuredCourseRecord {
  id: string;
  classId: string;
  teacherUid: string;
  courseTitle: string;
  gradeLevel: AllGradeLevel;
  domainId: 'maths' | 'francais' | 'anglais' | 'decouverte';
  summaryForKids: string;
  units: string[];
  createdAtMs: number;
}
