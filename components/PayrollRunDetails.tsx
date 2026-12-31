import React, { useEffect, useMemo, useState } from 'react';
import { Home, ChevronRight, ChevronLeft, ChevronDown, ChevronUp, X, Search, FileDown, Loader2, CheckCircle, Clock, Send } from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '../services/supabaseClient';
import { MOCK_PAYROLL_EMPLOYEES } from './CompanyActionModals';

interface PayrollRunDetailsProps {
    payroll: {
        id: string;
        month: string;
        businessUnit: string;
        processedDate: string;
        status: 'Paid' | 'Locked' | 'Draft' | 'Pending' | 'Processing' | 'Approved' | 'Cancelled' | 'Failed';
        lastModifiedBy: string;
        payrollType?: 'Regular Monthly' | 'F&F Settlement' | 'On-hold';
    };
    onClose: () => void;
}

interface RegisterRow {
    id: string;
    code: string;
    displayName: string;
    initials: string;
    employeeStatus: string;
    onHold: boolean;
    absent: number;
    present: number;
    paidLeaves: number;
    unpaidLeaves: number;
    lop: number;
    weekOffs: number;
    payable: number;
    basic: number;
    hra: number;
    conveyance: number;
    medical: number;
    statutoryBonus: number;
    professionalAllowance: number;
    gross: number;
    pf: number;
    pt: number;
    tds: number;
    deductions: number;
    net: number;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_TO_FULL_MONTH: Record<string, string> = {
    Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June',
    Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December',
};
const BASE_SALARIES = [32000, 45000, 58000, 72000, 85000, 110000, 140000];
const AVATAR_COLORS = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-sky-500', 'bg-rose-500', 'bg-violet-500', 'bg-slate-500', 'bg-teal-500'];

const hashString = (s: string) => {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
};

const safeNumber = (n: unknown, fallback = 0) => (typeof n === 'number' && Number.isFinite(n) ? n : fallback);
const fmt = (n: unknown) => safeNumber(n).toLocaleString('en-IN');
const fmtDays = (n: unknown) => safeNumber(n).toFixed(1);

/** Monthly TDS under the new regime (FY 2025-26 slabs, ₹75k standard deduction, 87A rebate up to ₹12L, 4% cess). */
const monthlyTds = (monthlyGross: number) => {
    const taxable = monthlyGross * 12 - 75000;
    if (taxable <= 1200000) return 0;
    const slabs: [number, number][] = [[400000, 0], [800000, 0.05], [1200000, 0.1], [1600000, 0.15], [2000000, 0.2], [2400000, 0.25], [Infinity, 0.3]];
    let tax = 0;
    let prev = 0;
    for (const [limit, rate] of slabs) {
        if (taxable > prev) tax += (Math.min(taxable, limit) - prev) * rate;
        prev = limit;
    }
    return Math.round((tax * 1.04) / 12);
};

/** Builds one salary-register row. Attendance is derived deterministically from the employee + month so the page is stable across visits. */
const buildRow = (
    emp: { id: string; code: string; firstName: string; lastName: string; status?: string; onHold?: boolean },
    period: { days: number; weekOffs: number; key: string },
    overrides: { monthlyGross?: number; lop?: number; tds?: number } = {}
): RegisterRow => {
    const h = hashString(emp.id + period.key);
    const days = Math.max(1, safeNumber(period.days, 30));
    const weekOffs = Math.min(days, Math.max(0, safeNumber(period.weekOffs, 0)));
    const paidLeaves = h % 3;
    const unpaidLeaves = overrides.lop ?? ((h >> 3) % 5 === 0 ? 1 + ((h >> 5) % 2) : 0);
    const absent = paidLeaves + unpaidLeaves;
    const present = Math.max(0, days - weekOffs - absent);
    const lop = unpaidLeaves;
    const payable = days - lop;
    const factor = payable / days;

    const monthlyGross = overrides.monthlyGross || BASE_SALARIES[(h >> 7) % BASE_SALARIES.length];
    const fullBasic = Math.round(monthlyGross * 0.5);
    const fullHra = Math.round(fullBasic * 0.4);
    const fullConveyance = 1600;
    const fullMedical = 1250;
    const fullBonus = fullBasic <= 21000 ? Math.round(fullBasic * 0.0833) : 0;
    const fullProfessional = monthlyGross - fullBasic - fullHra - fullConveyance - fullMedical - fullBonus;

    const basic = Math.round(fullBasic * factor);
    const hra = Math.round(fullHra * factor);
    const conveyance = Math.round(fullConveyance * factor);
    const medical = Math.round(fullMedical * factor);
    const statutoryBonus = Math.round(fullBonus * factor);
    const professionalAllowance = Math.round(fullProfessional * factor);
    const gross = basic + hra + conveyance + medical + statutoryBonus + professionalAllowance;

    const pf = Math.round(Math.min(basic, 15000) * 0.12);
    const pt = gross >= 12000 ? 200 : 0;
    const tds = overrides.tds != null && Number.isFinite(overrides.tds) ? overrides.tds : monthlyTds(gross);
    const deductions = pf + pt + tds;

    const lastInitial = emp.lastName ? ` ${emp.lastName.charAt(0)}.` : '';
    return {
        id: emp.id,
        code: emp.code,
        displayName: `${emp.firstName}${lastInitial}`,
        initials: `${emp.firstName.charAt(0)}${emp.lastName.charAt(0) || ''}`.toUpperCase(),
        employeeStatus: emp.status || 'Active',
        onHold: !!emp.onHold,
        absent, present, paidLeaves, unpaidLeaves, lop, weekOffs, payable,
        basic, hra, conveyance, medical, statutoryBonus, professionalAllowance, gross,
        pf, pt, tds, deductions, net: gross - deductions,
    };
};

type Column = { key: keyof RegisterRow; label: string; kind: 'days' | 'count' | 'earning' | 'deduction' | 'net'; pill?: string };

const COLUMNS: Column[] = [
    { key: 'present', label: 'Present Days', kind: 'days', pill: 'bg-[#12B76A]' },
    { key: 'paidLeaves', label: 'Paid Leaves', kind: 'days', pill: 'bg-[#12B76A]' },
    { key: 'weekOffs', label: 'Week Offs', kind: 'count', pill: 'bg-[#6172F3]' },
    { key: 'holidays', label: 'Holidays', kind: 'count', pill: 'bg-[#6172F3]' } as any,
    { key: 'unpaidLeaves', label: 'Unpaid Leaves', kind: 'days', pill: 'bg-[#F04438]' },
    { key: 'absent', label: 'Absent', kind: 'days', pill: 'bg-[#F04438]' },
    { key: 'payable', label: 'Payable Days', kind: 'count', pill: 'bg-[#12B76A]' },
    { key: 'hra', label: 'HRA (₹)', kind: 'earning' },
    { key: 'basic', label: 'Basic (₹)', kind: 'earning' },
    { key: 'professionalAllowance', label: 'Professional Allowance (₹)', kind: 'earning' },
    { key: 'conveyance', label: 'Conveyance (₹)', kind: 'earning' },
    { key: 'medical', label: 'Medical (₹)', kind: 'earning' },
    { key: 'statutoryBonus', label: 'Statutory Bonus (₹)', kind: 'earning' },
    { key: 'gross', label: 'Total Gross (₹)', kind: 'earning' },
    { key: 'pf', label: 'PF Employee (₹)', kind: 'deduction' },
    { key: 'pt', label: 'Professional Tax (₹)', kind: 'deduction' },
    { key: 'tds', label: 'TDS (₹)', kind: 'deduction' },
    { key: 'deductions', label: 'Total Deductions (₹)', kind: 'deduction' },
    { key: 'net', label: 'Net Pay (₹)', kind: 'net' },
];

const HEADER_TEXT: Record<Column['kind'], string> = {
    days: '', count: '',
    earning: 'text-[#067647]',
    deduction: 'text-[#B42318]',
    net: 'text-[#3538CD]',
};

const STATUS_BADGE: Record<string, string> = {
    Paid: 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]',
    Locked: 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]',
    Draft: 'bg-[#F9FAFB] text-[#475467] border-[#EAECF0]',
    Pending: 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]',
    Approved: 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]',
    Processing: 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]',
    Cancelled: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
    Failed: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
};

