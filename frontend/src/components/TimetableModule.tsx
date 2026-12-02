import { Calendar, Download } from 'lucide-react';
import type { Course } from '../types/ais';

type Period = 'ZS' | 'LS' | 'ALL';
type ScheduleFilter = 'ALL' | 'PREDNASKA' | 'CVICENIE';
type LangKey = 'SK' | 'EN' | 'UA';
type LabGroups = Record<number, 'A' | 'B' | 'C'>;
type DayConfig = { key: string; sk: string; en: string; ua: string };

interface TimetableModuleProps {
  activeTab: string;
  courses: Course[];
  enrolledCoursesList: Course[];
  selectedPeriod: Period;
  lang: LangKey;
  scheduleTypeFilter: ScheduleFilter;
  selectedLabGroups: LabGroups;
  daysConfig: DayConfig[];
  matchesSemester: (semester: string | undefined, period: Period) => boolean;
  setScheduleTypeFilter: (filter: ScheduleFilter) => void;
  handleDownloadIcs: () => void;
  tr: (key: string) => string;
}

export function TimetableModule(props: TimetableModuleProps) {
  const {
    activeTab,
    courses,
    enrolledCoursesList,
    selectedPeriod,
    lang,
    scheduleTypeFilter,
    selectedLabGroups,
    daysConfig,
    matchesSemester,
    setScheduleTypeFilter,
    handleDownloadIcs,
    tr,
  } = props;

  return (
    <>        {activeTab === 'rozvrh' && (() => {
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
            for (let dOffset = 0; dOffset < daysConfig.length; dOffset++) {
              const dKey = daysConfig[(preferredDayIdx + dOffset) % daysConfig.length].key;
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
                  {daysConfig.map((dayObj) => {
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
    </>
  );
}
