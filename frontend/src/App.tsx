import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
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
import { apiFetch, downloadProtectedFile, setAuthToken } from './api/client';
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
import { ThesisPortalModule } from './components/ThesisPortalModule';
import { LoginScreen } from './components/LoginScreen';
import { PortalHeader } from './components/PortalHeader';
import { defaultTabForRole, isTabAllowed, type PortalTab } from './components/PortalNavigation';
import { applyDomTranslation } from './i18n/autoTranslate';

const CourseRegistrationModule = lazy(async () => ({
  default: (await import('./components/CourseRegistrationModule')).CourseRegistrationModule,
}));
const ExamModule = lazy(async () => ({
  default: (await import('./components/ExamModule')).ExamModule,
}));
const StudyModule = lazy(async () => ({
  default: (await import('./components/StudyModule')).StudyModule,
}));
const TimetableModule = lazy(async () => ({
  default: (await import('./components/TimetableModule')).TimetableModule,
}));
const StudentProfileModule = lazy(async () => ({
  default: (await import('./components/StudentProfileModule')).StudentProfileModule,
}));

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

type TeacherStudentOption = GradeStudentOption;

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
const CURRENT_ACADEMIC_YEAR = '2026/2027';
const GRADE_NUMERIC: Record<string, number> = { A: 1, B: 1.5, C: 2, D: 2.5, E: 3 };
const weightedAverage = (list: Grade[]): number => {
  const credits = list.reduce((sum, g) => sum + g.credits, 0);
  if (!credits) return 0;
  return list.reduce((sum, g) => sum + g.credits * (GRADE_NUMERIC[g.gradeValue] ?? 4), 0) / credits;
};
const TAB_KEYS: TabKey[] = ['uvod', 'ubytovanie', 'zapis', 'terminy', 'studium', 'rozvrh', 'anketa', 'zaverecna_praca', 'tlacove_zostavy', 'spravy_ludia', 'eschranka', 'profil'];
const tabFromHash = (): TabKey => {
  const key = window.location.hash.replace(/^#\/?/, '').split('/')[0] as TabKey;
  return TAB_KEYS.includes(key) ? key : 'zapis';
};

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
  const [activeTab, setActiveTab] = useState<TabKey>(tabFromHash);
  useEffect(() => {
    const syncFromHash = () => setActiveTab(tabFromHash());
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);
  useEffect(() => {
    const nextHash = `#/${activeTab}`;
    if (window.location.hash !== nextHash) window.location.hash = nextHash;
  }, [activeTab]);
  // Rola nesmie otvoriť sekciu, ktorá jej nepatrí (ani cez ručne zadaný #/... v URL)
  useEffect(() => {
    if (user && !isTabAllowed(user.role, activeTab)) {
      setActiveTab(defaultTabForRole(user.role) as TabKey);
    }
  }, [user, activeTab]);
  const [zapisSubTab, setZapisSubTab] = useState<ZapisSubTab>('zvolene');

  // Filter & sort states for MAIS "Zvolené predmety"
  const [selectedPeriod, setSelectedPeriod] = useState<'ZS' | 'LS' | 'ALL'>('ZS');
  const [studyView, setStudyView] = useState<'CURRENT' | 'BC'>('CURRENT');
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
        if (!parsed?.token) {
          localStorage.removeItem(SESSION_STORAGE_KEY);
          setAuthToken(null);
          setUser(null);
          return;
        }
        setAuthToken(parsed.token);
        setUser(parsed);
        await loadAllData(parsed);
        apiFetch<{ phone?: string; email?: string; iban?: string }>('/api/portal/profile').then((profile) => {
          if (profile.phone) setProfilePhone(profile.phone);
          if (profile.email) setProfilePersonalEmail(profile.email);
          if (profile.iban) setProfileIban(profile.iban.replace(/\s/g, '').toUpperCase());
        }).catch(() => undefined);
      }
    } catch {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      setAuthToken(null);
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
      // Pedagogický / študijný personál; ubytovačka sem nepatrí (nevidí známky ani žiadosti študentov)
      const isStaff = currentUser.role === 'TEACHER' || currentUser.role === 'REGISTRAR' || currentUser.role === 'ADMIN';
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
        apiFetch<OrganizationOverview>('/api/organization').catch(() => null),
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

      if (currentUser.role === 'ADMIN') {
        const logs = await apiFetch<AuditLogEntry[]>('/api/audit-logs').catch(() => []);
        setAuditLogs(logs);
      }
    } catch (e: any) {
      console.error('Chyba načítania dát:', e);
    }
  };

  useEffect(() => {
    checkSession();
    const onUnauthorized = () => {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      setAuthToken(null);
      setUser(null);
    };
    window.addEventListener('ais:unauthorized', onUnauthorized);
    return () => window.removeEventListener('ais:unauthorized', onUnauthorized);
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

  const handleLogin = async (loginPersonalNumber: string, loginPassword: string) => {
    setAuthError(null);
    const trimmedUser = loginPersonalNumber.trim();
    try {
      const loggedIn = await apiFetch<SessionUser>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: trimmedUser,
          personalNumber: trimmedUser,
          password: loginPassword,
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
      setAuthToken(finalUser.token);
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(finalUser));
      setUser(finalUser);
      if (finalUser.role !== 'STUDENT' || !isTabAllowed(finalUser.role, activeTab)) {
        setActiveTab(defaultTabForRole(finalUser.role) as TabKey);
      }
      await loadAllData(finalUser);
    } catch (err: any) {
      setAuthError(err.message || 'Nesprávne osobné číslo alebo heslo');
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    setAuthToken(null);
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
      await downloadProtectedFile(
        `/api/timetable/${user.studentId}/export`,
        `rozvrh_${user.personalNumber}.ics`
      );
      notify('success', 'Súbor rozvrhu (.ics) bol stiahnutý.');
      return;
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
      <LoginScreen
        personalNumber={personalNumber}
        password={password}
        authError={authError}
        onPersonalNumberChange={setPersonalNumber}
        onPasswordChange={setPassword}
        onLogin={handleLogin}
      />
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
  const periodEnrolledCourses = enrolledCoursesList.filter((c) => matchesSemester(c.semester, selectedPeriod));
  const periodCourseIds = new Set(periodEnrolledCourses.map((course) => course.id));
  // VŠP len z hodnotení aktuálneho akademického roka a vybraného semestra
  const semesterOfCourse = (courseId: number) => courses.find((c) => c.id === courseId)?.semester;
  const periodGrades = grades.filter((grade) =>
    grade.academicYear === CURRENT_ACADEMIC_YEAR &&
    (periodCourseIds.has(grade.courseId) || matchesSemester(semesterOfCourse(grade.courseId), selectedPeriod)));
  const periodVsp = weightedAverage(periodGrades);

  // Ukončené Bc. štúdium = hodnotenia z predchádzajúcich akademických rokov (len na čítanie)
  const isIngStudent = user.role === 'STUDENT' && !(user.studyProgramCode || '').toUpperCase().endsWith('-BC');
  const bcGrades = grades
    .filter((grade) => grade.academicYear < CURRENT_ACADEMIC_YEAR)
    .sort((a, b) => b.academicYear.localeCompare(a.academicYear) || a.courseCode.localeCompare(b.courseCode));
  const hasCompletedBc = isIngStudent && ((user.titles || '').includes('Bc.') || /^Bc\./.test(user.fullName) || bcGrades.length > 0);
  const bcVsp = weightedAverage(bcGrades);
  const bcEarnedCredits = bcGrades.filter((g) => g.gradeValue !== 'FX').reduce((sum, g) => sum + g.credits, 0);
  const bcYears = Array.from(new Set(bcGrades.map((g) => g.academicYear)));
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
    { key: 'rozvrh', label: user.role === 'UBYTOVACKA' ? 'Úradné hodiny' : tr('rozvrh') },
    { key: 'anketa', label: tr('anketa') },
    { key: 'zaverecna_praca', label: tr('zaverecna_praca') },
    { key: 'tlacove_zostavy', label: tr('tlacove_zostavy') },
    { key: 'spravy_ludia', label: tr('spravy_ludia') },
    { key: 'eschranka', label: tr('eschranka') },
    { key: 'profil', label: tr('profil') },
  ];

  const headerIdentity = getUserHeaderIdentity(user, sheets);
  const visibleTab: TabKey = isTabAllowed(user.role, activeTab) ? activeTab : (defaultTabForRole(user.role) as TabKey);

  return (
    <div ref={portalRootRef} className="min-h-screen flex flex-col bg-slate-100 text-slate-800">
      <PortalHeader
        user={user}
        identity={headerIdentity}
        activeTab={visibleTab}
        tabs={MAIS_TABS}
        selectedPeriod={selectedPeriod}
        language={lang}
        selectedFaculty={selectedFacultyBanner}
        facultyLinks={TUKE_FACULTY_LINKS}
        tr={tr}
        onTabChange={(tab) => setActiveTab(tab as TabKey)}
        onLogout={handleLogout}
        onPeriodChange={(period) => {
          setSelectedPeriod(period);
          notify('success', period === 'ZS'
            ? 'Filter prepnutý na Zimný semester (ZS 2026/2027)'
            : period === 'LS'
              ? 'Filter prepnutý na Letný semester (LS 2026/2027)'
              : 'Zobrazený celý akademický rok 2026/2027 (ZS + LS)');
        }}
        onLanguageChange={(nextLanguage) => {
          setLang(nextLanguage);
          notify('success', nextLanguage === 'SK'
            ? 'Jazyk rozhrania prepnutý na Slovenčinu (SK)'
            : nextLanguage === 'EN'
              ? 'Interface language switched to English (EN)'
              : 'Мову інтерфейсу змінено на Українську (UA)');
        }}
        onFacultyChange={(faculty) => {
          setSelectedFacultyBanner(faculty.code);
          notify('success', `Zobrazený kontext fakulty: ${faculty.code} — ${faculty.title}`);
        }}
      />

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
        <Suspense fallback={null}>
          <CourseRegistrationModule
          activeTab={visibleTab}
          user={user}
          courses={courses}
          enrolledIds={enrolledIds}
          enrolledCoursesList={enrolledCoursesList}
          selectedPeriod={selectedPeriod}
          courseTypeFilter={courseTypeFilter}
          sortBy={sortBy}
          filteredEnrolledCourses={filteredEnrolledCourses}
          acceptedCredits={acceptedCredits}
          availableCatalogCourses={availableCatalogCourses}
          zapisSubTab={zapisSubTab}
          selectedLabGroups={selectedLabGroups}
          bozpAccepted={bozpAccepted}
          studyRulesAccepted={studyRulesAccepted}
          sheets={sheets}
          daysConfig={DAYS_CONFIG}
          setSelectedPeriod={setSelectedPeriod}
          setCourseTypeFilter={setCourseTypeFilter}
          setSortBy={setSortBy}
          setZapisSubTab={setZapisSubTab}
          setSelectedLabGroups={setSelectedLabGroups}
          setBozpAccepted={setBozpAccepted}
          setStudyRulesAccepted={setStudyRulesAccepted}
          setActiveTab={(tab) => setActiveTab(tab as TabKey)}
          handleEnrollCourse={handleEnrollCourse}
          handleUnenrollCourse={handleUnenrollCourse}
          handleSubmitSheetByStudent={handleSubmitSheetByStudent}
          matchesSemester={matchesSemester}
          normalizeCourseType={normalizeCourseType}
          sortCourses={sortCourses}
          tr={tr}
          notify={notify}
          />
        </Suspense>
        {visibleTab === 'rozvrh' && user.role === 'UBYTOVACKA' && (
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-slate-900">Úradné hodiny ubytovacieho oddelenia ŠDaJ</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="text-xs font-bold text-slate-500 uppercase mb-3">Stránkové hodiny pre študentov (ŠD Jedlíkova 9, kancelária č. 12)</div>
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    {[
                      ['Pondelok', '08:00 – 11:30', '12:30 – 15:00'],
                      ['Utorok', '08:00 – 11:30', '—'],
                      ['Streda', '08:00 – 11:30', '12:30 – 16:30'],
                      ['Štvrtok', '08:00 – 11:30', '—'],
                      ['Piatok', '08:00 – 11:00', 'nestránkový deň (spracovanie žiadostí)'],
                    ].map(([day, am, pm]) => (
                      <tr key={day}><td className="py-2 font-bold w-28">{day}</td><td className="py-2">{am}</td><td className="py-2 text-slate-600">{pm}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 text-sm">
                <div className="text-xs font-bold text-slate-500 uppercase">Agenda počas úradných hodín</div>
                <ul className="list-disc pl-5 space-y-1 text-slate-700">
                  <li>Spracovanie a potvrdzovanie žiadostí o ubytovanie (Ubytovanie → Panel ubytovačky)</li>
                  <li>Nástup na izbu, preberanie kľúčov a podpis zmluvy o ubytovaní</li>
                  <li>Kaucie, platby za ubytovanie a ich vrátenie na IBAN študenta</li>
                  <li>Výmena izieb a odhlásenie z ubytovania</li>
                </ul>
                <div className="text-xs text-slate-500">Mimo úradných hodín: e-mail ubytovanie.sdaj@tuke.sk · tel. +421 55 602 2000</div>
              </div>
            </div>
          </div>
        )}
        {user.role !== 'UBYTOVACKA' && (
        <Suspense fallback={null}>
          <TimetableModule
          activeTab={visibleTab}
          courses={courses}
          enrolledCoursesList={enrolledCoursesList}
          selectedPeriod={selectedPeriod}
          lang={lang}
          scheduleTypeFilter={scheduleTypeFilter}
          selectedLabGroups={selectedLabGroups}
          daysConfig={DAYS_CONFIG}
          matchesSemester={matchesSemester}
          setScheduleTypeFilter={setScheduleTypeFilter}
          handleDownloadIcs={handleDownloadIcs}
          tr={tr}
          />
        </Suspense>
        )}
        <Suspense fallback={null}>
          <StudyModule
          activeTab={visibleTab}
          user={user}
          courses={courses}
          enrolledIds={enrolledIds}
          enrolledCoursesList={enrolledCoursesList}
          grades={grades}
          sheets={sheets}
          studentRequests={studentRequests}
          teacherStudentsList={teacherStudentsList}
          selectedTeacherStudent={selectedTeacherStudent}
          gradeStudentId={gradeStudentId}
          gradeCourseId={gradeCourseId}
          studentNameSearch={studentNameSearch}
          zapocetPoints={zapocetPoints}
          skuskaPoints={skuskaPoints}
          zapocetOnlyMode={zapocetOnlyMode}
          gradeSaving={gradeSaving}
          studiumSubTab={studiumSubTab}
          setStudiumSubTab={setStudiumSubTab}
          setGradeCourseId={setGradeCourseId}
          setStudentNameSearch={setStudentNameSearch}
          setZapocetPoints={setZapocetPoints}
          setSkuskaPoints={setSkuskaPoints}
          setZapocetOnlyMode={setZapocetOnlyMode}
          notify={notify}
          loadAllData={loadAllData}
          handleSubmitSheetByStudent={handleSubmitSheetByStudent}
          handleSheetDecision={handleSheetDecision}
          handleAssignGrade={handleAssignGrade}
          selectTeacherStudent={selectTeacherStudent}
          selectTeacherCourse={selectTeacherCourse}
          computeLetterGradeFromTotal={computeLetterGradeFromTotal}
          gradeBreakdownOf={gradeBreakdownOf}
          />
        </Suspense>
        <Suspense fallback={null}>
          <StudentProfileModule
          activeTab={visibleTab}
          user={user}
          headerIdentity={headerIdentity}
          profileSubTab={profileSubTab}
          profilePhone={profilePhone}
          profilePersonalEmail={profilePersonalEmail}
          profileIban={profileIban}
          profileAddress={profileAddress}
          consentAlumni={consentAlumni}
          consentOffers={consentOffers}
          representativeName={representativeName}
          setProfileSubTab={setProfileSubTab}
          setProfilePhone={setProfilePhone}
          setProfilePersonalEmail={setProfilePersonalEmail}
          setProfileIban={setProfileIban}
          setProfileAddress={setProfileAddress}
          setConsentAlumni={setConsentAlumni}
          setConsentOffers={setConsentOffers}
          setRepresentativeName={setRepresentativeName}
          notify={notify}
          />
        </Suspense>
        {visibleTab === 'uvod' && (
          user.role === 'UBYTOVACKA' ? (
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-slate-900">Prehľad ubytovania</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200"><div className="text-xs font-bold text-slate-500 uppercase">Žiadosti celkom</div><div className="text-2xl font-extrabold mt-1">{dormApplications.length}</div></div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200"><div className="text-xs font-bold text-slate-500 uppercase">Čakajúce na spracovanie</div><div className="text-2xl font-extrabold mt-1">{dormApplications.filter((a) => a.status === 'PODANA' || a.status === 'SPRACOVANA').length}</div></div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200"><div className="text-xs font-bold text-slate-500 uppercase">Pridelené izby</div><div className="text-2xl font-extrabold mt-1">{dormApplications.filter((a) => a.assignedRoom && ['PRIDELENE', 'UBYTOVANY'].includes(a.status)).length}</div></div>
            </div>
            <button type="button" onClick={() => setActiveTab('ubytovanie')} className="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold">Otvoriť správu ubytovania</button>
          </div>
          ) : user.role === 'REGISTRAR' ? (
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-slate-900">Prehľad študijného oddelenia</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200"><div className="text-xs font-bold text-slate-500 uppercase">Zápisné listy na schválenie</div><div className="text-2xl font-extrabold mt-1">{sheets.filter((sh) => sh.status === 'ODOSLANY').length}</div><div className="text-xs text-slate-500 mt-1">z {sheets.length} zápisných listov</div></div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200"><div className="text-xs font-bold text-slate-500 uppercase">Žiadosti študentov na vybavenie</div><div className="text-2xl font-extrabold mt-1">{studentRequests.filter((r) => r.status === 'PODANA').length}</div><div className="text-xs text-slate-500 mt-1">z {studentRequests.length} žiadostí</div></div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200"><div className="text-xs font-bold text-slate-500 uppercase">Záverečné práce v evidencii</div><div className="text-2xl font-extrabold mt-1">{theses.length}</div><div className="text-xs text-slate-500 mt-1">obhajoby a termíny odovzdania</div></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setActiveTab('studium')} className="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold">Zápisné listy a žiadosti</button>
              <button type="button" onClick={() => setActiveTab('zaverecna_praca')} className="px-4 py-2 rounded-lg bg-slate-700 text-white font-bold">Záverečné práce</button>
            </div>
          </div>
          ) : user.role === 'TEACHER' ? (
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-slate-900">Prehľad vyučujúceho</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200"><div className="text-xs font-bold text-slate-500 uppercase">Moje predmety</div><div className="text-2xl font-extrabold mt-1">{courses.filter((c) => !!c.teacherName && c.teacherName.includes(user.fullName.split(' ').slice(-1)[0] || '—')).length}</div><div className="text-xs text-slate-500 mt-1">v katalógu {courses.length} predmetov</div></div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200"><div className="text-xs font-bold text-slate-500 uppercase">Vypísané termíny skúšok</div><div className="text-2xl font-extrabold mt-1">{exams.length}</div></div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200"><div className="text-xs font-bold text-slate-500 uppercase">Záverečné práce</div><div className="text-2xl font-extrabold mt-1">{theses.length}</div><div className="text-xs text-slate-500 mt-1">vedenie a posudky</div></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setActiveTab('studium')} className="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold">Hodnotenie študentov</button>
              <button type="button" onClick={() => setActiveTab('terminy')} className="px-4 py-2 rounded-lg bg-slate-700 text-white font-bold">Termíny skúšok</button>
              <button type="button" onClick={() => setActiveTab('zaverecna_praca')} className="px-4 py-2 rounded-lg bg-slate-700 text-white font-bold">Záverečné práce</button>
            </div>
          </div>
          ) : (
          <div className="space-y-6">
            {hasCompletedBc && (
              <div role="tablist" aria-label="Výber štúdia" className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm text-sm">
                <button type="button" role="tab" aria-selected={studyView === 'CURRENT'} onClick={() => setStudyView('CURRENT')}
                  className={`px-4 py-2 rounded-lg font-bold ${studyView === 'CURRENT' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                  Ing. — aktuálne štúdium ({CURRENT_ACADEMIC_YEAR})
                </button>
                <button type="button" role="tab" aria-selected={studyView === 'BC'} onClick={() => setStudyView('BC')}
                  className={`px-4 py-2 rounded-lg font-bold ${studyView === 'BC' ? 'bg-slate-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                  Bc. — ukončené štúdium (len na čítanie)
                </button>
              </div>
            )}

            {studyView === 'BC' && hasCompletedBc ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 text-sm">
                <span aria-hidden="true">🔒</span>
                <div>
                  <div className="font-extrabold">Ukončené bakalárske štúdium — režim len na čítanie</div>
                  <div className="text-xs mt-0.5">Zobrazujú sa archívne hodnotenia. Zápis predmetov, termíny ani žiadosti sa pre ukončené štúdium nedajú meniť.</div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-bold text-slate-500 uppercase">Hodnotené predmety (Bc.)</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1">{bcGrades.length} predmetov</div>
                  <div className="text-xs text-slate-500 mt-1">{bcYears.length ? bcYears.join(', ') : 'Bez archívnych záznamov'}</div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-bold text-slate-500 uppercase">Vážený študijný priemer (Bc.)</div>
                  <div className="text-2xl font-extrabold text-emerald-700 mt-1">{bcVsp ? bcVsp.toFixed(2) : '—'}</div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-bold text-slate-500 uppercase">Získané kredity (Bc.)</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1">{bcEarnedCredits} ECTS</div>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
                {bcGrades.length ? (
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr><th className="py-2 px-4">Akad. rok</th><th className="py-2 px-4">Kód</th><th className="py-2 px-4">Predmet</th><th className="py-2 px-4">Kredity</th><th className="py-2 px-4">Hodnotenie</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bcGrades.map((g) => (
                        <tr key={g.id}>
                          <td className="py-2 px-4">{g.academicYear}</td>
                          <td className="py-2 px-4 font-mono text-xs">{g.courseCode}</td>
                          <td className="py-2 px-4">{g.courseName}</td>
                          <td className="py-2 px-4">{g.credits}</td>
                          <td className="py-2 px-4 font-bold">{g.gradeValue} ({g.percentage} %)</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-6 text-sm text-slate-500">Systém neobsahuje archívne hodnotenia z bakalárskeho štúdia.</div>
                )}
              </div>
            </div>
            ) : (
            <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-bold text-slate-500 uppercase">Zapísané predmety ({selectedPeriod === 'ALL' ? 'ZS + LS' : selectedPeriod} 2026/2027)</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{periodEnrolledCourses.length} predmetov</div>
                <div className="text-xs text-blue-600 font-bold mt-1">
                  Súčet kreditov: {periodEnrolledCourses.reduce((s, c) => s + c.credits, 0)} ECTS
                </div>
                <select aria-label="Semester na úvodnej stránke" value={selectedPeriod} onChange={(e) => setSelectedPeriod(e.target.value as 'ZS' | 'LS' | 'ALL')} className="mt-3 border rounded-lg p-2 text-sm"><option value="ZS">ZS</option><option value="LS">LS</option><option value="ALL">Celý akademický rok</option></select>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-bold text-slate-500 uppercase">Vážený študijný priemer (VŠP)</div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                  {periodVsp ? periodVsp.toFixed(2) : '—'}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {periodGrades.length
                    ? `Z ${periodGrades.length} hodnotených predmetov (${selectedPeriod === 'ALL' ? 'ZS + LS' : selectedPeriod} ${CURRENT_ACADEMIC_YEAR})`
                    : `V ${selectedPeriod === 'ALL' ? 'akademickom roku' : selectedPeriod === 'ZS' ? 'zimnom semestri' : 'letnom semestri'} ${CURRENT_ACADEMIC_YEAR} zatiaľ bez hodnotení`}
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-bold text-slate-500 uppercase">Stav zápisného listu</div>
                <div className="text-lg font-extrabold text-blue-700 mt-1">{sheets[0]?.status || 'SCHVALENY'}</div>
                <div className="text-xs text-slate-500 mt-1">Študijný program: Informatika (FEI)</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {hasCompletedBc ? 'Archívne výsledky Bc. štúdia nájdete v prepínači „Bc. — ukončené štúdium“ vyššie.' : 'Zobrazené výsledky patria vybranému semestru aktuálneho štúdia.'}
                </div>
              </div>
            </div>
            </>
            )}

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
          )
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: UBYTOVANIE                                    */}
        {/* -------------------------------------------------- */}
        {visibleTab === 'ubytovanie' && (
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
        <Suspense fallback={null}>
          <ExamModule
          activeTab={visibleTab}
          user={user}
          courses={courses}
          exams={exams}
          newExamCourseId={newExamCourseId}
          setNewExamCourseId={setNewExamCourseId}
          newExamDate={newExamDate}
          setNewExamDate={setNewExamDate}
          newExamRoom={newExamRoom}
          setNewExamRoom={setNewExamRoom}
          newExamCapacity={newExamCapacity}
          setNewExamCapacity={setNewExamCapacity}
          newExamForm={newExamForm}
          setNewExamForm={setNewExamForm}
          newExamItems={newExamItems}
          setNewExamItems={setNewExamItems}
          handleCreateExamTerm={handleCreateExamTerm}
          handleExamRegister={handleExamRegister}
          handleExamUnregister={handleExamUnregister}
          resolveExamDetails={resolveExamDetails}
          />
        </Suspense>
        {/* -------------------------------------------------- */}
        {/* TAB: ANKETA                                        */}
        {/* -------------------------------------------------- */}
        {visibleTab === 'anketa' && (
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
        {visibleTab === 'zaverecna_praca' && (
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
        {visibleTab === 'tlacove_zostavy' && (
          <ReportsModule user={user} sheets={sheets} grades={grades} notify={notify} />
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: SPRÁVY A ĽUDIA (Organizácia TUKE + Audit)     */}
        {/* -------------------------------------------------- */}
        {visibleTab === 'spravy_ludia' && (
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

            {user.role === 'ADMIN' && auditLogs.length > 0 && (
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
        {visibleTab === 'eschranka' && (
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
