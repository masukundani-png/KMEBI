import type { BooksShare, CrmShare, DocumentsShare, InventoryShare, PayrollShare, ProcurementShare, SupportShare } from './kmeSuite';

/**
 * Builds the same shared summaries the apps publish in demo mode, but from the Supabase tables,
 * so BI shows what everyone has saved, not just what is in this browser.
 * A domain whose tables cannot be read (migration not run yet) is left out, and BI falls back to demo data for it.
 */
export interface Query<T = unknown> extends PromiseLike<{ data: T | null; error: { message: string } | null }> {
  select(cols?: string): Query<T>;
}
export interface Client {
  from(table: string): Query;
}

export interface LiveFeeds {
  crm?: CrmShare;
  inventory?: InventoryShare;
  procurement?: ProcurementShare;
  support?: SupportShare;
  payroll?: PayrollShare;
  documents?: DocumentsShare;
  books?: BooksShare;
}
export type Domain = keyof LiveFeeds;
export const LIVE_DOMAINS: Domain[] = ['crm', 'inventory', 'procurement', 'support', 'payroll', 'documents', 'books'];
export type { BooksShare };

type R = Record<string, unknown>;
const pad = (n: unknown) => String(n).padStart(4, '0');
const num = (v: unknown) => Number(v) || 0;
const str = (v: unknown) => (v == null ? '' : String(v));

async function rows(c: Client, table: string): Promise<R[]> {
  const { data, error } = await c.from(table).select('*');
  if (error) throw new Error(error.message);
  return (data ?? []) as R[];
}

type Builder = (c: Client, who: (id: unknown) => string) => Promise<LiveFeeds[Domain]>;

