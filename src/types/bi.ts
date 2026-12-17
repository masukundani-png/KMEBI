export type SystemKey = 'hr' | 'bookkeeping' | 'crm' | 'projects' | 'inventory';

export type NavSection = 'overview' | SystemKey | 'thresholds';

export type TimeframeKey = 'today' | '7d' | '30d' | 'qtd';

export type Severity = 'nominal' | 'warning' | 'critical';

export interface SystemSyncStatus {
  system: SystemKey;
  label: string;
  recordsCount: number;
  lastSyncedAt: string;
  syncState: 'synced' | 'syncing' | 'attention';
  /** True when this system is fed live by another KME app instead of sample data. */
  live?: boolean;
}

export interface TimeSeriesPoint {
  label: string;
  revenue: number;
  expenses: number;
  pipeline: number;
  deliveryIndex: number;
}

export interface CrossSystemEvent {
  id: string;
  timestamp: string;
  system: SystemKey;
  title: string;
  detail: string;
  impactValue?: string;
  severity: Severity;
  relatedRecordId?: string;
}

export interface ExecutiveAlert {
  id: string;
  system: SystemKey;
  title: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
  severity: 'warning' | 'critical';
  affectedSystems: SystemKey[];
  actionLabel: string;
  actionType:
    | 'settle_invoice'
    | 'restock_sku'
    | 'complete_milestone'
    | 'approve_requisition'
    | 'advance_deal';
  targetId: string;
  createdAt: string;
}

export interface DepartmentHR {
  id: string;
  department: string;
  headcount: number;
  openRequisitions: number;
  utilizationPct: number;
  monthlyPayroll: number;
  attritionPct: number;
  attendanceTodayPct: number;
  lead: string;
  status: Severity;
}

export interface OpenRequisition {
  id: string;
  role: string;
  department: string;
  priority: 'Standard' | 'Urgent';
  targetSalary: number;
  daysOpen: number;
  linkedProject: string;
  status: 'Open' | 'Approved';
}

export interface LedgerEntry {
  id: string;
  date: string;
  counterparty: string;
  category: 'AR Invoice' | 'AP Vendor' | 'Payroll' | 'Tax & Ops';
  systemSource: SystemKey;
  amount: number;
  type: 'inflow' | 'outflow';
  dueDate: string;
  status: 'Settled' | 'Pending' | 'Overdue';
}

export type DealStage = 'Discovery' | 'Proposal' | 'Negotiation' | 'Closed Won';

export interface CRMDeal {
  id: string;
  account: string;
  dealName: string;
  owner: string;
  stage: DealStage;
  value: number;
  probability: number;
  expectedClose: string;
  daysInStage: number;
  requiresInventorySku?: string;
  linkedProjectCode?: string;
}

export interface ProjectItem {
  id: string;
  code: string;
  name: string;
  client: string;
  manager: string;
  progressPct: number;
  budgetTotal: number;
  budgetSpent: number;
  nextMilestone: string;
  dueDate: string;
  teamSize: number;
  status: Severity;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  warehouse: 'North Hub' | 'West Depot' | 'Central Vault';
  category: string;
  onHand: number;
  reserved: number;
  reorderPoint: number;
  unitCost: number;
  incomingPoUnits: number;
  status: Severity;
}

export interface AlertThresholds {
  minCashRunwayMonths: number;
  maxOverdueInvoices: number;
  minInventoryFillRatePct: number;
  maxProjectOverrunPct: number;
  maxAttritionPct: number;
}

export interface ExecutiveSnapshot {
  generatedAt: string;
  timeframe: TimeframeKey;
  liveTickCount: number;
  syncStatuses: SystemSyncStatus[];
  kpis: {
    hr: {
      totalHeadcount: number;
      utilizationPct: number;
      openRequisitions: number;
      monthlyPayroll: number;
      attritionPct: number;
      deltaLabel: string;
    };
    bookkeeping: {
      revenue: number;
      expenses: number;
      netMarginPct: number;
      cashBalance: number;
      arOverdueTotal: number;
      runwayMonths: number;
      deltaLabel: string;
    };
    crm: {
      pipelineTotal: number;
      weightedForecast: number;
      winRatePct: number;
      activeDeals: number;
      closedWonValue: number;
      deltaLabel: string;
    };
    projects: {
      activeCount: number;
      onTimeRatePct: number;
      avgUtilizationPct: number;
      atRiskCount: number;
      sprintVelocity: number;
      deltaLabel: string;
    };
    inventory: {
      totalValuation: number;
      fillRatePct: number;
      lowStockCount: number;
      stockoutCount: number;
      pendingPoCount: number;
      deltaLabel: string;
    };
  };
  series: Record<TimeframeKey, TimeSeriesPoint[]>;
  alerts: ExecutiveAlert[];
  events: CrossSystemEvent[];
  hr: {
    departments: DepartmentHR[];
    requisitions: OpenRequisition[];
  };
  bookkeeping: {
    entries: LedgerEntry[];
    arAging: { bucket: string; amount: number }[];
  };
  crm: {
    deals: CRMDeal[];
    funnel: { stage: DealStage; count: number; value: number }[];
  };
  projects: {
    items: ProjectItem[];
  };
  inventory: {
    items: InventoryItem[];
  };
  thresholds: AlertThresholds;
}
