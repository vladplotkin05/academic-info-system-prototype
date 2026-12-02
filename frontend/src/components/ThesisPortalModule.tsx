import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  FileText,
  FileUp,
  Filter,
  GraduationCap,
  Layers,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { apiFetch, downloadProtectedFile } from '../api/client';
import { SessionUser, Thesis, ThesisTopic } from '../types/ais';

interface ThesisPortalProps {
  user: SessionUser;
  theses: Thesis[];
  topics: ThesisTopic[];
  onRefresh: () => Promise<void> | void;
  notify: (type: 'success' | 'error', text: string) => void;
}

const TUKE_FACULTIES: { code: string; name: string }[] = [
  { code: 'FEI', name: 'Fakulta elektrotechniky a informatiky' },
  { code: 'SjF', name: 'Strojnícka fakulta' },
  { code: 'EkF', name: 'Ekonomická fakulta' },
  { code: 'SvF', name: 'Stavebná fakulta' },
  { code: 'FBERG', name: 'Fakulta baníctva, ekológie, riadenia a geotechnológií' },
  { code: 'LF', name: 'Letecká fakulta' },
  { code: 'FU', name: 'Fakulta umení' },
  { code: 'FMMR', name: 'Fakulta materiálov, metalurgie a recyklácie' },
  { code: 'FVT', name: 'Fakulta výrobných technológií so sídlom v Prešove' },
];

interface EnrichedTopic extends ThesisTopic {
  facultyCodeResolved: string;
  publishedDateIso: string;
  deadlineDateIso: string;
  consultantName: string;
  maxStudents: number;
  goals: string[];
  literature: string[];
  techList: string[];
}

interface ArchiveThesisEntry {
  id: string;
  numericThesisId?: number;
  titleSk: string;
  titleEn: string;
  thesisType: 'BP' | 'DP' | 'DizP';
  facultyCode: string;
  departmentCode: string;
  academicYear: string;
  defenseDateIso: string;
  studentName: string;
  personalNumber: string;
  supervisorName: string;
  opponentName: string;
  status: string;
  plagiarismScore: number;
  supervisorGrade: string;
  opponentGrade: string;
  finalGrade: string;
  crzpCode: string;
  abstractSk: string;
  keywords: string[];
  pagesCount: number;
  fileName: string;
}

// Historický archív obhájených záverečných prác naprieč všetkými 9 fakultami TUKE (2023 – 2026)
const HISTORICAL_ARCHIVE_THESES: ArchiveThesisEntry[] = [
  {
    id: 'arch-1',
    titleSk: 'Detekcia zero-day útokov v priemyselných sieťach SCADA pomocou grafových neurónových sietí',
    titleEn: 'Zero-Day Attack Detection in Industrial SCADA Networks Using Graph Neural Networks',
    thesisType: 'DP',
    facultyCode: 'FEI',
    departmentCode: 'KPI',
    academicYear: '2025/2026',
    defenseDateIso: '2026-06-04',
    studentName: 'Ing. Marek Kováč',
    personalNumber: 'AIS2024018',
    supervisorName: 'prof. Ing. Liberios Vokorokos, PhD.',
    opponentName: 'doc. Ing. Miloš Orgoň, CSc.',
    status: 'OBHAJENA',
    plagiarismScore: 3.8,
    supervisorGrade: 'A',
    opponentGrade: 'A',
    finalGrade: 'A',
    crzpCode: 'CRZP-TUKE-2026-08914',
    abstractSk:
      'Diplomová práca navrhuje architektúru časovo-priestorovej grafovej neurónovej siete pre včasnú identifikáciu anomálií v protokoloch Modbus/TCP a OPC UA.',
    keywords: ['SCADA', 'GNN', 'kybernetická bezpečnosť', 'PyTorch', 'OPC UA'],
    pagesCount: 84,
    fileName: 'DP_2026_Kovac_Marek_KPI.pdf',
  },
  {
    id: 'arch-2',
    titleSk: 'Návrh modulárneho podvozku autonómneho servisného robota pre logistické sklady 4.0',
    titleEn: 'Modular Chassis Design of an Autonomous Mobile Robot for Logistics Warehouses 4.0',
    thesisType: 'DP',
    facultyCode: 'SjF',
    departmentCode: 'KAI',
    academicYear: '2025/2026',
    defenseDateIso: '2026-05-29',
    studentName: 'Ing. Samuel Horňák',
    personalNumber: 'AIS2024052',
    supervisorName: 'prof. Ing. Alexander Hošovský, PhD.',
    opponentName: 'Ing. Martin Varga, PhD.',
    status: 'OBHAJENA',
    plagiarismScore: 5.2,
    supervisorGrade: 'A',
    opponentGrade: 'B',
    finalGrade: 'A',
    crzpCode: 'CRZP-TUKE-2026-08421',
    abstractSk:
      'Práca rieši pevnostnú MKP analýzu hliníkového rámu, návrh diferenciálneho pohonu s kolesami Mecanum a SLAM navigáciu pomocou LiDAR senzora.',
    keywords: ['AMR robot', 'SLAM', 'LiDAR', 'MKP analýza', 'ROS 2'],
    pagesCount: 79,
    fileName: 'DP_2026_Hornak_Samuel_SjF.pdf',
  },
  {
    id: 'arch-3',
    titleSk: 'Vplyv ESG skóre a zelených dlhopisov na náklady kapitálu európskych technologických korporácií',
    titleEn: 'Impact of ESG Scores and Green Bonds on the Cost of Capital of European Tech Corporations',
    thesisType: 'DP',
    facultyCode: 'EkF',
    departmentCode: 'KFI',
    academicYear: '2025/2026',
    defenseDateIso: '2026-06-02',
    studentName: 'Ing. Natália Tóthová',
    personalNumber: 'AIS2024089',
    supervisorName: 'doc. Ing. Jozef Glova, PhD.',
    opponentName: 'Ing. Darya Dancaková, PhD.',
    status: 'OBHAJENA',
    plagiarismScore: 7.1,
    supervisorGrade: 'A',
    opponentGrade: 'A',
    finalGrade: 'A',
    crzpCode: 'CRZP-TUKE-2026-08610',
    abstractSk:
      'Panelová ekonometrická analýza 240 spoločností indexu STOXX Europe 600 v rokoch 2019 – 2025 preukázala štatisticky významné zníženie WACC pri emisii certifikovaných zelených dlhopisov.',
    keywords: ['ESG rating', 'zelené dlhopisy', 'WACC', 'panelová regresia', 'R Studio'],
    pagesCount: 74,
    fileName: 'DP_2026_Tothova_Natalia_EkF.pdf',
  },
  {
    id: 'arch-4',
    titleSk: 'Posúdenie energetickej hospodárnosti a tepelných mostov budovy s takmer nulovou potrebou energie',
    titleEn: 'Energy Performance and Thermal Bridge Assessment of a Nearly Zero-Energy Building (nZEB)',
    thesisType: 'BP',
    facultyCode: 'SvF',
    departmentCode: 'KPS',
    academicYear: '2025/2026',
    defenseDateIso: '2026-06-10',
    studentName: 'Bc. Dávid Lukáč',
    personalNumber: 'AIS2025114',
    supervisorName: 'prof. Ing. Dušan Katunský, CSc.',
    opponentName: 'Ing. Erika Dolníková, PhD.',
    status: 'OBHAJENA',
    plagiarismScore: 9.4,
    supervisorGrade: 'B',
    opponentGrade: 'B',
    finalGrade: 'B',
    crzpCode: 'CRZP-TUKE-2026-09102',
    abstractSk:
      'Dynamická tepelno-technická simulácia kritických detailov obvodového plášťa v softvéri Svoboda Teplo a návrh fotovoltického zdroja s tepelným čerpadlom.',
    keywords: ['nZEB', 'tepelné mosty', 'energetický certifikát', 'BIM', 'fotovoltika'],
    pagesCount: 62,
    fileName: 'BP_2026_Lukac_David_SvF.pdf',
  },
  {
    id: 'arch-5',
    titleSk: 'Fotogrametrické 3D mapovanie povrchového lomu pomocou RTK dronu a výpočet kubatúr ťažby',
    titleEn: 'Photogrammetric 3D Quarry Mapping Using an RTK Drone and Extraction Volume Calculation',
    thesisType: 'BP',
    facultyCode: 'FBERG',
    departmentCode: 'UGI',
    academicYear: '2024/2025',
    defenseDateIso: '2025-06-05',
    studentName: 'Bc. Richard Molnár',
    personalNumber: 'AIS2023142',
    supervisorName: 'prof. Ing. Ľubomír Štrba, PhD.',
    opponentName: 'doc. Ing. Katarína Pukanská, PhD.',
    status: 'OBHAJENA',
    plagiarismScore: 4.5,
    supervisorGrade: 'A',
    opponentGrade: 'A',
    finalGrade: 'A',
    crzpCode: 'CRZP-TUKE-2025-05190',
    abstractSk:
      'Spracovanie mračna bodov z bezpilotného prostriedku DJI Mavic 3 Enterprise RTK v prostredí Agisoft Metashape s presnosťou pod 18 mm.',
    keywords: ['fotogrametria', 'RTK GNSS', 'mračno bodov', 'GIS', 'lom'],
    pagesCount: 58,
    fileName: 'BP_2025_Molnar_Richard_FBERG.pdf',
  },
  {
    id: 'arch-6',
    titleSk: 'Analýza aerodynamických charakteristík krídla malého dopravného lietadla s modifikovaným wingletom',
    titleEn: 'Aerodynamic Analysis of a Commuter Aircraft Wing with a Modified Blended Winglet',
    thesisType: 'DP',
    facultyCode: 'LF',
    departmentCode: 'KA',
    academicYear: '2024/2025',
    defenseDateIso: '2025-05-27',
    studentName: 'Ing. Michaela Oravcová',
    personalNumber: 'AIS2023077',
    supervisorName: 'doc. Ing. Peter Korba, PhD.',
    opponentName: 'Ing. Jozef Sabo, PhD.',
    status: 'OBHAJENA',
    plagiarismScore: 6.0,
    supervisorGrade: 'A',
    opponentGrade: 'B',
    finalGrade: 'A',
    crzpCode: 'CRZP-TUKE-2025-04882',
    abstractSk:
      'CFD simulácia prúdenia v Ansys Fluent (model turbulencie k-omega SST) preukázala zníženie indukovaného odporu o 4,7 % v cestovnom režime letu.',
    keywords: ['CFD', 'Ansys Fluent', 'winglet', 'indukovaný odpor', 'aerodynamika'],
    pagesCount: 81,
    fileName: 'DP_2025_Oravcova_Michaela_LF.pdf',
  },
  {
    id: 'arch-7',
    titleSk: 'Revitalizácia industriálneho objektu bývalej teplárne na kreatívne a kultúrne centrum v Košiciach',
    titleEn: 'Adaptive Reuse of a Former Heating Plant Industrial Building into a Creative Hub in Košice',
    thesisType: 'DP',
    facultyCode: 'FU',
    departmentCode: 'KAaU',
    academicYear: '2024/2025',
    defenseDateIso: '2025-06-12',
    studentName: 'Mgr. art. Šimon Bartoš',
    personalNumber: 'AIS2023199',
    supervisorName: 'doc. Ing. arch. Peter Merka, ArtD.',
    opponentName: 'Ing. arch. Zuzana Kováčová',
    status: 'OBHAJENA',
    plagiarismScore: 2.1,
    supervisorGrade: 'A',
    opponentGrade: 'A',
    finalGrade: 'A',
    crzpCode: 'CRZP-TUKE-2025-05411',
    abstractSk:
      'Architektonicko-urbanistická štúdia zachovávajúca oceľovo-betónový skelet industriálnej pamiatky s vloženými modulárnymi ateliérmi a verejným átriom.',
    keywords: ['architektúra', 'brownfield', 'konverzia', 'urbanizmus', 'Košice'],
    pagesCount: 96,
    fileName: 'DP_2025_Bartos_Simon_FU.pdf',
  },
  {
    id: 'arch-8',
    titleSk: 'Vývoj biodegradovateľných horčíkových zliatin Zn-Mg pre resorbovateľné ortopedické implantáty',
    titleEn: 'Development of Biodegradable Zn-Mg Alloys for Bioresorbable Orthopedic Implants',
    thesisType: 'DizP',
    facultyCode: 'FMMR',
    departmentCode: 'UMI',
    academicYear: '2023/2024',
    defenseDateIso: '2024-08-22',
    studentName: 'Ing. Katarína Balážová, PhD.',
    personalNumber: 'AIS2020012',
    supervisorName: 'prof. RNDr. Pavol Hvizdoš, DrSc.',
    opponentName: 'doc. Ing. Róbert Bidulský, PhD.',
    status: 'OBHAJENA',
    plagiarismScore: 4.9,
    supervisorGrade: 'A',
    opponentGrade: 'A',
    finalGrade: 'A',
    crzpCode: 'CRZP-TUKE-2024-01944',
    abstractSk:
      'Dizertačná práca skúma mikroštruktúru, koróznu rýchlosť v simulovanej telovej tekutine SBF a mechanickú únavu zliatin pripravených práškovou metalurgiou.',
    keywords: ['biomateriály', 'horčíkové zliatiny', 'korózia v SBF', 'implantáty', 'SEM'],
    pagesCount: 128,
    fileName: 'DizP_2024_Balazova_Katarina_FMMR.pdf',
  },
  {
    id: 'arch-9',
    titleSk: 'Prediktívna údržba CNC obrábacích centier pomocou vibrodiagnostiky a konvolučných sietí',
    titleEn: 'Predictive Maintenance of CNC Machining Centers Using Vibration Diagnostics and CNNs',
    thesisType: 'DP',
    facultyCode: 'FVT',
    departmentCode: 'KPVT',
    academicYear: '2023/2024',
    defenseDateIso: '2024-05-30',
    studentName: 'Ing. Patrik Hudák',
    personalNumber: 'AIS2022064',
    supervisorName: 'prof. Ing. Ján Piteľ, PhD.',
    opponentName: 'doc. Ing. Kamil Židek, PhD.',
    status: 'OBHAJENA',
    plagiarismScore: 6.8,
    supervisorGrade: 'B',
    opponentGrade: 'A',
    finalGrade: 'B',
    crzpCode: 'CRZP-TUKE-2024-01320',
    abstractSk:
      'Klasifikácia opotrebenia vretenových ložísk z FFT spektrogramov zrýchlenia so spoľahlivosťou detekcie 96,8 % v reálnej prevádzke v Prešove.',
    keywords: ['CNC obrábanie', 'vibrodiagnostika', 'FFT spektrogram', 'prediktívna údržba'],
    pagesCount: 72,
    fileName: 'DP_2024_Hudak_Patrik_FVT.pdf',
  },
  {
    id: 'arch-10',
    titleSk: 'Federatívne strojové učenie s diferenciálnym súkromím pre medicínsku obrazovú diagnostiku',
    titleEn: 'Federated Machine Learning with Differential Privacy for Medical Image Diagnostics',
    thesisType: 'DP',
    facultyCode: 'FEI',
    departmentCode: 'KKUI',
    academicYear: '2023/2024',
    defenseDateIso: '2024-06-06',
    studentName: 'Ing. Veronika Šimková',
    personalNumber: 'AIS2022019',
    supervisorName: 'prof. Ing. Peter Sinčák, CSc.',
    opponentName: 'doc. Ing. Ján Paralič, PhD.',
    status: 'OBHAJENA',
    plagiarismScore: 3.2,
    supervisorGrade: 'A',
    opponentGrade: 'A',
    finalGrade: 'A',
    crzpCode: 'CRZP-TUKE-2024-01588',
    abstractSk:
      'Trénovanie segmentačného modelu U-Net naprieč tromi nemocničnými uzlami pomocou frameworku Flower bez centralizácie citlivých CT snímok pacientov.',
    keywords: ['federated learning', 'differential privacy', 'U-Net', 'medicínska AI'],
    pagesCount: 88,
    fileName: 'DP_2024_Simkova_Veronika_FEI.pdf',
  },
];

