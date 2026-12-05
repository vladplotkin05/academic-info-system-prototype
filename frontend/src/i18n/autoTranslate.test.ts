import { describe, expect, it } from 'vitest';
import { DICTIONARY, applyDomTranslation, translateString } from './autoTranslate';

describe('translateString', () => {
  it.each([
    ['Môj profil', 'EN', 'My Profile'],
    ['Môj profil', 'UA', 'Мій профіль'],
    ['Odhlásiť', 'EN', 'Log out'],
    ['Dokumenty', 'UA', 'Документи'],
    ['TECHNICKÁ UNIVERZITA V KOŠICIACH', 'EN', 'TECHNICAL UNIVERSITY OF KOŠICE'],
  ] as const)('%j (%s) → %j', (sk, lang, expected) => {
    expect(translateString(sk, lang)).toBe(expected);
  });

  it('dlhší kľúč má prednosť pred kratším (Odhlásiť sa ≠ Odhlásiť + sa)', () => {
    expect(translateString('Odhlásiť sa', 'EN')).toBe('Unregister');
    expect(translateString('Zavrieť detail študenta', 'EN')).toBe('Close student details');
  });

  it.each(['', '   '])('prázdny text %j sa nemení', (text) => {
    expect(translateString(text, 'EN')).toBe(text);
  });

  it('v slovenčine sa text nemení', () => {
    expect(translateString('Môj profil', 'SK')).toBe('Môj profil');
  });

  it('neznámy text ostane bez zmeny', () => {
    expect(translateString('Úplne neznáma veta 123', 'EN')).toBe('Úplne neznáma veta 123');
  });

  it.each([
    ['Môj profil', 'My Profile'],
    ['členstvo v štud. radách (Študentská rada ŠD)', 'membership in Student Dormitory Council'],
    ['členstvo v štud. polícii (Študentská polícia ŠD)', 'membership in Student Dormitory Police'],
  ])('už preložený text sa neprekladá druhýkrát: %j', (sk, enStart) => {
    const en = translateString(sk, 'EN');
    expect(en.startsWith(enStart)).toBe(true);
    expect(en).not.toMatch(/Profilee|Council \(Student Dormitory Council\)|Police \(Student Dormitory Police\)/);
  });

  it.each(['My Profile', 'Office hours', 'Student Dormitory Council'])(
    'už anglický text %j sa nemení (kľúč sa hľadá len ako celé slovo)',
    (en) => {
      expect(translateString(en, 'EN')).toBe(en);
    }
  );

  it('Úradné hodiny ubytovačky majú preklad', () => {
    expect(translateString('Úradné hodiny', 'EN')).toBe('Office hours');
    expect(translateString('Úradné hodiny', 'UA')).toBe('Години прийому');
  });

  it('nahradí viac výskytov v jednom texte', () => {
    expect(translateString('Dokumenty a Dokumenty', 'EN')).toBe('Documents a Documents');
  });
});

describe('slovník prekladov', () => {
  it('každý slovenský kľúč sa samostatne preloží presne na svoj preklad (EN aj UA)', () => {
    const mismatches = DICTIONARY.flatMap(([sk, en, ua]) => [
      ...(translateString(sk, 'EN') !== en ? [`EN: ${sk}`] : []),
      ...(translateString(sk, 'UA') !== ua ? [`UA: ${sk}`] : []),
    ]);
    expect(mismatches).toEqual([]);
  });

  it('každá položka má slovenský, anglický aj ukrajinský text', () => {
    const broken = DICTIONARY.filter(([sk, en, ua]) => !sk.trim() || !en.trim() || !ua.trim());
    expect(broken).toEqual([]);
  });

  it('slovenské kľúče sa neopakujú s rôznym prekladom', () => {
    const seen = new Map<string, string>();
    const conflicts: string[] = [];
    for (const [sk, en] of DICTIONARY) {
      if (seen.has(sk) && seen.get(sk) !== en) conflicts.push(sk);
      seen.set(sk, en);
    }
    expect(conflicts).toEqual([]);
  });
});

describe('applyDomTranslation', () => {
  it('preloží text aj placeholder a vráti ich späť do slovenčiny', () => {
    const root = document.createElement('div');
    root.innerHTML = '<span>Môj profil</span><input placeholder="Dokumenty" />';
    applyDomTranslation(root, 'EN');
    expect(root.querySelector('span')!.textContent).toBe('My Profile');
    expect(root.querySelector('input')!.getAttribute('placeholder')).toBe('Documents');
    applyDomTranslation(root, 'SK');
    expect(root.querySelector('span')!.textContent).toBe('Môj profil');
    expect(root.querySelector('input')!.getAttribute('placeholder')).toBe('Dokumenty');
  });

  it('nepreloží obsah označený data-no-translate (napr. mená a kódy)', () => {
    const root = document.createElement('div');
    root.innerHTML = '<span data-no-translate="true">Dokumenty</span>';
    applyDomTranslation(root, 'EN');
    expect(root.textContent).toBe('Dokumenty');
  });

  it('null root nič nerobí', () => {
    expect(() => applyDomTranslation(null, 'EN')).not.toThrow();
  });
});
