-- Month an employee's payroll was put on hold (e.g. 'April 2026').
-- Run Payroll uses it to tell holds from previous payrolls apart from holds made in the current run.
alter table public.employees add column if not exists hold_month text;

notify pgrst, 'reload schema';
