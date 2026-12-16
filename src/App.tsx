/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Moon, Pause, Play, Sun } from 'lucide-react';
import type {
  AlertThresholds,
  CrossSystemEvent,
  ExecutiveAlert,
  ExecutiveSnapshot,
  NavSection,
  TimeframeKey,
} from './types/bi';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import {
  BookkeepingView,
  CRMView,
  HRView,
  InventoryView,
  ProjectsView,
  type InspectableRecord,
} from './components/DomainViews';
import { AlertRulesView } from './components/AlertRulesView';
import { DetailDrawer } from './components/DetailDrawer';

const TIMEFRAMES: { id: TimeframeKey; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: 'qtd', label: 'QTD' },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [timeframe, setTimeframe] = useState<TimeframeKey>('30d');
  const [liveStreaming, setLiveStreaming] = useState(true);
  const [streamConnected, setStreamConnected] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [snapshot, setSnapshot] = useState<ExecutiveSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [inspectedRef, setInspectedRef] = useState<{
    kind: InspectableRecord['kind'];
    id: string;
  } | null>(null);

  const inspectedRecord: InspectableRecord | null = (() => {
    if (!inspectedRef || !snapshot) return null;
    const { kind, id } = inspectedRef;
    if (kind === 'hr_dept') {
      const found = snapshot.hr.departments.find((d) => d.id === id);
      return found ? { kind, data: found } : null;
    }
    if (kind === 'hr_req') {
      const found = snapshot.hr.requisitions.find((r) => r.id === id);
      return found ? { kind, data: found } : null;
    }
    if (kind === 'ledger') {
      const found = snapshot.bookkeeping.entries.find((e) => e.id === id);
      return found ? { kind, data: found } : null;
    }
    if (kind === 'deal') {
      const found = snapshot.crm.deals.find((d) => d.id === id);
      return found ? { kind, data: found } : null;
    }
    if (kind === 'project') {
      const found = snapshot.projects.items.find((p) => p.id === id);
      return found ? { kind, data: found } : null;
    }
    if (kind === 'inventory') {
      const found = snapshot.inventory.items.find((i) => i.id === id);
      return found ? { kind, data: found } : null;
    }
    return null;
  })();

  const handleInspectRecord = (rec: InspectableRecord) => {
    setInspectedRef({ kind: rec.kind, id: rec.data.id });
  };

  // Sync Tailwind .dark class on root element
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const fetchSnapshot = useCallback(async (tf: TimeframeKey) => {
    try {
      const res = await fetch(`/api/snapshot?timeframe=${tf}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ExecutiveSnapshot = await res.json();
      setSnapshot(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach analytics stream');
    } finally {
      setLoading(false);
    }
  }, []);

  // SSE real-time subscription when liveStreaming is enabled
  useEffect(() => {
    if (!liveStreaming) {
      setStreamConnected(false);
      fetchSnapshot(timeframe);
      return;
    }

    const es = new EventSource(`/api/stream?timeframe=${timeframe}`);

    es.addEventListener('snapshot', (event) => {
      try {
        const data: ExecutiveSnapshot = JSON.parse((event as MessageEvent).data);
        setSnapshot(data);
        setLoading(false);
        setError(null);
        setStreamConnected(true);
      } catch {
        // Ignore malformed frame
      }
    });

    es.onerror = () => {
      setStreamConnected(false);
    };

    return () => {
      es.close();
      setStreamConnected(false);
    };
  }, [timeframe, liveStreaming, fetchSnapshot]);

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeframe }),
      });
      if (res.ok) {
        const data: ExecutiveSnapshot = await res.json();
        setSnapshot(data);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportCsv = () => {
    const sys =
      activeSection === 'overview' || activeSection === 'thresholds' ? 'all' : activeSection;
    window.location.assign(`/api/export?system=${sys}`);
  };

  const postAction = async (
    endpoint: string,
    payload: Record<string, unknown>,
    busyId: string
  ) => {
    setBusyActionId(busyId);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.snapshot) {
          setSnapshot(json.snapshot);
        } else {
          await fetchSnapshot(timeframe);
        }
      }
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSettleInvoice = (id: string) =>
    postAction('/api/actions/settle-invoice', { id }, id);

  const handleRestockSku = (id: string) =>
    postAction('/api/actions/restock-sku', { id, quantity: 60 }, id);

  const handleAdvanceDeal = (id: string) =>
    postAction('/api/actions/advance-deal', { id }, id);

  const handleCompleteMilestone = (id: string) =>
    postAction('/api/actions/complete-milestone', { id }, id);

  const handleApproveRequisition = (id: string) =>
    postAction('/api/actions/approve-requisition', { id }, id);

  const handleAlertAction = async (alert: ExecutiveAlert) => {
    setBusyActionId(alert.id);
    try {
      if (alert.actionType === 'settle_invoice') {
        await postAction('/api/actions/settle-invoice', { id: alert.targetId }, alert.id);
      } else if (alert.actionType === 'restock_sku') {
        await postAction(
          '/api/actions/restock-sku',
          { id: alert.targetId, quantity: 60 },
          alert.id
        );
      } else if (alert.actionType === 'complete_milestone') {
        await postAction('/api/actions/complete-milestone', { id: alert.targetId }, alert.id);
      } else if (alert.actionType === 'approve_requisition') {
        await postAction('/api/actions/approve-requisition', { id: alert.targetId }, alert.id);
      } else if (alert.actionType === 'advance_deal') {
        await postAction('/api/actions/advance-deal', { id: alert.targetId }, alert.id);
      }
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSaveThresholds = async (next: AlertThresholds) => {
    const res = await fetch('/api/thresholds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.snapshot) setSnapshot(json.snapshot);
    }
  };

  const handleInspectEvent = (event: CrossSystemEvent) => {
    if (!snapshot) return;
    if (event.relatedRecordId) {
      const id = event.relatedRecordId;
      if (snapshot.bookkeeping.entries.some((e) => e.id === id)) {
        return setInspectedRef({ kind: 'ledger', id });
      }
      if (snapshot.crm.deals.some((d) => d.id === id)) {
        return setInspectedRef({ kind: 'deal', id });
      }
      if (snapshot.projects.items.some((p) => p.id === id)) {
        return setInspectedRef({ kind: 'project', id });
      }
      if (snapshot.inventory.items.some((i) => i.id === id)) {
        return setInspectedRef({ kind: 'inventory', id });
      }
      if (snapshot.hr.requisitions.some((r) => r.id === id)) {
        return setInspectedRef({ kind: 'hr_req', id });
      }
      if (snapshot.hr.departments.some((d) => d.id === id)) {
        return setInspectedRef({ kind: 'hr_dept', id });
      }
    }
    setActiveSection(event.system);
  };

  return (
    <div className="min-h-screen flex bg-slate-100 dark:bg-[#05070C] kme-spatial-bg text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        syncStatuses={snapshot?.syncStatuses || []}
        alertCount={snapshot?.alerts.length || 0}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onSyncNow={handleSyncNow}
          onExportCsv={handleExportCsv}
          isSyncing={isSyncing}
        />

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Workspace Toolbar: Timeframe, Real-Time Stream Control, Theme Switch */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 kme-panel rounded-lg">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeframe(tf.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    timeframe === tf.id
                      ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setLiveStreaming((v) => !v)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium kme-panel rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] whitespace-nowrap shrink-0"
              >
                {liveStreaming ? (
                  <>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        streamConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                      }`}
                      aria-hidden="true"
                    />
                    <Pause className="h-3.5 w-3.5 text-slate-500" />
                    <span>Live Stream: Active</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-slate-500" />
                    <span>Live Stream: Paused</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium kme-panel rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] whitespace-nowrap shrink-0"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5 text-sky-400" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{darkMode ? 'Light' : 'Obsidian'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl p-4 flex items-center justify-between gap-4 text-xs text-red-700 dark:text-red-300">
              <span>Telemetry connection issue: {error}</span>
              <button
                type="button"
                onClick={() => fetchSnapshot(timeframe)}
                className="px-3 py-1.5 font-medium bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800 rounded-md"
              >
                Retry
              </button>
            </div>
          )}

          {loading || !snapshot ? (
            <div className="space-y-6" aria-busy="true" aria-label="Loading analytics">
              <div className="h-28 kme-panel rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-7 h-80 kme-panel rounded-xl animate-pulse" />
                <div className="xl:col-span-5 h-80 kme-panel rounded-xl animate-pulse" />
              </div>
            </div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <OverviewView
                  snapshot={snapshot}
                  onNavigate={setActiveSection}
                  onExecuteAlertAction={handleAlertAction}
                  onInspectEvent={handleInspectEvent}
                  busyActionId={busyActionId}
                />
              )}

              {activeSection === 'hr' && (
                <HRView
                  snapshot={snapshot}
                  onApproveRequisition={handleApproveRequisition}
                  onSettleInvoice={handleSettleInvoice}
                  onAdvanceDeal={handleAdvanceDeal}
                  onCompleteMilestone={handleCompleteMilestone}
                  onRestockSku={handleRestockSku}
                  onInspectRecord={handleInspectRecord}
                  busyActionId={busyActionId}
                />
              )}

              {activeSection === 'bookkeeping' && (
                <BookkeepingView
                  snapshot={snapshot}
                  onApproveRequisition={handleApproveRequisition}
                  onSettleInvoice={handleSettleInvoice}
                  onAdvanceDeal={handleAdvanceDeal}
                  onCompleteMilestone={handleCompleteMilestone}
                  onRestockSku={handleRestockSku}
                  onInspectRecord={handleInspectRecord}
                  busyActionId={busyActionId}
                />
              )}

              {activeSection === 'crm' && (
                <CRMView
                  snapshot={snapshot}
                  onApproveRequisition={handleApproveRequisition}
                  onSettleInvoice={handleSettleInvoice}
                  onAdvanceDeal={handleAdvanceDeal}
                  onCompleteMilestone={handleCompleteMilestone}
                  onRestockSku={handleRestockSku}
                  onInspectRecord={handleInspectRecord}
                  busyActionId={busyActionId}
                />
              )}

              {activeSection === 'projects' && (
                <ProjectsView
                  snapshot={snapshot}
                  onApproveRequisition={handleApproveRequisition}
                  onSettleInvoice={handleSettleInvoice}
                  onAdvanceDeal={handleAdvanceDeal}
                  onCompleteMilestone={handleCompleteMilestone}
                  onRestockSku={handleRestockSku}
                  onInspectRecord={handleInspectRecord}
                  busyActionId={busyActionId}
                />
              )}

              {activeSection === 'inventory' && (
                <InventoryView
                  snapshot={snapshot}
                  onApproveRequisition={handleApproveRequisition}
                  onSettleInvoice={handleSettleInvoice}
                  onAdvanceDeal={handleAdvanceDeal}
                  onCompleteMilestone={handleCompleteMilestone}
                  onRestockSku={handleRestockSku}
                  onInspectRecord={handleInspectRecord}
                  busyActionId={busyActionId}
                />
              )}

              {activeSection === 'thresholds' && (
                <AlertRulesView
                  thresholds={snapshot.thresholds}
                  onSaveThresholds={handleSaveThresholds}
                />
              )}
            </>
          )}
        </main>
      </div>

      <DetailDrawer
        record={inspectedRecord}
        onClose={() => setInspectedRef(null)}
        onSettleInvoice={handleSettleInvoice}
        onRestockSku={handleRestockSku}
        onAdvanceDeal={handleAdvanceDeal}
        onCompleteMilestone={handleCompleteMilestone}
        onApproveRequisition={handleApproveRequisition}
        busyActionId={busyActionId}
      />
    </div>
  );
}
