import { describe, expect, it } from 'vitest';
import { fetchLiveFeeds, fingerprint, type Client, type Query } from '../src/lib/liveFeeds';

function client(tables: Record<string, unknown[]>, broken: string[] = []): Client {
  return {
    from(table: string) {
      const q = {} as Record<string, unknown>;
      q.select = () => q;
      q.then = (res: (v: unknown) => unknown) =>
        Promise.resolve(res(broken.includes(table) ? { data: null, error: { message: 'relation does not exist' } } : { data: tables[table] ?? [], error: null }));
      return q as unknown as Query;
    },
  };
}

const T = {
  profiles: [{ id: 'u1', name: 'Naledi Owner' }],
  crm_deals: [{ id: 'd1', owner_id: 'u1', data: { title: 'Big', companyName: 'Acme', stage: 'Proposal', value: 5000, probability: 60, expectedCloseDate: '2026-05-01' } }],
  crm_companies: [{ id: 'c1' }, { id: 'c2' }],
  crm_contacts: [{ id: 'k1' }],
  inv_items: [{ id: 'i1', sku: 'LT-1', name: 'Laptop', category: 'L', warehouse: 'North Hub', on_hand: 5, reserved: 1, reorder_point: 2, unit_cost: '100.00' }],
  inv_orders: [{ item_id: 'i1', qty: 4, status: 'Open' }, { item_id: 'i1', qty: 9, status: 'Received' }],
  proc_orders: [{ id: 'o1', number: 3, supplier_id: 's1', status: 'Issued', total: '200.00', issued_on: '2026-03-01', due_on: '2026-03-31', paid: false }],
  proc_suppliers: [{ id: 's1', name: 'Dell' }],
  proc_receipts: [{ id: 'r1', order_id: 'o1', sku: 'LT-1', qty: 2, received_at: '2026-03-02' }, { id: 'r2', order_id: 'o1', sku: '', qty: 1, received_at: 'x' }],
  proc_requisitions: [{ status: 'Pending' }, { status: 'Approved' }],
  support_tickets: [{ id: 't1', number: 7, customer_id: 'cu1', kind: 'Ticket', priority: 'High', status: 'Open', created_at: 'a', due_at: 'b', resolved_at: null }],
  support_customers: [{ id: 'cu1', name: 'Ada' }],
  pay_runs: [{ id: 'p1', period: '2026-03', status: 'Approved', paid_on: null }],
  pay_lines: [{ run_id: 'p1', gross: '30000.00', net: '25039.80', paye: '4783.08', employer_cost: '30477.12' }, { run_id: 'p1', gross: '10000', net: '8000', paye: '1000', employer_cost: '10200' }],
  documents: [{ id: 'x1', title: 'Policy', category: 'Policy', status: 'Approved', updated_at: 'u', review_by: null, linked_to: null, confidential: false }, { id: 'x2', title: 'Secret', category: 'HR', status: 'Draft', updated_at: 'u', confidential: true }],
  books_summary: [{ id: 'company', data: { currency: 'ZAR', income: 1200000.5, expenses: 800000, tax: 90000, netSurplus: 310000 } }],
  document_versions: [{ document_id: 'x1', number: 1 }, { document_id: 'x1', number: 3 }],
};

describe('live feeds', () => {
  it('builds each shared summary from the tables', async () => {
    const { feeds, missing } = await fetchLiveFeeds(client(T));
    expect(missing).toEqual([]);
    expect(feeds.crm).toMatchObject({ companies: 2, contacts: 1, deals: [{ id: 'd1', owner: 'Naledi Owner', account: 'Acme', stage: 'Proposal', value: 5000 }] });
    expect(feeds.inventory?.items[0]).toMatchObject({ onHand: 5, reserved: 1, incomingPoUnits: 4, unitCost: 100 });
    expect(feeds.procurement).toMatchObject({ pendingApprovals: 1 });
    expect(feeds.procurement?.orders[0]).toMatchObject({ number: 'PO-0003', supplier: 'Dell', total: 200 });
    expect(feeds.procurement?.receipts).toEqual([{ id: 'r1', orderNumber: 'PO-0003', sku: 'LT-1', qty: 2, receivedAt: '2026-03-02' }]);
    expect(feeds.support?.tickets[0]).toMatchObject({ number: 'TKT-0007', customer: 'Ada' });
    expect(feeds.books).toEqual({ currency: 'ZAR', income: 1200000.5, expenses: 800000, tax: 90000, netSurplus: 310000 })
    expect(feeds.payroll?.runs[0]).toMatchObject({ headcount: 2, gross: 40000, net: 33039.8, paye: 5783.08, employerCost: 40677.12 });
  });

  it('leaves confidential documents out and reports the latest version', async () => {
    const { feeds } = await fetchLiveFeeds(client(T));
    expect(feeds.documents?.documents).toHaveLength(1);
    expect(feeds.documents?.documents[0]).toMatchObject({ title: 'Policy', version: 3 });
  });

  it('keeps demo figures for the books until the Owner has saved them', async () => {
    const { feeds, missing } = await fetchLiveFeeds(client({ ...T, books_summary: [] }));
    expect(missing).toEqual(['books']);
    expect(feeds.books).toBeUndefined();
  });

  it('reports domains it cannot read so BI can fall back to demo data', async () => {
    const { feeds, missing } = await fetchLiveFeeds(client(T, ['pay_runs', 'crm_deals']));
    expect(missing.sort()).toEqual(['crm', 'payroll']);
    expect(feeds.payroll).toBeUndefined();
    expect(feeds.inventory).toBeDefined();
  });

  it('fingerprints change only when the data changes', () => {
    expect(fingerprint({ a: 1 })).toBe(fingerprint({ a: 1 }));
    expect(fingerprint({ a: 1 })).not.toBe(fingerprint({ a: 2 }));
  });
});
