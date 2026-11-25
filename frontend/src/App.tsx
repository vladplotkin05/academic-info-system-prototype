import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  GraduationCap,
  LogOut,
  Plus,
  Printer,
  RefreshCw,
  Users,
  XCircle,
  Bell,
  Calendar,
  Clock,
  MapPin,
  UserCheck,
  ShieldCheck,
  ArrowUpDown,
  Award,
  CreditCard,
  Mail,
  Building2,
} from 'lucide-react';
import { apiFetch } from './api/client';
import {
  AnnouncementItem,
  AuditLogEntry,
  Course,
  CourseSurvey,
  DormitoryApplication,
  EnrollmentSheet,
  Exam,
  FinanceRecord,
  Grade,
  GradeStudentOption,
  NotificationItem,
  OrganizationOverview,
  ScheduleUnit,
  SessionUser,
  StudentRequestItem,
  Thesis,
  ThesisTopic,
} from './types/ais';
import {
  DormitoryModule,
  EschrankaFinanceModule,
  ReportsModule,
  SurveyModule,
} from './components/MaisPortalModules';
import {
  AssignmentsSubmissionsModule,
  AttendanceModule,
  ScholarshipAndVspModule,
  StudentRequestsModule,
  VirtualIsicCardModule,
} from './components/MaisAdvancedFeatures';
import { ThesisPortalModule } from './components/ThesisPortalModule';
import { applyDomTranslation } from './i18n/autoTranslate';

type TabKey =
  | 'uvod'
  | 'ubytovanie'
  | 'zapis'
  | 'terminy'
  | 'studium'
  | 'rozvrh'
  | 'anketa'
  | 'zaverecna_praca'
  | 'tlacove_zostavy'
  | 'spravy_ludia'
  | 'eschranka'
  | 'profil';

type ZapisSubTab = 'zvolene' | 'rozvrh_zapis' | 'plan' | 'online_zapis';
type LangKey = 'SK' | 'EN' | 'UA';
type SortKey = 'TYPE_ASC' | 'TYPE_DESC' | 'NAME_ASC' | 'CREDITS_DESC';

const DEMO_ACCOUNTS = [
  { label: 'Študentka (Jana Uhliarová)', number: 'AIS2026001', pass: 'heslo123', roleBadge: 'STUDENT' },
  { label: 'Ubytovačka ŠDaJ (Bc. Katarína Horváthová)', number: 'UBYTOVACKA', pass: 'ubyt123', roleBadge: 'UBYTOVACKA' },
  { label: 'Študent (Ján Novák)', number: '123456', pass: 'password', roleBadge: 'STUDENT' },
  { label: 'Študent 2 (Peter Novák)', number: 'AIS2026002', pass: 'heslo123', roleBadge: 'STUDENT' },
  { label: 'Vyučujúci (doc. Ing. Peter Skúšobný, PhD.)', number: 'TEACHER', pass: 'teacher123', roleBadge: 'TEACHER' },
  { label: 'Študijná referentka (Mgr. Mária Kováčová)', number: 'REGISTRAR', pass: 'referent123', roleBadge: 'REGISTRAR' },
  { label: 'Administrátor CIT (Ing. AIS Administrátor)', number: 'ADMIN', pass: 'admin123', roleBadge: 'ADMIN' },
];

type TeacherStudentOption = GradeStudentOption;

