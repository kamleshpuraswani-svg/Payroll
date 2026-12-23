-- TDS already deducted for an employee in a financial year, month by month.
-- Filled by the "Import Declarations & TDS" screen on Tax Declarations.
-- Source is either this employer (months before payroll ran in this system)
-- or a previous employer (needs employer name and TAN for Form 16 / Form 12B).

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
