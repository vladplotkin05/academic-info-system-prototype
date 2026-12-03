import React, { useState } from 'react';
import {
  BedDouble,
  Star,
  MessageSquarePlus,
  CreditCard,
  Award,
  FileCheck2,
  Printer,
  Download,
  Calendar,
  FileText,
  Building2,
  Users,
  CheckCircle2,
  ClipboardList,
  QrCode,
  Search,
  Eye,
  X,
} from 'lucide-react';
import {
  Course,
  CourseSurvey,
  DormitoryApplication,
  EnrollmentSheet,
  FinanceRecord,
  Grade,
  SessionUser,
  StudentRequestItem,
} from '../types/ais';
import { OfficialStudyCertificate, PayBySquareModal, StudentRequestsModule } from './MaisAdvancedFeatures';
import { apiFetch, downloadProtectedFile } from '../api/client';

// ==========================================
// 1. UBYTOVANIE (Študentské domovy TUKE — Kompletný modul)
// ==========================================
interface DormitoryProps {
  user: SessionUser;
  applications: DormitoryApplication[];
  onRefresh: () => void;
  notify: (type: 'success' | 'error', msg: string) => void;
}

export interface DormResidentRecord {
  id: number;
  name: string;
  personalNumber: string;
  faculty: string;
  studyYear: number;
  dormCode: string;
  block: 'A' | 'B' | 'C' | 'D';
  floor: number;
  room: string;
  vspPoints: number;
  distanceKm: number;
  orgRole: 'NONE' | 'STUD_RADA' | 'STUD_POLICIA' | 'PC_KLUB' | 'BEST_IAESTE';
  disciplinaryStatus: 'CLEAN' | 'PRIPOMENUTIE' | 'NAPOMENUTIE_DOGANA' | 'PODMIENECNE_VYLUCENIE';
  fineEur: number;
  fineReason?: string;
  phone: string;
  email: string;
  depositPaid: boolean;
}

const SLOVAK_FIRST_NAMES_M = [
  'Lukáš', 'Martin', 'Tomáš', 'Michal', 'Marek', 'Jakub', 'Peter', 'Samuel', 'Dávid', 'Filip',
  'Matúš', 'Juraj', 'Adam', 'Richard', 'Dominik', 'Patrik', 'Branislav', 'Róbert', 'Šimon', 'Ondrej',
];
const SLOVAK_LAST_NAMES_M = [
  'Novák', 'Horváth', 'Kováč', 'Varga', 'Tóth', 'Nagy', 'Baláž', 'Szabó', 'Molnár', 'Lukáč',
  'Kučera', 'Polák', 'Kollár', 'Oravec', 'Bartoš', 'Hudák', 'Urban', 'Šimko', 'Gajdoš', 'Zeman',
];
const SLOVAK_FIRST_NAMES_F = [
  'Jana', 'Martina', 'Veronika', 'Zuzana', 'Katarína', 'Michaela', 'Lucia', 'Kristína', 'Simona', 'Natália',
  'Barbora', ' Viktória', 'Nikola', 'Lenka', 'Mária', 'Andrea', 'Eva', 'Monika', 'ivana', 'Adriana',
];
const SLOVAK_LAST_NAMES_F = [
  'Uhliarová', 'Kráľová', 'Tóthová', 'Kováčová', 'Horváthová', 'Vargová', 'Balážová', 'Lukáčová', 'Molnárová', 'Poláková',
  'Kollárová', 'Oravcová', 'Hudáková', 'Šimková', 'Urbanová', 'Bartošová', 'Gajdošová', 'Zemanová', 'Kučerová', 'Nováková',
];

const FACULTIES_LIST = [
  'FEI (Informatika)',
  'FEI (Kyberbezpečnosť)',
  'FEI (Umelá inteligencia)',
  'SjF (Strojárstvo)',
  'EkF (Financie a bankovníctvo)',
  'SvF (Stavebníctvo)',
  'FBERG (Geotechnológie)',
  'LF (Letecká doprava)',
  'FMMR (Materiálové inžinierstvo)',
  'FU (Architektúra a dizajn)',
];

const FINE_REASONS_SK = [
  'Porušenie nočného kľudu po 22:00 (zápis Študentskej polície ŠD)',
  'Neporiadok na bunke pri hygienickej kontrole izieb',
  'Nepovolený elektrospotrebič na izbe pri kontrole BOZP',
  'Neohlásená návšteva na izbe po 23:00 hod.',
  'Poškodenie inventáru izby (stolička / zámok dverí)',
];

function buildInitial120DormResidents(): DormResidentRecord[] {
  const list: DormResidentRecord[] = [
    {
      id: 1,
      name: 'Bc. Jana Uhliarová',
      personalNumber: 'AIS2026001',
      faculty: 'FEI (Informatika)',
      studyYear: 1,
      dormCode: 'SDJ9',
      block: 'B',
      floor: 4,
      room: '412',
      vspPoints: 82.4,
      distanceKm: 165,
      orgRole: 'PC_KLUB',
      disciplinaryStatus: 'CLEAN',
      fineEur: 0,
      phone: '+421 905 412 889',
      email: 'jana.uhliarova@student.tuke.sk',
      depositPaid: true,
    },
    {
      id: 2,
      name: 'Bc. Martina Kráľová',
      personalNumber: 'AIS2026002',
      faculty: 'FEI (Kyberbezpečnosť)',
      studyYear: 1,
      dormCode: 'SDJ9',
      block: 'B',
      floor: 4,
      room: '412',
      vspPoints: 78.0,
      distanceKm: 210,
      orgRole: 'STUD_RADA',
      disciplinaryStatus: 'CLEAN',
      fineEur: 0,
      phone: '+421 907 214 331',
      email: 'martina.kralova@student.tuke.sk',
      depositPaid: true,
    },
  ];

  const blocks: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
  const roomSuffixes = ['01', '02', '03', '04', '05', '06', '07', '08', '12'];

  let idCounter = 3;
  for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
    const blk = blocks[bIdx];
    for (let fl = 1; fl <= 6; fl++) {
      for (let rIdx = 0; rIdx < roomSuffixes.length; rIdx++) {
        if (list.length >= 120) break;
        const roomNum = `${fl}${roomSuffixes[rIdx]}`;
        if (blk === 'B' && fl === 4 && roomNum === '412') continue;

        // Obsadíme väčšinu izieb 1 alebo 2 študentmi tak, aby bolo na každom bloku a poschodí živo
        const bedsToFill = (bIdx + fl + rIdx) % 3 === 0 ? 2 : (bIdx + fl + rIdx) % 3 === 1 ? 1 : 0;
        for (let bed = 0; bed < bedsToFill; bed++) {
          if (list.length >= 120) break;
          const isFemale = (idCounter + fl) % 2 === 0;
          const firstName = isFemale
            ? SLOVAK_FIRST_NAMES_F[idCounter % SLOVAK_FIRST_NAMES_F.length].trim()
            : SLOVAK_FIRST_NAMES_M[idCounter % SLOVAK_FIRST_NAMES_M.length].trim();
          const lastName = isFemale
            ? SLOVAK_LAST_NAMES_F[(idCounter * 3) % SLOVAK_LAST_NAMES_F.length]
            : SLOVAK_LAST_NAMES_M[(idCounter * 3) % SLOVAK_LAST_NAMES_M.length];
          const prefix = idCounter % 3 === 0 ? 'Bc. ' : '';
          const fullName = `${prefix}${firstName} ${lastName}`;
          const personalNumber = `AIS2026${String(idCounter).padStart(3, '0')}`;
          const faculty = FACULTIES_LIST[idCounter % FACULTIES_LIST.length];
          const studyYear = (idCounter % 5) + 1;
          const vspPoints = Number((61.5 + ((idCounter * 7) % 36) + (idCounter % 10) * 0.1).toFixed(2));
          const distanceKm = 45 + ((idCounter * 29) % 420);

          let orgRole: DormResidentRecord['orgRole'] = 'NONE';
          if (idCounter % 11 === 0) orgRole = 'STUD_RADA';
          else if (idCounter % 13 === 0) orgRole = 'STUD_POLICIA';
          else if (idCounter % 9 === 0) orgRole = 'PC_KLUB';
          else if (idCounter % 17 === 0) orgRole = 'BEST_IAESTE';

          let disciplinaryStatus: DormResidentRecord['disciplinaryStatus'] = 'CLEAN';
          let fineEur = 0;
          let fineReason: string | undefined = undefined;

          if (idCounter % 14 === 0) {
            disciplinaryStatus = 'PRIPOMENUTIE';
            fineEur = 15;
            fineReason = FINE_REASONS_SK[idCounter % FINE_REASONS_SK.length];
          } else if (idCounter % 19 === 0) {
            disciplinaryStatus = 'NAPOMENUTIE_DOGANA';
            fineEur = 30;
            fineReason = FINE_REASONS_SK[(idCounter + 1) % FINE_REASONS_SK.length];
          } else if (idCounter % 37 === 0) {
            disciplinaryStatus = 'PODMIENECNE_VYLUCENIE';
            fineEur = 50;
            fineReason = FINE_REASONS_SK[(idCounter + 2) % FINE_REASONS_SK.length];
          }

          const cleanFirst = firstName
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
          const cleanLast = lastName
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');

          list.push({
            id: idCounter,
            name: fullName,
            personalNumber,
            faculty,
            studyYear,
            dormCode: 'SDJ9',
            block: blk,
            floor: fl,
            room: roomNum,
            vspPoints,
            distanceKm,
            orgRole,
            disciplinaryStatus,
            fineEur,
            fineReason,
            phone: `+421 9${String(10 + (idCounter % 80)).padStart(2, '0')} ${String(100 + ((idCounter * 7) % 899))} ${String(100 + ((idCounter * 13) % 899))}`,
            email: `${cleanFirst}.${cleanLast}.${idCounter}@student.tuke.sk`,
            depositPaid: idCounter % 15 !== 0,
          });
          idCounter++;
        }
      }
    }
  }

  // Ak ešte nemáme presne 120, doplníme do 120
  while (list.length < 120) {
    const blk = blocks[idCounter % 4];
    const fl = (idCounter % 6) + 1;
    const roomNum = `${fl}0${(idCounter % 8) + 1}`;
    const firstName = SLOVAK_FIRST_NAMES_M[idCounter % SLOVAK_FIRST_NAMES_M.length];
    const lastName = SLOVAK_LAST_NAMES_M[(idCounter * 5) % SLOVAK_LAST_NAMES_M.length];
    list.push({
      id: idCounter,
      name: `Bc. ${firstName} ${lastName}`,
      personalNumber: `AIS2026${String(idCounter).padStart(3, '0')}`,
      faculty: FACULTIES_LIST[idCounter % FACULTIES_LIST.length],
      studyYear: (idCounter % 3) + 1,
      dormCode: 'SDJ9',
      block: blk,
      floor: fl,
      room: roomNum,
      vspPoints: 74.5,
      distanceKm: 130 + (idCounter % 200),
      orgRole: idCounter % 8 === 0 ? 'STUD_RADA' : 'NONE',
      disciplinaryStatus: 'CLEAN',
      fineEur: 0,
      phone: `+421 908 441 ${String(100 + (idCounter % 899))}`,
      email: `student.${idCounter}@student.tuke.sk`,
      depositPaid: true,
    });
    idCounter++;
  }

  return list;
}

