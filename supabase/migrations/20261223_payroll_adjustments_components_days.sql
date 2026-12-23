-- Run Payroll: keep Step 2 payable-days edits and Step 3 variable component amounts.
alter table public.payroll_adjustments add column if not exists custom_components jsonb not null default '[]'::jsonb;
alter table public.payroll_adjustments add column if not exists payable_days numeric;

notify pgrst, 'reload schema';
