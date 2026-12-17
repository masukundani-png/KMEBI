import type { BooksShare, CrmShare, HrShare, InventoryShare, ProcurementShare, DocumentsShare, PayrollShare, ProjectsShare, SupportShare } from '../src/lib/kmeSuite.ts';
import type {
  AlertThresholds,
  CRMDeal,
  CrossSystemEvent,
  DealStage,
  DepartmentHR,
  ExecutiveAlert,
  ExecutiveSnapshot,
  InventoryItem,
  LedgerEntry,
  OpenRequisition,
  ProjectItem,
  Severity,
  SystemKey,
  TimeSeriesPoint,
  TimeframeKey,
} from '../src/types/bi.ts';

function formatClockTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function isoDateOffset(daysOffset: number): string {
  const d = new Date(Date.now() + daysOffset * 86_400_000);
  return d.toISOString().slice(0, 10);
}

class BusinessIntelligenceStore {
  private tickCount = 0;
  private cashBalance = 2_485_000;
  private baseRevenue30d = 1_842_000;
  private baseExpenses30d = 1_318_000;

  private thresholds: AlertThresholds = {
    minCashRunwayMonths: 10,
    maxOverdueInvoices: 2,
    minInventoryFillRatePct: 93,
    maxProjectOverrunPct: 90,
    maxAttritionPct: 8.5,
  };

  private departments: DepartmentHR[] = [
    {
      id: 'dept-eng',
      department: 'Engineering & Delivery',
      headcount: 58,
      openRequisitions: 3,
      utilizationPct: 89.4,
      monthlyPayroll: 542_000,
      attritionPct: 6.2,
      attendanceTodayPct: 96.6,
      lead: 'Hannah Lindqvist',
      status: 'nominal',
    },
    {
      id: 'dept-sales',
      department: 'Revenue & Accounts',
      headcount: 29,
      openRequisitions: 2,
      utilizationPct: 84.1,
      monthlyPayroll: 248_000,
      attritionPct: 9.4,
      attendanceTodayPct: 93.1,
      lead: 'Marcus Vance',
      status: 'warning',
    },
    {
      id: 'dept-ops',
      department: 'Supply Chain & Logistics',
      headcount: 34,
      openRequisitions: 1,
      utilizationPct: 92.8,
      monthlyPayroll: 224_000,
      attritionPct: 5.8,
      attendanceTodayPct: 97.1,
      lead: 'Devon Alverez',
      status: 'nominal',
    },
    {
      id: 'dept-fin',
      department: 'Finance & Compliance',
      headcount: 14,
      openRequisitions: 0,
      utilizationPct: 86.5,
      monthlyPayroll: 138_000,
      attritionPct: 3.1,
      attendanceTodayPct: 100.0,
      lead: 'Priya Nair',
      status: 'nominal',
    },
    {
      id: 'dept-cx',
      department: 'Client Success',
      headcount: 21,
      openRequisitions: 2,
      utilizationPct: 91.2,
      monthlyPayroll: 166_000,
      attritionPct: 7.4,
      attendanceTodayPct: 95.2,
      lead: 'Tomasz Kowalski',
      status: 'nominal',
    },
  ];

  private requisitions: OpenRequisition[] = [
    {
      id: 'REQ-401',
      role: 'Senior Systems Integrator',
      department: 'Engineering & Delivery',
      priority: 'Urgent',
      targetSalary: 148_000,
      daysOpen: 38,
      linkedProject: 'PRJ-204',
      status: 'Open',
    },
    {
      id: 'REQ-402',
      role: 'Enterprise Account Executive',
      department: 'Revenue & Accounts',
      priority: 'Urgent',
      targetSalary: 132_000,
      daysOpen: 29,
      linkedProject: 'Q1 Expansion',
      status: 'Open',
    },
    {
      id: 'REQ-403',
      role: 'Warehouse Automation Lead',
      department: 'Supply Chain & Logistics',
      priority: 'Standard',
      targetSalary: 112_000,
      daysOpen: 19,
      linkedProject: 'PRJ-209',
      status: 'Open',
    },
    {
      id: 'REQ-404',
      role: 'Implementation Specialist',
      department: 'Client Success',
      priority: 'Standard',
      targetSalary: 94_000,
      daysOpen: 14,
      linkedProject: 'PRJ-206',
      status: 'Open',
    },
  ];

  private ledgerEntries: LedgerEntry[] = [
    {
      id: 'INV-8821',
      date: isoDateOffset(-34),
      counterparty: 'Northstar Logistics Group',
      category: 'AR Invoice',
      systemSource: 'crm',
      amount: 148_500,
      type: 'inflow',
      dueDate: isoDateOffset(-4),
      status: 'Overdue',
    },
    {
      id: 'INV-8834',
      date: isoDateOffset(-31),
      counterparty: 'Kestrel Precision Mfg',
      category: 'AR Invoice',
      systemSource: 'projects',
      amount: 92_000,
      type: 'inflow',
      dueDate: isoDateOffset(-2),
      status: 'Overdue',
    },
    {
      id: 'INV-8840',
      date: isoDateOffset(-12),
      counterparty: 'Vanguard Retail Holdings',
      category: 'AR Invoice',
      systemSource: 'crm',
      amount: 215_000,
      type: 'inflow',
      dueDate: isoDateOffset(18),
      status: 'Pending',
    },
    {
      id: 'AP-4412',
      date: isoDateOffset(-9),
      counterparty: 'Schneider Industrial Components',
      category: 'AP Vendor',
      systemSource: 'inventory',
      amount: 76_400,
      type: 'outflow',
      dueDate: isoDateOffset(6),
      status: 'Pending',
    },
    {
      id: 'INV-8845',
      date: isoDateOffset(-5),
      counterparty: 'Halcyon Energy Systems',
      category: 'AR Invoice',
      systemSource: 'projects',
      amount: 164_000,
      type: 'inflow',
      dueDate: isoDateOffset(25),
      status: 'Settled',
    },
    {
      id: 'PAY-1201',
      date: isoDateOffset(-2),
      counterparty: 'Bi-Weekly Executive & Ops Payroll',
      category: 'Payroll',
      systemSource: 'hr',
      amount: 659_000,
      type: 'outflow',
      dueDate: isoDateOffset(-2),
      status: 'Settled',
    },
    {
      id: 'INV-8851',
      date: isoDateOffset(-1),
      counterparty: 'Boreal Freight Partners',
      category: 'AR Invoice',
      systemSource: 'crm',
      amount: 118_500,
      type: 'inflow',
      dueDate: isoDateOffset(29),
      status: 'Settled',
    },
    {
      id: 'AP-4419',
      date: isoDateOffset(0),
      counterparty: 'Apex Cloud Infrastructure',
      category: 'Tax & Ops',
      systemSource: 'bookkeeping',
      amount: 34_200,
      type: 'outflow',
      dueDate: isoDateOffset(10),
      status: 'Pending',
    },
  ];

