import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
    Calculator, Search, Download, X, Bell, FileWarning, CheckCircle2, AlertTriangle,
    ChevronRight, ChevronDown, Users, Wallet, CalendarClock, Receipt, FileCheck2, FileX2, FileClock, Scale, ShieldCheck,
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import {
    computeAnnualTax, slabsFromConfigRows, DeductionItem, TaxBreakdown, TaxRegime, TaxSlab,
} from '../services/taxCalculator';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type TabKey = 'LIABILITY' | 'PROOF';
type LiabilityStatus = 'On track' | 'Under-deducted' | 'Over-deducted' | 'No tax';
type ProofStatus = 'Not Declared' | 'Proof Pending' | 'Partially Submitted' | 'Complete' | 'Not Required';

interface DeclarationLine {
    section: string;
    title: string;
    declared: number;
    proof: number;       // amount backed by submitted proofs
}

interface SummaryEmployee {
    id: string;
    name: string;
    department: string;
    businessUnit: string;
    designation: string;
    regime: TaxRegime;
    monthlyGross: number;
    tdsFactor: number;          // demo only: how closely past TDS followed the ideal amount
    lastWorkingMonth?: number;  // 0 = April ... 11 = March (employees on notice period)
    declarations: DeclarationLine[];
}

interface MonthRow {
    label: string;
    kind: 'Deducted' | 'Projected' | 'Not payable';
    amount: number;
}

interface EmployeeTax {
    emp: SummaryEmployee;
    payableMonths: number;
    monthsLeft: number;
    tax: TaxBreakdown;
    deducted: number;
    pending: number;
    excess: number;
    monthlyTds: number;
    status: LiabilityStatus;
    schedule: MonthRow[];
    declaredTotal: number;
    proofTotal: number;
    proofStatus: ProofStatus;
    extraTaxIfNoProof: number;
}

// ---------------------------------------------------------------------------
// Demo data (prototype): used until payroll runs and declarations are in the database
// ---------------------------------------------------------------------------

