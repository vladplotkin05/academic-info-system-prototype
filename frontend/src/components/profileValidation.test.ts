import { describe, expect, it } from 'vitest';
import { ibanError, phoneError, sanitizeIbanInput, sanitizePhoneInput } from './StudentProfileModule';

describe('Profil — telefón a IBAN', () => {
  it('do telefónu nepustí písmená a + povolí len na začiatku', () => {
    expect(sanitizePhoneInput('+421 abc 905-123')).toBe('+421 905-123');
    expect(sanitizePhoneInput('09+05')).toBe('0905');
    expect(phoneError('+421 905 123 456')).toBeNull();
    expect(phoneError('0905 123 456')).not.toBeNull();
    expect(phoneError('+421 12')).not.toBeNull();
  });

  it('IBAN prevedie na veľké písmená bez medzier a kontroluje formát', () => {
    expect(sanitizeIbanInput('sk89 7500 0000 0040 1234 5678')).toBe('SK8975000000004012345678');
    expect(ibanError('SK8975000000004012345678')).toBeNull();
    expect(ibanError('SK89750000')).not.toBeNull();
    expect(ibanError('DE89370400440532013000')).toBeNull();
    expect(ibanError('NEJAKYTEXT')).not.toBeNull();
  });
});
