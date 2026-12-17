export type KidPage = 'accueil' | 'domaines' | 'etude' | 'quiz';

export type TeacherSection = 'tableau' | 'journal' | 'eleves' | 'rituels';

export type ClassroomToolId = 'fractions' | 'horloge' | 'droite';

export type GradeLevel = 'CP' | 'CE1' | 'CE2' | 'CM1' | 'CM2';

export type SchoolDay = 'Lundi' | 'Mardi' | 'Jeudi' | 'Vendredi';

export type MasteryStatus = 'acquis' | 'en_cours' | 'a_consolider';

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
  completed: boolean;
  linkedTool?: ClassroomToolId;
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
    | 'Nombre du jour'
    | 'Phrase du jour'
    | 'Problème du matin'
    | 'Calcul mental';
  cycle: string;
  title: string;
  prompt: string;
  hint: string;
  answer: string;
  steps?: string[];
}
