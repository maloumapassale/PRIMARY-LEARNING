import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DifficultyLevel, DomainId } from '../data/maternelleDomains';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AccountRole,
  AllGradeLevel,
  ClassNotificationRecord,
  ClassroomRecord,
  ClassStudentRecord,
  HomeworkAssignmentRecord,
  HomeworkSubmissionRecord,
  ParentLinkRecord,
  StructuredCourseRecord,
  UserProfile,
} from '../types/education';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

function clampStr(raw: string, maxLen: number, fallback = ''): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeClassCode(raw: string): string {
  const upper = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (upper.length >= 4) return upper.slice(0, 16);
  const rand = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  return `PAS${rand || '2026'}`.slice(0, 16);
}

function toMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'toMillis' in ts) {
    const fn = (ts as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn();
  }
  return Date.now();
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      displayName: String(d.displayName),
      accountType: d.accountType === 'teacher' ? 'teacher' : 'parent',
      linkedClassId: typeof d.linkedClassId === 'string' ? d.linkedClassId : '',
      linkedStudentId:
        typeof d.linkedStudentId === 'string' ? d.linkedStudentId : '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserProfile(
  uid: string,
  displayName: string,
  accountType: AccountRole,
  linkedClassId?: string,
  linkedStudentId?: string
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const existing = await getDoc(ref);
    const safeName = clampStr(displayName, 80, 'Utilisateur Passale');
    if (existing.exists()) {
      await updateDoc(ref, {
        displayName: safeName,
        accountType,
        ...(linkedClassId !== undefined
          ? { linkedClassId: clampStr(linkedClassId, 128) }
          : {}),
        ...(linkedStudentId !== undefined
          ? { linkedStudentId: clampStr(linkedStudentId, 128) }
          : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: sanitizeId(uid),
        displayName: safeName,
        accountType,
        linkedClassId: clampStr(linkedClassId ?? '', 128),
        linkedStudentId: clampStr(linkedStudentId ?? '', 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeTeachersDirectory(
  onData: (rows: ClassroomRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'classrooms';
  const q = query(
    collection(db, path),
    where('isPublicDirectory', '==', true),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: ClassroomRecord[] = snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          teacherUid: String(v.teacherUid ?? ''),
          teacherName: String(v.teacherName ?? ''),
          className: String(v.className ?? ''),
          schoolName: String(v.schoolName ?? ''),
          gradeLevel: (v.gradeLevel ?? 'PS') as AllGradeLevel,
          classCode: String(v.classCode ?? ''),
          isPublicDirectory: Boolean(v.isPublicDirectory),
          studentCount: Number(v.studentCount ?? 0),
          homeworkCount: Number(v.homeworkCount ?? 0),
        };
      });
      list.sort((a, b) => a.teacherName.localeCompare(b.teacherName));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createClassroom(
  teacherUid: string,
  input: {
    teacherName: string;
    className: string;
    schoolName: string;
    gradeLevel: AllGradeLevel;
    classCode: string;
  }
): Promise<ClassroomRecord> {
  const classId = sanitizeId(`cls_${teacherUid.slice(0, 8)}_${Date.now()}`);
  const path = `classrooms/${classId}`;
  const payload = {
    id: classId,
    teacherUid: sanitizeId(teacherUid),
    teacherName: clampStr(input.teacherName, 80, 'Enseignant Passale'),
    className: clampStr(input.className, 80, 'Ma Classe'),
    schoolName: clampStr(input.schoolName, 100, 'École Passale'),
    gradeLevel: input.gradeLevel,
    classCode: sanitizeClassCode(input.classCode),
    isPublicDirectory: true,
    studentCount: 0,
    homeworkCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'classrooms', classId), payload);
    return {
      id: payload.id,
      teacherUid: payload.teacherUid,
      teacherName: payload.teacherName,
      className: payload.className,
      schoolName: payload.schoolName,
      gradeLevel: payload.gradeLevel,
      classCode: payload.classCode,
      isPublicDirectory: true,
      studentCount: 0,
      homeworkCount: 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function importStudentsToClassroom(
  classroom: ClassroomRecord,
  entries: { firstName: string; lastName: string; level: AllGradeLevel }[]
): Promise<number> {
  const validEntries = entries
    .map((e) => ({
      firstName: clampStr(e.firstName, 60),
      lastName: clampStr(e.lastName, 60),
      level: e.level,
    }))
    .filter((e) => e.firstName.length > 0)
    .slice(0, 45);

  if (validEntries.length === 0) return 0;

  const path = `classrooms/${classroom.id}/students`;
  try {
    const batch = writeBatch(db);
    validEntries.forEach((entry, idx) => {
      const studentId = sanitizeId(`stu_${Date.now()}_${idx}`);
      const fullName = clampStr(
        entry.lastName ? `${entry.firstName} ${entry.lastName}` : entry.firstName,
        100
      );
      batch.set(doc(db, 'classrooms', classroom.id, 'students', studentId), {
        id: studentId,
        classId: classroom.id,
        teacherUid: classroom.teacherUid,
        firstName: entry.firstName,
        lastName: entry.lastName,
        fullName,
        level: entry.level,
        parentUid: '',
        parentLabel: 'En attente de connexion',
        latestScore: -1,
        totalPoints: 0,
        completedHomeworks: 0,
        lastHomeworkTitle: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    batch.update(doc(db, 'classrooms', classroom.id), {
      studentCount: increment(validEntries.length),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return validEntries.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStudentFromClassroom(
  classId: string,
  studentId: string
): Promise<void> {
  const path = `classrooms/${classId}/students/${studentId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'classrooms', classId, 'students', studentId));
    batch.update(doc(db, 'classrooms', classId), {
      studentCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeClassStudents(
  classId: string,
  onData: (students: ClassStudentRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = `classrooms/${classId}/students`;
  const q = query(collection(db, 'classrooms', classId, 'students'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      const list: ClassStudentRecord[] = snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          classId: String(v.classId ?? classId),
          teacherUid: String(v.teacherUid ?? ''),
          firstName: String(v.firstName ?? ''),
          lastName: String(v.lastName ?? ''),
          fullName: String(v.fullName ?? ''),
          level: (v.level ?? 'PS') as AllGradeLevel,
          parentUid: String(v.parentUid ?? ''),
          parentLabel: String(v.parentLabel ?? 'En attente'),
          latestScore: Number(v.latestScore ?? -1),
          totalPoints: Number(v.totalPoints ?? 0),
          completedHomeworks: Number(v.completedHomeworks ?? 0),
          lastHomeworkTitle: String(v.lastHomeworkTitle ?? ''),
          lastActivityAtMs: v.lastActivityAt ? toMs(v.lastActivityAt) : undefined,
        };
      });
      list.sort((a, b) => a.fullName.localeCompare(b.fullName));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function loadUnclaimedStudents(
  classId: string
): Promise<ClassStudentRecord[]> {
  const path = `classrooms/${classId}/students`;
  try {
    const q = query(
      collection(db, 'classrooms', classId, 'students'),
      where('parentUid', '==', ''),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const v = d.data();
        return {
          id: d.id,
          classId: String(v.classId ?? classId),
          teacherUid: String(v.teacherUid ?? ''),
          firstName: String(v.firstName ?? ''),
          lastName: String(v.lastName ?? ''),
          fullName: String(v.fullName ?? ''),
          level: (v.level ?? 'PS') as AllGradeLevel,
          parentUid: String(v.parentUid ?? ''),
          parentLabel: String(v.parentLabel ?? ''),
          latestScore: Number(v.latestScore ?? -1),
          totalPoints: Number(v.totalPoints ?? 0),
          completedHomeworks: Number(v.completedHomeworks ?? 0),
          lastHomeworkTitle: String(v.lastHomeworkTitle ?? ''),
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeMyLinkedStudent(
  classId: string,
  parentUid: string,
  onData: (student: ClassStudentRecord | null) => void,
  onError?: (err: Error) => void
) {
  const path = `classrooms/${classId}/students`;
  const q = query(
    collection(db, 'classrooms', classId, 'students'),
    where('parentUid', '==', parentUid),
    limit(5)
  );
  return onSnapshot(
    q,
    (snap) => {
      const first = snap.docs[0];
      if (!first) {
        onData(null);
        return;
      }
      const v = first.data();
      onData({
        id: first.id,
        classId: String(v.classId ?? classId),
        teacherUid: String(v.teacherUid ?? ''),
        firstName: String(v.firstName ?? ''),
        lastName: String(v.lastName ?? ''),
        fullName: String(v.fullName ?? ''),
        level: (v.level ?? 'PS') as AllGradeLevel,
        parentUid: String(v.parentUid ?? ''),
        parentLabel: String(v.parentLabel ?? ''),
        latestScore: Number(v.latestScore ?? -1),
        totalPoints: Number(v.totalPoints ?? 0),
        completedHomeworks: Number(v.completedHomeworks ?? 0),
        lastHomeworkTitle: String(v.lastHomeworkTitle ?? ''),
        lastActivityAtMs: v.lastActivityAt ? toMs(v.lastActivityAt) : undefined,
      });
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function getParentLink(
  classId: string,
  parentUid: string
): Promise<ParentLinkRecord | null> {
  const path = `classrooms/${classId}/parentLinks/${parentUid}`;
  try {
    const snap = await getDoc(
      doc(db, 'classrooms', classId, 'parentLinks', parentUid)
    );
    if (!snap.exists()) return null;
    const v = snap.data();
    return {
      uid: String(v.uid ?? parentUid),
      classId: String(v.classId ?? classId),
      studentId: String(v.studentId ?? ''),
      studentName: String(v.studentName ?? ''),
      parentName: String(v.parentName ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function linkParentToStudent(
  classId: string,
  parentUid: string,
  parentName: string,
  student: ClassStudentRecord
): Promise<void> {
  const path = `classrooms/${classId}/parentLinks/${parentUid}`;
  const safeParentName = clampStr(parentName, 80, 'Parent connecté');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'classrooms', classId, 'students', student.id), {
      parentUid: sanitizeId(parentUid),
      parentLabel: clampStr(`Parent : ${safeParentName}`, 60),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'classrooms', classId, 'parentLinks', parentUid), {
      uid: sanitizeId(parentUid),
      classId: sanitizeId(classId),
      studentId: sanitizeId(student.id),
      studentName: clampStr(student.fullName, 100),
      parentName: safeParentName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await upsertUserProfile(
      parentUid,
      safeParentName,
      'parent',
      classId,
      student.id
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deployHomework(
  classroom: ClassroomRecord,
  input: {
    title: string;
    instructions: string;
    domainId: DomainId;
    level: DifficultyLevel;
    dueDateLabel: string;
    importedSourceName: string;
    targetStudentId: string;
  }
): Promise<string> {
  const homeworkId = sanitizeId(`hw_${Date.now()}`);
  const notifId = sanitizeId(`ntf_${Date.now()}`);
  const path = `classrooms/${classroom.id}/homeworks/${homeworkId}`;
  const safeTitle = clampStr(input.title, 120, 'Devoir à la maison');
  const safeInstructions = clampStr(
    input.instructions,
    500,
    'Écoute bien la leçon avec Bolide et Sami puis termine le quiz.'
  );
  const targetId = sanitizeId(input.targetStudentId || 'ALL');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'classrooms', classroom.id, 'homeworks', homeworkId), {
      id: homeworkId,
      classId: classroom.id,
      teacherUid: classroom.teacherUid,
      teacherName: clampStr(classroom.teacherName, 80),
      title: safeTitle,
      instructions: safeInstructions,
      domainId: input.domainId,
      level: input.level,
      dueDateLabel: clampStr(input.dueDateLabel, 40, 'Pour cette semaine'),
      importedSourceName: clampStr(
        input.importedSourceName,
        120,
        'Création directe'
      ),
      targetStudentId: targetId,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'classrooms', classroom.id), {
      homeworkCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'classrooms', classroom.id, 'notifications', notifId), {
      id: notifId,
      classId: classroom.id,
      homeworkId,
      studentId: targetId,
      senderUid: classroom.teacherUid,
      type: 'homework_deployed',
      title: clampStr(`Nouveau devoir : ${safeTitle}`, 120),
      message: clampStr(
        `${classroom.teacherName} a envoyé un devoir à la maison (${classroom.className}) : ${safeInstructions}`,
        300
      ),
      domainId: input.domainId,
      level: input.level,
      score: -1,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return homeworkId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function archiveHomework(
  classId: string,
  homeworkId: string
): Promise<void> {
  const path = `classrooms/${classId}/homeworks/${homeworkId}`;
  try {
    await updateDoc(doc(db, 'classrooms', classId, 'homeworks', homeworkId), {
      status: 'archived',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeClassHomeworks(
  classId: string,
  onData: (homeworks: HomeworkAssignmentRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = `classrooms/${classId}/homeworks`;
  const q = query(
    collection(db, 'classrooms', classId, 'homeworks'),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            classId: String(v.classId ?? classId),
            teacherUid: String(v.teacherUid ?? ''),
            teacherName: String(v.teacherName ?? ''),
            title: String(v.title ?? ''),
            instructions: String(v.instructions ?? ''),
            domainId: (v.domainId ?? 'maths') as DomainId,
            level: (v.level ?? 'simple') as DifficultyLevel,
            dueDateLabel: String(v.dueDateLabel ?? ''),
            importedSourceName: String(v.importedSourceName ?? ''),
            targetStudentId: String(v.targetStudentId ?? 'ALL'),
            status: v.status === 'archived' ? 'archived' : 'active',
            createdAtMs: toMs(v.createdAt),
          };
        })
      );
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeClassNotifications(
  classId: string,
  onData: (items: ClassNotificationRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = `classrooms/${classId}/notifications`;
  const q = query(
    collection(db, 'classrooms', classId, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(25)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            classId: String(v.classId ?? classId),
            homeworkId: String(v.homeworkId ?? ''),
            studentId: String(v.studentId ?? 'ALL'),
            senderUid: String(v.senderUid ?? ''),
            type:
              v.type === 'score_submitted'
                ? 'score_submitted'
                : 'homework_deployed',
            title: String(v.title ?? ''),
            message: String(v.message ?? ''),
            domainId: (v.domainId ?? 'maths') as DomainId,
            level: (v.level ?? 'simple') as DifficultyLevel,
            score: Number(v.score ?? -1),
            createdAtMs: toMs(v.createdAt),
          };
        })
      );
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function submitHomeworkResult(params: {
  classId: string;
  homework: HomeworkAssignmentRecord;
  student: ClassStudentRecord;
  parentUid: string;
  score: number;
}): Promise<void> {
  const { classId, homework, student, parentUid, score } = params;
  const clampedScore = Math.max(0, Math.min(5, Math.round(score)));
  const submissionId = sanitizeId(`sub_${Date.now()}`);
  const notifId = sanitizeId(`ntf_sc_${Date.now()}`);
  const path = `classrooms/${classId}/submissions/${submissionId}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'classrooms', classId, 'submissions', submissionId), {
      id: submissionId,
      classId: sanitizeId(classId),
      homeworkId: sanitizeId(homework.id),
      homeworkTitle: clampStr(homework.title, 120),
      studentId: sanitizeId(student.id),
      studentName: clampStr(student.fullName, 100),
      parentUid: sanitizeId(parentUid),
      domainId: homework.domainId,
      level: homework.level,
      score: clampedScore,
      maxScore: 5,
      completedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'classrooms', classId, 'students', student.id), {
      latestScore: clampedScore,
      totalPoints: increment(clampedScore),
      completedHomeworks: increment(1),
      lastHomeworkTitle: clampStr(homework.title, 120),
      lastActivityAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'classrooms', classId, 'notifications', notifId), {
      id: notifId,
      classId: sanitizeId(classId),
      homeworkId: sanitizeId(homework.id),
      studentId: sanitizeId(student.id),
      senderUid: sanitizeId(parentUid),
      type: 'score_submitted',
      title: clampStr(
        `Devoir terminé · ${student.firstName} : ${clampedScore} / 5 ★`,
        120
      ),
      message: clampStr(
        `${student.fullName} a terminé le devoir « ${homework.title} » et obtenu ${clampedScore} sur 5.`,
        300
      ),
      domainId: homework.domainId,
      level: homework.level,
      score: clampedScore,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeSubmissionsForTeacher(
  classId: string,
  onData: (rows: HomeworkSubmissionRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = `classrooms/${classId}/submissions`;
  const q = query(
    collection(db, 'classrooms', classId, 'submissions'),
    orderBy('completedAt', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            classId: String(v.classId ?? classId),
            homeworkId: String(v.homeworkId ?? ''),
            homeworkTitle: String(v.homeworkTitle ?? ''),
            studentId: String(v.studentId ?? ''),
            studentName: String(v.studentName ?? ''),
            parentUid: String(v.parentUid ?? ''),
            domainId: (v.domainId ?? 'maths') as DomainId,
            level: (v.level ?? 'simple') as DifficultyLevel,
            score: Number(v.score ?? 0),
            maxScore: Number(v.maxScore ?? 5),
            completedAtMs: toMs(v.completedAt),
          };
        })
      );
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeSubmissionsForParent(
  classId: string,
  parentUid: string,
  onData: (rows: HomeworkSubmissionRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = `classrooms/${classId}/submissions`;
  const q = query(
    collection(db, 'classrooms', classId, 'submissions'),
    where('parentUid', '==', parentUid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          classId: String(v.classId ?? classId),
          homeworkId: String(v.homeworkId ?? ''),
          homeworkTitle: String(v.homeworkTitle ?? ''),
          studentId: String(v.studentId ?? ''),
          studentName: String(v.studentName ?? ''),
          parentUid: String(v.parentUid ?? ''),
          domainId: (v.domainId ?? 'maths') as DomainId,
          level: (v.level ?? 'simple') as DifficultyLevel,
          score: Number(v.score ?? 0),
          maxScore: Number(v.maxScore ?? 5),
          completedAtMs: toMs(v.completedAt),
        };
      });
      list.sort((a, b) => b.completedAtMs - a.completedAtMs);
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveStructuredCourse(
  classroom: ClassroomRecord,
  input: {
    courseTitle: string;
    gradeLevel: AllGradeLevel;
    domainId: DomainId;
    summaryForKids: string;
    units: string[];
  }
): Promise<string> {
  const courseId = sanitizeId(`crs_${Date.now()}`);
  const path = `classrooms/${classroom.id}/courses/${courseId}`;
  const cleanUnits = input.units
    .map((u) => clampStr(u, 380))
    .filter((u) => u.length > 0)
    .slice(0, 12);

  if (cleanUnits.length === 0) {
    cleanUnits.push('Unité 1 :: Découverte simple :: Premiers pas expliqués aux élèves :: simple');
  }

  try {
    await setDoc(doc(db, 'classrooms', classroom.id, 'courses', courseId), {
      id: courseId,
      classId: classroom.id,
      teacherUid: classroom.teacherUid,
      courseTitle: clampStr(input.courseTitle, 120, 'Programme annuel structuré'),
      gradeLevel: input.gradeLevel,
      domainId: input.domainId,
      summaryForKids: clampStr(
        input.summaryForKids,
        400,
        'Un parcours simple étape par étape pour bien comprendre.'
      ),
      units: cleanUnits,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return courseId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteStructuredCourse(
  classId: string,
  courseId: string
): Promise<void> {
  const path = `classrooms/${classId}/courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'classrooms', classId, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeClassCourses(
  classId: string,
  onData: (courses: StructuredCourseRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = `classrooms/${classId}/courses`;
  const q = query(
    collection(db, 'classrooms', classId, 'courses'),
    orderBy('createdAt', 'desc'),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            classId: String(v.classId ?? classId),
            teacherUid: String(v.teacherUid ?? ''),
            courseTitle: String(v.courseTitle ?? ''),
            gradeLevel: (v.gradeLevel ?? 'PS') as AllGradeLevel,
            domainId: (v.domainId ?? 'maths') as DomainId,
            summaryForKids: String(v.summaryForKids ?? ''),
            units: Array.isArray(v.units)
              ? v.units.map((u) => String(u))
              : [],
            createdAtMs: toMs(v.createdAt),
          };
        })
      );
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
