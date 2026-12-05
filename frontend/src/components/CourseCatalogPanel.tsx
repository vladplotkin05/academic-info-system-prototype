import { ArrowUpDown, CheckCircle2, Plus, Printer } from 'lucide-react';
import type { Course } from '../types/ais';

type Period = 'ZS' | 'LS' | 'ALL';
type CourseType = 'ALL' | 'P' | 'PV' | 'V';
type SortKey = 'TYPE_ASC' | 'TYPE_DESC' | 'NAME_ASC' | 'CREDITS_DESC';
type ZapisSubTab = 'zvolene' | 'rozvrh_zapis' | 'plan' | 'online_zapis';

interface CourseCatalogPanelProps {
  zapisSubTab: ZapisSubTab;
  selectedPeriod: Period;
  setSelectedPeriod: (period: Period) => void;
  sortBy: SortKey;
  setSortBy: (sort: SortKey) => void;
  courseTypeFilter: CourseType;
  setCourseTypeFilter: (filter: CourseType) => void;
  filteredEnrolledCourses: Course[];
  acceptedCredits: number;
  availableCatalogCourses: Course[];
  handleEnrollCourse: (courseId: number) => void;
  handleUnenrollCourse: (courseId: number) => void;
  normalizeCourseType: (type: string | undefined) => 'P' | 'PV' | 'V';
  tr: (key: string) => string;
}

export function CourseCatalogPanel(props: CourseCatalogPanelProps) {
  const {
    zapisSubTab,
    selectedPeriod,
    setSelectedPeriod,
    sortBy,
    setSortBy,
    courseTypeFilter,
    setCourseTypeFilter,
    filteredEnrolledCourses,
    acceptedCredits,
    availableCatalogCourses,
    handleEnrollCourse,
    handleUnenrollCourse,
    normalizeCourseType,
    tr,
  } = props;

  return (
    <>
      {zapisSubTab === 'zvolene' && (
                <>
                  {/* Filtre: Obdobie, P/PV/V a Zoradenie */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs text-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                        <span className="font-bold">{tr('period')}:</span>
                        <select
                          value={selectedPeriod}
                          onChange={(e) => setSelectedPeriod(e.target.value as 'ZS' | 'LS' | 'ALL')}
                          className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold text-slate-800 max-w-full min-w-0"
                        >
                          <option value="ZS">Zimný semester (ZS 2026/2027)</option>
                          <option value="LS">Letný semester (LS 2026/2027)</option>
                          <option value="ALL">Celý akademický rok 2026/2027 (ZS + LS)</option>
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                        <ArrowUpDown className="w-4 h-4 text-blue-600" />
                        <span className="font-bold">{tr('sortBy')}:</span>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as SortKey)}
                          className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold text-slate-800 max-w-full min-w-0"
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
                      <div className="flex flex-wrap items-center gap-2 min-w-0" role="group" aria-label="Filter záväznosti">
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
      </>
  );
}
