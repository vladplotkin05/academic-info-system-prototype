import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { EnrollmentSheet, SessionUser } from '../types/ais';

interface Props {
  user: SessionUser;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const EnrollmentSheetsModule: React.FC<Props> = ({ user, notify }) => {
  const [mySheet, setMySheet] = useState<EnrollmentSheet | null>(null);
  const [allSheets, setAllSheets] = useState<EnrollmentSheet[]>([]);
  const [commentBySheet, setCommentBySheet] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);

  const isRegistrarOrAdmin = user.role === 'REGISTRAR' || user.role === 'ADMIN' || user.role === 'TEACHER';

  const loadSheets = async () => {
    setLoading(true);
    try {
      if (user.role === 'STUDENT') {
        const sheet = await apiRequest<EnrollmentSheet>(`/api/enrollment-sheets/student/${user.studentId}`);
        setMySheet(sheet);
      } else {
        const sheets = await apiRequest<EnrollmentSheet[]>('/api/enrollment-sheets');
        setAllSheets(sheets);
      }
    } catch (e: any) {
      notify(e.message || 'Zápisové listy sa nepodarilo načítať.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSheets();
  }, [user.studentId, user.role]);

  const handleSubmitSheet = async () => {
    try {
      const updated = await apiRequest<EnrollmentSheet>(`/api/enrollment-sheets/student/${user.studentId}/submit`, {
        method: 'POST',
      });
      setMySheet(updated);
      notify('Zápisový list bol odoslaný študijnému referentovi na schválenie.', 'success');
    } catch (e: any) {
      notify(e.message, 'error');
    }
  };

  const handleDecision = async (sheetId: number, action: 'APPROVE' | 'RETURN' | 'REOPEN') => {
    try {
      await apiRequest(`/api/enrollment-sheets/${sheetId}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          comment: commentBySheet[sheetId] || '',
          actorName: user.fullName,
        }),
      });
      notify(`Stav zápisového listu bol aktualizovaný (${action}).`, 'success');
      loadSheets();
    } catch (e: any) {
      notify(e.message, 'error');
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'SCHVALENY':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'ODOSLANY':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'VRATENY':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Proces 1 & 2 · Zápisový list a VŠP (UC-1.3 & UC-2.4)</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Zápisové listy a vážený študijný priemer (VŠP)</h2>
        <p className="mt-1 text-sm text-slate-500">
          Workflow zápisového listu: DRAFT → ODOSLANÝ → SCHVÁLENÝ / VRÁTENÝ / OTVORENÝ_REFERENTOM a automatický výpočet VŠP.
        </p>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Načítavam zápisové listy…
        </div>
      )}

      {!loading && user.role === 'STUDENT' && mySheet && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-400">Stav zápisového listu</p>
              <span className={`mt-2 inline-block rounded-full border px-3 py-1 text-xs font-bold ${statusBadge(mySheet.status)}`}>
                {mySheet.status}
              </span>
              <p className="mt-2 text-xs text-slate-500">Akad. rok {mySheet.academicYear} · {mySheet.studyYear}. ročník</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-400">Plánované kredity</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{mySheet.plannedCredits} <span className="text-sm font-normal text-slate-400">/ 60 ECTS</span></p>
              <p className="mt-1 text-xs text-slate-500">Aktuálne zapísané predmety</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-400">Získané kredity</p>
              <p className="mt-2 text-2xl font-bold text-emerald-700">{mySheet.earnedCredits} <span className="text-sm font-normal text-slate-400">ECTS</span></p>
              <p className="mt-1 text-xs text-slate-500">Úspešne absolvované predmety (A–E)</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-400">Vážený študijný priemer (VŠP)</p>
              <p className="mt-2 text-2xl font-bold text-blue-700">{mySheet.weightedStudyAverage.toFixed(2)}</p>
              <p className="mt-1 text-xs text-slate-500">Vzorec: ∑(kᵢ · zᵢ) / ∑kᵢ</p>
            </div>
          </div>

          {mySheet.registrarComment && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <strong>Stanovisko študijného referenta:</strong> {mySheet.registrarComment}
              {mySheet.signedBy && <span className="ml-2 text-xs opacity-75">({mySheet.signedBy})</span>}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="font-bold text-slate-900">Predmety v zápisovom liste ({mySheet.registeredCourses.length})</h3>
                <p className="text-xs text-slate-500">Študijný program: {mySheet.studyProgramCode} ({mySheet.facultyCode})</p>
              </div>
              {mySheet.status !== 'SCHVALENY' && (
                <button
                  onClick={handleSubmitSheet}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
                >
                  Odoslať zápisový list na schválenie referentovi
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Kód</th>
                    <th className="px-5 py-3.5">Názov predmetu</th>
                    <th className="px-5 py-3.5">Kategória</th>
                    <th className="px-5 py-3.5">Semester</th>
                    <th className="px-5 py-3.5">Kredity</th>
                    <th className="px-5 py-3.5">Stav registrácie</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mySheet.registeredCourses.map((c) => (
                    <tr key={c.courseId}>
                      <td className="px-5 py-3.5 font-bold text-blue-700">{c.code}</td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">{c.name}</td>
                      <td className="px-5 py-3.5 text-slate-600">{c.type}</td>
                      <td className="px-5 py-3.5 text-slate-600">{c.semester}</td>
                      <td className="px-5 py-3.5 font-semibold">{c.credits} ECTS</td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{c.enrollmentStatus}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {!loading && isRegistrarOrAdmin && (
        <div className="space-y-4">
          {allSheets.map((sheet) => (
            <article key={sheet.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-lg">{sheet.studentName}</span>
                    <span className="text-xs font-semibold text-slate-400">({sheet.personalNumber})</span>
                    <span className={`rounded-full border px-3 py-0.5 text-xs font-bold ${statusBadge(sheet.status)}`}>
                      {sheet.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Program: <strong>{sheet.studyProgramCode}</strong> · Fakulta: {sheet.facultyCode} · Akad. rok: {sheet.academicYear}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <div className="rounded-xl bg-slate-50 px-3.5 py-2">
                    Plánované: <strong>{sheet.plannedCredits} ECTS</strong>
                  </div>
                  <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-emerald-800">
                    Získané: <strong>{sheet.earnedCredits} ECTS</strong>
                  </div>
                  <div className="rounded-xl bg-blue-50 px-3.5 py-2 text-blue-800">
                    VŠP: <strong>{sheet.weightedStudyAverage.toFixed(2)}</strong>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {sheet.registeredCourses.map((c) => (
                  <span key={c.courseId} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                    <strong>{c.code}</strong> · {c.name} ({c.credits} ECTS)
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <input
                  value={commentBySheet[sheet.id] || ''}
                  onChange={(e) => setCommentBySheet({ ...commentBySheet, [sheet.id]: e.target.value })}
                  placeholder="Komentár / dôvod rozhodnutia referenta (zapíše sa aj do AuditLogu)..."
                  className="min-w-[280px] flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleDecision(sheet.id, 'APPROVE')}
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    Schváliť a uzamknúť (SCHVALENY)
                  </button>
                  <button
                    onClick={() => handleDecision(sheet.id, 'RETURN')}
                    className="rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
                  >
                    Vrátiť na prepracovanie (VRATENY)
                  </button>
                  <button
                    onClick={() => handleDecision(sheet.id, 'REOPEN')}
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Odomknúť referentom (A10)
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
