-- Sync the live database with what the app writes and reads (checked 2026-12-23).
-- Safe to run more than once: every statement uses IF NOT EXISTS or drops first.
-- Run it in Supabase Dashboard -> SQL Editor.

-- 1. Payslips: written when payroll is finalized and when payslips are sent,
--    read by the Salary Slips screen.
--    employee_id has no foreign key on purpose: payroll rows carry the employee
--    code (eid), which is not employees.id.
create table if not exists public.payslips (
    id uuid default gen_random_uuid() primary key,
    employee_id text not null,
    payroll_run_id uuid references public.payroll_runs(id) on delete cascade,
    month text not null,
    year text not null,
    credited_date date default current_date,
    net_pay numeric not null default 0,
    net_pay_words text,
    trend text check (trend in ('up', 'down', 'flat')),
    total_working_days integer,
    processed_days integer,
    earnings jsonb default '[]'::jsonb,
    deductions jsonb default '[]'::jsonb,
    reimbursements jsonb default '[]'::jsonb,
    tax_donut jsonb default '[]'::jsonb,
    pdf_url text,
    created_at timestamp with time zone default now(),
    unique (employee_id, month, year)
);

create index if not exists payslips_payroll_run_idx on public.payslips (payroll_run_id);

alter table public.payslips enable row level security;
drop policy if exists "Allow all for public" on public.payslips;
create policy "Allow all for public" on public.payslips for all using (true) with check (true);

-- 2. TDS already deducted, month by month (Tax Declarations -> Import TDS Deducted).
create table if not exists public.employee_tds_history (
    id text primary key,
    employee_id text not null,
    employee_name text,
    financial_year text not null,            -- e.g. 2026-27
    month text not null,                     -- YYYY-MM
    month_label text,                        -- e.g. Apr-2026
    source text not null check (source in ('Current Employer', 'Previous Employer')),
    gross_salary numeric,
    tds_amount numeric not null default 0 check (tds_amount >= 0),
    employer_name text default '',
    employer_tan text default '',
    imported_by text,
    imported_at timestamp with time zone default now(),
    import_batch_id text,
    created_at timestamp with time zone default now(),
    unique (employee_id, month, source)
);

create index if not exists employee_tds_history_employee_fy_idx
    on public.employee_tds_history (employee_id, financial_year);

alter table public.employee_tds_history enable row level security;
drop policy if exists "Allow all for public" on public.employee_tds_history;
create policy "Allow all for public" on public.employee_tds_history for all using (true) with check (true);

-- 3. Columns the app saves but the tables do not have yet.
alter table public.salary_components add column if not exists min_amount text;
alter table public.salary_structures add column if not exists created_by text default 'HR Manager';

-- 4. Make the REST API see the new tables and columns right away.
notify pgrst, 'reload schema';
