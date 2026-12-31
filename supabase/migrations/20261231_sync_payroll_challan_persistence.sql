-- Sync schema extensions for Run Payroll (Regular, F&F, On-hold), Employees, Salary Components, and Challan persistence
-- Safe to run more than once in Supabase Dashboard -> SQL Editor.

alter table public.payroll_runs
    add column if not exists payroll_type text default 'Regular Monthly',
    add column if not exists payroll_method text default 'automatic',
    add column if not exists excluded_emp_ids jsonb not null default '[]'::jsonb,
    add column if not exists current_step integer default 1,
    add column if not exists is_confirmed boolean default false,
    add column if not exists payslips_generated boolean default false,
    add column if not exists released_emp_ids jsonb not null default '[]'::jsonb;

alter table public.employees
    add column if not exists employment_status text,
    add column if not exists last_working_date text;

alter table public.salary_components
    add column if not exists effective_month text;

notify pgrst, 'reload schema';