const BUILDERS: Record<Domain, Builder> = {
  async crm(c, who) {
    const [deals, companies, contacts] = await Promise.all([rows(c, 'crm_deals'), rows(c, 'crm_companies'), rows(c, 'crm_contacts')]);
    return {
      deals: deals.map((r) => {
        const d = (r.data ?? {}) as R;
        return { id: str(r.id), account: str(d.companyName), dealName: str(d.title), owner: who(r.owner_id), stage: d.stage as CrmShare['deals'][number]['stage'], value: num(d.value), probability: num(d.probability), expectedClose: str(d.expectedCloseDate) };
      }),
      companies: companies.length,
      contacts: contacts.length,
    } satisfies CrmShare;
  },
  async inventory(c) {
    const [items, orders] = await Promise.all([rows(c, 'inv_items'), rows(c, 'inv_orders')]);
    const incoming = new Map<string, number>();
    for (const o of orders) if (o.status === 'Open') incoming.set(str(o.item_id), (incoming.get(str(o.item_id)) ?? 0) + num(o.qty));
    return {
      items: items.map((i) => ({ id: str(i.id), sku: str(i.sku), name: str(i.name), category: str(i.category), warehouse: str(i.warehouse), onHand: num(i.on_hand), reserved: num(i.reserved), reorderPoint: num(i.reorder_point), unitCost: num(i.unit_cost), incomingPoUnits: incoming.get(str(i.id)) ?? 0 })),
    } satisfies InventoryShare;
  },
  async procurement(c) {
    const [orders, suppliers, receipts, reqs] = await Promise.all([rows(c, 'proc_orders'), rows(c, 'proc_suppliers'), rows(c, 'proc_receipts'), rows(c, 'proc_requisitions')]);
    const sup = new Map(suppliers.map((s) => [str(s.id), str(s.name)]));
    const number = new Map(orders.map((o) => [str(o.id), `PO-${pad(o.number)}`]));
    return {
      orders: orders.map((o) => ({ id: str(o.id), number: `PO-${pad(o.number)}`, supplier: sup.get(str(o.supplier_id)) ?? '', status: o.status as ProcurementShare['orders'][number]['status'], total: num(o.total), issuedOn: str(o.issued_on), dueOn: str(o.due_on), paid: o.paid === true })),
      receipts: receipts.filter((r) => str(r.sku)).map((r) => ({ id: str(r.id), orderNumber: number.get(str(r.order_id)) ?? '', sku: str(r.sku), qty: num(r.qty), receivedAt: str(r.received_at) })),
      pendingApprovals: reqs.filter((r) => r.status === 'Pending').length,
    } satisfies ProcurementShare;
  },
  async support(c) {
    const [tickets, customers] = await Promise.all([rows(c, 'support_tickets'), rows(c, 'support_customers')]);
    const cust = new Map(customers.map((x) => [str(x.id), str(x.name)]));
    return {
      tickets: tickets.map((t) => ({
        id: str(t.id), number: `TKT-${pad(t.number)}`, customer: cust.get(str(t.customer_id)) ?? '', kind: t.kind as SupportShare['tickets'][number]['kind'], priority: t.priority as SupportShare['tickets'][number]['priority'],
        status: t.status as SupportShare['tickets'][number]['status'], createdAt: str(t.created_at), dueAt: str(t.due_at), resolvedAt: t.resolved_at ? str(t.resolved_at) : undefined,
      })),
    } satisfies SupportShare;
  },
  async payroll(c) {
    const [runs, lines] = await Promise.all([rows(c, 'pay_runs'), rows(c, 'pay_lines')]);
    const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
    return {
      runs: runs.map((r) => {
        const ls = lines.filter((l) => l.run_id === r.id);
        const sum = (k: string) => r2(ls.reduce((s, l) => s + num(l[k]), 0));
        return { id: str(r.id), period: str(r.period), status: r.status as PayrollShare['runs'][number]['status'], headcount: ls.length, gross: sum('gross'), net: sum('net'), paye: sum('paye'), employerCost: sum('employer_cost'), paidOn: r.paid_on ? str(r.paid_on) : undefined };
      }),
    } satisfies PayrollShare;
  },
  async documents(c) {
    const [docs, versions] = await Promise.all([rows(c, 'documents'), rows(c, 'document_versions')]);
    const latest = new Map<string, number>();
    for (const v of versions) latest.set(str(v.document_id), Math.max(latest.get(str(v.document_id)) ?? 0, num(v.number)));
    return {
      documents: docs.filter((d) => d.confidential !== true).map((d) => ({
        id: str(d.id), title: str(d.title), category: str(d.category), status: d.status as DocumentsShare['documents'][number]['status'], version: latest.get(str(d.id)) ?? 1, updatedAt: str(d.updated_at),
        reviewBy: d.review_by ? str(d.review_by) : undefined, linkedTo: d.linked_to ? str(d.linked_to) : undefined,
      })),
    } satisfies DocumentsShare;
  },
  /** Accounting saves a small summary next to the books (Owner only); nothing saved yet means BI keeps its demo figures. */
  async books(c) {
    const r = (await rows(c, 'books_summary')).find((x) => x.id === 'company');
    if (!r) throw new Error('No books have been saved yet.');
    const d = (r.data ?? {}) as R;
    return { currency: str(d.currency), income: num(d.income), expenses: num(d.expenses), tax: num(d.tax), netSurplus: num(d.netSurplus) } satisfies BooksShare;
  },
};

/** Reads every domain it can. Domains that fail are listed in `missing` so the caller can fall back to demo data. */
export async function fetchLiveFeeds(c: Client): Promise<{ feeds: LiveFeeds; missing: Domain[] }> {
  let people: R[] = [];
  try {
    people = await rows(c, 'profiles');
  } catch {
    /* names fall back to blank */
  }
  const who = (id: unknown) => str(people.find((p) => p.id === id)?.name) || 'Unassigned';
  const feeds: LiveFeeds = {};
  const missing: Domain[] = [];
  await Promise.all(
    LIVE_DOMAINS.map(async (d) => {
      try {
        (feeds as Record<string, unknown>)[d] = await BUILDERS[d](c, who);
      } catch {
        missing.push(d);
      }
    }),
  );
  return { feeds, missing };
}

/** A number that changes only when the data does, so BI re-applies a feed only after something really changed. */
export function fingerprint(data: unknown): number {
  const s = JSON.stringify(data);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return h >>> 0;
}
