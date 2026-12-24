-- Upload Form 16: one row per employee per financial year.
-- The screen starts from its built-in demo rows; a row here replaces the demo row with the same id
-- (or is added if new), so every upload / publish HR does is kept.
-- Safe to run more than once. Run it in Supabase Dashboard -> SQL Editor.
create table if not exists public.form16_records (
    id text primary key,
    emp_id text not null,
    emp_name text,
    department text,
    pan text,
    financial_year text not null,            -- e.g. 2024-25
    assessment_year text,
    status text not null check (status in ('Ready to Publish', 'Pending', 'Published', 'Failed')),
    failure_reason text,
    part_a_file_name text,
    part_b_file_name text,
    gross_salary numeric default 0,
    tds_deducted numeric default 0,
    uploaded_at text,                        -- display label, e.g. 23 Dec 2026, 04:30 PM
    uploaded_by text,
    business_unit text,
    updated_at timestamp with time zone default now()
);

create index if not exists form16_records_fy_idx on public.form16_records (financial_year);

alter table public.form16_records enable row level security;
drop policy if exists "Allow all for public" on public.form16_records;
create policy "Allow all for public" on public.form16_records for all using (true) with check (true);

notify pgrst, 'reload schema';
