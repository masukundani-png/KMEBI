import React, { useMemo, useState } from 'react';
import type { ExecutiveSnapshot, NavSection, SystemKey } from '../types/bi';
import { formatCurrency } from '../lib/formatters';

export type FlowLayer = 'all' | 'revenue' | 'delivery' | 'cost';

interface SpatialNode {
  id: SystemKey;
  index: string;
  title: string;
  stratum: string;
  metric: string;
  sub: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  anchorY: number;
  severity: 'nominal' | 'warning' | 'critical';
  roleSummary: string;
}

interface SpatialLink {
  id: string;
  from: SystemKey;
  to: SystemKey;
  label: string;
  layer: Exclude<FlowLayer, 'all'>;
  path: string;
  labelX: number;
  labelY: number;
}

const FLOW_LAYERS: { id: FlowLayer; label: string }[] = [
  { id: 'all', label: 'All Planes' },
  { id: 'revenue', label: 'Revenue' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'cost', label: 'Cost' },
];

interface SpatialMapProps {
  snapshot: ExecutiveSnapshot;
  onSelectSystem: (system: NavSection) => void;
}

/**
 * Interactive 2.5D architectural topology showing how KME BI's five systems
 * float across calibrated depth strata and converge into the financial core.
 */
export const SpatialMap: React.FC<SpatialMapProps> = ({ snapshot, onSelectSystem }) => {
  const [hoveredNode, setHoveredNode] = useState<SystemKey | null>(null);
  const [activeLayer, setActiveLayer] = useState<FlowLayer>('all');

  const nodes: SpatialNode[] = useMemo(() => {
    const overdueCount = snapshot.bookkeeping.entries.filter((e) => e.status === 'Overdue').length;
    const riskSkus = snapshot.kpis.inventory.lowStockCount + snapshot.kpis.inventory.stockoutCount;

    return [
      {
        id: 'crm',
        index: '02',
        title: 'CRM Pipeline',
        stratum: 'Demand intake',
        metric: formatCurrency(snapshot.kpis.crm.pipelineTotal, true),
        sub: `${snapshot.kpis.crm.activeDeals} open · ${formatCurrency(snapshot.kpis.crm.weightedForecast, true)} wtd`,
        cx: 150,
        cy: 90,
        w: 180,
        h: 82,
        anchorY: 162,
        severity: 'nominal',
        roleSummary:
          'Feeds AR invoices into Bookkeeping, reserves hardware in Inventory, and initiates client delivery in Projects.',
      },
      {
        id: 'inventory',
        index: '04',
        title: 'Inventory',
        stratum: 'Supply reserve',
        metric: `${snapshot.kpis.inventory.fillRatePct}%`,
        sub: `${riskSkus} risk SKUs · ${snapshot.kpis.inventory.pendingPoCount} POs`,
        cx: 650,
        cy: 90,
        w: 180,
        h: 82,
        anchorY: 162,
        severity:
          snapshot.kpis.inventory.fillRatePct < snapshot.thresholds.minInventoryFillRatePct
            ? 'critical'
            : riskSkus > 0
            ? 'warning'
            : 'nominal',
        roleSummary:
          'Fulfils CRM hardware allocations and triggers vendor AP payables in Bookkeeping on restock orders.',
      },
      {
        id: 'bookkeeping',
        index: '01',
        title: 'Bookkeeping',
        stratum: 'Financial core',
        metric: formatCurrency(snapshot.kpis.bookkeeping.cashBalance, true),
        sub:
          overdueCount > 0
            ? `${snapshot.kpis.bookkeeping.netMarginPct}% margin · ${overdueCount} overdue`
            : `${snapshot.kpis.bookkeeping.netMarginPct}% margin · ${snapshot.kpis.bookkeeping.runwayMonths}m runway`,
        cx: 400,
        cy: 188,
        w: 204,
        h: 90,
        anchorY: 266,
        severity: overdueCount >= snapshot.thresholds.maxOverdueInvoices ? 'critical' : overdueCount > 0 ? 'warning' : 'nominal',
        roleSummary:
          'Central ledger consolidating CRM receivables, Inventory payables, HR payroll, and Project milestone burn.',
      },
      {
        id: 'projects',
        index: '03',
        title: 'Projects',
        stratum: 'Execution plane',
        metric: `${snapshot.kpis.projects.onTimeRatePct}%`,
        sub: `${snapshot.kpis.projects.activeCount} active · ${snapshot.kpis.projects.atRiskCount} review`,
        cx: 158,
        cy: 288,
        w: 180,
        h: 82,
        anchorY: 358,
        severity:
          snapshot.projects.items.some((p) => p.status === 'critical')
            ? 'critical'
            : snapshot.kpis.projects.atRiskCount > 0
            ? 'warning'
            : 'nominal',
        roleSummary:
          'Executes closed CRM contracts using HR-allocated capacity while reporting milestone burn to Bookkeeping.',
      },
      {
        id: 'hr',
        index: '05',
        title: 'HR Core',
        stratum: 'Capacity plane',
        metric: `${snapshot.kpis.hr.totalHeadcount} staff`,
        sub: `${snapshot.kpis.hr.utilizationPct}% util · ${snapshot.kpis.hr.openRequisitions} open reqs`,
        cx: 642,
        cy: 288,
        w: 180,
        h: 82,
        anchorY: 358,
        severity: snapshot.kpis.hr.openRequisitions >= 4 ? 'warning' : 'nominal',
        roleSummary:
          'Supplies staffed capacity to Projects and streams recurring division payroll into Bookkeeping.',
      },
    ];
  }, [snapshot]);

  const links: SpatialLink[] = useMemo(
    () => [
      {
        id: 'crm-bk',
        from: 'crm',
        to: 'bookkeeping',
        label: 'AR invoicing',
        layer: 'revenue',
        path: 'M 240 108 Q 282 132 298 168',
        labelX: 286,
        labelY: 122,
      },
      {
        id: 'crm-inv',
        from: 'crm',
        to: 'inventory',
        label: 'SKU allocation',
        layer: 'delivery',
        path: 'M 240 76 Q 400 36 560 76',
        labelX: 400,
        labelY: 48,
      },
      {
        id: 'crm-prj',
        from: 'crm',
        to: 'projects',
        label: 'Contract scope',
        layer: 'revenue',
        path: 'M 118 131 L 118 247',
        labelX: 118,
        labelY: 192,
      },
      {
        id: 'inv-bk',
        from: 'inventory',
        to: 'bookkeeping',
        label: 'Restock AP',
        layer: 'cost',
        path: 'M 560 108 Q 518 132 502 168',
        labelX: 514,
        labelY: 122,
      },
      {
        id: 'inv-hr',
        from: 'inventory',
        to: 'hr',
        label: 'Hub staffing',
        layer: 'delivery',
        path: 'M 682 131 L 682 247',
        labelX: 682,
        labelY: 192,
      },
      {
        id: 'prj-bk',
        from: 'projects',
        to: 'bookkeeping',
        label: 'Milestone burn',
        layer: 'cost',
        path: 'M 248 272 Q 284 246 298 212',
        labelX: 294,
        labelY: 256,
      },
      {
        id: 'hr-bk',
        from: 'hr',
        to: 'bookkeeping',
        label: 'Payroll run',
        layer: 'cost',
        path: 'M 552 272 Q 516 246 502 212',
        labelX: 506,
        labelY: 256,
      },
      {
        id: 'hr-prj',
        from: 'hr',
        to: 'projects',
        label: 'Team capacity',
        layer: 'delivery',
        path: 'M 552 302 Q 400 348 248 302',
        labelX: 400,
        labelY: 320,
      },
    ],
    []
  );

  // Build subtle isometric diamond datum floor lines
  const isoGridLines = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    const steps = 6;
    const top = { x: 400, y: 66 };
    const right = { x: 760, y: 222 };
    const bottom = { x: 400, y: 378 };
    const left = { x: 40, y: 222 };

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Top-Left -> Bottom-Right parallels
      lines.push({
        key: `a-${i}`,
        x1: top.x + (left.x - top.x) * t,
        y1: top.y + (left.y - top.y) * t,
        x2: right.x + (bottom.x - right.x) * t,
        y2: right.y + (bottom.y - right.y) * t,
      });
      // Top-Right -> Bottom-Left parallels
      lines.push({
        key: `b-${i}`,
        x1: top.x + (right.x - top.x) * t,
        y1: top.y + (right.y - top.y) * t,
        x2: left.x + (bottom.x - left.x) * t,
        y2: left.y + (bottom.y - left.y) * t,
      });
    }
    return lines;
  }, []);

  const isLinkHighlighted = (link: SpatialLink): boolean => {
    if (hoveredNode) {
      return (
        (link.from === hoveredNode || link.to === hoveredNode) &&
        (activeLayer === 'all' || link.layer === activeLayer)
      );
    }
    return activeLayer !== 'all' && link.layer === activeLayer;
  };

  const isLinkVisible = (link: SpatialLink): boolean => {
    if (activeLayer !== 'all' && link.layer !== activeLayer) return false;
    return true;
  };

  const connectedToHovered = useMemo(() => {
    if (!hoveredNode) return null;
    const set = new Set<SystemKey>([hoveredNode]);
    links.forEach((l) => {
      if (activeLayer !== 'all' && l.layer !== activeLayer) return;
      if (l.from === hoveredNode) set.add(l.to);
      if (l.to === hoveredNode) set.add(l.from);
    });
    return set;
  }, [hoveredNode, links, activeLayer]);

  const activeNodeObj = hoveredNode ? nodes.find((n) => n.id === hoveredNode) : null;

  const severityStroke = (sev: SpatialNode['severity'], isFocused: boolean) => {
    if (isFocused) return '#60A5FA';
    if (sev === 'critical') return 'rgba(239, 68, 68, 0.58)';
    if (sev === 'warning') return 'rgba(245, 158, 11, 0.55)';
    return undefined;
  };

  return (
    <div className="flex flex-col h-full justify-between gap-4">
      {/* Header + Spatial Plane Focus Filter */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white tracking-tight">
            Enterprise Spatial Architecture
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Five interconnected operational planes anchored to the financial ledger · select any node to inspect
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter spatial relationship plane"
          className="inline-flex items-center gap-0.5 p-1 kme-well rounded-lg"
        >
          {FLOW_LAYERS.map((layer) => {
            const selected = activeLayer === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveLayer(layer.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 ${
                  selected
                    ? 'bg-white text-blue-700 dark:bg-blue-600/25 dark:text-blue-200 border border-blue-500/25 shadow-xs'
                    : 'border border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {layer.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recessed Isometric Basin */}
      <div className="relative rounded-lg kme-basin-bg border border-slate-300/60 dark:border-slate-700/40 overflow-hidden shadow-inner">
        <svg
          viewBox="0 0 800 388"
          className="w-full h-auto min-h-[260px] max-h-[395px] block select-none"
          role="img"
          aria-label="Interactive layered topology of CRM, Inventory, Bookkeeping, Projects, and HR Core"
        >
          <defs>
            <linearGradient id="kmeSlabDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#131E34" />
              <stop offset="100%" stopColor="#0A101E" />
            </linearGradient>
            <linearGradient id="kmeSlabCoreDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#172746" />
              <stop offset="100%" stopColor="#0B1325" />
            </linearGradient>
            <linearGradient id="kmePinGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.08" />
            </linearGradient>
            <radialGradient id="kmeFloorGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
              <stop offset="60%" stopColor="#2563EB" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
            </radialGradient>
            <marker
              id="kmeArrowBlue"
              viewBox="0 0 8 8"
              refX="6"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 1 1.5 L 6.5 4 L 1 6.5" fill="none" stroke="#60A5FA" strokeWidth="1.4" />
            </marker>
          </defs>

          {/* Isometric Floor Datum Grid */}
          <g className="stroke-slate-400/25 dark:stroke-slate-400/[0.11]" strokeWidth="0.9">
            {isoGridLines.map((l) => (
              <line key={l.key} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
            ))}
          </g>

          {/* Outer isometric horizon diamond border */}
          <polygon
            points="400,66 760,222 400,378 40,222"
            fill="none"
            className="stroke-slate-400/40 dark:stroke-blue-400/20"
            strokeWidth="1"
          />

          {/* Central core coordinate halo & concentric isometric ellipses */}
          <ellipse cx="400" cy="242" rx="185" ry="78" fill="url(#kmeFloorGlow)" />
          <ellipse
            cx="400"
            cy="242"
            rx="156"
            ry="64"
            fill="none"
            className="stroke-blue-600/20 dark:stroke-blue-400/20"
            strokeDasharray="3 5"
            strokeWidth="1"
          />
          <ellipse
            cx="400"
            cy="242"
            rx="98"
            ry="40"
            fill="none"
            className="stroke-blue-600/30 dark:stroke-blue-400/30"
            strokeWidth="1"
          />

          {/* Elevation Drop Pins & Floor Anchors */}
          {nodes.map((node) => {
            const isDimmed = connectedToHovered ? !connectedToHovered.has(node.id) : false;
            const isFocused = hoveredNode === node.id || (node.id === 'bookkeeping' && !hoveredNode);
            return (
              <g
                key={`pin-${node.id}`}
                className="transition-opacity duration-200"
                opacity={isDimmed ? 0.25 : 1}
              >
                <ellipse
                  cx={node.cx}
                  cy={node.anchorY}
                  rx={node.id === 'bookkeeping' ? 54 : 38}
                  ry={node.id === 'bookkeeping' ? 12 : 9}
                  className="fill-slate-900/12 dark:fill-black/55"
                />
                <line
                  x1={node.cx}
                  y1={node.cy + node.h / 2}
                  x2={node.cx}
                  y2={node.anchorY}
                  stroke={isFocused ? 'url(#kmePinGrad)' : undefined}
                  className={isFocused ? '' : 'stroke-slate-400/40 dark:stroke-slate-500/30'}
                  strokeDasharray="2 3"
                  strokeWidth={isFocused ? '1.3' : '0.9'}
                />
                <circle
                  cx={node.cx}
                  cy={node.anchorY}
                  r={isFocused ? 3 : 2}
                  className={
                    isFocused
                      ? 'fill-blue-600 dark:fill-blue-400'
                      : 'fill-slate-400 dark:fill-slate-500'
                  }
                />
              </g>
            );
          })}

          {/* Cross-System Relationship Vectors */}
          {links.map((link) => {
            const visible = isLinkVisible(link);
            const lit = isLinkHighlighted(link);
            const dimmed = !visible || (hoveredNode !== null && !lit);
            return (
              <g
                key={link.id}
                className="transition-opacity duration-200"
                opacity={dimmed ? 0.14 : 1}
              >
                <path
                  d={link.path}
                  fill="none"
                  className={
                    lit
                      ? 'stroke-blue-500/45 dark:stroke-blue-400/40'
                      : 'stroke-slate-400/45 dark:stroke-slate-500/30'
                  }
                  strokeWidth={lit ? '1.6' : '1.1'}
                />
                {visible && (
                  <path
                    d={link.path}
                    fill="none"
                    stroke={lit ? '#60A5FA' : '#3B82F6'}
                    strokeOpacity={lit ? 0.95 : 0.48}
                    strokeWidth={lit ? '1.8' : '1.2'}
                    markerEnd={lit ? 'url(#kmeArrowBlue)' : undefined}
                    className="kme-flow-line"
                  />
                )}
              </g>
            );
          })}

          {/* Floating Dimensional System Plates */}
          {nodes.map((node) => {
            const x = node.cx - node.w / 2;
            const y = node.cy - node.h / 2;
            const isHovered = hoveredNode === node.id;
            const isCore = node.id === 'bookkeeping';
            const isDimmed = connectedToHovered ? !connectedToHovered.has(node.id) : false;
            const customStroke = severityStroke(node.severity, isHovered);

            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`Open ${node.title}: ${node.metric}, ${node.sub}`}
                onClick={() => onSelectSystem(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSystem(node.id);
                  }
                }}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
                onFocus={() => setHoveredNode(node.id)}
                onBlur={() => setHoveredNode(null)}
                className="cursor-pointer outline-none"
                style={{
                  transform: isHovered ? 'translateY(-5px)' : 'translateY(0px)',
                  opacity: isDimmed ? 0.36 : 1,
                  transition: 'transform 190ms cubic-bezier(0.16, 1, 0.3, 1), opacity 190ms ease',
                }}
              >
                {/* Extruded 3D bottom slab rim */}
                <rect
                  x={x + 2}
                  y={y + 6}
                  width={node.w - 4}
                  height={node.h}
                  rx="8"
                  className={
                    isCore
                      ? 'fill-slate-300/90 dark:fill-[#070E1D]'
                      : 'fill-slate-300/80 dark:fill-[#060B16]'
                  }
                />

                {/* Main floating glass plate */}
                <rect
                  x={x}
                  y={y}
                  width={node.w}
                  height={node.h}
                  rx="8"
                  className={`${isCore ? 'kme-svg-plate-core' : 'kme-svg-plate'} ${
                    customStroke
                      ? ''
                      : isCore
                      ? 'stroke-blue-500/45 dark:stroke-blue-400/45'
                      : 'stroke-slate-300/90 dark:stroke-slate-600/50'
                  }`}
                  stroke={customStroke}
                  strokeWidth={isHovered ? '1.6' : isCore ? '1.25' : '1'}
                />

                {/* Top specular edge highlight */}
                <line
                  x1={x + 10}
                  y1={y + 1}
                  x2={x + node.w - 10}
                  y2={y + 1}
                  stroke={isHovered || isCore ? '#93C5FD' : '#CBD5E1'}
                  strokeOpacity={isHovered ? 0.72 : isCore ? 0.42 : 0.22}
                  strokeWidth="1"
                />

                {/* Header line: index + title + status */}
                <text
                  x={x + 14}
                  y={y + 21}
                  className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
                >
                  {node.index}
                </text>
                <text
                  x={x + 32}
                  y={y + 21}
                  className="fill-slate-700 dark:fill-slate-200 font-display text-[11.5px] font-semibold"
                >
                  {node.title}
                </text>
                {node.severity !== 'nominal' && (
                  <text
                    x={x + node.w - 13}
                    y={y + 21}
                    textAnchor="end"
                    className={`font-sans text-[9.5px] font-medium ${
                      node.severity === 'critical'
                        ? 'fill-red-600 dark:fill-red-400'
                        : 'fill-amber-600 dark:fill-amber-400'
                    }`}
                  >
                    {node.severity === 'critical' ? 'Critical' : 'Review'}
                  </text>
                )}

                {/* Primary KPI value */}
                <text
                  x={x + 14}
                  y={y + (isCore ? 54 : 49)}
                  className="fill-slate-900 dark:fill-white font-mono text-[18px] font-semibold"
                >
                  {node.metric}
                </text>

                {/* Context line */}
                <text
                  x={x + 14}
                  y={y + node.h - 12}
                  className="fill-slate-500 dark:fill-slate-400 font-mono text-[9.5px]"
                >
                  {node.sub}
                </text>
              </g>
            );
          })}

          {/* Crisp Inline Relationship Labels (rendered above plates only when highlighted) */}
          {links.map((link) => {
            if (!isLinkHighlighted(link)) return null;
            return (
              <g key={`lbl-${link.id}`} className="pointer-events-none">
                <rect
                  x={link.labelX - 44}
                  y={link.labelY - 10}
                  width="88"
                  height="18"
                  rx="4"
                  className="fill-white/95 dark:fill-[#0B1528]/95 stroke-blue-500/40"
                  strokeWidth="0.9"
                />
                <text
                  x={link.labelX}
                  y={link.labelY + 2.5}
                  textAnchor="middle"
                  className="fill-blue-700 dark:fill-blue-200 font-sans text-[9.5px] font-medium"
                >
                  {link.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Dynamic Spatial Relationship Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
        {activeNodeObj ? (
          <p className="min-w-0">
            <span className="font-medium text-slate-900 dark:text-white">
              {activeNodeObj.title}
            </span>
            <span className="mx-1.5 text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-blue-600 dark:text-blue-400">{activeNodeObj.stratum}</span>
            <span className="mx-1.5 text-slate-400" aria-hidden="true">
              —
            </span>
            <span>{activeNodeObj.roleSummary}</span>
          </p>
        ) : (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Hover a module to isolate upstream and downstream links</span>
            <span className="text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              5 planes synchronized
            </span>
          </p>
        )}
        <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-500 shrink-0">
          {snapshot.alerts.length} open alerts
        </span>
      </div>
    </div>
  );
};