  private deals: CRMDeal[] = [
    {
      id: 'DEAL-901',
      account: 'Meridian Freight Corp',
      dealName: 'Multi-Hub Telemetry Rollout',
      owner: 'Elena Rostova',
      stage: 'Negotiation',
      value: 340_000,
      probability: 80,
      expectedClose: isoDateOffset(8),
      daysInStage: 11,
      requiresInventorySku: 'SKU-1042',
      linkedProjectCode: 'PRJ-204',
    },
    {
      id: 'DEAL-902',
      account: 'Vanguard Retail Holdings',
      dealName: 'Regional POS & Stock Sync',
      owner: 'Marcus Vance',
      stage: 'Closed Won',
      value: 215_000,
      probability: 100,
      expectedClose: isoDateOffset(-6),
      daysInStage: 4,
      requiresInventorySku: 'SKU-2088',
      linkedProjectCode: 'PRJ-206',
    },
    {
      id: 'DEAL-903',
      account: 'Helios Cold Chain',
      dealName: 'Fleet Thermal Compliance Suite',
      owner: 'Nadia Chen',
      stage: 'Proposal',
      value: 275_000,
      probability: 55,
      expectedClose: isoDateOffset(21),
      daysInStage: 9,
      requiresInventorySku: 'SKU-3015',
    },
    {
      id: 'DEAL-904',
      account: 'Cascadia Medical Supply',
      dealName: 'Automated Inventory & Ledger Bridge',
      owner: 'Elena Rostova',
      stage: 'Negotiation',
      value: 195_000,
      probability: 75,
      expectedClose: isoDateOffset(12),
      daysInStage: 14,
      linkedProjectCode: 'PRJ-209',
    },
    {
      id: 'DEAL-905',
      account: 'Alder Construction Group',
      dealName: 'Field Workforce & Asset Portal',
      owner: 'Jordan Patel',
      stage: 'Discovery',
      value: 160_000,
      probability: 30,
      expectedClose: isoDateOffset(36),
      daysInStage: 6,
    },
    {
      id: 'DEAL-906',
      account: 'Solstice BioLabs',
      dealName: 'Cold-Storage Audit & ERP Link',
      owner: 'Nadia Chen',
      stage: 'Proposal',
      value: 240_000,
      probability: 50,
      expectedClose: isoDateOffset(24),
      daysInStage: 7,
      requiresInventorySku: 'SKU-1042',
    },
    {
      id: 'DEAL-907',
      account: 'Boreal Freight Partners',
      dealName: 'Phase 2 Dock Gate Sensors',
      owner: 'Marcus Vance',
      stage: 'Closed Won',
      value: 118_500,
      probability: 100,
      expectedClose: isoDateOffset(-1),
      daysInStage: 2,
      linkedProjectCode: 'PRJ-211',
    },
  ];

  private projects: ProjectItem[] = [
    {
      id: 'PRJ-204',
      code: 'PRJ-204',
      name: 'Multi-Hub Telemetry Integration',
      client: 'Meridian Freight Corp',
      manager: 'Hannah Lindqvist',
      progressPct: 74,
      budgetTotal: 310_000,
      budgetSpent: 289_000,
      nextMilestone: 'Edge Gateway Field Cutover',
      dueDate: isoDateOffset(9),
      teamSize: 11,
      status: 'warning',
    },
    {
      id: 'PRJ-206',
      code: 'PRJ-206',
      name: 'Regional POS & Stock Sync',
      client: 'Vanguard Retail Holdings',
      manager: 'Tomasz Kowalski',
      progressPct: 86,
      budgetTotal: 215_000,
      budgetSpent: 168_000,
      nextMilestone: 'Store Batch Reconciliation UAT',
      dueDate: isoDateOffset(14),
      teamSize: 8,
      status: 'nominal',
    },
    {
      id: 'PRJ-209',
      code: 'PRJ-209',
      name: 'Warehouse Conveyor Automation',
      client: 'Cascadia Medical Supply',
      manager: 'Devon Alverez',
      progressPct: 52,
      budgetTotal: 260_000,
      budgetSpent: 141_000,
      nextMilestone: 'PLC Safety Audit Sign-off',
      dueDate: isoDateOffset(22),
      teamSize: 9,
      status: 'nominal',
    },
    {
      id: 'PRJ-211',
      code: 'PRJ-211',
      name: 'Dock Gate Sensor Phase 2',
      client: 'Boreal Freight Partners',
      manager: 'Hannah Lindqvist',
      progressPct: 92,
      budgetTotal: 118_500,
      budgetSpent: 104_200,
      nextMilestone: 'Final Stakeholder Handover',
      dueDate: isoDateOffset(5),
      teamSize: 5,
      status: 'nominal',
    },
    {
      id: 'PRJ-215',
      code: 'PRJ-215',
      name: 'General Ledger API Migration',
      client: 'Internal Finance Core',
      manager: 'Priya Nair',
      progressPct: 68,
      budgetTotal: 145_000,
      budgetSpent: 138_000,
      nextMilestone: 'Q4 Audit Trail Freeze',
      dueDate: isoDateOffset(4),
      teamSize: 6,
      status: 'critical',
    },
  ];

  private inventory: InventoryItem[] = [
    {
      id: 'INV-SKU-1',
      sku: 'SKU-1042',
      name: 'Industrial Edge Gateway v3',
      warehouse: 'North Hub',
      category: 'Hardware Telemetry',
      onHand: 38,
      reserved: 32,
      reorderPoint: 45,
      unitCost: 1_240,
      incomingPoUnits: 0,
      status: 'critical',
    },
    {
      id: 'INV-SKU-2',
      sku: 'SKU-2088',
      name: 'RFID Dock Scanner Array',
      warehouse: 'West Depot',
      category: 'Warehouse Sensors',
      onHand: 164,
      reserved: 40,
      reorderPoint: 60,
      unitCost: 480,
      incomingPoUnits: 50,
      status: 'nominal',
    },
    {
      id: 'INV-SKU-3',
      sku: 'SKU-3015',
      name: 'Cryo Thermal Probe Pro',
      warehouse: 'Central Vault',
      category: 'Cold Chain',
      onHand: 54,
      reserved: 48,
      reorderPoint: 65,
      unitCost: 690,
      incomingPoUnits: 0,
      status: 'warning',
    },
    {
      id: 'INV-SKU-4',
      sku: 'SKU-4110',
      name: 'LoRaWAN Repeater Enclosure',
      warehouse: 'North Hub',
      category: 'Networking',
      onHand: 290,
      reserved: 25,
      reorderPoint: 80,
      unitCost: 215,
      incomingPoUnits: 0,
      status: 'nominal',
    },
    {
      id: 'INV-SKU-5',
      sku: 'SKU-5092',
      name: 'Backup LiFePO4 Power Module',
      warehouse: 'Central Vault',
      category: 'Power Systems',
      onHand: 122,
      reserved: 18,
      reorderPoint: 50,
      unitCost: 340,
      incomingPoUnits: 40,
      status: 'nominal',
    },
    {
      id: 'INV-SKU-6',
      sku: 'SKU-6204',
      name: 'Conveyor Optical Counter Kit',
      warehouse: 'West Depot',
      category: 'Automation',
      onHand: 19,
      reserved: 19,
      reorderPoint: 35,
      unitCost: 890,
      incomingPoUnits: 0,
      status: 'critical',
    },
  ];

