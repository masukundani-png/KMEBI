# KME BI

Executive business intelligence for the KME suite. It brings HR, bookkeeping, CRM, projects, inventory, procurement, support, payroll and documents into one operations dashboard, with alert rules and drill-down detail.

**Live demo:** https://masukundani-png.github.io/KMEBI/ (sample data in your browser)  
**Portfolio:** https://masukundani-png.github.io/

## Live mode with Supabase (real accounts and shared data)

With no keys the GitHub Pages build runs as a demo: sign-in and data live in the browser. With a Supabase project, BI uses real accounts and reads what everyone has saved in the other KME apps.

**Not yet tested against a real Supabase project.** The SQL is tested locally against Postgres in `supabase/tests/policies.check.mjs`; the data mapping is unit-tested with a fake client. Try it with test data first.

1. Use the same Supabase project as the other KME apps. In the SQL editor run `supabase/migrations/0001_profiles.sql` (if you have not), then `supabase/migrations/0002_bi.sql`.
2. Run the other apps' migrations too: CRM, Inventory, Procurement, Support, Payroll and Documents. BI reads their tables. Any app whose tables are missing simply shows its demo data in BI. Accounting (the main site's salary and expense calculator) saves a small summary table (`books_summary`, from its own `0002_books.sql`) once the Owner has saved the books; until then BI keeps its demo figures. Projects and HR are not read from Supabase yet.
3. Add users in Authentication; make the first Owner with `update public.profiles set role = 'Owner' where email = 'you@example.com';`.
4. In this repository open Settings, Secrets and variables, Actions, Variables, and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the anon / publishable key). Re-run the Pages workflow. Never use the service_role key here.

How it behaves in live mode:
- **Sources:** CRM deals, stock, purchase orders and receipts, support tickets, pay-run totals and document status come from the database and refresh about every 15 seconds. Projects, HR and Accounting have no database yet, so they still come from this browser's demo data.
- **Privacy:** only run totals are read for payroll, never individual payslips; confidential documents are left out.
- **Actions:** BI's one-click actions on records owned by another app (advance a deal, restock an item, approve a requisition) are switched off in live mode, with a message pointing to that app, because BI would only change its own copy. Actions on Projects and Accounting still work on demo data.
- **Alert thresholds:** saved in `bi_settings`; everyone reads them, and only the Owner can change them.

The Express server build (`server.ts`, used for Render) is unchanged and does not use Supabase.