const DEMO_EMPLOYEES: SummaryEmployee[] = [
    { id: 'MI00101', name: 'Priya Sharma', department: 'Engineering', businessUnit: 'Mindinventory', designation: 'Senior Engineer', regime: 'OLD', monthlyGross: 140000, tdsFactor: 1,
      declarations: [
          { section: '80C', title: 'Public Provident Fund (PPF)', declared: 100000, proof: 100000 },
          { section: '80C', title: 'Life Insurance Premium (LIC)', declared: 50000, proof: 50000 },
          { section: '80D', title: 'Medical Insurance - Self & Family', declared: 25000, proof: 25000 },
      ] },
    { id: 'MI00102', name: 'Rohan Verma', department: 'Engineering', businessUnit: 'Mindinventory', designation: 'Backend Developer', regime: 'NEW', monthlyGross: 200000, tdsFactor: 1, declarations: [] },
    { id: 'MI00103', name: 'Sneha Patel', department: 'QA', businessUnit: 'Mindinventory', designation: 'QA Lead', regime: 'OLD', monthlyGross: 95000, tdsFactor: 0.6,
      declarations: [
          { section: '80C', title: 'ELSS Mutual Funds', declared: 150000, proof: 0 },
          { section: 'HRA', title: 'House Rent Allowance', declared: 120000, proof: 0 },
      ] },
    { id: 'MI00104', name: 'Arjun Mehta', department: 'Product', businessUnit: 'Mindinventory', designation: 'Product Manager', regime: 'OLD', monthlyGross: 175000, tdsFactor: 1, declarations: [] },
    { id: 'MI00105', name: 'Kavita Nair', department: 'Design', businessUnit: 'Mindinventory', designation: 'UI/UX Designer', regime: 'NEW', monthlyGross: 60000, tdsFactor: 1, declarations: [] },
    { id: 'MI00106', name: 'Suresh Kumar', department: 'DevOps', businessUnit: 'Mindinventory', designation: 'DevOps Engineer', regime: 'OLD', monthlyGross: 110000, tdsFactor: 1.6,
      declarations: [
          { section: '80C', title: 'Public Provident Fund (PPF)', declared: 150000, proof: 90000 },
          { section: '24(b)', title: 'Interest on Home Loan', declared: 200000, proof: 0 },
      ] },
    { id: 'TM00201', name: 'Rahul Gupta', department: 'Sales', businessUnit: '300 Minds', designation: 'Account Executive', regime: 'NEW', monthlyGross: 130000, tdsFactor: 0.8, declarations: [] },
    { id: 'TM00202', name: 'Neha Kapoor', department: 'Marketing', businessUnit: '300 Minds', designation: 'Marketing Specialist', regime: 'OLD', monthlyGross: 85000, tdsFactor: 1,
      declarations: [
          { section: '80C', title: 'Life Insurance Premium (LIC)', declared: 100000, proof: 0 },
          { section: '80CCD(1B)', title: 'NPS - Additional Contribution', declared: 50000, proof: 0 },
      ] },
    { id: 'TM00204', name: 'Pooja Iyer', department: 'Design', businessUnit: '300 Minds', designation: 'Graphic Designer', regime: 'OLD', monthlyGross: 125000, tdsFactor: 1, declarations: [] },
    { id: 'CC00301', name: 'Amit Desai', department: 'Engineering', businessUnit: 'CollabCRM', designation: 'Tech Lead', regime: 'NEW', monthlyGross: 260000, tdsFactor: 1,
      declarations: [{ section: '80CCD(2)', title: 'Employer NPS Contribution', declared: 120000, proof: 120000 }] },
    { id: 'CC00305', name: 'Preeti Kulkarni', department: 'Design', businessUnit: 'CollabCRM', designation: 'Product Designer', regime: 'OLD', monthlyGross: 100000, tdsFactor: 1,
      declarations: [
          { section: '80C', title: 'Sukanya Samriddhi Yojana', declared: 150000, proof: 150000 },
          { section: '80D', title: 'Medical Insurance - Parents (Senior Citizen)', declared: 50000, proof: 20000 },
      ] },
    { id: 'DB00401', name: 'Vikram Singh', department: 'Finance', businessUnit: 'Dots & Boxes', designation: 'Finance Associate', regime: 'OLD', monthlyGross: 70000, tdsFactor: 1,
      declarations: [{ section: '80C', title: 'Tax Saver Fixed Deposit (5 years)', declared: 150000, proof: 0 }] },
    { id: 'DB00404', name: 'Shruti Pathak', department: 'Finance', businessUnit: 'Dots & Boxes', designation: 'Finance Manager', regime: 'NEW', monthlyGross: 150000, tdsFactor: 1, lastWorkingMonth: 9, declarations: [] },
    { id: 'DB00405', name: 'Karan Malhotra', department: 'Sales', businessUnit: 'Dots & Boxes', designation: 'Sales Associate', regime: 'OLD', monthlyGross: 45000, tdsFactor: 1, declarations: [] },
    // Tax is nil only because of the declared 80C investment; without proof it becomes payable.
    { id: 'DB00406', name: 'Anjali Rao', department: 'Finance', businessUnit: 'Dots & Boxes', designation: 'Accounts Executive', regime: 'OLD', monthlyGross: 55000, tdsFactor: 1,
      declarations: [{ section: '80C', title: 'Public Provident Fund (PPF)', declared: 150000, proof: 0 }] },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

const fyStartYearOf = (d: Date) => (d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1);

const fyLabel = (startYear: number) => `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;

const monthLabel = (startYear: number, i: number) => `${MONTHS[i]} ${i < 9 ? startYear : startYear + 1}`;

/** Payroll months of the FY already processed (months before the current calendar month). */
const elapsedMonthsOf = (startYear: number, today: Date) => {
    const fyStart = new Date(startYear, 3, 1);
    if (today < fyStart) return 0;
    const diff = (today.getFullYear() - startYear) * 12 + today.getMonth() - 3;
    return Math.min(12, Math.max(0, diff));
};

const formatDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const toDeductions = (lines: DeclarationLine[], use: 'declared' | 'proof'): DeductionItem[] =>
    lines.map(l => ({ section: l.section, amount: use === 'declared' ? l.declared : l.proof }));

const LIABILITY_BADGE: Record<LiabilityStatus, string> = {
    'On track': 'bg-emerald-50 text-emerald-700 border-emerald-100',
    'Under-deducted': 'bg-rose-50 text-rose-700 border-rose-100',
    'Over-deducted': 'bg-amber-50 text-amber-700 border-amber-100',
    'No tax': 'bg-slate-100 text-slate-500 border-slate-200',
};

const PROOF_BADGE: Record<ProofStatus, string> = {
    'Not Declared': 'bg-rose-50 text-rose-700 border-rose-100',
    'Proof Pending': 'bg-amber-50 text-amber-700 border-amber-100',
    'Partially Submitted': 'bg-sky-50 text-sky-700 border-sky-100',
    'Complete': 'bg-emerald-50 text-emerald-700 border-emerald-100',
    'Not Required': 'bg-slate-100 text-slate-500 border-slate-200',
};

const NEEDS_ACTION: ProofStatus[] = ['Not Declared', 'Proof Pending', 'Partially Submitted'];

/** A reminder makes sense only if tax is payable now, or becomes payable when proofs are missing. */
const canRemind = (r: EmployeeTax) =>
    NEEDS_ACTION.includes(r.proofStatus) && (r.tax.totalTax > 0 || r.extraTaxIfNoProof > 0);

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const TaxSummary: React.FC = () => {
    const today = useMemo(() => new Date(), []);
    const currentFyStart = fyStartYearOf(today);
    const fyOptions = [currentFyStart, currentFyStart - 1];

    const [fyStart, setFyStart] = useState(currentFyStart);
    const [selectedBUs, setSelectedBUs] = useState<string[]>([]); // empty = all business units
    const [buMenuOpen, setBuMenuOpen] = useState(false);
    const buMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!buMenuOpen) return;
        const onClick = (e: MouseEvent) => {
            if (buMenuRef.current && !buMenuRef.current.contains(e.target as Node)) setBuMenuOpen(false);
        };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, [buMenuOpen]);
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState<TabKey>('LIABILITY');
    const [proofFilter, setProofFilter] = useState<ProofStatus | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [panelEmpId, setPanelEmpId] = useState<string | null>(null);
    const [slabsByRegime, setSlabsByRegime] = useState<Partial<Record<TaxRegime, TaxSlab[]>>>({});
    const [proofWindow, setProofWindow] = useState<{ from: Date; to: Date } | null>(null);
    const [lastReminder, setLastReminder] = useState<Record<string, string>>({});
    const [toast, setToast] = useState<string | null>(null);

    const fyKey = `${fyStart}-${fyStart + 1}`;

    // Tax slabs from Tax Regime Configuration and the proof window from Income Tax Declaration Settings.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const [{ data: slabRows }, { data: configRows }] = await Promise.all([
                supabase.from('tax_configurations').select('regime, slab_from, slab_to, rate').eq('financial_year', fyKey),
                supabase.from('operational_config').select('config_key, config_value').like('config_key', `income_tax_settings:${fyKey}:%`),
            ]);
            if (cancelled) return;

            const next: Partial<Record<TaxRegime, TaxSlab[]>> = {};
            (['OLD', 'NEW'] as TaxRegime[]).forEach(regime => {
                const rows = (slabRows || []).filter((r: any) => String(r.regime).toUpperCase() === regime);
                if (rows.length > 0) next[regime] = slabsFromConfigRows(rows as any);
            });
            setSlabsByRegime(next);

            const cfg = (configRows || [])[0]?.config_value as any;
            const from = cfg?.proofDeadlineFrom ? new Date(cfg.proofDeadlineFrom) : new Date(fyStart + 1, 0, 1);
            const to = cfg?.proofDeadlineTo ? new Date(cfg.proofDeadlineTo) : new Date(fyStart + 1, 1, 28);
            setProofWindow({ from, to });
        })().catch(err => console.error('Error loading tax settings:', err));
        return () => { cancelled = true; };
    }, [fyKey, fyStart]);

    // Last reminder per employee, from the audit log.
    useEffect(() => {
        supabase.from('audit_logs').select('action, created_at').like('action', 'Tax declaration reminder sent%').order('created_at', { ascending: false }).limit(200)
            .then(({ data }) => {
                const map: Record<string, string> = {};
                (data || []).forEach((row: any) => {
                    const ids = String(row.action).match(/\[(.*)\]/)?.[1]?.split(',').map((s: string) => s.trim()) || [];
                    ids.forEach(id => { if (!map[id]) map[id] = formatDate(new Date(row.created_at)); });
                });
                setLastReminder(map);
            });
    }, []);

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(t);
    }, [toast]);

    const elapsed = elapsedMonthsOf(fyStart, today);
    // Before the proof window closes, tax is projected on declared amounts; after it, only on proofs.
    const useProofAmounts = proofWindow ? today > proofWindow.to : false;

    const rows: EmployeeTax[] = useMemo(() => DEMO_EMPLOYEES.map(emp => {
        const slabs = slabsByRegime[emp.regime];
        const payableMonths = emp.lastWorkingMonth !== undefined ? emp.lastWorkingMonth + 1 : 12;
        const doneMonths = Math.min(elapsed, payableMonths);
        const monthsLeft = payableMonths - doneMonths;
        const grossAnnual = emp.monthlyGross * payableMonths;

        const tax = computeAnnualTax({ grossAnnual, regime: emp.regime, deductions: toDeductions(emp.declarations, useProofAmounts ? 'proof' : 'declared'), slabs });
        const ideal = payableMonths > 0 ? tax.totalTax / payableMonths : 0;
        const pastMonthly = Math.round(ideal * emp.tdsFactor);
        const deducted = pastMonthly * doneMonths;
        const pending = Math.max(0, tax.totalTax - deducted);
        const excess = Math.max(0, deducted - tax.totalTax);
        const monthlyTds = monthsLeft > 0 ? Math.ceil(pending / monthsLeft) : 0;

        let status: LiabilityStatus = 'On track';
        if (tax.totalTax === 0 && deducted === 0) status = 'No tax';
        else if (excess > 0) status = 'Over-deducted';
        else if (deducted < ideal * doneMonths * 0.9 || (monthsLeft === 0 && pending > 0)) status = 'Under-deducted';

        const schedule: MonthRow[] = MONTHS.map((_, i) => ({
            label: monthLabel(fyStart, i),
            kind: i >= payableMonths ? 'Not payable' : i < doneMonths ? 'Deducted' : 'Projected',
            amount: i >= payableMonths ? 0 : i < doneMonths ? pastMonthly : monthlyTds,
        }));

        const declaredTotal = emp.declarations.reduce((s, d) => s + d.declared, 0);
        const proofTotal = emp.declarations.reduce((s, d) => s + d.proof, 0);
        let proofStatus: ProofStatus;
        if (emp.regime === 'NEW') proofStatus = 'Not Required';
        else if (declaredTotal === 0) proofStatus = 'Not Declared';
        else if (proofTotal === 0) proofStatus = 'Proof Pending';
        else if (proofTotal < declaredTotal) proofStatus = 'Partially Submitted';
        else proofStatus = 'Complete';

        const taxOnDeclared = computeAnnualTax({ grossAnnual, regime: emp.regime, deductions: toDeductions(emp.declarations, 'declared'), slabs }).totalTax;
        const taxOnProof = computeAnnualTax({ grossAnnual, regime: emp.regime, deductions: toDeductions(emp.declarations, 'proof'), slabs }).totalTax;

        return {
            emp, payableMonths, monthsLeft, tax, deducted, pending, excess, monthlyTds, status, schedule,
            declaredTotal, proofTotal, proofStatus, extraTaxIfNoProof: Math.max(0, taxOnProof - taxOnDeclared),
        };
    }), [slabsByRegime, elapsed, fyStart, useProofAmounts]);

    const businessUnits = useMemo(() => Array.from(new Set(DEMO_EMPLOYEES.map(e => e.businessUnit))), []);

    const filtered = rows.filter(r => {
        if (selectedBUs.length > 0 && !selectedBUs.includes(r.emp.businessUnit)) return false;
        const q = search.trim().toLowerCase();
        return !q || r.emp.name.toLowerCase().includes(q) || r.emp.id.toLowerCase().includes(q);
    });

    // Tab 2 lists every employee, including those with nil tax (old regime nil only due to declarations, or new regime).
    const proofRows = filtered.filter(r => !proofFilter || r.proofStatus === proofFilter);
    const proofCount = (s: ProofStatus) => filtered.filter(r => r.proofStatus === s).length;

    const totals = filtered.reduce((t, r) => ({
        tax: t.tax + r.tax.totalTax,
        deducted: t.deducted + r.deducted,
        pending: t.pending + r.pending,
        nextMonth: t.nextMonth + (r.monthsLeft > 0 ? r.monthlyTds : 0),
    }), { tax: 0, deducted: 0, pending: 0, nextMonth: 0 });
    const fyMonthsLeft = 12 - elapsed;

    const panelRow = rows.find(r => r.emp.id === panelEmpId) || null;

    const sendReminder = async (ids: string[]) => {
        const targets = rows.filter(r => ids.includes(r.emp.id) && canRemind(r));
        if (targets.length === 0) return;
        const stamp = formatDate(new Date());
        setLastReminder(prev => ({ ...prev, ...Object.fromEntries(targets.map(t => [t.emp.id, stamp])) }));
        setSelectedIds([]);
        setToast(`Reminder sent to ${targets.length} employee${targets.length > 1 ? 's' : ''}`);
        const { error } = await supabase.from('audit_logs').insert({
            id: crypto.randomUUID(),
            action: `Tax declaration reminder sent to ${targets.length} employee(s) for FY ${fyLabel(fyStart)} [${targets.map(t => t.emp.id).join(', ')}]`,
            user_name: 'HR Manager',
            severity: 'Low',
            timestamp_label: new Date().toLocaleString(),
        });
        if (error) console.error('Error saving reminder to audit log:', error);
    };

    const exportExcel = () => {
        const data = activeTab === 'LIABILITY'
            ? filtered.map(r => ({
                'Employee ID': r.emp.id, 'Employee Name': r.emp.name, 'Department': r.emp.department, 'Business Unit': r.emp.businessUnit,
                'Tax Regime': r.emp.regime === 'OLD' ? 'Old' : 'New', 'Taxable Income': r.tax.taxableIncome, 'Annual Tax': r.tax.totalTax,
                'TDS Deducted': r.deducted, 'Pending': r.pending, 'Excess Deducted': r.excess, 'Months Left': r.monthsLeft,
                'Monthly TDS': r.monthlyTds, 'Status': r.status,
            }))
            : proofRows.map(r => ({
                'Employee ID': r.emp.id, 'Employee Name': r.emp.name, 'Department': r.emp.department, 'Business Unit': r.emp.businessUnit,
                'Tax Regime': r.emp.regime === 'OLD' ? 'Old' : 'New', 'Annual Tax': r.tax.totalTax, 'Declared': r.declaredTotal,
                'Proof Submitted': r.proofTotal, 'Gap': Math.max(0, r.declaredTotal - r.proofTotal), 'Extra Tax if No Proof': r.extraTaxIfNoProof,
                'Status': r.proofStatus,
            }));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), activeTab === 'LIABILITY' ? 'TDS Liability' : 'Declaration & Proof');
        XLSX.writeFile(wb, `Tax_Summary_${activeTab === 'LIABILITY' ? 'TDS_Liability' : 'Declaration_Proof'}_FY_${fyLabel(fyStart)}.xlsx`);
    };

    const openProofTabFor = (id: string) => {
        setActiveTab('PROOF');
        setProofFilter(null);
        setPanelEmpId(id);
    };

    // -----------------------------------------------------------------------
    // Render helpers
    // -----------------------------------------------------------------------

    const StatCard = ({ label, value, sub, icon, tone }: { label: string; value: string; sub?: string; icon: React.ReactNode; tone: string }) => (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between gap-3">
            <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">{label}</p>
                <p className="text-xl font-black text-slate-800 mt-1 truncate">{value}</p>
                {sub && <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>}
            </div>
            <div className={`p-2 rounded-lg shrink-0 ${tone}`}>{icon}</div>
        </div>
    );

    const EmployeeCell = ({ r }: { r: EmployeeTax }) => (
        <div className="min-w-0">
            <p className="font-bold text-slate-700 truncate">{r.emp.name}</p>
            <p className="text-[11px] text-slate-400 font-medium">{r.emp.id} · {r.emp.department}</p>
        </div>
    );

    const RegimeChip = ({ regime }: { regime: TaxRegime }) => (
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${regime === 'OLD' ? 'bg-violet-50 text-violet-700 border-violet-100' : 'bg-indigo-50 text-indigo-700 border-indigo-100'}`}>
            {regime === 'OLD' ? 'Old' : 'New'}
        </span>
    );

    // status null = "All Employees" card (clears the card filter)
    const ProofCard = ({ status, icon, tone }: { status: ProofStatus | null; icon: React.ReactNode; tone: string }) => {
        const active = proofFilter === status;
        return (
            <button
                onClick={() => { setProofFilter(status === null || active ? null : status); setSelectedIds([]); }}
                className={`text-left bg-white p-4 rounded-xl border shadow-sm transition-all flex items-start justify-between gap-3 focus:outline-none ${active ? 'border-indigo-400 ring-2 ring-indigo-100' : 'border-slate-200 hover:border-indigo-200'}`}
            >
                <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">{status === null ? 'All Employees' : status === 'Not Required' ? 'New Regime' : status}</p>
                    <p className="text-xl font-black text-slate-800 mt-1">{status === null ? filtered.length : proofCount(status)}</p>
                    {status === 'Not Required' && <p className="text-[11px] text-slate-500 mt-0.5">Declaration not needed</p>}
                </div>
                <div className={`p-2 rounded-lg shrink-0 ${tone}`}>{icon}</div>
            </button>
        );
    };

    const selectableProofIds = proofRows.filter(canRemind).map(r => r.emp.id);

    return (
        <div className="flex flex-col h-full bg-slate-50">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-8 py-5 shrink-0">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-tr from-sky-400 via-purple-500 to-yellow-500 rounded-lg text-white shadow-sm">
                            <Calculator size={24} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Tax Summary</h1>
                            <p className="text-sm text-slate-500">Track employee tax liability, TDS and pending declarations or proofs</p>
                        </div>
                    </div>
                    <button
                        onClick={exportExcel}
                        className="flex items-center gap-2 px-5 py-2.5 bg-white border border-[#444CE7] text-[#444CE7] font-black text-xs uppercase tracking-widest rounded-lg hover:bg-indigo-50 transition-all"
                    >
                        <Download size={16} /> Export
                    </button>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 mt-5">
                    <select value={fyStart} onChange={e => { setFyStart(Number(e.target.value)); setPanelEmpId(null); }} className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100">
                        {fyOptions.map(y => <option key={y} value={y}>FY {fyLabel(y)}</option>)}
                    </select>
                    <div className="relative" ref={buMenuRef}>
                        <button
                            type="button"
                            onClick={() => setBuMenuOpen(o => !o)}
                            className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 bg-white hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-100 min-w-[190px] justify-between"
                        >
                            <span className="truncate max-w-[220px]">
                                {selectedBUs.length === 0 || selectedBUs.length === businessUnits.length
                                    ? 'All Business Units'
                                    : selectedBUs.length === 1 ? selectedBUs[0] : `${selectedBUs.length} Business Units`}
                            </span>
                            <ChevronDown size={16} className={`text-slate-500 transition-transform ${buMenuOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {buMenuOpen && (
                            <div className="absolute z-30 mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-2">
                                <label className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer text-sm font-semibold text-slate-700 border-b border-slate-100 mb-1">
                                    <input
                                        type="checkbox"
                                        checked={selectedBUs.length === 0 || selectedBUs.length === businessUnits.length}
                                        onChange={() => setSelectedBUs([])}
                                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    All Business Units
                                </label>
                                {businessUnits.map(b => (
                                    <label key={b} className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer text-sm text-slate-700">
                                        <input
                                            type="checkbox"
                                            checked={selectedBUs.includes(b)}
                                            onChange={() => setSelectedBUs(prev => {
                                                const next = prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b];
                                                return next.length === businessUnits.length ? [] : next;
                                            })}
                                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                        />
                                        {b}
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="relative flex-1 min-w-[220px] max-w-sm">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search by name or employee ID..."
                            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
                        />
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-6 mt-5 -mb-5 border-b border-transparent">
                    {([
                        { key: 'LIABILITY', label: 'TDS Liability' },
                        { key: 'PROOF', label: 'Declaration & Proof Status' },
                    ] as { key: TabKey; label: string }[]).map(t => (
                        <button
                            key={t.key}
                            onClick={() => { setActiveTab(t.key); setSelectedIds([]); }}
                            className={`pb-3 text-sm font-bold border-b-2 transition-colors focus:outline-none ${activeTab === t.key ? 'border-[#444CE7] text-[#444CE7]' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-5">
                {activeTab === 'LIABILITY' ? (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
                            <StatCard label="Total Tax Liability" value={inr(totals.tax)} sub={`FY ${fyLabel(fyStart)}`} icon={<Scale size={18} />} tone="bg-indigo-50 text-indigo-600" />
                            <StatCard label="TDS Deducted" value={inr(totals.deducted)} sub={`Till ${elapsed > 0 ? monthLabel(fyStart, elapsed - 1) : 'date'}`} icon={<Receipt size={18} />} tone="bg-emerald-50 text-emerald-600" />
                            <StatCard label="Pending TDS" value={inr(totals.pending)} sub="Yet to be deducted" icon={<Wallet size={18} />} tone="bg-amber-50 text-amber-600" />
                            <StatCard label="Months Remaining" value={String(fyMonthsLeft)} sub={fyMonthsLeft > 0 ? `${monthLabel(fyStart, elapsed)} to ${monthLabel(fyStart, 11)}` : 'Financial year closed'} icon={<CalendarClock size={18} />} tone="bg-sky-50 text-sky-600" />
                            <StatCard label="Next Month TDS" value={inr(totals.nextMonth)} sub={fyMonthsLeft > 0 ? monthLabel(fyStart, elapsed) : '-'} icon={<Calculator size={18} />} tone="bg-violet-50 text-violet-600" />
                        </div>

                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm whitespace-nowrap">
                                    <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 tracking-wider border-b border-slate-200">
                                        <tr>
                                            <th className="px-4 py-3">Employee</th>
                                            <th className="px-4 py-3">Tax Regime</th>
                                            <th className="px-4 py-3 text-right">Taxable Income</th>
                                            <th className="px-4 py-3 text-right">Annual Tax</th>
                                            <th className="px-4 py-3 text-right">TDS Deducted</th>
                                            <th className="px-4 py-3 text-right">Pending</th>
                                            <th className="px-4 py-3 text-center">Months Left</th>
                                            <th className="px-4 py-3 text-right">Monthly TDS</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filtered.map(r => (
                                            <tr key={r.emp.id} onClick={() => setPanelEmpId(r.emp.id)} className="hover:bg-slate-50 cursor-pointer transition-colors">
                                                <td className="px-4 py-3"><EmployeeCell r={r} /></td>
                                                <td className="px-4 py-3"><RegimeChip regime={r.emp.regime} /></td>
                                                <td className="px-4 py-3 text-right text-slate-600 font-medium">{inr(r.tax.taxableIncome)}</td>
                                                <td className="px-4 py-3 text-right font-bold text-slate-800">{inr(r.tax.totalTax)}</td>
                                                <td className="px-4 py-3 text-right text-emerald-700 font-semibold">{inr(r.deducted)}</td>
                                                <td className="px-4 py-3 text-right font-semibold">
                                                    {r.excess > 0
                                                        ? <span className="text-amber-700" title="Deducted more than the annual tax">+{inr(r.excess)} excess</span>
                                                        : <span className="text-slate-800">{inr(r.pending)}</span>}
                                                </td>
                                                <td className="px-4 py-3 text-center text-slate-600 font-medium">
                                                    {r.monthsLeft}{r.emp.lastWorkingMonth !== undefined && <span className="block text-[10px] text-rose-500 font-semibold">LWD {monthLabel(fyStart, r.emp.lastWorkingMonth)}</span>}
                                                </td>
                                                <td className="px-4 py-3 text-right font-bold text-indigo-700">{r.monthsLeft > 0 ? inr(r.monthlyTds) : '-'}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${LIABILITY_BADGE[r.status]}`}>{r.status}</span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {canRemind(r) && (
                                                            <button
                                                                onClick={e => { e.stopPropagation(); openProofTabFor(r.emp.id); }}
                                                                title={`${r.proofStatus}: view declaration & proof status`}
                                                                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
                                                            >
                                                                <FileWarning size={16} />
                                                            </button>
                                                        )}
                                                        <ChevronRight size={16} className="text-slate-300" />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {filtered.length === 0 && (
                                            <tr><td colSpan={10} className="px-4 py-12 text-center text-slate-400 italic">No employees match the filters.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
                            <ProofCard status={null} icon={<Users size={18} />} tone="bg-indigo-50 text-indigo-600" />
                            <ProofCard status="Not Declared" icon={<FileX2 size={18} />} tone="bg-rose-50 text-rose-600" />
                            <ProofCard status="Proof Pending" icon={<FileClock size={18} />} tone="bg-amber-50 text-amber-600" />
                            <ProofCard status="Partially Submitted" icon={<FileWarning size={18} />} tone="bg-sky-50 text-sky-600" />
                            <ProofCard status="Complete" icon={<FileCheck2 size={18} />} tone="bg-emerald-50 text-emerald-600" />
                            <ProofCard status="Not Required" icon={<ShieldCheck size={18} />} tone="bg-slate-100 text-slate-500" />
                        </div>

                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                                <p className="text-xs text-slate-500 font-medium">
                                    Showing {proofRows.length} employee{proofRows.length !== 1 ? 's' : ''}
                                </p>
                                {selectedIds.length > 0 && (
                                    <button
                                        onClick={() => sendReminder(selectedIds)}
                                        className="flex items-center gap-2 px-4 py-2 bg-[#444CE7] text-white rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-[#3538CD] transition-all"
                                    >
                                        <Bell size={14} /> Send Reminder ({selectedIds.length})
                                    </button>
                                )}
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm whitespace-nowrap">
                                    <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 tracking-wider border-b border-slate-200">
                                        <tr>
                                            <th className="px-4 py-3 w-10">
                                                <input
                                                    type="checkbox"
                                                    disabled={selectableProofIds.length === 0}
                                                    checked={selectableProofIds.length > 0 && selectableProofIds.every(id => selectedIds.includes(id))}
                                                    onChange={e => setSelectedIds(e.target.checked ? selectableProofIds : [])}
                                                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                                />
                                            </th>
                                            <th className="px-4 py-3">Employee</th>
                                            <th className="px-4 py-3">Tax Regime</th>
                                            <th className="px-4 py-3 text-right">Annual Tax</th>
                                            <th className="px-4 py-3 text-right">Declared</th>
                                            <th className="px-4 py-3 text-right">Proof Submitted</th>
                                            <th className="px-4 py-3 text-right">Gap</th>
                                            <th className="px-4 py-3 text-right" title="Additional tax if the pending proofs are not submitted">Extra Tax if No Proof</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3 text-center">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {proofRows.map(r => {
                                            const actionable = canRemind(r);
                                            return (
                                                <tr key={r.emp.id} onClick={() => setPanelEmpId(r.emp.id)} className={`cursor-pointer transition-colors ${selectedIds.includes(r.emp.id) ? 'bg-indigo-50/50' : 'hover:bg-slate-50'}`}>
                                                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                                                        <input
                                                            type="checkbox"
                                                            disabled={!actionable}
                                                            checked={selectedIds.includes(r.emp.id)}
                                                            onChange={e => setSelectedIds(prev => e.target.checked ? [...prev, r.emp.id] : prev.filter(id => id !== r.emp.id))}
                                                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-30"
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3"><EmployeeCell r={r} /></td>
                                                    <td className="px-4 py-3"><RegimeChip regime={r.emp.regime} /></td>
                                                    <td className="px-4 py-3 text-right font-bold text-slate-800">{inr(r.tax.totalTax)}</td>
                                                    <td className="px-4 py-3 text-right text-slate-600 font-medium">{r.declaredTotal > 0 ? inr(r.declaredTotal) : '-'}</td>
                                                    <td className="px-4 py-3 text-right text-slate-600 font-medium">{r.declaredTotal > 0 ? inr(r.proofTotal) : '-'}</td>
                                                    <td className="px-4 py-3 text-right font-semibold text-slate-700">{r.declaredTotal > r.proofTotal ? inr(r.declaredTotal - r.proofTotal) : '-'}</td>
                                                    <td className="px-4 py-3 text-right font-bold text-rose-600">{r.extraTaxIfNoProof > 0 ? inr(r.extraTaxIfNoProof) : '-'}</td>
                                                    <td className="px-4 py-3">
                                                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${PROOF_BADGE[r.proofStatus]}`}>
                                                            {r.proofStatus === 'Not Required' ? 'Not Required (New Regime)' : r.proofStatus}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                                                        {actionable ? (
                                                            <button
                                                                onClick={() => sendReminder([r.emp.id])}
                                                                title="Send reminder to this employee"
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wider hover:bg-indigo-100 transition-colors"
                                                            >
                                                                <Bell size={12} /> Remind
                                                            </button>
                                                        ) : <span className="text-slate-300">-</span>}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {proofRows.length === 0 && (
                                            <tr><td colSpan={10} className="px-4 py-12 text-center text-slate-400 italic">No employees in this list.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Employee side panel: TDS schedule + declaration & proof status */}
            {panelRow && (
                <div className="fixed inset-0 z-[150] flex justify-end">
                    <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setPanelEmpId(null)} />
                    <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-lg font-black text-slate-800">{panelRow.emp.name}</h2>
                                    <RegimeChip regime={panelRow.emp.regime} />
                                </div>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">{panelRow.emp.id} · {panelRow.emp.designation} · {panelRow.emp.department} · {panelRow.emp.businessUnit}</p>
                            </div>
                            <button onClick={() => setPanelEmpId(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                                <X size={18} className="text-slate-500" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            <div className="grid grid-cols-4 gap-3">
                                {[
                                    { label: 'Annual Tax', value: inr(panelRow.tax.totalTax), cls: 'text-slate-800' },
                                    { label: 'Deducted', value: inr(panelRow.deducted), cls: 'text-emerald-700' },
                                    { label: panelRow.excess > 0 ? 'Excess' : 'Pending', value: inr(panelRow.excess > 0 ? panelRow.excess : panelRow.pending), cls: panelRow.excess > 0 ? 'text-amber-700' : 'text-slate-800' },
                                    { label: 'Monthly TDS', value: panelRow.monthsLeft > 0 ? inr(panelRow.monthlyTds) : '-', cls: 'text-indigo-700' },
                                ].map(s => (
                                    <div key={s.label} className="p-3 rounded-xl border border-slate-200">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{s.label}</p>
                                        <p className={`text-base font-black mt-1 ${s.cls}`}>{s.value}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center gap-2">
                                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${LIABILITY_BADGE[panelRow.status]}`}>{panelRow.status}</span>
                                {panelRow.status === 'Under-deducted' && <span className="text-xs text-slate-500 flex items-center gap-1"><AlertTriangle size={12} className="text-rose-500" /> Less TDS deducted so far than expected; remaining months carry more.</span>}
                                {panelRow.status === 'Over-deducted' && <span className="text-xs text-slate-500 flex items-center gap-1"><AlertTriangle size={12} className="text-amber-500" /> More TDS deducted than the annual tax; no further TDS is due.</span>}
                                {panelRow.status === 'On track' && <span className="text-xs text-slate-500 flex items-center gap-1"><CheckCircle2 size={12} className="text-emerald-500" /> TDS is in line with the annual tax.</span>}
                            </div>

                            {/* Month-wise schedule */}
                            <div>
                                <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-2">Month-wise TDS · FY {fyLabel(fyStart)}</h3>
                                <div className="border border-slate-200 rounded-xl overflow-hidden">
                                    <table className="w-full text-sm">
                                        <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 tracking-wider">
                                            <tr><th className="px-4 py-2 text-left">Month</th><th className="px-4 py-2 text-left">Type</th><th className="px-4 py-2 text-right">TDS</th></tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {panelRow.schedule.map(m => (
                                                <tr key={m.label} className={m.kind === 'Not payable' ? 'text-slate-300' : ''}>
                                                    <td className="px-4 py-2 font-medium text-slate-700">{m.label}</td>
                                                    <td className="px-4 py-2">
                                                        <span className={`text-[10px] font-bold uppercase tracking-wider ${m.kind === 'Deducted' ? 'text-emerald-600' : m.kind === 'Projected' ? 'text-indigo-600' : 'text-slate-400'}`}>
                                                            {m.kind === 'Not payable' ? 'After last working day' : m.kind}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2 text-right font-semibold text-slate-700">{m.kind === 'Not payable' ? '-' : inr(m.amount)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Tax computation */}
                            <div>
                                <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-2">Tax Computation ({panelRow.emp.regime === 'OLD' ? 'Old' : 'New'} Regime)</h3>
                                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-sm">
                                    {[
                                        ['Projected Annual Gross', inr(panelRow.tax.grossAnnual)],
                                        ['Standard Deduction', `- ${inr(panelRow.tax.standardDeduction)}`],
                                        [`Deductions${panelRow.emp.regime === 'OLD' ? ' (Chapter VI-A, HRA, 24(b))' : ' (80CCD(2))'}${useProofAmounts ? ' · on proofs' : ' · on declared'}`, `- ${inr(panelRow.tax.deductions)}`],
                                        ['Taxable Income', inr(panelRow.tax.taxableIncome)],
                                        ['Tax on Slabs', inr(panelRow.tax.slabTax)],
                                        ['Rebate u/s 87A', `- ${inr(panelRow.tax.rebate)}`],
                                        ['Health & Education Cess (4%)', inr(panelRow.tax.cess)],
                                    ].map(([k, v]) => (
                                        <div key={k} className="flex justify-between px-4 py-2"><span className="text-slate-500">{k}</span><span className="font-semibold text-slate-700">{v}</span></div>
                                    ))}
                                    <div className="flex justify-between px-4 py-2.5 bg-slate-50 rounded-b-xl"><span className="font-bold text-slate-700">Total Annual Tax</span><span className="font-black text-slate-900">{inr(panelRow.tax.totalTax)}</span></div>
                                </div>
                            </div>

                            {/* Declarations & proofs */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider">Declarations & Proofs</h3>
                                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${PROOF_BADGE[panelRow.proofStatus]}`}>
                                        {panelRow.proofStatus === 'Not Required' ? 'Not Required (New Regime)' : panelRow.proofStatus}
                                    </span>
                                </div>
                                {panelRow.emp.declarations.length === 0 ? (
                                    <div className="border border-dashed border-slate-200 rounded-xl px-4 py-6 text-center text-sm text-slate-500">
                                        {panelRow.emp.regime === 'NEW'
                                            ? 'New regime: investment declaration is not needed (only employer NPS 80CCD(2) is allowed).'
                                            : 'No investments declared yet. Tax is being calculated without any deductions.'}
                                    </div>
                                ) : (
                                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                                        <table className="w-full text-sm">
                                            <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 tracking-wider">
                                                <tr><th className="px-4 py-2 text-left">Investment</th><th className="px-4 py-2 text-right">Declared</th><th className="px-4 py-2 text-right">Proof</th></tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {panelRow.emp.declarations.map((d, i) => (
                                                    <tr key={i}>
                                                        <td className="px-4 py-2">
                                                            <p className="font-medium text-slate-700">{d.title}</p>
                                                            <p className="text-[10px] text-slate-400 font-bold uppercase">{d.section}</p>
                                                        </td>
                                                        <td className="px-4 py-2 text-right font-semibold text-slate-700">{inr(d.declared)}</td>
                                                        <td className={`px-4 py-2 text-right font-semibold ${d.proof >= d.declared ? 'text-emerald-600' : d.proof > 0 ? 'text-sky-600' : 'text-amber-600'}`}>
                                                            {d.proof > 0 ? inr(d.proof) : 'Pending'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                                {panelRow.extraTaxIfNoProof > 0 && (
                                    <p className="text-xs text-rose-600 font-semibold mt-2">If pending proofs are not submitted, tax goes up by {inr(panelRow.extraTaxIfNoProof)}.</p>
                                )}
                            </div>
                        </div>

                        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
                            <span className="text-xs text-slate-400">{lastReminder[panelRow.emp.id] ? `Last reminder: ${lastReminder[panelRow.emp.id]}` : ''}</span>
                            <div className="flex gap-3">
                                {canRemind(panelRow) && (
                                    <button onClick={() => sendReminder([panelRow.emp.id])} className="flex items-center gap-2 px-4 py-2 bg-[#444CE7] text-white rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-[#3538CD] transition-all">
                                        <Bell size={14} /> Send Reminder
                                    </button>
                                )}
                                <button onClick={() => setPanelEmpId(null)} className="px-5 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50">Close</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <div className="fixed bottom-6 right-6 z-[200] flex items-center gap-2 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-2xl text-sm font-medium animate-in fade-in slide-in-from-bottom-2">
                    <CheckCircle2 size={16} className="text-emerald-400" /> {toast}
                </div>
            )}
        </div>
    );
};

export default TaxSummary;
