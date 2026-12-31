-- F&F Settlement checklist: one row per payroll run, employee and checklist item
-- (tds, gratuity, leave, loans, claims). Stores the system amount, HR's final amount and status.
-- employee_id is text without a foreign key so demo employees in the prototype can be saved too.
-- Safe to run more than once. Run it in Supabase Dashboard -> SQL Editor.
create table if not exists public.fnf_checklist_items (
    id uuid primary key default gen_random_uuid(),
    payroll_run_id text not null,
    employee_id text not null,
    employee_code text,
    employee_name text,
    item_key text not null check (item_key in ('tds', 'gratuity', 'leave', 'loans', 'claims')),
    system_amount numeric not null default 0,
    final_amount numeric not null default 0,
    system_days numeric,                       -- leave encashment only
    final_days numeric,                        -- leave encashment only
    per_day_rate numeric,                      -- leave encashment only
    status text not null default 'Pending' check (status in ('Pending', 'Completed')),
    remarks text,
    warning_acknowledged boolean not null default false,  -- HR confirmed the "less than system amount" warning
    completed_by text,
    completed_at text,                         -- display label, e.g. 30-Dec-2026, 05:10 PM
    updated_at timestamp with time zone default now(),
    unique (payroll_run_id, employee_id, item_key)
);

create index if not exists fnf_checklist_items_run_idx on public.fnf_checklist_items (payroll_run_id);

alter table public.fnf_checklist_items enable row level security;
drop policy if exists "Allow all for public" on public.fnf_checklist_items;
create policy "Allow all for public" on public.fnf_checklist_items for all using (true) with check (true);

notify pgrst, 'reload schema';
