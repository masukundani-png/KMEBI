import React, { useEffect, useState } from 'react';
import type { AlertThresholds } from '../types/bi';
import { DimensionalCard } from './DimensionalCard';
import { GeometryGlyph } from './GeometryIcons';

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

  useEffect(() => {
    setForm(thresholds);
  }, [
    thresholds.minCashRunwayMonths,
    thresholds.maxOverdueInvoices,
    thresholds.minInventoryFillRatePct,
    thresholds.maxProjectOverrunPct,
    thresholds.maxAttritionPct,
  ]);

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
    setSavedNotice(false);
    setForm({
      minCashRunwayMonths: 10,
      maxOverdueInvoices: 2,
      minInventoryFillRatePct: 93,
      maxProjectOverrunPct: 90,
      maxAttritionPct: 8.5,
    });
  };

  const fields: {
    key: keyof AlertThresholds;
    index: string;
    system: string;
    label: string;
    description: string;
    unit: string;
    step: string;
  }[] = [
    {
      key: 'minCashRunwayMonths',
      index: '01',
      system: 'Bookkeeping',
      label: 'Minimum Cash Runway',
      description: 'Trigger warning if operating runway drops below this month floor.',
      unit: 'months',
      step: '0.5',
    },
    {
      key: 'maxOverdueInvoices',
      index: '02',
      system: 'Bookkeeping · CRM',
      label: 'Maximum Overdue Invoices',
      description: 'Escalate severity to critical when overdue AR count reaches this limit.',
      unit: 'invoices',
      step: '1',
    },
    {
      key: 'minInventoryFillRatePct',
      index: '03',
      system: 'Inventory',
      label: 'Minimum SKU Fill Rate',
      description: 'Flag stock health if fulfillable SKU coverage drops under this percentage.',
      unit: '%',
      step: '0.5',
    },
    {
      key: 'maxProjectOverrunPct',
      index: '04',
      system: 'Project Management',
      label: 'Project Budget Burn Alert',
      description: 'Alert managers when an active project consumes this share of allocated budget.',
      unit: '%',
      step: '1',
    },
    {
      key: 'maxAttritionPct',
      index: '05',
      system: 'Human Resources',
      label: 'Division Attrition Ceiling',
      description: 'Flag department retention when annualized turnover exceeds this rate.',
      unit: '%',
      step: '0.5',
    },
  ];

  return (
    <div className="max-w-4xl">
      <DimensionalCard reticles className="p-6 sm:p-8">
        <div className="flex items-start gap-3.5 pb-6 border-b border-slate-200/80 dark:border-slate-800/90">
          <div className="h-10 w-10 rounded-lg kme-well flex items-center justify-center shrink-0">
            <GeometryGlyph section="thresholds" className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white tracking-tight">
              Executive Threshold Governance
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Calibrate the cross-system operating limits that trigger real-time alerts and spatial severity highlights across all five modules.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-2">
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/90">
            {fields.map((f) => (
              <div
                key={f.key}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="max-w-lg">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">
                      {f.index}
                    </span>
                    <span className="font-medium text-blue-600 dark:text-blue-400">
                      {f.system}
                    </span>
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

                <div className="flex items-center gap-2.5 shrink-0">
                  <input
                    id={f.key}
                    type="number"
                    step={f.step}
                    value={form[f.key]}
                    onChange={(e) => {
                      setSavedNotice(false);
                      setForm((prev) => ({
                        ...prev,
                        [f.key]: Number(e.target.value),
                      }));
                    }}
                    className="w-28 px-3 py-2 text-right font-mono tabular-nums text-sm kme-well rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400 w-14">
                    {f.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-6 mt-2 border-t border-slate-200/80 dark:border-slate-800/90 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              {savedNotice && (
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  Thresholds saved and recalculated across all planes.
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 kme-plane rounded-lg hover:border-slate-400/60 whitespace-nowrap shrink-0"
              >
                Reset Defaults
              </button>
              <button
                type="submit"
                disabled={saving}
                className="kme-facet px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {saving ? 'Applying...' : 'Apply Rules'}
              </button>
            </div>
          </div>
        </form>
      </DimensionalCard>
    </div>
  );
};
