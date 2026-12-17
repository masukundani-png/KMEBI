-- KME BI: saved alert thresholds. BI itself reads the other KME apps' tables (CRM, Inventory, Procurement, Support, Payroll, Documents),
-- so run their migrations too; any that are missing simply fall back to demo data in BI.

create table if not exists public.bi_settings (
  key text primary key check (length(key) between 1 and 60),
  value jsonb not null,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);

create or replace function public.bi_settings_guard() returns trigger
language plpgsql as
$$
declare k text; n numeric;
begin
  new.updated_by := auth.uid(); new.updated_at := now();
  if tg_op = 'UPDATE' then new.key := old.key; end if;
  if new.key = 'thresholds' then
    if jsonb_typeof(new.value) <> 'object' then raise exception 'Thresholds must be an object.'; end if;
    foreach k in array array['minCashRunwayMonths', 'maxOverdueInvoices', 'minInventoryFillRatePct', 'maxProjectOverrunPct', 'maxAttritionPct'] loop
      if new.value ->> k is null then raise exception 'Missing threshold %.', k; end if;
      n := (new.value ->> k)::numeric;
      if n < 0 or n > 1000 then raise exception 'Threshold % is out of range.', k; end if;
    end loop;
    if (new.value ->> 'minInventoryFillRatePct')::numeric > 100 or (new.value ->> 'maxProjectOverrunPct')::numeric > 100 or (new.value ->> 'maxAttritionPct')::numeric > 100 then
      raise exception 'Percentages cannot be above 100.';
    end if;
  end if;
  return new;
end
$$;
drop trigger if exists bi_settings_guard on public.bi_settings;
create trigger bi_settings_guard before insert or update on public.bi_settings for each row execute function public.bi_settings_guard();

alter table public.bi_settings enable row level security;
drop policy if exists "staff read" on public.bi_settings;
create policy "staff read" on public.bi_settings for select to authenticated using (public.is_staff());
drop policy if exists "owner writes" on public.bi_settings;
create policy "owner writes" on public.bi_settings for insert to authenticated with check (public.is_owner());
drop policy if exists "owner edits" on public.bi_settings;
create policy "owner edits" on public.bi_settings for update to authenticated using (public.is_owner()) with check (public.is_owner());
grant select, insert, update on public.bi_settings to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.bi_settings;
  end if;
exception when duplicate_object then null;
end $$;
