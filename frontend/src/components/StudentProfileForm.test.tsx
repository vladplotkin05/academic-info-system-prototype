import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { StudentProfileModule } from './StudentProfileModule';
import type { SessionUser } from '../types/ais';

vi.mock('../api/client', () => ({ apiFetch: vi.fn().mockResolvedValue(undefined) }));

const user: SessionUser = { studentId: 1, fullName: 'Jana Uhliarová', personalNumber: 'AIS2026001', role: 'STUDENT' };

function ProfileHarness({ phone = '+421 905 123 456', iban = 'SK8975000000004012345678' }: { phone?: string; iban?: string }) {
  const [profilePhone, setProfilePhone] = useState(phone);
  const [profileIban, setProfileIban] = useState(iban);
  const [subTab, setSubTab] = useState<'osobne' | 'bankove' | 'isic'>('bankove');
  return (
    <StudentProfileModule
      activeTab="profil"
      user={user}
      headerIdentity={{ badgeText: '', portalSubtitle: '', colorClass: '' }}
      profileSubTab={subTab}
      profilePhone={profilePhone}
      profilePersonalEmail="jana@example.com"
      profileIban={profileIban}
      profileAddress="Košice"
      consentAlumni={false}
      consentOffers={false}
      representativeName=""
      setProfileSubTab={setSubTab}
      setProfilePhone={setProfilePhone}
      setProfilePersonalEmail={() => undefined}
      setProfileIban={setProfileIban}
      setProfileAddress={() => undefined}
      setConsentAlumni={() => undefined}
      setConsentOffers={() => undefined}
      setRepresentativeName={() => undefined}
      notify={() => undefined}
    />
  );
}

const saveButton = () => screen.getByRole('button', { name: /Uložiť zmeny v profile/ });

describe('Profil — formulár kontaktov a IBAN', () => {
  it('s platnými údajmi je tlačidlo Uložiť aktívne', () => {
    render(<ProfileHarness />);
    expect(saveButton()).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('pri neplatnom IBAN zablokuje uloženie a zobrazí chybu pod poľom', async () => {
    render(<ProfileHarness />);
    const iban = screen.getByLabelText('IBAN');
    await userEvent.clear(iban);
    await userEvent.type(iban, 'sk12 3456');
    expect(iban).toHaveValue('SK123456');
    expect(iban).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/Slovenský IBAN má tvar SK \+ 22 číslic/)).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it('do telefónu nepustí písmená a pri neúplnom čísle zablokuje uloženie', async () => {
    render(<ProfileHarness />);
    const phone = screen.getByLabelText('Telefónny kontakt');
    await userEvent.clear(phone);
    await userEvent.type(phone, '+421 abc 90');
    expect(phone).toHaveValue('+421 90');
    expect(phone).toHaveAttribute('aria-invalid', 'true');
    expect(saveButton()).toBeDisabled();
  });
});