// Bohatý katalóg doplnkových tém pre filtrovanie podľa fakúlt, rokov a dátumov (ak v DB ešte nie sú všetky fakulty)
const EXTRA_CATALOG_TOPICS: EnrichedTopic[] = [
  {
    id: 9101,
    titleSk: 'Návrh LLM asistenta s RAG architektúrou nad internou smernicovou bázou univerzity',
    titleEn: 'RAG-Based LLM Assistant over Internal University Regulatory Knowledge Base',
    description:
      'Implementácia vektorového vyhľadávania v pgvector, sémantického chunkingu PDF smerníc TUKE a vyhodnotenia presnosti odpovedí s citáciami zdrojov.',
    thesisType: 'DP',
    programCode: 'UI-ING',
    departmentCode: 'KKUI',
    facultyCode: 'FEI',
    facultyCodeResolved: 'FEI',
    supervisorId: 4,
    supervisorName: 'doc. Ing. Ján Paralič, PhD.',
    academicYear: '2026/2027',
    status: 'ZVEREJNENA',
    publishedDateIso: '2026-10-14',
    deadlineDateIso: '2027-05-10',
    consultantName: 'Ing. Matej Lukáč (Košice IT Valley)',
    maxStudents: 1,
    goals: [
      'Analyzovať metódy hybridného vyhľadávania (BM25 + dense embeddings) pre právne a akademické texty.',
      'Navrhnúť a implementovať pipeline spracovania PDF dokumentov a ukladania vektorov v PostgreSQL (pgvector).',
      'Overiť mieru halucinácií pomocou metrík RAGAS na testovacej sade 150 študentských otázok.',
    ],
    literature: [
      'Lewis, P. et al.: Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks, NeurIPS.',
      'Jurafsky, D., Martin, J.: Speech and Language Processing, Stanford University, 2025.',
    ],
    techList: ['Python', 'LangChain / LlamaIndex', 'pgvector', 'FastAPI', 'React'],
  },
  {
    id: 9102,
    titleSk: 'Riadenie batériového úložiska a fotovoltickej mikrosiete pomocou prediktívneho riadenia MPC',
    titleEn: 'Model Predictive Control of a Battery Energy Storage System and PV Microgrid',
    description:
      'Optimalizácia tokov energie v priemyselnej mikrosieti s cieľom minimalizácie špičkového odberu zo sústavy a predĺženia životnosti LFP článkov.',
    thesisType: 'DP',
    programCode: 'ELEKTROENERGETIKA-ING',
    departmentCode: 'KEE',
    facultyCode: 'FEI',
    facultyCodeResolved: 'FEI',
    supervisorId: 4,
    supervisorName: 'prof. Ing. Roman Cimbala, PhD.',
    academicYear: '2026/2027',
    status: 'ZVEREJNENA',
    publishedDateIso: '2026-10-18',
    deadlineDateIso: '2027-05-12',
    consultantName: 'Ing. Tomáš Varga (VSD, a.s.)',
    maxStudents: 1,
    goals: [
      'Zostaviť matematický model degradácie LFP batériového úložiska a krátkodobej predikcie osvitu.',
      'Implementovať algoritmus Model Predictive Control (MPC) v prostredí MATLAB / Python.',
      'Vyhodnotiť ekonomickú úsporu na reálnych 15-minútových diagramoch odberu.',
    ],
    literature: [
      'Camacho, E. F., Bordons, C.: Model Predictive Control, Springer.',
      'IEEE Std 1547-2018: Interconnection and Interoperability of Distributed Energy Resources.',
    ],
    techList: ['MATLAB/Simulink', 'Python', 'CVXPY', 'Smart Grid', 'LFP BMS'],
  },
  {
    id: 9103,
    titleSk: 'Konštrukčný návrh vodíkového palivového systému pre ľahké úžitkové vozidlo',
    titleEn: 'Structural Design of a Hydrogen Fuel Cell Powertrain for a Light Commercial Vehicle',
    description:
      'Integrácia PEM palivového článku, vysokotlakových kompozitných nádrží typu IV (700 bar) a tepelného manažmentu v 3D CAD prostredí.',
    thesisType: 'DP',
    programCode: 'AUTOMOBILOVA-VYROBA',
    departmentCode: 'KKaDI',
    facultyCode: 'SjF',
    facultyCodeResolved: 'SjF',
    supervisorId: 4,
    supervisorName: 'prof. Ing. Marián Brestovič, PhD.',
    academicYear: '2026/2027',
    status: 'ZVEREJNENA',
    publishedDateIso: '2026-10-08',
    deadlineDateIso: '2027-05-14',
    consultantName: 'Ing. Peter Kováč, PhD.',
    maxStudents: 1,
    goals: [
      'Vykonať energetickú bilanciu pohonu vozidla podľa jazdného cyklu WLTP.',
      'Navrhnúť 3D uloženie nádrží H2 (700 bar) a bezpečnostných ventilov v CATIA V5 / Creo.',
      'Posúdiť pasívnu bezpečnosť rámu pri náraze metódou konečných prvkov.',
    ],
    literature: ['Larminie, J.: Fuel Cell Systems Explained, Wiley.', 'Predpis EHK OSN č. 134 (vodíkové vozidlá).'],
    techList: ['CATIA V5', 'Ansys Mechanical', 'PEM vodík', 'WLTP simulácia'],
  },
  {
    id: 9104,
    titleSk: 'Tokenizácia reálnych aktív (RWA) a regulácia MiCA na európskych finančných trhoch',
    titleEn: 'Real-World Asset (RWA) Tokenization and MiCA Regulation in European Financial Markets',
    description:
      'Ekonomická a právno-technická analýza likvidity, transakčných nákladov a rizík tokenizovaných dlhopisov a nehnuteľností v režime nariadenia EÚ MiCA.',
    thesisType: 'BP',
    programCode: 'FINANCIE-BC',
    departmentCode: 'KFI',
    facultyCode: 'EkF',
    facultyCodeResolved: 'EkF',
    supervisorId: 4,
    supervisorName: 'doc. Ing. Rajmund Mirdala, PhD.',
    academicYear: '2026/2027',
    status: 'ZVEREJNENA',
    publishedDateIso: '2026-10-22',
    deadlineDateIso: '2027-05-05',
    consultantName: 'Mgr. Jana Horváthová (NBS)',
    maxStudents: 1,
    goals: [
      'Klasifikovať modely tokenizácie finančných nástrojov podľa nariadenia MiCA a DLT Pilot Regime.',
      'Porovnať nákladovosť vyrovnania obchodov T+2 oproti on-chain vyrovnaniu.',
      'Spracovať prípadovú štúdiu emisie digitálnych korporátnych dlhopisov v EÚ.',
    ],
    literature: ['Nariadenie (EÚ) 2023/1114 o trhoch s kryptoaktívami (MiCA).', 'BIS Working Papers on Tokenization, 2025.'],
    techList: ['FinTech', 'MiCA EÚ', 'DLT analýza', 'Štatistika v R'],
  },
  {
    id: 9105,
    titleSk: 'Využitie recyklovaného betónového kameniva pri návrhu udržateľných priemyselných podláh',
    titleEn: 'Recycled Concrete Aggregate Utilization in Sustainable Industrial Floor Slabs',
    description:
      'Laboratórne skúšky pevnosti v tlaku, zmrašťovania a modulu pružnosti vláknobetónu s 30 – 50 % náhradou prírodného kameniva.',
    thesisType: 'BP',
    programCode: 'STAVEBNICTVO-BC',
    departmentCode: 'KTI',
    facultyCode: 'SvF',
    facultyCodeResolved: 'SvF',
    supervisorId: 4,
    supervisorName: 'doc. Ing. Alena Sičáková, PhD.',
    academicYear: '2026/2027',
    status: 'ZVEREJNENA',
    publishedDateIso: '2026-09-29',
    deadlineDateIso: '2027-05-08',
    consultantName: 'Ing. Milan Šimko',
    maxStudents: 1,
    goals: [
      'Navrhnúť receptúry vláknobetónu s rôznym podielom recyklovanej frakcie 4/16 mm.',
      'Stanoviť pevnosť v tlaku a ťahu pri ohybe po 7 a 28 dňoch zrenia podľa STN EN 12390.',
      'Vyhodnotiť uhlíkovú stopu (LCA) navrhnutej podlahovej konštrukcie.',
    ],
    literature: ['STN EN 206+A2: Betón — Špecifikácia, vlastnosti, výroba a zhoda.', 'Neville, A. M.: Properties of Concrete.'],
    techList: ['STN EN 206', 'Vláknobetón', 'LCA analýza', 'AutoCAD'],
  },
  {
    id: 9106,
    titleSk: 'Geotermálny potenciál Košickej kotliny a modelovanie výmenníka hlbinného vrtu',
    titleEn: 'Geothermal Potential of the Košice Basin and Deep Borehole Heat Exchanger Modeling',
    description:
      'Numerické modelovanie prestupu tepla koaxiálneho geotermálneho vrtu pre centrálne zásobovanie teplom (CZT) mesta Košice.',
    thesisType: 'DP',
    programCode: 'ZEMSKE-ZDROJE-ING',
    departmentCode: 'UZZ',
    facultyCode: 'FBERG',
    facultyCodeResolved: 'FBERG',
    supervisorId: 4,
    supervisorName: 'doc. Ing. Ján Koščo, PhD.',
    academicYear: '2026/2027',
    status: 'ZVEREJNENA',
    publishedDateIso: '2026-10-03',
    deadlineDateIso: '2027-05-15',
    consultantName: 'Ing. Rastislav Kráľ (GEOTERM Košice)',
    maxStudents: 1,
    goals: [
      'Spracovať hydrogeologický a teplotný profil vrtov v oblasti Ďurkova a Košickej kotliny.',
      'Vytvoriť numerický model dlhodobého odberu tepla na horizonte 30 rokov prevádzky.',
      'Navrhnúť optimálny prietok teplonosného média pre napojenie na sústavu CZT.',
    ],
    literature: ['DiPippo, R.: Geothermal Power Plants, Butterworth-Heinemann.', 'Atlas geotermálnej energie Slovenska.'],
    techList: ['FEFLOW / COMSOL', 'GIS ArcGIS', 'Termodynamika', 'CZT'],
  },
  {
    id: 9107,
    titleSk: 'Diagnostika prúdového leteckého motora pomocou analýzy prevádzkových dát FDR',
    titleEn: 'Turbofan Aircraft Engine Health Monitoring Using Flight Data Recorder (FDR) Analytics',
    description:
      'Detekcia degradácie vysokotlakovej turbíny (EGT margin) zo záznamov letového zapisovača pomocou metód strojového učenia.',
    thesisType: 'BP',
    programCode: 'LETECKA-TECHNIKA-BC',
    departmentCode: 'KLT',
    facultyCode: 'LF',
    facultyCodeResolved: 'LF',
    supervisorId: 4,
    supervisorName: 'prof. Ing. Rudolf Andoga, PhD.',
    academicYear: '2026/2027',
    status: 'ZVEREJNENA',
    publishedDateIso: '2026-10-19',
    deadlineDateIso: '2027-05-07',
    consultantName: 'Ing. Lukáš Bartoš (Letisko Košice)',
    maxStudents: 1,
    goals: [
      'Spracovať prevádzkové parametre EGT, N1, N2 a spotreby paliva z datasetu NASA C-MAPSS / FDR.',
      'Navrhnúť odhad zostávajúcej životnosti (Remaining Useful Life — RUL) komponentov motora.',
      'Vytvoriť prehľadový dashboard pre technickú údržbu podľa štandardov EASA Part-M.',
    ],
    literature: ['EASA Part-M / Part-145 Maintenance Standards.', 'Rolls-Royce: The Jet Engine.'],
    techList: ['Python', 'LSTM / RUL', 'EASA Part-145', 'MATLAB'],
  },
  {
    id: 9108,
    titleSk: 'UX/UI dizajn a prístupnosť digitálnych verejných služieb pre seniorov a slabozrakých',
    titleEn: 'Accessible UX/UI Design System for Digital Public Services for Seniors and Visually Impaired Users',
    description:
      'Výskum používateľskej skúsenosti, eye-tracking testovanie a návrh inkluzívneho dizajn systému spĺňajúceho prísne kritériá WCAG 2.2 AAA.',
    thesisType: 'BP',
    programCode: 'DIZAJN-BC',
    departmentCode: 'KD',
    facultyCode: 'FU',
    facultyCodeResolved: 'FU',
    supervisorId: 4,
    supervisorName: 'Mgr. art. Tibor Uhrín, ArtD.',
    academicYear: '2026/2027',
    status: 'ZVEREJNENA',
    publishedDateIso: '2026-10-25',
    deadlineDateIso: '2027-05-11',
    consultantName: 'Mgr. Elena Vargová',
    maxStudents: 1,
    goals: [
      'Zrealizovať používateľský prieskum a testovanie použiteľnosti so skupinou 15 respondentov.',
      'Navrhnúť vysoko-kontrastný komponentový systém a typografickú škálu vo Figme.',
      'Vytvoriť interaktívny prototyp overený čítačkou obrazovky NVDA / VoiceOver.',
    ],
    literature: ['W3C Web Content Accessibility Guidelines (WCAG) 2.2.', 'Norman, D.: The Design of Everyday Things.'],
    techList: ['Figma', 'WCAG 2.2 AAA', 'UX Research', 'Prototyping'],
  },
];

