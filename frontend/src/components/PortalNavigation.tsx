import React, { useEffect, useRef } from 'react';
import type { UserRole } from '../types/ais';

export interface PortalTab {
  key: string;
  label: string;
}

/**
 * Ktoré sekcie portálu vidí ktorá rola. Rovnaký zoznam používa aj hash-routing,
 * takže na nepovolenú sekciu sa nedá dostať ani ručným zadaním URL (#/zapis …).
 */
export const ROLE_TABS: Record<UserRole, string[]> = {
  STUDENT: ['uvod', 'ubytovanie', 'zapis', 'terminy', 'studium', 'rozvrh', 'anketa', 'zaverecna_praca', 'tlacove_zostavy', 'eschranka', 'profil'],
  TEACHER: ['uvod', 'terminy', 'studium', 'rozvrh', 'anketa', 'zaverecna_praca', 'spravy_ludia', 'eschranka', 'profil'],
  REGISTRAR: ['uvod', 'studium', 'spravy_ludia', 'eschranka', 'profil'],
  UBYTOVACKA: ['uvod', 'ubytovanie', 'rozvrh', 'eschranka', 'profil'],
  ADMIN: ['uvod', 'ubytovanie', 'zapis', 'terminy', 'studium', 'rozvrh', 'anketa', 'zaverecna_praca', 'tlacove_zostavy', 'spravy_ludia', 'eschranka', 'profil'],
};

const DEFAULT_TAB: Record<UserRole, string> = {
  STUDENT: 'zapis',
  TEACHER: 'studium',
  REGISTRAR: 'uvod',
  UBYTOVACKA: 'ubytovanie',
  ADMIN: 'uvod',
};

export const isTabAllowed = (role: UserRole, tab: string): boolean => (ROLE_TABS[role] ?? ROLE_TABS.STUDENT).includes(tab);
export const defaultTabForRole = (role: UserRole): string => DEFAULT_TAB[role] ?? 'uvod';

export function getRoleVisibleTabs(tabs: PortalTab[], role: UserRole): PortalTab[] {
  return tabs.filter((tab) => isTabAllowed(role, tab.key));
}

interface PortalNavigationProps {
  tabs: PortalTab[];
  activeTab: string;
  role: UserRole;
  onSelect: (tab: string) => void;
}

export function PortalNavigation({ tabs, activeTab, role, onSelect }: PortalNavigationProps) {
  const activeRef = useRef<HTMLButtonElement | null>(null);
  // Na mobile je menu jeden posúvateľný riadok – aktívnu sekciu posunieme do zorného poľa
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [activeTab]);

  return (
    <nav aria-label="Navigácia MAIS" className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 border-t border-blue-400/30 shadow-inner">
      <div
        data-testid="portal-nav-list"
        className="max-w-7xl mx-auto px-2 sm:px-4 flex flex-nowrap md:flex-wrap items-center overflow-x-auto md:overflow-visible no-scrollbar"
      >
        {getRoleVisibleTabs(tabs, role).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              ref={active ? activeRef : undefined}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelect(tab.key)}
              className={`shrink-0 px-3 lg:px-3 py-3 md:py-2.5 text-[12px] md:text-[11.5px] font-extrabold whitespace-nowrap transition border-r border-blue-500/30 ${
                active ? 'bg-slate-900 text-white shadow-inner' : 'text-white hover:bg-white/15'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
