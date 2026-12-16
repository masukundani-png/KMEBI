import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type {
  CRMDeal,
  DealStage,
  DepartmentHR,
  ExecutiveSnapshot,
  InventoryItem,
  LedgerEntry,
  NavSection,
  OpenRequisition,
  ProjectItem,
  SystemKey,
} from '../types/bi';
import { formatCurrency, getSeverityStyle, SYSTEM_LABELS } from '../lib/formatters';
import { HorizontalBarList, MultiSeriesChart } from './Charts';
import { DimensionalCard } from './DimensionalCard';
import { GeometryGlyph } from './GeometryIcons';

export type InspectableRecord =
  | { kind: 'hr_dept'; data: DepartmentHR }
  | { kind: 'hr_req'; data: OpenRequisition }
  | { kind: 'ledger'; data: LedgerEntry }
  | { kind: 'deal'; data: CRMDeal }
  | { kind: 'project'; data: ProjectItem }
  | { kind: 'inventory'; data: InventoryItem };

interface DomainActionHandlers {
  onNavigate: (section: NavSection) => void;
  onApproveRequisition: (id: string) => Promise<void>;
  onSettleInvoice: (id: string) => Promise<void>;
  onAdvanceDeal: (id: string) => Promise<void>;
  onCompleteMilestone: (id: string) => Promise<void>;
  onRestockSku: (id: string) => Promise<void>;
  onInspectRecord: (record: InspectableRecord) => void;
  busyActionId: string | null;
}

const PlaneContextBand: React.FC<{
  system: SystemKey;
  stratum: string;
  summary: string;
  neighbors: { system: SystemKey; relation: string }[];
  onNavigate: (section: NavSection) => void;
}> = ({ system, stratum, summary, neighbors, onNavigate }) => (
  <div className="flex flex-wrap items-center justify-between gap-4 px-1">
    <div className="flex items-center gap-3 min-w-0">
      <div className="h-9 w-9 rounded-lg kme-well flex items-center justify-center shrink-0">
        <GeometryGlyph section={system} className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-medium text-blue-600 dark:text-blue-400">{stratum}</div>
        <p className="text-xs text-slate-600 dark:text-slate-400 truncate sm:whitespace-normal">
          {summary}
        </p>
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
      <span className="text-slate-500 dark:text-slate-500">Connected planes:</span>
      {neighbors.map((n, idx) => (
        <React.Fragment key={n.system}>
          {idx > 0 && (
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
          )}
          <button
            type="button"
            onClick={() => onNavigate(n.system)}
            className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-300 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500 rounded"
          >
            <span>{SYSTEM_LABELS[n.system]}</span>
            <span className="text-slate-500 dark:text-slate-400 font-normal">({n.relation})</span>
            <ArrowUpRight className="h-3 w-3 text-slate-400" />
          </button>
        </React.Fragment>
      ))}
    </div>
  </div>
);

const StatStrip: React.FC<{
  items: {
    label: string;
    value: string;
    subline: string;
    tone?: 'default' | 'amber' | 'red' | 'emerald';
  }[];
}> = ({ items }) => {
  const toneClass = {
    default: 'text-slate-900 dark:text-white',
    amber: 'text-amber-600 dark:text-amber-400',
    red: 'text-red-600 dark:text-red-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
  };
  return (
    <DimensionalCard reticles className="overflow-hidden">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800/90">
        {items.map((item, idx) => (
          <div key={item.label} className="p-5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>{item.label}</span>
              <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-600">
                0{idx + 1}
              </span>
            </div>
            <div
              className={`font-mono tabular-nums text-2xl font-semibold tracking-tight mt-2 ${
                toneClass[item.tone || 'default']
              }`}
            >
              {item.value}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {item.subline}
            </div>
          </div>
        ))}
      </div>
    </DimensionalCard>
  );
};

const actionBtnClass =
  'px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-200 bg-blue-50 dark:bg-blue-600/20 border border-blue-200 dark:border-blue-400/30 hover:bg-blue-100 dark:hover:bg-blue-600/30 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500';

