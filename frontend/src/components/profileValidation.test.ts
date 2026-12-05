import { describe, expect, it } from 'vitest';
import { ibanError, phoneError, sanitizeIbanInput, sanitizePhoneInput } from './StudentProfileModule';

describe('telefón — platné čísla v medzinárodnom formáte', () => {
  it.each([
    '+421905123456',
    '+421 905 123 456',
    '+421-905-123-456',
    '+420 601 123 456',
    '+380 44 123 4567',
    '+1 202 555 0143',
    '+49 30 1234567',
    '+43 1 234567890',
  ])('%s je platné', (phone) => {
    expect(phoneError(phone)).toBeNull();
  });
});

describe('telefón — neplatné vstupy', () => {
  it.each([
    ['', /povinné/],
    ['   ', /povinné/],
    ['0905123456', /predvoľbou/],
    ['905 123 456', /predvoľbou/],
    ['+0 905 123 456', /Neplatný formát/],
    ['+421 12', /Neplatný formát/],
    ['+421  905 123 456', /Neplatný formát/],
    ['+421--905123456', /Neplatný formát/],
    ['+421 905 123 456 789 012', /Neplatný formát/],
    ['+421 905 abc', /Neplatný formát/],
    ['+421-', /Neplatný formát/],
  ])('%j → chyba %s', (phone, message) => {
    expect(phoneError(phone)).toMatch(message);
  });
});

describe('telefón — filtrovanie pri písaní', () => {
  it.each([
    ['+421 abc 905-123', '+421 905-123'],
    ['09+05', '0905'],
    ['  +421', '+421'],
    ['+421--905', '+421-905'],
    ['abc', ''],
    ['+42+1', '+421'],
    ['(0905) 123', '0905 123'],
    ['+421   905', '+421 905'],
  ])('%j → %j', (input, expected) => {
    expect(sanitizePhoneInput(input)).toBe(expected);
  });
});

describe('IBAN — platné', () => {
  it.each([
    'SK8975000000004012345678',
    'SK3112000000198742637541',
    'DE89370400440532013000',
    'CZ6508000000192000145399',
    'AT611904300234573201',
    'GB29NWBK60161331926819',
    'FR1420041010050500013M02606',
  ])('%s je platný', (iban) => {
    expect(ibanError(iban)).toBeNull();
  });
});

describe('IBAN — neplatné', () => {
  it.each([
    ['', /povinný/],
    ['SK123', /SK \+ 22 číslic/],
    ['SK89750000000040123456789', /SK \+ 22 číslic/],
    ['SKAB75000000004012345678', /SK \+ 22 číslic/],
    ['1234567890123456', /Neplatný IBAN/],
    ['DE89', /Neplatný IBAN/],
    ['de89370400440532013000', /Neplatný IBAN/],
    ['SK89 7500 0000 0040 1234 5678', /SK \+ 22 číslic/],
    ['NEJAKYTEXT', /Neplatný IBAN/],
  ])('%j → chyba %s', (iban, message) => {
    expect(ibanError(iban)).toMatch(message);
  });

  it('chybová správa uvádza počet znakov za SK', () => {
    expect(ibanError('SK1234')).toContain('zadaných 4 znakov');
  });
});

describe('IBAN — normalizácia pri písaní', () => {
  it.each([
    ['sk89 7500 0000 0040 1234 5678', 'SK8975000000004012345678'],
    ['SK89-7500-0000', 'SK8975000000'],
    ['  de89 3704 ', 'DE893704'],
    ['sk89.7500/0000', 'SK8975000000'],
    ['ábc123', 'BC123'],
    ['A'.repeat(40), 'A'.repeat(34)],
  ])('%j → %j', (input, expected) => {
    expect(sanitizeIbanInput(input)).toBe(expected);
  });

  it('normalizovaný slovenský IBAN prejde validáciou', () => {
    expect(ibanError(sanitizeIbanInput('sk89 7500 0000 0040 1234 5678'))).toBeNull();
  });
});
