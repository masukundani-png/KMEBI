import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { biStore } from './server/biStore.ts';
import type { TimeframeKey } from './src/types/bi.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  const sseClients = new Set<{ res: Response; timeframe: TimeframeKey }>();

  function broadcastSnapshot() {
    for (const client of sseClients) {
      const payload = JSON.stringify(biStore.getSnapshot(client.timeframe));
      client.res.write(`event: snapshot\ndata: ${payload}\n\n`);
    }
  }

  // Real-time analytics heartbeat every 4 seconds when clients are connected
  setInterval(() => {
    if (sseClients.size > 0) {
      biStore.tickRealtimeEngine();
      broadcastSnapshot();
    }
  }, 4000);

  // SSE stream endpoint for real-time executive telemetry
  app.get('/api/stream', (req: Request, res: Response) => {
    const tfParam = String(req.query.timeframe || '30d');
    const timeframe: TimeframeKey = (
      ['today', '7d', '30d', 'qtd'].includes(tfParam) ? tfParam : '30d'
    ) as TimeframeKey;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const client = { res, timeframe };
    sseClients.add(client);

    // Send immediate initial snapshot
    res.write(`event: snapshot\ndata: ${JSON.stringify(biStore.getSnapshot(timeframe))}\n\n`);

    const keepAlive = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 20_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(client);
    });
  });

  // REST snapshot endpoint
  app.get('/api/snapshot', (req: Request, res: Response) => {
    const tfParam = String(req.query.timeframe || '30d');
    const timeframe: TimeframeKey = (
      ['today', '7d', '30d', 'qtd'].includes(tfParam) ? tfParam : '30d'
    ) as TimeframeKey;
    res.json(biStore.getSnapshot(timeframe));
  });

  // Manual sync tick trigger
  app.post('/api/sync', (req: Request, res: Response) => {
    const tfParam = String(req.body?.timeframe || '30d');
    const timeframe: TimeframeKey = (
      ['today', '7d', '30d', 'qtd'].includes(tfParam) ? tfParam : '30d'
    ) as TimeframeKey;
    biStore.tickRealtimeEngine();
    broadcastSnapshot();
    res.json(biStore.getSnapshot(timeframe));
  });

  const parseTimeframe = (val: unknown): TimeframeKey => {
    const s = String(val || '30d');
    return (['today', '7d', '30d', 'qtd'].includes(s) ? s : '30d') as TimeframeKey;
  };

  // Cross-system action endpoints
  app.post('/api/actions/settle-invoice', (req: Request, res: Response) => {
    const id = String(req.body?.id || '');
    const ok = biStore.settleInvoice(id);
    if (!ok) return res.status(404).json({ error: 'Invoice not found or already settled' });
    broadcastSnapshot();
    return res.json({ ok: true, snapshot: biStore.getSnapshot(parseTimeframe(req.body?.timeframe)) });
  });

  app.post('/api/actions/restock-sku', (req: Request, res: Response) => {
    const id = String(req.body?.id || '');
    const qty = Number(req.body?.quantity || 60);
    const ok = biStore.restockSku(id, Number.isFinite(qty) && qty > 0 ? qty : 60);
    if (!ok) return res.status(404).json({ error: 'SKU not found' });
    broadcastSnapshot();
    return res.json({ ok: true, snapshot: biStore.getSnapshot(parseTimeframe(req.body?.timeframe)) });
  });

  app.post('/api/actions/advance-deal', (req: Request, res: Response) => {
    const id = String(req.body?.id || '');
    const ok = biStore.advanceDeal(id);
    if (!ok) return res.status(404).json({ error: 'Deal not found or already closed won' });
    broadcastSnapshot();
    return res.json({ ok: true, snapshot: biStore.getSnapshot(parseTimeframe(req.body?.timeframe)) });
  });

  app.post('/api/actions/complete-milestone', (req: Request, res: Response) => {
    const id = String(req.body?.id || '');
    const ok = biStore.completeMilestone(id);
    if (!ok) return res.status(404).json({ error: 'Project not found' });
    broadcastSnapshot();
    return res.json({ ok: true, snapshot: biStore.getSnapshot(parseTimeframe(req.body?.timeframe)) });
  });

  app.post('/api/actions/approve-requisition', (req: Request, res: Response) => {
    const id = String(req.body?.id || '');
    const ok = biStore.approveRequisition(id);
    if (!ok) return res.status(404).json({ error: 'Requisition not found or already approved' });
    broadcastSnapshot();
    return res.json({ ok: true, snapshot: biStore.getSnapshot(parseTimeframe(req.body?.timeframe)) });
  });

  app.post('/api/thresholds', (req: Request, res: Response) => {
    const body = req.body || {};
    const updated = biStore.updateThresholds({
      minCashRunwayMonths: Number(body.minCashRunwayMonths) || 10,
      maxOverdueInvoices: Number(body.maxOverdueInvoices) || 2,
      minInventoryFillRatePct: Number(body.minInventoryFillRatePct) || 93,
      maxProjectOverrunPct: Number(body.maxProjectOverrunPct) || 90,
      maxAttritionPct: Number(body.maxAttritionPct) || 8.5,
    });
    broadcastSnapshot();
    return res.json({
      thresholds: updated,
      snapshot: biStore.getSnapshot(parseTimeframe(body.timeframe)),
    });
  });

  app.get('/api/export', (req: Request, res: Response) => {
    const system = String(req.query.system || 'all');
    const csv = biStore.buildCsvExport(system);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="kme-bi-${system}.csv"`);
    res.send(csv);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KME BI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KME BI server:', err);
  process.exit(1);
});