/** Samostatný komponent hodín, aby sa celý App neprekresľoval každú sekundu (neblokuje <select>). */
const LiveClock: React.FC<{ className?: string }> = ({ className }) => {
  const [clock, setClock] = useState<string>('');
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClock(
        `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}:${String(
          d.getMinutes()
        ).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
      );
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div data-no-translate="true" className={className}>
      {clock}
    </div>
  );
};

/** Dynamický popis štúdia alebo pracoviska v hornej lište pre každého používateľa a rolu. */
const getUserHeaderIdentity = (
  u: SessionUser,
  sheetsList: EnrollmentSheet[]
): { badgeText: string; portalSubtitle: string; colorClass: string } => {
  if (u.role === 'TEACHER') {
    return {
      badgeText: 'KPI FEI TUKE • Vyučujúci / Garant predmetov',
      portalSubtitle: 'VYUČUJÚCI / PEDAGÓG',
      colorClass: 'text-amber-300',
    };
  }
  if (u.role === 'REGISTRAR') {
    return {
      badgeText: 'Študijné oddelenie FEI • Študijná referentka',
      portalSubtitle: 'ŠTUDIJNÉ ODDELENIE',
      colorClass: 'text-sky-300',
    };
  }
  if (u.role === 'UBYTOVACKA') {
    return {
      badgeText: 'ŠDaJ Jedlíkova 9 • Referát ubytovania',
      portalSubtitle: 'SPRÁVA UBYTOVANIA ŠDaJ',
      colorClass: 'text-purple-300',
    };
  }
  if (u.role === 'ADMIN') {
    return {
      badgeText: 'ÚVT / CIT TUKE • Systémový administrátor MAIS',
      portalSubtitle: 'ADMINISTRÁTOR SYSTÉMU',
      colorClass: 'text-rose-300',
    };
  }

  // Pre rolu STUDENT zistíme reálny študijný program, fakultu, ročník a stupeň
  const ownSheet = sheetsList.find(
    (s) => s.studentId === u.studentId || s.personalNumber === u.personalNumber
  );

  let progCode = u.studyProgramCode || ownSheet?.studyProgramCode || '';
  let facCode = u.facultyCode || ownSheet?.facultyCode || 'FEI';
  let year = u.studyYear || (ownSheet as any)?.studyYear || 0;

  // Fallback pre staršie uložené session v prehliadači podľa osobného čísla
  if (!progCode || (u.personalNumber === '123456' && progCode === 'INFORMATIKA-ING' && year <= 1)) {
    if (u.personalNumber === '123456') {
      progCode = 'UI-ING';
      year = 2;
      facCode = 'FEI';
    } else if (u.personalNumber === 'AIS2026002') {
      progCode = 'KYBERBEZPECNOST-BC';
      year = 3;
      facCode = 'FEI';
    } else {
      progCode = progCode || 'INFORMATIKA-ING';
      year = year || 1;
    }
  }
  if (!year || year < 1) year = 1;

  const upper = progCode.toUpperCase();
  let progLabel = 'Informatika';
  let degreeLabel = upper.endsWith('-BC') ? 'Bc.' : 'Ing.';
  if (upper.includes('KYBER')) {
    progLabel = 'Kybernetická bezpečnosť';
    degreeLabel = upper.includes('ING') ? 'Ing.' : 'Bc.';
  } else if (upper.startsWith('UI')) {
    progLabel = 'Umelá inteligencia';
    degreeLabel = 'Ing.';
  } else if (upper.includes('INFORMATIKA')) {
    progLabel = 'Informatika';
  } else if (progCode) {
    progLabel = progCode;
  }

  return {
    badgeText: `${progLabel} / ${facCode} / ${year}. rok (${degreeLabel})`,
    portalSubtitle: 'ŠTUDENT',
    colorClass: 'text-emerald-400',
  };
};

/** Podrobné informácie a povinné pomôcky ku každému skúškovému termínu. */
const resolveExamDetails = (ex: Exam, coursesList: Course[]) => {
  const course = coursesList.find((c) => c.id === ex.courseId || c.code === ex.courseCode);
  const code = (ex.courseCode || '').toUpperCase();
  const examiner = ex.examinerName || course?.teacherName || 'doc. Ing. Peter Skúšobný, PhD.';

  let examForm = ex.examForm || 'Písomný test + praktická časť na PC (120 min.)';
  if (!ex.examForm) {
    if (code === 'ATIK1' || code === 'BIAKS' || code === 'TT') {
      examForm = 'Písomná skúška na papier A4 + ústna obhajoba (90 min.)';
    } else if (code === 'TP' || code === 'DP_2') {
      examForm = 'Obhajoba semestrálneho projektu + teoretické otázky (90 min.)';
    } else if (code === 'PSI') {
      examForm = 'Písomná a architektonická prípadová štúdia (90 min.)';
    }
  }

  let extraItem = 'Prihlasovacie údaje do siete TUKE / GitLab FEI (praktická časť)';
  if (code === 'PSI') {
    extraItem = 'Rysovacie pomôcky / pravítko pre návrh UML a ER diagramov';
  } else if (code === 'DI' || code === 'ATIK1' || code === 'BIAKS' || code === 'KRYPTO') {
    extraItem = 'Neprogramovateľná vedecká kalkulačka (bez textovej pamäte)';
  }

  const requiredItems =
    ex.requiredItems && ex.requiredItems.length > 0
      ? ex.requiredItems
      : [
          'Platný preukaz študenta ISIC (alebo OP) na kontrolu totožnosti',
          '2× modré alebo čierne guľôčkové pero (nie ceruzka)',
          'Čisté papiere formátu A4 na výpočty a náčrty (3 – 4 hárky)',
          extraItem,
        ];

  return { examiner, examForm, requiredItems };
};

/** Hodnotenie zobrazené vo formulári: zápočet 0–40 b., skúška 0–60 b. */
const gradeBreakdownOf = (g: Grade): { zap: number | null; sku: number | null; zapOnly: boolean } => {
  if (g.zapocetPoints !== undefined && g.zapocetPoints !== null) {
    return { zap: g.zapocetPoints, sku: g.zapocetOnly ? null : g.skuskaPoints ?? null, zapOnly: !!g.zapocetOnly };
  }
  return { zap: null, sku: null, zapOnly: false };
};

const TUKE_FACULTY_LINKS = [
  { code: 'TUKE', title: 'Technická univerzita v Košiciach' },
  { code: 'FBERG', title: 'Fakulta baníctva, ekológie, riadenia a geotechnológií' },
  { code: 'FMMR', title: 'Fakulta materiálov, metalurgie a recyklácie' },
  { code: 'SjF', title: 'Strojnícka fakulta' },
  { code: 'FEI', title: 'Fakulta elektrotechniky a informatiky' },
  { code: 'SvF', title: 'Stavebná fakulta' },
  { code: 'EkF', title: 'Ekonomická fakulta' },
  { code: 'FVT', title: 'Fakulta výrobných technológií so sídlom v Prešove' },
  { code: 'FU', title: 'Fakulta umení' },
  { code: 'LF', title: 'Letecká fakulta' },
];

const I18N: Record<LangKey, Record<string, string>> = {
  SK: {
    uvod: 'Úvod',
    ubytovanie: 'Ubytovanie',
    zapis: 'Zápis',
    terminy: 'Termíny',
    studium: 'Štúdium',
    rozvrh: 'Rozvrh',
    anketa: 'Anketa',
    zaverecna_praca: 'Záverečná práca',
    tlacove_zostavy: 'Tlačové zostavy',
    spravy_ludia: 'Správy a ľudia',
    eschranka: 'E-schránka',
    profil: 'Môj profil',
    lastLogin: 'Posledné prihlásenie',
    loggedUser: 'Prihlásený používateľ',
    logout: 'Odhlásiť',
    acadYear: 'Aktuálny akad. rok',
    zvolenePredmety: 'Zvolené predmety',
    zapisDoRozvrhu: 'Zápis do rozvrhu',
    odporucanyPlan: 'Odporúčaný študijný plán',
    onlineZapis: 'Online zápis na štúdium',
    period: 'Obdobie',
    allTypes: 'Všetky',
    sortBy: 'Zoradiť podľa',
    sortTypeAsc: 'Záväznosti (P → PV → V)',
    sortTypeDesc: 'Záväznosti (V → PV → P)',
    sortName: 'Názvu predmetu (A → Z)',
    sortCredits: 'Kreditov (najviac)',
    courseCol: 'Predmet',
    typeCol: 'Typ',
    profileCol: 'Profilový predmet',
    obliCol: 'Záv.',
    creditsCol: 'Kr.',
    facultyCol: 'Fakulta',
    reqCol: 'Požiadavka / Akcia',
    removeBtn: 'Odobrať',
    enrollBtn: '+ Zapísať predmet',
    printBtn: 'Tlač',
    addFromCatalog: 'Katalóg predmetov dostupných na zápis',
    timetableTitle: 'Týždenný rozvrh hodín',
    downloadIcs: 'Stiahnuť iCalendar (.ics)',
    profileTitle: 'Osobné a študijné údaje používateľa',
  },
  EN: {
    uvod: 'Dashboard',
    ubytovanie: 'Dormitory',
    zapis: 'Enrollment',
    terminy: 'Exam Dates',
    studium: 'Study & Grades',
    rozvrh: 'Timetable',
    anketa: 'Course Survey',
    zaverecna_praca: 'Final Thesis',
    tlacove_zostavy: 'Reports & PDF',
    spravy_ludia: 'People & Org',
    eschranka: 'E-Mailbox',
    profil: 'My Profile',
    lastLogin: 'Last login',
    loggedUser: 'Logged in as',
    logout: 'Log out',
    acadYear: 'Academic year',
    zvolenePredmety: 'Enrolled Courses',
    zapisDoRozvrhu: 'Schedule Registration',
    odporucanyPlan: 'Recommended Study Plan',
    onlineZapis: 'Online Study Registration',
    period: 'Semester',
    allTypes: 'All',
    sortBy: 'Sort by',
    sortTypeAsc: 'Obligation (P → PV → V)',
    sortTypeDesc: 'Obligation (V → PV → P)',
    sortName: 'Course Name (A → Z)',
    sortCredits: 'Credits (High → Low)',
    courseCol: 'Course',
    typeCol: 'Comp.',
    profileCol: 'Core Course',
    obliCol: 'Type',
    creditsCol: 'ECTS',
    facultyCol: 'Faculty',
    reqCol: 'Status / Action',
    removeBtn: 'Drop',
    enrollBtn: '+ Enroll Course',
    printBtn: 'Print',
    addFromCatalog: 'Course Catalog Available for Enrollment',
    timetableTitle: 'Weekly Class Timetable',
    downloadIcs: 'Download iCalendar (.ics)',
    profileTitle: 'User Personal & Academic Profile',
  },
  UA: {
    uvod: 'Головна',
    ubytovanie: 'Гуртожиток',
    zapis: 'Запис',
    terminy: 'Екзамени',
    studium: 'Навчання',
    rozvrh: 'Розклад',
    anketa: 'Анкета',
    zaverecna_praca: 'Дипломна',
    tlacove_zostavy: 'Документи',
    spravy_ludia: 'Новини і люди',
    eschranka: 'Е-скринька',
    profil: 'Мій профіль',
    lastLogin: 'Останній вхід',
    loggedUser: 'Користувач',
    logout: 'Вийти',
    acadYear: 'Навчальний рік',
    zvolenePredmety: 'Обрані предмети',
    zapisDoRozvrhu: 'Запис до розкладу',
    odporucanyPlan: 'Рекомендований навчальний план',
    onlineZapis: 'Онлайн запис на навчання',
    period: 'Семестр',
    allTypes: 'Усі',
    sortBy: 'Сортувати за',
    sortTypeAsc: 'Обов’язковістю (P → PV → V)',
    sortTypeDesc: 'Обов’язковістю (V → PV → P)',
    sortName: 'Назвою предмета (А → Я)',
    sortCredits: 'Кредитами (спадання)',
    courseCol: 'Предмет',
    typeCol: 'Тип',
    profileCol: 'Профільний',
    obliCol: 'Обов.',
    creditsCol: 'Кр.',
    facultyCol: 'Факультет',
    reqCol: 'Заявка / Дія',
    removeBtn: 'Скасувати',
    enrollBtn: '+ Записати предмет',
    printBtn: 'Друк',
    addFromCatalog: 'Каталог предметів доступних для запису',
    timetableTitle: 'Тижневий розклад занять',
    downloadIcs: 'Завантажити iCalendar (.ics)',
    profileTitle: 'Особистий та навчальний профіль',
  },
};

const SESSION_STORAGE_KEY = 'ais_tuke_session_user';

const DAYS_CONFIG = [
  { key: 'MONDAY', sk: 'Pondelok', en: 'Monday', ua: 'Понеділок' },
  { key: 'TUESDAY', sk: 'Utorok', en: 'Tuesday', ua: 'Вівторок' },
  { key: 'WEDNESDAY', sk: 'Streda', en: 'Wednesday', ua: 'Середа' },
  { key: 'THURSDAY', sk: 'Štvrtok', en: 'Thursday', ua: 'Четвер' },
  { key: 'FRIDAY', sk: 'Piatok', en: 'Friday', ua: 'П’ятниця' },
];

export function App() {
  const portalRootRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('zapis');
  const [zapisSubTab, setZapisSubTab] = useState<ZapisSubTab>('zvolene');

  // Filter & sort states for MAIS "Zvolené predmety"
  const [selectedPeriod, setSelectedPeriod] = useState<'ZS' | 'LS' | 'ALL'>('ZS');
  const [courseTypeFilter, setCourseTypeFilter] = useState<'ALL' | 'P' | 'PV' | 'V'>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('TYPE_ASC');
  const [selectedFacultyBanner, setSelectedFacultyBanner] = useState<string>('FEI');
  const [lang, setLang] = useState<LangKey>('SK');

  // Login form state
  const [personalNumber, setPersonalNumber] = useState('AIS2026001');
  const [password, setPassword] = useState('heslo123');
  const [authError, setAuthError] = useState<string | null>(null);

  // Domain data state
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<number[]>([]);
  const [schedule, setSchedule] = useState<ScheduleUnit[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sheets, setSheets] = useState<EnrollmentSheet[]>([]);
  const [topics, setTopics] = useState<ThesisTopic[]>([]);
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [organization, setOrganization] = useState<OrganizationOverview | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // New MAIS Portal data
  const [dormApplications, setDormApplications] = useState<DormitoryApplication[]>([]);
  const [surveys, setSurveys] = useState<CourseSurvey[]>([]);
  const [financeRecords, setFinanceRecords] = useState<FinanceRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [studentRequests, setStudentRequests] = useState<StudentRequestItem[]>([]);

  // Interactive states for Zápis do rozvrhu, Online zápis & Profil
  const [selectedLabGroups, setSelectedLabGroups] = useState<Record<number, 'A' | 'B' | 'C'>>({});
  const [scheduleTypeFilter, setScheduleTypeFilter] = useState<'ALL' | 'PREDNASKA' | 'CVICENIE'>('ALL');
  const [bozpAccepted, setBozpAccepted] = useState(true);
  const [studyRulesAccepted, setStudyRulesAccepted] = useState(true);
  const [profilePhone, setProfilePhone] = useState('+421 905 412 889');
  const [profilePersonalEmail, setProfilePersonalEmail] = useState('jan.novak.demo@example.sk');
  const [profileIban, setProfileIban] = useState('SK8975000000004012345678');
  const [profileAddress, setProfileAddress] = useState('ŠD Jedlíkova 9, Blok A / 605, 040 01 Košice');
  const [profileSubTab, setProfileSubTab] = useState<'osobne' | 'bankove' | 'isic'>('osobne');
  const [studiumSubTab, setStudiumSubTab] = useState<
    'hodnotenia' | 'dochadzka' | 'stipendium' | 'zadania' | 'ziadosti'
  >('hodnotenia');
  const [consentAlumni, setConsentAlumni] = useState(true);
  const [consentOffers, setConsentOffers] = useState(false);
  const [representativeName, setRepresentativeName] = useState('');

  // Feedback banner
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Forms for teacher/registrar (Výber študenta podľa mena + Zápočet & Skúška)
  const [gradeStudentId, setGradeStudentId] = useState(1);
  const [studentNameSearch, setStudentNameSearch] = useState('');
  const [gradeCourseId, setGradeCourseId] = useState(1);
  const [zapocetPoints, setZapocetPoints] = useState(34);
  const [skuskaPoints, setSkuskaPoints] = useState(52);
  const [zapocetOnlyMode, setZapocetOnlyMode] = useState(false);
  const [teacherStudents, setTeacherStudents] = useState<TeacherStudentOption[]>([]);
  const [gradeSaving, setGradeSaving] = useState(false);
  const [newExamCourseId, setNewExamCourseId] = useState(1);
  const [newExamDate, setNewExamDate] = useState('2027-01-28T09:00');
  const [newExamRoom, setNewExamRoom] = useState('PK6 - Aula Maxima');
  const [newExamCapacity, setNewExamCapacity] = useState(40);
  const [newExamForm, setNewExamForm] = useState('Písomný test + praktická časť na PC (120 min.)');
  const [newExamItems, setNewExamItems] = useState(
    'Platný preukaz študenta ISIC (alebo OP) na kontrolu totožnosti, 2× modré alebo čierne guľôčkové pero (nie ceruzka), Čisté papiere formátu A4 na výpočty a náčrty (3 – 4 hárky)'
  );
  const [defenseGradeChoice, setDefenseGradeChoice] = useState<'A' | 'B' | 'C' | 'D' | 'E' | 'FX'>('A');

  const [thesisAbstract, setThesisAbstract] = useState('');
  const [thesisKeywords, setThesisKeywords] = useState('distribuované systémy, mikroslužby, AIS, TUKE');
  const [thesisFile, setThesisFile] = useState('DP_2027_Novak_Jan.pdf');

  const tr = (key: string) => I18N[lang][key] || I18N.SK[key] || key;

  const notify = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 5000);
  };

  const syncFormWithCourseGrade = (targetCourseId: number, gradesList: Grade[], coursesList: Course[]) => {
    const course = coursesList.find((c) => c.id === targetCourseId);
    const existing = gradesList.find(
      (g) => g.courseId === targetCourseId || (course && g.courseCode === course.code)
    );
    if (!existing) {
      setZapocetPoints(32);
      setSkuskaPoints(48);
      setZapocetOnlyMode(false);
      return;
    }
    const bd = gradeBreakdownOf(existing);
    if (bd.zap !== null) {
      setZapocetPoints(bd.zap);
      setSkuskaPoints(bd.sku ?? 0);
      setZapocetOnlyMode(bd.zapOnly);
    } else {
      const zap = Math.min(40, Math.round(existing.percentage * 0.4));
      setZapocetPoints(zap);
      setSkuskaPoints(Math.max(0, Math.min(60, existing.percentage - zap)));
      setZapocetOnlyMode(false);
    }
  };

  const checkSession = async () => {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SessionUser;
        setUser(parsed);
        await loadAllData(parsed);
      }
    } catch {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Načíta známky vybraného študenta (pre vyučujúceho) priamo z backendu
  const refreshTeacherGrades = async (studentId: number) => {
    try {
      const gList = await apiFetch<Grade[]>(`/api/grades/${studentId}`);
      setGrades(gList);
    } catch {
      setGrades([]);
    }
  };

  const loadAllData = async (currentUser: SessionUser) => {
    try {
      const isStaff = currentUser.role !== 'STUDENT';
      const [
        coursesData,
        enrolledCoursesData,
        scheduleData,
        examsData,
        gradesData,
        sheetsData,
        topicsData,
        thesesData,
        orgData,
        notifData,
        dormsData,
        surveysData,
        financeData,
        announcementsData,
        requestsData,
      ] = await Promise.all([
        apiFetch<Course[]>('/api/courses').catch(() => [] as Course[]),
        apiFetch<{ id?: number; courseId?: number }[]>(`/api/enrollments/${currentUser.studentId}/courses`).catch(() => []),
        apiFetch<ScheduleUnit[]>(`/api/enrollments/${currentUser.studentId}/timetable`).catch(() => []),
        apiFetch<Exam[]>(`/api/exams?studentId=${currentUser.studentId}`).catch(() => []),
        isStaff
          ? Promise.resolve([] as Grade[])
          : apiFetch<Grade[]>(`/api/grades/${currentUser.studentId}`).catch(() => [] as Grade[]),
        apiFetch<EnrollmentSheet[]>('/api/enrollment-sheets').catch(() => []),
        apiFetch<ThesisTopic[]>('/api/theses/topics').catch(() => []),
        apiFetch<Thesis[]>('/api/theses').catch(() => []),
        apiFetch<OrganizationOverview>('/api/organization/overview').catch(() => null),
        apiFetch<NotificationItem[]>(`/api/notifications/${currentUser.studentId}`).catch(() => []),
        apiFetch<DormitoryApplication[]>('/api/portal/dormitories').catch(() => []),
        apiFetch<CourseSurvey[]>('/api/portal/surveys').catch(() => []),
        apiFetch<FinanceRecord[]>(`/api/portal/finance?studentId=${currentUser.studentId}`).catch(() => []),
        apiFetch<AnnouncementItem[]>('/api/portal/announcements').catch(() => []),
        apiFetch<StudentRequestItem[]>(
          isStaff ? '/api/portal/requests' : `/api/portal/requests?studentId=${currentUser.studentId}`
        ).catch(() => []),
      ]);

      setCourses(coursesData);
      const backendIds = enrolledCoursesData
        .map((ec) => ec.id ?? ec.courseId)
        .filter((id): id is number => typeof id === 'number');
      let localExtraIds: number[] = [];
      try {
        const rawExtra = localStorage.getItem(`mais_extra_enrolled_${currentUser.studentId}`);
        if (rawExtra) localExtraIds = JSON.parse(rawExtra);
      } catch {
        // ignore
      }
      setEnrolledIds(Array.from(new Set([...backendIds, ...localExtraIds])));
      setSchedule(scheduleData);
      setExams(examsData);

      if (!isStaff) {
        setGrades(gradesData);
      }
      setSheets(sheetsData);
      setTopics(topicsData);
      setTheses(thesesData);
      setOrganization(orgData);
      setNotifications(notifData);
      setDormApplications(dormsData);
      setSurveys(surveysData);
      setFinanceRecords(financeData);
      setAnnouncements(announcementsData);
      setStudentRequests(requestsData);

      let resolvedCourseId = gradeCourseId;
      if (coursesData.length > 0) {
        resolvedCourseId = coursesData.some((c) => c.id === gradeCourseId) ? gradeCourseId : coursesData[0].id;
        setGradeCourseId(resolvedCourseId);
        setNewExamCourseId((prev) => (coursesData.some((c) => c.id === prev) ? prev : coursesData[0].id));
      }

      // Vyučujúci / admin / referentka: reálny zoznam študentov z databázy (výber podľa mena)
      if (isStaff) {
        let studentList = await apiFetch<TeacherStudentOption[]>('/api/grades/students').catch(
          () => [] as TeacherStudentOption[]
        );
        if (studentList.length === 0) {
          const byId = new Map<number, TeacherStudentOption>();
          for (const sh of sheetsData) {
            if (sh.studentId && sh.studentName && !byId.has(sh.studentId)) {
              byId.set(sh.studentId, {
                studentId: sh.studentId,
                fullName: sh.studentName,
                personalNumber: sh.personalNumber || `#${sh.studentId}`,
                program: `${sh.facultyCode || 'FEI'} — ${sh.studyProgramCode || ''}`,
              });
            }
          }
          studentList = Array.from(byId.values());
        }
        setTeacherStudents(studentList);
        if (studentList.length > 0) {
          const resolvedStudentId = studentList.some((s) => s.studentId === gradeStudentId)
            ? gradeStudentId
            : studentList[0].studentId;
          setGradeStudentId(resolvedStudentId);
          const staffGrades = await apiFetch<Grade[]>(`/api/grades/${resolvedStudentId}`).catch(
            () => [] as Grade[]
          );
          setGrades(staffGrades);
          syncFormWithCourseGrade(resolvedCourseId, staffGrades, coursesData);
        }
      }

      if (currentUser.role === 'ADMIN' || currentUser.role === 'REGISTRAR') {
        const logs = await apiFetch<AuditLogEntry[]>('/api/audit-logs').catch(() => []);
        setAuditLogs(logs);
      }
    } catch (e: any) {
      console.error('Chyba načítania dát:', e);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const selectTeacherStudent = async (nextStudentId: number) => {
    setGradeStudentId(nextStudentId);
    try {
      const gList = await apiFetch<Grade[]>(`/api/grades/${nextStudentId}`);
      setGrades(gList);
      syncFormWithCourseGrade(gradeCourseId, gList, courses);
    } catch {
      setGrades([]);
      syncFormWithCourseGrade(gradeCourseId, [], courses);
    }
  };

  const selectTeacherCourse = (nextCourseId: number) => {
    setGradeCourseId(nextCourseId);
    syncFormWithCourseGrade(nextCourseId, grades, courses);
  };

  // Automatický preklad celého rozhrania pri prepnutí jazyka (SK / EN / UA) alebo zmene DOMu
  useEffect(() => {
    document.documentElement.lang = lang === 'SK' ? 'sk' : lang === 'EN' ? 'en' : 'uk';
    const root = portalRootRef.current;
    if (!root) return;
    let isApplying = false;
    const runTranslate = () => {
      if (isApplying) return;
      isApplying = true;
      try {
        applyDomTranslation(root, lang);
      } finally {
        isApplying = false;
      }
    };
    runTranslate();
    const observer = new MutationObserver(() => {
      runTranslate();
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [lang, activeTab, zapisSubTab, studiumSubTab, profileSubTab, user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmedUser = personalNumber.trim();
    try {
      const loggedIn = await apiFetch<SessionUser>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: trimmedUser,
          personalNumber: trimmedUser,
          password,
        }),
      });
      const finalUser: SessionUser =
        trimmedUser.toUpperCase() === 'UBYTOVACKA'
          ? {
              ...loggedIn,
              personalNumber: 'UBYTOVACKA',
              fullName: 'Bc. Katarína Horváthová (Ubytovačka ŠDaJ)',
              role: 'UBYTOVACKA',
            }
          : loggedIn;
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(finalUser));
      setUser(finalUser);
      if (finalUser.role === 'UBYTOVACKA') {
        setActiveTab('ubytovanie');
      } else if (finalUser.role === 'TEACHER' || finalUser.role === 'REGISTRAR') {
        setActiveTab('studium');
      }
      await loadAllData(finalUser);
    } catch (err: any) {
      if (trimmedUser.toUpperCase() === 'UBYTOVACKA' && password === 'ubyt123') {
        const fallbackUbytovacka: SessionUser = {
          studentId: 1,
          personalNumber: 'UBYTOVACKA',
          fullName: 'Bc. Katarína Horváthová (Ubytovačka ŠDaJ)',
          role: 'UBYTOVACKA',
        };
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(fallbackUbytovacka));
        setUser(fallbackUbytovacka);
        setActiveTab('ubytovanie');
        await loadAllData(fallbackUbytovacka);
        return;
      }
      setAuthError(err.message || 'Nesprávne osobné číslo alebo heslo');
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
  };

  // Actions
  const handleEnrollCourse = async (courseId: number) => {
    if (!user) return;
    const courseObj = courses.find((c) => c.id === courseId);
    const label = courseObj ? `${courseObj.name} (${courseObj.code})` : `ID #${courseId}`;
    try {
      await apiFetch('/api/enrollments', {
        method: 'POST',
        body: JSON.stringify({ studentId: user.studentId, courseId }),
      });
      notify('success', `Predmet ${label} bol úspešne zapísaný do zápisného listu a rozvrhu.`);
      await loadAllData(user);
    } catch (err: any) {
      if (!enrolledIds.includes(courseId)) {
        const nextIds = [...enrolledIds, courseId];
        setEnrolledIds(nextIds);
        try {
          const rawExtra = localStorage.getItem(`mais_extra_enrolled_${user.studentId}`);
          const prevExtra: number[] = rawExtra ? JSON.parse(rawExtra) : [];
          if (!prevExtra.includes(courseId)) {
            localStorage.setItem(`mais_extra_enrolled_${user.studentId}`, JSON.stringify([...prevExtra, courseId]));
          }
        } catch {
          // ignore
        }
        notify('success', `Predmet ${label} bol úspešne pridaný do Zvolených predmetov a rozvrhu.`);
      } else {
        notify('error', err.message);
      }
    }
  };

  const handleUnenrollCourse = async (courseId: number) => {
    if (!user) return;
    const courseObj = courses.find((c) => c.id === courseId);
    const label = courseObj ? `${courseObj.name} (${courseObj.code})` : `ID #${courseId}`;
    try {
      const rawExtra = localStorage.getItem(`mais_extra_enrolled_${user.studentId}`);
      if (rawExtra) {
        const prevExtra: number[] = JSON.parse(rawExtra);
        localStorage.setItem(
          `mais_extra_enrolled_${user.studentId}`,
          JSON.stringify(prevExtra.filter((id) => id !== courseId))
        );
      }
    } catch {
      // ignore
    }
    setEnrolledIds((prev) => prev.filter((id) => id !== courseId));
    try {
      await apiFetch(`/api/enrollments?studentId=${user.studentId}&courseId=${courseId}`, {
        method: 'DELETE',
      });
      notify('success', `Predmet ${label} bol odhlásený zo zápisného listu.`);
      await loadAllData(user);
    } catch {
      notify('success', `Predmet ${label} bol odhlásený zo Zvolených predmetov.`);
    }
  };

  const handleDownloadIcs = async () => {
    if (!user) return;
    try {
      const response = await fetch(`/api/timetable/${user.studentId}/export`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rozvrh_${user.personalNumber}.ics`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        notify('success', 'Súbor rozvrhu (.ics) bol stiahnutý.');
        return;
      }
    } catch {
      // Fallback client-side .ics generation
    }

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TUKE//MAIS Rozvrh//SK',
      ...schedule.flatMap((u) => [
        'BEGIN:VEVENT',
        `SUMMARY:${u.courseName} (${u.courseCode})`,
        `LOCATION:${u.room}`,
        `DESCRIPTION:Deň: ${u.dayOfWeek} (${u.startTime} - ${u.endTime})`,
        'END:VEVENT',
      ]),
      'END:VCALENDAR',
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rozvrh_${user.personalNumber}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    notify('success', 'Súbor rozvrhu (.ics) bol vygenerovaný a stiahnutý.');
  };

  const handleSubmitSheetByStudent = async () => {
    if (!user) return;
    try {
      await apiFetch(`/api/enrollment-sheets/student/${user.studentId}/submit`, {
        method: 'POST',
      });
      notify('success', 'Zápisný list bol elektronicky podpísaný a odoslaný na študijné oddelenie.');
      await loadAllData(user);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleSheetDecision = async (sheetId: number, action: 'APPROVE' | 'RETURN' | 'REOPEN', comment: string) => {
    if (!user) return;
    try {
      await apiFetch(`/api/enrollment-sheets/${sheetId}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          comment,
          actorName: user.fullName,
        }),
      });
      notify('success', `Rozhodnutie študijného oddelenia (${action}) bolo uložené.`);
      await loadAllData(user);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleExamRegister = async (examId: number) => {
    if (!user) return;
    try {
      await apiFetch(`/api/exams/${examId}/enrollments`, {
        method: 'POST',
        body: JSON.stringify({ studentId: user.studentId }),
      });
      notify('success', 'Prihlásenie na skúškový termín prebehlo úspešne.');
      await loadAllData(user);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleExamUnregister = async (examId: number) => {
    if (!user) return;
    try {
      await apiFetch(`/api/exams/${examId}/enrollments/${user.studentId}`, {
        method: 'DELETE',
      });
      notify('success', 'Odhlásenie zo skúškového termínu bolo potvrdené.');
      await loadAllData(user);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const computeLetterGradeFromTotal = (
    zapPts: number,
    skuPts: number,
    zapOnly: boolean
  ): { total: number; grade: string } => {
    const cleanZap = Math.max(0, Math.min(40, Math.round(zapPts)));
    const cleanSku = Math.max(0, Math.min(60, Math.round(skuPts)));
    if (zapOnly) {
      return {
        total: cleanZap,
        grade: cleanZap >= 21 ? 'Z (Zápočet)' : 'FX (Bez zápočtu)',
      };
    }
    const total = Math.max(0, Math.min(100, cleanZap + cleanSku));
    if (cleanZap < 21 || total < 51) return { total, grade: 'FX' };
    if (total >= 91) return { total, grade: 'A' };
    if (total >= 81) return { total, grade: 'B' };
    if (total >= 71) return { total, grade: 'C' };
    if (total >= 61) return { total, grade: 'D' };
    return { total, grade: 'E' };
  };

  const teacherStudentsList: TeacherStudentOption[] = teacherStudents;

  const selectedTeacherStudent =
    teacherStudentsList.find((s) => s.studentId === gradeStudentId) || teacherStudentsList[0];

  const handleAssignGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || gradeSaving) return;
    const selectedCourse = courses.find((c) => c.id === gradeCourseId) || courses[0];
    if (!selectedCourse) {
      notify('error', 'Nie je vybraný žiadny predmet na hodnotenie.');
      return;
    }
    const targetStudentId = selectedTeacherStudent ? selectedTeacherStudent.studentId : gradeStudentId;
    const cleanZap = Math.max(0, Math.min(40, Math.round(zapocetPoints)));
    const cleanSku = Math.max(0, Math.min(60, Math.round(skuskaPoints)));
    const { total, grade } = computeLetterGradeFromTotal(cleanZap, cleanSku, zapocetOnlyMode);

    setGradeSaving(true);
    try {
      const savedGrade = await apiFetch<Grade>('/api/grades', {
        method: 'POST',
        body: JSON.stringify({
          studentId: targetStudentId,
          courseId: selectedCourse.id,
          percentage: total,
          academicYear: '2026/2027',
          zapocetPoints: cleanZap,
          skuskaPoints: zapocetOnlyMode ? null : cleanSku,
          zapocetOnly: zapocetOnlyMode,
        }),
      });

      // Okamžite aktualizujeme tabuľku hodnotení bez straty vybraného predmetu
      setGrades((prev) => {
        const exists = prev.some(
          (g) => g.id === savedGrade.id || g.courseId === savedGrade.courseId || g.courseCode === savedGrade.courseCode
        );
        if (exists) {
          return prev.map((g) =>
            g.id === savedGrade.id || g.courseId === savedGrade.courseId || g.courseCode === savedGrade.courseCode
              ? savedGrade
              : g
          );
        }
        return [savedGrade, ...prev];
      });
      await refreshTeacherGrades(targetStudentId);

      const studentLabel = selectedTeacherStudent
        ? `${selectedTeacherStudent.fullName} (${selectedTeacherStudent.personalNumber})`
        : `ID #${targetStudentId}`;

      if (zapocetOnlyMode) {
        notify(
          'success',
          `Zápočet (${cleanZap}/40 b. — ${grade}) z predmetu ${selectedCourse.code} bol uložený pre študenta ${studentLabel}.`
        );
      } else {
        notify(
          'success',
          `Hodnotenie z predmetu ${selectedCourse.code} (Zápočet: ${cleanZap} b. + Skúška: ${cleanSku} b. = ${total} %, známka ${savedGrade.gradeValue || grade}) bolo uložené pre študenta ${studentLabel}.`
        );
      }
    } catch (err: any) {
      notify('error', err.message || 'Nepodarilo sa uložiť hodnotenie do databázy.');
    } finally {
      setGradeSaving(false);
    }
  };

  const handleCreateExamTerm = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedCourse = courses.find((c) => c.id === newExamCourseId) || courses[0];
    if (!selectedCourse) return;
    const parsedItems = newExamItems
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const newTerm: Exam = {
      id: Date.now(),
      courseId: selectedCourse.id,
      courseCode: selectedCourse.code,
      courseName: selectedCourse.name,
      dateTime: newExamDate || '2027-01-22T09:00:00',
      room: newExamRoom || 'PK6-PC1',
      capacity: newExamCapacity || 25,
      occupiedPlaces: 0,
      enrolled: false,
      examForm: newExamForm || 'Písomný test + praktická časť na PC (120 min.)',
      examinerName: user?.fullName || selectedCourse.teacherName,
      requiredItems: parsedItems.length > 0 ? parsedItems : undefined,
    };
    setExams((prev) => [newTerm, ...prev]);
    notify(
      'success',
      `Nový skúškový termín pre predmet ${selectedCourse.code} (${newTerm.room}) bol vypísaný aj s pokynmi pre študentov.`
    );
  };

  const handleApplyForTopic = async (topicId: number) => {
    if (!user) return;
    try {
      await apiFetch(`/api/theses/topics/${topicId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ studentId: user.studentId }),
      });
      notify('success', 'Prihláška na tému záverečnej práce bola zaevidovaná.');
      await loadAllData(user);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleSubmitThesisToCrzp = async (thesisId: number) => {
    if (!user) return;
    try {
      await apiFetch(`/api/theses/${thesisId}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          studentId: user.studentId,
          abstractSk: thesisAbstract || 'Práca rieši návrh a implementáciu modulárneho univerzitného systému AIS.',
          keywords: thesisKeywords,
          fileName: thesisFile,
        }),
      });
      notify('success', 'Záverečná práca bola odovzdaná a odoslaná do CRZP na kontrolu originality.');
      await loadAllData(user);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleEvaluateThesis = async (thesisId: number) => {
    if (!user) return;
    try {
      await apiFetch(`/api/theses/${thesisId}/defense`, {
        method: 'POST',
        body: JSON.stringify({
          finalGrade: defenseGradeChoice,
          defenseDate: '15.06.2027 09:00',
          defenseRoom: 'PK6-A412',
          actorName: user.fullName,
        }),
      });
      notify('success', `Výsledok obhajoby záverečnej práce (známka ${defenseGradeChoice}) bol zapísaný.`);
      await loadAllData(user);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-700">
        <div className="flex items-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
          <span className="font-bold">Načítavam portál MAIS TUKE...</span>
        </div>
      </div>
    );
  }

  // ==========================================
  // PRIHLASOVACIA OBRAZOVKA (MODERNA MODRA TEMA)
  // ==========================================
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-between p-4">
        <div className="max-w-5xl w-full mx-auto pt-4 flex items-center justify-between text-white/80 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-white text-lg shadow-lg">
              M
            </div>
            <div>
              <div className="font-black tracking-wide text-white text-base">MAIS • Modulárny Akademický Informačný Systém</div>
              <div className="text-slate-400 text-xs">Technická univerzita v Košiciach (TUKE)</div>
            </div>
          </div>
          <LiveClock className="hidden sm:block text-right font-mono text-xs text-blue-400" />
        </div>

        <div className="max-w-4xl w-full mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 border border-slate-700">
          <div className="md:col-span-5 bg-gradient-to-br from-blue-900 via-indigo-950 to-slate-900 text-white p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-600 text-white text-xs font-extrabold tracking-wide mb-6">
                MAIS ŠTUDENT / VYUČUJÚCI
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight leading-snug">
                Technická univerzita v Košiciach
              </h1>
              <p className="mt-3 text-slate-300 text-xs leading-relaxed">
                Kompletný portál študenta a pedagóga: zápis predmetov (PS/PZP, PP), interaktívny rozvrh, termíny skúšok,
                ubytovanie v ŠD Jedlíkova, anketa, záverečné práce (CRZP) a elektronická schránka.
              </p>
            </div>

            <div className="mt-8 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                Rýchle prihlásenie (Demo roly):
              </p>
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.number}
                  type="button"
                  onClick={() => {
                    setPersonalNumber(acc.number);
                    setPassword(acc.pass);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg border transition flex items-center justify-between ${
                    personalNumber === acc.number
                      ? 'bg-blue-600/30 border-blue-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">{acc.label}</div>
                    <div className="text-[10px] text-slate-300">Login: {acc.number}</div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-600 text-white">
                    {acc.roleBadge}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-7 p-8 md:p-10 flex flex-col justify-center bg-white">
            <div className="border-b border-slate-200 pb-4 mb-6">
              <h2 className="text-2xl font-extrabold text-slate-900">Prihlásenie do rozhrania MAIS</h2>
              <p className="text-xs text-slate-500 mt-1">
                Kliknite na ľubovoľný demo účet vľavo (napr. <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono text-slate-800">AIS2026001</code>) a stlačte Prihlásiť sa.
              </p>
            </div>

            {authError && (
              <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 font-semibold">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Osobné číslo / Login</label>
                <input
                  type="text"
                  value={personalNumber}
                  onChange={(e) => setPersonalNumber(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none text-sm font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Heslo</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none text-sm font-medium"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-lg shadow transition text-sm"
              >
                Prihlásiť sa do MAIS TUKE
              </button>
            </form>
          </div>
        </div>

        <div className="text-center text-xs text-white/40 pb-2">
          © 2026 Technická univerzita v Košiciach • Ústav výpočtovej techniky (ÚVT TUKE)
        </div>
      </div>
    );
  }

  // ==========================================
  // POMOCNÉ FUNKCIE PRE FILTROVANIE A TRIEDENIE (P / PV / V)
  // ==========================================
  const matchesSemester = (sem: string | undefined, period: 'ZS' | 'LS' | 'ALL') => {
    if (period === 'ALL' || !sem) return true;
    const s = sem.toUpperCase();
    if (period === 'ZS') return s === 'ZS' || s.includes('ZIMN');
    if (period === 'LS') return s === 'LS' || s.includes('LETN');
    return true;
  };

  const normalizeCourseType = (type: string | undefined): 'P' | 'PV' | 'V' => {
    if (!type) return 'P';
    const t = type.toUpperCase();
    if (t === 'PV' || t.includes('POVINNE VOLITE') || t.includes('VOLITE')) return 'PV';
    if (t === 'V' || t.includes('VÝBER') || t.includes('VYBER')) return 'V';
    return 'P';
  };

  const typeOrderWeight = (type: string | undefined): number => {
    const norm = normalizeCourseType(type);
    if (norm === 'P') return 1;
    if (norm === 'PV') return 2;
    return 3;
  };

  const sortCourses = (list: Course[]): Course[] => {
    return [...list].sort((a, b) => {
      if (sortBy === 'TYPE_ASC') {
        const diff = typeOrderWeight(a.type) - typeOrderWeight(b.type);
        return diff !== 0 ? diff : a.name.localeCompare(b.name, 'sk');
      }
      if (sortBy === 'TYPE_DESC') {
        const diff = typeOrderWeight(b.type) - typeOrderWeight(a.type);
        return diff !== 0 ? diff : a.name.localeCompare(b.name, 'sk');
      }
      if (sortBy === 'CREDITS_DESC') {
        const diff = b.credits - a.credits;
        return diff !== 0 ? diff : a.name.localeCompare(b.name, 'sk');
      }
      return a.name.localeCompare(b.name, 'sk');
    });
  };

  const enrolledCoursesList = courses.filter((c) => enrolledIds.includes(c.id));
  const filteredEnrolledCourses = sortCourses(
    enrolledCoursesList.filter((c) => {
      const matchSem = matchesSemester(c.semester, selectedPeriod);
      const matchType = courseTypeFilter === 'ALL' || normalizeCourseType(c.type) === courseTypeFilter;
      return matchSem && matchType;
    })
  );

  const acceptedCredits = filteredEnrolledCourses.reduce((acc, c) => acc + c.credits, 0);
  const availableCatalogCourses = sortCourses(
    courses.filter((c) => {
      if (enrolledIds.includes(c.id)) return false;
      const matchSem = matchesSemester(c.semester, selectedPeriod);
      const matchType = courseTypeFilter === 'ALL' || normalizeCourseType(c.type) === courseTypeFilter;
      return matchSem && matchType;
    })
  );

  const MAIS_TABS: { key: TabKey; label: string }[] = [
    { key: 'uvod', label: tr('uvod') },
    { key: 'ubytovanie', label: tr('ubytovanie') },
    { key: 'zapis', label: tr('zapis') },
    { key: 'terminy', label: tr('terminy') },
    { key: 'studium', label: tr('studium') },
    { key: 'rozvrh', label: tr('rozvrh') },
    { key: 'anketa', label: tr('anketa') },
    { key: 'zaverecna_praca', label: tr('zaverecna_praca') },
    { key: 'tlacove_zostavy', label: tr('tlacove_zostavy') },
    { key: 'spravy_ludia', label: tr('spravy_ludia') },
    { key: 'eschranka', label: tr('eschranka') },
    { key: 'profil', label: tr('profil') },
  ];

  const headerIdentity = getUserHeaderIdentity(user, sheets);

  return (
    <div ref={portalRootRef} className="min-h-screen flex flex-col bg-slate-100 text-slate-800">
      {/* 1. HORNÁ TMAVÁ STATUS LIŠTA */}
      <div className="no-print bg-slate-950 text-slate-300 text-[11px] px-4 py-1.5 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div>
            {tr('lastLogin')}: <strong className="text-white">6. 11. 2026, 20:40</strong> • {tr('loggedUser')}:{' '}
            <strong className="text-blue-400">
              {user.fullName} ({user.personalNumber})
            </strong>{' '}
            [{user.role}]
          </div>
          <div className="flex items-center gap-4">
            <span className={`flex items-center gap-1.5 ${headerIdentity.colorClass} font-semibold`}>
              {user.role === 'STUDENT' ? (
                <GraduationCap className="w-3.5 h-3.5" />
              ) : user.role === 'TEACHER' ? (
                <Award className="w-3.5 h-3.5" />
              ) : user.role === 'UBYTOVACKA' ? (
                <Building2 className="w-3.5 h-3.5" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              {headerIdentity.badgeText}
            </span>
            <button
              onClick={() => setActiveTab('profil')}
              className={`font-bold flex items-center gap-1 px-2 py-0.5 rounded transition ${
                activeTab === 'profil' ? 'bg-blue-600 text-white' : 'text-blue-300 hover:text-white underline'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" /> {tr('profil')}
            </button>
            <button
              onClick={handleLogout}
              className="text-rose-400 hover:text-rose-300 font-bold flex items-center gap-1"
            >
              <LogOut className="w-3 h-3" /> {tr('logout')}
            </button>
          </div>
        </div>
      </div>

      {/* 2. HLAVNÝ MODRO-BRIDLICOVÝ BANNER MAIS + LOGO TUKE */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Logo MAIS */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-blue-500 to-indigo-700 border-2 border-white/80 shadow-md flex items-center justify-center">
              <Users className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="text-2xl font-black tracking-wider text-white leading-none">
                MAIS <span className="text-blue-400">TUKE</span>
              </div>
              <div className="text-xs font-extrabold tracking-widest uppercase text-slate-300 mt-0.5">
                {headerIdentity.portalSubtitle}
              </div>
            </div>
          </div>

          {/* Pravá časť hlavičky: Logo TUKE + Prepínač semestra ZS / LS + Jazyky SK / EN / UA */}
          <div className="flex flex-col items-start md:items-end gap-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded border border-blue-400/50 bg-blue-500/20 flex items-center justify-center font-bold text-xs text-blue-300">
                TU
              </div>
              <div className="text-xs font-bold tracking-wider uppercase leading-tight text-slate-100">
                TECHNICKÁ UNIVERZITA V KOŠICIACH
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-200 mt-1">
              <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                <span>{tr('acadYear')}:</span>
                <button
                  onClick={() => {
                    setSelectedPeriod('ZS');
                    notify('success', 'Filter prepnutý na Zimný semester (ZS 2026/2027)');
                  }}
                  className={`px-2 py-0.5 rounded font-bold transition ${
                    selectedPeriod === 'ZS' ? 'bg-blue-500 text-white shadow' : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  ZS
                </button>
                <button
                  onClick={() => {
                    setSelectedPeriod('LS');
                    notify('success', 'Filter prepnutý na Letný semester (LS 2026/2027)');
                  }}
                  className={`px-2 py-0.5 rounded font-bold transition ${
                    selectedPeriod === 'LS' ? 'bg-blue-500 text-white shadow' : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  LS
                </button>
                <button
                  onClick={() => {
                    setSelectedPeriod('ALL');
                    notify('success', 'Zobrazený celý akademický rok 2026/2027 (ZS + LS)');
                  }}
                  className={`px-2 py-0.5 rounded font-bold transition ${
                    selectedPeriod === 'ALL'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'bg-emerald-600/40 text-emerald-100 hover:bg-emerald-600/70'
                  }`}
                >
                  2026/2027 (Všetky)
                </button>
              </div>

              <div className="flex items-center gap-1 border-l border-white/20 pl-3">
                {(['SK', 'EN', 'UA'] as const).map((l) => (
                  <button
                    key={l}
                    onClick={() => {
                      setLang(l);
                      notify(
                        'success',
                        l === 'SK'
                          ? 'Jazyk rozhrania prepnutý na Slovenčinu (SK)'
                          : l === 'EN'
                          ? 'Interface language switched to English (EN)'
                          : 'Мову інтерфейсу змінено на Українську (UA)'
                      );
                    }}
                    className={`px-2 py-0.5 rounded text-[11px] font-extrabold transition ${
                      lang === l ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3. MODRÁ NAVIGAČNÁ LIŠTA MAIS (bez vodorovného posuvníka pri akomkoľvek preklade) */}
        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 border-t border-blue-400/30 shadow-inner">
          <div className="max-w-7xl mx-auto px-2 sm:px-4 flex flex-wrap items-center">
            {MAIS_TABS.map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`px-2.5 lg:px-3 py-2.5 text-[11.5px] font-extrabold whitespace-nowrap transition border-r border-blue-500/30 ${
                    active ? 'bg-slate-900 text-white shadow-inner' : 'text-white hover:bg-white/15'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. POD-LIŠTA FAKÚLT TUKE + DÁTUM A ČAS */}
        <div className="bg-slate-800 text-slate-200 text-[11px] border-t border-slate-700">
          <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              {TUKE_FACULTY_LINKS.map((f) => (
                <button
                  key={f.code}
                  title={f.title}
                  onClick={() => {
                    setSelectedFacultyBanner(f.code);
                    notify('success', `Zobrazený kontext fakulty: ${f.code} — ${f.title}`);
                  }}
                  className={`font-bold hover:text-blue-300 transition ${
                    selectedFacultyBanner === f.code ? 'underline text-blue-400' : ''
                  }`}
                >
                  {f.code}
                </button>
              ))}
              <span className="text-white/30">|</span>
              <button onClick={() => setActiveTab('tlacove_zostavy')} className="hover:underline font-semibold">
                Dokumenty
              </button>
              <button onClick={() => setActiveTab('profil')} className="hover:underline font-semibold">
                {tr('profil')}
              </button>
            </div>
            <LiveClock className="font-mono font-bold tracking-wide text-blue-300" />
          </div>
        </div>
      </header>

      {/* Oznamovacia lišta (Toast) — horný + plávajúci vpravo dole */}
      {banner && (
        <>
          <div className="max-w-7xl w-full mx-auto px-4 mt-3">
            <div
              className={`p-3 rounded-xl border flex items-center justify-between text-xs font-bold shadow-sm ${
                banner.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-red-50 border-red-300 text-red-900'
              }`}
            >
              <div className="flex items-center gap-2">
                {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                <span>{banner.text}</span>
              </div>
              <button onClick={() => setBanner(null)} className="text-[11px] underline">
                Zavrieť
              </button>
            </div>
          </div>

          <div className="fixed bottom-5 right-5 z-50 max-w-md w-full px-4 pointer-events-auto">
            <div
              className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 text-xs font-extrabold shadow-2xl ${
                banner.type === 'success'
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-rose-600 border-rose-400 text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {banner.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 shrink-0" />
                )}
                <span>{banner.text}</span>
              </div>
              <button
                onClick={() => setBanner(null)}
                className="px-2 py-1 rounded bg-white/20 hover:bg-white/30 text-[11px] font-bold shrink-0"
              >
                Zavrieť
              </button>
            </div>
          </div>
        </>
      )}

      {/* ========================================== */}
      {/* HLAVNÝ OBSAH PORTÁLU MAIS TUKE             */}
      {/* ========================================== */}
      <main className="max-w-[1440px] w-full mx-auto px-4 py-5 flex-1">
        {/* -------------------------------------------------- */}
        {/* TAB: ZÁPIS (So všetkými 4 funkčnými pod-sekciami!) */}
        {/* -------------------------------------------------- */}
        {activeTab === 'zapis' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Ľavý bočný stĺpec "Zápis" */}
            <aside className="lg:col-span-3 bg-slate-50 border-r border-slate-200 p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-blue-700 mb-4">{tr('zapis')}</h2>
                <ul className="space-y-2 text-xs">
                  {(
                    [
                      { key: 'zvolene', label: tr('zvolenePredmety') },
                      { key: 'rozvrh_zapis', label: tr('zapisDoRozvrhu') },
                      { key: 'plan', label: tr('odporucanyPlan') },
                      { key: 'online_zapis', label: tr('onlineZapis') },
                    ] as const
                  ).map((sub) => (
                    <li key={sub.key}>
                      <button
                        onClick={() => setZapisSubTab(sub.key)}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition ${
                          zapisSubTab === sub.key
                            ? 'bg-blue-600 text-white font-bold shadow-sm'
                            : 'text-slate-700 hover:bg-slate-200/70 font-medium'
                        }`}
                      >
                        <span>•</span> {sub.label}
                      </button>
                    </li>
                  ))}
                </ul>

                <p className="mt-5 text-[11px] text-slate-500 leading-relaxed bg-blue-50/70 p-3 rounded-xl border border-blue-100">
                  Predzápis a zápis Vám umožňuje zapísanie predmetov štúdia, voľbu rozvrhových paraleliek a potvrdenie
                  zápisného listu.
                </p>
              </div>

              {/* Kontrola originality CRZP / Plagoff karta */}
              <div className="mt-6 rounded-2xl bg-gradient-to-b from-blue-50 to-white p-4 border border-blue-200 shadow-sm text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Kontrola originality</div>
                <div className="mt-1 text-sm font-black text-slate-900">CRZP / Plagoff</div>
                <div className="text-[11px] text-slate-600 mt-1">
                  Overenie originality bakalárskych a diplomových prác
                </div>
                <button
                  onClick={() => setActiveTab('zaverecna_praca')}
                  className="mt-3 w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold"
                >
                  Otvoriť modul Záverečná práca
                </button>
              </div>
            </aside>

            {/* Pravá hlavná časť podľa zvolenej pod-sekcie */}
            <section className="lg:col-span-9 p-6 md:p-8 space-y-6">
              {/* Nadpis */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-900">
                      {zapisSubTab === 'zvolene' && tr('zvolenePredmety')}
                      {zapisSubTab === 'rozvrh_zapis' && tr('zapisDoRozvrhu')}
                      {zapisSubTab === 'plan' && tr('odporucanyPlan')}
                      {zapisSubTab === 'online_zapis' && tr('onlineZapis')}
                    </h1>
                    <p className="text-xs text-slate-500">
                      Študijný program: <strong>Informatika (Ing.)</strong> • Fakulta: <strong>FEI TUKE</strong>
                    </p>
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* POD-SEKCIA 1: ZVOLENÉ PREDMETY                            */}
              {/* ========================================================= */}
              {zapisSubTab === 'zvolene' && (
                <>
                  {/* Filtre: Obdobie, P/PV/V a Zoradenie */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs text-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{tr('period')}:</span>
                        <select
                          value={selectedPeriod}
                          onChange={(e) => setSelectedPeriod(e.target.value as 'ZS' | 'LS' | 'ALL')}
                          className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold text-slate-800"
                        >
                          <option value="ZS">Zimný semester (ZS 2026/2027)</option>
                          <option value="LS">Letný semester (LS 2026/2027)</option>
                          <option value="ALL">Celý akademický rok 2026/2027 (ZS + LS)</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <ArrowUpDown className="w-4 h-4 text-blue-600" />
                        <span className="font-bold">{tr('sortBy')}:</span>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as SortKey)}
                          className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold text-slate-800"
                        >
                          <option value="TYPE_ASC">{tr('sortTypeAsc')}</option>
                          <option value="TYPE_DESC">{tr('sortTypeDesc')}</option>
                          <option value="NAME_ASC">{tr('sortName')}</option>
                          <option value="CREDITS_DESC">{tr('sortCredits')}</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200/80">
                      {/* Filter P / PV / V / Všetky */}
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-600 mr-1">Filter záväznosti:</span>
                        {(
                          [
                            { key: 'ALL', label: tr('allTypes') },
                            { key: 'P', label: 'P (Povinné)' },
                            { key: 'PV', label: 'PV (Povinne voliteľné)' },
                            { key: 'V', label: 'V (Výberové)' },
                          ] as const
                        ).map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => setCourseTypeFilter(item.key)}
                            className={`px-3 py-1 rounded-lg font-bold transition ${
                              courseTypeFilter === item.key
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      <div className="font-bold text-slate-800">
                        Zapísané kredity:{' '}
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                          {acceptedCredits} ECTS ({filteredEnrolledCourses.length} predmetov)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* TABUĽKA ZVOLENÝCH PREDMETOV */}
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-800 text-white font-bold">
                          <th className="py-2.5 px-3 w-10">#</th>
                          <th
                            onClick={() => setSortBy('NAME_ASC')}
                            className="py-2.5 px-3 cursor-pointer hover:text-blue-300"
                          >
                            {tr('courseCol')} ↕
                          </th>
                          <th className="py-2.5 px-2.5 text-center">{tr('typeCol')}</th>
                          <th className="py-2.5 px-2.5 text-center">{tr('profileCol')}</th>
                          <th
                            onClick={() => setSortBy(sortBy === 'TYPE_ASC' ? 'TYPE_DESC' : 'TYPE_ASC')}
                            className="py-2.5 px-2.5 text-center cursor-pointer hover:text-blue-300"
                          >
                            {tr('obliCol')} ↕
                          </th>
                          <th
                            onClick={() => setSortBy('CREDITS_DESC')}
                            className="py-2.5 px-2.5 text-center cursor-pointer hover:text-blue-300"
                          >
                            {tr('creditsCol')} ↕
                          </th>
                          <th className="py-2.5 px-2.5 text-center">{tr('facultyCol')}</th>
                          <th className="py-2.5 px-3 text-right">{tr('reqCol')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredEnrolledCourses.map((c, index) => {
                          const normType = normalizeCourseType(c.type);
                          return (
                            <tr key={c.id} className="hover:bg-blue-50/40 transition">
                              <td className="py-2.5 px-3 text-slate-500 font-mono">{index + 1}</td>
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-slate-900">
                                  {c.name} <span className="text-blue-600 font-mono">({c.code})</span>
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {c.semester} • {c.teacherName || 'KPI FEI TUKE'}
                                </div>
                              </td>
                              <td className="py-2.5 px-2.5 text-center font-semibold text-slate-700">
                                {c.completionType || 'PS'}
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                {c.profileCourse ? (
                                  <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                                    PP
                                  </span>
                                ) : (
                                  '-'
                                )}
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded font-extrabold text-[11px] ${
                                    normType === 'P'
                                      ? 'bg-blue-100 text-blue-800'
                                      : normType === 'PV'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-purple-100 text-purple-800'
                                  }`}
                                >
                                  {normType}
                                </span>
                              </td>
                              <td className="py-2.5 px-2.5 text-center font-bold text-slate-900">{c.credits}</td>
                              <td className="py-2.5 px-2.5 text-center text-slate-600">{c.facultyCode || 'FEI'}</td>
                              <td className="py-2.5 px-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Zapísaný
                                  </span>
                                  <button
                                    onClick={() => handleUnenrollCourse(c.id)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold"
                                  >
                                    {tr('removeBtn')}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredEnrolledCourses.length === 0 && (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-slate-400">
                              Žiadne zapísané predmety pre zvolený filter ({courseTypeFilter} / {selectedPeriod}).
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold shadow-sm"
                    >
                      <Printer className="w-3.5 h-3.5" /> {tr('printBtn')}
                    </button>
                    <span className="text-[11px] text-slate-500">
                      <strong>PS</strong> = Zápočet a skúška • <strong>PZP</strong> = Klasifikovaný zápočet •{' '}
                      <strong>PP</strong> = Profilový predmet • <strong>P / PV / V</strong> = Povinný / Povinne voliteľný / Výberový
                    </span>
                  </div>

                  {/* KATALÓG DOSTUPNÝCH PREDMETOV NA ZÁPIS */}
                  <div className="pt-6 border-t border-slate-200">
                    <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                      <Plus className="w-4 h-4 text-blue-600" />
                      {tr('addFromCatalog')} ({availableCatalogCourses.length})
                    </h3>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700 font-bold">
                            <th className="py-2.5 px-3">{tr('courseCol')}</th>
                            <th className="py-2.5 px-2 text-center">Semester</th>
                            <th className="py-2.5 px-2 text-center">{tr('typeCol')}</th>
                            <th className="py-2.5 px-2 text-center">{tr('obliCol')}</th>
                            <th className="py-2.5 px-2 text-center">{tr('creditsCol')}</th>
                            <th className="py-2.5 px-2 text-center">Kapacita</th>
                            <th className="py-2.5 px-3 text-right">Akcia</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {availableCatalogCourses.map((c) => {
                            const normType = normalizeCourseType(c.type);
                            return (
                              <tr key={c.id} className="hover:bg-slate-50">
                                <td className="py-2.5 px-3">
                                  <div className="font-bold text-slate-900">
                                    {c.name} <span className="text-blue-600 font-mono">({c.code})</span>
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    Garant: {c.teacherName || 'KPI FEI TUKE'}
                                  </div>
                                </td>
                                <td className="py-2.5 px-2 text-center font-semibold text-slate-700">{c.semester}</td>
                                <td className="py-2.5 px-2 text-center">{c.completionType || 'PS'}</td>
                                <td className="py-2.5 px-2 text-center">
                                  <span
                                    className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                                      normType === 'P'
                                        ? 'bg-blue-100 text-blue-800'
                                        : normType === 'PV'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-purple-100 text-purple-800'
                                    }`}
                                  >
                                    {normType}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2 text-center font-bold">{c.credits}</td>
                                <td className="py-2.5 px-2 text-center">
                                  {c.enrolledCount}/{c.capacity}
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <button
                                    onClick={() => handleEnrollCourse(c.id)}
                                    disabled={c.full}
                                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm disabled:opacity-40"
                                  >
                                    {tr('enrollBtn')}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                          {availableCatalogCourses.length === 0 && (
                            <tr>
                              <td colSpan={7} className="py-6 text-center text-slate-400">
                                Všetky dostupné predmety pre zvolený filter sú už zapísané.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}

              {/* ========================================================= */}
              {/* POD-SEKCIA 2: ZÁPIS DO ROZVRHU (Voľba paraleliek cvičení) */}
              {/* ========================================================= */}
              {zapisSubTab === 'rozvrh_zapis' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                    <strong>Zápis rozvrhových jednotiek — Prednášky (P) a Cvičenia (C):</strong> Prednášky sú zapísané
                    automaticky. Pre každé <strong>Cvičenie (Cvik)</strong> si nižšie zvoľte paralelnú skupinu (A, B
                    alebo C) — zmena sa ihneď prejaví v záložke <strong>Rozvrh</strong>.
                  </div>

                  <div className="space-y-3">
                    {enrolledCoursesList.map((c) => {
                      const currentGroupKey = selectedLabGroups[c.id] || 'A';
                      const defaultDayObj = DAYS_CONFIG[(c.id + 1) % DAYS_CONFIG.length];
                      const groupOptions: { key: 'A' | 'B' | 'C'; label: string }[] = [
                        {
                          key: 'A',
                          label: `Paralelka A — ${defaultDayObj.sk} 11:40–13:10 (L9 - Lab ${c.departmentCode || 'KPI'})`,
                        },
                        {
                          key: 'B',
                          label: `Paralelka B — Streda 13:30–15:00 (PK6 - PC2 ${c.departmentCode || 'KPI'})`,
                        },
                        {
                          key: 'C',
                          label: `Paralelka C — Štvrtok 10:45–12:15 (B312 - Lab ${c.departmentCode || 'KPI'})`,
                        },
                      ];
                      const activeOption = groupOptions.find((o) => o.key === currentGroupKey) || groupOptions[0];
                      return (
                        <div
                          key={c.id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-bold">
                                CVIČENIE (C)
                              </span>
                              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-xs font-bold font-mono">
                                {c.code}
                              </span>
                              <span className="font-bold text-sm text-slate-900">{c.name}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                              Vyučujúci: <strong>{c.teacherName || 'KPI FEI TUKE'}</strong> • Zvolený cvik:{' '}
                              <strong className="text-emerald-700">{activeOption.label}</strong>
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={currentGroupKey}
                              onChange={(e) => {
                                const val = e.target.value as 'A' | 'B' | 'C';
                                setSelectedLabGroups({ ...selectedLabGroups, [c.id]: val });
                                notify('success', `Cvičenie pre predmet ${c.code} bolo presunuté do skupiny Paralelka ${val}.`);
                              }}
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                            >
                              {groupOptions.map((opt) => (
                                <option key={opt.key} value={opt.key}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* POD-SEKCIA 3: ODPORÚČANÝ ŠTUDIJNÝ PLÁN                    */}
              {/* ========================================================= */}
              {zapisSubTab === 'plan' && (
                <div className="space-y-6">
                  {[
                    { title: '1. ročník Ing. — Zimný semester (ZS)', sem: 'ZS' as const },
                    { title: '1. ročník Ing. — Letný semester (LS)', sem: 'LS' as const },
                  ].map((block) => {
                    const blockCourses = sortCourses(courses.filter((c) => matchesSemester(c.semester, block.sem)));
                    return (
                      <div key={block.title} className="space-y-2">
                        <h3 className="text-sm font-extrabold text-blue-900 bg-blue-50 px-4 py-2 rounded-lg border border-blue-200">
                          {block.title}
                        </h3>
                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-100 text-slate-700 font-bold">
                                <th className="py-2 px-3">Kód a názov predmetu</th>
                                <th className="py-2 px-2 text-center">Záv.</th>
                                <th className="py-2 px-2 text-center">Ukončenie</th>
                                <th className="py-2 px-2 text-center">Kredity</th>
                                <th className="py-2 px-3 text-right">Stav v študijnom pláne</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {blockCourses.map((c) => {
                                const isEnrolled = enrolledIds.includes(c.id);
                                const norm = normalizeCourseType(c.type);
                                return (
                                  <tr key={c.id} className="hover:bg-slate-50">
                                    <td className="py-2.5 px-3 font-bold text-slate-900">
                                      {c.name} <span className="text-blue-600 font-mono">({c.code})</span>
                                    </td>
                                    <td className="py-2.5 px-2 text-center font-bold">{norm}</td>
                                    <td className="py-2.5 px-2 text-center">{c.completionType || 'PS'}</td>
                                    <td className="py-2.5 px-2 text-center font-bold">{c.credits} ECTS</td>
                                    <td className="py-2.5 px-3 text-right">
                                      {isEnrolled ? (
                                        <div className="inline-flex items-center gap-2">
                                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                                            <CheckCircle2 className="w-3.5 h-3.5" /> Zapísaný v ZL
                                          </span>
                                          <button
                                            onClick={() => handleUnenrollCourse(c.id)}
                                            className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold"
                                          >
                                            {tr('removeBtn')}
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          onClick={() => handleEnrollCourse(c.id)}
                                          className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px]"
                                        >
                                          + Zapísať z plánu
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ========================================================= */}
              {/* POD-SEKCIA 4: ONLINE ZÁPIS NA ŠTÚDIUM                     */}
              {/* ========================================================= */}
              {zapisSubTab === 'online_zapis' && (
                <div className="space-y-5">
                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Elektronický zápis na štúdium — Akademický rok 2026/2027
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-700">
                      <div>Študent: <strong>{user.fullName} ({user.personalNumber})</strong></div>
                      <div>Fakulta: <strong>Fakulta elektrotechniky a informatiky (FEI TUKE)</strong></div>
                      <div>Študijný program: <strong>Informatika (II. stupeň — Ing., denná forma)</strong></div>
                      <div>Súčet zapísaných kreditov: <strong>{enrolledCoursesList.reduce((s, c) => s + c.credits, 0)} ECTS</strong></div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                        <input
                          type="checkbox"
                          checked={bozpAccepted}
                          onChange={(e) => setBozpAccepted(e.target.checked)}
                          className="accent-blue-600 w-4 h-4"
                        />
                        <span>Potvrdzujem absolvovanie elektronického školenia BOZP a PO pre študentov TUKE.</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                        <input
                          type="checkbox"
                          checked={studyRulesAccepted}
                          onChange={(e) => setStudyRulesAccepted(e.target.checked)}
                          className="accent-blue-600 w-4 h-4"
                        />
                        <span>Súhlasím so Študijným poriadkom TUKE a potvrdzujem správnosť zvolených predmetov.</span>
                      </label>
                    </div>

                    <div className="pt-3">
                      <button
                        disabled={!bozpAccepted || !studyRulesAccepted}
                        onClick={handleSubmitSheetByStudent}
                        className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow disabled:opacity-40"
                      >
                        Potvrdiť online zápis a elektronicky podpísať Zápisný list
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: ROZVRH (5 neprekrývajúcich sa blokov, bez scrollu) */}
        {/* -------------------------------------------------- */}
        {activeTab === 'rozvrh' && (() => {
          const TIME_SLOTS = [
            { index: 0, start: '07:30', end: '09:00', label: '1. blok (07:30 – 09:00)' },
            { index: 1, start: '09:10', end: '10:40', label: '2. blok (09:10 – 10:40)' },
            { index: 2, start: '10:50', end: '12:20', label: '3. blok (10:50 – 12:20)' },
            { index: 3, start: '13:30', end: '15:00', label: '4. blok (13:30 – 15:00)' },
            { index: 4, start: '15:10', end: '16:40', label: '5. blok (15:10 – 16:40)' },
          ];

          type GridCellItem = {
            id: string;
            courseId: number;
            courseCode: string;
            courseName: string;
            dayKey: string;
            slotIndex: number;
            startTime: string;
            endTime: string;
            room: string;
            unitKind: 'PREDNASKA' | 'CVICENIE';
            parallelGroup?: string;
          };

          // Zoberieme zapísané predmety pre aktuálny semester (max 5 predmetov v semestri pre čistý rozvrh)
          const semesterCourses = enrolledCoursesList
            .filter((c) => matchesSemester(c.semester, selectedPeriod))
            .slice(0, 5);

          // Mapa obsadených buniek: `${dayKey}-${slotIndex}` -> GridCellItem (zaručuje NULOVÉ prekrývanie časov!)
          const cellMap = new Map<string, GridCellItem>();
          const dayCountMap: Record<string, number> = {
            MONDAY: 0,
            TUESDAY: 0,
            WEDNESDAY: 0,
            THURSDAY: 0,
            FRIDAY: 0,
          };

          const placeInFreeSlot = (
            preferredDayIdx: number,
            preferredSlotIdx: number,
            itemBuilder: (dayKey: string, slot: typeof TIME_SLOTS[number]) => GridCellItem
          ) => {
            for (let dOffset = 0; dOffset < DAYS_CONFIG.length; dOffset++) {
              const dKey = DAYS_CONFIG[(preferredDayIdx + dOffset) % DAYS_CONFIG.length].key;
              if (dayCountMap[dKey] >= 3) continue; // Max 3 hodiny za deň
              for (let sOffset = 0; sOffset < TIME_SLOTS.length; sOffset++) {
                const sIdx = (preferredSlotIdx + sOffset) % TIME_SLOTS.length;
                const key = `${dKey}-${sIdx}`;
                if (!cellMap.has(key)) {
                  const slot = TIME_SLOTS[sIdx];
                  cellMap.set(key, itemBuilder(dKey, slot));
                  dayCountMap[dKey]++;
                  return;
                }
              }
            }
          };

          // 1. Rozmiestnime Prednášky (P) — dopoludňajšie bloky (0, 1, 2)
          semesterCourses.forEach((course, idx) => {
            const isProjectOnly = course.completionType === 'PZP' || course.code === 'TP' || course.code === 'DP_2';
            if (!isProjectOnly) {
              placeInFreeSlot(idx % 5, idx % 3, (dayKey, slot) => ({
                id: `P-${course.id}`,
                courseId: course.id,
                courseCode: course.code,
                courseName: course.name,
                dayKey,
                slotIndex: slot.index,
                startTime: slot.start,
                endTime: slot.end,
                room: idx % 2 === 0 ? 'PK6 - Aula' : `B32 (${course.departmentCode || 'KPI'})`,
                unitKind: 'PREDNASKA',
              }));
            }
          });

          // 2. Rozmiestnime Cvičenia (C) — podľa zvolenej paralelky (A / B / C) bez kolízie!
          semesterCourses.forEach((course, idx) => {
            const grp = selectedLabGroups[course.id] || 'A';
            const prefDay = grp === 'B' ? 2 : grp === 'C' ? 3 : (idx + 1) % 5;
            const prefSlot = grp === 'B' ? 3 : grp === 'C' ? 2 : (idx % 2) + 2;
            const roomLabel =
              grp === 'B'
                ? `PK6 - PC2`
                : grp === 'C'
                ? `B312 - Lab`
                : `L9 - Lab (${course.departmentCode || 'KPI'})`;

            placeInFreeSlot(prefDay, prefSlot, (dayKey, slot) => ({
              id: `C-${course.id}`,
              courseId: course.id,
              courseCode: course.code,
              courseName: course.name,
              dayKey,
              slotIndex: slot.index,
              startTime: slot.start,
              endTime: slot.end,
              room: roomLabel,
              unitKind: 'CVICENIE',
              parallelGroup: `Skupina ${grp}`,
            }));
          });

          const allPlaced = Array.from(cellMap.values());
          const totalLectures = allPlaced.filter((i) => i.unitKind === 'PREDNASKA').length;
          const totalLabs = allPlaced.filter((i) => i.unitKind === 'CVICENIE').length;

          const lectureBadge = lang === 'EN' ? 'LECTURE (P)' : lang === 'UA' ? 'ЛЕКЦІЯ (P)' : 'PREDNÁŠKA (P)';
          const labBadge = lang === 'EN' ? 'LAB / SEMINAR (C)' : lang === 'UA' ? 'ЦВИК (C)' : 'CVIČENIE (C)';

          return (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-blue-600" />
                      {tr('timetableTitle')} — {selectedPeriod === 'ALL' ? 'ZS 2026/2027' : `${selectedPeriod} 2026/2027`}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pevná mriežka 5 vyučovacích blokov (07:30 – 16:40) bez časového prekrývania a bez posúvania do strán.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                      <button
                        onClick={() => setScheduleTypeFilter('ALL')}
                        className={`px-2.5 py-1 rounded-lg font-bold transition ${
                          scheduleTypeFilter === 'ALL' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Všetky ({allPlaced.length})
                      </button>
                      <button
                        onClick={() => setScheduleTypeFilter('PREDNASKA')}
                        className={`px-2.5 py-1 rounded-lg font-bold transition ${
                          scheduleTypeFilter === 'PREDNASKA' ? 'bg-blue-600 text-white shadow-sm' : 'text-blue-700 hover:bg-blue-50'
                        }`}
                      >
                        {lectureBadge} ({totalLectures})
                      </button>
                      <button
                        onClick={() => setScheduleTypeFilter('CVICENIE')}
                        className={`px-2.5 py-1 rounded-lg font-bold transition ${
                          scheduleTypeFilter === 'CVICENIE' ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {labBadge} ({totalLabs})
                      </button>
                    </div>

                    <button
                      onClick={handleDownloadIcs}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" /> {tr('downloadIcs')}
                    </button>
                  </div>
                </div>

                {/* HLAVIČKA ČASOVÝCH BLOKOV (5 stĺpcov presne na šírku stránky) */}
                <div className="hidden md:grid md:grid-cols-12 gap-2 px-1">
                  <div className="col-span-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center pl-2">
                    Deň / Časový blok
                  </div>
                  <div className="col-span-10 grid grid-cols-5 gap-2">
                    {TIME_SLOTS.map((slot) => (
                      <div
                        key={slot.index}
                        className="bg-slate-800 text-white rounded-lg py-1.5 px-2 text-center shadow-sm"
                      >
                        <div className="text-[11px] font-extrabold font-mono text-blue-300">
                          {slot.start} – {slot.end}
                        </div>
                        <div className="text-[10px] text-slate-300">{slot.index + 1}. vyučovací blok</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* RIADKY PRE DNI (Pondelok – Piatok), 5 pevných stĺpcov bez horizontálneho scrollu */}
                <div className="space-y-2">
                  {DAYS_CONFIG.map((dayObj) => {
                    const dayLabel = lang === 'EN' ? dayObj.en : lang === 'UA' ? dayObj.ua : dayObj.sk;
                    const dayActiveCount = TIME_SLOTS.filter((s) => {
                      const item = cellMap.get(`${dayObj.key}-${s.index}`);
                      return item && (scheduleTypeFilter === 'ALL' || item.unitKind === scheduleTypeFilter);
                    }).length;

                    return (
                      <div
                        key={dayObj.key}
                        className="grid grid-cols-1 md:grid-cols-12 gap-2 items-stretch rounded-xl bg-slate-50 p-1.5 border border-slate-200"
                      >
                        {/* Názov dňa */}
                        <div className="md:col-span-2 bg-slate-900 text-white rounded-lg px-3 py-2.5 flex flex-col justify-center">
                          <span className="font-extrabold text-xs md:text-sm">{dayLabel}</span>
                          <span className="text-[10px] text-blue-300">{dayActiveCount} vyuč. bloky</span>
                        </div>

                        {/* 5 pevných časových buniek v jednom riadku */}
                        <div className="md:col-span-10 grid grid-cols-1 sm:grid-cols-5 gap-2">
                          {TIME_SLOTS.map((slot) => {
                            const rawItem = cellMap.get(`${dayObj.key}-${slot.index}`);
                            const item =
                              rawItem && (scheduleTypeFilter === 'ALL' || rawItem.unitKind === scheduleTypeFilter)
                                ? rawItem
                                : undefined;

                            if (!item) {
                              return (
                                <div
                                  key={slot.index}
                                  className="rounded-lg border border-dashed border-slate-200/80 bg-white/50 px-2 py-2 flex flex-col items-center justify-center min-h-[78px]"
                                >
                                  <span className="text-[10px] font-mono text-slate-300">
                                    {slot.start}–{slot.end}
                                  </span>
                                  <span className="text-[10px] text-slate-300">Voľno</span>
                                </div>
                              );
                            }

                            const isLecture = item.unitKind === 'PREDNASKA';
                            return (
                              <div
                                key={slot.index}
                                className={`rounded-lg border p-2 flex flex-col justify-between min-h-[78px] shadow-sm ${
                                  isLecture
                                    ? 'bg-blue-50/70 border-blue-200 border-l-4 border-l-blue-600'
                                    : 'bg-emerald-50/70 border-emerald-200 border-l-4 border-l-emerald-600'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-1 mb-1">
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-tight ${
                                        isLecture ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white'
                                      }`}
                                    >
                                      {isLecture ? lectureBadge : labBadge}
                                    </span>
                                    <span className="text-[10px] font-mono font-bold text-slate-700">
                                      {item.startTime}–{item.endTime}
                                    </span>
                                  </div>

                                  <div className="text-[11px] font-extrabold text-slate-900 leading-tight line-clamp-2">
                                    <span className={isLecture ? 'text-blue-700 font-mono mr-1' : 'text-emerald-700 font-mono mr-1'}>
                                      {item.courseCode}
                                    </span>
                                    {item.courseName}
                                  </div>
                                </div>

                                <div className="mt-1.5 pt-1 border-t border-slate-200/60 flex items-center justify-between gap-1 text-[10px]">
                                  <span className="font-semibold text-slate-700 truncate">{item.room}</span>
                                  {item.parallelGroup && (
                                    <span className="text-[9px] font-bold text-emerald-800 bg-emerald-100 px-1 rounded shrink-0">
                                      {item.parallelGroup}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* -------------------------------------------------- */}
        {/* TAB: ŠTÚDIUM (Bez učiteľského formulára pre študenta!) */}
        {/* -------------------------------------------------- */}
        {activeTab === 'studium' && (
          <div className="space-y-6">
            {/* Prepínač pod-modulov Štúdia: Známky / Dochádzka na cvičeniach / Kalkulačka štipendia & Graf VŠP */}
            <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStudiumSubTab('hodnotenia')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                  studiumSubTab === 'hodnotenia'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                1. Výkaz známok & Zápisný list (Zápočet / Skúška)
              </button>
              <button
                type="button"
                onClick={() => setStudiumSubTab('dochadzka')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                  studiumSubTab === 'dochadzka'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                2. Dochádzka na cvičeniach (1. – 13. týždeň)
              </button>
              <button
                type="button"
                onClick={() => setStudiumSubTab('stipendium')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                  studiumSubTab === 'stipendium'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                3. Kalkulačka štipendia & Graf VŠP
              </button>
              <button
                type="button"
                onClick={() => setStudiumSubTab('zadania')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                  studiumSubTab === 'zadania'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                4. Odovzdávanie zadaní (Súbory)
              </button>
              <button
                type="button"
                onClick={() => setStudiumSubTab('ziadosti')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 ${
                  studiumSubTab === 'ziadosti'
                    ? 'bg-blue-700 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>5. Žiadosti na študijné odd.</span>
                {studentRequests.filter((r) => r.status === 'PODANA').length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                    {studentRequests.filter((r) => r.status === 'PODANA').length}
                  </span>
                )}
              </button>
            </div>

            {studiumSubTab === 'dochadzka' && (
              <AttendanceModule
                user={user}
                courses={courses}
                enrolledIds={enrolledIds}
                teacherStudents={teacherStudentsList}
                selectedStudentId={gradeStudentId}
                onSelectStudent={(sid) => selectTeacherStudent(sid)}
                notify={notify}
              />
            )}

            {studiumSubTab === 'stipendium' && (
              <ScholarshipAndVspModule user={user} grades={grades} enrolledCourses={enrolledCoursesList} />
            )}

            {studiumSubTab === 'zadania' && (
              <AssignmentsSubmissionsModule user={user} courses={courses} notify={notify} />
            )}

            {studiumSubTab === 'ziadosti' && (
              <StudentRequestsModule
                user={user}
                requests={studentRequests}
                onRefresh={() => loadAllData(user)}
                notify={notify}
              />
            )}

            {studiumSubTab === 'hodnotenia' && (
              <>
            {sheets
              .filter((sheet) => {
                if (user.role === 'STUDENT') {
                  return sheet.studentId === user.studentId || sheet.personalNumber === user.personalNumber;
                }
                if (user.role === 'TEACHER') {
                  return (
                    sheet.studentId === gradeStudentId ||
                    (selectedTeacherStudent && sheet.personalNumber === selectedTeacherStudent.personalNumber)
                  );
                }
                return true;
              })
              .map((sheet) => {
                const isOwnStudentSheet =
                  user.role === 'STUDENT' &&
                  (sheet.studentId === user.studentId || sheet.personalNumber === user.personalNumber);
                return (
                  <div key={sheet.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded bg-blue-600 text-white text-xs font-bold">
                            Zápisný list #{sheet.id}
                          </span>
                          <span className="font-bold text-base text-slate-900">
                            {sheet.studentName} ({sheet.personalNumber})
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                            {sheet.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Fakulta: <strong>{sheet.facultyCode}</strong> • Program:{' '}
                          <strong>{sheet.studyProgramCode}</strong> • Ak. rok: <strong>{sheet.academicYear}</strong> •
                          Zapísané kredity: <strong>{sheet.plannedCredits} ECTS</strong> • VŠP:{' '}
                          <strong>{sheet.weightedStudyAverage.toFixed(2)}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isOwnStudentSheet && sheet.status === 'SCHVALENY' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                            <CheckCircle2 className="w-4 h-4" /> Zápisný list je schválený študijným oddelením
                          </span>
                        )}
                        {isOwnStudentSheet && sheet.status !== 'SCHVALENY' && (
                          <button
                            onClick={handleSubmitSheetByStudent}
                            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold"
                          >
                            {sheet.status === 'ODOSLANY'
                              ? 'Odoslané — čaká na kontrolu referentkou (aktualizovať)'
                              : 'Odoslať na študijné oddelenie'}
                          </button>
                        )}
                        {(user.role === 'REGISTRAR' || user.role === 'ADMIN') && (
                          <>
                            <button
                              onClick={() =>
                                handleSheetDecision(sheet.id, 'APPROVE', 'Schválené študijným oddelením FEI TUKE')
                              }
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                            >
                              Schváliť ZL
                            </button>
                            <button
                              onClick={() =>
                                handleSheetDecision(
                                  sheet.id,
                                  'RETURN',
                                  'Vrátené na doplnenie povinne voliteľných predmetov'
                                )
                              }
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold"
                            >
                              Vrátiť študentovi
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Prehľad hodnotení a skúšok (Zápočet & Skúška)
                    </h3>
                    {(user.role === 'TEACHER' || user.role === 'ADMIN') && selectedTeacherStudent && (
                      <p className="text-xs text-blue-700 font-semibold mt-0.5">
                        Zobrazený výkaz študenta: <strong>{selectedTeacherStudent.fullName}</strong> (
                        {selectedTeacherStudent.personalNumber} • {selectedTeacherStudent.program})
                      </p>
                    )}
                  </div>
                  <a
                    href={`/api/grades/${user.role === 'STUDENT' ? user.studentId : gradeStudentId}/export-pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF Výpis známok
                  </a>
                </div>

                {(user.role === 'TEACHER' || user.role === 'ADMIN') && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 pb-2 border-b border-slate-100">
                    <span className="text-[11px] font-bold text-slate-500 mr-1">Rýchly výber študenta:</span>
                    {teacherStudentsList.map((st) => (
                      <button
                        key={st.studentId}
                        type="button"
                        onClick={() => selectTeacherStudent(st.studentId)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                          gradeStudentId === st.studentId
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {st.fullName}
                      </button>
                    ))}
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase">
                        <th className="py-2.5 px-2.5">Kód</th>
                        <th className="py-2.5 px-2.5">Predmet</th>
                        <th className="py-2.5 px-2 text-center">Kr.</th>
                        <th className="py-2.5 px-2.5 text-center">Zápočet (max. 40 b.)</th>
                        <th className="py-2.5 px-2.5 text-center">Skúška (max. 60 b.)</th>
                        <th className="py-2.5 px-2.5 text-center">Spolu (%)</th>
                        <th className="py-2.5 px-2.5 text-center">Výsledná známka</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {grades.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-slate-400">
                            Pre vybraného študenta zatiaľ nie sú zaevidované žiadne hodnotenia.
                          </td>
                        </tr>
                      ) : (
                        grades.map((g) => {
                          const bd = gradeBreakdownOf(g);
                          const fallbackZap = Math.min(40, Math.round(g.percentage * 0.4));
                          const fallbackSku = Math.max(0, Math.min(60, g.percentage - fallbackZap));
                          const zapVal = bd.zap !== null ? bd.zap : fallbackZap;
                          const skuVal = bd.zap !== null ? bd.sku : fallbackSku;
                          const isZapOnly = bd.zapOnly || g.gradeValue === 'Z';
                          const displayGrade = g.gradeValue === 'Z' ? 'Z (Zápočet)' : g.gradeValue;

                          return (
                            <tr
                              key={g.id}
                              onClick={() => {
                                if (user.role === 'TEACHER' || user.role === 'ADMIN') {
                                  const foundCourse = courses.find(
                                    (c) => c.id === g.courseId || c.code === g.courseCode
                                  );
                                  if (foundCourse) setGradeCourseId(foundCourse.id);
                                  setZapocetPoints(zapVal);
                                  setSkuskaPoints(skuVal ?? 0);
                                  setZapocetOnlyMode(isZapOnly);
                                }
                              }}
                              className={
                                user.role === 'TEACHER' || user.role === 'ADMIN'
                                  ? 'hover:bg-blue-50/60 cursor-pointer transition'
                                  : ''
                              }
                            >
                              <td className="py-2.5 px-2.5 font-mono font-bold text-blue-600">{g.courseCode}</td>
                              <td className="py-2.5 px-2.5 font-semibold text-slate-900">{g.courseName}</td>
                              <td className="py-2.5 px-2 text-center">{g.credits}</td>
                              <td className="py-2.5 px-2.5 text-center">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded font-bold ${
                                    zapVal >= 21
                                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                      : 'bg-red-50 text-red-700 border border-red-200'
                                  }`}
                                >
                                  {zapVal} / 40 b.
                                </span>
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                {isZapOnly || skuVal === null ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                                    Pred skúškou
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold">
                                    {skuVal} / 60 b.
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-2.5 text-center font-extrabold text-slate-900">
                                {isZapOnly ? `${zapVal} b.` : `${g.percentage} %`}
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                <span
                                  className={`px-2.5 py-0.5 rounded-md font-extrabold ${
                                    displayGrade.startsWith('FX')
                                      ? 'bg-red-100 text-red-700'
                                      : displayGrade.startsWith('Z')
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {displayGrade}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                {(user.role === 'TEACHER' || user.role === 'ADMIN') && (
                  <p className="text-[11px] text-slate-500">
                    Tip pre vyučujúceho: Kliknutím na riadok v tabuľke načítate predmet a body študenta priamo do
                    formulára vpravo (napr. pre dopísanie skúšky k udelenému zápočtu).
                  </p>
                )}
              </div>

              {/* Pre TEACHER / ADMIN: Formulár na zápis zápočtu a skúšky podľa mena študenta; Pre STUDENT: Štatistika štúdia */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                {user.role === 'TEACHER' || user.role === 'ADMIN' ? (
                  (() => {
                    const filteredStudents = teacherStudentsList.filter((st) => {
                      if (!studentNameSearch.trim()) return true;
                      const q = studentNameSearch.toLowerCase();
                      return (
                        st.fullName.toLowerCase().includes(q) ||
                        st.personalNumber.toLowerCase().includes(q) ||
                        st.program.toLowerCase().includes(q)
                      );
                    });
                    const preview = computeLetterGradeFromTotal(zapocetPoints, skuskaPoints, zapocetOnlyMode);

                    return (
                      <>
                        <div className="border-b border-slate-100 pb-3">
                          <h3 className="text-base font-bold text-slate-900">
                            Zápis hodnotenia: Zápočet & Skúška (Vyučujúci)
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Vyberte študenta podľa mena a zadajte body za priebežné hodnotenie (zápočet) a skúšku.
                          </p>
                        </div>

                        <form onSubmit={handleAssignGrade} className="space-y-3.5">
                          {/* Výber študenta podľa mena (namiesto ID) */}
                          <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-slate-700">
                              Meno a priezvisko študenta
                            </label>
                            <input
                              type="text"
                              value={studentNameSearch}
                              onChange={(e) => {
                                const val = e.target.value;
                                setStudentNameSearch(val);
                                const firstMatch = teacherStudentsList.find(
                                  (st) =>
                                    st.fullName.toLowerCase().includes(val.toLowerCase()) ||
                                    st.personalNumber.toLowerCase().includes(val.toLowerCase())
                                );
                                if (firstMatch && firstMatch.studentId !== gradeStudentId) {
                                  selectTeacherStudent(firstMatch.studentId);
                                }
                              }}
                              placeholder="Hľadať podľa mena (napr. Jana Uhliarová, Ján Novák...)"
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-slate-50 focus:bg-white"
                            />
                            <select
                              value={String(gradeStudentId)}
                              onChange={(e) => selectTeacherStudent(Number(e.target.value))}
                              className="w-full px-3 py-2 rounded-lg border border-blue-300 bg-blue-50/40 text-xs font-bold text-slate-900"
                            >
                              {(filteredStudents.length > 0 ? filteredStudents : teacherStudentsList).map((st) => (
                                <option key={st.studentId} value={String(st.studentId)}>
                                  {st.fullName} ({st.personalNumber}) — {st.program}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Výber predmetu (rozbaľovací zoznam + rýchle tlačidlá predmetov) */}
                          <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-slate-700">Hodnotený predmet</label>
                            <select
                              value={String(gradeCourseId)}
                              onChange={(e) => selectTeacherCourse(Number(e.target.value))}
                              className="w-full px-3 py-2 rounded-lg border border-blue-300 bg-white text-xs font-semibold text-slate-900"
                            >
                              {courses.map((c) => (
                                <option key={c.id} value={String(c.id)}>
                                  {c.code} — {c.name} ({c.credits} ECTS)
                                </option>
                              ))}
                            </select>
                            <div className="pt-1">
                              <div className="text-[11px] font-semibold text-slate-500 mb-1">
                                Rýchly výber predmetu (kliknite):
                              </div>
                              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 rounded-lg bg-slate-50 border border-slate-200">
                                {courses.map((c) => {
                                  const isSelected = c.id === gradeCourseId;
                                  const existingGrade = grades.find(
                                    (g) => g.courseId === c.id || g.courseCode === c.code
                                  );
                                  return (
                                    <button
                                      key={c.id}
                                      type="button"
                                      title={`${c.code} — ${c.name}`}
                                      onClick={() => selectTeacherCourse(c.id)}
                                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition flex items-center gap-1 ${
                                        isSelected
                                          ? 'bg-blue-600 text-white shadow-sm ring-2 ring-blue-300'
                                          : existingGrade
                                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-blue-50'
                                      }`}
                                    >
                                      <span>{c.code}</span>
                                      {existingGrade && (
                                        <span
                                          className={`text-[10px] px-1 rounded ${
                                            isSelected ? 'bg-white/25 text-white' : 'bg-emerald-200/80 text-emerald-900'
                                          }`}
                                        >
                                          {existingGrade.gradeValue}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* Prepínač režimu: Zápočet + Skúška vs. Len Zápočet */}
                          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
                            <button
                              type="button"
                              onClick={() => setZapocetOnlyMode(false)}
                              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition ${
                                !zapocetOnlyMode
                                  ? 'bg-white text-blue-700 shadow-sm'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Zápočet + Skúška
                            </button>
                            <button
                              type="button"
                              onClick={() => setZapocetOnlyMode(true)}
                              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition ${
                                zapocetOnlyMode
                                  ? 'bg-white text-blue-700 shadow-sm'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Zapísať len Zápočet
                            </button>
                          </div>

                          {/* Body za zápočet (0 - 40 b.) */}
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-800">
                                1. Body za zápočet (0 – 40 b.)
                              </label>
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                  zapocetPoints >= 21
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {zapocetPoints >= 21 ? 'Zápočet splnený (min. 21 b.)' : 'Pod hranicou zápočtu (< 21 b.)'}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <input
                                type="range"
                                min={0}
                                max={40}
                                value={zapocetPoints}
                                onChange={(e) => setZapocetPoints(Number(e.target.value))}
                                className="flex-1 accent-blue-600"
                              />
                              <input
                                type="number"
                                min={0}
                                max={40}
                                value={zapocetPoints}
                                onChange={(e) =>
                                  setZapocetPoints(Math.max(0, Math.min(40, Number(e.target.value))))
                                }
                                className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold text-center bg-white"
                                required
                              />
                            </div>
                          </div>

                          {/* Body za skúšku (0 - 60 b.) */}
                          <div
                            className={`p-3 rounded-xl border space-y-2 transition ${
                              zapocetOnlyMode
                                ? 'bg-slate-100/70 border-slate-200 opacity-60'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-800">
                                2. Body za skúšku (0 – 60 b.)
                              </label>
                              <span className="text-[11px] font-semibold text-slate-500">
                                {zapocetOnlyMode
                                  ? 'Skúška sa doplní neskôr'
                                  : `Záverečná skúška (${skuskaPoints}/60 b.)`}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <input
                                type="range"
                                min={0}
                                max={60}
                                disabled={zapocetOnlyMode}
                                value={skuskaPoints}
                                onChange={(e) => setSkuskaPoints(Number(e.target.value))}
                                className="flex-1 accent-indigo-600"
                              />
                              <input
                                type="number"
                                min={0}
                                max={60}
                                disabled={zapocetOnlyMode}
                                value={skuskaPoints}
                                onChange={(e) =>
                                  setSkuskaPoints(Math.max(0, Math.min(60, Number(e.target.value))))
                                }
                                className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold text-center bg-white"
                                required={!zapocetOnlyMode}
                              />
                            </div>
                          </div>

                          {/* Náhľad výsledného hodnotenia */}
                          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between">
                            <div className="text-xs space-y-0.5">
                              <div className="text-slate-600">
                                Študent: <strong className="text-slate-900">{selectedTeacherStudent?.fullName}</strong>
                              </div>
                              <div className="text-slate-700 font-semibold">
                                {zapocetOnlyMode ? (
                                  <>Priebežné body za zápočet: <strong>{zapocetPoints} / 40 b.</strong></>
                                ) : (
                                  <>
                                    Súčet bodov: <strong>{zapocetPoints} b.</strong> (zápočet) +{' '}
                                    <strong>{skuskaPoints} b.</strong> (skúška) ={' '}
                                    <strong>{preview.total} %</strong>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] uppercase font-bold text-slate-500">Výsledná známka</div>
                              <span
                                className={`inline-block mt-0.5 px-3 py-1 rounded-lg text-sm font-black ${
                                  preview.grade.startsWith('FX')
                                    ? 'bg-red-600 text-white'
                                    : preview.grade.startsWith('Z')
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-emerald-600 text-white'
                                }`}
                              >
                                {preview.grade}
                              </span>
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={gradeSaving}
                            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-sm transition"
                          >
                            {gradeSaving
                              ? 'Ukladám hodnotenie...'
                              : zapocetOnlyMode
                              ? `Zapísať zápočet (${zapocetPoints}/40 b.) pre ${selectedTeacherStudent?.fullName || ''}`
                              : `Zapísať zápočet + skúšku (známka ${preview.grade}) pre ${selectedTeacherStudent?.fullName || ''}`}
                          </button>
                        </form>
                      </>
                    );
                  })()
                ) : (
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Award className="w-5 h-5 text-blue-600" />
                      Štatistika štúdia a ECTS
                    </h3>
                    <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Získané kredity za štúdium:</span>
                        <strong className="text-slate-900">
                          {grades.reduce((s, g) => s + (g.gradeValue !== 'FX' ? g.credits : 0), 0)} ECTS
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Aktuálne zapísané kredity:</span>
                        <strong className="text-blue-700">
                          {enrolledCoursesList.reduce((s, c) => s + c.credits, 0)} ECTS
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Vážený študijný priemer (VŠP):</span>
                        <strong className="text-emerald-700">
                          {sheets[0]?.weightedStudyAverage ? sheets[0].weightedStudyAverage.toFixed(2) : '1.25'}
                        </strong>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Zápis a zmenu hodnotenia vykonáva výhradne vyučujúci predmetu (rola <strong>TEACHER</strong>) po
                      ukončení skúškového termínu.
                    </p>
                  </div>
                )}
              </div>
            </div>
              </>
            )}
          </div>
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: MÔJ PROFIL (Osobné nastavenia & Bankové spojenia) */}
        {/* -------------------------------------------------- */}
        {activeTab === 'profil' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Ľavý bočný panel Profilu (podľa vzoru MAIS) */}
            <aside className="lg:col-span-3 bg-slate-50 border-r border-slate-200 p-5 flex flex-col justify-between gap-6">
              <div>
                <h2 className="text-2xl font-extrabold text-blue-700 mb-4">Profil</h2>
                <ul className="space-y-1.5 text-xs">
                  <li>
                    <button
                      onClick={() => setProfileSubTab('osobne')}
                      className={`w-full text-left px-3 py-2 rounded-lg font-bold transition flex items-center gap-2 ${
                        profileSubTab === 'osobne'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      <span>•</span> Nastavenia (Osobné údaje)
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setProfileSubTab('bankove')}
                      className={`w-full text-left px-3 py-2 rounded-lg font-bold transition flex items-center gap-2 ${
                        profileSubTab === 'bankove'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      <span>•</span> Bankové spojenia a kontakty
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setProfileSubTab('isic')}
                      className={`w-full text-left px-3 py-2 rounded-lg font-bold transition flex items-center gap-2 ${
                        profileSubTab === 'isic'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100'
                      }`}
                    >
                      <span>•</span> Virtuálny preukaz ISIC / Strava
                    </button>
                  </li>
                </ul>
              </div>

              {/* Mobilná aplikácia MAIS ŠTUDENT promo karta */}
              <div className="rounded-2xl bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 text-white p-4 shadow-md space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-white/15">
                    MAIS MOBILE
                  </span>
                  <span className="text-[10px] text-blue-200 font-bold">Android / iOS</span>
                </div>
                <div>
                  <div className="text-base font-black tracking-wide">MAIS ŠTUDENT</div>
                  <p className="text-[11px] text-blue-100 leading-relaxed mt-1">
                    Mobilná aplikácia Modulárneho akademického informačného systému určená pre študentov TUKE.
                  </p>
                </div>
                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => notify('success', 'Odkaz na stiahnutie mobilnej aplikácie MAIS Študent bol skopírovaný.')}
                    className="w-full py-2 px-3 rounded-xl bg-white text-slate-900 font-extrabold text-xs hover:bg-blue-50 transition shadow-sm"
                  >
                    ▶ Google Play / App Store
                  </button>
                </div>
              </div>
            </aside>

            {/* Pravá hlavná časť: Osobné nastavenia alebo Bankové spojenia */}
            <div className="lg:col-span-9 p-6 md:p-8 space-y-6">
              {/* Hlavička sekcie */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-900">
                      {profileSubTab === 'osobne'
                        ? 'Osobné nastavenia'
                        : profileSubTab === 'isic'
                        ? 'Virtuálny preukaz ISIC / ITIC & Stravovanie ŠDaJ'
                        : 'Bankové spojenia a úprava kontaktov'}
                    </h1>
                    <p className="text-xs text-slate-500">
                      Evidencia osobných, identifikačných a študijných údajov v systéme MAIS TUKE (syntetické demo údaje)
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setProfileSubTab(profileSubTab === 'isic' ? 'osobne' : 'isic')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    {profileSubTab === 'isic' ? '← Späť na Osobné údaje' : 'Virtuálna karta ISIC'}
                  </button>
                  <button
                    onClick={() => setProfileSubTab(profileSubTab === 'osobne' ? 'bankove' : 'osobne')}
                    className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs border border-blue-200 transition"
                  >
                    {profileSubTab === 'osobne' ? 'Upraviť kontakty a IBAN →' : '← Späť na prehľad Osobné nastavenia'}
                  </button>
                </div>
              </div>

              {profileSubTab === 'isic' ? (
                <VirtualIsicCardModule user={user} headerBadgeText={headerIdentity.badgeText} notify={notify} />
              ) : profileSubTab === 'osobne' ? (
                <div className="space-y-6">
                  {/* Hlavný blok: 2-stĺpcová tabuľka osobných údajov vľavo + Fotografia študenta vpravo */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    <div className="md:col-span-9 space-y-4 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-y-2.5 gap-x-4 py-1">
                        <div className="sm:col-span-4 text-slate-600 font-medium">Meno a priezvisko</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">
                          Bc. {user.fullName}
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo čipovej karty</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                          S4210009988776655 ISIC
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo študenta</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                          S900148201 ({user.personalNumber})
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo štúdia</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                          S900148201-2627FEI01
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Dátum narodenia</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">14.05.2003</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Miesto narodenia</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">Prešov</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Rodné číslo</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">030514/7712</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo OP</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">EA849201</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Číslo pasu</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">PB9912045</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Štátna príslušnosť</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">Slovenská republika</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Rodinný stav</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">Slobodný</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Zdravotná spôsobilosť</div>
                        <div className="sm:col-span-8 font-bold text-emerald-700">zdravotne spôsobilý</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Trvalé bydlisko</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">
                          Hlavná 114/28, 080 01 Prešov
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Poštová adresa</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">{profileAddress}</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Tel. kontakt</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">{profilePhone}</div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Email kontakt</div>
                        <div className="sm:col-span-8 font-bold text-slate-900">
                          {user.personalNumber.toLowerCase()}@student.tuke.sk, {profilePersonalEmail}
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">Bankové spojenie</div>
                        <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                          7500004012/7500 (01. 09. 2024 -) IBAN: {profileIban}
                        </div>
                      </div>

                      {/* Súhlasy absolventa a firemných ponúk */}
                      <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-y-2.5 gap-x-4 items-center">
                        <div className="sm:col-span-4 text-slate-600 font-medium">
                          Súhlas so spracovaním osobných údajov absolventa
                        </div>
                        <div className="sm:col-span-8 flex items-center gap-3">
                          <span className="font-bold text-slate-900">{consentAlumni ? 'áno' : 'nie'}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setConsentAlumni(!consentAlumni);
                              notify('success', 'Súhlas so spracovaním údajov absolventa bol aktualizovaný.');
                            }}
                            className="text-[11px] text-blue-600 hover:underline font-semibold"
                          >
                            (Zmeniť)
                          </button>
                        </div>

                        <div className="sm:col-span-4 text-slate-600 font-medium">
                          Súhlas so zasielaním firemných ponúk
                        </div>
                        <div className="sm:col-span-8 flex items-center gap-3">
                          <span className="font-bold text-slate-900">{consentOffers ? 'áno' : 'nie'}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setConsentOffers(!consentOffers);
                              notify('success', 'Súhlas so zasielaním firemných ponúk bol aktualizovaný.');
                            }}
                            className="text-[11px] text-blue-600 hover:underline font-semibold"
                          >
                            (Zmeniť)
                          </button>
                        </div>
                      </div>

                      {/* Variabilné symboly */}
                      <div className="pt-3 border-t border-slate-200 space-y-1.5">
                        <div className="font-bold text-slate-800">Variabilné symboly</div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-y-1.5 gap-x-4">
                          <div className="sm:col-span-4 text-slate-600 pl-2">- platby za ubytovanie</div>
                          <div className="sm:col-span-8 font-mono text-slate-800">2026990101</div>

                          <div className="sm:col-span-4 text-slate-600 pl-2">- platby za štúdium</div>
                          <div className="sm:col-span-8 font-mono text-slate-800">
                            2627001101 , 2627001102 , 2627001103 , 2627001104
                          </div>

                          <div className="sm:col-span-4 text-slate-600 pl-2">- ostatné</div>
                          <div className="sm:col-span-8 font-mono text-slate-800">
                            2627990011 , 2627990022 , 2627990033 , 2627990044 , 2627990055
                          </div>
                        </div>
                      </div>

                      {/* Povolenie k pobytu / Štatút študenta */}
                      <div className="pt-3 border-t border-slate-200 space-y-1.5">
                        <div className="font-bold text-slate-800">Evidencia štatútu študenta / dokladu</div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-y-1.5 gap-x-4">
                          <div className="sm:col-span-4 text-slate-600 pl-2">Číslo rozhodnutia</div>
                          <div className="sm:col-span-8 font-bold text-slate-900 font-mono">
                            TUKE-FEI-ST-2026/001-DEN
                          </div>

                          <div className="sm:col-span-4 text-slate-600 pl-2">Platné od</div>
                          <div className="sm:col-span-8 font-bold text-slate-900">01.09.2026</div>

                          <div className="sm:col-span-4 text-slate-600 pl-2">Platné do</div>
                          <div className="sm:col-span-8 font-bold text-slate-900">31.08.2028</div>
                        </div>
                      </div>

                      {/* Splnomocnenec */}
                      <div className="pt-3 border-t border-slate-200 space-y-1">
                        <div className="font-bold text-slate-800">Splnomocnenec študenta (preberanie korešpondencie)</div>
                        <div className="text-slate-600">
                          {representativeName
                            ? `Evidovaný splnomocnenec: ${representativeName}`
                            : 'V súčasnosti nemáte v systéme evidovanú informáciu o zákonnom zástupcovi, alebo splnomocnencovi'}
                        </div>
                      </div>
                    </div>

                    {/* Pravý stĺpec: Identifikačná fotografia študenta (ISIC portrét) */}
                    <div className="md:col-span-3 flex flex-col items-center">
                      <div className="w-36 h-44 rounded-xl border-2 border-slate-300 bg-gradient-to-b from-slate-200 to-slate-300 shadow-sm overflow-hidden flex flex-col items-center justify-end relative">
                        <svg viewBox="0 0 120 140" className="w-full h-full">
                          <rect width="120" height="140" fill="#e2e8f0" />
                          <circle cx="60" cy="48" r="24" fill="#94a3b8" />
                          <path d="M20 140 C20 98 100 98 100 140 Z" fill="#1e293b" />
                          <path d="M48 98 L60 125 L72 98 Z" fill="#ffffff" />
                          <path d="M58 103 L62 103 L63 125 L57 125 Z" fill="#1d4ed8" />
                        </svg>
                        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-extrabold">
                          ISIC OK
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-slate-700 mt-2 text-center">
                        Bc. {user.fullName}
                      </div>
                      <div className="text-[10px] text-slate-500 text-center">
                        Digitálna fotografia pre preukaz študenta TUKE
                      </div>
                    </div>
                  </div>

                  {/* Spodné upozornenie podľa vzoru MAIS */}
                  <div className="p-4 rounded-xl bg-amber-50 border-l-4 border-amber-500 text-amber-950 text-xs flex items-start gap-3">
                    <span className="text-lg font-black leading-none text-amber-600">!</span>
                    <div>
                      <strong>Upozornenie!</strong> V prípade nesprávnosti zaevidovaných osobných údajov je potrebné
                      bezodkladne kontaktovať študijné oddelenie fakulty (FEI TUKE) za účelom uskutočnenia nápravy.
                    </div>
                  </div>
                </div>
              ) : (
                /* Pod-karta: Bankové spojenia a úprava kontaktov */
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    notify('success', 'Kontaktné údaje, e-mail a bankové spojenie (IBAN) boli uložené v profile MAIS.');
                    setProfileSubTab('osobne');
                  }}
                  className="space-y-4 text-xs max-w-2xl"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Telefónny kontakt</label>
                      <input
                        type="text"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Súkromný e-mail</label>
                      <input
                        type="email"
                        value={profilePersonalEmail}
                        onChange={(e) => setProfilePersonalEmail(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Bankový účet (IBAN) pre vyplácanie štipendií a vratiek kaucie ŠDaJ
                    </label>
                    <input
                      type="text"
                      value={profileIban}
                      onChange={(e) => setProfileIban(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Poštová / korešpondenčná adresa</label>
                    <input
                      type="text"
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Splnomocnenec na preberanie písomností (voliteľné)
                    </label>
                    <input
                      type="text"
                      value={representativeName}
                      onChange={(e) => setRepresentativeName(e.target.value)}
                      placeholder="napr. Ing. Peter Novák (otec)"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm"
                    >
                      Uložiť zmeny v profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileSubTab('osobne')}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                    >
                      Zrušiť
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: ÚVOD (Nástenka a oznamy TUKE)                 */}
        {/* -------------------------------------------------- */}
        {activeTab === 'uvod' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-bold text-slate-500 uppercase">Zapísané predmety (2026/2027)</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{enrolledCoursesList.length} predmetov</div>
                <div className="text-xs text-blue-600 font-bold mt-1">
                  Súčet kreditov: {enrolledCoursesList.reduce((s, c) => s + c.credits, 0)} ECTS
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-bold text-slate-500 uppercase">Vážený študijný priemer (VŠP)</div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                  {sheets[0]?.weightedStudyAverage ? sheets[0].weightedStudyAverage.toFixed(2) : '1.25'}
                </div>
                <div className="text-xs text-slate-500 mt-1">Nárok na motivačné odborové štipendium</div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-bold text-slate-500 uppercase">Ubytovanie ŠDaJ TUKE</div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {dormApplications[0]?.dormitoryName || 'ŠD Jedlíkova 9'}
                </div>
                <div className="text-xs text-emerald-700 font-bold mt-1">
                  Stav: {dormApplications[0]?.status || 'UBYTOVANY'} ({dormApplications[0]?.assignedRoom || 'B/412'})
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-bold text-slate-500 uppercase">Stav zápisného listu</div>
                <div className="text-lg font-extrabold text-blue-700 mt-1">{sheets[0]?.status || 'SCHVALENY'}</div>
                <div className="text-xs text-slate-500 mt-1">Študijný program: Informatika (FEI)</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-5 h-5 text-blue-600" />
                Aktuálne oznamy a harmonogram akademického roka 2026/2027
              </h2>
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className={`p-4 rounded-xl border ${
                      a.important ? 'bg-blue-50/50 border-blue-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                          {a.facultyCode}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">
                          {a.category}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900">{a.title}</h3>
                      </div>
                      <span className="text-[11px] text-slate-500">{a.authorName}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: UBYTOVANIE                                    */}
        {/* -------------------------------------------------- */}
        {activeTab === 'ubytovanie' && (
          <DormitoryModule
            user={user}
            applications={dormApplications}
            onRefresh={() => loadAllData(user)}
            notify={notify}
          />
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: TERMÍNY (Skúškové termíny)                    */}
        {/* -------------------------------------------------- */}
        {activeTab === 'terminy' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Vypísané skúškové termíny (ZS / LS 2026/2027)</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Prihlasovanie a odhlasovanie zo skúškových termínov s automatickou kontrolou kapacity miestnosti.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold">
                Skúškové obdobie TUKE • {exams.length} termínov
              </span>
            </div>

            {/* Všeobecné pokyny ku skúškam */}
            <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 space-y-1">
              <div className="font-extrabold flex items-center gap-2 text-amber-900">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                Pokyny a povinné vybavenie študenta na skúškový termín (TUKE):
              </div>
              <p className="text-amber-900/90 leading-relaxed">
                Príchod pred miestnosť minimálne 15 minút pred začiatkom skúšky kvôli kontrole totožnosti (ISIC) a rozsadeniu. Prihlásenie/odhlásenie je možné najneskôr 24 hodín pred termínom.
              </p>
            </div>

            {(user.role === 'TEACHER' || user.role === 'ADMIN') && (
              <form
                onSubmit={handleCreateExamTerm}
                className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3"
              >
                <div className="text-xs font-extrabold text-blue-900 uppercase tracking-wide">
                  Vypísať nový skúškový termín (Vyučujúci)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Predmet</label>
                    <select
                      value={String(newExamCourseId)}
                      onChange={(e) => setNewExamCourseId(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Dátum a čas skúšky</label>
                    <input
                      type="datetime-local"
                      value={newExamDate}
                      onChange={(e) => setNewExamDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Miestnosť a kapacita</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newExamRoom}
                        onChange={(e) => setNewExamRoom(e.target.value)}
                        placeholder="PK6-PC1"
                        className="w-2/3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                      <input
                        type="number"
                        min={5}
                        max={200}
                        value={newExamCapacity}
                        onChange={(e) => setNewExamCapacity(Number(e.target.value))}
                        className="w-1/3 px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white text-center"
                      />
                    </div>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
                    >
                      + Vypísať termín skúšky
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Forma skúšky</label>
                    <input
                      type="text"
                      value={newExamForm}
                      onChange={(e) => setNewExamForm(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Povinné pomôcky (oddelené čiarkou)
                    </label>
                    <input
                      type="text"
                      value={newExamItems}
                      onChange={(e) => setNewExamItems(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exams.map((ex) => {
                const details = resolveExamDetails(ex, courses);
                return (
                  <div
                    key={ex.id}
                    className="p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-4 shadow-sm"
                  >
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="px-2.5 py-0.5 rounded bg-blue-600 text-white text-xs font-bold">
                            {ex.courseCode}
                          </span>
                          <span className="text-xs font-medium text-slate-600 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                            Obsadenosť: <strong>{ex.occupiedPlaces}/{ex.capacity}</strong>
                          </span>
                        </div>
                        <h3 className="font-bold text-base text-slate-900">{ex.courseName}</h3>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200/80">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>
                            Dátum a čas: <strong>{new Date(ex.dateTime).toLocaleString('sk-SK')}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>
                            Miestnosť: <strong>{ex.room}</strong>
                          </span>
                        </div>
                        <div className="sm:col-span-2 pt-1 border-t border-slate-100">
                          <span className="text-slate-500">Skúšajúci:</span>{' '}
                          <strong className="text-slate-900">{details.examiner}</strong>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-slate-500">Forma a trvanie:</span>{' '}
                          <strong className="text-indigo-900">{details.examForm}</strong>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-slate-500">Podmienka účasti:</span>{' '}
                          <span className="font-semibold text-emerald-800">
                            Udelený zápočet v MAIS (min. 21 / 40 b.) • Max. 60 b. zo skúšky
                          </span>
                        </div>
                      </div>

                      {/* Čo si priniesť na skúšku */}
                      <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200/80 space-y-1.5 text-xs">
                        <div className="font-extrabold text-blue-950">
                          Čo si priniesť na skúšku (povinné pomôcky):
                        </div>
                        <ul className="space-y-1 text-slate-800">
                          {details.requiredItems.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-blue-600 font-black mt-0.5">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="pt-1.5 mt-1 border-t border-blue-200/60 text-[11px] text-rose-800">
                          <strong>Nepovolené:</strong> Mobilný telefón, smart hodinky, slúchadlá, vlastné ťaháky a AI nástroje (musia byť vypnuté v taške).
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between">
                      {user.role === 'STUDENT' ? (
                        ex.enrolled ? (
                          <>
                            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" /> Prihlásený na termín
                            </span>
                            <button
                              onClick={() => handleExamUnregister(ex.id)}
                              className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold"
                            >
                              Odhlásiť sa
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="text-xs text-slate-500">Voľný termín</span>
                            <button
                              onClick={() => handleExamRegister(ex.id)}
                              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                            >
                              Prihlásiť sa na skúšku
                            </button>
                          </>
                        )
                      ) : (
                        <span className="text-xs font-semibold text-slate-500">
                          Prihlásených študentov: <strong>{ex.occupiedPlaces}</strong> z {ex.capacity}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: ANKETA                                        */}
        {/* -------------------------------------------------- */}
        {activeTab === 'anketa' && (
          <SurveyModule
            user={user}
            courses={courses}
            surveys={surveys}
            onRefresh={() => loadAllData(user)}
            notify={notify}
          />
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: ZÁVEREČNÁ PRÁCA (BP / DP / CRZP / Plagoff)    */}
        {/* -------------------------------------------------- */}
        {activeTab === 'zaverecna_praca' && (
          <ThesisPortalModule
            user={user}
            theses={theses}
            topics={topics}
            onRefresh={() => loadAllData(user)}
            notify={notify}
          />
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: TLAČOVÉ ZOSTAVY                               */}
        {/* -------------------------------------------------- */}
        {activeTab === 'tlacove_zostavy' && (
          <ReportsModule user={user} sheets={sheets} grades={grades} />
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: SPRÁVY A ĽUDIA (Organizácia TUKE + Audit)     */}
        {/* -------------------------------------------------- */}
        {activeTab === 'spravy_ludia' && (
          <div className="space-y-6">
            {organization && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{organization.universityName}</h2>
                    <p className="text-xs text-slate-500">
                      IČO: {organization.universityIco} • 9 fakúlt • Akreditované študijné programy a pracoviská
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800 mb-2">Fakulty Technickej univerzity v Košiciach</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {organization.faculties.map((f) => (
                      <div key={f.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-xs font-bold">{f.code}</span>
                        <div className="font-bold text-xs text-slate-900 mt-1.5">{f.name}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-slate-900">Systémové správy a notifikácie ({notifications.length})</h3>
              {notifications.map((n) => (
                <div key={n.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex justify-between">
                  <span className="font-medium text-slate-800">{n.message}</span>
                  <span className="text-slate-400">{new Date(n.createdAt).toLocaleString('sk-SK')}</span>
                </div>
              ))}
            </div>

            {auditLogs.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                <h3 className="text-base font-bold text-slate-900">Auditný záznam systému ({auditLogs.length})</h3>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-2.5 rounded bg-slate-50 border border-slate-200 text-xs flex justify-between gap-4">
                      <div>
                        <span className="font-bold text-blue-600">[{log.action}]</span>{' '}
                        <span className="font-semibold">{log.actorUsername}</span> ({log.actorRole}): {log.details}
                      </div>
                      <span className="text-slate-400 shrink-0">{new Date(log.createdAt).toLocaleString('sk-SK')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: E-SCHRÁNKA & FINANCIE                         */}
        {/* -------------------------------------------------- */}
        {activeTab === 'eschranka' && (
          <EschrankaFinanceModule
            user={user}
            records={financeRecords}
            studentRequests={studentRequests}
            onRefresh={() => loadAllData(user)}
            notify={notify}
          />
        )}
      </main>

      {/* Pätička MAIS TUKE */}
      <footer className="bg-slate-900 text-slate-400 text-[11px] py-3.5 px-4 border-t border-slate-800 mt-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong>MAIS TUKE</strong> — Modulárny Akademický Informačný Systém • Technická univerzita v Košiciach
          </div>
          <div>Verzia 2026.11 • ÚVT TUKE • Letná 9, 042 00 Košice</div>
        </div>
      </footer>
    </div>
  );
}

export default App;
