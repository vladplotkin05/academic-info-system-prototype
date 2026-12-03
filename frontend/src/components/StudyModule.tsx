import type React from 'react';
import { Award, CheckCircle2, Download } from 'lucide-react';
import { downloadProtectedFile } from '../api/client';
import type { Course, EnrollmentSheet, Grade, GradeStudentOption, SessionUser, StudentRequestItem } from '../types/ais';
import {
  AssignmentsSubmissionsModule,
  AttendanceModule,
  ScholarshipAndVspModule,
  StudentRequestsModule,
} from './MaisAdvancedFeatures';

export type StudySubTab = 'hodnotenia' | 'dochadzka' | 'stipendium' | 'zadania' | 'ziadosti';
type GradeBreakdown = { zap: number | null; sku: number | null; zapOnly: boolean };
type LetterGradePreview = { total: number; grade: string };
type Notify = (type: 'success' | 'error', message: string) => void;

interface StudyModuleProps {
  activeTab: string;
  user: SessionUser;
  courses: Course[];
  enrolledIds: number[];
  enrolledCoursesList: Course[];
  grades: Grade[];
  sheets: EnrollmentSheet[];
  studentRequests: StudentRequestItem[];
  teacherStudentsList: GradeStudentOption[];
  selectedTeacherStudent?: GradeStudentOption;
  gradeStudentId: number;
  gradeCourseId: number;
  studentNameSearch: string;
  zapocetPoints: number;
  skuskaPoints: number;
  zapocetOnlyMode: boolean;
  gradeSaving: boolean;
  studiumSubTab: StudySubTab;
  setStudiumSubTab: (tab: StudySubTab) => void;
  setGradeCourseId: (courseId: number) => void;
  setStudentNameSearch: (value: string) => void;
  setZapocetPoints: (points: number) => void;
  setSkuskaPoints: (points: number) => void;
  setZapocetOnlyMode: (only: boolean) => void;
  notify: Notify;
  loadAllData: (user: SessionUser) => Promise<void>;
  handleSubmitSheetByStudent: () => void;
  handleSheetDecision: (sheetId: number, action: 'APPROVE' | 'RETURN' | 'REOPEN', comment: string) => void;
  handleAssignGrade: (event: React.FormEvent) => void;
  selectTeacherStudent: (studentId: number) => void;
  selectTeacherCourse: (courseId: number) => void;
  computeLetterGradeFromTotal: (zap: number, exam: number, only: boolean) => LetterGradePreview;
  gradeBreakdownOf: (grade: Grade) => GradeBreakdown;
}

