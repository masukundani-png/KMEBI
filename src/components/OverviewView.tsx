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
import { DimensionalCard } from './DimensionalCard';
import { SpatialMap } from './SpatialMap';
import { ArcGauge, MultiSeriesChart, SparklineSpread } from './Charts';

interface OverviewViewProps {
  snapshot: ExecutiveSnapshot;
  onNavigate: (section: NavSection) => void;
  onExecuteAlertAction: (alert: ExecutiveAlert) => Promise<void>;
  onInspectEvent: (event: CrossSystemEvent) => void;
  busyActionId: string | null;
}

const TIMEFRAME_LABELS: Record<ExecutiveSnapshot['timeframe'], string> = {
  today: 'Today',
  '7d': '7 days',
  '30d': '30 days',
  qtd: 'Quarter to date',
};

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

  const sortedAlerts = useMemo(() => {
    return [...snapshot.alerts].sort((a, b) => {
      if (a.severity === b.severity) return 0;
      return a.severity === 'critical' ? -1 : 1;
    });
  }, [snapshot.alerts]);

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

  const overdueCount = snapshot.bookkeeping.entries.filter((e) => e.status === 'Overdue').length;
  const revSharePct = Math.min(
    100,
    Math.round(
      (snapshot.kpis.bookkeeping.revenue /
        Math.max(1, snapshot.kpis.bookkeeping.revenue + snapshot.kpis.bookkeeping.expenses)) *
        100
    )
  );

  return (
    <div className="space-y-6">
      {/* =====================================================================
          TIER 1 — SPATIAL DIMENSION STAGE (Focal Anchor + Cash Depth Stack)
         ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <DimensionalCard
          reticles
          className="xl:col-span-8 p-5 sm:p-6"
          ariaLabel="Enterprise spatial architecture"
        >
          <SpatialMap snapshot={snapshot} onSelectSystem={onNavigate} />
        </DimensionalCard>

        <DimensionalCard
          interactive
          className="xl:col-span-4 p-5 sm:p-6 justify-between"
          ariaLabel="Financial and operational core summary"
        >
          <div className="space-y-5">
            {/* Primary focal cash readout */}
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Operating Cash Core</span>
                <span className="font-mono tabular-nums">
                  {TIMEFRAME_LABELS[snapshot.timeframe]}
                </span>
              </div>
              <div className="font-mono tabular-nums text-3xl sm:text-[34px] font-semibold tracking-tight text-slate-900 dark:text-white mt-1.5">
                {formatCurrency(snapshot.kpis.bookkeeping.cashBalance)}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  {snapshot.kpis.bookkeeping.netMarginPct}% net margin
                </span>
                <span aria-hidden="true">·</span>
                <span>{snapshot.kpis.bookkeeping.runwayMonths} mo runway</span>
              </div>
            </div>

            {/* Compact sparkline spread */}
            <div className="kme-well rounded-lg px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                <span>Inflow vs. burn contour</span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  {snapshot.kpis.bookkeeping.deltaLabel}
                </span>
              </div>
              <SparklineSpread data={activeSeries} />
            </div>

            {/* Proximity-to-cash spatial strata list */}
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800/90">
              <button
                type="button"
                onClick={() => onNavigate('bookkeeping')}
                className="group w-full text-left py-3 first:pt-0 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Gross Revenue / Expenses
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-500 transition-colors shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-1 font-mono tabular-nums">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(snapshot.kpis.bookkeeping.revenue)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    vs {formatCurrency(snapshot.kpis.bookkeeping.expenses, true)}
                  </span>
                </div>
                <div className="mt-2 h-1 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-200"
                    style={{ width: `${revSharePct}%` }}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('crm')}
                className="group w-full text-left py-3 transition-colors"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Weighted CRM Forecast
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-500 transition-colors shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-1 font-mono tabular-nums">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(snapshot.kpis.crm.weightedForecast)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {snapshot.kpis.crm.winRatePct}% win rate
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('bookkeeping')}
                className="group w-full text-left py-3 transition-colors"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Overdue Receivables
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-500 transition-colors shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-1 font-mono tabular-nums">
                  <span
                    className={`text-sm font-semibold ${
                      snapshot.kpis.bookkeeping.arOverdueTotal > 0
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {formatCurrency(snapshot.kpis.bookkeeping.arOverdueTotal)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {overdueCount} {overdueCount === 1 ? 'invoice' : 'invoices'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('hr')}
                className="group w-full text-left py-3 last:pb-0 transition-colors"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Monthly Payroll Run-Rate
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-500 transition-colors shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-1 font-mono tabular-nums">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(snapshot.kpis.hr.monthlyPayroll)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {snapshot.kpis.hr.totalHeadcount} staff
                  </span>
                </div>
              </button>
            </div>
          </div>
        </DimensionalCard>
      </div>

      {/* =====================================================================
          TIER 2 — TRAJECTORY & 2x2 PRECISION RATIO MATRIX
         ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <DimensionalCard className="xl:col-span-8 p-5 sm:p-6 justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                Revenue, Operating Burn &amp; Pipeline Trajectory
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Bookkeeping ledger settlements plotted against scaled CRM pipeline velocity
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span className="h-2 w-2 bg-blue-500" aria-hidden="true" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span className="h-2 w-2 bg-slate-500" aria-hidden="true" />
                Expenses
              </span>
              <button
                type="button"
                onClick={() => setShowPipelineSeries((v) => !v)}
                aria-pressed={showPipelineSeries}
                className={`inline-flex items-center gap-1.5 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 rounded ${
                  showPipelineSeries
                    ? 'text-slate-700 dark:text-slate-300'
                    : 'text-slate-400 dark:text-slate-500 line-through'
                }`}
              >
                <span className="h-2 w-2 bg-emerald-500" aria-hidden="true" />
                CRM Pipeline
              </button>
            </div>
          </div>

          <MultiSeriesChart data={activeSeries} showPipeline={showPipelineSeries} />
        </DimensionalCard>

        <DimensionalCard
          className="xl:col-span-4 overflow-hidden"
          ariaLabel="Operational efficiency ratios"
        >
          <div className="px-5 pt-5 pb-3 border-b border-slate-200/80 dark:border-slate-800/90">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white tracking-tight">
              Efficiency Ratios
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live calibrated performance indices
            </p>
          </div>
          <div className="grid grid-cols-2 flex-1 divide-x divide-y divide-slate-200/80 dark:divide-slate-800/90">
            <ArcGauge
              label="Net Margin"
              valuePct={snapshot.kpis.bookkeeping.netMarginPct}
              detail={`${formatCurrency(snapshot.kpis.bookkeeping.revenue - snapshot.kpis.bookkeeping.expenses, true)} net`}
              tone="blue"
            />
            <ArcGauge
              label="Team Utilization"
              valuePct={snapshot.kpis.hr.utilizationPct}
              detail={`${snapshot.kpis.hr.openRequisitions} open reqs`}
              tone="emerald"
            />
            <ArcGauge
              label="On-Time Delivery"
              valuePct={snapshot.kpis.projects.onTimeRatePct}
              detail={`${snapshot.kpis.projects.atRiskCount} need review`}
              tone={snapshot.kpis.projects.atRiskCount > 1 ? 'amber' : 'blue'}
            />
            <ArcGauge
              label="Stock Fill Rate"
              valuePct={snapshot.kpis.inventory.fillRatePct}
              detail={`Target ${snapshot.thresholds.minInventoryFillRatePct}%`}
              tone={
                snapshot.kpis.inventory.fillRatePct < snapshot.thresholds.minInventoryFillRatePct
                  ? 'red'
                  : 'emerald'
              }
            />
          </div>
        </DimensionalCard>
      </div>

      {/* =====================================================================
          TIER 3 — ATTENTION QUEUE & REAL-TIME CROSS-SYSTEM STREAM
         ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <DimensionalCard className="xl:col-span-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                Actionable Executive Alerts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ordered by severity · resolve directly across modules
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
              {sortedAlerts.length} open
            </span>
          </div>

          {sortedAlerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                All planes operating within thresholds
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                No overdue receivables, stockout risks, or budget overruns detected.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800/90 overflow-y-auto max-h-[348px] pr-1">
              {sortedAlerts.map((alert) => {
                const isCritical = alert.severity === 'critical';
                const isBusy = busyActionId === alert.id;
                return (
                  <div key={alert.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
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
                          className="px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-200 bg-blue-50 dark:bg-blue-600/20 border border-blue-200 dark:border-blue-400/30 hover:bg-blue-100 dark:hover:bg-blue-600/30 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500"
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
        </DimensionalCard>

        <DimensionalCard className="xl:col-span-7 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                Real-Time Cross-System Feed
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live operational events · select a row to inspect cross-system impact
              </p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Filter events..."
                aria-label="Filter live events"
                className="w-full pl-8 pr-3 py-1.5 text-xs kme-well rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-0.5 p-1 kme-well rounded-lg mb-4 w-fit">
            {(['all', 'bookkeeping', 'crm', 'projects', 'inventory', 'hr'] as const).map(
              (sys) => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => setEventFilter(sys)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 ${
                    eventFilter === sys
                      ? 'bg-white text-blue-700 dark:bg-blue-600/25 dark:text-blue-200 border border-blue-500/25 shadow-xs'
                      : 'border border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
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
                className="text-blue-600 dark:text-blue-400 underline ml-1"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800/90 max-h-[292px] overflow-y-auto pr-1">
              {filteredEvents.slice(0, 12).map((evt) => {
                const sev = getSeverityStyle(evt.severity);
                return (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => onInspectEvent(evt)}
                    className="w-full text-left py-2.5 px-2.5 -mx-2.5 rounded-lg hover:bg-slate-200/45 dark:hover:bg-blue-500/[0.06] transition-colors flex items-start justify-between gap-4 focus-visible:outline-2 focus-visible:outline-blue-500"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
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
                      <span className="font-mono tabular-nums text-xs font-medium text-blue-700 dark:text-blue-300 shrink-0 pt-1">
                        {evt.impactValue}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </DimensionalCard>
      </div>
    </div>
  );
};