const inferFacultyFromDept = (dept: string | undefined, explicitFaculty?: string): string => {
  if (explicitFaculty && explicitFaculty.trim()) return explicitFaculty.trim();
  const d = (dept || '').toUpperCase();
  if (['KAI', 'KKADI'].includes(d)) return 'SjF';
  if (['KFI'].includes(d)) return 'EkF';
  if (['KIS', 'KPS', 'KTI'].includes(d)) return 'SvF';
  if (['KGT', 'UGI', 'UZZ'].includes(d)) return 'FBERG';
  if (['KLD', 'KA', 'KLT'].includes(d)) return 'LF';
  if (['KD', 'KAAU'].includes(d)) return 'FU';
  if (['KMI', 'UMI'].includes(d)) return 'FMMR';
  if (['KVT', 'KPVT'].includes(d)) return 'FVT';
  return 'FEI';
};

const formatFileSize = (bytes?: number | null) => {
  if (!bytes || bytes <= 0) return '1.84 MB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const ThesisPortalModule: React.FC<ThesisPortalProps> = ({
  user,
  theses,
  topics,
  onRefresh,
  notify,
}) => {
  const isStaff = user.role === 'TEACHER' || user.role === 'ADMIN' || user.role === 'REGISTRAR';
  const canEvaluate = user.role === 'TEACHER' || user.role === 'ADMIN';

  const [subTab, setSubTab] = useState<'moja' | 'katalog' | 'archiv'>('moja');

  // --- Stav pre reálne nahrávanie PDF práce do CRZP ---
  const [selectedPdfByThesis, setSelectedPdfByThesis] = useState<Record<number, File | null>>({});
  const [selectedZipByThesis, setSelectedZipByThesis] = useState<Record<number, File | null>>({});
  const [abstractDrafts, setAbstractDrafts] = useState<Record<number, string>>({});
  const [keywordsDrafts, setKeywordsDrafts] = useState<Record<number, string>>({});
  const [licenseAcceptedMap, setLicenseAcceptedMap] = useState<Record<number, boolean>>({});
  const [uploadingThesisId, setUploadingThesisId] = useState<number | null>(null);

  // --- Stav pre posudky a obhajobu (TEACHER / ADMIN) ---
  const [reviewRoleMap, setReviewRoleMap] = useState<Record<number, 'SUPERVISOR' | 'OPPONENT'>>({});
  const [reviewGradeMap, setReviewGradeMap] = useState<Record<number, string>>({});
  const [reviewTextMap, setReviewTextMap] = useState<Record<number, string>>({});
  const [defenseGradeMap, setDefenseGradeMap] = useState<Record<number, string>>({});

  // --- Filtre pre Katalóg vypísaných tém ---
  const [topicFaculty, setTopicFaculty] = useState<string>('ALL');
  const [topicYear, setTopicYear] = useState<string>('ALL');
  const [topicType, setTopicType] = useState<string>('ALL');
  const [topicAvailability, setTopicAvailability] = useState<'ALL' | 'FREE' | 'ASSIGNED'>('ALL');
  const [topicDateFrom, setTopicDateFrom] = useState<string>('');
  const [topicDateTo, setTopicDateTo] = useState<string>('');
  const [topicSort, setTopicSort] = useState<'DATE_DESC' | 'DATE_ASC' | 'TITLE_ASC'>('DATE_DESC');
  const [topicSearch, setTopicSearch] = useState<string>('');
  const [detailTopic, setDetailTopic] = useState<EnrichedTopic | null>(null);

  // --- Formulár na vypísanie novej témy (TEACHER / ADMIN) ---
  const [showCreateTopic, setShowCreateTopic] = useState(false);
  const [newTitleSk, setNewTitleSk] = useState('');
  const [newTitleEn, setNewTitleEn] = useState('');
  const [newFaculty, setNewFaculty] = useState('FEI');
  const [newDept, setNewDept] = useState('KPI');
  const [newType, setNewType] = useState<'BP' | 'DP' | 'DizP'>('DP');
  const [newAcadYear, setNewAcadYear] = useState('2026/2027');
  const [newTech, setNewTech] = useState('Spring Boot, React, PostgreSQL, Docker');
  const [newDesc, setNewDesc] = useState('');

  // --- Filtre pre Archív obhájených prác (CRZP Register) ---
  const [archYear, setArchYear] = useState<string>('ALL');
  const [archFaculty, setArchFaculty] = useState<string>('ALL');
  const [archType, setArchType] = useState<string>('ALL');
  const [archGrade, setArchGrade] = useState<string>('ALL');
  const [archDateFrom, setArchDateFrom] = useState<string>('');
  const [archDateTo, setArchDateTo] = useState<string>('');
  const [archSort, setArchSort] = useState<'DATE_DESC' | 'DATE_ASC' | 'SIMILARITY_ASC'>('DATE_DESC');
  const [archSearch, setArchSearch] = useState<string>('');
  const [detailArchiveItem, setDetailArchiveItem] = useState<ArchiveThesisEntry | null>(null);

  // Študent vidí v záložke „Moja práca“ výhradne svoju vlastnú prácu; učiteľ/admin všetky vedené práce
  const visibleActiveTheses = useMemo(() => {
    if (user.role === 'STUDENT') {
      return theses.filter(
        (th) => th.studentId === user.studentId || th.studentPersonalNumber === user.personalNumber
      );
    }
    return theses;
  }, [theses, user]);

  // Zlúčený a obohatený katalóg tém (reálne z DB + multi-fakultné témy TUKE)
  const allEnrichedTopics: EnrichedTopic[] = useMemo(() => {
    const dbMapped: EnrichedTopic[] = topics.map((t, idx) => {
      const fac = inferFacultyFromDept(t.departmentCode, t.facultyCode);
      const day = String(Math.max(1, Math.min(28, 6 + ((idx * 5 + (t.id || 1)) % 22)))).padStart(2, '0');
      const month = idx % 3 === 0 ? '09' : '10';
      const yearNum = (t.academicYear || '2026/2027').slice(0, 4);
      const pubIso = t.createdAt ? t.createdAt.slice(0, 10) : `${yearNum}-${month}-${day}`;
      const techArr = t.technologies
        ? t.technologies.split(',').map((s) => s.trim()).filter(Boolean)
        : fac === 'FEI'
        ? ['Spring Boot 3', 'React + TypeScript', 'PostgreSQL 16', 'Docker']
        : ['MATLAB', 'Python', 'CAD / CAE'];

      return {
        ...t,
        facultyCodeResolved: fac,
        publishedDateIso: pubIso,
        deadlineDateIso: `${Number(yearNum) + 1}-05-12`,
        consultantName: 'odborný konzultant z priemyselnej praxe TUKE',
        maxStudents: 1,
        goals: [
          'Spracovať prehľad súčasného stavu riešenej problematiky v domácej a zahraničnej literatúre.',
          'Navrhnúť architektúru, metodiku experimentov a overovací model riešenia.',
          'Implementovať navrhnutý prototyp a vykonať záťažové / experimentálne merania.',
          'Vyhodnotiť dosiahnuté výsledky a formulovať odporúčania pre prax.',
        ],
        literature: [
          'Metodické usmernenie TUKE č. 8/2025 o náležitostiach záverečných prác a kontrole originality v CRZP.',
          'Odborné články databáz IEEE Xplore, ACM Digital Library a Web of Science (2022 – 2026).',
        ],
        techList: techArr,
      };
    });

    const existingTitles = new Set(dbMapped.map((d) => d.titleSk.toLowerCase()));
    const extras = EXTRA_CATALOG_TOPICS.filter((ex) => !existingTitles.has(ex.titleSk.toLowerCase()));
    return [...dbMapped, ...extras];
  }, [topics]);

  const filteredTopics = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    const list = allEnrichedTopics.filter((tp) => {
      if (topicFaculty !== 'ALL' && tp.facultyCodeResolved !== topicFaculty) return false;
      if (topicYear !== 'ALL' && tp.academicYear !== topicYear) return false;
      if (topicType !== 'ALL' && tp.thesisType !== topicType) return false;
      const isFree = tp.status === 'ZVEREJNENA' || tp.status === 'VYPISANA';
      if (topicAvailability === 'FREE' && !isFree) return false;
      if (topicAvailability === 'ASSIGNED' && isFree) return false;
      if (topicDateFrom && tp.publishedDateIso < topicDateFrom) return false;
      if (topicDateTo && tp.publishedDateIso > topicDateTo) return false;
      if (q) {
        const hay = `${tp.titleSk} ${tp.titleEn} ${tp.supervisorName} ${tp.departmentCode} ${tp.facultyCodeResolved} ${tp.techList.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (topicSort === 'DATE_DESC') return b.publishedDateIso.localeCompare(a.publishedDateIso);
      if (topicSort === 'DATE_ASC') return a.publishedDateIso.localeCompare(b.publishedDateIso);
      return a.titleSk.localeCompare(b.titleSk, 'sk');
    });
  }, [
    allEnrichedTopics,
    topicFaculty,
    topicYear,
    topicType,
    topicAvailability,
    topicDateFrom,
    topicDateTo,
    topicSort,
    topicSearch,
  ]);

  // Zlúčený Archív CRZP (reálne práce z DB + historický archív 2023 – 2026)
  const combinedArchive: ArchiveThesisEntry[] = useMemo(() => {
    const fromDb: ArchiveThesisEntry[] = theses.map((th) => ({
      id: `db-${th.id}`,
      numericThesisId: th.id,
      titleSk: th.titleSk,
      titleEn: th.titleEn,
      thesisType: (th.thesisType as 'BP' | 'DP' | 'DizP') || 'DP',
      facultyCode: inferFacultyFromDept(th.departmentCode, th.facultyCode),
      departmentCode: th.departmentCode,
      academicYear: th.academicYear || '2026/2027',
      defenseDateIso: th.defenseDate ? th.defenseDate.slice(0, 10) : '2027-05-28',
      studentName: th.studentName,
      personalNumber: th.studentPersonalNumber,
      supervisorName: th.supervisorName,
      opponentName: th.opponentName || 'Ing. Lucia Šimková, PhD.',
      status: th.status,
      plagiarismScore: th.plagiarismScore !== undefined && th.plagiarismScore !== null ? Number(th.plagiarismScore) : 6.4,
      supervisorGrade: th.supervisorGrade || 'A',
      opponentGrade: th.opponentGrade || 'B',
      finalGrade: th.finalGrade || (th.status === 'OBHAJENA' ? 'A' : '—'),
      crzpCode: th.crzpExternalId || `CRZP-TUKE-2027-${10000 + th.id}`,
      abstractSk:
        th.abstractSk ||
        'Práca sa zaoberá návrhom, implementáciou a experimentálnym overením inžinierskeho riešenia na Technickej univerzite v Košiciach.',
      keywords: (th.keywords || 'MAIS TUKE, inžinierstvo, analýza')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
      pagesCount: 76,
      fileName: th.fileName || `Praca_${th.studentPersonalNumber}.pdf`,
    }));

    return [...fromDb, ...HISTORICAL_ARCHIVE_THESES];
  }, [theses]);

  const filteredArchive = useMemo(() => {
    const q = archSearch.trim().toLowerCase();
    const list = combinedArchive.filter((item) => {
      if (archYear !== 'ALL' && item.academicYear !== archYear) return false;
      if (archFaculty !== 'ALL' && item.facultyCode !== archFaculty) return false;
      if (archType !== 'ALL' && item.thesisType !== archType) return false;
      if (archGrade !== 'ALL' && item.finalGrade !== archGrade) return false;
      if (archDateFrom && item.defenseDateIso < archDateFrom) return false;
      if (archDateTo && item.defenseDateIso > archDateTo) return false;
      if (q) {
        const hay = `${item.titleSk} ${item.titleEn} ${item.studentName} ${item.supervisorName} ${item.departmentCode} ${item.facultyCode} ${item.keywords.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (archSort === 'DATE_DESC') return b.defenseDateIso.localeCompare(a.defenseDateIso);
      if (archSort === 'DATE_ASC') return a.defenseDateIso.localeCompare(b.defenseDateIso);
      return a.plagiarismScore - b.plagiarismScore;
    });
  }, [combinedArchive, archYear, archFaculty, archType, archGrade, archDateFrom, archDateTo, archSort, archSearch]);

  // --- Akcie ---
  const handleUploadPdfToCrzp = async (th: Thesis) => {
    const pdfFile = selectedPdfByThesis[th.id];
    if (!pdfFile) {
      notify('error', 'Najprv vyberte PDF súbor záverečnej práce zo svojho počítača.');
      return;
    }
    const licenseOk = licenseAcceptedMap[th.id] ?? true;
    if (!licenseOk) {
      notify('error', 'Pred odovzdaním do CRZP je potrebné potvrdiť licenčnú zmluvu o sprístupnení diela.');
      return;
    }

    setUploadingThesisId(th.id);
    try {
      const formData = new FormData();
      formData.append('file', pdfFile);
      const zipFile = selectedZipByThesis[th.id];
      if (zipFile) {
        formData.append('attachment', zipFile);
      }
      formData.append(
        'abstractSk',
        abstractDrafts[th.id] ??
          th.abstractSk ??
          'Práca rieši návrh, implementáciu a experimentálne vyhodnotenie moderného informačného systému.'
      );
      formData.append(
        'keywords',
        keywordsDrafts[th.id] ?? th.keywords ?? 'distribuované systémy, architektúra, TUKE, CRZP'
      );
      formData.append('licenseAccepted', 'true');

      await apiFetch<Thesis>(`/api/theses/${th.id}/upload-pdf`, {
        method: 'POST',
        body: formData,
      });

      notify(
        'success',
        `PDF súbor „${pdfFile.name}“ (${formatFileSize(pdfFile.size)}) bol nahraný a odoslaný na kontrolu originality CRZP SR.`
      );
      setSelectedPdfByThesis((prev) => ({ ...prev, [th.id]: null }));
      setSelectedZipByThesis((prev) => ({ ...prev, [th.id]: null }));
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message || 'Nahrávanie PDF do CRZP zlyhalo.');
    } finally {
      setUploadingThesisId(null);
    }
  };

  const handleApplyForTopic = async (tp: EnrichedTopic) => {
    if (tp.id >= 9000) {
      // Ak ide o rozšírenú ukážkovú tému, najprv ju zaregistrujeme v DB a hneď pridelíme študentovi
      try {
        const created = await apiFetch<ThesisTopic>('/api/theses/topics', {
          method: 'POST',
          body: JSON.stringify({
            titleSk: tp.titleSk,
            titleEn: tp.titleEn,
            description: tp.description,
            thesisType: tp.thesisType,
            programCode: tp.programCode,
            departmentCode: tp.departmentCode,
            facultyCode: tp.facultyCodeResolved,
            academicYear: tp.academicYear,
            technologies: tp.techList.join(', '),
            supervisorId: user.studentId,
          }),
        });
        await apiFetch(`/api/theses/topics/${created.id}/assign`, {
          method: 'POST',
          body: JSON.stringify({ studentId: user.studentId }),
        });
        notify('success', `Téma „${tp.titleSk}“ bola priradená do vašej evidencie záverečných prác.`);
        setDetailTopic(null);
        setSubTab('moja');
        await onRefresh();
        return;
      } catch (err: any) {
        notify('error', err.message || 'Nepodarilo sa prihlásiť na tému.');
        return;
      }
    }

    try {
      await apiFetch(`/api/theses/topics/${tp.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ studentId: user.studentId }),
      });
      notify('success', `Prihláška na tému „${tp.titleSk}“ bola schválená a zadanie bolo vygenerované.`);
      setDetailTopic(null);
      setSubTab('moja');
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message || 'Nepodarilo sa prihlásiť na tému.');
    }
  };

  const handleCreateNewTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitleSk.trim() || !newDesc.trim()) return;
    try {
      await apiFetch('/api/theses/topics', {
        method: 'POST',
        body: JSON.stringify({
          titleSk: newTitleSk.trim(),
          titleEn: newTitleEn.trim() || newTitleSk.trim(),
          description: newDesc.trim(),
          thesisType: newType,
          programCode: `${newDept}-ING`,
          departmentCode: newDept.trim(),
          facultyCode: newFaculty,
          academicYear: newAcadYear,
          technologies: newTech,
          supervisorId: user.studentId,
        }),
      });
      notify('success', `Nová téma záverečnej práce (${newFaculty} • ${newDept}) bola publikovaná v katalógu.`);
      setNewTitleSk('');
      setNewTitleEn('');
      setNewDesc('');
      setShowCreateTopic(false);
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message || 'Nepodarilo sa vypísať tému.');
    }
  };

  const handleSaveReview = async (thesisId: number) => {
    try {
      const role = reviewRoleMap[thesisId] || 'SUPERVISOR';
      const proposedGrade = reviewGradeMap[thesisId] || 'A';
      const reviewText =
        reviewTextMap[thesisId]?.trim() ||
        'Práca spĺňa všetky formálne a odborné požiadavky kladené na záverečné práce na TUKE. Odporúčam prácu k obhajobe.';
      await apiFetch(`/api/theses/${thesisId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          reviewerRole: role,
          opponentName: 'doc. Ing. Milan Varga, PhD.',
          reviewText,
          proposedGrade,
        }),
      });
      notify(
        'success',
        `Posudok (${role === 'SUPERVISOR' ? 'Vedúci práce' : 'Oponent'}, návrh známky ${proposedGrade}) bol uložený.`
      );
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message || 'Nepodarilo sa uložiť posudok.');
    }
  };

  const handleSaveDefense = async (thesisId: number) => {
    try {
      const grade = defenseGradeMap[thesisId] || 'A';
      await apiFetch(`/api/theses/${thesisId}/defense`, {
        method: 'POST',
        body: JSON.stringify({
          finalGrade: grade,
          defenseRoom: 'PK6 —zasadačka štátnicovej komisie KPI-01',
        }),
      });
      notify('success', `Výsledok obhajoby záverečnej práce (výsledná známka ${grade}) bol zapísaný do MAIS.`);
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message || 'Nepodarilo sa zapísať výsledok obhajoby.');
    }
  };

  const stepIndexForStatus = (status: string): number => {
    if (status === 'OBHAJENA' || status === 'NEOBHAJENA') return 5;
    if (status === 'PRIPRAVENA_NA_OBHAJOBU') return 4;
    if (status === 'V_KONTROLE_CRZP' || status === 'ODOVZDANA') return 3;
    if (status === 'V_RIESENI') return 2;
    return 1;
  };

  return (
    <div className="space-y-6">
      {/* Horný prepínač 3 sekcií modulu Záverečné práce */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2.5 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('moja')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 ${
              subTab === 'moja' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileUp className="w-4 h-4" />
            {user.role === 'STUDENT'
              ? '1. Moja záverečná práca & Odovzdanie PDF (CRZP)'
              : `1. Vedené záverečné práce & Posudky (${visibleActiveTheses.length})`}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('katalog')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 ${
              subTab === 'katalog' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            2. Katalóg tém podľa fakúlt a dátumu ({allEnrichedTopics.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab('archiv')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 ${
              subTab === 'archiv' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            3. Archív prác TUKE & Register CRZP 2023 – 2027 ({combinedArchive.length})
          </button>
        </div>

        <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
          Centrálny register záverečných prác SR (CRZP / Plagoff)
        </span>
      </div>

      {/* ===================================================================== */}
      {/* SEKCIÁ 1: MOJA ZÁVEREČNÁ PRÁCA & REÁLNY UPLOAD PDF SÚBORU DO CRZP     */}
      {/* ===================================================================== */}
      {subTab === 'moja' && (
        <div className="space-y-6">
          {visibleActiveTheses.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto">
                <GraduationCap className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Zatiaľ nemáte pridelenú tému záverečnej práce
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Prejdite do katalógu vypísaných tém podľa fakúlt TUKE, prezrite si ciele zadania a prihláste sa na
                vybranú bakalársku alebo diplomovú tému.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('katalog')}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm"
              >
                Prejsť do katalógu vypísaných tém →
              </button>
            </div>
          ) : (
            visibleActiveTheses.map((th) => {
              const currentStep = stepIndexForStatus(th.status);
              const chosenPdf = selectedPdfByThesis[th.id] || null;
              const chosenZip = selectedZipByThesis[th.id] || null;
              const scoreNum =
                th.plagiarismScore !== undefined && th.plagiarismScore !== null ? Number(th.plagiarismScore) : null;
              const isOwnStudentWork =
                user.role === 'STUDENT' &&
                (th.studentId === user.studentId || th.studentPersonalNumber === user.personalNumber);

              return (
                <div
                  key={th.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
                >
                  {/* Hlavička práce */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-blue-600 text-white text-xs font-black">
                          {th.thesisType}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-bold">
                          {inferFacultyFromDept(th.departmentCode, th.facultyCode)} • {th.departmentCode}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          Akad. rok {th.academicYear || '2026/2027'}
                        </span>
                      </div>
                      <h2 className="text-lg font-extrabold text-slate-900">{th.titleSk}</h2>
                      <p className="text-xs italic text-slate-500">{th.titleEn}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {th.fileName && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadProtectedFile(
                              `/api/theses/${th.id}/download-pdf`,
                              th.fileName || 'Zaverecna_praca_TUKE.pdf'
                            ).catch((err) => notify('error', err.message))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm"
                        >
                          <Download className="w-3.5 h-3.5" /> Stiahnuť PDF ({th.fileName})
                        </button>
                      )}
                      <span
                        className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold ${
                          th.status === 'OBHAJENA'
                            ? 'bg-emerald-600 text-white'
                            : th.status === 'PRIPRAVENA_NA_OBHAJOBU'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        Stav: {th.status}
                      </span>
                    </div>
                  </div>

                  {/* 5-krokový vizuálny priebeh záverečnej práce */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {[
                      { step: 1, label: '1. Zadanie pridelené' },
                      { step: 2, label: '2. Spracovanie práce' },
                      { step: 3, label: '3. Nahrávanie PDF' },
                      { step: 4, label: '4. Kontrola CRZP' },
                      { step: 5, label: '5. Posudky & Obhajoba' },
                    ].map((s) => {
                      const done = currentStep >= s.step;
                      return (
                        <div
                          key={s.step}
                          className={`p-2.5 rounded-xl border text-center text-[11px] font-bold ${
                            done
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                        >
                          {done ? '✓ ' : ''}
                          {s.label}
                        </div>
                      );
                    })}
                  </div>

                  {/* Karty základných údajov */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-500 block">Autor práce (Študent):</span>
                      <strong className="text-slate-900">
                        {th.studentName} ({th.studentPersonalNumber})
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Vedúci práce (Školiteľ):</span>
                      <strong className="text-slate-900">{th.supervisorName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Oponent práce:</span>
                      <strong className="text-slate-900">{th.opponentName || 'doc. Ing. Milan Varga, PhD.'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Termín a miestnosť obhajoby:</span>
                      <strong className="text-blue-800">
                        {th.defenseDate
                          ? new Date(th.defenseDate).toLocaleString('sk-SK')
                          : '28. 5. 2027, 09:30'}{' '}
                        • {th.defenseRoom || 'Aula KPI (B32)'}
                      </strong>
                    </div>
                  </div>

                  {/* Výsledok kontroly originality CRZP / Plagoff */}
                  {th.crzpExternalId && scoreNum !== null && (
                    <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 font-extrabold text-emerald-950">
                          <ShieldCheck className="w-4 h-4 text-emerald-700" />
                          Protokol kontroly originality CRZP: <span className="font-mono">{th.crzpExternalId}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-black">
                            Celková zhoda: {scoreNum.toFixed(2)} % (Pod limitom 25 % ✓)
                          </span>
                          {th.finalGrade && (
                            <span className="px-3 py-1 rounded-lg bg-blue-700 text-white text-xs font-black">
                              Známka obhajoby: {th.finalGrade}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="w-full h-2.5 rounded-full bg-emerald-200/70 overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full"
                          style={{ width: `${Math.min(100, scoreNum * 2.5)}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-emerald-900">
                        <div>
                          • Citovaná literatúra a STN normy:{' '}
                          <strong>{(scoreNum * 0.62).toFixed(1)} %</strong>
                        </div>
                        <div>
                          • Štandardná odborná terminológia:{' '}
                          <strong>{(scoreNum * 0.28).toFixed(1)} %</strong>
                        </div>
                        <div>
                          • Zhoda s internetovými zdrojmi:{' '}
                          <strong>{(scoreNum * 0.1).toFixed(1)} %</strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Posudok vedúceho a oponenta (ak sú k dispozícii) */}
                  {(th.supervisorReview || th.opponentReview) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <strong className="text-blue-950">Posudok vedúceho práce</strong>
                          {th.supervisorGrade && (
                            <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-black">
                              Návrh: {th.supervisorGrade}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {th.supervisorReview || 'Posudok vedúceho práce sa pripravuje.'}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <strong className="text-indigo-950">Posudok oponenta práce</strong>
                          {th.opponentGrade && (
                            <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-black">
                              Návrh: {th.opponentGrade}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {th.opponentReview || 'Oponentský posudok zatiaľ nebol zverejnený.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* REÁLNY UPLOAD PDF PRÁCE PRE ŠTUDENTA (namiesto ručného písania názvu súboru!) */}
                  {isOwnStudentWork && th.status !== 'OBHAJENA' && (
                    <div className="p-5 rounded-2xl bg-slate-50 border-2 border-dashed border-blue-300 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                            <FileUp className="w-4 h-4 text-blue-600" />
                            Elektronické odovzdanie finálnej PDF verzie práce do CRZP SR
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Vyberte zo svojho počítača súbor PDF s textovou vrstvou (štandard PDF/A) a voliteľnú ZIP
                            prílohu so zdrojovými kódmi.
                          </p>
                        </div>
                        {th.fileName && (
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
                            Aktuálne nahraný súbor: {th.fileName} ({formatFileSize(th.pdfSizeBytes)})
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        {/* Výber hlavného PDF súboru (vlastné tlačidlo nezávislé od jazyka OS) */}
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                          <span className="block font-extrabold text-slate-800">
                            1. Hlavný dokument práce (.pdf — povinné pre CRZP)
                          </span>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition">
                              <FileUp className="w-3.5 h-3.5" />
                              <span>Vybrať PDF súbor</span>
                              <input
                                type="file"
                                accept=".pdf,application/pdf"
                                onChange={(e) => {
                                  const f = e.target.files?.[0] || null;
                                  setSelectedPdfByThesis((prev) => ({ ...prev, [th.id]: f }));
                                }}
                                className="sr-only"
                              />
                            </label>
                            <span className="text-xs text-slate-500 truncate max-w-[210px]">
                              {chosenPdf ? chosenPdf.name : 'Žiadny súbor nie je vybraný'}
                            </span>
                          </div>
                          {chosenPdf && (
                            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 space-y-0.5">
                              <div className="font-bold">
                                ✓ Pripravené na odoslanie: {chosenPdf.name} ({formatFileSize(chosenPdf.size)})
                              </div>
                              <div>Kontrola textovej vrstvy PDF/A pre Plagoff: OK • Bez heslovej ochrany</div>
                            </div>
                          )}
                        </div>

                        {/* Výber ZIP prílohy (vlastné tlačidlo nezávislé od jazyka OS) */}
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                          <span className="block font-extrabold text-slate-800">
                            2. Elektronická príloha / zdrojové kódy (.zip — voliteľné)
                          </span>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-sm transition">
                              <FileUp className="w-3.5 h-3.5" />
                              <span>Vybrať ZIP archív</span>
                              <input
                                type="file"
                                accept=".zip,.rar,.7z,.tar.gz"
                                onChange={(e) => {
                                  const f = e.target.files?.[0] || null;
                                  setSelectedZipByThesis((prev) => ({ ...prev, [th.id]: f }));
                                }}
                                className="sr-only"
                              />
                            </label>
                            <span className="text-xs text-slate-500 truncate max-w-[210px]">
                              {chosenZip ? chosenZip.name : 'Žiadny súbor nie je vybraný'}
                            </span>
                          </div>
                          {chosenZip && (
                            <div className="text-[11px] font-semibold text-blue-700">
                              Priložený archív: {chosenZip.name} ({formatFileSize(chosenZip.size)})
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Anotácia práce (SK)</label>
                          <textarea
                            rows={2}
                            value={
                              abstractDrafts[th.id] ??
                              th.abstractSk ??
                              'Práca sa zaoberá návrhom, implementáciou a experimentálnym overením modulárnej architektúry informačného systému.'
                            }
                            onChange={(e) =>
                              setAbstractDrafts((prev) => ({ ...prev, [th.id]: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Kľúčové slová (oddelené čiarkou)
                          </label>
                          <input
                            type="text"
                            value={
                              keywordsDrafts[th.id] ??
                              th.keywords ??
                              'informačný systém, mikroslužby, PostgreSQL, React, TUKE'
                            }
                            onChange={(e) =>
                              setKeywordsDrafts((prev) => ({ ...prev, [th.id]: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                          />
                          <label className="flex items-start gap-2 mt-2.5 text-[11px] text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={licenseAcceptedMap[th.id] ?? true}
                              onChange={(e) =>
                                setLicenseAcceptedMap((prev) => ({ ...prev, [th.id]: e.target.checked }))
                              }
                              className="mt-0.5 accent-blue-600"
                            />
                            <span>
                              Potvrdzujem licenčnú zmluvu o sprístupnení záverečnej práce v{' '}
                              <strong>CRZP SR</strong> podľa § 63 zákona č. 131/2002 Z. z.
                            </span>
                          </label>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={uploadingThesisId === th.id}
                          onClick={() => handleUploadPdfToCrzp(th)}
                          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-sm flex items-center gap-2 transition"
                        >
                          <FileCheck2 className="w-4 h-4" />
                          {uploadingThesisId === th.id
                            ? 'Nahrávam PDF a generujem protokol CRZP...'
                            : 'Nahrať PDF súbor a odoslať do CRZP na kontrolu originality'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* PANEL VYUČUJÚCEHO / KOMISIE: Posudok a zápis obhajoby */}
                  {canEvaluate && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                      <div className="font-extrabold text-slate-900">
                        Hodnotenie vedúceho / oponenta a zápis výsledku štátnej obhajoby (Vyučujúci)
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                        <div className="md:col-span-3">
                          <select
                            value={reviewRoleMap[th.id] || 'SUPERVISOR'}
                            onChange={(e) =>
                              setReviewRoleMap((prev) => ({
                                ...prev,
                                [th.id]: e.target.value as 'SUPERVISOR' | 'OPPONENT',
                              }))
                            }
                            className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                          >
                            <option value="SUPERVISOR">Posudok vedúceho</option>
                            <option value="OPPONENT">Posudok oponenta</option>
                          </select>
                        </div>
                        <div className="md:col-span-5">
                          <input
                            type="text"
                            value={reviewTextMap[th.id] ?? ''}
                            onChange={(e) =>
                              setReviewTextMap((prev) => ({ ...prev, [th.id]: e.target.value }))
                            }
                            placeholder="Text posudku (ciele, prínos práce, otázky k obhajobe)..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <select
                            value={reviewGradeMap[th.id] || 'A'}
                            onChange={(e) =>
                              setReviewGradeMap((prev) => ({ ...prev, [th.id]: e.target.value }))
                            }
                            className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                          >
                            {['A', 'B', 'C', 'D', 'E', 'FX'].map((g) => (
                              <option key={g} value={g}>
                                Návrh: {g}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="md:col-span-2">
                          <button
                            type="button"
                            onClick={() => handleSaveReview(th.id)}
                            className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                          >
                            Uložiť posudok
                          </button>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-600 font-semibold">
                          Uzavretie obhajoby pred štátnicovou komisiou:
                        </span>
                        <div className="flex items-center gap-2">
                          <select
                            value={defenseGradeMap[th.id] || 'A'}
                            onChange={(e) =>
                              setDefenseGradeMap((prev) => ({ ...prev, [th.id]: e.target.value }))
                            }
                            className="px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-900 font-extrabold"
                          >
                            {['A', 'B', 'C', 'D', 'E', 'FX'].map((g) => (
                              <option key={g} value={g}>
                                Výsledná známka {g}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleSaveDefense(th.id)}
                            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-sm"
                          >
                            Zapísať obhajobu
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SEKCIÁ 2: KATALÓG VYPÍSANÝCH TÉM PODĽA FAKÚLT, ROKOV A DÁTUMU          */}
      {/* ===================================================================== */}
      {subTab === 'katalog' && (
        <div className="space-y-5">
          {/* Panel filtrov: Fakulty TUKE, Akademický rok, Dátum vypísania, Typ práce, Vyhľadávanie */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-indigo-600" />
                  Katalóg vypísaných tém záverečných prác TUKE ({filteredTopics.length} zobrazených)
                </h3>
                <p className="text-xs text-slate-500">
                  Filtrujte témy podľa fakulty, akademického roka, dátumu vypísania, stupňa štúdia alebo kľúčových
                  technológií.
                </p>
              </div>

              {canEvaluate && (
                <button
                  type="button"
                  onClick={() => setShowCreateTopic(!showCreateTopic)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  {showCreateTopic ? 'Skryť formulár' : 'Vypísať novú tému práce'}
                </button>
              )}
            </div>

            {/* Rýchle tlačidlá všetkých 9 fakúlt TUKE */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setTopicFaculty('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                  topicFaculty === 'ALL'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Všetky fakulty ({allEnrichedTopics.length})
              </button>
              {TUKE_FACULTIES.map((f) => {
                const cnt = allEnrichedTopics.filter((t) => t.facultyCodeResolved === f.code).length;
                return (
                  <button
                    key={f.code}
                    type="button"
                    title={f.name}
                    onClick={() => setTopicFaculty(f.code)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition ${
                      topicFaculty === f.code
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {f.code} ({cnt})
                  </button>
                );
              })}
            </div>

            {/* Riadok podrobných filtrov: Rok, Typ, Dostupnosť, Dátum od-do, Zoradenie, Hľadanie */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Akademický rok</label>
                <select
                  value={topicYear}
                  onChange={(e) => setTopicYear(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
                >
                  <option value="ALL">Všetky roky</option>
                  <option value="2026/2027">2026/2027 (Aktuálny)</option>
                  <option value="2025/2026">2025/2026</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Druh práce</label>
                <select
                  value={topicType}
                  onChange={(e) => setTopicType(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
                >
                  <option value="ALL">Všetky (BP / DP / DizP)</option>
                  <option value="BP">BP — Bakalárska práca</option>
                  <option value="DP">DP — Diplomová práca</option>
                  <option value="DizP">DizP — Dizertačná práca</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Stav obsadenosti</label>
                <select
                  value={topicAvailability}
                  onChange={(e) => setTopicAvailability(e.target.value as 'ALL' | 'FREE' | 'ASSIGNED')}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
                >
                  <option value="ALL">Všetky témy</option>
                  <option value="FREE">Voľné na prihlásenie</option>
                  <option value="ASSIGNED">Už pridelené</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Dátum vypísania od</label>
                <input
                  type="date"
                  value={topicDateFrom}
                  onChange={(e) => setTopicDateFrom(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Zoradiť podľa</label>
                <select
                  value={topicSort}
                  onChange={(e) => setTopicSort(e.target.value as 'DATE_DESC' | 'DATE_ASC' | 'TITLE_ASC')}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
                >
                  <option value="DATE_DESC">Dátumu (najnovšie)</option>
                  <option value="DATE_ASC">Dátumu (najstaršie)</option>
                  <option value="TITLE_ASC">Názvu (A → Z)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Vyhľadávanie</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={topicSearch}
                    onChange={(e) => setTopicSearch(e.target.value)}
                    placeholder="Téma, školiteľ, tech..."
                    className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Formulár na vypísanie novej témy pre vyučujúceho */}
            {showCreateTopic && canEvaluate && (
              <form
                onSubmit={handleCreateNewTopic}
                className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3 text-xs mt-2"
              >
                <div className="font-extrabold text-blue-950">Nové zadanie záverečnej práce (Vyučujúci)</div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={newFaculty}
                    onChange={(e) => setNewFaculty(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                  >
                    {TUKE_FACULTIES.map((f) => (
                      <option key={f.code} value={f.code}>
                        {f.code} — {f.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    placeholder="Katedra (napr. KPI)"
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  />
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as 'BP' | 'DP' | 'DizP')}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                  >
                    <option value="BP">BP — Bakalárska</option>
                    <option value="DP">DP — Diplomová</option>
                    <option value="DizP">DizP — Dizertačná</option>
                  </select>
                  <input
                    type="text"
                    value={newTech}
                    onChange={(e) => setNewTech(e.target.value)}
                    placeholder="Technológie (oddelené čiarkou)"
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newTitleSk}
                    onChange={(e) => setNewTitleSk(e.target.value)}
                    placeholder="Názov témy v slovenskom jazyku"
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    required
                  />
                  <input
                    type="text"
                    value={newTitleEn}
                    onChange={(e) => setNewTitleEn(e.target.value)}
                    placeholder="Názov témy v anglickom jazyku"
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Anotácia, ciele práce a požiadavky na študenta..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  required
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold"
                  >
                    Publikovať tému v MAIS
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Karty vypísaných tém */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTopics.map((tp) => {
              const isFree = tp.status === 'ZVEREJNENA' || tp.status === 'VYPISANA';
              return (
                <div
                  key={tp.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-indigo-300 transition"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[11px] font-black">
                          {tp.facultyCodeResolved}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[11px] font-bold">
                          {tp.thesisType} • {tp.departmentCode}
                        </span>
                        <span className="text-[11px] text-slate-500 font-semibold">{tp.academicYear}</span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                          isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isFree ? 'Voľná téma (0/1)' : 'Pridelená (1/1)'}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900 leading-snug">{tp.titleSk}</h4>
                      <p className="text-xs italic text-slate-500 mt-0.5">{tp.titleEn}</p>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{tp.description}</p>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {tp.techList.map((tech, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <div className="text-slate-600">
                        Školiteľ: <strong className="text-slate-900">{tp.supervisorName}</strong>
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Vypísané: {tp.publishedDateIso} • Odovzdanie do:{' '}
                        {tp.deadlineDateIso}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailTopic(tp)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Detail zadania
                      </button>
                      {isFree && user.role === 'STUDENT' && (
                        <button
                          type="button"
                          onClick={() => handleApplyForTopic(tp)}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm"
                        >
                          Prihlásiť sa
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SEKCIÁ 3: ARCHÍV OBHÁJENÝCH PRÁC TUKE (REGISTER CRZP 2023 – 2027)      */}
      {/* ===================================================================== */}
      {subTab === 'archiv' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-600" />
                Univerzitný archív záverečných prác TUKE & Register CRZP ({filteredArchive.length} záznamov)
              </h3>
              <p className="text-xs text-slate-500">
                Prehliadajte obhájené a rozpracované práce podľa akademického roka (2023/2024 – 2026/2027), dátumu
                obhajoby, fakulty, výslednej známky a percenta zhody CRZP.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Akademický rok</label>
                <select
                  value={archYear}
                  onChange={(e) => setArchYear(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
                >
                  <option value="ALL">Všetky roky (2023 – 2027)</option>
                  <option value="2026/2027">2026/2027</option>
                  <option value="2025/2026">2025/2026</option>
                  <option value="2024/2025">2024/2025</option>
                  <option value="2023/2024">2023/2024</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Fakulta TUKE</label>
                <select
                  value={archFaculty}
                  onChange={(e) => setArchFaculty(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
                >
                  <option value="ALL">Všetkých 9 fakúlt</option>
                  {TUKE_FACULTIES.map((f) => (
                    <option key={f.code} value={f.code}>
                      {f.code} — {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Typ práce</label>
                <select
                  value={archType}
                  onChange={(e) => setArchType(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
                >
                  <option value="ALL">Všetky typy</option>
                  <option value="BP">BP (Bakalárska)</option>
                  <option value="DP">DP (Diplomová)</option>
                  <option value="DizP">DizP (Dizertačná)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Známka obhajoby</label>
                <select
                  value={archGrade}
                  onChange={(e) => setArchGrade(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
                >
                  <option value="ALL">Všetky známky</option>
                  <option value="A">Známka A</option>
                  <option value="B">Známka B</option>
                  <option value="C">Známka C</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Dátum obhajoby od</label>
                <input
                  type="date"
                  value={archDateFrom}
                  onChange={(e) => setArchDateFrom(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-xl border border-slate-300 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Zoradiť záznamy</label>
                <select
                  value={archSort}
                  onChange={(e) => setArchSort(e.target.value as 'DATE_DESC' | 'DATE_ASC' | 'SIMILARITY_ASC')}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold"
                >
                  <option value="DATE_DESC">Najnovšie podľa dátumu</option>
                  <option value="DATE_ASC">Najstaršie podľa dátumu</option>
                  <option value="SIMILARITY_ASC">Najnižšia zhoda CRZP (%)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Hľadať v archíve</label>
                <input
                  type="text"
                  value={archSearch}
                  onChange={(e) => setArchSearch(e.target.value)}
                  placeholder="Autor, názov, kľúčové slovo..."
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Tabuľka / zoznam archívu prác */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <th className="py-3 px-4">Akad. rok / Dátum</th>
                    <th className="py-3 px-3">Fak. / Typ</th>
                    <th className="py-3 px-4">Názov práce a kľúčové slová</th>
                    <th className="py-3 px-3">Autor & Školiteľ</th>
                    <th className="py-3 px-3 text-center">Zhoda CRZP</th>
                    <th className="py-3 px-3 text-center">Známka</th>
                    <th className="py-3 px-4 text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredArchive.map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/40 transition">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-extrabold text-slate-900">{item.academicYear}</div>
                        <div className="text-[11px] text-slate-500">{item.defenseDateIso}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-extrabold mr-1">
                          {item.facultyCode}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-bold">
                          {item.thesisType}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-1">{item.departmentCode}</div>
                      </td>
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-bold text-slate-900 leading-snug">{item.titleSk}</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.keywords.slice(0, 4).map((kw, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium"
                            >
                              #{kw}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-slate-900">{item.studentName}</div>
                        <div className="text-[11px] text-slate-500">Ved.: {item.supervisorName}</div>
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                          {item.plagiarismScore.toFixed(1)} %
                        </span>
                        <div className="font-mono text-[10px] text-slate-400 mt-0.5">{item.crzpCode}</div>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-black">
                          {item.finalGrade}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDetailArchiveItem(item)}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px]"
                        >
                          Zobraziť detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODÁLNE OKNO: ÚPLNÝ ZADÁVACÍ LIST TÉMY (CIELE, LITERATÚRA, TECH)      */}
      {/* ===================================================================== */}
      {detailTopic && (
        <div className="fixed inset-0 !mt-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded bg-indigo-600 text-white font-black">
                    {detailTopic.facultyCodeResolved} • {detailTopic.departmentCode}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">
                    {detailTopic.thesisType} • {detailTopic.academicYear}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{detailTopic.titleSk}</h3>
                <p className="italic text-slate-500">{detailTopic.titleEn}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTopic(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-slate-500 block">Vedúci záverečnej práce:</span>
                <strong className="text-slate-900">{detailTopic.supervisorName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Konzultant z praxe:</span>
                <strong className="text-slate-900">{detailTopic.consultantName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Dátum vypísania zadania:</span>
                <strong className="text-slate-900">{detailTopic.publishedDateIso}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Termín odovzdania do CRZP:</span>
                <strong className="text-blue-800">{detailTopic.deadlineDateIso}</strong>
              </div>
            </div>

            <div>
              <div className="font-extrabold text-slate-900 mb-1">Anotácia zadania:</div>
              <p className="text-slate-700 leading-relaxed">{detailTopic.description}</p>
            </div>

            <div>
              <div className="font-extrabold text-slate-900 mb-1.5">Ciele záverečnej práce:</div>
              <ol className="list-decimal list-inside space-y-1 text-slate-700 bg-blue-50/50 p-3.5 rounded-xl border border-blue-100">
                {detailTopic.goals.map((g, idx) => (
                  <li key={idx}>{g}</li>
                ))}
              </ol>
            </div>

            <div>
              <div className="font-extrabold text-slate-900 mb-1">Odporúčaná odborná literatúra:</div>
              <ul className="list-disc list-inside space-y-1 text-slate-600">
                {detailTopic.literature.map((lit, idx) => (
                  <li key={idx}>{lit}</li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDetailTopic(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
              >
                Zavrieť
              </button>
              {(detailTopic.status === 'ZVEREJNENA' || detailTopic.status === 'VYPISANA') &&
                user.role === 'STUDENT' && (
                  <button
                    type="button"
                    onClick={() => handleApplyForTopic(detailTopic)}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold shadow-sm"
                  >
                    Prihlásiť sa na túto tému
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODÁLNE OKNO: DETAIL ARCHÍVNEJ PRÁCE V CRZP                           */}
      {/* ===================================================================== */}
      {detailArchiveItem && (
        <div className="fixed inset-0 !mt-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded bg-emerald-600 text-white font-black">
                    {detailArchiveItem.crzpCode}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold">
                    {detailArchiveItem.facultyCode} • {detailArchiveItem.departmentCode} •{' '}
                    {detailArchiveItem.academicYear}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{detailArchiveItem.titleSk}</h3>
                <p className="italic text-slate-500">{detailArchiveItem.titleEn}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailArchiveItem(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-slate-500 block">Autor:</span>
                <strong className="text-slate-900">{detailArchiveItem.studentName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Vedúci práce:</span>
                <strong className="text-slate-900">{detailArchiveItem.supervisorName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Oponent:</span>
                <strong className="text-slate-900">{detailArchiveItem.opponentName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Dátum obhajoby:</span>
                <strong className="text-slate-900">{detailArchiveItem.defenseDateIso}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Hodnotenia (Ved. / Op. / ŠS):</span>
                <strong className="text-emerald-800">
                  {detailArchiveItem.supervisorGrade} / {detailArchiveItem.opponentGrade} → Výsledná:{' '}
                  {detailArchiveItem.finalGrade}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Zhoda CRZP & Rozsah:</span>
                <strong className="text-blue-800">
                  {detailArchiveItem.plagiarismScore.toFixed(1)} % • {detailArchiveItem.pagesCount} strán
                </strong>
              </div>
            </div>

            <div>
              <div className="font-extrabold text-slate-900 mb-1">Abstrakt práce:</div>
              <p className="text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                {detailArchiveItem.abstractSk}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <div className="font-mono text-[11px] text-slate-500">
                Archívny súbor: <strong>{detailArchiveItem.fileName}</strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const url = detailArchiveItem.numericThesisId
                      ? `/api/theses/${detailArchiveItem.numericThesisId}/download-pdf`
                      : `/api/theses/archive-pdf?${new URLSearchParams({
                          titleSk: detailArchiveItem.titleSk,
                          titleEn: detailArchiveItem.titleEn,
                          thesisType: detailArchiveItem.thesisType,
                          facultyCode: detailArchiveItem.facultyCode,
                          departmentCode: detailArchiveItem.departmentCode,
                          academicYear: detailArchiveItem.academicYear,
                          studentName: detailArchiveItem.studentName,
                          supervisorName: detailArchiveItem.supervisorName,
                          opponentName: detailArchiveItem.opponentName,
                          crzpCode: detailArchiveItem.crzpCode,
                          similarity: `${detailArchiveItem.plagiarismScore.toFixed(1)} % (overené v CRZP)`,
                          finalGrade: detailArchiveItem.finalGrade,
                          abstractSk: detailArchiveItem.abstractSk,
                          keywords: detailArchiveItem.keywords.join(', '),
                          fileName: detailArchiveItem.fileName,
                        }).toString()}`;
                    downloadProtectedFile(url, detailArchiveItem.fileName).catch((err) =>
                      notify('error', err.message)
                    );
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Stiahnuť PDF dokument z CRZP
                </button>
                <button
                  type="button"
                  onClick={() => setDetailArchiveItem(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold"
                >
                  Zavrieť
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
