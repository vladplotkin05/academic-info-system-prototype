import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  FileCheck2,
  FileUp,
  FolderKanban,
  Printer,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Utensils,
  AlertTriangle,
  X,
  XCircle,
} from 'lucide-react';
import { apiFetch, downloadProtectedFile } from '../api/client';
import {
  Course,
  EnrollmentSheet,
  FinanceRecord,
  Grade,
  GradeStudentOption,
  SessionUser,
  StudentRequestItem,
  SubmissionItem,
} from '../types/ais';

// ============================================================================
// 1. DETERMINISTICKÝ VEKTOROVÝ QR KÓD & ČIAROVÝ KÓD PRE ÚRADNÉ POTVRDENIA / ISIC
// ============================================================================
export const QrCodeSvg: React.FC<{ value: string; size?: number; darkColor?: string }> = ({
  value,
  size = 108,
  darkColor = '#0f172a',
}) => {
  const modules = useMemo(() => {
    const N = 25;
    const grid: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
    const reserved: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

    const placeFinder = (r0: number, c0: number) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r;
          const cc = c0 + c;
          if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
          reserved[rr][cc] = true;
          const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[rr][cc] = inOuter && (onBorder || inCore);
        }
      }
    };

    placeFinder(0, 0);
    placeFinder(0, N - 7);
    placeFinder(N - 7, 0);

    // Alignment pattern (5x5) at (16, 16)
    for (let r = 16; r <= 20; r++) {
      for (let c = 16; c <= 20; c++) {
        reserved[r][c] = true;
        const onBorder = r === 16 || r === 20 || c === 16 || c === 20;
        const center = r === 18 && c === 18;
        grid[r][c] = onBorder || center;
      }
    }

    // Timing patterns
    for (let i = 8; i < N - 8; i++) {
      reserved[6][i] = true;
      reserved[i][6] = true;
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // Deterministic hash stream from value
    let seed = 2166136261;
    for (let i = 0; i < value.length; i++) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    let state = seed >>> 0 || 0x9e3779b9;
    const nextBit = () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return ((state >>> 0) & 1) === 1;
    };

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (!reserved[r][c]) {
          grid[r][c] = nextBit();
        }
      }
    }
    return grid;
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 27 27"
      className="bg-white rounded-lg border border-slate-200 p-1 shrink-0"
      aria-label="QR verifikačný kód"
    >
      <rect x="0" y="0" width="27" height="27" fill="#ffffff" />
      {modules.map((row, r) =>
        row.map((cell, c) =>
          cell ? <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width="1" height="1" fill={darkColor} /> : null
        )
      )}
    </svg>
  );
};

const BarcodeSvg: React.FC<{ code: string }> = ({ code }) => {
  const bars = useMemo(() => {
    const out: { w: number; black: boolean }[] = [];
    let acc = 7;
    for (let i = 0; i < code.length * 3; i++) {
      acc = (acc * 31 + code.charCodeAt(i % code.length) + i) % 97;
      out.push({ w: (acc % 3) + 1, black: i % 2 === 0 });
    }
    return out;
  }, [code]);

  let x = 0;
  const totalW = bars.reduce((s, b) => s + b.w, 0);

  return (
    <svg viewBox={`0 0 ${totalW} 32`} className="w-full h-8 bg-white rounded px-2 py-1">
      {bars.map((b, idx) => {
        const curX = x;
        x += b.w;
        return b.black ? <rect key={idx} x={curX} y={0} width={b.w} height={32} fill="#0f172a" /> : null;
      })}
    </svg>
  );
};

// ============================================================================
// 2. ÚRADNÉ POTVRDENIE O NÁVŠTEVE ŠKOLY S QR KÓDOM, PEČIATKOU A TLAČOU NA 1 A4
// ============================================================================
interface CertificateProps {
  user: SessionUser;
  sheets: EnrollmentSheet[];
  grades: Grade[];
}

