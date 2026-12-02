import React from 'react';
import { XCircle } from 'lucide-react';
import { LiveClock } from './LiveClock';

const DEMO_ACCOUNTS = [
  { label: 'Študentka (Jana Uhliarová)', number: 'AIS2026001', pass: 'heslo123', roleBadge: 'STUDENT' },
  { label: 'Ubytovačka ŠDaJ (Bc. Katarína Horváthová)', number: 'UBYTOVACKA', pass: 'ubyt123', roleBadge: 'UBYTOVACKA' },
  { label: 'Študent (Ján Novák)', number: '123456', pass: 'password', roleBadge: 'STUDENT' },
  { label: 'Študent 2 (Peter Novák)', number: 'AIS2026002', pass: 'heslo123', roleBadge: 'STUDENT' },
  { label: 'Vyučujúci (doc. Ing. Peter Skúšobný, PhD.)', number: 'TEACHER', pass: 'teacher123', roleBadge: 'TEACHER' },
  { label: 'Študijná referentka (Mgr. Mária Kováčová)', number: 'REGISTRAR', pass: 'referent123', roleBadge: 'REGISTRAR' },
  { label: 'Administrátor CIT (Ing. AIS Administrátor)', number: 'ADMIN', pass: 'admin123', roleBadge: 'ADMIN' },
];

interface LoginScreenProps {
  personalNumber: string;
  password: string;
  authError: string | null;
  onPersonalNumberChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onLogin: (personalNumber: string, password: string) => void;
}

export function LoginScreen({
  personalNumber,
  password,
  authError,
  onPersonalNumberChange,
  onPasswordChange,
  onLogin,
}: LoginScreenProps) {
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onLogin(personalNumber, password);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-between p-4">
      <div className="max-w-5xl w-full mx-auto pt-4 flex items-center justify-between text-white/80 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-white text-lg shadow-lg">M</div>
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
            <h1 className="text-2xl font-extrabold tracking-tight leading-snug">Technická univerzita v Košiciach</h1>
            <p className="mt-3 text-slate-300 text-xs leading-relaxed">
              Kompletný portál študenta a pedagóga: zápis predmetov (PS/PZP, PP), interaktívny rozvrh, termíny skúšok,
              ubytovanie v ŠD Jedlíkova, anketa, záverečné práce (CRZP) a elektronická schránka.
            </p>
          </div>

          <div className="mt-8 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-300">Rýchle prihlásenie (Demo roly):</p>
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.number}
                type="button"
                onClick={() => {
                  onPersonalNumberChange(account.number);
                  onPasswordChange(account.pass);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border transition flex items-center justify-between ${
                  personalNumber === account.number
                    ? 'bg-blue-600/30 border-blue-400 text-white'
                    : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                }`}
              >
                <div>
                  <div className="text-xs font-bold">{account.label}</div>
                  <div className="text-[10px] text-slate-300">Login: {account.number}</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-600 text-white">{account.roleBadge}</span>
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
            <div role="alert" className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 font-semibold">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="personal-number" className="block text-xs font-bold text-slate-700 mb-1">Osobné číslo / Login</label>
              <input
                id="personal-number"
                type="text"
                value={personalNumber}
                onChange={(event) => onPersonalNumberChange(event.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none text-sm font-medium"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold text-slate-700 mb-1">Heslo</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => onPasswordChange(event.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none text-sm font-medium"
                required
              />
            </div>

            <button type="submit" className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-lg shadow transition text-sm">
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
