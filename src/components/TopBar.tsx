import React, { useState } from 'react';
import { Download, LogOut } from 'lucide-react';
import type { NavSection } from '../types/bi';
import { SECTION_TITLES } from '../lib/formatters';
import { GeometryGlyph } from './GeometryIcons';

interface TopBarProps {
  activeSection: NavSection;
  onSelectHome: () => void;
  onExportCsv: () => void;
  userName: string;
  onSignOut: () => void;
}

/**
 * Minimalist single-row floating architectural header (3-zone contract):
 * [Brand wordmark] — [Contextual plane path] — [Single primary action]
 */
export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onSelectHome,
  onExportCsv,
  userName,
  onSignOut,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <header className="h-16 sticky top-0 z-40 bg-[#EEF2F6]/86 dark:bg-[#03060B]/84 backdrop-blur-xl border-b border-slate-300/60 dark:border-slate-800/90">
      <div className="h-full max-w-[1440px] mx-auto px-4 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark + geometric emblem (single line, no subtitle/badge) */}
        <button
          type="button"
          onClick={onSelectHome}
          className="inline-flex items-center gap-2.5 text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 focus-visible:outline-offset-4 rounded"
        >
          <GeometryGlyph section="brand" className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <span className="font-display text-lg font-bold tracking-tight">KME BI</span>
        </button>

        {/* Zone 2: Quiet single-line spatial coordinate breadcrumb */}
        <nav
          aria-label="Current plane"
          className="hidden md:flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 min-w-0"
        >
          <button
            type="button"
            onClick={onSelectHome}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Workspace
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            /
          </span>
          <span className="font-display font-medium text-sm text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
            {SECTION_TITLES[activeSection]}
          </span>
        </nav>

        {/* Zone 3: Primary action + clean stakeholder identity mark */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden sm:flex items-center gap-2.5">
            {!imgFailed ? (
              <img
                src={`${import.meta.env.BASE_URL}src/assets/images/avatar_stakeholder_1797424973670.jpg`}
                alt={userName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-8 w-8 rounded-lg object-cover border border-slate-300/80 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="h-8 w-8 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                {userName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className="hidden lg:inline text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
              {userName}
            </span>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="kme-facet inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-400 focus-visible:outline-offset-2"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out of all KME apps"
            aria-label="Sign out"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