  private events: CrossSystemEvent[] = [
    {
      id: 'evt-1',
      timestamp: formatClockTime(new Date(Date.now() - 45_000)),
      system: 'bookkeeping',
      title: 'AR Invoice Settled (INV-8851)',
      detail: 'Boreal Freight Partners payment cleared into operating cash.',
      impactValue: '+$118,500',
      severity: 'nominal',
      relatedRecordId: 'INV-8851',
    },
    {
      id: 'evt-2',
      timestamp: formatClockTime(new Date(Date.now() - 120_000)),
      system: 'inventory',
      title: 'Stock Threshold Breached (SKU-1042)',
      detail: 'Available unreserved units dropped to 6 at North Hub.',
      impactValue: '6 avail / 45 min',
      severity: 'critical',
      relatedRecordId: 'INV-SKU-1',
    },
    {
      id: 'evt-3',
      timestamp: formatClockTime(new Date(Date.now() - 210_000)),
      system: 'crm',
      title: 'Deal Entered Final Negotiation',
      detail: 'Meridian Freight Corp reviewed SLA terms ($340k ARR).',
      impactValue: '80% prob',
      severity: 'nominal',
      relatedRecordId: 'DEAL-901',
    },
    {
      id: 'evt-4',
      timestamp: formatClockTime(new Date(Date.now() - 310_000)),
      system: 'projects',
      title: 'Budget Burn Alert on PRJ-215',
      detail: 'General Ledger API Migration reached 95.2% of allocated spend.',
      impactValue: '95.2% spend',
      severity: 'critical',
      relatedRecordId: 'PRJ-215',
    },
    {
      id: 'evt-5',
      timestamp: formatClockTime(new Date(Date.now() - 430_000)),
      system: 'hr',
      title: 'Urgent Requisition Flagged (REQ-401)',
      detail: 'Senior Systems Integrator open 38 days for PRJ-204 cutover.',
      impactValue: '38d open',
      severity: 'warning',
      relatedRecordId: 'REQ-401',
    },
  ];

  private series: Record<TimeframeKey, TimeSeriesPoint[]> = {
    today: [
      { label: '08:00', revenue: 42_000, expenses: 29_500, pipeline: 120_000, deliveryIndex: 91 },
      { label: '09:00', revenue: 58_500, expenses: 38_000, pipeline: 145_000, deliveryIndex: 92 },
      { label: '10:00', revenue: 79_200, expenses: 49_800, pipeline: 192_000, deliveryIndex: 90 },
      { label: '11:00', revenue: 112_400, expenses: 68_400, pipeline: 224_000, deliveryIndex: 93 },
      { label: '12:00', revenue: 138_900, expenses: 81_200, pipeline: 248_000, deliveryIndex: 94 },
      { label: '13:00', revenue: 168_500, expenses: 94_000, pipeline: 295_000, deliveryIndex: 93 },
      { label: '14:00', revenue: 194_200, expenses: 112_600, pipeline: 318_000, deliveryIndex: 95 },
    ],
    '7d': [
      { label: 'Mon', revenue: 215_000, expenses: 162_000, pipeline: 1_120_000, deliveryIndex: 88 },
      { label: 'Tue', revenue: 248_000, expenses: 171_000, pipeline: 1_195_000, deliveryIndex: 90 },
      { label: 'Wed', revenue: 232_000, expenses: 168_000, pipeline: 1_240_000, deliveryIndex: 89 },
      { label: 'Thu', revenue: 289_000, expenses: 184_000, pipeline: 1_310_000, deliveryIndex: 92 },
      { label: 'Fri', revenue: 314_000, expenses: 192_000, pipeline: 1_390_000, deliveryIndex: 93 },
      { label: 'Sat', revenue: 142_000, expenses: 94_000, pipeline: 1_410_000, deliveryIndex: 94 },
      { label: 'Sun', revenue: 164_000, expenses: 98_000, pipeline: 1_528_500, deliveryIndex: 94 },
    ],
    '30d': [
      { label: 'W1', revenue: 392_000, expenses: 304_000, pipeline: 1_080_000, deliveryIndex: 86 },
      { label: 'W2', revenue: 428_000, expenses: 318_000, pipeline: 1_190_000, deliveryIndex: 88 },
      { label: 'W3', revenue: 465_000, expenses: 332_000, pipeline: 1_325_000, deliveryIndex: 90 },
      { label: 'W4', revenue: 512_000, expenses: 346_000, pipeline: 1_465_000, deliveryIndex: 91 },
      { label: 'Now', revenue: 557_000, expenses: 364_000, pipeline: 1_528_500, deliveryIndex: 92 },
    ],
    qtd: [
      { label: 'Oct W1', revenue: 1_210_000, expenses: 940_000, pipeline: 2_840_000, deliveryIndex: 84 },
      { label: 'Oct W3', revenue: 1_365_000, expenses: 1_010_000, pipeline: 3_050_000, deliveryIndex: 86 },
      { label: 'Nov W1', revenue: 1_490_000, expenses: 1_080_000, pipeline: 3_290_000, deliveryIndex: 88 },
      { label: 'Nov W3', revenue: 1_640_000, expenses: 1_195_000, pipeline: 3_540_000, deliveryIndex: 90 },
      { label: 'Dec W1', revenue: 1_760_000, expenses: 1_260_000, pipeline: 3_780_000, deliveryIndex: 91 },
      { label: 'Dec W3', revenue: 1_842_000, expenses: 1_318_000, pipeline: 3_965_000, deliveryIndex: 92 },
    ],
  };

