export type UserRole = 'STUDENT' | 'TEACHER' | 'REGISTRAR' | 'UBYTOVACKA' | 'ADMIN';

export interface SessionUser {
  studentId: number;
  fullName: string;
  personalNumber: string;
  role: UserRole;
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
  supervisorId: number;
  supervisorName: string;
  academicYear: string;
  status: string;
}

export interface Thesis {
  id: number;
  topicId: number;
  titleSk: string;
  titleEn: string;
  thesisType: string;
  departmentCode: string;
  studentId: number;
  studentName: string;
  studentPersonalNumber: string;
  supervisorName: string;
  opponentName?: string;
  status: string;
  abstractSk?: string;
  keywords?: string;
  fileName?: string;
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