const EMPLOYEE_BADGE: Record<string, string> = {
    Confirmed: 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]',
    Active: 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]',
    Probation: 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]',
    'New Joinee': 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]',
    'Notice Period': 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]',
    'On Notice': 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]',
    Relieved: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
};

const cellClass = (col: Column, value: number) => {
    if (value === 0) return 'text-slate-400';
    if (col.key === 'payable') return 'text-indigo-600 font-medium';
    if (col.kind === 'earning') return 'text-emerald-700 font-medium';
    if (col.kind === 'deduction') return 'text-rose-600 font-medium';
    if (col.kind === 'net') return 'text-indigo-700 font-semibold';
    return 'text-slate-800 font-medium';
};

const PayrollRunDetails: React.FC<PayrollRunDetailsProps> = ({ payroll, onClose }) => {
    const [rows, setRows] = useState<RegisterRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(25);
    const [showApprovers, setShowApprovers] = useState(false);
    const [showSendPayslips, setShowSendPayslips] = useState(false);
    const [selectedPayIds, setSelectedPayIds] = useState<Set<string>>(new Set());
    const [sentPayIds, setSentPayIds] = useState<Set<string>>(new Set());

    const [rawMonthName, rawYearStr] = payroll.month.split(' ');
    const monthName = SHORT_TO_FULL_MONTH[rawMonthName] || rawMonthName || 'January';
    const parsedYear = parseInt(rawYearStr, 10);
    const year = Number.isFinite(parsedYear) ? parsedYear : new Date().getFullYear();
    const yearStr = Number.isFinite(parsedYear) ? rawYearStr : String(year);
    const monthIndex = Math.max(0, MONTHS.indexOf(monthName));
    const shortPeriod = `${monthName.slice(0, 3)} ${yearStr}`;

    const period = useMemo(() => {
        const days = new Date(year, monthIndex + 1, 0).getDate();
        let weekOffs = 0;
        for (let d = 1; d <= days; d++) {
            const dow = new Date(year, monthIndex, d).getDay();
            if (dow === 0 || dow === 6) weekOffs++;
        }
        return { days: safeNumber(days, 30), weekOffs, key: payroll.month };
    }, [year, monthIndex, payroll.month]);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            setIsLoading(true);
            let loaded: RegisterRow[] = [];

            try {
                const { data: runs } = await supabase
                    .from('payroll_runs')
                    .select('id')
                    .eq('month', monthName)
                    .eq('year', year)
                    .limit(1);

                const run = runs?.[0];
                if (run) {
                    const { data: adjustments } = await supabase
                        .from('payroll_adjustments')
                        .select('*, employees(*)')
                        .eq('payroll_run_id', run.id);

                    loaded = (adjustments || []).map(a => {
                        const emp = a.employees || {};
                        const [first, ...rest] = emp.first_name ? [emp.first_name, emp.last_name || ''] : (emp.name || '').split(' ');
                        return buildRow(
                            { id: a.employee_id, code: emp.eid || '', firstName: first || a.employee_id, lastName: rest.join(' '), status: emp.status },
                            period,
                            { monthlyGross: a.gross || undefined, lop: a.lop ?? undefined, tds: a.actual_tds ?? undefined }
                        );
                    });
                }
            } catch (err) {
                console.error('Error loading payroll register:', err);
            }

            // No persisted run for this month — fall back to the same demo employees the Run Payroll wizard uses
            if (loaded.length === 0) {
                const units = payroll.businessUnit.split(',').map(u => u.trim().toLowerCase()).filter(Boolean);
                const seen = new Set<string>();
                loaded = MOCK_PAYROLL_EMPLOYEES
                    .filter(e => units.length === 0 || units.includes((e.business_unit || '').toLowerCase()))
                    .filter(e => (seen.has(e.employee_id) ? false : (seen.add(e.employee_id), true)))
                    .map(e => buildRow(
                        { id: e.id, code: e.employee_id, firstName: e.first_name, lastName: e.last_name, status: e.status, onHold: e.payrollStatus === 'On Hold' },
                        period
                    ));
            }

            if (cancelled) return;
            setRows(loaded);
            setIsLoading(false);
        };

        load();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [payroll.id]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return rows;
        return rows.filter(r => r.displayName.toLowerCase().includes(q) || r.code.toLowerCase().includes(q));
    }, [rows, search]);

    useEffect(() => { setPage(1); }, [search, pageSize]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
    const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const rangeEnd = Math.min(safePage * pageSize, filtered.length);

    const totals = useMemo(() => {
        const paid = rows.filter(r => !r.onHold);
        return {
            gross: paid.reduce((s, r) => s + r.gross, 0),
            deductions: paid.reduce((s, r) => s + r.deductions, 0),
            net: paid.reduce((s, r) => s + r.net, 0),
            tds: paid.reduce((s, r) => s + r.tds, 0),
            onHold: rows.length - paid.length,
        };
    }, [rows]);

    const isApproved = payroll.status === 'Paid' || payroll.status === 'Locked';
    const approvers = [{
        name: payroll.lastModifiedBy || 'HR Manager',
        role: 'Payroll Approver',
        approved: isApproved,
        date: isApproved && payroll.processedDate && payroll.processedDate !== '-' && payroll.processedDate !== 'N/A' ? payroll.processedDate : '',
    }];
    const approvedCount = approvers.filter(a => a.approved).length;
    const initialsOf = (name: string) => name.split(' ').map(p => p.charAt(0)).join('').slice(0, 2).toUpperCase();

    const handleExport = () => {
        const data = filtered.map((r, i) => {
            const record: Record<string, string | number> = {
                'No.': i + 1,
                'Employee Code': r.code,
                'Employee Name': r.displayName,
                'Employee Status': r.employeeStatus,
                'Payroll Status': r.onHold ? 'On Hold' : 'Processed',
            };
            COLUMNS.forEach(c => { record[c.label] = r[c.key] as number; });
            return record;
        });
        const sheet = XLSX.utils.json_to_sheet(data);
        const book = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(book, sheet, 'Salary Register');
        XLSX.writeFile(book, `Salary_Register_${monthName}_${yearStr}.xlsx`);
    };

    const summary: { label: string; value: React.ReactNode }[] = [
        { label: 'Period', value: shortPeriod },
        { label: 'Business Unit', value: payroll.businessUnit },
        { label: 'Type', value: `${payroll.payrollType || 'Regular Monthly'} Payroll` },
        {
            label: 'Status',
            value: <span className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-medium ${STATUS_BADGE[payroll.status] || STATUS_BADGE.Draft}`}>{payroll.status}</span>,
        },
        { label: 'Total Gross', value: `₹ ${fmt(totals.gross)}` },
        { label: 'Total Employee Deductions', value: `₹ ${fmt(totals.deductions)}` },
        { label: 'Net Pay', value: `₹ ${fmt(totals.net)}` },
        { label: 'On Hold', value: totals.onHold },
        { label: 'TDS', value: `₹ ${fmt(totals.tds)}` },
    ];

    return (
        <div className="min-h-full bg-[#F7F8FA] animate-in fade-in duration-200">
            {/* Breadcrumb bar */}
            <div className="flex items-center justify-between px-6 py-3 bg-[#F7F8FA]">
                <nav className="flex items-center gap-2 text-[13px]">
                    <button onClick={onClose} className="p-1 text-[#667085] hover:text-[#101828]" aria-label="Back to Payroll Runs">
                        <Home size={16} />
                    </button>
                    <ChevronRight size={14} className="text-[#98A2B3]" />
                    <button onClick={onClose} className="font-medium text-[#475467] hover:text-[#444CE7]">Payroll Runs</button>
                    <ChevronRight size={14} className="text-[#98A2B3]" />
                    <span className="font-medium text-[#444CE7]">{shortPeriod}</span>
                </nav>
                <button onClick={onClose} className="p-1.5 rounded-lg text-[#667085] hover:text-[#101828] hover:bg-white" aria-label="Close">
                    <X size={18} />
                </button>
            </div>

            <div className="px-6 pb-6 space-y-4">
                {/* Run summary */}
                <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
                        {summary.map((item, i) => (
                            <div key={item.label} className={`px-4 py-4 ${i > 0 ? 'xl:border-l border-[#EAECF0]' : ''}`}>
                                <p className="text-[12px] text-[#667085] mb-1.5">{item.label}</p>
                                <div className="text-[14px] font-semibold text-[#101828]">{item.value}</div>
                            </div>
                        ))}
                    </div>

                    <div className="border-t border-[#EAECF0] px-4 py-3">
                        <p className="text-[12px] text-[#667085] mb-2">Approval Status</p>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="flex -space-x-2">
                                    {approvers.map(a => (
                                        <div key={a.name} className="w-7 h-7 rounded-full bg-[#7A5AF8] text-white text-[11px] font-semibold flex items-center justify-center ring-2 ring-white">
                                            {initialsOf(a.name)}
                                        </div>
                                    ))}
                                </div>
                                <p className="text-[13px] text-[#344054]">
                                    <span className="font-semibold text-[#101828]">{approvedCount} of {approvers.length}</span> approved
                                </p>
                            </div>
                            <button onClick={() => setShowApprovers(v => !v)} className="flex items-center gap-1 text-[12px] font-medium text-[#444CE7] hover:text-[#3538CD] cursor-pointer">
                                {showApprovers ? 'Show less' : 'Show all'} {showApprovers ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>
                        </div>

                        {showApprovers && (
                            <div className="mt-3 flex flex-wrap gap-3">
                                {approvers.map(a => (
                                    <div key={a.name} className="flex items-center justify-between gap-4 px-3.5 py-2.5 bg-white border border-[#EAECF0] rounded-xl min-w-[260px]">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-full bg-[#F79009] text-white text-xs font-semibold flex items-center justify-center">{initialsOf(a.name)}</div>
                                            <div>
                                                <p className="text-[13px] font-semibold text-[#101828]">{a.name}</p>
                                                <p className="text-[11px] text-[#667085]">{a.role}</p>
                                            </div>
                                        </div>
                                        {a.approved ? (
                                            <div className="text-right">
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF3] border border-[#ABEFC6] text-[11px] font-medium text-[#067647]">
                                                    Approved
                                                </span>
                                                {a.date && <p className="text-[10px] text-[#667085] mt-0.5">{a.date}</p>}
                                            </div>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFFAEB] border border-[#FEDF89] text-[11px] font-medium text-[#B54708]">
                                                <Clock size={11} /> Pending approval
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Employees register */}
                <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                        <div className="flex items-center gap-3">
                            <h2 className="text-[16px] font-semibold text-[#101828]">Employees</h2>
                            <span className="px-2.5 py-0.5 rounded-full border border-[#C7D7FE] bg-[#EEF4FF] text-[12px] font-medium text-[#3538CD]">
                                {rangeStart} - {rangeEnd} of {filtered.length} Employee{filtered.length === 1 ? '' : 's'}
                            </span>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => { setShowSendPayslips(true); setSelectedPayIds(new Set()); }}
                                    disabled={filtered.length === 0 || payroll.status !== 'Paid'}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-colors bg-[#444CE7] text-white hover:bg-[#3538CD] disabled:bg-[#EAECF0] disabled:text-[#98A2B3] disabled:cursor-not-allowed cursor-pointer"
                                >
                                    Release payslips
                                </button>
                                <button
                                    onClick={handleExport}
                                    disabled={filtered.length === 0}
                                    className="flex items-center gap-2 px-4 py-2 border border-[#D0D5DD] bg-white rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-50 cursor-pointer"
                                >
                                    <FileDown size={15} /> Export Salary Register
                                </button>
                            </div>
                            {showSendPayslips && (
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-[#3538CD] mr-1">{selectedPayIds.size} employee(s) selected</span>
                                    <button
                                        onClick={() => { setShowSendPayslips(false); setSelectedPayIds(new Set()); }}
                                        className="px-3.5 py-1.5 border border-[#D0D5DD] rounded-lg text-xs font-medium text-[#344054] hover:bg-[#F9FAFB]"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={() => {
                                            setSentPayIds(prev => new Set([...prev, ...selectedPayIds]));
                                            setShowSendPayslips(false);
                                            setSelectedPayIds(new Set());
                                        }}
                                        disabled={selectedPayIds.size === 0}
                                        className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#444CE7] text-white rounded-lg text-xs font-medium hover:bg-[#3538CD] disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Send size={13} /> Send
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="px-4 py-2.5 border-y border-[#EAECF0] bg-[#F9FAFB]">
                        <div className="relative">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
                            <input
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Search employees by name or code..."
                                className="w-full pl-9 pr-3 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] placeholder-[#98A2B3] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7]"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-[13px]">
                            <thead>
                                <tr className="border-b border-[#EAECF0] bg-white">
                                    {showSendPayslips && (
                                        <th className="sticky left-0 z-20 bg-white w-12 px-4 py-3 text-left font-medium text-[#475467]">
                                            <input
                                                type="checkbox"
                                                aria-label="Select all employees"
                                                checked={pageRows.length > 0 && pageRows.every(r => selectedPayIds.has(r.id))}
                                                onChange={e => {
                                                    if (e.target.checked) setSelectedPayIds(prev => new Set([...prev, ...pageRows.map(r => r.id)]));
                                                    else setSelectedPayIds(prev => { const next = new Set(prev); pageRows.forEach(r => next.delete(r.id)); return next; });
                                                }}
                                                className="rounded text-[#444CE7] focus:ring-[#444CE7] w-4 h-4 cursor-pointer border-[#D0D5DD]"
                                            />
                                        </th>
                                    )}
                                    <th className={`sticky ${showSendPayslips ? 'left-12' : 'left-0'} z-20 bg-white w-14 px-4 py-3 text-left font-medium text-[#475467]`}>No.</th>
                                    <th className={`sticky ${showSendPayslips ? 'left-[88px]' : 'left-14'} z-20 bg-white min-w-[230px] px-4 py-3 text-left font-medium text-[#475467] border-r border-[#EAECF0]`}>Employee Name</th>
                                    <th className="px-4 py-3 text-left font-medium text-[#475467] whitespace-nowrap">Payslips & Taxslips</th>
                                    {COLUMNS.map(c => (
                                        <th key={c.key} className="px-4 py-3 text-left whitespace-nowrap">
                                            {c.pill ? (
                                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium text-white ${c.pill}`}>{c.label}</span>
                                            ) : (
                                                <span className={`text-[12px] font-medium ${HEADER_TEXT[c.kind]}`}>{c.label}</span>
                                            )}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={COLUMNS.length + (showSendPayslips ? 4 : 3)} className="py-16 text-center text-[#667085]">
                                            <Loader2 size={20} className="inline animate-spin mr-2" /> Loading employees...
                                        </td>
                                    </tr>
                                ) : pageRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={COLUMNS.length + (showSendPayslips ? 4 : 3)} className="py-16 text-center text-[#667085]">No employees found.</td>
                                    </tr>
                                ) : pageRows.map((r, i) => {
                                    const slipSent = payroll.status === 'Paid' || sentPayIds.has(r.id);
                                    return (
                                    <tr key={r.id} className={`group border-b border-[#EAECF0] hover:bg-[#F9FAFB] ${showSendPayslips && selectedPayIds.has(r.id) ? 'bg-[#EEF4FF]/40' : ''}`}>
                                        {showSendPayslips && (
                                            <td className="sticky left-0 z-10 bg-white group-hover:bg-[#F9FAFB] px-4 py-3.5">
                                                <input
                                                    type="checkbox"
                                                    aria-label={`Select ${r.displayName}`}
                                                    checked={selectedPayIds.has(r.id)}
                                                    onChange={() => setSelectedPayIds(prev => {
                                                        const next = new Set(prev);
                                                        if (next.has(r.id)) next.delete(r.id); else next.add(r.id);
                                                        return next;
                                                    })}
                                                    className="rounded text-[#444CE7] focus:ring-[#444CE7] w-4 h-4 cursor-pointer border-[#D0D5DD]"
                                                />
                                            </td>
                                        )}
                                        <td className={`sticky ${showSendPayslips ? 'left-12' : 'left-0'} z-10 bg-white group-hover:bg-[#F9FAFB] px-4 py-3.5 text-[#344054]`}>{rangeStart + i}</td>
                                        <td className={`sticky ${showSendPayslips ? 'left-[88px]' : 'left-14'} z-10 bg-white group-hover:bg-[#F9FAFB] px-4 py-3.5 border-r border-[#EAECF0]`}>
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 shrink-0 rounded-full text-white text-xs font-semibold flex items-center justify-center ${AVATAR_COLORS[hashString(r.id) % AVATAR_COLORS.length]}`}>
                                                    {r.initials}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-medium text-[#101828] whitespace-nowrap">{r.displayName} ({r.code})</p>
                                                    <div className="flex gap-1 mt-0.5">
                                                        <span className={`px-2 py-px rounded-full border text-[10px] font-medium ${EMPLOYEE_BADGE[r.employeeStatus] || EMPLOYEE_BADGE.Confirmed}`}>{r.employeeStatus === 'Active' ? 'Confirmed' : r.employeeStatus}</span>
                                                        {r.onHold && <span className="px-2 py-px rounded-full border text-[10px] font-medium bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]">On Hold</span>}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            {slipSent ? (
                                                <span className="inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-medium bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]">Sent</span>
                                            ) : (
                                                <span className="inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-medium bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]">Pending</span>
                                            )}
                                        </td>
                                        {COLUMNS.map(c => {
                                            const v = (r as any)[c.key] ?? 0;
                                            return (
                                                <td key={String(c.key)} className={`px-4 py-3.5 whitespace-nowrap ${cellClass(c, Number(v))}`}>
                                                    {c.kind === 'days' ? fmtDays(v) : fmt(v)}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-center justify-between px-5 py-3 border-t border-[#EAECF0] bg-white text-[13px] text-[#475467]">
                        <div className="flex items-center gap-2">
                            <span>Records Per Page</span>
                            <select
                                value={pageSize}
                                onChange={e => setPageSize(Number(e.target.value))}
                                className="px-2.5 py-1 border border-[#D0D5DD] rounded-lg bg-white text-[#101828] text-[13px] focus:outline-none"
                            >
                                {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={safePage === 1}
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB] disabled:opacity-40 cursor-pointer"
                            >
                                <ChevronLeft size={14} /> Previous
                            </button>
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                                <button
                                    key={n}
                                    onClick={() => setPage(n)}
                                    className={`min-w-[32px] h-8 rounded-lg text-[13px] font-medium cursor-pointer ${n === safePage ? 'bg-[#444CE7] text-white' : 'text-[#475467] hover:bg-[#F9FAFB]'}`}
                                >
                                    {n}
                                </button>
                            ))}
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={safePage === totalPages}
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB] disabled:opacity-40 cursor-pointer"
                            >
                                Next <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PayrollRunDetails;
