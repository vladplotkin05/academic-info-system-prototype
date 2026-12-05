import type { ComponentProps } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PortalHeader } from './PortalHeader';
import type { SessionUser } from '../types/ais';

const user: SessionUser = { studentId: 1, fullName: 'Jana Uhliarová', personalNumber: 'AIS2026001', role: 'STUDENT' };
const tabs = [
  { key: 'uvod', label: 'Úvod' },
  { key: 'zapis', label: 'Zápis' },
  { key: 'spravy_ludia', label: 'Správy a ľudia' },
  { key: 'profil', label: 'Môj profil' },
];

function renderHeader(over: Partial<ComponentProps<typeof PortalHeader>> = {}) {
  const props = {
    user,
    identity: { badgeText: 'Informatika / FEI / 1. rok (Ing.)', portalSubtitle: 'ŠTUDENT', colorClass: 'text-emerald-400' },
    activeTab: 'zapis',
    tabs,
    selectedPeriod: 'ZS' as const,
    language: 'SK' as const,
    selectedFaculty: 'FEI',
    facultyLinks: [{ code: 'FEI', title: 'Fakulta elektrotechniky a informatiky' }],
    tr: (k: string) => ({ logout: 'Odhlásiť', profil: 'Môj profil', acadYear: 'Aktuálny akad. rok', lastLogin: 'Posledné prihlásenie', loggedUser: 'Prihlásený používateľ' } as Record<string, string>)[k] ?? k,
    onTabChange: vi.fn(),
    onLogout: vi.fn(),
    onPeriodChange: vi.fn(),
    onLanguageChange: vi.fn(),
    onFacultyChange: vi.fn(),
    ...over,
  };
  render(<PortalHeader {...props} />);
  return props;
}

describe('PortalHeader — mobilné rozloženie', () => {
  it('riadok s posledným prihlásením a lišta fakúlt sú na mobile skryté (hidden md:…)', () => {
    renderHeader();
    expect(screen.getByTestId('last-login')).toHaveClass('hidden', 'md:block');
    expect(screen.getByTestId('faculty-bar')).toHaveClass('hidden', 'md:block');
  });

  it('menu je na mobile jeden posúvateľný riadok, na desktope sa zalamuje', () => {
    renderHeader();
    const list = screen.getByTestId('portal-nav-list');
    expect(list).toHaveClass('flex-nowrap', 'overflow-x-auto', 'md:flex-wrap');
  });

  it('dlhý text roly sa skráti a celý je v title', () => {
    renderHeader();
    expect(screen.getByTitle('Informatika / FEI / 1. rok (Ing.)')).toBeInTheDocument();
  });

  it('odhlásenie má prístupný názov aj keď je na mobile len ikona', async () => {
    const props = renderHeader();
    await userEvent.click(screen.getByRole('button', { name: 'Odhlásiť' }));
    expect(props.onLogout).toHaveBeenCalledTimes(1);
  });

  it('prepnutie semestra a jazyka volá callbacky', async () => {
    const props = renderHeader();
    await userEvent.click(screen.getByRole('button', { name: 'LS' }));
    await userEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(props.onPeriodChange).toHaveBeenCalledWith('LS');
    expect(props.onLanguageChange).toHaveBeenCalledWith('EN');
  });

  it('študent nevidí v menu sekciu Správy a ľudia, aktívna sekcia je označená', () => {
    renderHeader();
    const nav = screen.getByRole('navigation', { name: 'Navigácia MAIS' });
    expect(within(nav).queryByRole('button', { name: 'Správy a ľudia' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Zápis' })).toHaveAttribute('aria-current', 'page');
  });
});
