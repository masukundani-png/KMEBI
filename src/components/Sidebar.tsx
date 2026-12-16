import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  Calculator,
  FolderKanban,
  Package,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import type { NavSection, SystemSyncStatus } from '../types/bi';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  syncStatuses: SystemSyncStatus[];
  alertCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
  { id: 'hr', label: 'Human Resources', icon: Users },
  { id: 'bookkeeping', label: 'Bookkeeping', icon: Calculator },
  { id: 'crm', label: 'CRM Pipeline', icon: Briefcase },
  { id: 'projects', label: 'Project Management', icon: FolderKanban },
  { id: 'inventory', label: 'Inventory', icon: Package },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  syncStatuses,
  alertCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const handleNav = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white/92 dark:bg-[#080B14]/92 backdrop-blur-xl border-r border-slate-200/80 dark:border-white/[0.08]">
      <div>
        {/* Brand Zone: single text element wordmark */}
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-200/80 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-500 rounded"
          >
            KME BI
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Systems navigation" className="px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const sync = syncStatuses.find((s) => s.system === item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-sky-500 ${
                  isActive
                    ? 'bg-sky-50 text-sky-700 border-sky-200/70 dark:bg-sky-500/12 dark:text-sky-300 dark:border-sky-400/25'
                    : 'border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </span>
                {sync && (
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      sync.syncState === 'attention'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {sync.recordsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mx-4 border-t border-slate-200/80 dark:border-white/[0.07]" />

        {/* Threshold Configuration */}
        <div className="px-3 py-4">
          <button
            type="button"
            onClick={() => handleNav('thresholds')}
            className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-sky-500 ${
              activeSection === 'thresholds'
                ? 'bg-sky-50 text-sky-700 border-sky-200/70 dark:bg-sky-500/12 dark:text-sky-300 dark:border-sky-400/25'
                : 'border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-100'
            }`}
          >
            <span className="flex items-center gap-3">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
              <span className="whitespace-nowrap">Alert Rules</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {alertCount} active
            </span>
          </button>
        </div>

        {/* Connected Feeds Summary */}
        <div className="px-6 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
            <Activity className="h-3.5 w-3.5 text-sky-500" />
            <span>Connected Feeds</span>
          </div>
          <div className="space-y-2">
            {syncStatuses.map((s) => (
              <div key={s.system} className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 truncate">{s.label}</span>
                <span
                  className={`font-mono tabular-nums ${
                    s.syncState === 'attention'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {s.syncState === 'attention' ? 'Review' : 'Synced'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stakeholder Profile */}
      <div className="p-4 border-t border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-3">
          {!imgFailed ? (
            <img
              src="/src/assets/images/avatar_stakeholder_1797424973670.jpg"
              alt="Claire Bennett portrait"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-white/15 shrink-0"
            />
          ) : (
            <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-white/10 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
              CB
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
              Claire Bennett
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              VP Operations · Stakeholder
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
};
