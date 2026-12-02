import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PortalNavigation, type PortalTab } from './PortalNavigation';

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
});