const INITIAL_DORM_RESIDENTS: DormResidentRecord[] = buildInitial120DormResidents();

const TUKE_DORMS = [
  { code: 'SDJ9', name: 'ŠD Jedlíkova 9 (SDJ9)', fee: 96.0, blocks: ['A', 'B', 'C', 'D'] as const, floors: [1, 2, 3, 4, 5, 6] },
  { code: 'SDJ5', name: 'ŠD Jedlíkova 5 (SDJ5)', fee: 88.5, blocks: ['A', 'B', 'C'] as const, floors: [1, 2, 3, 4, 5] },
  { code: 'SDJ13', name: 'ŠD Jedlíkova 13 (SDJ13)', fee: 92.0, blocks: ['A', 'B'] as const, floors: [1, 2, 3, 4, 5, 6] },
  { code: 'SDBN', name: 'ŠD Boženy Nemcovej 1 (SDBN)', fee: 102.0, blocks: ['A', 'B'] as const, floors: [1, 2, 3, 4] },
];

const ORG_ROLE_LABELS: Record<DormResidentRecord['orgRole'], { label: string; points: number; badgeClass: string }> = {
  NONE: { label: 'Bez funkcie', points: 0, badgeClass: 'bg-slate-100 text-slate-600' },
  STUD_RADA: { label: 'Študentská rada ŠD', points: 30, badgeClass: 'bg-blue-100 text-blue-800 border border-blue-300' },
  STUD_POLICIA: { label: 'Študentská polícia ŠD', points: 30, badgeClass: 'bg-indigo-100 text-indigo-800 border border-indigo-300' },
  PC_KLUB: { label: 'PC-Klub TUKE (Správca siete)', points: 25, badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-300' },
  BEST_IAESTE: { label: 'Štud. org. (BEST / IAESTE)', points: 20, badgeClass: 'bg-purple-100 text-purple-800 border border-purple-300' },
};

const DISCIPLINARY_LABELS: Record<
  DormResidentRecord['disciplinaryStatus'],
  { label: string; points: number; badgeClass: string }
> = {
  CLEAN: { label: 'Bez záznamu', points: 0, badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  PRIPOMENUTIE: { label: 'Pripomenutie ŠD (-15 b.)', points: -15, badgeClass: 'bg-amber-100 text-amber-800 border border-amber-300' },
  NAPOMENUTIE_DOGANA: { label: 'Písomné napomenutie (-50 b.)', points: -50, badgeClass: 'bg-rose-100 text-rose-800 border border-rose-300' },
  PODMIENECNE_VYLUCENIE: {
    label: 'Podmienečné zrušenie ubytovania (-100 b.)',
    points: -100,
    badgeClass: 'bg-red-600 text-white',
  },
};

export const DormitoryModule: React.FC<DormitoryProps> = ({ user, applications, onRefresh, notify }) => {
  const isUbytovacka =
    user.role === 'UBYTOVACKA' ||
    user.personalNumber === 'UBYTOVACKA' ||
    user.role === 'REGISTRAR' ||
    user.role === 'ADMIN';

  const [subView, setSubView] = useState<'PREHĽAD' | 'DOTAZNIK_IZBA' | 'UBYTOVACKA'>(
    isUbytovacka ? 'UBYTOVACKA' : 'PREHĽAD'
  );

  // Stav 120 obyvateľov a izieb
  const [residents, setResidents] = useState<DormResidentRecord[]>(INITIAL_DORM_RESIDENTS);
  const [staffFilter, setStaffFilter] = useState<'ALL' | 'STUD_RADA' | 'STUD_POLICIA' | 'PC_KLUB' | 'PENALTIES'>('ALL');
  const [blockFilter, setBlockFilter] = useState<'ALL' | 'A' | 'B' | 'C' | 'D'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedResidentId, setInspectedResidentId] = useState<number | null>(null);
  const [showDepositModal, setShowDepositModal] = useState(false);

  // Grafický výber: Internát -> Blok -> Poschodie -> Izba
  const [selectedDormCode, setSelectedDormCode] = useState('SDJ9');
  const [selectedBlock, setSelectedBlock] = useState<'A' | 'B' | 'C' | 'D'>('B');
  const [selectedFloor, setSelectedFloor] = useState<number>(4);
  const [selectedRoomNum, setSelectedRoomNum] = useState<string>('412');

  // Dotazník žiadateľa (15 kritérií podľa MAIS TUKE)
  const [qVspPoints, setQVspPoints] = useState<number>(0);
  React.useEffect(() => {
    apiFetch<EnrollmentSheet[]>('/api/enrollment-sheets').then((rows) => {
      const average = rows[0]?.weightedStudyAverage;
      if (typeof average === 'number' && average > 0) setQVspPoints(average);
    }).catch(() => undefined);
  }, []);
  const [qFinalYear, setQFinalYear] = useState<boolean>(true);
  const [qDistanceKm, setQDistanceKm] = useState<number>(165);
  const [qReprezentacia, setQReprezentacia] = useState<boolean>(false);
  const [qSenat, setQSenat] = useState<boolean>(false);
  const [qStudOrg, setQStudOrg] = useState<boolean>(false);
  const [qStudRada, setQStudRada] = useState<boolean>(false);
  const [qStudPolicia, setQStudPolicia] = useState<boolean>(false);
  const [qPcKlub, setQPcKlub] = useState<boolean>(true);
  const [qPochvala, setQPochvala] = useState<boolean>(false);
  const [qNapomenutie, setQNapomenutie] = useState<boolean>(false);
  const [qPodmienecne, setQPodmienecne] = useState<boolean>(false);
  const [qRadaProgramu, setQRadaProgramu] = useState<boolean>(false);
  const [qZvyhodnene, setQZvyhodnene] = useState<boolean>(false);
  const [qNadstandardnaDlzka, setQNadstandardnaDlzka] = useState<boolean>(false);

  // Výpočet 15 kritérií (presné poradie 1 až 15)
  const distancePts = Math.min(100, Math.round(qDistanceKm / 2));
  const criteriaRows = [
    { id: 1, title: 'prospech - vážený študijný priemer', answer: `${qVspPoints.toFixed(2)} (1 j. = 1 b. max. 100 b.)`, pts: qVspPoints },
    { id: 2, title: 'vzdialenosť fakulty od miesta trvalého bydliska', answer: `${qDistanceKm} km (max. 100 b.)`, pts: distancePts },
    { id: 3, title: 'končiace ročníky (1. a 2. stupeň)', answer: qFinalYear ? 'A' : 'N', pts: qFinalYear ? 30 : 0 },
    { id: 4, title: 'reprezentácia TUKE alebo fakulty', answer: qReprezentacia ? 'A' : 'N', pts: qReprezentacia ? 25 : 0 },
    { id: 5, title: 'členstvo v AS fakulty alebo TU', answer: qSenat ? 'A' : 'N', pts: qSenat ? 20 : 0 },
    { id: 6, title: 'členstvo v štud. org. (BEST, IAESTE, IFMMS)', answer: qStudOrg ? 'A' : 'N', pts: qStudOrg ? 20 : 0 },
    { id: 7, title: 'členstvo v štud. radách (Študentská rada ŠD)', answer: qStudRada ? 'A' : 'N', pts: qStudRada ? 30 : 0 },
    { id: 8, title: 'členstvo v štud. polícii (Študentská polícia ŠD)', answer: qStudPolicia ? 'A' : 'N', pts: qStudPolicia ? 30 : 0 },
    { id: 9, title: 'pís. pochvala udelená rektorom, dekanom alebo ŠD', answer: qPochvala ? 'A' : 'N', pts: qPochvala ? 20 : 0 },
    { id: 10, title: 'členstvo v rade študijného programu', answer: qRadaProgramu ? 'A' : 'N', pts: qRadaProgramu ? 15 : 0 },
    { id: 11, title: 'členstvo v PC-Klube TUKE (správca siete ŠD)', answer: qPcKlub ? 'A' : 'N', pts: qPcKlub ? 25 : 0 },
    { id: 12, title: 'zvýhodnené ubytovanie (zdravotné / sociálne)', answer: qZvyhodnene ? 'A' : 'N', pts: qZvyhodnene ? 40 : 0 },
    { id: 13, title: 'Predchádzajúce štúdium neukončené na TUKE, nadštandardná dĺžka štúdia', answer: qNadstandardnaDlzka ? 'A' : 'N', pts: qNadstandardnaDlzka ? -30 : 0 },
    { id: 14, title: 'písomné napomenutie udelené ŠD', answer: qNapomenutie ? 'A' : 'N', pts: qNapomenutie ? -50 : 0 },
    { id: 15, title: 'podmienečné zrušenie ubytovania udelené ŠD', answer: qPodmienecne ? 'A' : 'N', pts: qPodmienecne ? -100 : 0 },
  ];

  const totalCalculatedPoints = criteriaRows.reduce((acc, r) => acc + r.pts, 0);

  // Vygenerovanie izieb na zvolenom poschodí (napr. 401 až 408 + 412)
  const floorRoomNumbers = Array.from({ length: 8 }, (_, idx) => `${selectedFloor}0${idx + 1}`.replace('010', '10'));
  if (!floorRoomNumbers.includes(`${selectedFloor}12`)) {
    floorRoomNumbers.push(`${selectedFloor}12`);
  }

  const getRoomOccupants = (dormCode: string, block: string, floor: number, roomNum: string) => {
    return residents.filter(
      (r) => r.dormCode === dormCode && r.block === block && r.floor === floor && r.room === roomNum
    );
  };

  const handleSubmitQuestionnaireAndRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const dormObj = TUKE_DORMS.find((d) => d.code === selectedDormCode) || TUKE_DORMS[0];
    const formattedRoom = `${selectedDormCode}, Blok ${selectedBlock}, izba č. ${selectedRoomNum}, ${selectedFloor}p.`;
    try {
      const savedApplication = await apiFetch<DormitoryApplication>('/api/portal/dormitories', {
        method: 'POST',
        body: JSON.stringify({
          studentId: user.studentId,
          dormitoryName: dormObj.name,
          roomType: `Bunka 2+2 (${formattedRoom})`,
          distanceKm: qDistanceKm,
          assignedRoom: `${selectedBlock}/${selectedRoomNum}`,
        }),
      });
      setResidents((prev) => prev.filter((resident) => resident.personalNumber !== user.personalNumber));
      notify('success', `Žiadosť a dotazník (${totalCalculatedPoints.toFixed(2)} b.) boli uložené. Zvolená izba: ${formattedRoom}`);
      onRefresh();
      setSubView('PREHĽAD');
      return savedApplication;
    } catch {
      notify('error', 'Žiadosť sa nepodarilo uložiť na server. Skontrolujte pripojenie a skúste znova.');
      return;
    }

    setResidents((prev) => {
      const existingIdx = prev.findIndex((r) => r.personalNumber === user.personalNumber);
      const chosenRole: DormResidentRecord['orgRole'] = qStudRada
        ? 'STUD_RADA'
        : qStudPolicia
        ? 'STUD_POLICIA'
        : qPcKlub
        ? 'PC_KLUB'
        : qStudOrg
        ? 'BEST_IAESTE'
        : 'NONE';
      const updatedRecord: DormResidentRecord = {
        id: existingIdx >= 0 ? prev[existingIdx].id : Date.now(),
        name: user.fullName,
        personalNumber: user.personalNumber,
        faculty: 'FEI (Informatika)',
        studyYear: 1,
        dormCode: selectedDormCode,
        block: selectedBlock,
        floor: selectedFloor,
        room: selectedRoomNum,
        vspPoints: qVspPoints,
        distanceKm: qDistanceKm,
        orgRole: chosenRole,
        disciplinaryStatus: qNapomenutie ? 'NAPOMENUTIE_DOGANA' : 'CLEAN',
        fineEur: 0,
        phone: '+421 905 412 889',
        email: `${user.personalNumber.toLowerCase()}@student.tuke.sk`,
        depositPaid: true,
      };
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = updatedRecord;
        return copy;
      }
      return [updatedRecord, ...prev];
    });

    notify('success', `Žiadosť a dotazník (${totalCalculatedPoints.toFixed(2)} b.) boli uložené.`);
  };

  const handleAssignRoomByStaff = async (appId: number, roomStr: string) => {
    const occupants = applications.filter((app) => app.id !== appId &&
      app.assignedRoom?.trim().toLocaleLowerCase() === roomStr.trim().toLocaleLowerCase() &&
      ['PRIDELENE', 'UBYTOVANY'].includes(app.status)).length;
    if (occupants >= 2) {
      notify('error', `Izba ${roomStr} je plná (kapacita 2 osoby). Vyberte inú izbu.`);
      return;
    }
    try {
      await apiFetch(`/api/portal/dormitories/${appId}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          status: 'PRIDELENE',
          assignedRoom: roomStr,
        }),
      });
      notify('success', `Izba (${roomStr}) bola pridelená žiadosti #${appId}.`);
      onRefresh();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const filteredResidents = residents.filter((r) => {
    if (blockFilter !== 'ALL' && r.block !== blockFilter) return false;
    if (staffFilter === 'STUD_RADA' && r.orgRole !== 'STUD_RADA') return false;
    if (staffFilter === 'STUD_POLICIA' && r.orgRole !== 'STUD_POLICIA') return false;
    if (staffFilter === 'PC_KLUB' && r.orgRole !== 'PC_KLUB') return false;
    if (staffFilter === 'PENALTIES' && r.disciplinaryStatus === 'CLEAN' && r.fineEur === 0) return false;

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchName = r.name.toLowerCase().includes(q);
      const matchNum = r.personalNumber.toLowerCase().includes(q);
      const matchRoom = r.room.toLowerCase().includes(q) || `blok ${r.block.toLowerCase()}`.includes(q);
      const matchFac = r.faculty.toLowerCase().includes(q);
      if (!matchName && !matchNum && !matchRoom && !matchFac) return false;
    }
    return true;
  });

  const inspectedStudent =
    inspectedResidentId !== null ? residents.find((r) => r.id === inspectedResidentId) || null : null;

  return (
    <div className="space-y-6">
      {/* HORNÁ PREPÍNACIA LIŠTA MODULU UBYTOVANIE */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">Ubytovanie — ŠDaJ TUKE</h1>
            <p className="text-xs text-slate-500">
              Variabilný symbol pre platby za ubytovanie: <strong className="font-mono text-slate-800">202600111</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSubView('PREHĽAD')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              subView === 'PREHĽAD'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            1. Prehľad ubytovania, Kaucia & Vyhodnotenie (15 kritérií)
          </button>
          <button
            onClick={() => setSubView('DOTAZNIK_IZBA')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              subView === 'DOTAZNIK_IZBA'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            2. Podať žiadosť: Dotazník + Grafický výber izby (Blok / Poschodie)
          </button>
          {isUbytovacka && (
            <button
              onClick={() => setSubView('UBYTOVACKA')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                subView === 'UBYTOVACKA'
                  ? 'bg-indigo-700 text-white shadow-sm'
                  : 'bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              3. Panel Ubytovačky (Správa ŠDaJ — {residents.length} študentov)
            </button>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* POHĽAD 1: PREHĽAD UBYTOVANIA, KAUCIA A 15-BODOVÉ VYHODNOTENIE     */}
      {/* ================================================================= */}
      {subView === 'PREHĽAD' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-8">
          {/* 1. Prehľad ubytovania počas štúdia */}
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-blue-700">Prehľad ubytovania počas štúdia</h2>
            <div className="overflow-x-auto border border-slate-300 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-700 text-white font-bold">
                    <th className="py-2 px-3 border-r border-white/20">Akad. rok</th>
                    <th className="py-2 px-3 border-r border-white/20">Rok štúdia</th>
                    <th className="py-2 px-3 border-r border-white/20">Ubytovanie (Internát, Blok, Izba, Poschodie)</th>
                    <th className="py-2 px-3 border-r border-white/20">Od</th>
                    <th className="py-2 px-3">Do</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr className="bg-emerald-50/40 font-semibold">
                    <td className="py-2.5 px-3">2026/2027</td>
                    <td className="py-2.5 px-3">1 (Ing.)</td>
                    <td className="py-2.5 px-3 flex items-center gap-2 text-slate-900 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      {`${selectedDormCode}, Blok ${selectedBlock}, izba č. ${selectedRoomNum}, ${selectedFloor}p.`}
                    </td>
                    <td className="py-2.5 px-3">02.09.2026</td>
                    <td className="py-2.5 px-3 text-emerald-700 font-bold">Aktuálne ubytovaný</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3">2025/2026</td>
                    <td className="py-2 px-3">3 (Bc.)</td>
                    <td className="py-2 px-3 text-slate-700">SDJ9, Blok D, izba č. 609, 6p.</td>
                    <td className="py-2 px-3">01.10.2025</td>
                    <td className="py-2 px-3">29.06.2026</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3">2024/2025</td>
                    <td className="py-2 px-3">2 (Bc.)</td>
                    <td className="py-2 px-3 text-slate-700">SDJ9, Blok C, izba č. 509, 5p.</td>
                    <td className="py-2 px-3">04.09.2024</td>
                    <td className="py-2 px-3">30.06.2025</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3">2023/2024</td>
                    <td className="py-2 px-3">1 (Bc.)</td>
                    <td className="py-2 px-3 text-slate-700">SDJ9, Blok B, izba č. 309, 3p.</td>
                    <td className="py-2 px-3">19.09.2023</td>
                    <td className="py-2 px-3">30.06.2024</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Rozhodnutie kaucie za ubytovanie */}
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-blue-700">Rozhodnutie kaucie za ubytovanie</h2>
            <div className="overflow-x-auto border border-slate-300 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-700 text-white font-bold">
                    <th className="py-2 px-2.5 border-r border-white/20">Dátum rozhodnutia</th>
                    <th className="py-2 px-2.5 border-r border-white/20">Splatnosť</th>
                    <th className="py-2 px-2.5 border-r border-white/20">Čiastka</th>
                    <th className="py-2 px-2.5 border-r border-white/20">Číslo účtu / IBAN</th>
                    <th className="py-2 px-2.5 border-r border-white/20">VS</th>
                    <th className="py-2 px-2.5 border-r border-white/20">ŠS</th>
                    <th className="py-2 px-2.5 border-r border-white/20">Dátum platby</th>
                    <th className="py-2 px-2.5 border-r border-white/20">Uhradené</th>
                    <th className="py-2 px-2.5 border-r border-white/20">Dátum vrátenia</th>
                    <th className="py-2 px-2.5 border-r border-white/20">Vrátená suma</th>
                    <th className="py-2 px-2.5 text-center">QR / Detail</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-slate-50">
                    <td className="py-2.5 px-2.5">01.09.2026</td>
                    <td className="py-2.5 px-2.5 font-bold text-rose-600">15.09.2026</td>
                    <td className="py-2.5 px-2.5 font-bold">150 €</td>
                    <td className="py-2.5 px-2.5 font-mono text-[11px]">
                      7000084912/8180
                      <br />
                      SK9781800000007000084912
                    </td>
                    <td className="py-2.5 px-2.5 font-mono">2627006598</td>
                    <td className="py-2.5 px-2.5 font-mono">1521</td>
                    <td className="py-2.5 px-2.5">05.09.2026</td>
                    <td className="py-2.5 px-2.5 font-bold text-emerald-700">150 €</td>
                    <td className="py-2.5 px-2.5 text-slate-400">—</td>
                    <td className="py-2.5 px-2.5 text-slate-400">0 €</td>
                    <td className="py-2.5 px-2.5 text-center">
                      <button
                        onClick={() => setShowDepositModal(!showDepositModal)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px]"
                      >
                        <QrCode className="w-3.5 h-3.5" /> Detail
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {showDepositModal && (
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-extrabold text-blue-900 text-sm">
                    Detail kaucie za ubytovanie (ŠD Jedlíkova 9, Košice)
                  </div>
                  <p className="text-slate-700">
                    Kaucia vo výške <strong>150,00 EUR</strong> slúži ako zábezpeka na prípadné škody na majetku ŠD a
                    vracia sa na účet študenta po odubytovaní.
                  </p>
                  <div className="font-mono text-[11px] text-slate-600">
                    IBAN: SK9781800000007000084912 • VS: 2627006598 • ŠS: 1521 • Stav: <strong>UHRADENÉ</strong>
                  </div>
                </div>
                <button
                  onClick={() => setShowDepositModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-bold"
                >
                  Zavrieť detail
                </button>
              </div>
            )}
          </div>

          {/* 3. Žiadosť o ubytovanie a 15-bodová tabuľka Vyhodnotenie */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-blue-700">
                Žiadosť o ubytovanie na akademický rok 2026/2027
              </h2>
              <button
                onClick={() => setSubView('DOTAZNIK_IZBA')}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
              >
                Upraviť dotazník / Zmeniť izbu na mape poschodia →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                Stav žiadosti:{' '}
                <strong className="text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Akceptovaná (Pridelená izba)
                </strong>
              </div>
              <div>
                Štúdium: <strong>FEI, Informatika (1. r. Ing.)</strong>
              </div>
              <div>
                Ubytovacie zariadenie:{' '}
                <strong>
                  {TUKE_DORMS.find((d) => d.code === selectedDormCode)?.name} — Blok {selectedBlock}, izba č.{' '}
                  {selectedRoomNum} ({selectedFloor}. poschodie)
                </strong>
              </div>
              <div>
                Poznámka referenta: <strong>Ubytovanie pridelené podľa bodového poradia a výberu izby</strong>
              </div>
            </div>

            <h3 className="text-sm font-extrabold text-slate-900 pt-2">Vyhodnotenie kritérií žiadosti (15 kritérií TUKE)</h3>
            <div className="overflow-x-auto border border-slate-300 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-700 text-white font-bold">
                    <th className="py-2 px-3 w-10 border-r border-white/20">#</th>
                    <th className="py-2 px-3 border-r border-white/20">Kritérium</th>
                    <th className="py-2 px-3 border-r border-white/20">Odpoveď</th>
                    <th className="py-2 px-3 text-right">Body</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {criteriaRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 text-slate-500 font-mono">{row.id}</td>
                      <td className="py-2 px-3 font-medium text-slate-800">{row.title}</td>
                      <td className="py-2 px-3 text-slate-700 font-semibold">{row.answer}</td>
                      <td
                        className={`py-2 px-3 text-right font-extrabold ${
                          row.pts < 0 ? 'text-rose-600' : row.pts > 0 ? 'text-emerald-700' : 'text-slate-600'
                        }`}
                      >
                        {row.pts.toFixed(row.id === 1 ? 2 : 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-extrabold text-slate-900 border-t-2 border-slate-300">
                    <td colSpan={3} className="py-2.5 px-3">
                      Celkový počet bodov:
                    </td>
                    <td className="py-2.5 px-3 text-right text-sm text-blue-700">
                      {totalCalculatedPoints.toFixed(2)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-bold text-slate-600">
                    <td colSpan={3} className="py-2 px-3">
                      Hranica bodov pre pridelenie ubytovania v 1. kole:
                    </td>
                    <td className="py-2 px-3 text-right">140,00</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* POHĽAD 2: DOTAZNÍK + GRAFICKÝ VÝBER BLOKU, POSCHODIA A IZBY        */}
      {/* ================================================================= */}
      {subView === 'DOTAZNIK_IZBA' && (
        <form onSubmit={handleSubmitQuestionnaireAndRoom} className="space-y-6">
          {/* KROK 1: GRAFICKÁ MAPA BLOKU, POSCHODIA A IZIEB */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <BedDouble className="w-5 h-5 text-blue-600" />
                  Krok 1: Grafický výber internátu, bloku, poschodia a konkrétnej izby
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Nemusíte nič vypisovať ručne — kliknite na blok, poschodie a vyberte si voľnú izbu priamo na pláne
                  chodby.
                </p>
              </div>
              <span className="px-3 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-xs font-extrabold">
                Zvolené: {selectedDormCode} • Blok {selectedBlock} • {selectedFloor}. poschodie • Izba č.{' '}
                {selectedRoomNum}
              </span>
            </div>

            {/* Výber Internátu, Bloku a Poschodia */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">1. Študentský domov TUKE</label>
                <div className="grid grid-cols-1 gap-1.5">
                  {TUKE_DORMS.map((d) => (
                    <button
                      key={d.code}
                      type="button"
                      onClick={() => setSelectedDormCode(d.code)}
                      className={`px-3 py-2 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition ${
                        selectedDormCode === d.code
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span>{d.name}</span>
                      <span>{d.fee.toFixed(1)} €/mes.</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">2. Výber bloku (A / B / C / D)</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['A', 'B', 'C', 'D'] as const).map((blk) => (
                    <button
                      key={blk}
                      type="button"
                      onClick={() => setSelectedBlock(blk)}
                      className={`py-3 rounded-xl border text-center font-extrabold text-sm transition ${
                        selectedBlock === blk
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Blok {blk}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">3. Výber poschodia (1. – 6. poschodie)</label>
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((fl) => (
                    <button
                      key={fl}
                      type="button"
                      onClick={() => {
                        setSelectedFloor(fl);
                        setSelectedRoomNum(`${fl}02`);
                      }}
                      className={`py-2.5 rounded-xl border text-center font-bold text-xs transition ${
                        selectedFloor === fl
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {fl}. posch.
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* GRAFICKÁ MAPA IZIEB NA POSCHODÍ */}
            <div className="p-4 rounded-2xl bg-slate-100 border border-slate-300 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-slate-800 uppercase tracking-wider">
                  Pôdorys chodby: {selectedDormCode} — Blok {selectedBlock} — {selectedFloor}. poschodie
                </span>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Voľná / 1 voľné lôžko
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-blue-600 inline-block" /> Vaša zvolená izba
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-rose-400 inline-block" /> Plne obsadená (2/2)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {floorRoomNumbers.map((rNum) => {
                  const occupants = getRoomOccupants(selectedDormCode, selectedBlock, selectedFloor, rNum);
                  const isFull = occupants.length >= 2 && !occupants.some((o) => o.personalNumber === user.personalNumber);
                  const isSelected = selectedRoomNum === rNum;

                  return (
                    <button
                      key={rNum}
                      type="button"
                      disabled={isFull}
                      onClick={() => setSelectedRoomNum(rNum)}
                      className={`p-3 rounded-xl border-2 text-left transition flex flex-col justify-between min-h-[115px] ${
                        isSelected
                          ? 'bg-blue-600 text-white border-blue-800 shadow-md scale-[1.02]'
                          : isFull
                          ? 'bg-rose-50/70 text-slate-500 border-rose-200 cursor-not-allowed opacity-75'
                          : 'bg-white text-slate-800 border-emerald-300 hover:border-blue-500 shadow-sm'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-extrabold text-sm">Izba {rNum}</span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isSelected
                                ? 'bg-white/20 text-white'
                                : isFull
                                ? 'bg-rose-200 text-rose-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {occupants.length}/2 lôžok
                          </span>
                        </div>
                        <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                          Bunka 2+2 • {selectedFloor}. posch.
                        </div>
                      </div>

                      <div className="mt-2 pt-1.5 border-t border-current/10 space-y-1 text-[10px]">
                        {occupants.length > 0 ? (
                          occupants.map((occ) => (
                            <div key={occ.id} className="truncate font-semibold">
                              • {occ.name}
                            </div>
                          ))
                        ) : (
                          <div className={isSelected ? 'text-blue-100 italic' : 'text-emerald-700 font-semibold'}>
                            ✓ 2 voľné lôžka
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* KROK 2: INTERAKTÍVNY DOTAZNÍK (15 KRITÉRIÍ BODOVANIA) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-blue-600" />
                  Krok 2: Dotazník žiadateľa o ubytovanie (Výpočet bodov podľa kritérií ŠDaJ TUKE)
                </h2>
                <p className="text-xs text-slate-500">
                  Označte vaše aktivity v študentskej samospráve a študijné výsledky pre automatický výpočet bodov.
                </p>
              </div>
              <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-extrabold">
                Vypočítané body spolu: <span className="text-base">{totalCalculatedPoints.toFixed(2)} b.</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  1. Body za prospech — Vážený študijný priemer (max. 100 b.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={qVspPoints}
                  readOnly
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-slate-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  2. Dopravná vzdialenosť od trvalého bydliska (km)
                </label>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={qDistanceKm}
                  onChange={(e) => setQDistanceKm(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2">
              {[
                { state: qFinalYear, setter: setQFinalYear, label: '3. Končiaci ročník 1. alebo 2. stupňa štúdia (+30 b.)' },
                { state: qReprezentacia, setter: setQReprezentacia, label: '4. Oficiálna reprezentácia TUKE alebo fakulty (+25 b.)' },
                { state: qSenat, setter: setQSenat, label: '5. Členstvo v Akademickom senáte fakulty alebo TUKE (+20 b.)' },
                { state: qStudOrg, setter: setQStudOrg, label: '6. Členstvo v štud. organizácii BEST / IAESTE / IFMMS (+20 b.)' },
                { state: qStudRada, setter: setQStudRada, label: '7. Členstvo v Študentskej rade ŠD (+30 b.)' },
                { state: qStudPolicia, setter: setQStudPolicia, label: '8. Členstvo v Študentskej polícii ŠD (+30 b.)' },
                { state: qPochvala, setter: setQPochvala, label: '9. Písomná pochvala udelená rektorom, dekanom alebo ŠD (+20 b.)' },
                { state: qRadaProgramu, setter: setQRadaProgramu, label: '10. Členstvo v rade študijného programu (+15 b.)' },
                { state: qPcKlub, setter: setQPcKlub, label: '11. Členstvo v PC-Klube TUKE — správca siete ŠD (+25 b.)' },
                { state: qZvyhodnene, setter: setQZvyhodnene, label: '12. Zvýhodnené ubytovanie (zdravotné / sociálne) (+40 b.)' },
                { state: qNadstandardnaDlzka, setter: setQNadstandardnaDlzka, label: '13. Predchádzajúce štúdium neukončené na TUKE / nadštandardná dĺžka (-30 b.)' },
                { state: qNapomenutie, setter: setQNapomenutie, label: '14. Písomné napomenutie udelené ŠD (-50 b.)' },
                { state: qPodmienecne, setter: setQPodmienecne, label: '15. Podmienečné zrušenie ubytovania udelené ŠD (-100 b.)' },
              ].map((item, i) => (
                <label
                  key={i}
                  className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer font-semibold transition ${
                    item.state ? 'bg-blue-50 border-blue-300 text-blue-950' : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={item.state}
                    onChange={(e) => item.setter(e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSubView('PREHĽAD')}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Zrušiť
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow"
              >
                Potvrdiť dotazník a rezervovať izbu č. {selectedRoomNum} (Blok {selectedBlock}, {selectedFloor}. posch.)
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ================================================================= */}
      {/* POHĽAD 3: PANEL UBYTOVAČKY (LEN PRE UBYTOVAČKU / REFERENTA / ADMINA) */}
      {/* ================================================================= */}
      {subView === 'UBYTOVACKA' && isUbytovacka && (
        <div className="space-y-6">
          {/* Karty štatistík pre Ubytovačku (100% po slovensky) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Ubytovaní študenti v zozname</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{residents.length} študentov</div>
              <div className="text-xs text-blue-600 font-semibold mt-0.5">ŠD Jedlíkova 9 (Bloky A – D, 1. – 6. posch.)</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Štud. rada / Polícia / PC-Klub</div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                {residents.filter((r) => r.orgRole !== 'NONE').length} aktívnych členov
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Samospráva a správcovia siete ŠD</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Napomenutia a pripomenutia</div>
              <div className="text-2xl font-extrabold text-rose-600 mt-1">
                {residents.filter((r) => r.disciplinaryStatus !== 'CLEAN').length} študenti
              </div>
              <div className="text-xs text-rose-700 font-semibold mt-0.5">Zrážka -15 až -100 bodov</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Evidované pokuty</div>
              <div className="text-2xl font-extrabold text-amber-600 mt-1">
                {residents.reduce((acc, r) => acc + r.fineEur, 0)} EUR
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Kontroly izieb a nočný kľud</div>
            </div>
          </div>

          {/* MODÁLNE OKNO: DETAIL KARTA VYBRANÉHO ŠTUDENTA PRE UBYTOVAČKU */}
          {inspectedStudent && (
            <div
              className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
              onClick={() => setInspectedResidentId(null)}
            >
              <div
                className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white rounded-2xl p-6 md:p-7 shadow-2xl border-2 border-blue-400/50 max-w-4xl w-full space-y-5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/15 pb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-blue-600 border-2 border-white/60 flex items-center justify-center font-black text-2xl shadow-lg">
                      {inspectedStudent.name
                        .replace('Bc. ', '')
                        .split(' ')
                        .map((p) => p[0])
                        .join('')
                        .slice(0, 2)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded bg-blue-500/30 border border-blue-400/40 text-blue-200 text-xs font-mono font-bold">
                          {inspectedStudent.personalNumber}
                        </span>
                        <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                          {inspectedStudent.faculty} • {inspectedStudent.studyYear}. ročník
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                            inspectedStudent.depositPaid
                              ? 'bg-emerald-500/30 text-emerald-200'
                              : 'bg-rose-500/30 text-rose-200'
                          }`}
                        >
                          Kaucia 150 €: {inspectedStudent.depositPaid ? 'Uhradená' : 'Neuhradená'}
                        </span>
                      </div>
                      <h3 className="text-2xl font-black mt-1.5">{inspectedStudent.name}</h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        E-mail: <strong>{inspectedStudent.email}</strong> • Tel.: <strong>{inspectedStudent.phone}</strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedResidentId(null)}
                    className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold flex items-center gap-1.5 transition"
                  >
                    <X className="w-4 h-4" /> Zavrieť detail študenta
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-white/10 border border-white/15 space-y-2">
                    <div className="text-slate-300 font-bold">Ubytovanie (Blok / Poschodie / Izba)</div>
                    <div className="text-base font-extrabold text-white">
                      {inspectedStudent.dormCode} • Blok {inspectedStudent.block} • {inspectedStudent.floor}. posch. • č.{' '}
                      {inspectedStudent.room}
                    </div>
                    <div className="text-[11px] text-blue-300">
                      VŠP body: <strong>{inspectedStudent.vspPoints} b.</strong> • Vzdialenosť:{' '}
                      <strong>{inspectedStudent.distanceKm} km</strong>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-white/10 border border-white/15 space-y-2">
                    <div className="text-slate-300 font-bold">Pôsobenie v organizáciách ŠD</div>
                    <select
                      value={inspectedStudent.orgRole}
                      onChange={(e) => {
                        const newRole = e.target.value as DormResidentRecord['orgRole'];
                        setResidents((prev) =>
                          prev.map((item) => (item.id === inspectedStudent.id ? { ...item, orgRole: newRole } : item))
                        );
                        notify('success', `Aktualizovaná funkcia pre ${inspectedStudent.name}`);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900 text-white border border-white/20 font-bold"
                    >
                      <option value="NONE">Bez funkcie (0 b.)</option>
                      <option value="STUD_RADA">Študentská rada ŠD (+30 b.)</option>
                      <option value="STUD_POLICIA">Študentská polícia ŠD (+30 b.)</option>
                      <option value="PC_KLUB">PC-Klub TUKE (+25 b.)</option>
                      <option value="BEST_IAESTE">BEST / IAESTE (+20 b.)</option>
                    </select>
                  </div>

                  <div className="p-4 rounded-xl bg-white/10 border border-white/15 space-y-2">
                    <div className="text-slate-300 font-bold">Disciplinárny záznam v ŠD</div>
                    <select
                      value={inspectedStudent.disciplinaryStatus}
                      onChange={(e) => {
                        const newStatus = e.target.value as DormResidentRecord['disciplinaryStatus'];
                        setResidents((prev) =>
                          prev.map((item) =>
                            item.id === inspectedStudent.id ? { ...item, disciplinaryStatus: newStatus } : item
                          )
                        );
                        notify('success', `Aktualizovaný disciplinárny stav pre ${inspectedStudent.name}`);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900 text-white border border-white/20 font-bold"
                    >
                      <option value="CLEAN">Bez záznamu (0 b.)</option>
                      <option value="PRIPOMENUTIE">Pripomenutie ŠD (-15 b.)</option>
                      <option value="NAPOMENUTIE_DOGANA">Písomné napomenutie (-50 b.)</option>
                      <option value="PODMIENECNE_VYLUCENIE">Podmienečné vylúčenie (-100 b.)</option>
                    </select>
                  </div>

                  <div className="p-4 rounded-xl bg-white/10 border border-white/15 space-y-2">
                    <div className="text-slate-300 font-bold">Evidované pokuty: {inspectedStudent.fineEur} EUR</div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResidents((prev) =>
                            prev.map((item) =>
                              item.id === inspectedStudent.id
                                ? {
                                    ...item,
                                    fineEur: item.fineEur + 20,
                                    fineReason: 'Porušenie Domového poriadku ŠDaJ TUKE pri kontrole izieb',
                                  }
                                : item
                            )
                          );
                          notify('success', `Udelená pokuta +20 EUR pre ${inspectedStudent.name}`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold whitespace-nowrap"
                      >
                        + Pokuta 20 €
                      </button>
                      {inspectedStudent.fineEur > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setResidents((prev) =>
                              prev.map((item) =>
                                item.id === inspectedStudent.id ? { ...item, fineEur: 0, fineReason: undefined } : item
                              )
                            );
                            notify('success', `Pokuta študenta ${inspectedStudent.name} bola zrušená.`);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold whitespace-nowrap"
                        >
                          Zrušiť pokutu
                        </button>
                      )}
                    </div>
                    {inspectedStudent.fineReason && (
                      <div className="text-[11px] text-amber-300 italic">{inspectedStudent.fineReason}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 1. Grafický prehľad poschodia: Kto kde býva */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Grafická mapa poschodí a izieb — Kto kde býva (Prehľad pre Ubytovačku)
                </h2>
                <p className="text-xs text-slate-500">
                  Prepnite blok a poschodie pre zobrazenie obsadenosti izieb. Kliknutím na študenta otvoríte jeho detailnú kartu.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {(['A', 'B', 'C', 'D'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setSelectedBlock(b)}
                    className={`px-3 py-1.5 rounded-lg font-extrabold ${
                      selectedBlock === b ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Blok {b}
                  </button>
                ))}
                <span className="text-slate-300">|</span>
                {[1, 2, 3, 4, 5, 6].map((fl) => (
                  <button
                    key={fl}
                    type="button"
                    onClick={() => setSelectedFloor(fl)}
                    className={`px-2.5 py-1.5 rounded-lg font-bold ${
                      selectedFloor === fl ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {fl}. posch.
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {floorRoomNumbers.map((rNum) => {
                const occs = getRoomOccupants(selectedDormCode, selectedBlock, selectedFloor, rNum);
                return (
                  <div
                    key={rNum}
                    className={`p-3.5 rounded-xl border ${
                      occs.length > 0 ? 'bg-white border-blue-200 shadow-sm' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                      <span className="font-extrabold text-sm text-slate-900">
                        Blok {selectedBlock} • Izba č. {rNum} ({selectedFloor}p.)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          occs.length === 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : occs.length === 1
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {occs.length}/2 ubytovaní
                      </span>
                    </div>

                    {occs.length > 0 ? (
                      <div className="space-y-2">
                        {occs.map((st) => (
                          <div
                            key={st.id}
                            onClick={() => setInspectedResidentId(st.id)}
                            className="p-2 rounded-lg bg-slate-50 hover:bg-blue-50/70 border border-slate-200/80 text-xs space-y-1 cursor-pointer transition"
                          >
                            <div className="flex items-center justify-between font-bold text-slate-900">
                              <span className="text-blue-700 hover:underline">{st.name}</span>
                              <span className="font-mono text-[10px] text-slate-500">{st.personalNumber}</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${ORG_ROLE_LABELS[st.orgRole].badgeClass}`}>
                                {ORG_ROLE_LABELS[st.orgRole].label}
                              </span>
                              {st.disciplinaryStatus !== 'CLEAN' && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    DISCIPLINARY_LABELS[st.disciplinaryStatus].badgeClass
                                  }`}
                                >
                                  {DISCIPLINARY_LABELS[st.disciplinaryStatus].label}
                                </span>
                              )}
                              {st.fineEur > 0 && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">
                                  Pokuta: {st.fineEur} €
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-emerald-700 font-medium py-3 text-center">
                        Voľná izba — pripravená na ubytovanie
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Kompletný register 120 študentov v ŠD */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Register ubytovaných študentov ({filteredResidents.length} z {residents.length}) — Funkcie v ŠD, Napomenutia a Pokuty
                </h2>
                <p className="text-xs text-slate-500">
                  Prehľad všetkých {residents.length} ubytovaných študentov. Kliknite na „Detail študenta“ pre zobrazenie kompletnej karty alebo priamo upravte funkciu, napomenutie či pokutu.
                </p>
              </div>

              {/* Vyhľadávanie a filtre */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Hľadať meno, AIS číslo, izbu..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-56"
                  />
                </div>

                <select
                  value={blockFilter}
                  onChange={(e) => setBlockFilter(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-700 bg-white"
                >
                  <option value="ALL">Všetky bloky (A – D)</option>
                  <option value="A">Blok A</option>
                  <option value="B">Blok B</option>
                  <option value="C">Blok C</option>
                  <option value="D">Blok D</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setStaffFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  staffFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Všetci študenti ({residents.length})
              </button>
              <button
                type="button"
                onClick={() => setStaffFilter('STUD_RADA')}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  staffFilter === 'STUD_RADA' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
                }`}
              >
                Študentská rada ŠD ({residents.filter((r) => r.orgRole === 'STUD_RADA').length})
              </button>
              <button
                type="button"
                onClick={() => setStaffFilter('STUD_POLICIA')}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  staffFilter === 'STUD_POLICIA'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                }`}
              >
                Študentská polícia ŠD ({residents.filter((r) => r.orgRole === 'STUD_POLICIA').length})
              </button>
              <button
                type="button"
                onClick={() => setStaffFilter('PC_KLUB')}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  staffFilter === 'PC_KLUB'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                PC-Klub TUKE ({residents.filter((r) => r.orgRole === 'PC_KLUB').length})
              </button>
              <button
                type="button"
                onClick={() => setStaffFilter('PENALTIES')}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  staffFilter === 'PENALTIES' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
                }`}
              >
                S napomenutím alebo pokutou (
                {residents.filter((r) => r.disciplinaryStatus !== 'CLEAN' || r.fineEur > 0).length})
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-[620px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-slate-800 text-white font-bold">
                    <th className="py-2.5 px-3">Študent & Fakulta</th>
                    <th className="py-2.5 px-3">Blok / Poschodie / Izba</th>
                    <th className="py-2.5 px-3">Pôsobenie v ŠD (Rada / Polícia / PC-Klub)</th>
                    <th className="py-2.5 px-3">Disciplinárny stav</th>
                    <th className="py-2.5 px-3">Pokuty (€)</th>
                    <th className="py-2.5 px-3 text-right">Akcie Ubytovačky</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredResidents.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{st.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {st.personalNumber} • {st.faculty} ({st.studyYear}. r.)
                        </div>
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 font-bold text-xs">
                          {st.dormCode} • Blok {st.block} • {st.floor}. posch. • č. {st.room}
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <select
                          value={st.orgRole}
                          onChange={(e) => {
                            const newRole = e.target.value as DormResidentRecord['orgRole'];
                            setResidents((prev) =>
                              prev.map((item) => (item.id === st.id ? { ...item, orgRole: newRole } : item))
                            );
                            notify('success', `Zmenená funkcia študenta ${st.name} na: ${ORG_ROLE_LABELS[newRole].label}`);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${ORG_ROLE_LABELS[st.orgRole].badgeClass}`}
                        >
                          <option value="NONE">Bez funkcie (0 b.)</option>
                          <option value="STUD_RADA">Študentská rada ŠD (+30 b.)</option>
                          <option value="STUD_POLICIA">Študentská polícia ŠD (+30 b.)</option>
                          <option value="PC_KLUB">PC-Klub TUKE (+25 b.)</option>
                          <option value="BEST_IAESTE">BEST / IAESTE (+20 b.)</option>
                        </select>
                      </td>

                      <td className="py-2.5 px-3">
                        <select
                          value={st.disciplinaryStatus}
                          onChange={(e) => {
                            const newStatus = e.target.value as DormResidentRecord['disciplinaryStatus'];
                            setResidents((prev) =>
                              prev.map((item) =>
                                item.id === st.id ? { ...item, disciplinaryStatus: newStatus } : item
                              )
                            );
                            notify(
                              'success',
                              `Disciplinárny záznam študenta ${st.name}: ${DISCIPLINARY_LABELS[newStatus].label}`
                            );
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                            DISCIPLINARY_LABELS[st.disciplinaryStatus].badgeClass
                          }`}
                        >
                          <option value="CLEAN">Bez záznamu (0 b.)</option>
                          <option value="PRIPOMENUTIE">Pripomenutie ŠD (-15 b.)</option>
                          <option value="NAPOMENUTIE_DOGANA">Písomné napomenutie (-50 b.)</option>
                          <option value="PODMIENECNE_VYLUCENIE">Podmienečné vylúčenie (-100 b.)</option>
                        </select>
                        {st.fineReason && (
                          <div className="text-[10px] text-rose-600 mt-1 italic">{st.fineReason}</div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 font-extrabold whitespace-nowrap">
                        {st.fineEur > 0 ? (
                          <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                            {st.fineEur} EUR
                          </span>
                        ) : (
                          <span className="text-emerald-700 whitespace-nowrap">0 EUR</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setInspectedResidentId(st.id)}
                            className="px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" /> Detail študenta
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResidents((prev) =>
                                prev.map((item) =>
                                  item.id === st.id
                                    ? {
                                        ...item,
                                        fineEur: item.fineEur + 20,
                                        fineReason: 'Kontrola izby / porušenie Domového poriadku ŠD',
                                      }
                                    : item
                                )
                              );
                              notify('success', `Študentovi ${st.name} bola pridaná pokuta +20 EUR.`);
                            }}
                            className="px-2.5 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px]"
                          >
                            + Pokuta 20 €
                          </button>
                          {st.fineEur > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setResidents((prev) =>
                                  prev.map((item) =>
                                    item.id === st.id ? { ...item, fineEur: 0, fineReason: undefined } : item
                                  )
                                );
                                notify('success', `Pokuta študenta ${st.name} bola uhradená / zrušená.`);
                              }}
                              className="px-2.5 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-[11px]"
                            >
                              Zrušiť pokutu
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Schvaľovanie čakajúcich žiadostí z backendu */}
            {applications.length > 0 && (
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Elektronické žiadosti o ubytovanie v databáze ({applications.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {app.studentName} ({app.personalNumber}) — {app.dormitoryName}
                        </div>
                        <div className="text-slate-500">
                          Stav: <strong>{app.status}</strong> • Izba:{' '}
                          <strong>{app.assignedRoom || 'Nepridelená'}</strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleAssignRoomByStaff(
                            app.id,
                            `${selectedDormCode}, Blok ${selectedBlock}, izba č. ${selectedRoomNum}, ${selectedFloor}p.`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shrink-0"
                      >
                        Prideliť izbu {selectedBlock}/{selectedRoomNum}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 2. ANKETA (Študentské hodnotenie výučby)
// ==========================================
interface SurveyProps {
  user: SessionUser;
  courses: Course[];
  surveys: CourseSurvey[];
  onRefresh: () => void;
  notify: (type: 'success' | 'error', msg: string) => void;
}

export const SurveyModule: React.FC<SurveyProps> = ({ user, courses, surveys, onRefresh, notify }) => {
  const [courseId, setCourseId] = useState<number>(courses[0]?.id || 1);
  const [teachingQuality, setTeachingQuality] = useState(5);
  const [materialsQuality, setMaterialsQuality] = useState(5);
  const [difficultyLevel, setDifficultyLevel] = useState(3);
  const [comment, setComment] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/portal/surveys', {
        method: 'POST',
        body: JSON.stringify({
          studentId: user.studentId,
          courseId,
          teachingQuality,
          materialsQuality,
          difficultyLevel,
          comment,
          anonymous: true,
        }),
      });
      notify('success', 'Anonymné hodnotenie predmetu v Ankete TUKE bolo uložené.');
      setComment('');
      onRefresh();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-1">
          <MessageSquarePlus className="w-5 h-5 text-blue-600" />
          Anketa — Hodnotenie kvality výučby
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Spätná väzba študentov na prednášky, cvičenia a študijné materiály (1 = najslabšie, 5 = výborné).
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Hodnotený predmet</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-medium"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Výučba (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={teachingQuality}
                onChange={(e) => setTeachingQuality(Number(e.target.value))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Materiály (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={materialsQuality}
                onChange={(e) => setMaterialsQuality(Number(e.target.value))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Náročnosť (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={difficultyLevel}
                onChange={(e) => setDifficultyLevel(Number(e.target.value))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Slovné hodnotenie predmetu</label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Praktické zadania, aktuálne technológie, ústretové konzultácie..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm"
          >
            Odoslať anonymný hlas do Ankety
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Výsledky študentskej ankety ({surveys.length})</h3>
          <span className="text-xs text-slate-500">100% anonymné zobrazenie</span>
        </div>
        <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
          {surveys.map((s) => (
            <div key={s.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-xs mr-2">
                    {s.courseCode}
                  </span>
                  <span className="font-bold text-sm text-slate-900">{s.courseName}</span>
                </div>
                <div className="flex items-center gap-1 text-amber-500 font-bold text-xs">
                  {Array.from({ length: s.teachingQuality }).map((_, idx) => (
                    <Star key={idx} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                  <span className="text-slate-700 ml-1">{s.teachingQuality}/5</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                <span>Výučba: <strong>{s.teachingQuality}/5</strong></span>
                <span>Materiály: <strong>{s.materialsQuality}/5</strong></span>
                <span>Náročnosť: <strong>{s.difficultyLevel}/5</strong></span>
                <span>Autor: {s.studentLabel}</span>
              </div>
              {s.comment && (
                <p className="text-xs text-emerald-800 bg-emerald-50/80 border border-emerald-200/60 px-3 py-1.5 rounded-lg">
                  <strong>Komentár:</strong> {s.comment}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 3. E-SCHRÁNKA & FINANCIE (Štipendiá, Poplatky, Rozhodnutia)
// ==========================================
interface EschrankaProps {
  user: SessionUser;
  records: FinanceRecord[];
  studentRequests: StudentRequestItem[];
  onRefresh: () => void;
  notify: (type: 'success' | 'error', msg: string) => void;
}

export const EschrankaFinanceModule: React.FC<EschrankaProps> = ({
  user,
  records,
  studentRequests,
  onRefresh,
  notify,
}) => {
  const [selectedFeeForQr, setSelectedFeeForQr] = useState<FinanceRecord | null>(null);

  const fees = records.filter((r) => r.type === 'POPLATOK');
  const scholarships = records.filter((r) => r.type === 'STIPENDIUM');
  const decisions = records.filter((r) => r.type === 'ROZHODNUTIE');

  return (
    <div className="space-y-6">
      {selectedFeeForQr && (
        <PayBySquareModal
          record={selectedFeeForQr}
          onClose={() => setSelectedFeeForQr(null)}
          onPaidSuccess={onRefresh}
          notify={notify}
        />
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-1">
          <FileCheck2 className="w-5 h-5 text-blue-600" />
          Elektronická schránka študenta (E-schránka) — Úradné rozhodnutia
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Rozhodnutia dekana fakulty a rektora TUKE doručované do elektronickej schránky študenta.
        </p>

        <div className="space-y-3">
          {decisions.length === 0 ? (
            <div className="text-xs text-slate-400 py-4 text-center">
              V elektronickej schránke zatiaľ nie sú doručené žiadne úradné rozhodnutia.
            </div>
          ) : (
            decisions.map((d) => (
              <div key={d.id} className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                      {d.documentCode || 'ROZHODNUTIE'}
                    </span>
                    <span className="font-bold text-sm text-slate-900">{d.title}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{d.description}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0">
                  {d.status} (Právoplatné)
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600" />
            Predpisy poplatkov a školného (PAY by square / TatraPay)
          </h3>
          {fees.length === 0 ? (
            <div className="text-xs text-slate-400 py-4 text-center">
              Aktuálne nemáte žiadne evidované poplatky.
            </div>
          ) : (
            fees.map((f) => (
              <div key={f.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">{f.title}</span>
                  <span className="text-base font-extrabold text-slate-900">{Number(f.amountEur).toFixed(2)} EUR</span>
                </div>
                <p className="text-xs text-slate-600">{f.description}</p>
                <div className="text-[11px] font-mono text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                  <div>IBAN: <strong>{f.iban}</strong></div>
                  <div>Variabilný symbol (VS): <strong>{f.variableSymbol}</strong> • Splatnosť: {f.dueDate}</div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      f.status === 'UHRADENE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {f.status}
                  </span>
                  {f.status !== 'UHRADENE' ? (
                    <button
                      type="button"
                      onClick={() => setSelectedFeeForQr(f)}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm flex items-center gap-1.5 transition"
                    >
                      <QrCode className="w-3.5 h-3.5" /> Uhradiť cez QR / TatraPay
                    </button>
                  ) : (
                    <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Spárované v Štátnej pokladnici
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600" />
            Priznané štipendiá (Motivačné / Odborové / Sociálne)
          </h3>
          {scholarships.length === 0 ? (
            <div className="text-xs text-slate-400 py-4 text-center">
              V aktuálnom období zatiaľ nie sú vyplatené žiadne štipendiá.
            </div>
          ) : (
            scholarships.map((s) => (
              <div key={s.id} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">{s.title}</span>
                  <span className="text-base font-extrabold text-emerald-700">+ {Number(s.amountEur).toFixed(2)} EUR</span>
                </div>
                <p className="text-xs text-slate-600">{s.description}</p>
                <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                  <span>Číslo rozhodnutia: {s.documentCode || 'FEI-STIP-2026'}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">{s.status}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Elektronické žiadosti študenta na študijné oddelenie priamo v E-schránke */}
      <StudentRequestsModule
        user={user}
        requests={studentRequests}
        onRefresh={onRefresh}
        notify={notify}
      />
    </div>
  );
};

// ==========================================
// 4. TLAČOVÉ ZOSTAVY (Potvrdenia, Výpisy, Exporty)
// ==========================================
interface ReportsProps {
  user: SessionUser;
  sheets: EnrollmentSheet[];
  grades: Grade[];
  notify?: (type: 'success' | 'error', msg: string) => void;
}

export const ReportsModule: React.FC<ReportsProps> = ({ user, sheets, grades, notify }) => {
  return (
    <div className="space-y-6">
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-1">
          <Printer className="w-5 h-5 text-blue-600" />
          Tlačové zostavy a úradné potvrdenia (MAIS TUKE)
        </h2>
        <p className="text-xs text-slate-500 mb-6">
          Generovanie úradných dokumentov s elektronickou pečaťou TUKE, QR kódom overenia pravosti, výpisov známok a kalendárových exportov.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-slate-900">Výpis výsledkov štúdia (PDF)</h3>
              <p className="text-xs text-slate-500 mt-1">
                Oficiálny prehľad absolvovaných predmetov, získaných kreditov ECTS a váženého študijného priemeru.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadProtectedFile(`/api/grades/${user.studentId}/export-pdf`, 'vypis_znamok.pdf').catch((err) =>
                  notify?.('error', err.message)
                )
              }
              className="mt-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
            >
              <Download className="w-4 h-4" /> Stiahnuť PDF výpis známok
            </button>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-3">
                <Calendar className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm text-slate-900">Osobný rozvrh hodín (iCalendar .ics)</h3>
              <p className="text-xs text-slate-500 mt-1">
                Export rozvrhu hodín pre Google Calendar, Apple Calendar alebo Microsoft Outlook.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadProtectedFile(`/api/timetable/${user.studentId}/export`, 'rozvrh_tuke.ics').catch((err) =>
                  notify?.('error', err.message)
                )
              }
              className="mt-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
            >
              <Download className="w-4 h-4" /> Exportovať rozvrh (.ics)
            </button>
          </div>

          <div className="p-5 rounded-xl border border-emerald-200 bg-emerald-50/50 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
                <QrCode className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-slate-900">Potvrdenie o návšteve školy (QR + Pečiatka)</h3>
              <p className="text-xs text-slate-600 mt-1">
                Úradné potvrdenie A4 s QR verifikáciou pre dopravcov (ZSSK / MHD), poisťovne, políciu a zamestnávateľa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-sm"
            >
              <Printer className="w-4 h-4" /> Vytlačiť potvrdenie (A4 PDF)
            </button>
          </div>
        </div>
      </div>

      {/* Oficiálny hárok potvrdenia s QR kódom, okrúhlou pečiatkou a podpisom */}
      <OfficialStudyCertificate user={user} sheets={sheets} grades={grades} />
    </div>
  );
};
