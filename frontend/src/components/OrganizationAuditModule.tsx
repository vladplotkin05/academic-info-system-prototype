import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { AuditLogEntry, OrganizationOverview } from '../types/ais';

interface Props {
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const OrganizationAuditModule: React.FC<Props> = ({ notify }) => {
  const [org, setOrg] = useState<OrganizationOverview | null>(null);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [degree, setDegree] = useState('Bc.');
  const [facultyCode, setFacultyCode] = useState('FEI');

  const loadAll = async () => {
    try {
      const [orgData, auditData, userList] = await Promise.all([
        apiRequest<OrganizationOverview>('/api/organization'),
        apiRequest<AuditLogEntry[]>('/api/audit-logs'),
        apiRequest<any[]>('/api/organization/users'),
      ]);
      setOrg(orgData);
      setLogs(auditData);
      setUsers(userList);
    } catch (e: any) {
      notify(e.message || 'Nepodarilo sa načítať organizačnú štruktúru.', 'error');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/organization/study-programs', {
        method: 'POST',
        body: JSON.stringify({
          facultyCode,
          code,
          name,
          degree,
          studyForm: 'DENNA',
          standardLengthYears: degree === 'Bc.' ? 3 : 2,
          totalCredits: degree === 'Bc.' ? 180 : 120,
        }),
      });
      notify('Študijný program bol pridaný.', 'success');
      setCode('');
      setName('');
      loadAll();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Organizačná štruktúra, RBAC a AuditLog</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">
          {org?.universityName || 'Technická univerzita v Košiciach'} (IČO: {org?.universityIco || '00397610'})
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Fakulty, katedry, akreditované študijné programy, používateľské roly a centrálny bezpečnostný AuditLog.
        </p>
      </div>

      {org && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900">Fakulty univerzity ({org.faculties.length})</h3>
            {org.faculties.map((f) => (
              <div key={f.id} className="rounded-xl bg-slate-50 p-3">
                <span className="rounded bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">{f.code}</span>
                <p className="mt-1.5 text-sm font-semibold text-slate-800">{f.name}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 lg:col-span-2">
            <h3 className="text-base font-bold text-slate-900">Katedry a ústavy ({org.departments.length})</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {org.departments.map((d) => (
                <div key={d.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-700">{d.code}</span>
                    <span className="text-[11px] font-semibold text-slate-400">{d.facultyCode} · {d.type}</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{d.name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Študijné programy */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-lg font-bold text-slate-900">Akreditované študijné programy</h3>
          <form onSubmit={handleAddProgram} className="flex flex-wrap items-center gap-2">
            <select value={facultyCode} onChange={(e) => setFacultyCode(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-xs">
              {org?.faculties.map((f) => <option key={f.code} value={f.code}>{f.code}</option>)}
            </select>
            <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Kód (napr. SOFT-BC)" className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Názov programu" className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <select value={degree} onChange={(e) => setDegree(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-xs">
              <option value="Bc.">Bc.</option>
              <option value="Ing.">Ing.</option>
              <option value="PhD.">PhD.</option>
            </select>
            <button type="submit" className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700">+ Pridať program</button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Kód</th>
                <th className="px-4 py-3">Názov programu</th>
                <th className="px-4 py-3">Stupeň</th>
                <th className="px-4 py-3">Fakulta</th>
                <th className="px-4 py-3">Dĺžka / Kredity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {org?.studyPrograms.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-bold text-blue-700">{p.code}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{p.name}</td>
                  <td className="px-4 py-3">{p.degree} ({p.studyForm})</td>
                  <td className="px-4 py-3">{p.facultyCode}</td>
                  <td className="px-4 py-3">{p.standardLengthYears} roky · {p.totalCredits} ECTS</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Používatelia a roly */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-lg font-bold text-slate-900">Evidencia osôb a používateľských rolí (RBAC)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Login / Osobné č.</th>
                <th className="px-4 py-3">Meno a tituly</th>
                <th className="px-4 py-3">Rola</th>
                <th className="px-4 py-3">Fakulta / Program</th>
                <th className="px-4 py-3">E-mail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-bold text-slate-900">{u.personalNumber}</td>
                  <td className="px-4 py-3 font-medium">{u.titles ? `${u.titles} ` : ''}{u.fullName}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{u.facultyCode} · {u.studyProgramCode}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{u.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Log */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Bezpečnostný a procesný AuditLog</h3>
            <p className="text-xs text-slate-500">Zákonná evidencia zmien zápisových listov, hodnotení, záverečných prác a katalógu.</p>
          </div>
          <button onClick={loadAll} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Obnoviť logy
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Čas</th>
                <th className="px-4 py-3">Aktér (Rola)</th>
                <th className="px-4 py-3">Akcia</th>
                <th className="px-4 py-3">Entita</th>
                <th className="px-4 py-3">Detail zmeny / Dôvod</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-400">
                    {new Date(l.createdAt).toLocaleString('sk-SK')}
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-800">
                    {l.actorUsername} <span className="font-normal text-slate-400">({l.actorRole})</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-blue-700">{l.action}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{l.entityType} #{l.entityId}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {l.details}
                    {l.reason && <span className="ml-2 italic text-amber-700">(Dôvod: {l.reason})</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
