import React, { useState } from 'react';
import type { ExecutiveSnapshot, NavSection, SystemKey, TimeSeriesPoint } from '../types/bi';
import { formatCurrency } from '../lib/formatters';

interface MultiSeriesChartProps {
  data: TimeSeriesPoint[];
  showPipeline?: boolean;
}

export const MultiSeriesChart: React.FC<MultiSeriesChartProps> = ({
  data,
  showPipeline = true,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No time-series data available for this timeframe.
      </div>
    );
  }

  const width = 680;
  const height = 248;
  const padLeft = 58;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    ...data.map((d) =>
      Math.max(d.revenue, d.expenses, showPipeline ? d.pipeline * 0.45 : 0)
    ),
    10_000
  );
  const yCeiling = Math.ceil((maxVal * 1.14) / 10_000) * 10_000;

  const getX = (idx: number) =>
    data.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (data.length - 1)) * plotW;

  const getY = (val: number) => padTop + plotH - (val / yCeiling) * plotH;

  const buildPath = (accessor: (d: TimeSeriesPoint) => number) =>
    data
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(accessor(d)).toFixed(1)}`)
      .join(' ');

  const revenuePath = buildPath((d) => d.revenue);
  const expensesPath = buildPath((d) => d.expenses);
  const pipelinePath = showPipeline ? buildPath((d) => d.pipeline * 0.45) : '';

  const revenueArea = `${revenuePath} L ${getX(data.length - 1).toFixed(1)} ${(
    padTop + plotH
  ).toFixed(1)} L ${getX(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];
  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-60 overflow-visible"
        role="img"
        aria-label="Cross-system revenue, operating expenses, and pipeline trend chart"
      >
        <defs>
          <linearGradient id="kmeRevFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
            <stop offset="85%" stopColor="#0284C7" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
          </linearGradient>
          <filter id="kmeLineGlow" x="-10%" y="-20%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Horizontal Gridlines & Y-Axis Labels */}
        {gridTicks.map((t) => {
          const val = yCeiling * t;
          const y = getY(val);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-slate-200 dark:stroke-white/[0.07]"
                strokeDasharray={t === 0 ? undefined : '2 4'}
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
              >
                {formatCurrency(val, true)}
              </text>
            </g>
          );
        })}

        {/* Area & Series Paths */}
        <path d={revenueArea} fill="url(#kmeRevFill)" />
        {showPipeline && (
          <path
            d={pipelinePath}
            fill="none"
            stroke="#10B981"
            strokeWidth="1.75"
            strokeDasharray="4 4"
          />
        )}
        <path d={expensesPath} fill="none" stroke="#64748B" strokeWidth="1.75" />
        <path
          d={revenuePath}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          filter="url(#kmeLineGlow)"
        />

        {/* X-Axis Labels */}
        {data.map((d, i) => (
          <text
            key={d.label}
            x={getX(i)}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
          >
            {d.label}
          </text>
        ))}

        {/* Hover Reticle Crosshair */}
        {hoverIdx !== null && (
          <line
            x1={getX(hoverIdx)}
            y1={padTop}
            x2={getX(hoverIdx)}
            y2={padTop + plotH}
            stroke="#38BDF8"
            strokeOpacity="0.45"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        )}

        {data.map((d, i) => {
          const cx = getX(i);
          const cyRev = getY(d.revenue);
          const isHovered = hoverIdx === i;
          return (
            <g key={d.label}>
              {isHovered && (
                <circle
                  cx={cx}
                  cy={cyRev}
                  r={8}
                  fill="none"
                  stroke="#38BDF8"
                  strokeOpacity="0.45"
                  strokeWidth="1.25"
                />
              )}
              <circle
                cx={cx}
                cy={cyRev}
                r={isHovered ? 4 : 2.5}
                fill="#38BDF8"
                className="transition-all duration-100"
              />
              <circle
                cx={cx}
                cy={getY(d.expenses)}
                r={isHovered ? 3.5 : 2}
                fill="#64748B"
                className="transition-all duration-100"
              />
              <rect
                x={cx - plotW / (data.length * 2)}
                y={padTop}
                width={plotW / data.length}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                className="cursor-crosshair"
              />
            </g>
          );
        })}
      </svg>

      {/* Hover Tooltip */}
      {activePoint && hoverIdx !== null && (
        <div className="pointer-events-none absolute top-2 right-3 kme-panel rounded-lg px-3.5 py-2.5 text-xs">
          <div className="font-mono text-[11px] text-sky-600 dark:text-sky-400 mb-1">
            {activePoint.label}
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex items-center justify-between gap-5">
              <span className="text-slate-500 dark:text-slate-400">Revenue</span>
              <span className="text-slate-900 dark:text-white font-medium">
                {formatCurrency(activePoint.revenue)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-5">
              <span className="text-slate-500 dark:text-slate-400">Expenses</span>
              <span className="text-slate-900 dark:text-slate-200">
                {formatCurrency(activePoint.expenses)}
              </span>
            </div>
            {showPipeline && (
              <div className="flex items-center justify-between gap-5">
                <span className="text-emerald-600 dark:text-emerald-400">Pipeline</span>
                <span className="text-slate-900 dark:text-slate-200">
                  {formatCurrency(activePoint.pipeline)}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface ArcGaugeProps {
  label: string;
  valuePct: number;
  detail: string;
  tone?: 'sky' | 'emerald' | 'amber' | 'red';
}

export const ArcGauge: React.FC<ArcGaugeProps> = ({
  label,
  valuePct,
  detail,
  tone = 'sky',
}) => {
  const clamped = Math.max(0, Math.min(100, valuePct));
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  const strokeColor = {
    sky: '#38BDF8',
    emerald: '#10B981',
    amber: '#F59E0B',
    red: '#EF4444',
  }[tone];

  return (
    <div className="flex items-center gap-3.5">
      <div className="relative h-14 w-14 shrink-0">
        <svg viewBox="0 0 60 60" className="h-14 w-14 -rotate-90">
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            strokeWidth="4.5"
            className="stroke-slate-200 dark:stroke-white/[0.08]"
          />
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono tabular-nums text-[11px] font-semibold text-slate-900 dark:text-slate-100">
          {Math.round(clamped)}%
        </span>
      </div>
      <div className="min-w-0">
        <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
          {label}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono tabular-nums mt-0.5">
          {detail}
        </div>
      </div>
    </div>
  );
};

interface SystemTopologyMapProps {
  snapshot: ExecutiveSnapshot;
  onSelectSystem: (system: NavSection) => void;
}

export const SystemTopologyMap: React.FC<SystemTopologyMapProps> = ({
  snapshot,
  onSelectSystem,
}) => {
  const [hoveredNode, setHoveredNode] = useState<SystemKey | null>(null);

  const nodes: {
    id: SystemKey;
    title: string;
    metric: string;
    sub: string;
    x: number;
    y: number;
    attention: boolean;
  }[] = [
    {
      id: 'crm',
      title: 'CRM Pipeline',
      metric: formatCurrency(snapshot.kpis.crm.pipelineTotal, true),
      sub: `${snapshot.kpis.crm.activeDeals} deals`,
      x: 110,
      y: 74,
      attention: false,
    },
    {
      id: 'inventory',
      title: 'Inventory',
      metric: `${snapshot.kpis.inventory.fillRatePct}%`,
      sub: `${snapshot.kpis.inventory.lowStockCount + snapshot.kpis.inventory.stockoutCount} risk SKUs`,
      x: 470,
      y: 74,
      attention: snapshot.kpis.inventory.fillRatePct < snapshot.thresholds.minInventoryFillRatePct,
    },
    {
      id: 'bookkeeping',
      title: 'Bookkeeping',
      metric: formatCurrency(snapshot.kpis.bookkeeping.cashBalance, true),
      sub: `${snapshot.kpis.bookkeeping.netMarginPct}% margin`,
      x: 290,
      y: 162,
      attention: snapshot.kpis.bookkeeping.arOverdueTotal > 0,
    },
    {
      id: 'projects',
      title: 'Projects',
      metric: `${snapshot.kpis.projects.onTimeRatePct}%`,
      sub: `${snapshot.kpis.projects.activeCount} active`,
      x: 110,
      y: 250,
      attention: snapshot.kpis.projects.atRiskCount > 0,
    },
    {
      id: 'hr',
      title: 'HR Core',
      metric: `${snapshot.kpis.hr.totalHeadcount} staff`,
      sub: `${snapshot.kpis.hr.utilizationPct}% util`,
      x: 470,
      y: 250,
      attention: snapshot.kpis.hr.openRequisitions >= 4,
    },
  ];

  const links: { from: SystemKey; to: SystemKey; label: string }[] = [
    { from: 'crm', to: 'bookkeeping', label: 'AR Invoicing' },
    { from: 'crm', to: 'inventory', label: 'SKU Allocation' },
    { from: 'inventory', to: 'bookkeeping', label: 'Restock AP' },
    { from: 'projects', to: 'bookkeeping', label: 'Milestone Burn' },
    { from: 'hr', to: 'bookkeeping', label: 'Payroll Run' },
    { from: 'hr', to: 'projects', label: 'Team Capacity' },
    { from: 'inventory', to: 'projects', label: 'Hardware Supply' },
  ];

  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n])) as Record<
    SystemKey,
    (typeof nodes)[number]
  >;

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 580 320"
        className="w-full h-auto max-h-[300px] select-none"
        role="img"
        aria-label="Interactive five-system operational topology map"
      >
        <defs>
          <radialGradient id="kmeCenterHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="290" cy="162" r="145" fill="url(#kmeCenterHalo)" />

        {/* Connection Vectors */}
        {links.map((link) => {
          const a = nodeById[link.from];
          const b = nodeById[link.to];
          const isLit = hoveredNode === link.from || hoveredNode === link.to;
          return (
            <g key={`${link.from}-${link.to}`}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className="stroke-slate-300/70 dark:stroke-white/[0.1]"
                strokeWidth={isLit ? '1.75' : '1'}
              />
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#38BDF8"
                strokeOpacity={isLit ? 0.95 : 0.35}
                strokeWidth={isLit ? '1.75' : '1.25'}
                className="kme-flow-line"
              />
            </g>
          );
        })}

        {/* Interactive System Nodes */}
        {nodes.map((node) => {
          const isHovered = hoveredNode === node.id;
          const cardW = 148;
          const cardH = 66;
          return (
            <g
              key={node.id}
              transform={`translate(${node.x - cardW / 2}, ${node.y - cardH / 2})`}
              onClick={() => onSelectSystem(node.id)}
              onMouseEnter={() => setHoveredNode(node.id)}
              onMouseLeave={() => setHoveredNode(null)}
              className="cursor-pointer"
            >
              <rect
                width={cardW}
                height={cardH}
                rx="10"
                className={`transition-colors duration-150 ${
                  isHovered
                    ? 'fill-white dark:fill-[#11192B]'
                    : 'fill-white/95 dark:fill-[#0B101D]'
                }`}
                stroke={
                  isHovered
                    ? '#38BDF8'
                    : node.attention
                    ? '#F59E0B'
                    : 'rgba(148, 163, 184, 0.25)'
                }
                strokeWidth={isHovered ? '1.5' : '1'}
              />
              <text
                x="12"
                y="21"
                className="fill-slate-500 dark:fill-slate-400 font-sans text-[10px] font-medium"
              >
                {node.title}
              </text>
              <text
                x="12"
                y="43"
                className="fill-slate-900 dark:fill-white font-mono text-[15px] font-semibold"
              >
                {node.metric}
              </text>
              <text
                x="12"
                y="57"
                className={`font-mono text-[9.5px] ${
                  node.attention
                    ? 'fill-amber-600 dark:fill-amber-400'
                    : 'fill-slate-500 dark:fill-slate-400'
                }`}
              >
                {node.sub}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

interface HorizontalBarItem {
  label: string;
  value: number;
  displayValue: string;
  sublabel?: string;
  accent?: 'blue' | 'emerald' | 'amber' | 'red' | 'slate';
}

export const HorizontalBarList: React.FC<{ items: HorizontalBarItem[] }> = ({ items }) => {
  const max = Math.max(...items.map((i) => i.value), 1);

  const barColors: Record<NonNullable<HorizontalBarItem['accent']>, string> = {
    blue: 'bg-sky-500 dark:bg-sky-400',
    emerald: 'bg-emerald-500 dark:bg-emerald-400',
    amber: 'bg-amber-500 dark:bg-amber-400',
    red: 'bg-red-500 dark:bg-red-400',
    slate: 'bg-slate-500 dark:bg-slate-400',
  };

  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const pct = Math.max(4, Math.min(100, (item.value / max) * 100));
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <div className="min-w-0">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {item.label}
                </span>
                {item.sublabel && (
                  <span className="ml-2 text-slate-500 dark:text-slate-400">{item.sublabel}</span>
                )}
              </div>
              <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 shrink-0">
                {item.displayValue}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-white/[0.06] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  barColors[item.accent || 'blue']
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
