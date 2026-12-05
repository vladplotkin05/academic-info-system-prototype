import { describe, expect, it } from 'vitest';
import type { UserRole } from '../types/ais';
import { ROLE_TABS, defaultTabForRole, getRoleVisibleTabs, isTabAllowed, type PortalTab } from './PortalNavigation';

const ALL_TABS = ['uvod', 'ubytovanie', 'zapis', 'terminy', 'studium', 'rozvrh', 'anketa', 'zaverecna_praca', 'tlacove_zostavy', 'spravy_ludia', 'eschranka', 'profil'];

// Očakávaná matica prístupu: rola × sekcia portálu (true = sekcia je v menu a dá sa otvoriť cez #/...)
const EXPECTED: Record<UserRole, string[]> = {
  STUDENT: ['uvod', 'ubytovanie', 'zapis', 'terminy', 'studium', 'rozvrh', 'anketa', 'zaverecna_praca', 'tlacove_zostavy', 'eschranka', 'profil'],
  TEACHER: ['uvod', 'terminy', 'studium', 'rozvrh', 'anketa', 'zaverecna_praca', 'spravy_ludia', 'eschranka', 'profil'],
  REGISTRAR: ['uvod', 'studium', 'spravy_ludia', 'eschranka', 'profil'],
  UBYTOVACKA: ['uvod', 'ubytovanie', 'rozvrh', 'eschranka', 'profil'],
  ADMIN: ALL_TABS,
};
const ROLES = Object.keys(EXPECTED) as UserRole[];

const cases = ROLES.flatMap((role) => ALL_TABS.map((tab) => [role, tab, EXPECTED[role].includes(tab)] as const));

describe('matica prístupu rola × sekcia', () => {
  it.each(cases)('%s → %s: povolené = %s', (role, tab, allowed) => {
    expect(isTabAllowed(role, tab)).toBe(allowed);
  });
});

describe('predvolená sekcia po prihlásení', () => {
  it.each([
    ['STUDENT', 'zapis'],
    ['TEACHER', 'studium'],
    ['REGISTRAR', 'uvod'],
    ['UBYTOVACKA', 'ubytovanie'],
    ['ADMIN', 'uvod'],
  ] as const)('%s začína na %s a tá sekcia je preňho povolená', (role, tab) => {
    expect(defaultTabForRole(role)).toBe(tab);
    expect(isTabAllowed(role, defaultTabForRole(role))).toBe(true);
  });
});

describe('poradie a filtrovanie menu', () => {
  const tabs: PortalTab[] = ALL_TABS.map((key) => ({ key, label: key.toUpperCase() }));

  it.each(ROLES)('%s: menu zachová poradie sekcií a obsahuje len povolené', (role) => {
    expect(getRoleVisibleTabs(tabs, role).map((t) => t.key)).toEqual(EXPECTED[role]);
  });

  it('ROLE_TABS neobsahuje neznáme sekcie ani duplicity', () => {
    for (const role of ROLES) {
      expect(ROLE_TABS[role].every((t) => ALL_TABS.includes(t))).toBe(true);
      expect(new Set(ROLE_TABS[role]).size).toBe(ROLE_TABS[role].length);
    }
  });

  it('neznáma sekcia nie je povolená žiadnej role', () => {
    for (const role of ROLES) expect(isTabAllowed(role, 'neexistuje')).toBe(false);
  });

  it('Môj profil a E-schránka sú dostupné každej role', () => {
    for (const role of ROLES) {
      expect(isTabAllowed(role, 'profil')).toBe(true);
      expect(isTabAllowed(role, 'eschranka')).toBe(true);
    }
  });
});
