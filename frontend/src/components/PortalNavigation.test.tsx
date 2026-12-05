import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PortalNavigation, defaultTabForRole, getRoleVisibleTabs, isTabAllowed, type PortalTab } from './PortalNavigation';

const tabs: PortalTab[] = [
  { key: 'zapis', label: 'Zápis' },
  { key: 'spravy_ludia', label: 'Správy a ľudia' },
];

describe('PortalNavigation', () => {
  it('shows role-appropriate sections and marks the active tab', () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <PortalNavigation tabs={tabs} activeTab="zapis" role="STUDENT" onSelect={onSelect} />
    );

    const navigation = screen.getByRole('navigation', { name: 'Navigácia MAIS' });
    expect(within(navigation).getByRole('button', { name: 'Zápis' })).toHaveAttribute('aria-current', 'page');
    expect(within(navigation).queryByRole('button', { name: 'Správy a ľudia' })).not.toBeInTheDocument();

    rerender(<PortalNavigation tabs={tabs} activeTab="spravy_ludia" role="REGISTRAR" onSelect={onSelect} />);
    expect(within(screen.getByRole('navigation', { name: 'Navigácia MAIS' })).getByRole('button', { name: 'Správy a ľudia' })).toBeInTheDocument();
  });

  it('hides student-only sections from dormitory staff, teacher and registrar', () => {
    const all: PortalTab[] = ['uvod', 'ubytovanie', 'zapis', 'terminy', 'studium', 'rozvrh', 'anketa', 'zaverecna_praca', 'tlacove_zostavy', 'spravy_ludia', 'eschranka', 'profil']
      .map((key) => ({ key, label: key }));
    expect(getRoleVisibleTabs(all, 'UBYTOVACKA').map((t) => t.key)).toEqual(['uvod', 'ubytovanie', 'rozvrh', 'eschranka', 'profil']);
    expect(isTabAllowed('TEACHER', 'ubytovanie')).toBe(false);
    expect(isTabAllowed('REGISTRAR', 'ubytovanie')).toBe(false);
    expect(isTabAllowed('REGISTRAR', 'anketa')).toBe(false);
    expect(isTabAllowed('REGISTRAR', 'zaverecna_praca')).toBe(false);
    expect(isTabAllowed('REGISTRAR', 'tlacove_zostavy')).toBe(false);
    expect(getRoleVisibleTabs(all, 'REGISTRAR').map((t) => t.key)).toEqual(['uvod', 'studium', 'spravy_ludia', 'eschranka', 'profil']);
    expect(isTabAllowed('STUDENT', 'spravy_ludia')).toBe(false);
    expect(defaultTabForRole('UBYTOVACKA')).toBe('ubytovanie');
  });

  it('renders only dormitory sections in the menu for UBYTOVACKA', () => {
    const all: PortalTab[] = [
      { key: 'uvod', label: 'Úvod' }, { key: 'ubytovanie', label: 'Ubytovanie' }, { key: 'zapis', label: 'Zápis' },
      { key: 'terminy', label: 'Termíny' }, { key: 'studium', label: 'Štúdium' }, { key: 'rozvrh', label: 'Úradné hodiny' },
      { key: 'anketa', label: 'Anketa' }, { key: 'zaverecna_praca', label: 'Záverečná práca' },
      { key: 'tlacove_zostavy', label: 'Tlačové zostavy' }, { key: 'spravy_ludia', label: 'Správy a ľudia' },
      { key: 'eschranka', label: 'E-schránka' }, { key: 'profil', label: 'Môj profil' },
    ];
    render(<PortalNavigation tabs={all} activeTab="ubytovanie" role="UBYTOVACKA" onSelect={vi.fn()} />);
    const nav = screen.getByRole('navigation', { name: 'Navigácia MAIS' });
    const labels = within(nav).getAllByRole('button').map((b) => b.textContent);
    expect(labels).toEqual(['Úvod', 'Ubytovanie', 'Úradné hodiny', 'E-schránka', 'Môj profil']);
    for (const hidden of ['Zápis', 'Termíny', 'Štúdium', 'Anketa', 'Záverečná práca']) {
      expect(within(nav).queryByRole('button', { name: hidden })).not.toBeInTheDocument();
    }
  });

  it('aktívna sekcia sa posunie do zorného poľa (mobilné menu)', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { rerender } = render(<PortalNavigation tabs={tabs} activeTab="zapis" role="STUDENT" onSelect={vi.fn()} />);
    rerender(<PortalNavigation tabs={tabs} activeTab="zapis" role="ADMIN" onSelect={vi.fn()} />);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'center' });
  });

  it('klik na sekciu zavolá onSelect s jej kľúčom', async () => {
    const onSelect = vi.fn();
    render(<PortalNavigation tabs={tabs} activeTab="zapis" role="ADMIN" onSelect={onSelect} />);
    screen.getByRole('button', { name: 'Správy a ľudia' }).click();
    expect(onSelect).toHaveBeenCalledWith('spravy_ludia');
  });
});
