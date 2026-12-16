import React, { useState } from 'react';
import type { TimeSeriesPoint } from '../types/bi';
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
      <div className="h-60 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No time-series data available for this timeframe.
      </div>
    );
  }

  const width = 700;
  const height = 248;
  const padLeft = 58;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 30;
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
  const tooltipOnLeft = hoverIdx !== null && hoverIdx > data.length / 2;

  return (
    <div className="relative select-none rounded-lg kme-well px-3 pt-3 pb-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56 sm:h-60 overflow-visible"
        role="img"
        aria-label="Cross-system revenue, operating expenses, and pipeline trend chart"
      >
        <defs>
          <linearGradient id="kmeRevFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.24" />
            <stop offset="80%" stopColor="#2563EB" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Vertical hairline station guides */}
        {data.map((d, i) => (
          <line
            key={`v-${d.label}`}
            x1={getX(i)}
            y1={padTop}
            x2={getX(i)}
            y2={padTop + plotH}
            className="stroke-slate-300/35 dark:stroke-slate-500/[0.08]"
            strokeWidth="1"
          />
        ))}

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
                className="stroke-slate-300/70 dark:stroke-slate-400/[0.11]"
                strokeDasharray={t === 0 ? undefined : '2 4'}
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-500 font-mono text-[10px]"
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
            strokeWidth="1.6"
            strokeDasharray="4 4"
            strokeOpacity="0.85"
          />
        )}
        <path d={expensesPath} fill="none" stroke="#64748B" strokeWidth="1.75" />
        <path d={revenuePath} fill="none" stroke="#3B82F6" strokeWidth="2.4" />

        {/* X-Axis Labels */}
        {data.map((d, i) => (
          <text
            key={d.label}
            x={getX(i)}
            y={height - 8}
            textAnchor="middle"
            className={`font-mono text-[10px] ${
              hoverIdx === i
                ? 'fill-blue-600 dark:fill-blue-300 font-semibold'
                : 'fill-slate-500 dark:fill-slate-400'
            }`}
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
            stroke="#60A5FA"
            strokeOpacity="0.6"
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
                  stroke="#60A5FA"
                  strokeOpacity="0.55"
                  strokeWidth="1.25"
                />
              )}
              <circle
                cx={cx}
                cy={cyRev}
                r={isHovered ? 4 : 2.5}
                fill="#3B82F6"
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

      {/* Dynamically positioned hover readout (keeps hovered curve unobstructed) */}
      {activePoint && hoverIdx !== null && (
        <div
          className={`pointer-events-none absolute top-4 ${
            tooltipOnLeft ? 'left-16' : 'right-5'
          } kme-plane-active rounded-lg px-3.5 py-2.5 text-xs`}
        >
          <div className="font-mono text-[11px] font-medium text-blue-700 dark:text-blue-300 mb-1.5">
            {activePoint.label}
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-500 dark:text-slate-400">Revenue</span>
              <span className="text-slate-900 dark:text-white font-semibold">
                {formatCurrency(activePoint.revenue)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-500 dark:text-slate-400">Expenses</span>
              <span className="text-slate-800 dark:text-slate-200">
                {formatCurrency(activePoint.expenses)}
              </span>
            </div>
            {showPipeline && (
              <div className="flex items-center justify-between gap-6">
                <span className="text-emerald-600 dark:text-emerald-400">Pipeline</span>
                <span className="text-slate-800 dark:text-slate-200">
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

export const SparklineSpread: React.FC<{ data: TimeSeriesPoint[] }> = ({ data }) => {
  if (!data || data.length < 2) return null;
  const w = 220;
  const h = 44;
  const max = Math.max(...data.map((d) => Math.max(d.revenue, d.expenses)), 1);
  const min = Math.min(...data.map((d) => Math.min(d.revenue, d.expenses)), 0);
  const span = Math.max(max - min, 1);

  const pts = (fn: (d: TimeSeriesPoint) => number) =>
    data
      .map(
        (d, i) =>
          `${((i / (data.length - 1)) * w).toFixed(1)},${(
            h - 4 - ((fn(d) - min) / span) * (h - 8)
          ).toFixed(1)}`
      )
      .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-11 overflow-visible" aria-hidden="true">
      <polyline
        points={pts((d) => d.expenses)}
        fill="none"
        stroke="#64748B"
        strokeWidth="1.25"
        strokeDasharray="2 3"
      />
      <polyline
        points={pts((d) => d.revenue)}
        fill="none"
        stroke="#3B82F6"
        strokeWidth="2"
      />
    </svg>
  );
};

interface ArcGaugeProps {
  label: string;
  valuePct: number;
  detail: string;
  tone?: 'blue' | 'emerald' | 'amber' | 'red';
}

export const ArcGauge: React.FC<ArcGaugeProps> = ({
  label,
  valuePct,
  detail,
  tone = 'blue',
}) => {
  const clamped = Math.max(0, Math.min(100, valuePct));
  const r = 27;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  const strokeColor = {
    blue: '#3B82F6',
    emerald: '#10B981',
    amber: '#F59E0B',
    red: '#EF4444',
  }[tone];

  return (
    <div className="flex flex-col items-start justify-between gap-3 p-4">
      <div className="relative h-16 w-16 shrink-0">
        <svg viewBox="0 0 68 68" className="h-16 w-16 -rotate-90">
          {/* Outer subtle calibrated dashed ring */}
          <circle
            cx="34"
            cy="34"
            r={32}
            fill="none"
            strokeWidth="0.9"
            strokeDasharray="1.5 4.5"
            className="stroke-slate-300 dark:stroke-slate-600/50"
          />
          <circle
            cx="34"
            cy="34"
            r={r}
            fill="none"
            strokeWidth="4.5"
            className="stroke-slate-200 dark:stroke-slate-800/90"
          />
          <circle
            cx="34"
            cy="34"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="4.5"
            strokeLinecap="butt"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-white">
          {Math.round(clamped)}%
        </span>
      </div>
      <div className="min-w-0 w-full">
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
    blue: 'bg-blue-600 dark:bg-blue-500',
    emerald: 'bg-emerald-600 dark:bg-emerald-500',
    amber: 'bg-amber-500 dark:bg-amber-400',
    red: 'bg-red-600 dark:bg-red-500',
    slate: 'bg-slate-600 dark:bg-slate-400',
  };

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const pct = Math.max(4, Math.min(100, (item.value / max) * 100));
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <div className="min-w-0 truncate">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {item.label}
                </span>
                {item.sublabel && (
                  <span className="ml-2 text-slate-500 dark:text-slate-400">{item.sublabel}</span>
                )}
              </div>
              <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white shrink-0">
                {item.displayValue}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-xs kme-well overflow-hidden border-0">
              <div
                className={`h-full transition-all duration-200 ${barColors[item.accent || 'blue']}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