export const OfficialStudyCertificate: React.FC<CertificateProps> = ({ user, sheets, grades }) => {
  const [purpose, setPurpose] = useState<string>(
    'Dopravcovia v SR (ZSSK / MHD) — uplatnenie nároku na zľavnené cestovné'
  );

  const ownSheet = useMemo(
    () =>
      sheets.find((s) => s.studentId === user.studentId || s.personalNumber === user.personalNumber) || sheets[0],
    [sheets, user]
  );

  const studentMeta = useMemo(() => {
    let progCode = user.studyProgramCode || ownSheet?.studyProgramCode || 'INFORMATIKA-ING';
    let facCode = user.facultyCode || ownSheet?.facultyCode || 'FEI';
    let year = user.studyYear || (ownSheet as any)?.studyYear || 1;

    if (user.personalNumber === '123456' && progCode === 'INFORMATIKA-ING' && year <= 1) {
      progCode = 'UI-ING';
      year = 2;
    } else if (user.personalNumber === 'AIS2026002') {
      progCode = 'KYBERBEZPECNOST-BC';
      year = 3;
    }

    const upper = progCode.toUpperCase();
    const isBc = upper.endsWith('-BC');
    const degreeText = isBc ? 'I. stupeň (bakalárske štúdium — Bc.)' : 'II. stupeň (inžinierske štúdium — Ing.)';
    const standardLength = isBc ? '3 roky' : '2 roky';

    let progName = 'Informatika (2508T00)';
    if (upper.includes('KYBER')) progName = 'Kybernetická bezpečnosť (2508R05)';
    else if (upper.startsWith('UI')) progName = 'Umelá inteligencia (2508T04)';

    const facultyFull =
      facCode === 'EkF'
        ? 'Ekonomická fakulta (EkF TUKE)'
        : facCode === 'SjF'
        ? 'Strojnícka fakulta (SjF TUKE)'
        : 'Fakulta elektrotechniky a informatiky (FEI TUKE)';

    const birthDate =
      user.personalNumber === '123456'
        ? '22.08.2002'
        : user.personalNumber === 'AIS2026002'
        ? '09.11.2004'
        : '14.05.2003';

    const docNumber = `FEI-ŠO-2026/${1040 + (user.studentId || 1) * 17}`;
    const verifyCode = `TUKE-2026-${user.personalNumber}-9F4A`;
    const verifyUrl = `https://mais.tuke.sk/verify/${verifyCode}`;

    return {
      progCode,
      progName,
      facCode,
      facultyFull,
      year: year || 1,
      degreeText,
      standardLength,
      birthDate,
      docNumber,
      verifyCode,
      verifyUrl,
      credits: ownSheet?.plannedCredits || 30,
      earnedCredits: grades.reduce((s, g) => s + (g.gradeValue !== 'FX' ? g.credits : 0), 0),
    };
  }, [user, ownSheet, grades]);

  const handlePrintStandaloneA4 = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      {/* Ovládací panel nad dokumentom (skrytý pri tlači!) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex-1 min-w-[240px]">
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Účel vystavenia úradného potvrdenia o návšteve školy:
          </label>
          <select
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
          >
            <option value="Dopravcovia v SR (ZSSK / MHD) — uplatnenie nároku na zľavnené cestovné">
              Dopravcovia v SR (ZSSK / MHD) — uplatnenie nároku na zľavnené cestovné
            </option>
            <option value="Sociálna poisťovňa / Zdravotná poisťovňa — preukázanie štatútu študenta">
              Sociálna poisťovňa / Zdravotná poisťovňa — preukázanie štatútu študenta
            </option>
            <option value="Oddelenie cudzineckej polície PZ SR — účel prechodného pobytu za účelom štúdia">
              Oddelenie cudzineckej polície PZ SR — účel prechodného pobytu za účelom štúdia
            </option>
            <option value="Zamestnávateľ / Daňový úrad — uplatnenie daňového bonusu a dohody o brigádnickej práci">
              Zamestnávateľ / Daňový úrad — uplatnenie daňového bonusu a dohody o brigádnickej práci
            </option>
          </select>
        </div>

        <button
          type="button"
          onClick={handlePrintStandaloneA4}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm transition"
        >
          <Printer className="w-4 h-4" />
          Vytlačiť / Uložiť úradné potvrdenie (PDF A4 s QR kódom)
        </button>
      </div>

      {/* Samotný hárok úradného potvrdenia A4 */}
      <div className="print-certificate-sheet bg-white rounded-2xl border border-slate-300 shadow-md p-6 sm:p-10 max-w-4xl mx-auto text-slate-900 relative overflow-hidden">
        {/* Jemný vodoznak TUKE na pozadí */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.035]"
        >
          <div className="text-[110px] font-black tracking-widest -rotate-12 text-blue-950">TUKE KOŠICE</div>
        </div>

        {/* Hlavička univerzity a fakulty */}
        <div className="relative flex flex-wrap items-start justify-between gap-4 border-b-2 border-blue-900 pb-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-900 to-indigo-800 text-white flex flex-col items-center justify-center font-black shadow-sm shrink-0 border-2 border-blue-200">
              <span className="text-base leading-none tracking-wider">TU</span>
              <span className="text-[9px] font-bold tracking-widest text-blue-200 mt-0.5">KOŠICE</span>
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-blue-800">
                Slovenská republika • Verejná vysoká škola
              </div>
              <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-slate-900">
                Technická univerzita v Košiciach
              </h2>
              <div className="text-xs font-semibold text-slate-600">
                {studentMeta.facultyFull} • Letná 1/9, 042 00 Košice • IČO: 00 397 610
              </div>
            </div>
          </div>

          <div className="text-right text-[11px] font-mono text-slate-600 space-y-0.5">
            <div>
              Číslo spisu: <strong className="text-slate-900">{studentMeta.docNumber}</strong>
            </div>
            <div>
              Kód overenia: <strong className="text-blue-800">{studentMeta.verifyCode}</strong>
            </div>
            <div>
              Dátum vystavenia: <strong>{new Date().toLocaleDateString('sk-SK')}</strong>
            </div>
          </div>
        </div>

        {/* Hlavný titulok dokumentu */}
        <div className="relative text-center py-5">
          <h1 className="text-xl sm:text-2xl font-black tracking-wide text-slate-950 uppercase">
            Potvrdenie o návšteve vysokej školy
          </h1>
          <p className="text-xs font-semibold text-slate-600 mt-1">
            pre akademický rok <strong className="text-slate-900">2026/2027</strong> (platnosť od{' '}
            <strong>01.09.2026</strong> do <strong>31.08.2027</strong>)
          </p>
        </div>

        {/* Tabuľka osobných a študijných údajov */}
        <div className="relative rounded-xl border border-slate-300 overflow-hidden text-xs">
          <div className="bg-slate-100 px-4 py-2 font-extrabold uppercase tracking-wider text-[11px] text-slate-700 border-b border-slate-300">
            1. Identifikačné údaje študenta a štúdia
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-4 space-y-2.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Meno, priezvisko a tituly:</span>
                <strong className="text-slate-900 text-right">{user.fullName}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Dátum narodenia:</span>
                <strong className="text-slate-900">{studentMeta.birthDate}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Osobné číslo v MAIS:</span>
                <strong className="font-mono text-blue-800">{user.personalNumber}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Číslo preukazu ISIC:</span>
                <strong className="font-mono text-slate-900">S 421 000 998 877 X</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Trvalé bydlisko:</span>
                <strong className="text-slate-900 text-right">Hlavná 114/28, 080 01 Prešov, SR</strong>
              </div>
            </div>

            <div className="p-4 space-y-2.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Fakulta:</span>
                <strong className="text-slate-900 text-right">{studentMeta.facultyFull}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Študijný program:</span>
                <strong className="text-slate-900 text-right">{studentMeta.progName}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Stupeň a ročník štúdia:</span>
                <strong className="text-slate-900 text-right">
                  {studentMeta.degreeText}, {studentMeta.year}. ročník
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Forma a metóda štúdia:</span>
                <strong className="text-emerald-800">Denná • Prezenčná (štandard: {studentMeta.standardLength})</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Predpokladané ukončenie:</span>
                <strong className="text-slate-900">30.06.2028 (štátna skúška)</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Právna doložka a účel potvrdenia */}
        <div className="relative mt-4 space-y-2.5 text-xs leading-relaxed text-slate-700 bg-slate-50 rounded-xl p-4 border border-slate-200">
          <p>
            <strong>Technická univerzita v Košiciach</strong> týmto úradne potvrdzuje, že vyššie uvedený študent /
            študentka je v akademickom roku <strong>2026/2027</strong> riadne zapísaný(-á) na denné štúdium v zmysle{' '}
            <strong>§ 69 zákona č. 131/2002 Z. z. o vysokých školách</strong> a o zmene a doplnení niektorých zákonov v
            znení neskorších predpisov. Štúdium nebolo prerušené ani skončené.
          </p>
          <p className="pt-1 border-t border-slate-200 text-slate-800">
            <span className="text-slate-500">Účel vystavenia potvrdenia:</span>{' '}
            <strong>{purpose}</strong>
          </p>
        </div>

        {/* Spodná časť: QR kód na overenie pravosti + Okrúhla úradná pečiatka FEI TUKE + Podpis prodekana */}
        <div className="relative mt-6 pt-5 border-t border-slate-300 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
          {/* QR verifikácia */}
          <div className="sm:col-span-6 flex items-center gap-3.5 bg-blue-50/60 border border-blue-200 rounded-xl p-3">
            <QrCodeSvg value={studentMeta.verifyUrl} size={96} darkColor="#1e3a8a" />
            <div className="text-[11px] space-y-1">
              <div className="font-extrabold text-blue-950 flex items-center gap-1">
                <FileCheck2 className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                Elektronická pečať a QR verifikácia
              </div>
              <p className="text-slate-600 leading-snug">
                Dokument je podpísaný kvalifikovanou elektronickou pečaťou TUKE (eIDAS). Pravosť overíte načítaním QR
                kódu:
              </p>
              <div className="font-mono text-[10px] text-blue-800 break-all font-bold">{studentMeta.verifyUrl}</div>
              <div className="font-mono text-[9px] text-slate-400">
                SHA-256: 8f4e2c91a0d7b63e51c984f12d0a3b97
              </div>
            </div>
          </div>

          {/* Okrúhla pečiatka + Podpis */}
          <div className="sm:col-span-6 flex items-center justify-around gap-4">
            {/* SVG okrúhla úradná pečiatka */}
            <svg width="108" height="108" viewBox="0 0 120 120" className="shrink-0 opacity-90 -rotate-6">
              <circle cx="60" cy="60" r="54" fill="none" stroke="#1d4ed8" strokeWidth="2.5" />
              <circle cx="60" cy="60" r="49" fill="none" stroke="#1d4ed8" strokeWidth="1" strokeDasharray="3 2" />
              <circle cx="60" cy="60" r="30" fill="none" stroke="#1d4ed8" strokeWidth="1.2" />
              <text x="60" y="22" textAnchor="middle" fill="#1d4ed8" fontSize="6.8" fontWeight="800">
                TECHNICKÁ UNIVERZITA
              </text>
              <text x="60" y="31" textAnchor="middle" fill="#1d4ed8" fontSize="6.5" fontWeight="700">
                V KOŠICIACH
              </text>
              <text x="60" y="57" textAnchor="middle" fill="#1e40af" fontSize="9.5" fontWeight="900">
                FEI TUKE
              </text>
              <text x="60" y="68" textAnchor="middle" fill="#1d4ed8" fontSize="6.5" fontWeight="700">
                ŠTUDIJNÉ ODD.
              </text>
              <text x="60" y="96" textAnchor="middle" fill="#1d4ed8" fontSize="6.5" fontWeight="800">
                • KOŠICE •
              </text>
            </svg>

            {/* Podpis prodekana / študijného oddelenia */}
            <div className="text-center text-xs">
              <svg width="135" height="44" viewBox="0 0 150 48" className="mx-auto text-blue-800">
                <path
                  d="M12 34 C 26 10, 38 40, 52 20 C 62 6, 68 35, 82 22 C 95 10, 108 32, 138 16"
                  fill="none"
                  stroke="#1e40af"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M28 39 Q 78 33, 132 37"
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
              <div className="border-t border-slate-400 pt-1 font-bold text-slate-900 text-[11px]">
                doc. Ing. František Jakab, PhD.
              </div>
              <div className="text-[10px] text-slate-500">prodekan pre vzdelávanie FEI TUKE</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. EVIDENCIA DOCHÁDZKY NA CVIČENIACH (1. – 13. TÝŽDEŇ SEMESTRA)