const searchInputClass =
  'w-full pl-8 pr-3 py-1.5 text-xs kme-well rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500';

const filterTrackClass = 'inline-flex flex-wrap items-center gap-0.5 p-1 kme-well rounded-lg';

const filterTabClass = (active: boolean) =>
  `px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 ${
    active
      ? 'bg-white text-blue-700 dark:bg-blue-600/25 dark:text-blue-200 border border-blue-500/25 shadow-xs'
      : 'border border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
  }`;

const TIMEFRAME_TEXT: Record<ExecutiveSnapshot['timeframe'], string> = {
  today: 'Today',
  '7d': '7D',
  '30d': '30D',
  qtd: 'QTD',
};

/* ============================================================================
   1. HUMAN RESOURCES VIEW
   ============================================================================ */
export const HRView: React.FC<{ snapshot: ExecutiveSnapshot } & DomainActionHandlers> = ({
  snapshot,
  onNavigate,
  onApproveRequisition,
  onInspectRecord,
  busyActionId,
}) => {
  const [search, setSearch] = useState('');

  const filteredDepts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.hr.departments.filter(
      (d) =>
        !q || d.department.toLowerCase().includes(q) || d.lead.toLowerCase().includes(q)
    );
  }, [snapshot.hr.departments, search]);

  return (
    <div className="space-y-6">
      <PlaneContextBand
        system="hr"
        stratum="Capacity plane · 05"
        summary="Workforce utilization, division attendance, and approved hiring feeding into delivery capacity and payroll."
        neighbors={[
          { system: 'projects', relation: 'Team capacity' },
          { system: 'bookkeeping', relation: 'Payroll run' },
          { system: 'inventory', relation: 'Hub staffing' },
        ]}
        onNavigate={onNavigate}
      />

      <StatStrip
        items={[
          {
            label: 'Total Headcount',
            value: String(snapshot.kpis.hr.totalHeadcount),
            subline: snapshot.kpis.hr.deltaLabel,
          },
          {
            label: 'Billable & Shift Utilization',
            value: `${snapshot.kpis.hr.utilizationPct}%`,
            subline: 'Weighted across 5 divisions',
            tone: 'emerald',
          },
          {
            label: 'Monthly Payroll Run-Rate',
            value: formatCurrency(snapshot.kpis.hr.monthlyPayroll),
            subline: 'Synced to Bookkeeping payroll',
          },
          {
            label: 'Open Requisitions',
            value: String(snapshot.kpis.hr.openRequisitions),
            subline: `${snapshot.kpis.hr.attritionPct}% annualized attrition`,
            tone: snapshot.kpis.hr.openRequisitions > 3 ? 'amber' : 'default',
          },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <DimensionalCard className="xl:col-span-5 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Payroll Distribution by Division
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Monthly payroll allocation and active headcount
          </p>
          <HorizontalBarList
            items={snapshot.hr.departments.map((d) => ({
              label: d.department,
              sublabel: `${d.headcount} staff`,
              value: d.monthlyPayroll,
              displayValue: formatCurrency(d.monthlyPayroll),
              accent: d.status === 'warning' ? 'amber' : 'blue',
            }))}
          />
        </DimensionalCard>

        <DimensionalCard className="xl:col-span-7 p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Open Requisitions &amp; Project Staffing
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Approving a requisition updates headcount and payroll forecasts
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800/90 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3">Role</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3 text-right">Target Comp</th>
                  <th className="py-2.5 px-3 text-right">Open</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80 text-sm">
                {snapshot.hr.requisitions.map((req) => (
                  <tr
                    key={req.id}
                    onClick={() => onInspectRecord({ kind: 'hr_req', data: req })}
                    className="hover:bg-slate-200/40 dark:hover:bg-blue-500/[0.05] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {req.role}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {req.id} · {req.linkedProject} ·{' '}
                        <span
                          className={
                            req.priority === 'Urgent'
                              ? 'text-amber-600 dark:text-amber-400 font-medium'
                              : ''
                          }
                        >
                          {req.priority}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                      {req.department}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {formatCurrency(req.targetSalary)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {req.daysOpen}d
                    </td>
                    <td className="py-2.5 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {req.status === 'Approved' ? (
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          Approved
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyActionId === req.id}
                          onClick={() => onApproveRequisition(req.id)}
                          className={actionBtnClass}
                        >
                          {busyActionId === req.id ? 'Saving...' : 'Approve Hire'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DimensionalCard>
      </div>

      <DimensionalCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Division Capacity &amp; Attendance
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search division or lead..."
              className={searchInputClass}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800/90 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4">Division</th>
                <th className="py-2.5 px-3">Director</th>
                <th className="py-2.5 px-3 text-right">Headcount</th>
                <th className="py-2.5 px-3 text-right">Utilization</th>
                <th className="py-2.5 px-3 text-right">Attendance</th>
                <th className="py-2.5 px-3 text-right">Attrition</th>
                <th className="py-2.5 pl-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80 text-sm">
              {filteredDepts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No divisions match &ldquo;{search}&rdquo;.{' '}
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="text-blue-600 dark:text-blue-400 underline ml-1"
                    >
                      Clear filter
                    </button>
                  </td>
                </tr>
              ) : (
                filteredDepts.map((dept) => {
                  const sev = getSeverityStyle(dept.status);
                  return (
                    <tr
                      key={dept.id}
                      onClick={() => onInspectRecord({ kind: 'hr_dept', data: dept })}
                      className="hover:bg-slate-200/40 dark:hover:bg-blue-500/[0.05] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                        {dept.department}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{dept.lead}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {dept.headcount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {dept.utilizationPct}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {dept.attendanceTodayPct}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {dept.attritionPct}%
                      </td>
                      <td className={`py-2.5 pl-3 text-right text-xs font-medium ${sev.textClass}`}>
                        {sev.label}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </DimensionalCard>
    </div>
  );
};

/* ============================================================================
   2. BOOKKEEPING VIEW
   ============================================================================ */
export const BookkeepingView: React.FC<{ snapshot: ExecutiveSnapshot } & DomainActionHandlers> = ({
  snapshot,
  onNavigate,
  onSettleInvoice,
  onInspectRecord,
  busyActionId,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'Settled' | 'Pending' | 'Overdue'>('all');
  const [search, setSearch] = useState('');

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.bookkeeping.entries.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.id.toLowerCase().includes(q) ||
        e.counterparty.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    });
  }, [snapshot.bookkeeping.entries, statusFilter, search]);

  return (
    <div className="space-y-6">
      <PlaneContextBand
        system="bookkeeping"
        stratum="Financial core · 01"
        summary="Central ledger consolidating receivables, vendor payables, payroll runs, and milestone burn into operating cash."
        neighbors={[
          { system: 'crm', relation: 'AR invoicing' },
          { system: 'inventory', relation: 'Restock AP' },
          { system: 'projects', relation: 'Milestone burn' },
          { system: 'hr', relation: 'Payroll' },
        ]}
        onNavigate={onNavigate}
      />

      <StatStrip
        items={[
          {
            label: `Gross Revenue (${TIMEFRAME_TEXT[snapshot.timeframe]})`,
            value: formatCurrency(snapshot.kpis.bookkeeping.revenue),
            subline: snapshot.kpis.bookkeeping.deltaLabel,
          },
          {
            label: 'Net Operating Margin',
            value: `${snapshot.kpis.bookkeeping.netMarginPct}%`,
            subline: `${formatCurrency(snapshot.kpis.bookkeeping.expenses, true)} total expenses`,
            tone: 'emerald',
          },
          {
            label: 'Operating Cash Balance',
            value: formatCurrency(snapshot.kpis.bookkeeping.cashBalance),
            subline: `${snapshot.kpis.bookkeeping.runwayMonths} months runway`,
          },
          {
            label: 'Overdue Receivables',
            value: formatCurrency(snapshot.kpis.bookkeeping.arOverdueTotal),
            subline: `${
              snapshot.bookkeeping.entries.filter((e) => e.status === 'Overdue').length
            } invoices past due`,
            tone: snapshot.kpis.bookkeeping.arOverdueTotal > 0 ? 'red' : 'emerald',
          },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <DimensionalCard className="xl:col-span-7 p-6 justify-between">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Cash Inflow vs. Operating Outflow
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Real-time ledger settlements across CRM billing, Inventory POs, and HR payroll
            </p>
          </div>
          <MultiSeriesChart
            data={snapshot.series[snapshot.timeframe] || snapshot.series['30d']}
            showPipeline={false}
          />
        </DimensionalCard>

        <DimensionalCard className="xl:col-span-5 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Accounts Receivable Aging
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Outstanding customer invoices grouped by days past due
          </p>
          <HorizontalBarList
            items={snapshot.bookkeeping.arAging.map((b) => ({
              label: b.bucket,
              value: b.amount,
              displayValue: formatCurrency(b.amount),
              accent: b.bucket.includes('31+')
                ? 'red'
                : b.bucket.includes('16–30')
                ? 'amber'
                : b.bucket.includes('Settled')
                ? 'emerald'
                : 'blue',
            }))}
          />
        </DimensionalCard>
      </div>

      <DimensionalCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className={filterTrackClass}>
            {(['all', 'Overdue', 'Pending', 'Settled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={filterTabClass(statusFilter === st)}
              >
                {st === 'all' ? 'All Entries' : st}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice or counterparty..."
              className={searchInputClass}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800/90 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3">Entry</th>
                <th className="py-2.5 px-3">Counterparty</th>
                <th className="py-2.5 px-3">Origin</th>
                <th className="py-2.5 px-3 text-right">Due Date</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3 text-right">Status</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80 text-sm">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No ledger entries match the current filter.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setSearch('');
                      }}
                      className="text-blue-600 dark:text-blue-400 underline ml-1"
                    >
                      Reset filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    onClick={() => onInspectRecord({ kind: 'ledger', data: entry })}
                    className="hover:bg-slate-200/40 dark:hover:bg-blue-500/[0.05] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {entry.id}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {entry.counterparty}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {entry.category}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                      {SYSTEM_LABELS[entry.systemSource]}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {entry.dueDate}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                        entry.type === 'inflow'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {entry.type === 'inflow' ? '+' : '-'}
                      {formatCurrency(entry.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-xs font-medium">
                      <span
                        className={
                          entry.status === 'Overdue'
                            ? 'text-red-600 dark:text-red-400'
                            : entry.status === 'Pending'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {entry.status !== 'Settled' ? (
                        <button
                          type="button"
                          disabled={busyActionId === entry.id}
                          onClick={() => onSettleInvoice(entry.id)}
                          className={actionBtnClass}
                        >
                          {busyActionId === entry.id ? 'Settling...' : 'Mark Settled'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          Reconciled
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </DimensionalCard>
    </div>
  );
};

/* ============================================================================
   3. CRM VIEW
   ============================================================================ */
export const CRMView: React.FC<{ snapshot: ExecutiveSnapshot } & DomainActionHandlers> = ({
  snapshot,
  onNavigate,
  onAdvanceDeal,
  onInspectRecord,
  busyActionId,
}) => {
  const [stageFilter, setStageFilter] = useState<'all' | DealStage>('all');
  const [search, setSearch] = useState('');

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.crm.deals.filter((d) => {
      if (stageFilter !== 'all' && d.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        d.account.toLowerCase().includes(q) ||
        d.dealName.toLowerCase().includes(q) ||
        d.owner.toLowerCase().includes(q)
      );
    });
  }, [snapshot.crm.deals, stageFilter, search]);

  return (
    <div className="space-y-6">
      <PlaneContextBand
        system="crm"
        stratum="Demand intake · 02"
        summary="Active sales opportunities. Closing a deal generates a Bookkeeping invoice and reserves required hardware SKUs."
        neighbors={[
          { system: 'bookkeeping', relation: 'AR invoicing' },
          { system: 'inventory', relation: 'SKU allocation' },
          { system: 'projects', relation: 'Contract scope' },
        ]}
        onNavigate={onNavigate}
      />

      <StatStrip
        items={[
          {
            label: 'Open Pipeline Value',
            value: formatCurrency(snapshot.kpis.crm.pipelineTotal),
            subline: `${snapshot.kpis.crm.activeDeals} active opportunities`,
          },
          {
            label: 'Weighted Forecast',
            value: formatCurrency(snapshot.kpis.crm.weightedForecast),
            subline: snapshot.kpis.crm.deltaLabel,
            tone: 'emerald',
          },
          {
            label: 'Rolling Win Rate',
            value: `${snapshot.kpis.crm.winRatePct}%`,
            subline: 'Trailing 90-day conversion',
          },
          {
            label: 'Closed Won Period',
            value: formatCurrency(snapshot.kpis.crm.closedWonValue),
            subline: 'Auto-synced to Bookkeeping AR',
          },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <DimensionalCard className="xl:col-span-5 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Pipeline Funnel Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Deal volume and contract value across active sales stages
          </p>
          <HorizontalBarList
            items={snapshot.crm.funnel.map((f) => ({
              label: f.stage,
              sublabel: `${f.count} deals`,
              value: f.value,
              displayValue: formatCurrency(f.value),
              accent: f.stage === 'Closed Won' ? 'emerald' : 'blue',
            }))}
          />
        </DimensionalCard>

        <DimensionalCard className="xl:col-span-7 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className={filterTrackClass}>
              {(['all', 'Discovery', 'Proposal', 'Negotiation', 'Closed Won'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStageFilter(st)}
                    className={filterTabClass(stageFilter === st)}
                  >
                    {st === 'all' ? 'All Stages' : st}
                  </button>
                )
              )}
            </div>
            <div className="relative w-full sm:w-52">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search account or owner..."
                className={searchInputClass}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800/90 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3">Account &amp; Deal</th>
                  <th className="py-2.5 px-3">Stage</th>
                  <th className="py-2.5 px-3 text-right">Value</th>
                  <th className="py-2.5 px-3 text-right">Prob</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80 text-sm">
                {filteredDeals.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      No deals match the current filter.{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setStageFilter('all');
                          setSearch('');
                        }}
                        className="text-blue-600 dark:text-blue-400 underline ml-1"
                      >
                        Reset filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredDeals.map((deal) => (
                    <tr
                      key={deal.id}
                      onClick={() => onInspectRecord({ kind: 'deal', data: deal })}
                      className="hover:bg-slate-200/40 dark:hover:bg-blue-500/[0.05] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {deal.account}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {deal.dealName} · {deal.owner}
                          {deal.requiresInventorySku ? ` · ${deal.requiresInventorySku}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {deal.stage}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium">
                        {formatCurrency(deal.value)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                        {deal.probability}%
                      </td>
                      <td className="py-2.5 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {deal.stage !== 'Closed Won' ? (
                          <button
                            type="button"
                            disabled={busyActionId === deal.id}
                            onClick={() => onAdvanceDeal(deal.id)}
                            className={actionBtnClass}
                          >
                            {deal.stage === 'Negotiation' ? 'Close Won' : 'Advance Stage'}
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            Invoiced
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </DimensionalCard>
      </div>
    </div>
  );
};

/* ============================================================================
   4. PROJECTS VIEW
   ============================================================================ */
export const ProjectsView: React.FC<{ snapshot: ExecutiveSnapshot } & DomainActionHandlers> = ({
  snapshot,
  onNavigate,
  onCompleteMilestone,
  onInspectRecord,
  busyActionId,
}) => {
  const [search, setSearch] = useState('');

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.projects.items.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q)
    );
  }, [snapshot.projects.items, search]);

  return (
    <div className="space-y-6">
      <PlaneContextBand
        system="projects"
        stratum="Execution plane · 03"
        summary="Active client and internal delivery initiatives tracking milestone progress against allocated budgets."
        neighbors={[
          { system: 'crm', relation: 'Contract scope' },
          { system: 'hr', relation: 'Team capacity' },
          { system: 'bookkeeping', relation: 'Milestone burn' },
        ]}
        onNavigate={onNavigate}
      />

      <StatStrip
        items={[
          {
            label: 'Active Projects',
            value: String(snapshot.kpis.projects.activeCount),
            subline: snapshot.kpis.projects.deltaLabel,
          },
          {
            label: 'On-Time Delivery Rate',
            value: `${snapshot.kpis.projects.onTimeRatePct}%`,
            subline: 'Milestones meeting SLA target',
            tone: 'emerald',
          },
          {
            label: 'Projects Requiring Review',
            value: String(snapshot.kpis.projects.atRiskCount),
            subline: `Burn threshold ${snapshot.thresholds.maxProjectOverrunPct}%`,
            tone: snapshot.kpis.projects.atRiskCount > 0 ? 'amber' : 'default',
          },
          {
            label: 'Team Utilization',
            value: `${snapshot.kpis.projects.avgUtilizationPct}%`,
            subline: 'Synced with HR Core staffing',
          },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <DimensionalCard className="xl:col-span-5 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Budget Burn by Project
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Percentage of allocated project budget consumed to date
          </p>
          <HorizontalBarList
            items={snapshot.projects.items.map((p) => {
              const burn = Math.round((p.budgetSpent / p.budgetTotal) * 100);
              return {
                label: `${p.code} · ${p.name}`,
                sublabel: `${p.progressPct}% done`,
                value: burn,
                displayValue: `${burn}%`,
                accent: burn >= 94 ? 'red' : burn >= 88 ? 'amber' : 'blue',
              };
            })}
          />
        </DimensionalCard>

        <DimensionalCard className="xl:col-span-7 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Delivery Portfolio &amp; Milestones
            </h2>
            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project or client..."
                className={searchInputClass}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800/90 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3">Project</th>
                  <th className="py-2.5 px-3 text-right">Progress</th>
                  <th className="py-2.5 px-3 text-right">Spent / Budget</th>
                  <th className="py-2.5 px-3 text-right">Status</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80 text-sm">
                {filteredProjects.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      No projects match &ldquo;{search}&rdquo;.{' '}
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="text-blue-600 dark:text-blue-400 underline ml-1"
                      >
                        Clear filter
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredProjects.map((prj) => {
                    const sev = getSeverityStyle(prj.status);
                    return (
                      <tr
                        key={prj.id}
                        onClick={() => onInspectRecord({ kind: 'project', data: prj })}
                        className="hover:bg-slate-200/40 dark:hover:bg-blue-500/[0.05] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {prj.code} · {prj.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {prj.client} · Next: {prj.nextMilestone} ({prj.dueDate})
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {prj.progressPct}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs">
                          {formatCurrency(prj.budgetSpent, true)} /{' '}
                          {formatCurrency(prj.budgetTotal, true)}
                        </td>
                        <td className={`py-2.5 px-3 text-right text-xs font-medium ${sev.textClass}`}>
                          {sev.label}
                        </td>
                        <td className="py-2.5 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            disabled={busyActionId === prj.id || prj.progressPct >= 100}
                            onClick={() => onCompleteMilestone(prj.id)}
                            className={actionBtnClass}
                          >
                            {prj.progressPct >= 100 ? 'Complete' : 'Log Milestone'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </DimensionalCard>
      </div>
    </div>
  );
};

/* ============================================================================
   5. INVENTORY VIEW
   ============================================================================ */
export const InventoryView: React.FC<{ snapshot: ExecutiveSnapshot } & DomainActionHandlers> = ({
  snapshot,
  onNavigate,
  onRestockSku,
  onInspectRecord,
  busyActionId,
}) => {
  const [warehouse, setWarehouse] = useState<'all' | InventoryItem['warehouse']>('all');
  const [search, setSearch] = useState('');

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.inventory.items.filter((i) => {
      if (warehouse !== 'all' && i.warehouse !== warehouse) return false;
      if (!q) return true;
      return (
        i.sku.toLowerCase().includes(q) ||
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
      );
    });
  }, [snapshot.inventory.items, warehouse, search]);

  return (
    <div className="space-y-6">
      <PlaneContextBand
        system="inventory"
        stratum="Supply reserve · 04"
        summary="Regional warehouse stock availability, order reservations, and replenishment purchase orders."
        neighbors={[
          { system: 'crm', relation: 'SKU allocation' },
          { system: 'bookkeeping', relation: 'Restock AP' },
          { system: 'hr', relation: 'Hub staffing' },
        ]}
        onNavigate={onNavigate}
      />

      <StatStrip
        items={[
          {
            label: 'Total Stock Valuation',
            value: formatCurrency(snapshot.kpis.inventory.totalValuation),
            subline: 'Across 3 regional hubs',
          },
          {
            label: 'SKU Fill Rate',
            value: `${snapshot.kpis.inventory.fillRatePct}%`,
            subline: `Target threshold ${snapshot.thresholds.minInventoryFillRatePct}%`,
            tone:
              snapshot.kpis.inventory.fillRatePct < snapshot.thresholds.minInventoryFillRatePct
                ? 'red'
                : 'emerald',
          },
          {
            label: 'Low Stock / Stockout SKUs',
            value: `${
              snapshot.kpis.inventory.lowStockCount + snapshot.kpis.inventory.stockoutCount
            }`,
            subline: `${snapshot.kpis.inventory.stockoutCount} zero-available SKUs`,
            tone: 'amber',
          },
          {
            label: 'Active Replenishment POs',
            value: String(snapshot.kpis.inventory.pendingPoCount),
            subline: 'Linked to Bookkeeping AP',
          },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <DimensionalCard className="xl:col-span-5 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Available Stock vs. Reorder Threshold
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Unreserved units ready for CRM order fulfillment
          </p>
          <HorizontalBarList
            items={snapshot.inventory.items.map((item) => {
              const avail = Math.max(0, item.onHand - item.reserved);
              return {
                label: `${item.sku} · ${item.name}`,
                sublabel: item.warehouse,
                value: avail,
                displayValue: `${avail} avail`,
                accent: avail <= 5 ? 'red' : avail < item.reorderPoint ? 'amber' : 'emerald',
              };
            })}
          />
        </DimensionalCard>

        <DimensionalCard className="xl:col-span-7 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className={filterTrackClass}>
              {(['all', 'North Hub', 'West Depot', 'Central Vault'] as const).map((wh) => (
                <button
                  key={wh}
                  type="button"
                  onClick={() => setWarehouse(wh)}
                  className={filterTabClass(warehouse === wh)}
                >
                  {wh === 'all' ? 'All Warehouses' : wh}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-52">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or item..."
                className={searchInputClass}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800/90 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3">SKU &amp; Item</th>
                  <th className="py-2.5 px-3 text-right">On Hand</th>
                  <th className="py-2.5 px-3 text-right">Available</th>
                  <th className="py-2.5 px-3 text-right">Incoming PO</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80 text-sm">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      No SKUs match the current filter.{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setWarehouse('all');
                          setSearch('');
                        }}
                        className="text-blue-600 dark:text-blue-400 underline ml-1"
                      >
                        Reset filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const avail = item.onHand - item.reserved;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => onInspectRecord({ kind: 'inventory', data: item })}
                        className="hover:bg-slate-200/40 dark:hover:bg-blue-500/[0.05] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {item.sku} · {item.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {item.warehouse} · {item.category} · {formatCurrency(item.unitCost)}
                            /unit
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {item.onHand}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                            avail <= 5
                              ? 'text-red-600 dark:text-red-400'
                              : avail < item.reorderPoint
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {avail}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                          {item.incomingPoUnits > 0 ? `+${item.incomingPoUnits}` : '—'}
                        </td>
                        <td className="py-2.5 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            disabled={busyActionId === item.id}
                            onClick={() => onRestockSku(item.id)}
                            className={actionBtnClass}
                          >
                            {busyActionId === item.id ? 'Ordering...' : 'Issue Restock PO'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </DimensionalCard>
      </div>
    </div>
  );
};
