import type React from 'react';
import { Calendar, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import type { Course, Exam, SessionUser } from '../types/ais';

interface ExamDetails {
  examiner: string;
  examForm: string;
  requiredItems: string[];
}

interface ExamModuleProps {
  activeTab: string;
  user: SessionUser;
  courses: Course[];
  exams: Exam[];
  newExamCourseId: number;
  setNewExamCourseId: (id: number) => void;
  newExamDate: string;
  setNewExamDate: (date: string) => void;
  newExamRoom: string;
  setNewExamRoom: (room: string) => void;
  newExamCapacity: number;
  setNewExamCapacity: (capacity: number) => void;
  newExamForm: string;
  setNewExamForm: (form: string) => void;
  newExamItems: string;
  setNewExamItems: (items: string) => void;
  handleCreateExamTerm: (event: React.FormEvent<HTMLFormElement>) => void;
  handleExamRegister: (examId: number) => void;
  handleExamUnregister: (examId: number) => void;
  resolveExamDetails: (exam: Exam, courses: Course[]) => ExamDetails;
}

export function ExamModule(props: ExamModuleProps) {
  const {
    activeTab,
    user,
    courses,
    exams,
    newExamCourseId,
    setNewExamCourseId,
    newExamDate,
    setNewExamDate,
    newExamRoom,
    setNewExamRoom,
    newExamCapacity,
    setNewExamCapacity,
    newExamForm,
    setNewExamForm,
    newExamItems,
    setNewExamItems,
    handleCreateExamTerm,
    handleExamRegister,
    handleExamUnregister,
    resolveExamDetails,
  } = props;

  return (
    <>        {activeTab === 'terminy' && (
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

    </>
  );
}
