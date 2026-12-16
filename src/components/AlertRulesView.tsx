import React, { useState } from 'react';
import type { AlertThresholds } from '../types/bi';

interface AlertRulesViewProps {
  thresholds: AlertThresholds;
  onSaveThresholds: (next: AlertThresholds) => Promise<void>;
}

export const AlertRulesView: React.FC<AlertRulesViewProps> = ({
  thresholds,
  onSaveThresholds,
}) => {
  const [form, setForm] = useState<AlertThresholds>(thresholds);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveThresholds(form);
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    const defaults: AlertThresholds = {
      minCashRunwayMonths: 10,
      maxOverdueInvoices: 2,
      minInventoryFillRatePct: 93,
      maxProjectOverrunPct: 90,
      maxAttritionPct: 8.5,
    };
    setForm(defaults);
  };

  const fields: {
    key: keyof AlertThresholds;
    system: string;
    label: string;
    description: string;
    unit: string;
    step: string;
  }[] = [
    {
      key: 'minCashRunwayMonths',
      system: 'Bookkeeping',
      label: 'Minimum Cash Runway',
      description: 'Trigger warning if operating runway drops below this month floor.',
      unit: 'months',
      step: '0.5',
    },
    {
      key: 'maxOverdueInvoices',
      system: 'Bookkeeping · CRM',
      label: 'Maximum Overdue Invoices',
      description: 'Escalate severity to critical when overdue AR count reaches this limit.',
      unit: 'invoices',
      step: '1',
    },
    {
      key: 'minInventoryFillRatePct',
      system: 'Inventory',
      label: 'Minimum SKU Fill Rate',
      description: 'Flag stock health if fulfillable SKU coverage drops under this percentage.',
      unit: '%',
      step: '0.5',
    },
    {
      key: 'maxProjectOverrunPct',
      system: 'Project Management',
      label: 'Project Budget Burn Alert',
      description: 'Alert managers when an active project consumes this share of allocated budget.',
      unit: '%',
      step: '1',
    },
    {
      key: 'maxAttritionPct',
      system: 'Human Resources',
      label: 'Division Attrition Ceiling',
      description: 'Flag department retention when annualized turnover exceeds this rate.',
      unit: '%',
      step: '0.5',
    },
  ];

  return (
    <div className="max-w-3xl">
      <section className="kme-panel rounded-xl p-6">
        <div className="mb-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Executive Threshold Governance
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure the cross-system operating limits that trigger real-time alerts on the Executive Overview.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {fields.map((f) => (
              <div
                key={f.key}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="max-w-md">
                  <div className="text-xs font-medium text-sky-600 dark:text-sky-400">
                    {f.system}
                  </div>
                  <label
                    htmlFor={f.key}
                    className="block text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5"
                  >
                    {f.label}
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {f.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input
                    id={f.key}
                    type="number"
                    step={f.step}
                    value={form[f.key]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [f.key]: Number(e.target.value),
                      }))
                    }
                    className="w-28 px-3 py-2 text-right font-mono tabular-nums text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400 w-14">
                    {f.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              {savedNotice && (
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  Thresholds saved and recalculated across all modules.
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Reset Defaults
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 rounded-lg whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {saving ? 'Applying...' : 'Apply Rules'}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
};
