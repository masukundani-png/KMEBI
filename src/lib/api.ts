import type { ExecutiveSnapshot, TimeframeKey } from '../types/bi';
import { onDataChange, read } from './kmeSuite';

/**
 * Data access layer.
 *
 * Normal build: talks to the Express backend (`/api/*`, SSE stream).
 * Static build (VITE_STATIC=true, used for GitHub Pages): runs the same
 * in-memory business store directly in the browser, so no server is needed.
 * Each visitor gets their own copy of the data; nothing is shared or persisted.
 */
const STATIC = import.meta.env.VITE_STATIC === 'true';

const TIMEFRAMES = ['today', '7d', '30d', 'qtd'];
const parseTimeframe = (v: unknown): TimeframeKey =>
  (TIMEFRAMES.includes(String(v)) ? String(v) : '30d') as TimeframeKey;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

async function localStore() {
  const store = (await import('../../server/biStore')).biStore;
  // Pull the latest records published by the other KME apps (CRM, Projects, HR, Accounting).
  store.applySuite({
    crm: read('crm'),
    projects: read('projects'),
    hr: read('hr'),
    books: read('books'),
    inventory: read('inventory'),
    procurement: read('procurement'),
    support: read('support'),
    payroll: read('payroll'),
    documents: read('documents'),
  });
  return store;
}

async function staticFetch(url: string, init?: RequestInit): Promise<Response> {
  const store = await localStore();
  const u = new URL(url, 'http://local');
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  const tf = parseTimeframe(body.timeframe ?? u.searchParams.get('timeframe'));
  const id = String(body.id || '');
  const snap = () => store.getSnapshot(tf);

  switch (u.pathname) {
    case '/api/snapshot':
      return json(snap());
    case '/api/sync':
      store.tickRealtimeEngine();
      return json(snap());
    case '/api/actions/settle-invoice':
      return store.settleInvoice(id)
        ? json({ ok: true, snapshot: snap() })
        : json({ error: 'Invoice not found or already settled' }, 404);
    case '/api/actions/restock-sku': {
      const qty = Number(body.quantity || 60);
      return store.restockSku(id, Number.isFinite(qty) && qty > 0 ? qty : 60)
        ? json({ ok: true, snapshot: snap() })
        : json({ error: 'SKU not found' }, 404);
    }
    case '/api/actions/advance-deal':
      return store.advanceDeal(id)
        ? json({ ok: true, snapshot: snap() })
        : json({ error: 'Deal not found or already closed won' }, 404);
    case '/api/actions/complete-milestone':
      return store.completeMilestone(id)
        ? json({ ok: true, snapshot: snap() })
        : json({ error: 'Project not found' }, 404);
    case '/api/actions/approve-requisition':
      return store.approveRequisition(id)
        ? json({ ok: true, snapshot: snap() })
        : json({ error: 'Requisition not found or already approved' }, 404);
    case '/api/thresholds': {
      const thresholds = store.updateThresholds({
        minCashRunwayMonths: Number(body.minCashRunwayMonths) || 10,
        maxOverdueInvoices: Number(body.maxOverdueInvoices) || 2,
        minInventoryFillRatePct: Number(body.minInventoryFillRatePct) || 93,
        maxProjectOverrunPct: Number(body.maxProjectOverrunPct) || 90,
        maxAttritionPct: Number(body.maxAttritionPct) || 8.5,
      });
      return json({ thresholds, snapshot: snap() });
    }
    default:
      return json({ error: 'Not found' }, 404);
  }
}

export function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  return STATIC ? staticFetch(url, init) : fetch(url, init);
}

/** Subscribe to live snapshots. Returns an unsubscribe function. */
export function openStream(
  timeframe: TimeframeKey,
  onSnapshot: (s: ExecutiveSnapshot) => void,
  onConnection: (connected: boolean) => void
): () => void {
  if (STATIC) {
    let closed = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let unsubscribeHub: (() => void) | undefined;
    localStore().then((store) => {
      if (closed) return;
      const emit = () => onSnapshot(store.getSnapshot(timeframe));
      emit();
      onConnection(true);
      // Re-read the shared hub on every beat and whenever another app publishes.
      const refresh = () => {
        void localStore().then(() => emit());
      };
      unsubscribeHub = onDataChange(refresh);
      timer = setInterval(() => {
        void localStore().then((s) => {
          s.tickRealtimeEngine();
          emit();
        });
      }, 4000);
    });
    return () => {
      closed = true;
      if (timer) clearInterval(timer);
      unsubscribeHub?.();
      onConnection(false);
    };
  }

  const es = new EventSource(`/api/stream?timeframe=${timeframe}`);
  es.addEventListener('snapshot', (event) => {
    try {
      onSnapshot(JSON.parse((event as MessageEvent).data));
      onConnection(true);
    } catch {
      // Ignore malformed frame
    }
  });
  es.onerror = () => onConnection(false);
  return () => {
    es.close();
    onConnection(false);
  };
}

export async function downloadCsv(system: string): Promise<void> {
  if (!STATIC) {
    window.location.assign(`/api/export?system=${system}`);
    return;
  }
  const store = await localStore();
  const blob = new Blob([store.buildCsvExport(system)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `kme-bi-${system}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
