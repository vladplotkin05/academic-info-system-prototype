import React from 'react';
import { Award, Building2, GraduationCap, LogOut, ShieldCheck, UserCheck, Users } from 'lucide-react';
import type { SessionUser } from '../types/ais';
import { LiveClock } from './LiveClock';
import { PortalNavigation, type PortalTab } from './PortalNavigation';

export interface PortalHeaderIdentity {
  badgeText: string;
  portalSubtitle: string;
  colorClass: string;
}

export interface FacultyLink {
  code: string;
  title: string;
}

interface PortalHeaderProps {
  user: SessionUser;
  identity: PortalHeaderIdentity;
  activeTab: string;
  tabs: PortalTab[];
  selectedPeriod: 'ZS' | 'LS' | 'ALL';
  language: 'SK' | 'EN' | 'UA';
  selectedFaculty: string;
  facultyLinks: FacultyLink[];
  tr: (key: string) => string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
  onPeriodChange: (period: 'ZS' | 'LS' | 'ALL') => void;
  onLanguageChange: (language: 'SK' | 'EN' | 'UA') => void;
  onFacultyChange: (faculty: FacultyLink) => void;
}

export function PortalHeader({
  user,
  identity,
  activeTab,
  tabs,
  selectedPeriod,
  language,
  selectedFaculty,
  facultyLinks,
  tr,
  onTabChange,
  onLogout,
  onPeriodChange,
  onLanguageChange,
  onFacultyChange,
}: PortalHeaderProps) {
  const RoleIcon = user.role === 'STUDENT'
    ? GraduationCap
    : user.role === 'TEACHER'
      ? Award
      : user.role === 'UBYTOVACKA'
        ? Building2
        : ShieldCheck;

  return (
    <>
      <div className="no-print bg-slate-950 text-slate-300 text-[11px] px-3 sm:px-4 py-1.5 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="hidden md:block" data-testid="last-login">
            {tr('lastLogin')}: <strong className="text-white">6. 11. 2026, 20:40</strong> • {tr('loggedUser')}:{' '}
            <strong className="text-blue-400">{user.fullName} ({user.personalNumber})</strong> [{user.role}]
          </div>
          <div className="flex items-center gap-3 md:gap-4 min-w-0 w-full md:w-auto justify-between md:justify-end">
            <span className={`flex items-center gap-1.5 ${identity.colorClass} font-semibold min-w-0`} title={identity.badgeText}>
              <RoleIcon className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{identity.badgeText}</span>
            </span>
            <button
              type="button"
              onClick={() => onTabChange('profil')}
              className={`font-bold flex items-center gap-1 px-2 py-0.5 rounded transition ${
                activeTab === 'profil' ? 'bg-blue-600 text-white' : 'text-blue-300 hover:text-white underline'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{tr('profil')}</span>
            </button>
            <button type="button" onClick={onLogout} aria-label={tr('logout')} className="text-rose-400 hover:text-rose-300 font-bold flex items-center gap-1 shrink-0">
              <LogOut className="w-3 h-3" /> <span className="hidden sm:inline">{tr('logout')}</span>
            </button>
          </div>
        </div>
      </div>

      <header className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 md:py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 md:w-12 md:h-12 rounded-xl bg-gradient-to-b from-blue-500 to-indigo-700 border-2 border-white/80 shadow-md flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 md:w-7 md:h-7 text-white" />
            </div>
            <div>
              <div className="text-xl md:text-2xl font-black tracking-wider text-white leading-none">MAIS <span className="text-blue-400">TUKE</span></div>
              <div className="text-xs font-extrabold tracking-widest uppercase text-slate-300 mt-0.5">{identity.portalSubtitle}</div>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-1.5 min-w-0 max-w-full">
            <div className="hidden md:flex items-center gap-2.5">
              <div className="w-7 h-7 rounded border border-blue-400/50 bg-blue-500/20 flex items-center justify-center font-bold text-xs text-blue-300">TU</div>
              <div className="text-xs font-bold tracking-wider uppercase leading-tight text-slate-100">TECHNICKÁ UNIVERZITA V KOŠICIACH</div>
            </div>
            <div className="flex flex-wrap items-center gap-2 md:gap-3 text-[11px] text-slate-200 md:mt-1">
              <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                <span className="hidden sm:inline">{tr('acadYear')}:</span>
                {(['ZS', 'LS', 'ALL'] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => onPeriodChange(period)}
                    className={`px-2 py-0.5 rounded font-bold transition ${
                      selectedPeriod === period
                        ? period === 'ALL' ? 'bg-emerald-600 text-white shadow' : 'bg-blue-500 text-white shadow'
                        : period === 'ALL' ? 'bg-emerald-600/40 text-emerald-100 hover:bg-emerald-600/70' : 'bg-white/10 hover:bg-white/20'
                    }`}
                  >
                    {period === 'ALL' ? '2026/2027 (Všetky)' : period}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 border-l border-white/20 pl-2 md:pl-3">
                {(['SK', 'EN', 'UA'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onLanguageChange(option)}
                    className={`px-2 py-0.5 rounded text-[11px] font-extrabold transition ${
                      option === language ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <PortalNavigation tabs={tabs} activeTab={activeTab} role={user.role} onSelect={onTabChange} />

        <div className="hidden md:block bg-slate-800 text-slate-200 text-[11px] border-t border-slate-700" data-testid="faculty-bar">
          <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              {facultyLinks.map((faculty) => (
                <button
                  key={faculty.code}
                  type="button"
                  title={faculty.title}
                  onClick={() => onFacultyChange(faculty)}
                  className={`font-bold hover:text-blue-300 transition ${selectedFaculty === faculty.code ? 'underline text-blue-400' : ''}`}
                >
                  {faculty.code}
                </button>
              ))}
              <span className="text-white/30">|</span>
              <button type="button" onClick={() => onTabChange('tlacove_zostavy')} className="hover:underline font-semibold">Dokumenty</button>
              <button type="button" onClick={() => onTabChange('profil')} className="hover:underline font-semibold">{tr('profil')}</button>
            </div>
            <LiveClock className="font-mono font-bold tracking-wide text-blue-300" />
          </div>
        </div>
      </header>
    </>
  );
}
