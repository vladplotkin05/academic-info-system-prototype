import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { Thesis, ThesisTopic, SessionUser } from '../types/ais';

interface Props {
  user: SessionUser;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const ThesesModule: React.FC<Props> = ({ user, notify }) => {
  const [topics, setTopics] = useState<ThesisTopic[]>([]);
  const [allTheses, setAllTheses] = useState<Thesis[]>([]);
  const [myThesis, setMyThesis] = useState<Thesis | null>(null);
  const [loading, setLoading] = useState(true);

  // Student submit state
  const [fileName, setFileName] = useState('BP_Zaverecna_Praca_2027.pdf');
  const [abstractSk, setAbstractSk] = useState('');
  const [keywords, setKeywords] = useState('');

  // Teacher topic creation state
  const [showNewTopic, setShowNewTopic] = useState(false);
  const [titleSk, setTitleSk] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [description, setDescription] = useState('');
  const [thesisType, setThesisType] = useState<'BP' | 'DP' | 'DizP'>('BP');
  const [programCode, setProgramCode] = useState('INFORMATIKA-BC');
  const [departmentCode, setDepartmentCode] = useState('KPI');

  // Review modal state
  const [activeReviewThesis, setActiveReviewThesis] = useState<Thesis | null>(null);
  const [reviewerRole, setReviewerRole] = useState<'SUPERVISOR' | 'OPPONENT'>('SUPERVISOR');
  const [reviewText, setReviewText] = useState('');
  const [proposedGrade, setProposedGrade] = useState('A');

  const isStaff = user.role === 'TEACHER' || user.role === 'REGISTRAR' || user.role === 'ADMIN';

  const loadData = async () => {
    setLoading(true);
    try {
      const [topicsList, thesesList] = await Promise.all([
        apiRequest<ThesisTopic[]>('/api/theses/topics'),
        apiRequest<Thesis[]>('/api/theses'),
      ]);
      setTopics(topicsList);
      setAllTheses(thesesList);

      if (user.role === 'STUDENT') {
        const mine = thesesList.find((t) => t.studentId === user.studentId) || null;
        setMyThesis(mine);
        if (mine) {
          setAbstractSk(mine.abstractSk || '');
          setKeywords(mine.keywords || '');
        }
      }
    } catch (e: any) {
      notify(e.message || 'Nepodarilo sa načítať záverečné práce.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user.studentId]);

  const handleAssignTopic = async (topicId: number) => {
    try {
      await apiRequest(`/api/theses/topics/${topicId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ studentId: user.studentId }),
      });
      notify('Téma záverečnej práce vám bola úspešne pridelená!', 'success');
      loadData();
    } catch (e: any) {
      notify(e.message, 'error');
    }
  };

  const handleSubmitWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myThesis) return;
    try {
      await apiRequest(`/api/theses/${myThesis.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ fileName, abstractSk, keywords }),
      });
      notify('Práca bola odovzdaná a zaregistrovaná v CRZP!', 'success');
      loadData();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/theses/topics', {
        method: 'POST',
        body: JSON.stringify({
          titleSk,
          titleEn,
          description,
          thesisType,
          programCode,
          departmentCode,
          supervisorId: user.studentId,
        }),
      });
      notify('Téma záverečnej práce bola zverejnená.', 'success');
      setShowNewTopic(false);
      setTitleSk('');
      setTitleEn('');
      setDescription('');
      loadData();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReviewThesis) return;
    try {
      await apiRequest(`/api/theses/${activeReviewThesis.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          reviewerRole,
          opponentName: activeReviewThesis.opponentName || 'Ing. Lucia Šimková, PhD.',
          reviewText,
          proposedGrade,
        }),
      });
      notify('Posudok bol uložený.', 'success');
      setActiveReviewThesis(null);
      setReviewText('');
      loadData();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDefenseResult = async (thesisId: number, grade: string) => {
    try {
      await apiRequest(`/api/theses/${thesisId}/defense`, {
        method: 'POST',
        body: JSON.stringify({ finalGrade: grade, defenseRoom: 'Aula KPI (B32)' }),
      });
      notify(`Obhajoba uzavretá so známkou ${grade}.`, 'success');
      loadData();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Proces 3 · Záverečné práce (UC-3.1 až UC-3.5)</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Záverečné práce, CRZP a obhajoby</h2>
          <p className="mt-1 text-sm text-slate-500">
            Katalóg tém (BP/DP/DizP), registrácia v Centrálnom registri záverečných prác (CRZP), posudky a komisionálne obhajoby.
          </p>
        </div>
        {isStaff && (
          <button
            onClick={() => setShowNewTopic(!showNewTopic)}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
          >
            {showNewTopic ? 'Zavrieť formulár' : '+ Vypísať novú tému'}
          </button>
        )}
      </div>

      {showNewTopic && (
        <form onSubmit={handleCreateTopic} className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Nová téma záverečnej práce</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Názov témy (SK)</span>
              <input required value={titleSk} onChange={(e) => setTitleSk(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" placeholder="Názov v slovenčine" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Názov témy (EN)</span>
              <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" placeholder="Title in English" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Typ práce</span>
              <select value={thesisType} onChange={(e) => setThesisType(e.target.value as any)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm">
                <option value="BP">BP – Bakalárska práca</option>
                <option value="DP">DP – Diplomová práca</option>
                <option value="DizP">DizP – Dizertačná práca</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Katedra</span>
                <select value={departmentCode} onChange={(e) => setDepartmentCode(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm">
                  <option value="KPI">KPI</option>
                  <option value="KEMT">KEMT</option>
                  <option value="KKUI">KKUI</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Program</span>
                <select value={programCode} onChange={(e) => setProgramCode(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm">
                  <option value="INFORMATIKA-BC">INFORMATIKA-BC</option>
                  <option value="INFORMATIKA-ING">INFORMATIKA-ING</option>
                  <option value="KYBERBEZPECNOST-BC">KYBERBEZPECNOST-BC</option>
                </select>
              </label>
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Anotácia a ciele práce</span>
            <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-slate-300 p-3.5 text-sm" placeholder="Podrobný popis zadania..." />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700">Publikovať tému</button>
          </div>
        </form>
      )}

      {/* Študentská sekcia pre pridelenú prácu */}
      {user.role === 'STUDENT' && myThesis && (
        <section className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{myThesis.thesisType}</span>
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{myThesis.departmentCode}</span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Stav: {myThesis.status}</span>
              </div>
              <h3 className="mt-3 text-xl font-bold text-slate-900">{myThesis.titleSk}</h3>
              <p className="text-sm text-slate-500">{myThesis.titleEn}</p>
            </div>
            {myThesis.finalGrade && (
              <div className="rounded-2xl bg-emerald-600 px-5 py-3 text-center text-white">
                <p className="text-xs uppercase font-bold">Výsledok obhajoby</p>
                <p className="text-2xl font-black">{myThesis.finalGrade}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-400">Školiteľ</p>
              <p className="mt-1 font-bold text-slate-800">{myThesis.supervisorName}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-400">Oponent</p>
              <p className="mt-1 font-bold text-slate-800">{myThesis.opponentName || 'Bude určený'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-400">CRZP & Antiplagiát</p>
              <p className="mt-1 font-bold text-slate-800">
                {myThesis.crzpExternalId ? `${myThesis.crzpExternalId} (${myThesis.plagiarismScore}% zhoda)` : 'Čaká na odovzdanie PDF'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-800">Posudok školiteľa</h4>
                {myThesis.supervisorGrade && <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">Návrh: {myThesis.supervisorGrade}</span>}
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-600">{myThesis.supervisorReview || 'Posudok školiteľa zatiaľ nebol vložený.'}</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-800">Posudok oponenta</h4>
                {myThesis.opponentGrade && <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">Návrh: {myThesis.opponentGrade}</span>}
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-600">{myThesis.opponentReview || 'Posudok oponenta zatiaľ nebol vložený.'}</p>
            </div>
          </div>

          <form onSubmit={handleSubmitWork} className="border-t border-slate-100 pt-4 space-y-4">
            <h4 className="text-sm font-bold text-slate-900">Odovzdanie práce do CRZP (UC-3.3)</h4>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Názov PDF súboru (s textovou vrstvou)</span>
                <input required value={fileName} onChange={(e) => setFileName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Kľúčové slová</span>
                <input required value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="napr. Spring Boot, React, AIS, PostgreSQL" className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Abstrakt práce (SK)</span>
              <textarea required rows={2} value={abstractSk} onChange={(e) => setAbstractSk(e.target.value)} placeholder="Zhrnutie cieľov a výsledkov záverečnej práce..." className="w-full rounded-xl border border-slate-300 p-3 text-sm" />
            </label>
            <div className="flex justify-end">
              <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700">
                Odovzdať prácu a spustiť kontrolu originality CRZP
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Prehľad riešených prác pre pedagóga / referenta / admina */}
      {isStaff && (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <h3 className="font-bold text-slate-900">Pridelené záverečné práce, CRZP protokoly a obhajoby</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Študent</th>
                  <th className="px-5 py-3.5">Téma práce</th>
                  <th className="px-5 py-3.5">Stav & CRZP</th>
                  <th className="px-5 py-3.5">Posudky (Školiteľ / Oponent)</th>
                  <th className="px-5 py-3.5 text-right">Akcie / Obhajoba</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allTheses.map((th) => (
                  <tr key={th.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">{th.studentName}</p>
                      <p className="text-xs text-slate-500">{th.studentPersonalNumber}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="mr-2 rounded bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">{th.thesisType}</span>
                      <span className="font-semibold text-slate-800">{th.titleSk}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-block rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{th.status}</span>
                      {th.crzpExternalId && (
                        <p className="mt-1 text-xs text-emerald-700 font-medium">
                          {th.crzpExternalId} · Zhoda: {th.plagiarismScore}%
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p>Školiteľ: <strong>{th.supervisorGrade || '—'}</strong></p>
                      <p>Oponent: <strong>{th.opponentGrade || '—'}</strong></p>
                      {th.finalGrade && <p className="mt-1 text-emerald-700 font-bold">Obhajoba: {th.finalGrade}</p>}
                    </td>
                    <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setActiveReviewThesis(th);
                          setReviewText(th.supervisorReview || '');
                        }}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Posudok
                      </button>
                      <select
                        defaultValue=""
                        onChange={(e) => e.target.value && handleDefenseResult(th.id, e.target.value)}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-800"
                      >
                        <option value="" disabled>Zapísať obhajobu…</option>
                        <option value="A">Obhájená – A</option>
                        <option value="B">Obhájená – B</option>
                        <option value="C">Obhájená – C</option>
                        <option value="D">Obhájená – D</option>
                        <option value="E">Obhájená – E</option>
                        <option value="FX">Neobhájená – FX</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeReviewThesis && (
        <form onSubmit={handleSaveReview} className="rounded-2xl border border-blue-300 bg-blue-50/40 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-900">Vložiť posudok k práci: {activeReviewThesis.titleSk}</h4>
            <button type="button" onClick={() => setActiveReviewThesis(null)} className="text-xs font-semibold text-slate-500">Zrušiť</button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Rola posudzovateľa</span>
              <select value={reviewerRole} onChange={(e) => setReviewerRole(e.target.value as any)} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm">
                <option value="SUPERVISOR">Školiteľ (Supervisor)</option>
                <option value="OPPONENT">Oponent (Opponent)</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Navrhovaná známka</span>
              <select value={proposedGrade} onChange={(e) => setProposedGrade(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm">
                {['A', 'B', 'C', 'D', 'E', 'FX'].map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </label>
          </div>
          <textarea required rows={3} value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="Text posudku a otázky na obhajobu..." className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm" />
          <div className="flex justify-end">
            <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700">Uložiť posudok</button>
          </div>
        </form>
      )}

      {/* Katalóg vypísaných tém */}
      <section className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">Katalóg vypísaných tém záverečných prác ({topics.length})</h3>
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Načítavam témy…</div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {topics.map((topic) => {
              const assigned = topic.status === 'PRIDELENA';
              return (
                <article key={topic.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{topic.thesisType}</span>
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{topic.departmentCode} · {topic.programCode}</span>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${assigned ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        {topic.status}
                      </span>
                    </div>
                    <h4 className="mt-3 text-base font-bold text-slate-900">{topic.titleSk}</h4>
                    <p className="mt-0.5 text-xs italic text-slate-400">{topic.titleEn}</p>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{topic.description}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
                    <span className="text-slate-500">Školiteľ: <strong className="text-slate-800">{topic.supervisorName}</strong></span>
                    {user.role === 'STUDENT' && !myThesis && !assigned && (
                      <button
                        onClick={() => handleAssignTopic(topic.id)}
                        className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        Prihlásiť sa na tému
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
