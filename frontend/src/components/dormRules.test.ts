import { describe, expect, it } from 'vitest';
import type { DormitoryApplication } from '../types/ais';
import {
  OCCUPYING_STATUSES,
  ROOM_CAPACITY,
  dormCodeOf,
  parseRoom,
  residentFromApplication,
  roomKey,
  studentsLabel,
  vspToPoints,
} from './MaisPortalModules';

const app = (over: Partial<DormitoryApplication> = {}): DormitoryApplication => ({
  id: 7,
  studentId: 1,
  studentName: 'Jana Uhliarová',
  personalNumber: 'AIS2026001',
  academicYear: '2026/2027',
  dormitoryName: 'ŠD Jedlíkova 9 (SDJ9)',
  roomType: 'Bunka 2+2 (SDJ9, Blok B, izba č. 412, 4p.)',
  distanceKm: 165,
  pointsCalculated: 312,
  monthlyPriceEur: 96,
  depositPaid: true,
  status: 'UBYTOVANY',
  assignedRoom: 'B/412',
  createdAt: '2026-09-01T10:00:00Z',
  ...over,
});

describe('vspToPoints — rovnaký vzorec ako backend', () => {
  it.each([
    [1, 100],
    [1.75, 75],
    [2.5, 50],
    [3.1, 30],
    [4, 0],
    [0, 0],
    [-1, 0],
    [5, 0],
    [0.5, 100],
  ])('VŠP %s → %s b.', (vsp, points) => {
    expect(vspToPoints(vsp)).toBe(points);
  });
});

describe('parseRoom / roomKey — jednotný formát izby', () => {
  it.each([
    ['B/412', 'B/412'],
    ['Blok B · Izba 412', 'B/412'],
    ['SDJ9, Blok C, izba č. 509, 5p.', 'C/509'],
    ['b 412', 'B/412'],
    ['A-605', 'A/605'],
    ['D.208', 'D/208'],
    ['C1001', 'C/1001'],
    ['  a / 101 ', 'A/101'],
  ])('%j → %s', (raw, key) => {
    expect(roomKey(raw)).toBe(key);
  });

  it.each([null, undefined, '', 'Bunka', 'E/412', 'Nepridelená'])('%j → null', (raw) => {
    expect(parseRoom(raw)).toBeNull();
    expect(roomKey(raw)).toBeNull();
  });

  it('vráti blok aj číslo izby zvlášť', () => {
    expect(parseRoom('Blok D · Izba 208')).toEqual({ block: 'D', room: '208' });
  });
});

describe('studentsLabel — slovenské skloňovanie', () => {
  it.each([
    [0, '0 študentov'],
    [1, '1 študent'],
    [2, '2 študenti'],
    [3, '3 študenti'],
    [4, '4 študenti'],
    [5, '5 študentov'],
    [11, '11 študentov'],
    [120, '120 študentov'],
  ])('%s → %s', (count, label) => {
    expect(studentsLabel(count)).toBe(label);
  });
});

describe('dormCodeOf — internát zo žiadosti', () => {
  it.each([
    [{ roomType: 'Bunka 2+2 (SDJ5, Blok C, izba č. 301, 3p.)', dormitoryName: 'x' }, 'SDJ5'],
    [{ roomType: 'Bunka', dormitoryName: 'ŠD Jedlíkova 13 (SDJ13)' }, 'SDJ13'],
    [{ roomType: '2-lôžková izba', dormitoryName: 'ŠD Boženy Nemcovej 1, Košice' }, 'SDBN'],
    [{ roomType: '2-lôžková izba', dormitoryName: 'ŠD Jedlíkova 9, Košice' }, 'SDJ9'],
    [{ roomType: '2-lôžková izba', dormitoryName: 'ŠD Jedlíkova 13, Košice' }, 'SDJ13'],
    [{ roomType: '', dormitoryName: 'Neznámy internát' }, 'SDJ9'],
  ])('%j → %s', (over, code) => {
    expect(dormCodeOf(app(over))).toBe(code);
  });
});

describe('residentFromApplication — register ubytovaných z databázy', () => {
  it('ubytovaný študent sa prevedie na záznam registra vrátane evidencie ŠD', () => {
    const r = residentFromApplication(app({ orgRole: 'PC_KLUB', disciplinaryStatus: 'PRIPOMENUTIE', fineEur: 20, fineReason: 'Hluk' }));
    expect(r).toMatchObject({
      id: 7, name: 'Jana Uhliarová', dormCode: 'SDJ9', block: 'B', floor: 4, room: '412',
      orgRole: 'PC_KLUB', disciplinaryStatus: 'PRIPOMENUTIE', fineEur: 20, fineReason: 'Hluk',
      email: 'ais2026001@student.tuke.sk', depositPaid: true,
    });
  });

  it('bez evidencie ŠD dostane predvolené hodnoty', () => {
    expect(residentFromApplication(app())).toMatchObject({ orgRole: 'NONE', disciplinaryStatus: 'CLEAN', fineEur: 0 });
  });

  it('štvorciferná izba → poschodie 10', () => {
    expect(residentFromApplication(app({ assignedRoom: 'C/1001' }))?.floor).toBe(10);
  });

  it.each(['PODANA', 'SPRACOVANA', 'ZAMIETNUTE', 'UKONCENE'])('stav %s nie je v registri ubytovaných', (status) => {
    expect(residentFromApplication(app({ status }))).toBeNull();
  });

  it('žiadosť bez izby nie je v registri', () => {
    expect(residentFromApplication(app({ assignedRoom: undefined }))).toBeNull();
  });

  it('obsadzujúce stavy a kapacita izby zodpovedajú backendu', () => {
    expect(OCCUPYING_STATUSES).toEqual(['PRIDELENE', 'UBYTOVANY']);
    expect(ROOM_CAPACITY).toBe(2);
  });
});