// ============================================================================
type AttendanceStatus = 'P' | 'N' | 'O' | '-';

const ATTENDANCE_STORAGE_KEY = 'mais_attendance_matrix_v1';

interface AttendanceModuleProps {
  user: SessionUser;
  courses: Course[];
  enrolledIds: number[];
  teacherStudents: GradeStudentOption[];
  selectedStudentId: number;
  onSelectStudent: (studentId: number) => void;
  notify: (type: 'success' | 'error', text: string) => void;
}

const buildDefaultWeeks = (studentId: number, courseId: number): AttendanceStatus[] => {
  const weeks: AttendanceStatus[] = [];
  for (let w = 1; w <= 13; w++) {
    if (w > 10) {
      weeks.push('-');
    } else {
      const h = (studentId * 17 + courseId * 13 + w * 7) % 19;
      if (h === 3) weeks.push('N');
      else if (h === 11) weeks.push('O');
      else weeks.push('P');
    }
  }
  return weeks;
};

export const AttendanceModule: React.FC<AttendanceModuleProps> = ({
  user,
  courses,
  enrolledIds,
  teacherStudents,
  selectedStudentId,
  onSelectStudent,
  notify,
}) => {
  const isTeacherOrAdmin = user.role === 'TEACHER' || user.role === 'ADMIN';
  const targetStudentId = isTeacherOrAdmin ? selectedStudentId : user.studentId;

  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus[]>>(() => {
    try {
      const raw = localStorage.getItem(ATTENDANCE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [excuseReason, setExcuseReason] = useState('Lekárske potvrdenie — akútne respiračné ochorenie (MUDr. Kováč)');

  const activeCourses = useMemo(() => {
    if (user.role === 'STUDENT' && enrolledIds.length > 0) {
      const list = courses.filter((c) => enrolledIds.includes(c.id));
      if (list.length > 0) return list;
    }
    return courses.slice(0, 6);
  }, [courses, enrolledIds, user.role]);

  const getWeeks = (sId: number, cId: number): AttendanceStatus[] => {
    const key = `${sId}:${cId}`;
    return attendanceMap[key] || buildDefaultWeeks(sId, cId);
  };

  const saveWeeks = (sId: number, cId: number, nextWeeks: AttendanceStatus[]) => {
    const key = `${sId}:${cId}`;
    const updated = { ...attendanceMap, [key]: nextWeeks };
    setAttendanceMap(updated);
    try {
      localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const cycleStatus = (course: Course, weekIdx: number) => {
    if (!isTeacherOrAdmin) return;
    const order: AttendanceStatus[] = ['P', 'N', 'O', '-'];
    const current = getWeeks(targetStudentId, course.id);
    const nextStatus = order[(order.indexOf(current[weekIdx]) + 1) % order.length];
    const copy = [...current];
    copy[weekIdx] = nextStatus;
    saveWeeks(targetStudentId, course.id, copy);
  };

  const handleExcuseFirstAbsence = (course: Course) => {
    const current = getWeeks(targetStudentId, course.id);
    const idx = current.findIndex((st) => st === 'N');
    if (idx === -1) {
      notify('error', `V predmete ${course.code} nemáte žiadnu neospravedlnenú neúčasť.`);
      return;
    }
    const copy = [...current];
    copy[idx] = 'O';
    saveWeeks(targetStudentId, course.id, copy);
    notify(
      'success',
      `Elektronická ospravedlnenka pre ${idx + 1}. týždeň z predmetu ${course.code} bola zaevidovaná (${excuseReason}).`
    );
  };

  const selectedStudentObj = teacherStudents.find((s) => s.studentId === targetStudentId);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-blue-600" />
            Dochádzka na cvičeniach (1. – 13. týždeň semestra)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Podľa Študijného poriadku TUKE je na udelenie zápočtu povolená maximálne{' '}
            <strong>3× neospravedlnená neúčasť</strong> za semester.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800">P — Prítomný</span>
          <span className="px-2.5 py-1 rounded-md bg-rose-100 text-rose-800">N — Neúčasť</span>
          <span className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-800">O — Ospravedlnená (lekár)</span>
          <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600">— — Plánované</span>
        </div>
      </div>

      {isTeacherOrAdmin && (
        <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-blue-950">Študent (režim vyučujúceho — kliknite na týždeň pre zmenu):</span>
            <select
              value={String(targetStudentId)}
              onChange={(e) => onSelectStudent(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-blue-300 bg-white text-xs font-bold text-slate-900"
            >
              {teacherStudents.map((st) => (
                <option key={st.studentId} value={String(st.studentId)}>
                  {st.fullName} ({st.personalNumber}) — {st.program}
                </option>
              ))}
            </select>
          </div>
          {selectedStudentObj && (
            <span className="text-xs font-semibold text-blue-800">
              Upravujete dochádzku pre: <strong>{selectedStudentObj.fullName}</strong>
            </span>
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <th className="py-2.5 px-2.5 min-w-[180px]">Predmet (Cvičenie)</th>
              {Array.from({ length: 13 }, (_, i) => (
                <th key={i} className="py-2.5 px-1 text-center font-bold">
                  {i + 1}.t
                </th>
              ))}
              <th className="py-2.5 px-2.5 text-center">Účasť</th>
              <th className="py-2.5 px-2.5 text-center">Neúčasti</th>
              <th className="py-2.5 px-2.5 text-right">Stav / Akcia</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {activeCourses.map((course) => {
              const weeks = getWeeks(targetStudentId, course.id);
              const heldCount = weeks.filter((w) => w !== '-').length || 1;
              const presentCount = weeks.filter((w) => w === 'P' || w === 'O').length;
              const unexcusedCount = weeks.filter((w) => w === 'N').length;
              const pct = Math.round((presentCount / heldCount) * 100);

              return (
                <tr key={course.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-2.5">
                    <div className="font-bold text-slate-900">
                      <span className="font-mono text-blue-600 mr-1.5">{course.code}</span>
                      {course.name}
                    </div>
                    <div className="text-[11px] text-slate-500">Cvičiaci: {course.teacherName || 'KPI FEI TUKE'}</div>
                  </td>

                  {weeks.map((st, idx) => (
                    <td key={idx} className="py-2 px-1 text-center">
                      <button
                        type="button"
                        disabled={!isTeacherOrAdmin}
                        onClick={() => cycleStatus(course, idx)}
                        title={`${idx + 1}. týždeň: ${st}`}
                        className={`w-7 h-7 rounded-lg font-extrabold text-[11px] transition ${
                          isTeacherOrAdmin ? 'cursor-pointer hover:scale-105 shadow-sm' : 'cursor-default'
                        } ${
                          st === 'P'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : st === 'N'
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : st === 'O'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-slate-100 text-slate-400 border border-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    </td>
                  ))}

                  <td className="py-3 px-2.5 text-center font-extrabold text-slate-900">{pct} %</td>
                  <td className="py-3 px-2.5 text-center">
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        unexcusedCount >= 3
                          ? 'bg-rose-100 text-rose-800'
                          : unexcusedCount === 2
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {unexcusedCount} / 3
                    </span>
                  </td>
                  <td className="py-3 px-2.5 text-right">
                    {unexcusedCount > 0 && !isTeacherOrAdmin ? (
                      <button
                        type="button"
                        onClick={() => handleExcuseFirstAbsence(course)}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold"
                      >
                        Ospravedlniť N
                      </button>
                    ) : unexcusedCount >= 3 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700">
                        <AlertTriangle className="w-3.5 h-3.5" /> Ohrozený zápočet
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-emerald-700">Splnená dochádzka ✓</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!isTeacherOrAdmin && (
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex-1 min-w-[240px]">
            <label className="block font-bold text-slate-700 mb-1">
              Dôvod ospravedlnenia neúčasti (elektronická ospravedlnenka pre cvičiaceho):
            </label>
            <input
              type="text"
              value={excuseReason}
              onChange={(e) => setExcuseReason(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            />
          </div>
          <p className="text-[11px] text-slate-500 max-w-sm">
            Kliknutím na tlačidlo <strong>„Ospravedlniť N“</strong> v riadku predmetu odošlete potvrdenie od lekára a
            zmeníte neúčasť na ospravedlnenú (<strong>O</strong>).
          </p>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. KALKULAČKA ŠTIPENDIA, ŠANCA NA UBYTOVANIE & GRAF VŠP
// ============================================================================
const GRADE_NUM_MAP: Record<string, number> = {
  A: 1.0,
  B: 1.5,
  C: 2.0,
  D: 2.5,
  E: 3.0,
  FX: 4.0,
};

interface ScholarshipProps {
  user: SessionUser;
  grades: Grade[];
  enrolledCourses: Course[];
}

export const ScholarshipAndVspModule: React.FC<ScholarshipProps> = ({ user, grades, enrolledCourses }) => {
  const simCourses = useMemo(
    () => (enrolledCourses.length > 0 ? enrolledCourses.slice(0, 6) : []),
    [enrolledCourses]
  );

  const [simGrades, setSimGrades] = useState<Record<number, string>>(() => {
    const init: Record<number, string> = {};
    enrolledCourses.forEach((c, idx) => {
      init[c.id] = idx % 2 === 0 ? 'A' : 'B';
    });
    return init;
  });

  const [distanceKm, setDistanceKm] = useState<number>(165);

  const stats = useMemo(() => {
    let weightedSum = 0;
    let totalCredits = 0;

    grades.forEach((g) => {
      const clean = g.gradeValue.split(' ')[0];
      if (GRADE_NUM_MAP[clean] !== undefined) {
        weightedSum += GRADE_NUM_MAP[clean] * g.credits;
        totalCredits += g.credits;
      }
    });

    const currentVsp = totalCredits > 0 ? weightedSum / totalCredits : 1.38;

    let projSum = weightedSum;
    let projCredits = totalCredits;
    simCourses.forEach((c) => {
      const chosen = simGrades[c.id] || 'B';
      projSum += (GRADE_NUM_MAP[chosen] ?? 1.5) * c.credits;
      projCredits += c.credits;
    });

    const projectedVsp = projCredits > 0 ? projSum / projCredits : currentVsp;

    // Poradie spomedzi 110 študentov v ročníku
    const totalCohort = 110;
    const rank = Math.max(1, Math.min(totalCohort, Math.round((projectedVsp - 0.95) * 48)));
    const topPercent = Math.max(1, Math.round((rank / totalCohort) * 100));

    // Výpočet bodov na ubytovanie ŠDaJ TUKE (max 100 b. za prospech + max 100 b. za vzdialenosť)
    const dormStudyPoints = Math.max(0, Math.min(100, Math.round(((4.0 - projectedVsp) / 3.0) * 100 * 100) / 100));
    const dormDistancePoints = Math.max(0, Math.min(100, distanceKm));
    const dormTotalPoints = Math.round((dormStudyPoints + dormDistancePoints + 30) * 100) / 100;
    const dormChancePct = Math.max(12, Math.min(99, Math.round(((dormTotalPoints - 90) / 140) * 100)));

    return {
      currentVsp,
      projectedVsp,
      rank,
      totalCohort,
      topPercent,
      qualifiesMotivacne: projectedVsp <= 1.45,
      motivacneAmount: projectedVsp <= 1.2 ? 650 : projectedVsp <= 1.45 ? 480 : 0,
      qualifiesStem: topPercent <= 15,
      dormStudyPoints,
      dormTotalPoints,
      dormChancePct,
    };
  }, [grades, simCourses, simGrades, distanceKm]);

  // Body pre SVG graf vývoja VŠP (hodnota 1.00 hore = najlepšia, 3.00 dole)
  const semesterHistory = [
    { label: '1.r ZS', vsp: 1.62 },
    { label: '1.r LS', vsp: 1.48 },
    { label: '2.r ZS', vsp: Number(stats.currentVsp.toFixed(2)) },
    { label: 'Projekcia 26/27', vsp: Number(stats.projectedVsp.toFixed(2)) },
  ];

  const yForVsp = (v: number) => {
    const clamped = Math.max(1.0, Math.min(3.0, v));
    return 24 + ((clamped - 1.0) / 2.0) * 120;
  };

  const chartPoints = semesterHistory.map((pt, i) => ({
    ...pt,
    x: 55 + i * 135,
    y: yForVsp(pt.vsp),
  }));

  const polylineStr = chartPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const thresholdY = yForVsp(1.45);

  return (
    <div className="space-y-6">
      {/* Tri hlavné karty štipendií a šance na internát */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          className={`rounded-2xl border p-5 shadow-sm space-y-2 ${
            stats.qualifiesMotivacne ? 'bg-emerald-50/70 border-emerald-200' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
              Prospechové štipendium
            </span>
            <Award className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {stats.qualifiesMotivacne ? `${stats.motivacneAmount} € / sem.` : '0 € (nad limitom)'}
          </div>
          <p className="text-xs text-slate-600">
            Projekcia VŠP: <strong>{stats.projectedVsp.toFixed(2)}</strong> (hranica FEI TUKE:{' '}
            <strong>≤ 1.45</strong>)
          </p>
          <div className="text-[11px] font-bold text-emerald-800">
            {stats.qualifiesMotivacne
              ? '✓ Spĺňate podmienku na priznanie štipendia'
              : 'Zlepšite odhadované známky pre VŠP ≤ 1.45'}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 shadow-sm space-y-2 ${
            stats.qualifiesStem ? 'bg-blue-50/70 border-blue-200' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800">
              Odborové štipendium STEM
            </span>
            <Sparkles className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {stats.qualifiesStem ? '1 000 € / sem.' : 'Pod čiarou (horných 15 %)'}
          </div>
          <p className="text-xs text-slate-600">
            Poradie v programe: <strong>{stats.rank}. miesto</strong> zo {stats.totalCohort} študentov (horných{' '}
            <strong>{stats.topPercent} %</strong>)
          </p>
          <div className="text-[11px] font-bold text-blue-800">
            {stats.qualifiesStem
              ? '✓ Nárok v nedostatkovom IT odbore TUKE'
              : 'Potrebné umiestnenie do 16. miesta v ročníku'}
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-900">
              Šanca na ŠD Jedlíkova 9
            </span>
            <Building2 className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {stats.dormChancePct} % <span className="text-sm font-bold text-indigo-700">({stats.dormTotalPoints} b.)</span>
          </div>
          <p className="text-xs text-slate-600">
            Body za prospech: <strong>{stats.dormStudyPoints} b.</strong> + dochádzková vzdialenosť ({distanceKm} km)
          </p>
          <div className="w-full h-2 rounded-full bg-indigo-200 overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${stats.dormChancePct}%` }} />
          </div>
        </div>
      </div>

      {/* Graf vývoja VŠP + Interaktívny simulátor známok */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SVG Graf VŠP */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Graf vývoja VŠP počas štúdia ({user.fullName})
              </h3>
              <p className="text-xs text-slate-500">
                Nižšia hodnota VŠP znamená lepší priemer (1.00 = samé A, zelená čiara 1.45 = hranica štipendia).
              </p>
            </div>
          </div>

          <svg viewBox="0 0 520 180" className="w-full h-48 bg-slate-50 rounded-xl border border-slate-200 p-2">
            {/* Vodiace čiary */}
            {[1.0, 1.5, 2.0, 2.5, 3.0].map((val) => {
              const y = yForVsp(val);
              return (
                <g key={val}>
                  <line x1={42} y1={y} x2={495} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                  <text x={10} y={y + 4} fontSize="10" fill="#64748b" fontWeight="600">
                    {val.toFixed(2)}
                  </text>
                </g>
              );
            })}

            {/* Hranica štipendia 1.45 */}
            <line
              x1={42}
              y1={thresholdY}
              x2={495}
              y2={thresholdY}
              stroke="#10b981"
              strokeWidth="1.8"
              strokeDasharray="5 4"
            />
            <text x={355} y={thresholdY - 5} fontSize="10" fill="#047857" fontWeight="800">
              Hranica štipendia (1.45)
            </text>

            {/* Krivka VŠP */}
            <polyline fill="none" stroke="#2563eb" strokeWidth="3" points={polylineStr} />

            {chartPoints.map((pt, idx) => (
              <g key={idx}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={6}
                  fill={idx === chartPoints.length - 1 ? '#10b981' : '#2563eb'}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text x={pt.x} y={pt.y - 11} textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">
                  {pt.vsp.toFixed(2)}
                </text>
                <text x={pt.x} y={168} textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>

          <div className="pt-1">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Vzdialenosť trvalého bydliska od Košíc pre výpočet bodov na ŠD ({distanceKm} km):
            </label>
            <input
              type="range"
              min={0}
              max={450}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        {/* Simulátor známok v skúškovom období */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Kalkulačka známok na skúškové obdobie (Simulátor VŠP)
            </h3>
            <p className="text-xs text-slate-500">
              Naklikajte si očakávané známky zo zapísaných predmetov a okamžite uvidíte výsledný VŠP a nárok na
              štipendium.
            </p>
          </div>

          <div className="space-y-2.5">
            {simCourses.map((c) => {
              const chosen = simGrades[c.id] || 'B';
              return (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="text-xs">
                    <span className="font-mono font-bold text-blue-600 mr-1.5">{c.code}</span>
                    <strong className="text-slate-900">{c.name}</strong>{' '}
                    <span className="text-slate-500">({c.credits} ECTS)</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {(['A', 'B', 'C', 'D', 'E', 'FX'] as const).map((gr) => (
                      <button
                        key={gr}
                        type="button"
                        onClick={() => setSimGrades((prev) => ({ ...prev, [c.id]: gr }))}
                        className={`px-2 py-1 rounded-md text-[11px] font-extrabold transition ${
                          chosen === gr
                            ? gr === 'FX'
                              ? 'bg-rose-600 text-white shadow-sm'
                              : 'bg-blue-600 text-white shadow-sm'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-blue-50'
                        }`}
                      >
                        {gr}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. VIRTUÁLNA KARTA ISIC / ITIC TUKE V PROFILE + KREDIT V JEDÁLNI ŠDaJ
// ============================================================================
interface VirtualIsicProps {
  user: SessionUser;
  headerBadgeText: string;
  notify: (type: 'success' | 'error', text: string) => void;
}

export const VirtualIsicCardModule: React.FC<VirtualIsicProps> = ({ user, headerBadgeText, notify }) => {
  const [flipped, setFlipped] = useState(false);
  const [canteenBalance, setCanteenBalance] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`mais_canteen_balance_${user.personalNumber}`);
      return saved ? Number(saved) : 24.6;
    } catch {
      return 24.6;
    }
  });

  const isStudent = user.role === 'STUDENT';
  const cardType = isStudent ? 'ISIC ŠTUDENT' : 'ITIC / ZAMESTNANEC TUKE';
  const serialNumber = `S 421 000 ${String(104820 + (user.studentId || 1) * 731).slice(0, 6)} X`;

  const topUpCanteen = (amount: number) => {
    const next = Math.round((canteenBalance + amount) * 100) / 100;
    setCanteenBalance(next);
    try {
      localStorage.setItem(`mais_canteen_balance_${user.personalNumber}`, String(next));
    } catch {
      // ignore
    }
    notify('success', `Kredit na stravovanie v jedálňach ŠDaJ TUKE bol navýšený o +${amount.toFixed(2)} €.`);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Ľavá časť: Virtuálny preukaz ISIC / ITIC s prepínaním Predná / Zadná strana */}
        <div className="xl:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              Digitálny preukaz {cardType} (NFC / MIFARE DESFire)
            </h3>
            <button
              type="button"
              onClick={() => setFlipped(!flipped)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {flipped ? 'Zobraziť prednú stranu' : 'Otočiť preukaz (zadná strana & čip)'}
            </button>
          </div>

          {!flipped ? (
            /* PREDNÁ STRANA KARTY ISIC / ITIC */
            <div
              className={`rounded-3xl p-6 text-white shadow-xl border-2 border-white/30 relative overflow-hidden ${
                isStudent
                  ? 'bg-gradient-to-br from-emerald-600 via-teal-700 to-blue-900'
                  : 'bg-gradient-to-br from-blue-700 via-indigo-800 to-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black tracking-widest uppercase">
                    {isStudent ? 'INTERNATIONAL STUDENT IDENTITY CARD' : 'INTERNATIONAL TEACHER / STAFF CARD'}
                  </div>
                  <div className="text-lg font-black tracking-wide mt-1">
                    TECHNICKÁ UNIVERZITA V KOŠICIACH
                  </div>
                  <div className="text-xs text-emerald-100 font-semibold">{headerBadgeText}</div>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-white text-emerald-900 font-black text-sm tracking-wider shadow">
                  {isStudent ? 'ISIC' : 'ITIC'}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-12 gap-4 items-center">
                {/* Foto držiteľa */}
                <div className="col-span-4 sm:col-span-3">
                  <div className="aspect-[3/4] rounded-2xl bg-white/95 border-2 border-white shadow-md flex flex-col items-center justify-center text-slate-800 p-2">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-emerald-600 text-white font-black text-base flex items-center justify-center">
                      {user.fullName
                        .split(' ')
                        .filter((p) => !p.includes('.'))
                        .slice(0, 2)
                        .map((n) => n[0])
                        .join('')}
                    </div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-500 mt-2 text-center">
                      {user.personalNumber}
                    </span>
                  </div>
                </div>

                {/* Údaje držiteľa */}
                <div className="col-span-8 sm:col-span-6 space-y-1.5 text-xs">
                  <div>
                    <div className="text-[10px] uppercase text-white/70 font-bold">Meno a priezvisko</div>
                    <div className="text-base font-black tracking-wide">{user.fullName}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] uppercase text-white/70 font-bold">Osobné číslo</div>
                      <div className="font-mono font-bold">{user.personalNumber}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-white/70 font-bold">Platnosť známky</div>
                      <div className="font-bold text-emerald-200">09/2026 – 09/2027</div>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-white/70 font-bold">Číslo preukazu CKM SYTS</div>
                    <div className="font-mono font-extrabold tracking-wider text-sm">{serialNumber}</div>
                  </div>
                </div>

                {/* QR kód preukazu */}
                <div className="col-span-12 sm:col-span-3 flex justify-end">
                  <QrCodeSvg value={`ISIC:${serialNumber}:${user.personalNumber}`} size={84} darkColor="#064e3b" />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/20">
                <BarcodeSvg code={`${serialNumber}-${user.personalNumber}`} />
              </div>
            </div>
          ) : (
            /* ZADNÁ STRANA KARTY (ČIP + PROLONGAČNÁ ZNÁMKA NOE + DOPRAVA ZSSK) */
            <div className="rounded-3xl p-6 text-white shadow-xl bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 border-2 border-slate-700 space-y-4">
              <div className="h-9 -mx-6 bg-black/80" />
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-9 rounded-lg bg-gradient-to-br from-amber-300 to-yellow-500 border border-amber-200 shadow-inner" />
                  <div className="text-xs">
                    <div className="font-extrabold text-amber-300">Bezdotykový čip MIFARE DESFire EV3</div>
                    <div className="text-slate-300 text-[11px]">
                      Vstupy do budov FEI / PK6, Univerzitná knižnica TUKE, turnikety ŠD Jedlíkova 9
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-extrabold">
                  Známka NOE 09/2027 AKTÍVNA ✓
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="font-bold text-emerald-300">Dopravná funkcia (ZSSK & MHD Košice)</div>
                  <p className="text-slate-300 text-[11px] mt-0.5">
                    Aktivovaná 100 % zľava na vlaky ZSSK a študentská tarifa DPMK / IDS Východ.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="font-bold text-blue-300">Univerzitná knižnica & PC miestnosti</div>
                  <p className="text-slate-300 text-[11px] mt-0.5">
                    Oprávnenie na výpožičky UK TUKE (Němcovej 7) a tlač cez systém SafeQ.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pravá časť: Stravovací systém ŠDaJ TUKE (Jedáleň Němcovej / Jedlíkova) */}
        <div className="xl:col-span-5 bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Utensils className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">Stravovací kredit ŠDaJ TUKE</h4>
                <p className="text-[11px] text-slate-500">Jedáleň Jedlíkova 9 • Boženy Němcovej 1</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase font-bold text-slate-500">Aktuálny zostatok</div>
              <div className="text-xl font-black text-emerald-700">{canteenBalance.toFixed(2)} €</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-600">Rýchle dobitie kreditu na ISIC kartu:</div>
            <div className="grid grid-cols-3 gap-2">
              {[5, 10, 20].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => topUpCanteen(amt)}
                  className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition"
                >
                  + {amt} €
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2 text-xs">
            <div className="font-bold text-slate-700">Posledné transakcie kartou v jedálni:</div>
            <div className="flex justify-between text-slate-600">
              <span>Obed Menu 1 (Jedáleň Jedlíkova 9 — študentská dotácia)</span>
              <strong className="text-slate-900">-2,90 €</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Večera Pizza študent (ŠD Jedlíkova 9)</span>
              <strong className="text-slate-900">-3,20 €</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>SafeQ samoobslužná tlač A4 (UK TUKE)</span>
              <strong className="text-slate-900">-0,45 €</strong>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-[11px] text-blue-900 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              Štátna dotácia na stravu (2,10 € / jedlo) je automaticky uplatnená pri priložení ISIC preukazu k
              terminálu v jedálni.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. PLATOBNÁ BRÁNA „PAY BY SQUARE (QR) & TATRAPAY / KARTA“ PRE FINANCIE
// ============================================================================
interface PayBySquareModalProps {
  record: FinanceRecord;
  onClose: () => void;
  onPaidSuccess: () => void;
  notify: (type: 'success' | 'error', text: string) => void;
}

export const PayBySquareModal: React.FC<PayBySquareModalProps> = ({
  record,
  onClose,
  onPaidSuccess,
  notify,
}) => {
  const [method, setMethod] = useState<'QR' | 'CARD'>('QR');
  const [processing, setProcessing] = useState(false);
  const [cardNumber, setCardNumber] = useState('4564 •••• •••• 8912');
  const [cardExpiry, setCardExpiry] = useState('09/28');
  const [cardCvc, setCardCvc] = useState('418');

  const iban = record.iban || 'SK6981800000007000084912';
  const vs = record.variableSymbol || '202600111';
  const amount = Number(record.amountEur || 0).toFixed(2);
  const qrPayload = `PAYBYSQUARE*1.0*IBAN:${iban}*AM:${amount}*CC:EUR*VS:${vs}*KS:0308*MSG:${record.title}`;

  const confirmPayment = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      await apiFetch(`/api/portal/finance/${record.id}/pay`, { method: 'POST' });
      notify(
        'success',
        `Úhrada „${record.title}“ (${amount} EUR, VS ${vs}) prebehla úspešne cez ${
          method === 'QR' ? 'PAY by square' : 'platobnú bránu TatraPay / Karta'
        }.`
      );
      onPaidSuccess();
      onClose();
    } catch (err: any) {
      notify('error', err.message || 'Platbu sa nepodarilo spracovať.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 !mt-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
        {/* Hlavička platobnej brány */}
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-blue-300">
              Štátna pokladnica SR • Platobná brána TUKE
            </div>
            <h3 className="text-base font-extrabold mt-0.5">Úhrada predpisu cez PAY by square / TatraPay</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Zhrnutie predpisu */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div className="text-xs">
              <div className="font-bold text-slate-900">{record.title}</div>
              <div className="text-slate-500 mt-0.5">
                VS: <strong className="font-mono text-slate-800">{vs}</strong> • KS: <strong>0308</strong>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] uppercase font-bold text-slate-500">Suma na úhradu</div>
              <div className="text-xl font-black text-blue-700">{amount} EUR</div>
            </div>
          </div>

          {/* Prepínač metódy */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMethod('QR')}
              className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
                method === 'QR' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-4 h-4" /> PAY by square (QR)
            </button>
            <button
              type="button"
              onClick={() => setMethod('CARD')}
              className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
                method === 'CARD' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CreditCard className="w-4 h-4" /> Karta / TatraPay
            </button>
          </div>

          {method === 'QR' ? (
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 flex flex-col sm:flex-row items-center gap-4">
              <div className="bg-white p-2 rounded-2xl border border-blue-200 shadow-sm shrink-0 text-center">
                <QrCodeSvg value={qrPayload} size={136} darkColor="#0f172a" />
                <div className="text-[10px] font-black tracking-wider uppercase text-blue-800 mt-1">
                  PAY by square
                </div>
              </div>
              <div className="text-xs space-y-2 flex-1">
                <div className="font-extrabold text-blue-950">
                  Naskenujte QR kód v mobilnej aplikácii vašej banky
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Podporované banky: Tatra banka, Slovenská sporiteľňa (George), VÚB, ČSOB, UniCredit, mBank, 365.bank.
                </p>
                <div className="font-mono text-[11px] bg-white p-2.5 rounded-xl border border-slate-200 space-y-0.5 text-slate-700">
                  <div>
                    IBAN: <strong className="text-slate-900">{iban}</strong>
                  </div>
                  <div>
                    Príjemca: <strong>Technická univerzita v Košiciach</strong>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Číslo platobnej karty (VISA / Mastercard)</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-sm font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Platnosť (MM/RR)</label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">CVC / CVV kód</label>
                  <input
                    type="password"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-sm font-bold"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              Zrušiť
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={confirmPayment}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-sm flex items-center gap-2 transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              {processing ? 'Spracovávam úhradu...' : `Potvrdiť a uhradiť ${amount} EUR`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. ZADANIA A ODOVZDÁVANIE SÚBOROV (NAPOJENÉ NA /api/submissions)
// ============================================================================
interface AssignmentsModuleProps {
  user: SessionUser;
  courses: Course[];
  notify: (type: 'success' | 'error', text: string) => void;
}

export const AssignmentsSubmissionsModule: React.FC<AssignmentsModuleProps> = ({
  user,
  courses,
  notify,
}) => {
  const isStaff = user.role === 'TEACHER' || user.role === 'ADMIN';
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  const [selectedCourseId, setSelectedCourseId] = useState<number>(() => courses[0]?.id || 1);
  const [filterCourseId, setFilterCourseId] = useState<number>(0);
  const [assignmentTitle, setAssignmentTitle] = useState('Zadanie č. 1 — Semestrálny projekt a dokumentácia');
  const [studentNote, setStudentNote] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Štát pre hodnotenie vyučujúcim
  const [pointsDraft, setPointsDraft] = useState<Record<number, number>>({});
  const [feedbackDraft, setFeedbackDraft] = useState<Record<number, string>>({});

  const loadSubmissions = async () => {
    setLoadingList(true);
    try {
      const query = isStaff
        ? filterCourseId > 0
          ? `?courseId=${filterCourseId}`
          : ''
        : `?studentId=${user.studentId}`;
      const list = await apiFetch<SubmissionItem[]>(`/api/submissions${query}`);
      setSubmissions(list);
      const nextPts: Record<number, number> = {};
      const nextFb: Record<number, string> = {};
      list.forEach((item) => {
        nextPts[item.id] = item.awardedPoints ?? 18;
        nextFb[item.id] = item.teacherFeedback ?? 'Zadanie splnilo požiadavky, kód je prehľadný.';
      });
      setPointsDraft((prev) => ({ ...nextPts, ...prev }));
      setFeedbackDraft((prev) => ({ ...nextFb, ...prev }));
    } catch {
      setSubmissions([]);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (courses.length > 0 && !courses.some((c) => c.id === selectedCourseId)) {
      setSelectedCourseId(courses[0].id);
    }
  }, [courses, selectedCourseId]);

  useEffect(() => {
    loadSubmissions();
  }, [user.studentId, isStaff, filterCourseId]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      notify('error', 'Najprv vyberte súbor zadania (.pdf, .zip, .sql, .txt, .java...).');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('studentId', String(user.studentId));
      formData.append('courseId', String(selectedCourseId));
      formData.append('assignmentTitle', assignmentTitle);
      formData.append('studentNote', studentNote);

      await apiFetch<SubmissionItem>('/api/submissions/upload', {
        method: 'POST',
        body: formData,
      });
      notify('success', `Súbor „${selectedFile.name}“ bol úspešne odovzdaný do systému MAIS.`);
      setSelectedFile(null);
      setStudentNote('');
      await loadSubmissions();
    } catch (err: any) {
      notify('error', err.message || 'Odovzdanie súboru zlyhalo.');
    } finally {
      setUploading(false);
    }
  };

  const handleEvaluate = async (subId: number) => {
    try {
      const pts = pointsDraft[subId] ?? 18;
      const fb = feedbackDraft[subId] ?? '';
      await apiFetch<SubmissionItem>(`/api/submissions/${subId}/evaluate`, {
        method: 'POST',
        body: JSON.stringify({ points: pts, feedback: fb }),
      });
      notify('success', `Hodnotenie zadania (${pts} b.) bolo uložené a odoslané študentovi.`);
      await loadSubmissions();
    } catch (err: any) {
      notify('error', err.message || 'Nepodarilo sa uložiť hodnotenie zadania.');
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Ľavý stĺpec: Formulár na nahratie súboru pre študenta (alebo prehľad zadaní pre učiteľa) */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileUp className="w-5 h-5 text-blue-600" />
            {isStaff ? 'Filter odovzdaných zadaní (Vyučujúci)' : 'Odovzdať vypracované zadanie (Upload súboru)'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isStaff
              ? 'Prezerajte, sťahujte a bodovo hodnoťte súbory odovzdané študentmi v databáze PostgreSQL.'
              : 'Nahrajte archív zdrojových kódov (.zip), PDF dokumentáciu alebo SQL skript priamo vyučujúcemu.'}
          </p>
        </div>

        {isStaff ? (
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Filtrovať podľa predmetu:</label>
              <select
                value={String(filterCourseId)}
                onChange={(e) => setFilterCourseId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
              >
                <option value="0">Všetky predmety ({submissions.length} odovzdaní)</option>
                {courses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-1.5 text-blue-950">
              <div className="font-extrabold">Ako vyhodnotiť odovzdané zadanie:</div>
              <p className="text-[11px] leading-relaxed">
                1. Kliknite na <strong>Stiahnuť súbor</strong> pre kontrolu odovzdanej práce študenta.
                <br />
                2. Zadajte získané body (0 – 40 b.) a slovný komentár k riešeniu.
                <br />
                3. Kliknite na <strong>Uložiť hodnotenie</strong> — študent okamžite dostane notifikáciu.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleUpload} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Predmet</label>
              <select
                value={String(selectedCourseId)}
                onChange={(e) => setSelectedCourseId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                {courses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Názov odovzdávaného zadania</label>
              <input
                type="text"
                value={assignmentTitle}
                onChange={(e) => setAssignmentTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                required
              />
            </div>

            <div>
              <span className="block font-bold text-slate-700 mb-1">
                Súbor zadania (.pdf, .zip, .sql, .java, .txt, .docx — max. 25 MB)
              </span>
              <div className="p-3 rounded-xl border border-dashed border-blue-400 bg-blue-50/40 flex flex-wrap items-center gap-2.5">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition">
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Vybrať súbor z počítača</span>
                  <input
                    type="file"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
                <span className="text-xs text-slate-600 truncate max-w-[210px]">
                  {selectedFile ? `${selectedFile.name} (${formatBytes(selectedFile.size)})` : 'Žiadny súbor nie je vybraný'}
                </span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Poznámka pre vyučujúceho (voliteľné)</label>
              <textarea
                rows={2}
                value={studentNote}
                onChange={(e) => setStudentNote(e.target.value)}
                placeholder="Napr. odkaz na GitLab repozitár alebo stručný popis riešenia..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-extrabold shadow-sm flex items-center justify-center gap-2 transition"
            >
              <FileUp className="w-4 h-4" />
              {uploading ? 'Nahrávam súbor na server...' : 'Odovzdať súbor zadania do MAIS'}
            </button>
          </form>
        )}
      </div>

      {/* Pravý stĺpec: Zoznam odovzdaných súborov, sťahovanie a hodnotenie */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-indigo-600" />
            {isStaff
              ? `Odovzdané súbory študentov (${submissions.length})`
              : `Moje odovzdané zadania a hodnotenia (${submissions.length})`}
          </h3>
          <button
            type="button"
            onClick={loadSubmissions}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} /> Obnoviť
          </button>
        </div>

        {submissions.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            Zatiaľ nie sú evidované žiadne odovzdané súbory pre zvolený filter.
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => (
              <div key={sub.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-bold text-[11px]">
                        {sub.courseCode}
                      </span>
                      <strong className="text-sm text-slate-900">{sub.assignmentTitle}</strong>
                    </div>
                    <div className="text-slate-500 mt-1">
                      Študent: <strong className="text-slate-800">{sub.studentName}</strong> ({sub.personalNumber}) •
                      Súbor: <strong className="font-mono text-blue-700">{sub.fileName}</strong> (
                      {formatBytes(sub.fileSizeBytes)})
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      downloadProtectedFile(`/api/submissions/${sub.id}/download`, sub.fileName).catch((err) =>
                        notify('error', err.message)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" /> Stiahnuť súbor
                  </button>
                </div>

                {sub.studentNote && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-700">
                    <span className="font-bold text-slate-500">Poznámka študenta:</span> {sub.studentNote}
                  </div>
                )}

                {sub.awardedPoints !== null && sub.awardedPoints !== undefined ? (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>Stanovisko vyučujúceho:</strong>{' '}
                      {sub.teacherFeedback || 'Zadanie bolo skontrolované a ohodnotené.'}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white font-black">
                      Získané body: {sub.awardedPoints} b.
                    </span>
                  </div>
                ) : (
                  <div className="text-[11px] font-semibold text-amber-700">
                    Stav: Odovzdané — čaká na kontrolu a bodové ohodnotenie vyučujúcim
                  </div>
                )}

                {isStaff && (
                  <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        min={0}
                        max={40}
                        value={pointsDraft[sub.id] ?? 18}
                        onChange={(e) =>
                          setPointsDraft((prev) => ({
                            ...prev,
                            [sub.id]: Math.max(0, Math.min(40, Number(e.target.value))),
                          }))
                        }
                        placeholder="Body (0-40)"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-center"
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <input
                        type="text"
                        value={feedbackDraft[sub.id] ?? ''}
                        onChange={(e) => setFeedbackDraft((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                        placeholder="Komentár k zadaniu..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        onClick={() => handleEvaluate(sub.id)}
                        className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                      >
                        Uložiť body
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 8. ELEKTRONICKÉ ŽIADOSTI ŠTUDENTA NA ŠTUDIJNÉ ODDELENIE (STUDENT <-> REGISTRAR)
// ============================================================================
interface StudentRequestsProps {
  user: SessionUser;
  requests: StudentRequestItem[];
  onRefresh: () => void;
  notify: (type: 'success' | 'error', text: string) => void;
}

export const StudentRequestsModule: React.FC<StudentRequestsProps> = ({
  user,
  requests,
  onRefresh,
  notify,
}) => {
  const canDecide = user.role === 'REGISTRAR' || user.role === 'ADMIN';
  const [requestType, setRequestType] = useState('Individuálny študijný plán (IŠP)');
  const [subject, setSubject] = useState('Žiadosť o povolenie individuálneho študijného plánu v LS 2026/2027');
  const [reason, setReason] = useState(
    'Žiadam o úpravu harmonogramu účasti na cvičeniach z dôvodu odbornej stáže v IT sektore Košice IT Valley.'
  );
  const [submitting, setSubmitting] = useState(false);
  const [commentDraft, setCommentDraft] = useState<Record<number, string>>({});

  const visibleRequests = useMemo(() => {
    if (user.role === 'STUDENT') {
      return requests.filter(
        (r) => r.studentId === user.studentId || r.personalNumber === user.personalNumber
      );
    }
    return requests;
  }, [requests, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !reason.trim()) return;
    setSubmitting(true);
    try {
      await apiFetch('/api/portal/requests', {
        method: 'POST',
        body: JSON.stringify({
          studentId: user.studentId,
          requestType,
          subject,
          reason,
        }),
      });
      notify(
        'success',
        'Elektronická žiadosť bola zaevidovaná v podateľni študijného oddelenia FEI TUKE (stav: PODANÁ).'
      );
      setReason('');
      onRefresh();
    } catch (err: any) {
      notify('error', err.message || 'Žiadosť sa nepodarilo odoslať.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (reqId: number, status: 'SCHVALENA' | 'ZAMIETNUTA') => {
    try {
      const defaultComment =
        status === 'SCHVALENA'
          ? 'Žiadosť spĺňa podmienky Študijného poriadku TUKE — schválené dekanátom fakulty.'
          : 'Žiadosť nespĺňa predpísané náležitosti — chýbajú dokladované prílohy.';
      await apiFetch(`/api/portal/requests/${reqId}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          registrarComment: commentDraft[reqId]?.trim() || defaultComment,
          decidedBy: user.fullName,
        }),
      });
      notify(
        'success',
        status === 'SCHVALENA'
          ? 'Žiadosť študenta bola SCHVÁLENÁ a úradné rozhodnutie bolo doručené do E-schránky študenta.'
          : 'Žiadosť študenta bola ZAMIETNUTÁ a rozhodnutie bolo odoslané do E-schránky.'
      );
      onRefresh();
    } catch (err: any) {
      notify('error', err.message || 'Nepodarilo sa uložiť rozhodnutie.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Ľavá časť: Formulár pre študenta ALEBO inštrukcia pre referentku */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-600" />
            {canDecide
              ? 'Podateľňa študijného oddelenia (Referentka)'
              : 'Podať novú elektronickú žiadosť na dekanát'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {canDecide
              ? 'Posudzovanie a schvaľovanie elektronických žiadostí študentov s automatickým doručením rozhodnutia do E-schránky.'
              : 'Oficiálne podanie žiadosti na Študijné oddelenie FEI TUKE bez nutnosti osobnej návštevy.'}
          </p>
        </div>

        {user.role === 'STUDENT' ? (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Kategória žiadosti</label>
              <select
                value={requestType}
                onChange={(e) => {
                  const val = e.target.value;
                  setRequestType(val);
                  setSubject(`Žiadosť — ${val} (2026/2027)`);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Individuálny študijný plán (IŠP)">Individuálny študijný plán (IŠP)</option>
                <option value="Sociálne štipendium">Sociálne štipendium</option>
                <option value="Uznanie absolvovaných predmetov (Erasmus+ / prestup)">
                  Uznanie absolvovaných predmetov (Erasmus+ / prestup)
                </option>
                <option value="Odklad skúškového obdobia zo zdravotných dôvodov">
                  Odklad skúškového obdobia zo zdravotných dôvodov
                </option>
                <option value="Zmena témy alebo vedúceho záverečnej práce">
                  Zmena témy alebo vedúceho záverečnej práce
                </option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Vec / Predmet žiadosti</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Odôvodnenie žiadosti</label>
              <textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Uveďte dôvody a prípadné prílohy k žiadosti..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-extrabold shadow-sm flex items-center justify-center gap-2 transition"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Odosielam žiadosť...' : 'Odoslať žiadosť na študijné oddelenie'}
            </button>
          </form>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
              <div className="font-extrabold">Čakajúce žiadosti na vybavenie:</div>
              <div className="text-2xl font-black text-emerald-700">
                {visibleRequests.filter((r) => r.status === 'PODANA').length} žiadostí
              </div>
              <p className="text-[11px] text-emerald-900/80">
                Po kliknutí na <strong>Schváliť</strong> alebo <strong>Zamietnuť</strong> systém automaticky vygeneruje
                číslo spisu a odošle právoplatné rozhodnutie do E-schránky študenta.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Pravá časť: Prehľad podaných žiadostí a rozhodovanie referentky */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">
            {user.role === 'STUDENT'
              ? `Moje podané žiadosti na študijné oddelenie (${visibleRequests.length})`
              : `Evidencia elektronických žiadostí študentov (${visibleRequests.length})`}
          </h3>
        </div>

        {visibleRequests.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Zatiaľ nie sú evidované žiadne elektronické žiadosti.
          </div>
        ) : (
          <div className="space-y-3.5">
            {visibleRequests.map((req) => (
              <div key={req.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[11px]">
                        {req.requestType}
                      </span>
                      {req.decisionCode && (
                        <span className="font-mono text-[11px] text-slate-500">{req.decisionCode}</span>
                      )}
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 mt-1">{req.subject}</h4>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Študent: <strong className="text-slate-800">{req.studentName}</strong> ({req.personalNumber} •{' '}
                      {req.studyProgram})
                    </div>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full font-extrabold text-[11px] shrink-0 ${
                      req.status === 'SCHVALENA'
                        ? 'bg-emerald-100 text-emerald-800'
                        : req.status === 'ZAMIETNUTA'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>

                <p className="text-slate-700 bg-white p-3 rounded-xl border border-slate-200 leading-relaxed">
                  {req.reason}
                </p>

                {req.registrarComment && (
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-950">
                    <strong>Vyjadrenie študijného oddelenia ({req.decidedBy || 'Referentka FEI'}):</strong>{' '}
                    {req.registrarComment}
                  </div>
                )}

                {canDecide && req.status === 'PODANA' && (
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <input
                      type="text"
                      value={commentDraft[req.id] ?? ''}
                      onChange={(e) => setCommentDraft((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Stanovisko / odôvodnenie študijného oddelenia (voliteľné)..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDecision(req.id, 'SCHVALENA')}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Schváliť žiadosť
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(req.id, 'ZAMIETNUTA')}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Zamietnuť žiadosť
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
