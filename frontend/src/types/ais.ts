export type UserRole = 'STUDENT' | 'TEACHER' | 'REGISTRAR' | 'UBYTOVACKA' | 'ADMIN';

export interface SessionUser {
  studentId: number;
  fullName: string;
  personalNumber: string;
  role: UserRole;
  facultyCode?: string;
  studyProgramCode?: string;
  studyYear?: number;
  titles?: string | null;
  token?: string;
}

export interface Course {
  id: number;
  code: string;
  name: string;
  credits: number;
  capacity: number;
  enrolledCount: number;
  freePlaces: number;
  full: boolean;
  prerequisites: string[];
  type: string;
  semester: string;
  midtermMaxPoints: number;
  finalExamMaxPoints: number;
  completionType?: string;
  profileCourse?: boolean;
  facultyCode?: string;
  departmentCode?: string;
  teacherName?: string;
  recommendedYear?: number;
}

export interface ScheduleUnit {
  id: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  room: string;
}

export interface Exam {
  id: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  dateTime: string;
  room: string;
  capacity: number;
  occupiedPlaces: number;
  enrolled: boolean;
  examForm?: string;
  durationMinutes?: number;
  requiredItems?: string[];
  teacherNote?: string;
  examinerName?: string;
}

export interface Grade {
  id: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  credits: number;
  percentage: number;
  gradeValue: string;
  academicYear: string;
  zapocetPoints?: number | null;
  skuskaPoints?: number | null;
  zapocetOnly?: boolean;
}

export interface GradeStudentOption {
  studentId: number;
  fullName: string;
  personalNumber: string;
  program: string;
}

export interface NotificationItem {
  id: number;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface EnrollmentSheet {
  id: number;
  studentId: number;
  studentName: string;
  personalNumber: string;
  studyProgramCode: string;
  facultyCode: string;
  academicYear: string;
  studyYear: number;
  status: 'DRAFT' | 'ODOSLANY' | 'SCHVALENY' | 'VRATENY' | 'OTVORENY_REFERENTOM';
  plannedCredits: number;
  earnedCredits: number;
  weightedStudyAverage: number;
  registrarComment?: string;
  signedBy?: string;
  signedAt?: string;
  updatedAt: string;
  registeredCourses: {
    courseId: number;
    code: string;
    name: string;
    type: string;
    semester: string;
    credits: number;
    enrollmentStatus: string;
  }[];
}

export interface ThesisTopic {
  id: number;
  titleSk: string;
  titleEn: string;
  description: string;
  thesisType: 'BP' | 'DP' | 'DizP';
  programCode: string;
  departmentCode: string;
  facultyCode?: string;
  technologies?: string | null;
  supervisorId: number;
  supervisorName: string;
  academicYear: string;
  status: string;
  createdAt?: string;
}

export interface Thesis {
  id: number;
  topicId: number;
  titleSk: string;
  titleEn: string;
  thesisType: string;
  departmentCode: string;
  facultyCode?: string;
  academicYear?: string;
  studentId: number;
  studentName: string;
  studentPersonalNumber: string;
  supervisorName: string;
  opponentName?: string;
  status: string;
  abstractSk?: string;
  keywords?: string;
  fileName?: string;
  pdfSizeBytes?: number | null;
  attachmentFileName?: string | null;
  hasPdfBinary?: boolean;
  crzpExternalId?: string;
  plagiarismScore?: number;
  supervisorReview?: string;
  supervisorGrade?: string;
  opponentReview?: string;
  opponentGrade?: string;
  defenseDate?: string;
  defenseRoom?: string;
  finalGrade?: string;
  submittedAt?: string;
}

export interface OrganizationOverview {
  universityName: string;
  universityIco: string;
  faculties: { id: number; code: string; name: string }[];
  departments: { id: number; code: string; name: string; type: string; facultyCode: string; facultyName: string }[];
  studyPrograms: {
    id: number;
    code: string;
    name: string;
    degree: string;
    studyForm: string;
    standardLengthYears: number;
    totalCredits: number;
    facultyCode: string;
    facultyName: string;
  }[];
}

export interface AuditLogEntry {
  id: number;
  actorUsername: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  reason?: string;
  createdAt: string;
}

export interface DormitoryApplication {
  id: number;
  studentId: number;
  studentName: string;
  personalNumber: string;
  academicYear: string;
  dormitoryName: string;
  roomType: string;
  distanceKm: number;
  pointsCalculated: number;
  monthlyPriceEur: number;
  depositPaid: boolean;
  status: string;
  assignedRoom?: string;
  createdAt: string;
  /** Evidencia ŠD vedená ubytovačkou (V19) */
  orgRole?: 'NONE' | 'STUD_RADA' | 'STUD_POLICIA' | 'PC_KLUB' | 'BEST_IAESTE';
  disciplinaryStatus?: 'CLEAN' | 'PRIPOMENUTIE' | 'NAPOMENUTIE_DOGANA' | 'PODMIENECNE_VYLUCENIE';
  fineEur?: number;
  fineReason?: string | null;
}

export interface CourseSurvey {
  id: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  academicYear: string;
  teachingQuality: number;
  materialsQuality: number;
  difficultyLevel: number;
  comment?: string;
  anonymous: boolean;
  studentLabel: string;
  createdAt: string;
}

export interface FinanceRecord {
  id: number;
  studentId: number;
  studentName: string;
  personalNumber: string;
  type: 'POPLATOK' | 'STIPENDIUM' | 'ROZHODNUTIE';
  title: string;
  description: string;
  amountEur: number;
  variableSymbol?: string;
  iban?: string;
  dueDate?: string;
  status: string;
  documentCode?: string;
}

export interface AnnouncementItem {
  id: number;
  facultyCode: string;
  category: string;
  title: string;
  body: string;
  authorName: string;
  important: boolean;
  publishedAt: string;
}

export interface SubmissionItem {
  id: number;
  studentId: number;
  studentName: string;
  personalNumber: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  fileName: string;
  fileSizeBytes: number;
  assignmentTitle: string;
  studentNote?: string | null;
  awardedPoints?: number | null;
  teacherFeedback?: string | null;
  submittedAt: string;
}

export interface StudentRequestItem {
  id: number;
  studentId: number;
  studentName: string;
  personalNumber: string;
  studyProgram: string;
  requestType: string;
  subject: string;
  reason: string;
  academicYear: string;
  status: string;
  registrarComment?: string | null;
  decidedBy?: string | null;
  decisionCode?: string | null;
  createdAt: string;
  decidedAt?: string | null;
}