export function StudyModule(props: StudyModuleProps) {
  const {
    activeTab,
    user,
    courses,
    enrolledIds,
    enrolledCoursesList,
    grades,
    sheets,
    studentRequests,
    teacherStudentsList,
    selectedTeacherStudent,
    gradeStudentId,
    gradeCourseId,
    studentNameSearch,
    zapocetPoints,
    skuskaPoints,
    zapocetOnlyMode,
    gradeSaving,
    studiumSubTab,
    setStudiumSubTab,
    setGradeCourseId,
    setStudentNameSearch,
    setZapocetPoints,
    setSkuskaPoints,
    setZapocetOnlyMode,
    notify,
    loadAllData,
    handleSubmitSheetByStudent,
    handleSheetDecision,
    handleAssignGrade,
    selectTeacherStudent,
    selectTeacherCourse,
    computeLetterGradeFromTotal,
    gradeBreakdownOf,
  } = props;

  // Pod-sekcie Štúdia podľa roly: referentka = zápisné listy a žiadosti, vyučujúci = hodnotenie, dochádzka, zadania
  const STUDIUM_SUBTABS: Record<string, StudySubTab[]> = {
    STUDENT: ['hodnotenia', 'dochadzka', 'stipendium', 'zadania', 'ziadosti'],
    TEACHER: ['hodnotenia', 'dochadzka', 'zadania'],
    REGISTRAR: ['hodnotenia', 'ziadosti'],
    ADMIN: ['hodnotenia', 'dochadzka', 'stipendium', 'zadania', 'ziadosti'],
  };
  const allowedSubs = STUDIUM_SUBTABS[user.role] ?? [];
  const canSeeSub = (key: StudySubTab) => allowedSubs.includes(key);
  const effectiveSub: StudySubTab = canSeeSub(studiumSubTab) ? studiumSubTab : (allowedSubs[0] ?? 'hodnotenia');

  return (
    <>        {activeTab === 'studium' && (
          <div className="space-y-6">
            {/* Prepínač pod-modulov Štúdia: Známky / Dochádzka na cvičeniach / Kalkulačka štipendia & Graf VŠP */}
            <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm flex flex-wrap items-center gap-2">
              {canSeeSub('hodnotenia') && (
              <button
                type="button"
                onClick={() => setStudiumSubTab('hodnotenia')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                  effectiveSub === 'hodnotenia'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {user.role === 'REGISTRAR' ? '1. Zápisné listy na schválenie' : '1. Výkaz známok & Zápisný list (Zápočet / Skúška)'}
              </button>
              )}
              {canSeeSub('dochadzka') && (
              <button
                type="button"
                onClick={() => setStudiumSubTab('dochadzka')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                  effectiveSub === 'dochadzka'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                2. Dochádzka na cvičeniach (1. – 13. týždeň)
              </button>
              )}
              {canSeeSub('stipendium') && (
              <button
                type="button"
                onClick={() => setStudiumSubTab('stipendium')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                  effectiveSub === 'stipendium'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                3. Kalkulačka štipendia & Graf VŠP
              </button>
              )}
              {canSeeSub('zadania') && (
              <button
                type="button"
                onClick={() => setStudiumSubTab('zadania')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                  effectiveSub === 'zadania'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                4. Odovzdávanie zadaní (Súbory)
              </button>
              )}
              {canSeeSub('ziadosti') && (
              <button
                type="button"
                onClick={() => setStudiumSubTab('ziadosti')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 ${
                  effectiveSub === 'ziadosti'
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
              )}
            </div>

            {effectiveSub === 'dochadzka' && (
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

            {effectiveSub === 'stipendium' && (
              <ScholarshipAndVspModule user={user} grades={grades} enrolledCourses={enrolledCoursesList} />
            )}

            {effectiveSub === 'zadania' && (
              <AssignmentsSubmissionsModule user={user} courses={courses} notify={notify} />
            )}

            {effectiveSub === 'ziadosti' && (
              <StudentRequestsModule
                user={user}
                requests={studentRequests}
                onRefresh={() => loadAllData(user)}
                notify={notify}
              />
            )}

            {effectiveSub === 'hodnotenia' && (
              <>
            {user.role === 'REGISTRAR' && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 px-5 py-3 shadow-sm text-xs">
                <span className="font-bold text-slate-900">Zápisné listy študentov ({sheets.length})</span>
                <span className="text-slate-500">
                  Na schválenie: <strong className="text-amber-700">{sheets.filter((sh) => sh.status === 'ODOSLANY').length}</strong> •
                  Schválené: <strong className="text-emerald-700">{sheets.filter((sh) => sh.status === 'SCHVALENY').length}</strong>
                </span>
              </div>
            )}
            {user.role === 'REGISTRAR' && sheets.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">Žiadne zápisné listy na spracovanie.</div>
            )}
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
                          Zapísané kredity: <strong>{sheet.plannedCredits} ECTS</strong>
                          {user.role !== 'REGISTRAR' && (
                            <>
                              {' '}• VŠP: <strong>{sheet.weightedStudyAverage.toFixed(2)}</strong>
                            </>
                          )}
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

            {/* Referentka nepracuje so známkami ani štatistikou VŠP — vidí len zápisné listy na schválenie */}
            {user.role !== 'REGISTRAR' && (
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
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = user.role === 'STUDENT' ? user.studentId : gradeStudentId;
                      downloadProtectedFile(`/api/grades/${targetId}/export-pdf`, 'vypis_znamok.pdf').catch((err) =>
                        notify('error', err.message)
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF Výpis známok
                  </button>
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
            )}
              </>
            )}
          </div>
        )}

        {/* -------------------------------------------------- */}
        {/* TAB: MÔJ PROFIL (Osobné nastavenia & Bankové spojenia) */}
        {/* -------------------------------------------------- */}
    </>
  );
}