-- Add system-protected Leave Encashment salary component (non-deletable)
insert into public.salary_components (
    name,
    type,
    calculation,
    taxable,
    status,
    category,
    amount_or_percent,
    calc_method,
    payslip_name,
    frequency,
    consider_epf,
    consider_esi,
    consider_gratuity,
    effective_date,
    show_in_payslip,
    created_by,
    is_system,
    include_in_ctc,
    include_in_gross,
    include_in_payout,
    show_on_salary_register,
    show_rate_on_salary_slip
)
select
    'Leave Encashment',
    'Variable Pay',
    'As per encashment rules',
    'Partially Exempt',
    true,
    'Earnings',
    '0',
    'Flat',
    'Leave Encashment',
    'One-time',
    false,
    false,
    false,
    '2026-04-01',
    true,
    'System',
    true,
    false,
    true,
    true,
    true,
    true
where not exists (
    select 1 from public.salary_components
    where lower(trim(name)) = 'leave encashment'
);
