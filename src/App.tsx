/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { getUser, signOut, useSession } from './lib/session';
import { SuiteSignIn } from './components/SuiteSignIn';
import { apiFetch, openStream, downloadCsv } from './lib/api';
import { Moon, Pause, Play, RefreshCw, Sun } from 'lucide-react';
import type {
  AlertThresholds,
  CrossSystemEvent,
  ExecutiveAlert,
  ExecutiveSnapshot,
  NavSection,
  TimeframeKey,
} from './types/bi';
import { TopBar } from './components/TopBar';
import { GeometricNav } from './components/GeometricNav';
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
import { SECTION_TITLES } from './lib/formatters';

const TIMEFRAMES: { id: TimeframeKey; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: 'qtd', label: 'QTD' },
];

function Dashboard({ userName, onSignOut }: { userName: string; onSignOut: () => void }) {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [timeframe, setTimeframe] = useState<TimeframeKey>('30d');
  const [liveStreaming, setLiveStreaming] = useState(true);
  const [streamConnected, setStreamConnected] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  const [snapshot, setSnapshot] = useState<ExecutiveSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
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
      const res = await apiFetch(`/api/snapshot?timeframe=${tf}`);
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

    const close = openStream(
      timeframe,
      (data) => {
        setSnapshot(data);
        setLoading(false);
        setError(null);
      },
      setStreamConnected
    );

    return close;
  }, [timeframe, liveStreaming, fetchSnapshot]);

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      const res = await apiFetch('/api/sync', {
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
    void downloadCsv(sys);
  };

  const postAction = async (
    endpoint: string,
    payload: Record<string, unknown>,
    busyId: string
  ) => {
    setBusyActionId(busyId);
    try {
      const res = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, timeframe }),
      });
      if (res.ok) {
        setNotice(null);
        const json = await res.json();
        if (json.snapshot) {
          setSnapshot(json.snapshot);
        } else {
          await fetchSnapshot(timeframe);
        }
      } else {
        setNotice(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? 'That action did not go through.');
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
    const res = await apiFetch('/api/thresholds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...next, timeframe }),
    });
    if (res.ok) {
      setNotice(null);
      const json = await res.json();
      if (json.snapshot) setSnapshot(json.snapshot);
    } else {
      setNotice(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? 'Could not save the thresholds.');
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
    <div className="min-h-screen flex flex-col kme-spatial-bg text-slate-900 dark:text-slate-100">
      <TopBar
        activeSection={activeSection}
        onSelectHome={() => setActiveSection('overview')}
        onExportCsv={handleExportCsv}
        userName={userName}
        onSignOut={onSignOut}
      />

      <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-5">
        {notice && (
          <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-200">{notice}</p>
        )}
        {/* Workspace Heading & Calibration Controls */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
              {SECTION_TITLES[activeSection]}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Unified real-time intelligence across Bookkeeping, CRM, Projects, Inventory, and HR.
            </p>
            {snapshot && (
              <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Data sources">
                {snapshot.syncStatuses.map((st) => (
                  <li
                    key={st.system}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-mono ${
                      st.live
                        ? 'border-emerald-500/50 text-emerald-600 dark:text-emerald-400'
                        : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {st.label}: {st.live ? 'live from app' : 'sample data'}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Timeframe Selector */}
            <div
              role="group"
              aria-label="Analytics timeframe"
              className="inline-flex items-center gap-0.5 p-1 kme-well rounded-lg"
            >
              {TIMEFRAMES.map((tf) => {
                const selected = timeframe === tf.id;
                return (
                  <button
                    key={tf.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTimeframe(tf.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 ${
                      selected
                        ? 'bg-white text-blue-700 dark:bg-blue-600 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tf.label}
                  </button>
                );
              })}
            </div>

            {/* Manual Sync */}
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium kme-plane rounded-lg text-slate-700 dark:text-slate-200 hover:border-blue-500/40 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sync Feeds</span>
            </button>

            {/* Live SSE Stream Toggle */}
            <button
              type="button"
              onClick={() => setLiveStreaming((v) => !v)}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium kme-plane rounded-lg text-slate-700 dark:text-slate-200 hover:border-blue-500/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              {liveStreaming ? (
                <>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      streamConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                    }`}
                    aria-hidden="true"
                  />
                  <Pause className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{streamConnected ? 'Live' : 'Connecting'}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Paused</span>
                </>
              )}
            </button>

            {/* Theme Switch */}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium kme-plane rounded-lg text-slate-700 dark:text-slate-200 hover:border-blue-500/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              {darkMode ? (
                <Sun className="h-3.5 w-3.5 text-blue-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-slate-600" />
              )}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>

        {/* Geometric Spatial Plane Navigation */}
        <GeometricNav
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          snapshot={snapshot}
        />

        {error && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 rounded-xl p-4 flex items-center justify-between gap-4 text-xs text-red-700 dark:text-red-300">
            <span>Unable to reach the live analytics stream ({error}).</span>
            <button
              type="button"
              onClick={() => fetchSnapshot(timeframe)}
              className="px-3 py-1.5 font-medium bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800 rounded-md whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        )}

        {loading || !snapshot ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading analytics">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-8 h-[460px] kme-plane rounded-xl animate-pulse" />
              <div className="xl:col-span-4 h-[460px] kme-plane rounded-xl animate-pulse" />
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-8 h-72 kme-plane rounded-xl animate-pulse" />
              <div className="xl:col-span-4 h-72 kme-plane rounded-xl animate-pulse" />
            </div>
          </div>
        ) : (
          <div key={activeSection} className="kme-plane-enter">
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
                onNavigate={setActiveSection}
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
                onNavigate={setActiveSection}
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
                onNavigate={setActiveSection}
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
                onNavigate={setActiveSection}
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
                onNavigate={setActiveSection}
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
          </div>
        )}
      </main>

      <DetailDrawer
        record={inspectedRecord}
        onClose={() => setInspectedRef(null)}
        onJumpToSystem={(sys) => setActiveSection(sys)}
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

/** KME BI sits behind the shared KME sign-in. */
export default function App() {
  const { user, ready } = useSession();
  if (!ready) return <div className="min-h-screen bg-[#05070C]" aria-busy="true" />;
  if (!user) return <SuiteSignIn appName="BI" />;
  return <Dashboard userName={user.name} onSignOut={signOut} />;
}
