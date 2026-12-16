import React, { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { InspectableRecord } from './DomainViews';
import type { SystemKey } from '../types/bi';
import { formatCurrency, SYSTEM_LABELS } from '../lib/formatters';
import { GeometryGlyph } from './GeometryIcons';

interface DetailDrawerProps {
  record: InspectableRecord | null;
  onClose: () => void;
  onJumpToSystem: (system: SystemKey) => void;
  onSettleInvoice: (id: string) => Promise<void>;
  onRestockSku: (id: string) => Promise<void>;
  onAdvanceDeal: (id: string) => Promise<void>;
  onCompleteMilestone: (id: string) => Promise<void>;
  onApproveRequisition: (id: string) => Promise<void>;
  busyActionId: string | null;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  record,
  onClose,
  onJumpToSystem,
  onSettleInvoice,
  onRestockSku,
  onAdvanceDeal,
  onCompleteMilestone,
  onApproveRequisition,
  busyActionId,
}) => {
  useEffect(() => {
    if (!record) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [record, onClose]);

  if (!record) return null;

  let system: SystemKey = 'bookkeeping';
  let title = '';
  let subtitle = '';
  let rows: { label: string; value: string }[] = [];
  let impactNote = '';
  let actionButton: React.ReactNode = null;

  if (record.kind === 'ledger') {
    const e = record.data;
    system = 'bookkeeping';
    title = `${e.id} · ${e.counterparty}`;
    subtitle = `Bookkeeping · ${e.category}`;
    rows = [
      { label: 'Amount', value: formatCurrency(e.amount) },
      { label: 'Flow Type', value: e.type === 'inflow' ? 'Cash Inflow (AR)' : 'Cash Outflow (AP)' },
      { label: 'Origin System', value: SYSTEM_LABELS[e.systemSource] },
      { label: 'Issued Date', value: e.date },
      { label: 'Due Date', value: e.dueDate },
      { label: 'Ledger State', value: e.status },
    ];
    impactNote =
      'Settling this entry immediately updates Operating Cash Balance and recalculates Bookkeeping AR Aging.';
    if (e.status !== 'Settled') {
      actionButton = (
        <button
          type="button"
          disabled={busyActionId === e.id}
          onClick={() => onSettleInvoice(e.id)}
          className="kme-facet w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors disabled:opacity-50"
        >
          {busyActionId === e.id ? 'Settling...' : 'Mark Entry Settled'}
        </button>
      );
    }
  } else if (record.kind === 'deal') {
    const d = record.data;
    system = 'crm';
    title = `${d.account} — ${d.dealName}`;
    subtitle = `CRM Pipeline · ${d.id}`;
    rows = [
      { label: 'Contract Value', value: formatCurrency(d.value) },
      { label: 'Current Stage', value: d.stage },
      { label: 'Win Probability', value: `${d.probability}%` },
      { label: 'Account Owner', value: d.owner },
      { label: 'Expected Close', value: d.expectedClose },
      { label: 'Linked SKU', value: d.requiresInventorySku || 'Software / Services only' },
      { label: 'Linked Project', value: d.linkedProjectCode || 'To be provisioned on close' },
    ];
    impactNote =
      'Advancing to Closed Won automatically creates an AR Invoice in Bookkeeping and reserves required hardware SKUs in Inventory.';
    if (d.stage !== 'Closed Won') {
      actionButton = (
        <button
          type="button"
          disabled={busyActionId === d.id}
          onClick={() => onAdvanceDeal(d.id)}
          className="kme-facet w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors disabled:opacity-50"
        >
          {d.stage === 'Negotiation' ? 'Close Deal as Won' : 'Advance Deal Stage'}
        </button>
      );
    }
  } else if (record.kind === 'inventory') {
    const i = record.data;
    system = 'inventory';
    const available = i.onHand - i.reserved;
    title = `${i.sku} · ${i.name}`;
    subtitle = `Inventory · ${i.warehouse}`;
    rows = [
      { label: 'On Hand Units', value: String(i.onHand) },
      { label: 'Reserved for Orders', value: String(i.reserved) },
      { label: 'Unreserved Available', value: String(available) },
      { label: 'Reorder Point', value: String(i.reorderPoint) },
      { label: 'Incoming PO Units', value: String(i.incomingPoUnits) },
      { label: 'Unit Cost', value: formatCurrency(i.unitCost) },
      { label: 'Total Holding Value', value: formatCurrency(i.onHand * i.unitCost) },
    ];
    impactNote =
      'Issuing a Restock PO orders 60 units to this hub and logs a corresponding AP Vendor payable in Bookkeeping.';
    actionButton = (
      <button
        type="button"
        disabled={busyActionId === i.id}
        onClick={() => onRestockSku(i.id)}
        className="kme-facet w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors disabled:opacity-50"
      >
        {busyActionId === i.id ? 'Creating PO...' : 'Issue Restock PO (60 Units)'}
      </button>
    );
  } else if (record.kind === 'project') {
    const p = record.data;
    system = 'projects';
    const burn = ((p.budgetSpent / p.budgetTotal) * 100).toFixed(1);
    title = `${p.code} · ${p.name}`;
    subtitle = `Project Management · ${p.client}`;
    rows = [
      { label: 'Project Manager', value: p.manager },
      { label: 'Completion', value: `${p.progressPct}%` },
      { label: 'Budget Spent', value: `${formatCurrency(p.budgetSpent)} (${burn}%)` },
      { label: 'Total Budget', value: formatCurrency(p.budgetTotal) },
      { label: 'Next Milestone', value: p.nextMilestone },
      { label: 'Target Due Date', value: p.dueDate },
      { label: 'Assigned Team', value: `${p.teamSize} members` },
    ];
    impactNote =
      'Logging a milestone advances delivery completion and updates cross-system SLA compliance metrics.';
    if (p.progressPct < 100) {
      actionButton = (
        <button
          type="button"
          disabled={busyActionId === p.id}
          onClick={() => onCompleteMilestone(p.id)}
          className="kme-facet w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors disabled:opacity-50"
        >
          {busyActionId === p.id ? 'Updating...' : 'Log Milestone Progress (+12%)'}
        </button>
      );
    }
  } else if (record.kind === 'hr_req') {
    const r = record.data;
    system = 'hr';
    title = `${r.id} · ${r.role}`;
    subtitle = `HR Requisition · ${r.department}`;
    rows = [
      { label: 'Priority', value: r.priority },
      { label: 'Annualized Target Comp', value: formatCurrency(r.targetSalary) },
      { label: 'Days Open', value: `${r.daysOpen} days` },
      { label: 'Linked Initiative', value: r.linkedProject },
      { label: 'Status', value: r.status },
    ];
    impactNote =
      'Approving this hire adds +1 headcount to the division and updates the monthly payroll forecast in Bookkeeping.';
    if (r.status === 'Open') {
      actionButton = (
        <button
          type="button"
          disabled={busyActionId === r.id}
          onClick={() => onApproveRequisition(r.id)}
          className="kme-facet w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors disabled:opacity-50"
        >
          {busyActionId === r.id ? 'Approving...' : 'Approve Requisition'}
        </button>
      );
    }
  } else if (record.kind === 'hr_dept') {
    const d = record.data;
    system = 'hr';
    title = d.department;
    subtitle = `HR Division · Lead: ${d.lead}`;
    rows = [
      { label: 'Active Headcount', value: String(d.headcount) },
      { label: 'Open Requisitions', value: String(d.openRequisitions) },
      { label: 'Utilization Rate', value: `${d.utilizationPct}%` },
      { label: 'Attendance Today', value: `${d.attendanceTodayPct}%` },
      { label: 'Annualized Attrition', value: `${d.attritionPct}%` },
      { label: 'Monthly Payroll', value: formatCurrency(d.monthlyPayroll) },
    ];
    impactNote =
      'Division utilization and headcount feed directly into Project Management capacity and Bookkeeping payroll.';
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end p-0 sm:p-3">
      <div
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Record spatial inspector"
        className="kme-plane-active kme-plane-enter relative z-10 w-full max-w-md sm:rounded-xl h-full flex flex-col justify-between p-6 overflow-y-auto"
      >
        <div>
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/90">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                <GeometryGlyph section={system} className="h-3.5 w-3.5" />
                <span>{subtitle}</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1.5 tracking-tight">
                {title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              className="p-2 -mr-1 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <dl className="divide-y divide-slate-200/80 dark:divide-slate-800/90 my-4">
            {rows.map((r) => (
              <div key={r.label} className="py-3 flex items-baseline justify-between gap-4 text-sm">
                <dt className="text-slate-500 dark:text-slate-400">{r.label}</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-white text-right">
                  {r.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="kme-well p-4 rounded-lg text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <span className="font-medium text-slate-900 dark:text-white block mb-1">
              Cross-System Impact
            </span>
            {impactNote}
          </div>
        </div>

        <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800/90 mt-6 space-y-2.5">
          {actionButton}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onJumpToSystem(system);
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 kme-plane rounded-lg hover:border-blue-500/40 whitespace-nowrap"
            >
              <span>Open {SYSTEM_LABELS[system]}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 kme-plane rounded-lg hover:border-slate-400/50 whitespace-nowrap"
            >
              Close
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