  private pushEvent(event: Omit<CrossSystemEvent, 'id' | 'timestamp'>): void {
    const newEvent: CrossSystemEvent = {
      ...event,
      id: `evt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: formatClockTime(new Date()),
    };
    this.events = [newEvent, ...this.events].slice(0, 28);
  }

  public tickRealtimeEngine(): void {
    this.tickCount += 1;
    const mod = this.tickCount % 5;

    // Systems fed by the other KME apps show real changes only; the simulated pulse is for sample data.
    const pulseSystem: SystemKey = (['bookkeeping', 'crm', 'projects', 'inventory', 'hr'] as SystemKey[])[mod];
    if (this.liveSystems.has(pulseSystem)) return;

    // Gentle live telemetry progression across the 5 systems
    if (mod === 0) {
      // Bookkeeping micro-settlement / cash update
      const delta = 2_400 + Math.floor(Math.random() * 6_800);
      this.cashBalance += delta;
      this.baseRevenue30d += delta;
      const latest30d = this.series['30d'][this.series['30d'].length - 1];
      latest30d.revenue += delta;
      const latestToday = this.series.today[this.series.today.length - 1];
      latestToday.revenue += delta;

      this.pushEvent({
        system: 'bookkeeping',
        title: 'Automated Bank Feed Matched',
        detail: 'Incoming ACH settlement reconciled against open customer ledger.',
        impactValue: `+$${delta.toLocaleString()}`,
        severity: 'nominal',
      });
    } else if (mod === 1) {
      // CRM pipeline movement
      const active = this.deals.filter((d) => d.stage !== 'Closed Won');
      if (active.length > 0) {
        const target = active[this.tickCount % active.length];
        target.probability = Math.min(95, target.probability + 2);
        this.pushEvent({
          system: 'crm',
          title: `Deal Confidence Updated (${target.id})`,
          detail: `${target.account} technical review progressed (${target.probability}% prob).`,
          impactValue: `$${(target.value / 1000).toFixed(0)}k`,
          severity: 'nominal',
          relatedRecordId: target.id,
        });
      }
    } else if (mod === 2) {
      // Project Management sprint task progress
      const activePrj = this.projects.find((p) => p.progressPct < 98);
      if (activePrj) {
        activePrj.progressPct = Math.min(99, activePrj.progressPct + 1);
        this.pushEvent({
          system: 'projects',
          title: `Sprint Velocity Logged (${activePrj.code})`,
          detail: `${activePrj.name} reached ${activePrj.progressPct}% milestone completion.`,
          impactValue: `${activePrj.progressPct}% done`,
          severity: activePrj.status,
          relatedRecordId: activePrj.id,
        });
      }
    } else if (mod === 3) {
      // Inventory warehouse movement
      const healthySku = this.inventory.find((i) => i.onHand > i.reorderPoint + 15);
      if (healthySku) {
        healthySku.onHand = Math.max(healthySku.reorderPoint + 5, healthySku.onHand - 2);
        this.pushEvent({
          system: 'inventory',
          title: `Outbound Pick Verified (${healthySku.sku})`,
          detail: `2 units allocated from ${healthySku.warehouse} for active deployment.`,
          impactValue: `${healthySku.onHand} on hand`,
          severity: 'nominal',
          relatedRecordId: healthySku.id,
        });
      }
    } else {
      // HR utilization & attendance pulse
      const dept = this.departments[this.tickCount % this.departments.length];
      const deltaUtil = (Math.random() > 0.5 ? 0.2 : -0.1);
      dept.utilizationPct = Number(Math.min(98, Math.max(76, dept.utilizationPct + deltaUtil)).toFixed(1));
      this.pushEvent({
        system: 'hr',
        title: `Workforce Capacity Synced`,
        detail: `${dept.department} billable & shift utilization updated to ${dept.utilizationPct}%.`,
        impactValue: `${dept.utilizationPct}% util`,
        severity: dept.status,
        relatedRecordId: dept.id,
      });
    }
  }

  private computeAlerts(): ExecutiveAlert[] {
    const alerts: ExecutiveAlert[] = [];

    // 1. Overdue Invoices check
    const overdueEntries = this.ledgerEntries.filter((e) => e.status === 'Overdue');
    if (overdueEntries.length >= 1) {
      const top = overdueEntries[0];
      alerts.push({
        id: `alert-bk-${top.id}`,
        system: 'bookkeeping',
        title: `Overdue Receivable: ${top.counterparty}`,
        summary: `Invoice ${top.id} passed due date (${top.dueDate}). ${overdueEntries.length} total overdue items vs max threshold ${this.thresholds.maxOverdueInvoices}.`,
        metricLabel: 'Amount Due',
        metricValue: `$${top.amount.toLocaleString()}`,
        severity: overdueEntries.length >= this.thresholds.maxOverdueInvoices ? 'critical' : 'warning',
        affectedSystems: ['bookkeeping', 'crm'],
        actionLabel: 'Mark Settled',
        actionType: 'settle_invoice',
        targetId: top.id,
        createdAt: top.dueDate,
      });
    }

    // 2. Inventory critical / low stock check
    for (const item of this.inventory) {
      const available = item.onHand - item.reserved;
      if (available <= 10 && item.incomingPoUnits === 0) {
        alerts.push({
          id: `alert-inv-${item.id}`,
          system: 'inventory',
          title: `Stock Risk: ${item.name} (${item.sku})`,
          summary: `Only ${available} unreserved units at ${item.warehouse}. Blocks upcoming CRM & Project deployments.`,
          metricLabel: 'Available / Reorder',
          metricValue: `${available} / ${item.reorderPoint}`,
          severity: available <= 5 ? 'critical' : 'warning',
          affectedSystems: ['inventory', 'projects', 'crm'],
          actionLabel: 'Issue Restock PO',
          actionType: 'restock_sku',
          targetId: item.id,
          createdAt: 'Live',
        });
      }
    }

    // 3. Project budget overrun check
    for (const prj of this.projects) {
      const burnPct = (prj.budgetSpent / prj.budgetTotal) * 100;
      if (burnPct >= this.thresholds.maxProjectOverrunPct && prj.progressPct < 95) {
        alerts.push({
          id: `alert-prj-${prj.id}`,
          system: 'projects',
          title: `Budget Burn Alert: ${prj.code} (${prj.name})`,
          summary: `Consumed ${burnPct.toFixed(1)}% of budget at ${prj.progressPct}% completion (threshold ${this.thresholds.maxProjectOverrunPct}%).`,
          metricLabel: 'Budget Consumed',
          metricValue: `${burnPct.toFixed(1)}%`,
          severity: burnPct >= 94 ? 'critical' : 'warning',
          affectedSystems: ['projects', 'bookkeeping'],
          actionLabel: 'Log Milestone',
          actionType: 'complete_milestone',
          targetId: prj.id,
          createdAt: prj.dueDate,
        });
      }
    }

    // 4. HR urgent requisition check
    const urgentReq = this.requisitions.find((r) => r.status === 'Open' && r.priority === 'Urgent');
    if (urgentReq) {
      alerts.push({
        id: `alert-hr-${urgentReq.id}`,
        system: 'hr',
        title: `Urgent Staffing Gap: ${urgentReq.role}`,
        summary: `Open ${urgentReq.daysOpen} days in ${urgentReq.department}; linked to ${urgentReq.linkedProject}.`,
        metricLabel: 'Days Open',
        metricValue: `${urgentReq.daysOpen}d`,
        severity: urgentReq.daysOpen > 30 ? 'critical' : 'warning',
        affectedSystems: ['hr', 'projects'],
        actionLabel: 'Approve Hire',
        actionType: 'approve_requisition',
        targetId: urgentReq.id,
        createdAt: `${urgentReq.daysOpen}d ago`,
      });
    }

    // 5. High-probability CRM deal ready to close
    const closingDeal = this.deals.find((d) => d.stage === 'Negotiation' && d.probability >= 75);
    if (closingDeal) {
      alerts.push({
        id: `alert-crm-${closingDeal.id}`,
        system: 'crm',
        title: `Closing Opportunity: ${closingDeal.account}`,
        summary: `${closingDeal.dealName} in final negotiation (${closingDeal.probability}% probability).`,
        metricLabel: 'Contract Value',
        metricValue: `$${closingDeal.value.toLocaleString()}`,
        severity: 'warning',
        affectedSystems: ['crm', 'bookkeeping', 'inventory'],
        actionLabel: 'Advance Stage',
        actionType: 'advance_deal',
        targetId: closingDeal.id,
        createdAt: closingDeal.expectedClose,
      });
    }

    return alerts;
  }

  /** Which systems are currently fed by the other KME apps (not seed data). */
  private liveSystems = new Set<SystemKey>();
  private appliedAt: Partial<Record<SystemKey, number>> = {};
  private appliedProcurementAt: number | undefined;
  private appliedSupportAt: number | undefined;
  private appliedPayrollAt: number | undefined;
  private appliedDocumentsAt: number | undefined;
  private seedAttritionPct = 6;

  public isLive(system: SystemKey): boolean {
    return this.liveSystems.has(system);
  }

  /**
   * Replaces seed data with records published by the other KME apps (shared hub).
   * A feed is applied once per publish, so actions taken here persist until the source app publishes again.
   */
  public applySuite(feeds: {
    crm?: { data: CrmShare; updatedAt: number } | null;
    projects?: { data: ProjectsShare; updatedAt: number } | null;
    hr?: { data: HrShare; updatedAt: number } | null;
    books?: { data: BooksShare; updatedAt: number } | null;
    inventory?: { data: InventoryShare; updatedAt: number } | null;
    procurement?: { data: ProcurementShare; updatedAt: number } | null;
    support?: { data: SupportShare; updatedAt: number } | null;
    payroll?: { data: PayrollShare; updatedAt: number } | null;
    documents?: { data: DocumentsShare; updatedAt: number } | null;
  }): void {
    const fresh = (k: SystemKey, at?: number) => at !== undefined && this.appliedAt[k] !== at;
    const stamp = (k: SystemKey, at: number) => {
      this.appliedAt[k] = at;
      this.liveSystems.add(k);
    };

    const crm = feeds.crm;
    if (crm && fresh('crm', crm.updatedAt)) {
      const stageOf = (st: string): DealStage | null =>
        st === 'Closed Lost' ? null : st === 'Lead' || st === 'Qualified' ? 'Discovery' : (st as DealStage);
      const deals: CRMDeal[] = [];
      for (const d of crm.data.deals) {
        const stage = stageOf(d.stage);
        if (!stage) continue;
        deals.push({
          id: d.id,
          account: d.account || 'Unassigned account',
          dealName: d.dealName,
          owner: d.owner,
          stage,
          value: d.value,
          probability: d.probability,
          expectedClose: d.expectedClose || isoDateOffset(30),
          daysInStage: 0,
        });
      }
      this.deals = deals;
      stamp('crm', crm.updatedAt);
      this.pushEvent({
        system: 'crm',
        title: 'Synced from KME CRM',
        detail: `${deals.length} deals received (${deals.filter((d) => d.stage !== 'Closed Won').length} open).`,
        severity: 'nominal',
      });
    }

    const prj = feeds.projects;
    if (prj && fresh('projects', prj.updatedAt)) {
      const RATE = 1_200; // fictional cost per story point; KME Projects does not hold budgets
      this.projects = prj.data.items.map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        client: 'Internal',
        manager: p.manager,
        progressPct: p.progressPct,
        budgetTotal: Math.max(1, p.points * RATE),
        budgetSpent: p.donePoints * RATE,
        nextMilestone: p.nextTask,
        dueDate: p.dueDate || isoDateOffset(30),
        teamSize: p.teamSize,
        status: p.status,
      }));
      stamp('projects', prj.updatedAt);
      this.pushEvent({
        system: 'projects',
        title: 'Synced from KME Projects',
        detail: `${this.projects.length} project(s) received.`,
        severity: 'nominal',
      });
    }

    const hr = feeds.hr;
    if (hr && fresh('hr', hr.updatedAt)) {
      this.departments = hr.data.departments.map((d) => {
        const attendance = d.headcount ? ((d.headcount - d.onLeave) / d.headcount) * 100 : 100;
        return {
          id: `dept-${d.department.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          department: d.department,
          headcount: d.headcount,
          openRequisitions: d.openRequisitions,
          utilizationPct: Number((attendance * 0.93).toFixed(1)),
          monthlyPayroll: d.monthlyPayroll,
          attritionPct: this.seedAttritionPct,
          attendanceTodayPct: Number(attendance.toFixed(1)),
          lead: d.lead,
          status: 'nominal',
        };
      });
      const perHead = (dept: string) => {
        const d = hr.data.departments.find((x) => x.department === dept);
        return d && d.headcount ? Math.round((d.monthlyPayroll / d.headcount) * 12) : 0;
      };
      this.requisitions = hr.data.requisitions.map((r) => ({
        id: r.id,
        role: r.role,
        department: r.department,
        priority: r.daysOpen > 30 ? 'Urgent' : 'Standard',
        targetSalary: perHead(r.department),
        daysOpen: r.daysOpen,
        linkedProject: '—',
        status: 'Open',
      }));
      stamp('hr', hr.updatedAt);
      this.pushEvent({
        system: 'hr',
        title: 'Synced from KME HR',
        detail: `${this.departments.reduce((n, d) => n + d.headcount, 0)} staff and ${this.requisitions.length} open vacancies received.`,
        severity: 'nominal',
      });
    }

    const inv = feeds.inventory;
    if (inv && fresh('inventory', inv.updatedAt)) {
      const WAREHOUSES = ['North Hub', 'West Depot', 'Central Vault'] as const;
      this.inventory = inv.data.items.map((i) => {
        const available = i.onHand - i.reserved;
        const status: Severity = available <= 0 ? 'critical' : i.onHand <= i.reorderPoint ? 'warning' : 'nominal';
        return {
          id: i.id,
          sku: i.sku,
          name: i.name,
          warehouse: (WAREHOUSES as readonly string[]).includes(i.warehouse)
            ? (i.warehouse as (typeof WAREHOUSES)[number])
            : 'Central Vault',
          category: i.category,
          onHand: i.onHand,
          reserved: i.reserved,
          reorderPoint: i.reorderPoint,
          unitCost: i.unitCost,
          incomingPoUnits: i.incomingPoUnits,
          status,
        };
      });
      stamp('inventory', inv.updatedAt);
      this.pushEvent({
        system: 'inventory',
        title: 'Synced from KME Inventory',
        detail: `${this.inventory.length} stock lines received (${this.inventory.filter((i) => i.status !== 'nominal').length} need attention).`,
        severity: 'nominal',
      });
    }

    const proc = feeds.procurement;
    if (proc && this.appliedProcurementAt !== proc.updatedAt) {
      // Supplier orders become accounts-payable entries; they replace the ones from the last sync.
      const today = isoDateOffset(0);
      const payable: LedgerEntry[] = proc.data.orders
        .filter((o) => o.status !== 'Cancelled')
        .map((o) => ({
          id: `proc-${o.id}`,
          date: o.issuedOn,
          counterparty: `${o.supplier} (${o.number})`,
          category: 'AP Vendor' as const,
          systemSource: 'inventory' as SystemKey,
          amount: o.total,
          type: 'outflow' as const,
          dueDate: o.dueOn,
          status: o.paid ? ('Settled' as const) : o.dueOn < today ? ('Overdue' as const) : ('Pending' as const),
        }));
      this.ledgerEntries = [...payable, ...this.ledgerEntries.filter((e) => !e.id.startsWith('proc-'))];
      this.appliedProcurementAt = proc.updatedAt;
      this.pushEvent({
        system: 'inventory',
        title: 'Synced from KME Procurement',
        detail: `${payable.length} supplier order(s) received (${payable.filter((e) => e.status !== 'Settled').length} unpaid, ${proc.data.pendingApprovals} requisition(s) awaiting approval).`,
        severity: 'nominal',
      });
    }

    const sup = feeds.support;
    if (sup && this.appliedSupportAt !== sup.updatedAt) {
      const now = Date.now();
      const open = sup.data.tickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed');
      const late = open.filter((t) => new Date(t.dueAt).getTime() < now);
      const complaints = open.filter((t) => t.kind === 'Complaint').length;
      this.appliedSupportAt = sup.updatedAt;
      this.pushEvent({
        system: 'crm',
        title: 'Synced from KME Support',
        detail: `${open.length} open ticket(s), ${late.length} past deadline, ${complaints} open complaint(s).`,
        severity: late.length ? 'warning' : 'nominal',
      });
    }

    const pay = feeds.payroll;
    if (pay && this.appliedPayrollAt !== pay.updatedAt) {
      // Approved and paid pay runs become payroll outflows; they replace the ones from the last sync.
      const entries: LedgerEntry[] = pay.data.runs
        .filter((r) => r.status !== 'Draft')
        .map((r) => ({
          id: `pay-${r.id}`,
          date: r.paidOn ?? `${r.period}-25`,
          counterparty: `Payroll ${r.period} (${r.headcount} staff)`,
          category: 'Payroll' as const,
          systemSource: 'hr' as SystemKey,
          amount: r.employerCost,
          type: 'outflow' as const,
          dueDate: r.paidOn ?? `${r.period}-25`,
          status: r.status === 'Paid' ? ('Settled' as const) : ('Pending' as const),
        }));
      this.ledgerEntries = [...entries, ...this.ledgerEntries.filter((e) => !e.id.startsWith('pay-'))];
      this.appliedPayrollAt = pay.updatedAt;
      this.pushEvent({
        system: 'hr',
        title: 'Synced from KME Payroll',
        detail: `${entries.length} approved or paid pay run(s) received. Draft runs are not counted.`,
        severity: 'nominal',
      });
    }

    const docs = feeds.documents;
    if (docs && this.appliedDocumentsAt !== docs.updatedAt) {
      const today = isoDateOffset(0);
      const list = docs.data.documents.filter((d) => d.status !== 'Archived');
      const overdue = list.filter((d) => d.reviewBy && d.reviewBy < today).length;
      this.appliedDocumentsAt = docs.updatedAt;
      this.pushEvent({
        system: 'hr',
        title: 'Synced from KME Documents',
        detail: `${list.length} shared document(s), ${list.filter((d) => d.status === 'In review').length} awaiting approval, ${overdue} overdue for review.`,
        severity: overdue ? 'warning' : 'nominal',
      });
    }

    const books = feeds.books;
    if (books && fresh('bookkeeping', books.updatedAt)) {
      this.baseRevenue30d = Math.max(1, Math.round(books.data.income / 12));
      this.baseExpenses30d = Math.max(0, Math.round((books.data.expenses + books.data.tax) / 12));
      stamp('bookkeeping', books.updatedAt);
      this.pushEvent({
        system: 'bookkeeping',
        title: 'Synced from the accounting app',
        detail: 'Revenue and expense run-rate updated from the latest annual figures.',
        severity: 'nominal',
      });
    }
  }

  public getSnapshot(timeframe: TimeframeKey = '30d'): ExecutiveSnapshot {
    const totalHeadcount = this.departments.reduce((s, d) => s + d.headcount, 0);
    const openRequisitions = this.requisitions.filter((r) => r.status === 'Open').length;
    const monthlyPayroll = this.departments.reduce((s, d) => s + d.monthlyPayroll, 0);
    const avgUtilization =
      this.departments.reduce((s, d) => s + d.utilizationPct * d.headcount, 0) / (totalHeadcount || 1);
    const avgAttrition =
      this.departments.reduce((s, d) => s + d.attritionPct * d.headcount, 0) / (totalHeadcount || 1);

    // Bookkeeping calculations
    const multiplier = timeframe === 'today' ? 0.08 : timeframe === '7d' ? 0.27 : timeframe === 'qtd' ? 2.65 : 1;
    const revenue = Math.round(this.baseRevenue30d * multiplier);
    const expenses = Math.round(this.baseExpenses30d * multiplier);
    const netMarginPct = Number((((revenue - expenses) / revenue) * 100).toFixed(1));
    const arOverdueTotal = this.ledgerEntries
      .filter((e) => e.type === 'inflow' && e.status === 'Overdue')
      .reduce((s, e) => s + e.amount, 0);
    const monthlyBurn = Math.max(120_000, this.baseExpenses30d - this.baseRevenue30d * 0.85);
    const runwayMonths = Number((this.cashBalance / monthlyBurn).toFixed(1));

    const arAging = [
      {
        bucket: 'Current (0–15d)',
        amount: this.ledgerEntries
          .filter((e) => e.type === 'inflow' && e.status === 'Pending')
          .reduce((s, e) => s + e.amount, 0),
      },
      {
        bucket: '16–30d Past Due',
        amount: this.ledgerEntries
          .filter((e) => e.type === 'inflow' && e.status === 'Overdue' && e.amount < 120_000)
          .reduce((s, e) => s + e.amount, 0),
      },
      {
        bucket: '31+ Days Overdue',
        amount: this.ledgerEntries
          .filter((e) => e.type === 'inflow' && e.status === 'Overdue' && e.amount >= 120_000)
          .reduce((s, e) => s + e.amount, 0),
      },
      {
        bucket: 'Settled Period',
        amount: this.ledgerEntries
          .filter((e) => e.type === 'inflow' && e.status === 'Settled')
          .reduce((s, e) => s + e.amount, 0),
      },
    ];

    // CRM calculations
    const openDeals = this.deals.filter((d) => d.stage !== 'Closed Won');
    const closedWon = this.deals.filter((d) => d.stage === 'Closed Won');
    const pipelineTotal = openDeals.reduce((s, d) => s + d.value, 0);
    const weightedForecast = Math.round(
      openDeals.reduce((s, d) => s + d.value * (d.probability / 100), 0)
    );
    const closedWonValue = closedWon.reduce((s, d) => s + d.value, 0);
    const stages: DealStage[] = ['Discovery', 'Proposal', 'Negotiation', 'Closed Won'];
    const funnel = stages.map((stage) => {
      const matching = this.deals.filter((d) => d.stage === stage);
      return {
        stage,
        count: matching.length,
        value: matching.reduce((s, d) => s + d.value, 0),
      };
    });

    // Projects calculations
    const onTimeCount = this.projects.filter((p) => p.status !== 'critical').length;
    const onTimeRatePct = Number(((onTimeCount / this.projects.length) * 100).toFixed(1));
    const atRiskCount = this.projects.filter((p) => p.status !== 'nominal').length;

    // Inventory calculations
    const totalValuation = this.inventory.reduce((s, i) => s + i.onHand * i.unitCost, 0);
    const lowStockCount = this.inventory.filter(
      (i) => i.onHand - i.reserved < i.reorderPoint && i.onHand - i.reserved > 0
    ).length;
    const stockoutCount = this.inventory.filter((i) => i.onHand - i.reserved <= 0).length;
    const pendingPoCount = this.inventory.filter((i) => i.incomingPoUnits > 0).length;
    const healthySkus = this.inventory.filter((i) => i.onHand - i.reserved > 5).length;
    const fillRatePct = Number(
      (((healthySkus / (this.inventory.length || 1)) * 100) - stockoutCount * 3.2).toFixed(1)
    );

    const alerts = this.computeAlerts();
    const nowTime = formatClockTime(new Date());

    return {
      generatedAt: new Date().toISOString(),
      timeframe,
      liveTickCount: this.tickCount,
      syncStatuses: [
        {
          system: 'hr',
          live: this.liveSystems.has('hr'),
          label: 'HR Core',
          recordsCount: totalHeadcount + openRequisitions,
          lastSyncedAt: nowTime,
          syncState: alerts.some((a) => a.system === 'hr' && a.severity === 'critical')
            ? 'attention'
            : 'synced',
        },
        {
          system: 'bookkeeping',
          live: this.liveSystems.has('bookkeeping'),
          label: 'Bookkeeping',
          recordsCount: this.ledgerEntries.length,
          lastSyncedAt: nowTime,
          syncState: alerts.some((a) => a.system === 'bookkeeping' && a.severity === 'critical')
            ? 'attention'
            : 'synced',
        },
        {
          system: 'crm',
          live: this.liveSystems.has('crm'),
          label: 'CRM Pipeline',
          recordsCount: this.deals.length,
          lastSyncedAt: nowTime,
          syncState: 'synced',
        },
        {
          system: 'projects',
          live: this.liveSystems.has('projects'),
          label: 'Projects',
          recordsCount: this.projects.length,
          lastSyncedAt: nowTime,
          syncState: alerts.some((a) => a.system === 'projects' && a.severity === 'critical')
            ? 'attention'
            : 'synced',
        },
        {
          system: 'inventory',
          live: this.liveSystems.has('inventory'),
          label: 'Inventory',
          recordsCount: this.inventory.length,
          lastSyncedAt: nowTime,
          syncState: alerts.some((a) => a.system === 'inventory' && a.severity === 'critical')
            ? 'attention'
            : 'synced',
        },
      ],
      kpis: {
        hr: {
          totalHeadcount,
          utilizationPct: Number(avgUtilization.toFixed(1)),
          openRequisitions,
          monthlyPayroll,
          attritionPct: Number(avgAttrition.toFixed(1)),
          deltaLabel: '+3 hires this month',
        },
        bookkeeping: {
          revenue,
          expenses,
          netMarginPct,
          cashBalance: this.cashBalance,
          arOverdueTotal,
          runwayMonths,
          deltaLabel: '+11.4% vs prior period',
        },
        crm: {
          pipelineTotal,
          weightedForecast,
          winRatePct: 34.8,
          activeDeals: openDeals.length,
          closedWonValue,
          deltaLabel: '+$142k weighted WoW',
        },
        projects: {
          activeCount: this.projects.length,
          onTimeRatePct,
          avgUtilizationPct: Number(avgUtilization.toFixed(1)),
          atRiskCount,
          sprintVelocity: 46,
          deltaLabel: '46 pts / sprint avg',
        },
        inventory: {
          totalValuation,
          fillRatePct,
          lowStockCount,
          stockoutCount,
          pendingPoCount,
          deltaLabel: `${pendingPoCount} inbound POs active`,
        },
      },
      series: this.series,
      alerts,
      events: this.events,
      hr: {
        departments: this.departments,
        requisitions: this.requisitions,
      },
      bookkeeping: {
        entries: this.ledgerEntries,
        arAging,
      },
      crm: {
        deals: this.deals,
        funnel,
      },
      projects: {
        items: this.projects,
      },
      inventory: {
        items: this.inventory,
      },
      thresholds: this.thresholds,
    };
  }

  public settleInvoice(id: string): boolean {
    const entry = this.ledgerEntries.find((e) => e.id === id);
    if (!entry || entry.status === 'Settled') return false;
    entry.status = 'Settled';
    if (entry.type === 'inflow') {
      this.cashBalance += entry.amount;
      this.baseRevenue30d += Math.round(entry.amount * 0.25);
    } else {
      this.cashBalance = Math.max(0, this.cashBalance - entry.amount);
    }
    this.pushEvent({
      system: 'bookkeeping',
      title: `Ledger Entry Settled (${entry.id})`,
      detail: `${entry.counterparty} marked as settled by stakeholder review.`,
      impactValue: `${entry.type === 'inflow' ? '+' : '-'}$${entry.amount.toLocaleString()}`,
      severity: 'nominal',
      relatedRecordId: entry.id,
    });
    return true;
  }

  public restockSku(id: string, quantity = 60): boolean {
    const sku = this.inventory.find((i) => i.id === id);
    if (!sku) return false;
    sku.incomingPoUnits += quantity;
    sku.status = 'warning';
    const poCost = quantity * sku.unitCost;
    const poId = `AP-${Math.floor(4500 + Math.random() * 400)}`;
    this.ledgerEntries.unshift({
      id: poId,
      date: isoDateOffset(0),
      counterparty: `Restock PO · ${sku.sku}`,
      category: 'AP Vendor',
      systemSource: 'inventory',
      amount: poCost,
      type: 'outflow',
      dueDate: isoDateOffset(30),
      status: 'Pending',
    });

    this.pushEvent({
      system: 'inventory',
      title: `Restock PO Issued (${sku.sku})`,
      detail: `Ordered ${quantity} units for ${sku.warehouse}; AP payable ${poId} logged in Bookkeeping.`,
      impactValue: `+${quantity} incoming`,
      severity: 'nominal',
      relatedRecordId: sku.id,
    });
    return true;
  }

  public advanceDeal(id: string): boolean {
    const deal = this.deals.find((d) => d.id === id);
    if (!deal || deal.stage === 'Closed Won') return false;

    const order: DealStage[] = ['Discovery', 'Proposal', 'Negotiation', 'Closed Won'];
    const nextIdx = order.indexOf(deal.stage) + 1;
    deal.stage = order[nextIdx];
    deal.daysInStage = 0;

    if (deal.stage === 'Proposal') deal.probability = 55;
    if (deal.stage === 'Negotiation') deal.probability = 80;
    if (deal.stage === 'Closed Won') {
      deal.probability = 100;
      const invId = `INV-${Math.floor(8860 + Math.random() * 120)}`;
      this.ledgerEntries.unshift({
        id: invId,
        date: isoDateOffset(0),
        counterparty: deal.account,
        category: 'AR Invoice',
        systemSource: 'crm',
        amount: deal.value,
        type: 'inflow',
        dueDate: isoDateOffset(30),
        status: 'Pending',
      });

      if (deal.requiresInventorySku) {
        const sku = this.inventory.find((i) => i.sku === deal.requiresInventorySku);
        if (sku) {
          sku.reserved += 12;
          sku.status = sku.onHand - sku.reserved <= 10 ? 'critical' : sku.status;
        }
      }

      this.pushEvent({
        system: 'crm',
        title: `Deal Closed Won (${deal.account})`,
        detail: `${deal.dealName} converted to Bookkeeping invoice ${invId}${
          deal.requiresInventorySku ? ` & reserved ${deal.requiresInventorySku}` : ''
        }.`,
        impactValue: `+$${deal.value.toLocaleString()}`,
        severity: 'nominal',
        relatedRecordId: deal.id,
      });
    } else {
      this.pushEvent({
        system: 'crm',
        title: `Deal Advanced to ${deal.stage}`,
        detail: `${deal.account} (${deal.dealName}) moved forward in pipeline.`,
        impactValue: `${deal.probability}% prob`,
        severity: 'nominal',
        relatedRecordId: deal.id,
      });
    }
    return true;
  }

  public completeMilestone(id: string): boolean {
    const prj = this.projects.find((p) => p.id === id);
    if (!prj) return false;
    prj.progressPct = Math.min(100, prj.progressPct + 12);
    if (prj.progressPct >= 95) {
      prj.status = 'nominal';
      prj.nextMilestone = 'Final Stakeholder Sign-off';
    } else if (prj.budgetSpent / prj.budgetTotal < 0.92) {
      prj.status = 'nominal';
    }

    this.pushEvent({
      system: 'projects',
      title: `Milestone Logged (${prj.code})`,
      detail: `${prj.name} advanced to ${prj.progressPct}% completion.`,
      impactValue: `${prj.progressPct}%`,
      severity: 'nominal',
      relatedRecordId: prj.id,
    });
    return true;
  }

  public approveRequisition(id: string): boolean {
    const req = this.requisitions.find((r) => r.id === id);
    if (!req || req.status === 'Approved') return false;
    req.status = 'Approved';

    const dept = this.departments.find((d) => d.department === req.department);
    if (dept) {
      dept.headcount += 1;
      dept.openRequisitions = Math.max(0, dept.openRequisitions - 1);
      dept.monthlyPayroll += Math.round(req.targetSalary / 12);
      dept.status = 'nominal';
    }

    this.pushEvent({
      system: 'hr',
      title: `Requisition Approved (${req.id})`,
      detail: `${req.role} onboarded to ${req.department}; payroll projection updated.`,
      impactValue: '+1 HC',
      severity: 'nominal',
      relatedRecordId: req.id,
    });
    return true;
  }

  public updateThresholds(next: Partial<AlertThresholds>): AlertThresholds {
    this.thresholds = {
      ...this.thresholds,
      ...next,
    };
    this.pushEvent({
      system: 'bookkeeping',
      title: 'Executive Alert Thresholds Updated',
      detail: 'Cross-system anomaly thresholds recalculated across all connected modules.',
      severity: 'nominal',
    });
    return this.thresholds;
  }

  public buildCsvExport(system: string): string {
    const rows: string[][] = [];
    if (system === 'hr') {
      rows.push(['Department', 'Lead', 'Headcount', 'Open Reqs', 'Utilization %', 'Monthly Payroll ($)', 'Attrition %']);
      this.departments.forEach((d) => {
        rows.push([
          d.department,
          d.lead,
          String(d.headcount),
          String(d.openRequisitions),
          String(d.utilizationPct),
          String(d.monthlyPayroll),
          String(d.attritionPct),
        ]);
      });
    } else if (system === 'bookkeeping') {
      rows.push(['ID', 'Date', 'Counterparty', 'Category', 'Source System', 'Amount ($)', 'Type', 'Due Date', 'Status']);
      this.ledgerEntries.forEach((e) => {
        rows.push([
          e.id,
          e.date,
          e.counterparty,
          e.category,
          e.systemSource.toUpperCase(),
          String(e.amount),
          e.type,
          e.dueDate,
          e.status,
        ]);
      });
    } else if (system === 'crm') {
      rows.push(['ID', 'Account', 'Deal Name', 'Owner', 'Stage', 'Value ($)', 'Probability %', 'Expected Close']);
      this.deals.forEach((d) => {
        rows.push([
          d.id,
          d.account,
          d.dealName,
          d.owner,
          d.stage,
          String(d.value),
          String(d.probability),
          d.expectedClose,
        ]);
      });
    } else if (system === 'projects') {
      rows.push(['Code', 'Project Name', 'Client', 'Manager', 'Progress %', 'Budget ($)', 'Spent ($)', 'Due Date', 'Status']);
      this.projects.forEach((p) => {
        rows.push([
          p.code,
          p.name,
          p.client,
          p.manager,
          String(p.progressPct),
          String(p.budgetTotal),
          String(p.budgetSpent),
          p.dueDate,
          p.status,
        ]);
      });
    } else if (system === 'inventory') {
      rows.push(['SKU', 'Item Name', 'Warehouse', 'On Hand', 'Reserved', 'Reorder Point', 'Unit Cost ($)', 'Incoming PO']);
      this.inventory.forEach((i) => {
        rows.push([
          i.sku,
          i.name,
          i.warehouse,
          String(i.onHand),
          String(i.reserved),
          String(i.reorderPoint),
          String(i.unitCost),
          String(i.incomingPoUnits),
        ]);
      });
    } else {
      const snap = this.getSnapshot('30d');
      rows.push(['System', 'Primary KPI', 'Value', 'Context / Delta']);
      rows.push(['HR', 'Total Headcount', String(snap.kpis.hr.totalHeadcount), `${snap.kpis.hr.utilizationPct}% utilization`]);
      rows.push(['Bookkeeping', '30D Revenue', `$${snap.kpis.bookkeeping.revenue}`, `${snap.kpis.bookkeeping.netMarginPct}% net margin`]);
      rows.push(['CRM', 'Open Pipeline', `$${snap.kpis.crm.pipelineTotal}`, `$${snap.kpis.crm.weightedForecast} weighted`]);
      rows.push(['Project Management', 'On-Time Rate', `${snap.kpis.projects.onTimeRatePct}%`, `${snap.kpis.projects.activeCount} active projects`]);
      rows.push(['Inventory', 'Total Valuation', `$${snap.kpis.inventory.totalValuation}`, `${snap.kpis.inventory.fillRatePct}% fill rate`]);
    }

    return rows
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
  }
}

export const biStore = new BusinessIntelligenceStore();
