import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Search,
  XCircle,
} from 'lucide-react';
import type {
  CrossSystemEvent,
  ExecutiveAlert,
  ExecutiveSnapshot,
  NavSection,
  SystemKey,
} from '../types/bi';
import { formatCurrency, getSeverityStyle, SYSTEM_LABELS } from '../lib/formatters';
import { ArcGauge, MultiSeriesChart, SystemTopologyMap } from './Charts';

interface OverviewViewProps {
  snapshot: ExecutiveSnapshot;
  onNavigate: (section: NavSection) => void;
  onExecuteAlertAction: (alert: ExecutiveAlert) => Promise<void>;
  onInspectEvent: (event: CrossSystemEvent) => void;
  busyActionId: string | null;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  snapshot,
  onNavigate,
  onExecuteAlertAction,
  onInspectEvent,
  busyActionId,
}) => {
  const [eventFilter, setEventFilter] = useState<'all' | SystemKey>('all');
  const [eventSearch, setEventSearch] = useState('');
  const [showPipelineSeries, setShowPipelineSeries] = useState(true);

  const activeSeries = snapshot.series[snapshot.timeframe] || snapshot.series['30d'];

  const filteredEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    return snapshot.events.filter((evt) => {
      if (eventFilter !== 'all' && evt.system !== eventFilter) return false;
      if (!q) return true;
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.detail.toLowerCase().includes(q) ||
        SYSTEM_LABELS[evt.system].toLowerCase().includes(q)
      );
    });
  }, [snapshot.events, eventFilter, eventSearch]);

  const systemPulseCards: {
    key: SystemKey;
    title: string;
    metric: string;
    subline: string;
    status: 'nominal' | 'warning' | 'critical';
  }[] = [
    {
      key: 'bookkeeping',
      title: 'Bookkeeping',
      metric: formatCurrency(snapshot.kpis.bookkeeping.revenue, true),
      subline: `${snapshot.kpis.bookkeeping.netMarginPct}% margin · ${snapshot.kpis.bookkeeping.runwayMonths}m runway`,
      status: snapshot.kpis.bookkeeping.arOverdueTotal > 0 ? 'warning' : 'nominal',
    },
    {
      key: 'crm',
      title: 'CRM Pipeline',
      metric: formatCurrency(snapshot.kpis.crm.pipelineTotal, true),
      subline: `${formatCurrency(snapshot.kpis.crm.weightedForecast, true)} weighted · ${snapshot.kpis.crm.activeDeals} active`,
      status: 'nominal',
    },
    {
      key: 'projects',
      title: 'Project Delivery',
      metric: `${snapshot.kpis.projects.onTimeRatePct}%`,
      subline: `${snapshot.kpis.projects.activeCount} active · ${snapshot.kpis.projects.atRiskCount} review`,
      status: snapshot.kpis.projects.atRiskCount > 1 ? 'warning' : 'nominal',
    },
    {
      key: 'inventory',
      title: 'Inventory',
      metric: `${snapshot.kpis.inventory.fillRatePct}%`,
      subline: `${formatCurrency(snapshot.kpis.inventory.totalValuation, true)} value · ${snapshot.kpis.inventory.lowStockCount + snapshot.kpis.inventory.stockoutCount} risk SKUs`,
      status:
        snapshot.kpis.inventory.fillRatePct < snapshot.thresholds.minInventoryFillRatePct
          ? 'critical'
          : 'nominal',
    },
    {
      key: 'hr',
      title: 'Human Resources',
      metric: String(snapshot.kpis.hr.totalHeadcount),
      subline: `${snapshot.kpis.hr.utilizationPct}% utilized · ${snapshot.kpis.hr.openRequisitions} open reqs`,
      status: snapshot.kpis.hr.openRequisitions >= 4 ? 'warning' : 'nominal',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 5-System Unified Command Strip */}
      <section
        aria-label="Connected systems summary"
        className="kme-panel rounded-xl overflow-hidden"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-white/[0.07]">
          {systemPulseCards.map((card) => {
            const sev = getSeverityStyle(card.status);
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onNavigate(card.key)}
                className="group text-left p-5 hover:bg-sky-50/50 dark:hover:bg-sky-500/[0.06] transition-colors focus-visible:outline-2 focus-visible:outline-sky-500"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {card.title}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-sky-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
                    {card.metric}
                  </span>
                  <span className={`text-xs font-medium ${sev.textClass}`}>{sev.label}</span>
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                  {card.subline}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary Analytical Row: Revenue Trajectory + Interactive 5-System Topology */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Dominant Focal Anchor */}
        <section className="xl:col-span-7 kme-panel rounded-xl p-6 relative flex flex-col justify-between">
          {/* Subtle architectural corner reticles */}
          <span className="pointer-events-none absolute top-2.5 left-2.5 h-2.5 w-2.5 border-t border-l border-slate-300 dark:border-sky-400/35" aria-hidden="true" />
          <span className="pointer-events-none absolute top-2.5 right-2.5 h-2.5 w-2.5 border-t border-r border-slate-300 dark:border-sky-400/35" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 border-b border-l border-slate-300 dark:border-sky-400/35" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 border-b border-r border-slate-300 dark:border-sky-400/35" aria-hidden="true" />

          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Revenue, Operating Burn &amp; Sales Pipeline
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Consolidated Bookkeeping ledger vs. CRM weighted pipeline trajectory
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span className="h-2 w-2 rounded-xs bg-sky-400" aria-hidden="true" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span className="h-2 w-2 rounded-xs bg-slate-500" aria-hidden="true" />
                Expenses
              </span>
              <button
                type="button"
                onClick={() => setShowPipelineSeries((v) => !v)}
                className={`inline-flex items-center gap-1.5 transition-opacity whitespace-nowrap shrink-0 ${
                  showPipelineSeries
                    ? 'text-slate-700 dark:text-slate-300'
                    : 'text-slate-400 dark:text-slate-500 line-through'
                }`}
              >
                <span className="h-2 w-2 rounded-xs bg-emerald-500" aria-hidden="true" />
                CRM Pipeline
              </button>
            </div>
          </div>

          <MultiSeriesChart data={activeSeries} showPipeline={showPipelineSeries} />

          <div className="mt-5 pt-4 border-t border-slate-200/70 dark:border-white/[0.07] grid grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Cash On Hand</span>
              <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                {formatCurrency(snapshot.kpis.bookkeeping.cashBalance)}
              </div>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Overdue AR</span>
              <div className="font-mono tabular-nums text-sm font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                {formatCurrency(snapshot.kpis.bookkeeping.arOverdueTotal)}
              </div>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Monthly Payroll</span>
              <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                {formatCurrency(snapshot.kpis.hr.monthlyPayroll)}
              </div>
            </div>
          </div>
        </section>

        {/* Cross-System Operational Topology */}
        <section className="xl:col-span-5 kme-panel rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Cross-System Data Topology
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live operational linkages across all five modules — click a node to drill in
            </p>
          </div>
          <div className="my-2">
            <SystemTopologyMap snapshot={snapshot} onSelectSystem={onNavigate} />
          </div>
          <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.07] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            <span>Stream Cycles: {snapshot.liveTickCount}</span>
            <span>Active Modules: 5 / 5</span>
          </div>
        </section>
      </div>

      {/* Radial Efficiency Telemetry Strip */}
      <section
        aria-label="Operational efficiency ratios"
        className="kme-panel rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6"
      >
        <ArcGauge
          label="Net Operating Margin"
          valuePct={snapshot.kpis.bookkeeping.netMarginPct}
          detail={`${formatCurrency(snapshot.kpis.bookkeeping.expenses, true)} expenses`}
          tone="sky"
        />
        <ArcGauge
          label="Workforce Utilization"
          valuePct={snapshot.kpis.hr.utilizationPct}
          detail={`${snapshot.kpis.hr.totalHeadcount} active staff`}
          tone="emerald"
        />
        <ArcGauge
          label="On-Time Delivery"
          valuePct={snapshot.kpis.projects.onTimeRatePct}
          detail={`${snapshot.kpis.projects.activeCount} active projects`}
          tone={snapshot.kpis.projects.atRiskCount > 1 ? 'amber' : 'sky'}
        />
        <ArcGauge
          label="Inventory Fill Rate"
          valuePct={snapshot.kpis.inventory.fillRatePct}
          detail={`Floor: ${snapshot.thresholds.minInventoryFillRatePct}% target`}
          tone={
            snapshot.kpis.inventory.fillRatePct < snapshot.thresholds.minInventoryFillRatePct
              ? 'red'
              : 'emerald'
          }
        />
      </section>

      {/* Bottom Row: Executive Attention Queue + Real-Time Cross-System Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-5 kme-panel rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Actionable Executive Alerts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Cross-system threshold breaches requiring sign-off
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {snapshot.alerts.length} open
            </span>
          </div>

          {snapshot.alerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                All connected systems within thresholds
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                No overdue invoices, stockout risks, or budget overruns detected.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06] overflow-y-auto max-h-[340px] pr-1">
              {snapshot.alerts.map((alert) => {
                const isCritical = alert.severity === 'critical';
                const isBusy = busyActionId === alert.id;
                return (
                  <div key={alert.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                          {isCritical ? (
                            <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                          )}
                          <span
                            className={`font-medium ${
                              isCritical
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {isCritical ? 'Critical' : 'Warning'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            {alert.affectedSystems.map((s) => SYSTEM_LABELS[s]).join(' → ')}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {alert.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {alert.summary}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-white mb-2">
                          {alert.metricValue}
                        </div>
                        <button
                          type="button"
                          onClick={() => onExecuteAlertAction(alert)}
                          disabled={isBusy}
                          className="px-3 py-1.5 text-xs font-medium text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/15 border border-sky-200/70 dark:border-sky-400/25 hover:bg-sky-100 dark:hover:bg-sky-500/25 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-sky-500"
                        >
                          {isBusy ? 'Applying...' : alert.actionLabel}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Live Cross-System Event Feed */}
        <section className="xl:col-span-7 kme-panel rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Real-Time Cross-System Feed
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live operational telemetry streamed across all five modules
              </p>
            </div>
            <div className="relative w-full sm:w-52">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Filter events..."
                aria-label="Filter live events"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.06] rounded-lg mb-4 w-fit">
            {(['all', 'hr', 'bookkeeping', 'crm', 'projects', 'inventory'] as const).map(
              (sys) => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => setEventFilter(sys)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    eventFilter === sys
                      ? 'bg-white dark:bg-sky-500/20 text-slate-900 dark:text-sky-200 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {sys === 'all' ? 'All Systems' : SYSTEM_LABELS[sys]}
                </button>
              )
            )}
          </div>

          {filteredEvents.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No events match your current filter.{' '}
              <button
                type="button"
                onClick={() => {
                  setEventFilter('all');
                  setEventSearch('');
                }}
                className="text-sky-600 dark:text-sky-400 underline ml-1"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06] max-h-72 overflow-y-auto pr-1">
              {filteredEvents.slice(0, 10).map((evt) => {
                const sev = getSeverityStyle(evt.severity);
                return (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => onInspectEvent(evt)}
                    className="w-full text-left py-2.5 px-2 -mx-2 rounded-lg hover:bg-slate-100/70 dark:hover:bg-white/[0.04] transition-colors flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums">{evt.timestamp}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {SYSTEM_LABELS[evt.system]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={sev.textClass}>{sev.label}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                        {evt.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {evt.detail}
                      </p>
                    </div>
                    {evt.impactValue && (
                      <span className="font-mono tabular-nums text-xs font-medium text-slate-800 dark:text-sky-300 shrink-0 pt-1">
                        {evt.impactValue}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
