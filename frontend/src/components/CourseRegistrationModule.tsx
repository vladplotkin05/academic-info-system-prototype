import { BookOpen, CheckCircle2 } from 'lucide-react';
import type { Course, EnrollmentSheet, SessionUser } from '../types/ais';
import { CourseCatalogPanel } from './CourseCatalogPanel';

type Period = 'ZS' | 'LS' | 'ALL';
type CourseType = 'ALL' | 'P' | 'PV' | 'V';
type SortKey = 'TYPE_ASC' | 'TYPE_DESC' | 'NAME_ASC' | 'CREDITS_DESC';
type ZapisSubTab = 'zvolene' | 'rozvrh_zapis' | 'plan' | 'online_zapis';
type LabGroups = Record<number, 'A' | 'B' | 'C'>;
type Notify = (type: 'success' | 'error', message: string) => void;
type DayConfig = { key: string; sk: string; en: string; ua: string };

interface CourseRegistrationModuleProps {
  activeTab: string;
  user: SessionUser;
  courses: Course[];
  enrolledIds: number[];
  enrolledCoursesList: Course[];
  selectedPeriod: Period;
  courseTypeFilter: CourseType;
  sortBy: SortKey;
  filteredEnrolledCourses: Course[];
  acceptedCredits: number;
  availableCatalogCourses: Course[];
  zapisSubTab: ZapisSubTab;
  selectedLabGroups: LabGroups;
  bozpAccepted: boolean;
  studyRulesAccepted: boolean;
  sheets: EnrollmentSheet[];
  daysConfig: DayConfig[];
  setSelectedPeriod: (period: Period) => void;
  setCourseTypeFilter: (filter: CourseType) => void;
  setSortBy: (sort: SortKey) => void;
  setZapisSubTab: (tab: ZapisSubTab) => void;
  setSelectedLabGroups: (groups: LabGroups) => void;
  setBozpAccepted: (accepted: boolean) => void;
  setStudyRulesAccepted: (accepted: boolean) => void;
  setActiveTab: (tab: string) => void;
  handleEnrollCourse: (courseId: number) => void;
  handleUnenrollCourse: (courseId: number) => void;
  handleSubmitSheetByStudent: () => void;
  matchesSemester: (semester: string | undefined, period: Period) => boolean;
  normalizeCourseType: (type: string | undefined) => 'P' | 'PV' | 'V';
  sortCourses: (courses: Course[]) => Course[];
  tr: (key: string) => string;
  notify: Notify;
}

export function CourseRegistrationModule(props: CourseRegistrationModuleProps) {
  const {
    activeTab,
    user,
    courses,
    enrolledIds,
    enrolledCoursesList,
    selectedPeriod,
    courseTypeFilter,
    sortBy,
    filteredEnrolledCourses,
    acceptedCredits,
    availableCatalogCourses,
    zapisSubTab,
    selectedLabGroups,
    bozpAccepted,
    studyRulesAccepted,
    sheets,
    daysConfig,
    setSelectedPeriod,
    setCourseTypeFilter,
    setSortBy,
    setZapisSubTab,
    setSelectedLabGroups,
    setBozpAccepted,
    setStudyRulesAccepted,
    setActiveTab,
    handleEnrollCourse,
    handleUnenrollCourse,
    handleSubmitSheetByStudent,
    matchesSemester,
    normalizeCourseType,
    sortCourses,
    tr,
    notify,
  } = props;

  return (
    <>        {activeTab === 'zapis' && (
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
              <CourseCatalogPanel
                zapisSubTab={zapisSubTab}
                selectedPeriod={selectedPeriod}
                setSelectedPeriod={setSelectedPeriod}
                sortBy={sortBy}
                setSortBy={setSortBy}
                courseTypeFilter={courseTypeFilter}
                setCourseTypeFilter={setCourseTypeFilter}
                filteredEnrolledCourses={filteredEnrolledCourses}
                acceptedCredits={acceptedCredits}
                availableCatalogCourses={availableCatalogCourses}
                handleEnrollCourse={handleEnrollCourse}
                handleUnenrollCourse={handleUnenrollCourse}
                normalizeCourseType={normalizeCourseType}
                tr={tr}
              />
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
                      const defaultDayObj = daysConfig[(c.id + 1) % daysConfig.length];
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
    </>
  );
}