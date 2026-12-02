import React from 'react';
import type { UserRole } from '../types/ais';

export interface PortalTab {
  key: string;
  label: string;
}

const STAFF_ROLES: UserRole[] = ['TEACHER', 'REGISTRAR', 'ADMIN'];

export function getRoleVisibleTabs(tabs: PortalTab[], role: UserRole): PortalTab[] {
  if (STAFF_ROLES.includes(role)) return tabs;
  return tabs.filter((tab) => tab.key !== 'spravy_ludia');
}

interface PortalNavigationProps {
  tabs: PortalTab[];
  activeTab: string;
  role: UserRole;
  onSelect: (tab: string) => void;
}

export function PortalNavigation({ tabs, activeTab, role, onSelect }: PortalNavigationProps) {
  return (
    <nav aria-label="Navigácia MAIS" className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 border-t border-blue-400/30 shadow-inner">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 flex flex-wrap items-center">
        {getRoleVisibleTabs(tabs, role).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelect(tab.key)}
              className={`px-2.5 lg:px-3 py-2.5 text-[11.5px] font-extrabold whitespace-nowrap transition border-r border-blue-500/30 ${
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
