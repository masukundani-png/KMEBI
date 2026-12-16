import React from 'react';
import type { ExecutiveSnapshot, NavSection } from '../types/bi';
import { formatCurrency } from '../lib/formatters';
import { GeometryGlyph } from './GeometryIcons';

interface GeometricNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  snapshot: ExecutiveSnapshot | null;
}

interface PlaneTile {
  id: NavSection;
  index: string;
  label: string;
  readout: string;
  attention?: boolean;
}

/**
 * Replaces a conventional left sidebar with a calibrated horizontal geometric
 * plane matrix. Each tile sits in a recessed Plane-1 channel and lifts to Plane-3
 * with a controlled blue rim when selected.
 */
export const GeometricNav: React.FC<GeometricNavProps> = ({
  activeSection,
  onSelectSection,
  snapshot,
}) => {
  const tiles: PlaneTile[] = [
    {
      id: 'overview',
      index: '00',
      label: 'Overview',
      readout: snapshot ? `${snapshot.alerts.length} alerts` : '—',
    },
    {
      id: 'bookkeeping',
      index: '01',
      label: 'Bookkeeping',
      readout: snapshot ? formatCurrency(snapshot.kpis.bookkeeping.cashBalance, true) : '—',
      attention: snapshot
        ? snapshot.syncStatuses.some((s) => s.system === 'bookkeeping' && s.syncState === 'attention')
        : false,
    },
    {
      id: 'crm',
      index: '02',
      label: 'CRM',
      readout: snapshot ? formatCurrency(snapshot.kpis.crm.pipelineTotal, true) : '—',
    },
    {
      id: 'projects',
      index: '03',
      label: 'Projects',
      readout: snapshot ? `${snapshot.kpis.projects.onTimeRatePct}% on time` : '—',
      attention: snapshot
        ? snapshot.syncStatuses.some((s) => s.system === 'projects' && s.syncState === 'attention')
        : false,
    },
    {
      id: 'inventory',
      index: '04',
      label: 'Inventory',
      readout: snapshot ? `${snapshot.kpis.inventory.fillRatePct}% fill` : '—',
      attention: snapshot
        ? snapshot.syncStatuses.some((s) => s.system === 'inventory' && s.syncState === 'attention')
        : false,
    },
    {
      id: 'hr',
      index: '05',
      label: 'HR Core',
      readout: snapshot ? `${snapshot.kpis.hr.totalHeadcount} staff` : '—',
      attention: snapshot
        ? snapshot.syncStatuses.some((s) => s.system === 'hr' && s.syncState === 'attention')
        : false,
    },
    {
      id: 'thresholds',
      index: '06',
      label: 'Alert Rules',
      readout: '5 limits',
    },
  ];

  return (
    <nav
      aria-label="Spatial plane navigation"
      className="kme-well rounded-xl p-1.5 overflow-x-auto"
    >
      <div className="grid grid-flow-col auto-cols-[minmax(128px,1fr)] lg:grid-flow-row lg:grid-cols-7 gap-1.5 min-w-max lg:min-w-0">
        {tiles.map((tile) => {
          const isActive = activeSection === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectSection(tile.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group relative kme-lift text-left px-3.5 py-2.5 rounded-lg min-h-[56px] flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-blue-500 focus-visible:outline-offset-1 ${
                isActive
                  ? 'kme-plane-active'
                  : 'kme-plane hover:border-blue-500/35 dark:hover:border-blue-400/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="inline-flex items-center gap-2 min-w-0">
                  <GeometryGlyph
                    section={tile.id}
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-300'
                    }`}
                  />
                  <span
                    className={`font-display text-xs font-semibold whitespace-nowrap truncate ${
                      isActive
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tile.label}
                  </span>
                </span>
                <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                  {tile.index}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 mt-1.5 w-full">
                <span
                  className={`font-mono text-[11px] tabular-nums truncate ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-300 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tile.readout}
                </span>
                {tile.attention && (
                  <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 shrink-0">
                    Review
                  </span>
                )}
              </div>

              {/* Crisp active bottom datum hairline */}
              {isActive && (
                <span
                  className="pointer-events-none absolute bottom-0 left-3 right-3 h-[2px] bg-blue-600 dark:bg-blue-400"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
