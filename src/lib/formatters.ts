import type { NavSection, Severity, SystemKey } from '../types/bi';

export function formatCurrency(value: number, compact = false): string {
  if (compact) {
    if (Math.abs(value) >= 1_000_000) {
      return `$${(value / 1_000_000).toFixed(2)}M`;
    }
    if (Math.abs(value) >= 10_000) {
      return `$${(value / 1_000).toFixed(1)}k`;
    }
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export const SYSTEM_LABELS: Record<SystemKey, string> = {
  hr: 'HR Core',
  bookkeeping: 'Bookkeeping',
  crm: 'CRM Pipeline',
  projects: 'Projects',
  inventory: 'Inventory',
};

export const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Executive Overview',
  hr: 'Human Resources',
  bookkeeping: 'Bookkeeping & Ledger',
  crm: 'CRM & Sales Pipeline',
  projects: 'Project Management',
  inventory: 'Inventory & Supply Chain',
  thresholds: 'Alert Rules & Thresholds',
};

export function getSeverityStyle(severity: Severity): {
  textClass: string;
  label: string;
} {
  if (severity === 'critical') {
    return {
      textClass: 'text-red-600 dark:text-red-400',
      label: 'Critical',
    };
  }
  if (severity === 'warning') {
    return {
      textClass: 'text-amber-600 dark:text-amber-400',
      label: 'Attention',
    };
  }
  return {
    textClass: 'text-emerald-600 dark:text-emerald-400',
    label: 'Nominal',
  };
}
