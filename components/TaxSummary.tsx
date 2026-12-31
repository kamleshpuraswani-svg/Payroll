import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
    Calculator, Search, Download, X, Bell, FileWarning, CheckCircle2, AlertTriangle,
    ChevronRight, ChevronDown, Users, Wallet, CalendarClock, Receipt, FileCheck2, FileX2, FileClock, Scale, ShieldCheck, Home, Sigma, Plus, Calendar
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
    actualDeducted?: number;    // actual FY TDS deducted from payslips / employee_tds_history
    lastWorkingMonth?: number;  // 0 = April ... 11 = March (employees on notice period)
    declarations: DeclarationLine[];
}

const parseCtcAnnual = (val: unknown): number => {
    if (typeof val === 'number' && !Number.isNaN(val)) return val;
    const raw = String(val || '').replace(/[₹,\s]/g, '').toUpperCase();
    if (!raw) return 0;
    if (raw.endsWith('L') || raw.includes('LAKH')) {
        const num = parseFloat(raw.replace(/LAKHS?|L/g, ''));
        return Number.isNaN(num) ? 0 : Math.round(num * 100000);
    }
    const num = parseFloat(raw);
    return Number.isNaN(num) ? 0 : Math.round(num);
};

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
    'On track': 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]',
    'Under-deducted': 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
    'Over-deducted': 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]',
    'No tax': 'bg-[#F9FAFB] text-[#475467] border-[#EAECF0]',
};

const PROOF_BADGE: Record<ProofStatus, string> = {
    'Not Declared': 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
    'Proof Pending': 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]',
    'Partially Submitted': 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]',
    'Complete': 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]',
    'Not Required': 'bg-[#F9FAFB] text-[#475467] border-[#EAECF0]',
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
    const [buSearchQuery, setBuSearchQuery] = useState('');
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

    // Staging Lookup Filter states
    const LOOKUP_FIELDS = [
        { name: 'Employee Name', icon: Users },
        { name: 'Department', icon: Scale },
        { name: 'Tax Regime', icon: ShieldCheck },
        { name: 'Liability Status', icon: Calculator },
        { name: 'Proof Status', icon: FileCheck2 },
    ];
    const [completedFilters, setCompletedFilters] = useState<{ id: string; field: string; operator: string; values: string[] }[]>([]);
    const [currentField, setCurrentField] = useState<string | null>(null);
    const [currentOperator, setCurrentOperator] = useState<string | null>(null);
    const [tempValues, setTempValues] = useState<string[]>([]);
    const [tempContainsText, setTempContainsText] = useState('');
    const [valSearchQuery, setValSearchQuery] = useState('');
    const [lookupDropdownOpen, setLookupDropdownOpen] = useState(false);
    const lookupDropdownRef = useRef<HTMLDivElement>(null);
    const lookupInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const onOutside = (e: MouseEvent) => {
            if (lookupDropdownRef.current && !lookupDropdownRef.current.contains(e.target as Node)) {
                setLookupDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', onOutside);
        return () => document.removeEventListener('mousedown', onOutside);
    }, []);
    const [activeTab, setActiveTab] = useState<TabKey>('LIABILITY');
    const [proofFilter, setProofFilter] = useState<ProofStatus | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [panelEmpId, setPanelEmpId] = useState<string | null>(null);
    const [slabsByRegime, setSlabsByRegime] = useState<Partial<Record<TaxRegime, TaxSlab[]>>>({});
    const [dbSummaryEmployees, setDbSummaryEmployees] = useState<SummaryEmployee[] | null>(null);
    const [proofWindow, setProofWindow] = useState<{ from: Date; to: Date } | null>(null);
    const [lastReminder, setLastReminder] = useState<Record<string, string>>({});
    const [toast, setToast] = useState<string | null>(null);

    const fyKey = `${fyStart}-${fyStart + 1}`;

    // Tax slabs, employees, tax declarations, payslips/TDS history, and proof window from Supabase.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const [
                { data: slabRows },
                { data: configRows },
                { data: empRows },
                { data: declRows },
                { data: payslipRows },
                { data: tdsHistRows },
                { data: reminderCfg },
            ] = await Promise.all([
                supabase.from('tax_configurations').select('regime, slab_from, slab_to, rate').eq('financial_year', fyKey),
                supabase.from('operational_config').select('config_key, config_value').like('config_key', `income_tax_settings:${fyKey}:%`),
                supabase.from('employees').select('id, eid, name, department, business_unit, designation, ctc, annual_gross, tax_regime, status'),
                supabase.from('tax_declarations').select('employee_id, type, amount, approved_amount, status, regime, financial_year, breakdown, declaration_data'),
                supabase.from('payslips').select('employee_id, month, year, deductions, tax_donut'),
                supabase.from('employee_tds_history').select('employee_id, month, financial_year, tds_amount'),
                supabase.from('operational_config').select('config_value').eq('config_key', `tax_summary_reminders:${fyKey}`).maybeSingle(),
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

            if (reminderCfg?.config_value && typeof reminderCfg.config_value === 'object') {
                setLastReminder(prev => ({ ...prev, ...(reminderCfg.config_value as Record<string, string>) }));
            }

            if (Array.isArray(empRows) && empRows.length > 0) {
                const mapped: SummaryEmployee[] = empRows
                    .filter((e: any) => String(e.status || '').toLowerCase() !== 'relieved')
                    .map((e: any) => {
                        const empId = String(e.eid || e.id);
                        const empDecls = (declRows || []).filter((d: any) => {
                            const matchesEmp = String(d.employee_id) === String(e.id) || String(d.employee_id) === String(e.eid);
                            const matchesFy = !d.financial_year || String(d.financial_year).includes(String(fyStart));
                            return matchesEmp && matchesFy;
                        });

                        const declLines: DeclarationLine[] = [];
                        empDecls.forEach((d: any) => {
                            const extra = d.declaration_data || {};
                            const hasProofs = Array.isArray(extra.proofs) && extra.proofs.length > 0;
                            const isApproved = d.status === 'Approved';
                            const isPartial = d.status === 'Partially Approved';
                            const bd = Array.isArray(d.breakdown) && d.breakdown.length > 0
                                ? d.breakdown
                                : (Array.isArray(extra.breakdown) ? extra.breakdown : null);

                            if (bd && bd.length > 0) {
                                bd.forEach((item: any) => {
                                    const dec = Number(item.amount || item.declared || 0);
                                    if (dec <= 0) return;
                                    const prf = isApproved ? dec : isPartial ? Number(item.approvedAmount || d.approved_amount || 0) : (hasProofs ? dec : 0);
                                    declLines.push({
                                        section: String(item.section || d.type || '80C').split(/[–\-\s]/)[0] || '80C',
                                        title: String(item.item || item.title || d.type || 'Declaration'),
                                        declared: dec,
                                        proof: Math.min(dec, prf),
                                    });
                                });
                            } else if (Number(d.amount || 0) > 0) {
                                const dec = Number(d.amount);
                                const prf = isApproved ? dec : isPartial ? Number(d.approved_amount || 0) : (hasProofs ? dec : 0);
                                declLines.push({
                                    section: String(d.type || '80C').split(/[–\-\s]/)[0] || '80C',
                                    title: String(extra.type_label || d.type || 'Investment Declaration'),
                                    declared: dec,
                                    proof: Math.min(dec, prf),
                                });
                            }
                        });

                        const declRegime = empDecls.find((d: any) => d.regime)?.regime;
                        const regimeRaw = String(declRegime || e.tax_regime || '').toUpperCase();
                        const regime: TaxRegime = regimeRaw.includes('OLD') ? 'OLD' : 'NEW';
                        const annualCtc = parseCtcAnnual(e.annual_gross) || parseCtcAnnual(e.ctc);
                        const monthlyGross = Math.round(annualCtc / 12);

                        // Aggregate real deducted TDS from payslips & employee_tds_history for this FY
                        const matchingSlips = (payslipRows || []).filter((p: any) => {
                            const matchesEmp = String(p.employee_id) === String(e.id) || String(p.employee_id) === String(e.eid);
                            const y = Number(p.year || 0);
                            const m = Number(p.month || 0);
                            const inFy = (y === fyStart && m >= 4) || (y === fyStart + 1 && m <= 3);
                            return matchesEmp && inFy;
                        });
                        const slipTds = matchingSlips.reduce((sum: number, p: any) => {
                            const deds = Array.isArray(p.deductions) ? p.deductions : [];
                            const tdsItem = deds.find((x: any) => /tds|income\s*tax|^tax$/i.test(String(x?.name || '')));
                            const donutTds = Array.isArray(p.tax_donut)
                                ? Number((p.tax_donut.find((x: any) => /tds|income\s*tax|^tax$/i.test(String(x?.name || x?.label || ''))) || {}).value || 0)
                                : Number(p.tax_donut?.tds || 0);
                            return sum + (tdsItem ? Number(tdsItem.amount || 0) : donutTds);
                        }, 0);

                        const matchingHist = (tdsHistRows || []).filter((h: any) => {
                            const matchesEmp = String(h.employee_id) === String(e.id) || String(h.employee_id) === String(e.eid);
                            const matchesFy = !h.financial_year || String(h.financial_year).includes(String(fyStart));
                            return matchesEmp && matchesFy;
                        });
                        const histTds = matchingHist.reduce((sum: number, h: any) => sum + Number(h.tds_amount || 0), 0);
                        const hasActualTds = matchingSlips.length > 0 || matchingHist.length > 0;

                        return {
                            id: empId,
                            name: String(e.name || empId),
                            department: String(e.department || 'General'),
                            businessUnit: String(e.business_unit || 'Mindinventory'),
                            designation: String(e.designation || 'Employee'),
                            regime,
                            monthlyGross,
                            tdsFactor: 1,
                            actualDeducted: hasActualTds ? Math.round(slipTds || histTds) : undefined,
                            declarations: declLines,
                        };
                    });
                setDbSummaryEmployees(mapped.length > 0 ? mapped : null);
            }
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
                setLastReminder(prev => ({ ...map, ...prev }));
            });
    }, []);

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(t);
    }, [toast]);

    const sourceEmployees = useMemo(() => dbSummaryEmployees || DEMO_EMPLOYEES, [dbSummaryEmployees]);
    const elapsed = elapsedMonthsOf(fyStart, today);
    // Before the proof window closes, tax is projected on declared amounts; after it, only on proofs.
    const useProofAmounts = proofWindow ? today > proofWindow.to : false;

    const rows: EmployeeTax[] = useMemo(() => sourceEmployees.map(emp => {
        const slabs = slabsByRegime[emp.regime];
        const payableMonths = emp.lastWorkingMonth !== undefined ? emp.lastWorkingMonth + 1 : 12;
        const doneMonths = Math.min(elapsed, payableMonths);
        const monthsLeft = payableMonths - doneMonths;
        const grossAnnual = emp.monthlyGross * payableMonths;

        const tax = computeAnnualTax({ grossAnnual, regime: emp.regime, deductions: toDeductions(emp.declarations, useProofAmounts ? 'proof' : 'declared'), slabs });
        const ideal = payableMonths > 0 ? tax.totalTax / payableMonths : 0;
        const pastMonthly = Math.round(ideal * emp.tdsFactor);
        const deducted = emp.actualDeducted !== undefined ? emp.actualDeducted : pastMonthly * doneMonths;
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
    }), [sourceEmployees, slabsByRegime, elapsed, fyStart, useProofAmounts]);

    const businessUnits = useMemo(() => Array.from(new Set(sourceEmployees.map(e => e.businessUnit).filter(Boolean))), [sourceEmployees]);

    const getLookupOptionsForField = (field: string): string[] => {
        if (field === 'Employee Name') return Array.from(new Set(rows.map(r => r.emp.name))).sort();
        if (field === 'Department') return Array.from(new Set(rows.map(r => r.emp.department))).sort();
        if (field === 'Tax Regime') return ['Old Regime', 'New Regime'];
        if (field === 'Liability Status') return ['On track', 'Under-deducted', 'Over-deducted', 'No tax'];
        if (field === 'Proof Status') return ['Not Declared', 'Proof Pending', 'Partially Submitted', 'Complete', 'Not Required'];
        return [];
    };

    const applyLookupFilter = () => {
        if (!currentField || !currentOperator) return;
        const vals = currentOperator === 'Contains' ? [tempContainsText.trim()] : tempValues;
        if (vals.length === 0 || !vals[0]) return;
        setCompletedFilters(prev => [...prev, { id: String(Date.now()), field: currentField, operator: currentOperator, values: vals }]);
        setCurrentField(null);
        setCurrentOperator(null);
        setTempValues([]);
        setTempContainsText('');
        setValSearchQuery('');
        setLookupDropdownOpen(false);
    };

    const clearAllLookupFilters = () => {
        setCompletedFilters([]);
        setCurrentField(null);
        setCurrentOperator(null);
        setTempValues([]);
        setTempContainsText('');
        setValSearchQuery('');
        setSearch('');
        setLookupDropdownOpen(false);
    };

    const filtered = rows.filter(r => {
        if (selectedBUs.length > 0 && !selectedBUs.includes(r.emp.businessUnit)) return false;
        const q = search.trim().toLowerCase();
        if (q && !r.emp.name.toLowerCase().includes(q) && !r.emp.id.toLowerCase().includes(q) && !r.emp.department.toLowerCase().includes(q)) return false;

        for (const f of completedFilters) {
            let val = '';
            if (f.field === 'Employee Name') val = r.emp.name;
            else if (f.field === 'Department') val = r.emp.department;
            else if (f.field === 'Tax Regime') val = r.emp.regime === 'OLD' ? 'Old Regime' : 'New Regime';
            else if (f.field === 'Liability Status') val = r.status;
            else if (f.field === 'Proof Status') val = r.proofStatus;

            const isMatch = f.operator === 'Contains'
                ? val.toLowerCase().includes((f.values[0] || '').toLowerCase())
                : f.values.some(v => v.toLowerCase() === val.toLowerCase());

            if (f.operator === 'Is' || f.operator === 'Contains') {
                if (!isMatch) return false;
            } else {
                if (isMatch) return false;
            }
        }
        return true;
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
        const nextReminders = { ...lastReminder, ...Object.fromEntries(targets.map(t => [t.emp.id, stamp])) };
        setLastReminder(nextReminders);
        setSelectedIds([]);
        setToast(`Reminder sent to ${targets.length} employee${targets.length > 1 ? 's' : ''}`);
        const [{ error }, { error: cfgErr }] = await Promise.all([
            supabase.from('audit_logs').insert({
                id: crypto.randomUUID(),
                action: `Tax declaration reminder sent to ${targets.length} employee(s) for FY ${fyLabel(fyStart)} [${targets.map(t => t.emp.id).join(', ')}]`,
                user_name: 'HR Manager',
                severity: 'Low',
                timestamp_label: new Date().toLocaleString(),
            }),
            supabase.from('operational_config').upsert({
                config_key: `tax_summary_reminders:${fyKey}`,
                config_value: nextReminders,
                updated_at: new Date().toISOString(),
            }, { onConflict: 'config_key' }),
        ]);
        if (error) console.error('Error saving reminder to audit log:', error);
        if (cfgErr) console.error('Error saving reminder config:', cfgErr);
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
        <div className="bg-white p-5 rounded-xl border border-[#EAECF0] shadow-2xs flex items-start justify-between gap-3">
            <div className="min-w-0">
                <p className="text-[12.5px] font-medium text-[#475467]">{label}</p>
                <p className="text-2xl font-semibold text-[#101828] mt-1.5 truncate tabular-nums">{value}</p>
                {sub && <p className="text-[11.5px] text-[#667085] mt-1">{sub}</p>}
            </div>
            <div className={`p-2 rounded-lg shrink-0 ${tone}`}>{icon}</div>
        </div>
    );

    const EmployeeCell = ({ r }: { r: EmployeeTax }) => (
        <div className="min-w-0">
            <p className="font-medium text-[#101828] truncate">{r.emp.name}</p>
            <p className="text-[12px] text-[#667085]">{r.emp.id} · {r.emp.department}</p>
        </div>
    );

    const RegimeChip = ({ regime }: { regime: TaxRegime }) => (
        <span className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border ${regime === 'OLD' ? 'bg-[#F9FAFB] text-[#344054] border-[#EAECF0]' : 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]'}`}>
            {regime === 'OLD' ? 'Old Regime' : 'New Regime'}
        </span>
    );

    // status null = "All Employees" card (clears the card filter)
    const ProofCard = ({ status, icon, tone }: { status: ProofStatus | null; icon: React.ReactNode; tone: string }) => {
        const active = proofFilter === status;
        return (
            <button
                onClick={() => { setProofFilter(status === null || active ? null : status); setSelectedIds([]); }}
                className={`text-left p-4 rounded-xl border shadow-2xs transition-all flex items-start justify-between gap-3 focus:outline-none cursor-pointer ${
                    active ? 'border-[#8098F9] bg-[#F5F8FF]' : 'bg-white border-[#EAECF0] hover:border-[#C7D7FE]'
                }`}
            >
                <div>
                    <p className="text-[12px] font-medium text-[#475467]">{status === null ? 'All Employees' : status === 'Not Required' ? 'New Regime' : status}</p>
                    <p className="text-2xl font-semibold text-[#101828] mt-1 tabular-nums">{status === null ? filtered.length : proofCount(status)}</p>
                    {status === 'Not Required' && <p className="text-[11px] text-[#667085] mt-0.5">Declaration not needed</p>}
                </div>
                <div className={`p-2 rounded-lg shrink-0 ${tone}`}>{icon}</div>
            </button>
        );
    };

    const selectableProofIds = proofRows.filter(canRemind).map(r => r.emp.id);

    return (
        <div className="flex flex-col h-full bg-[#F2F4F7]">
            {/* Staging Breadcrumb Bar */}
            <div className="bg-white border-b border-[#EAECF0] px-6 py-2 flex items-center gap-2 text-xs shrink-0">
                <Home size={14} className="text-[#667085]" />
                <ChevronRight size={13} className="text-[#D0D5DD]" />
                <span className="text-[#667085] font-medium">Tax Declarations</span>
                <ChevronRight size={13} className="text-[#D0D5DD]" />
                <span className="font-semibold text-[#3538CD]">Tax Summary</span>
            </div>

            {/* Staging Page Subheader & Top Filters (FY, Business Unit, Lookup Filter) */}
            <div className="bg-white border-b border-[#EAECF0] px-6 py-4 space-y-4 shrink-0">
                <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                        <h1 className="text-[19px] font-semibold text-[#101828]">Tax Summary</h1>
                        <p className="text-[12.5px] text-[#667085] mt-0.5">Track employee tax liability, TDS and pending declarations or proofs</p>
                    </div>

                    {/* Right Side Staging Filters: FY Filter + Select Business Unit + Export */}
                    <div className="flex flex-wrap items-center gap-2.5">
                        {/* Staging FY Dropdown */}
                        <div className="relative flex items-center">
                            <Calendar size={14} className="absolute left-3 text-[#667085] pointer-events-none" />
                            <select
                                value={fyStart}
                                onChange={e => { setFyStart(Number(e.target.value)); setPanelEmpId(null); }}
                                className="h-9 pl-8 pr-8 border border-[#D1D5DD] hover:border-[#98A2B3] rounded-md text-[13px] font-medium text-[#101828] bg-white appearance-none focus:outline-none focus:border-[#444CE7] cursor-pointer"
                            >
                                {fyOptions.map(y => <option key={y} value={y}>FY {fyLabel(y)}</option>)}
                            </select>
                            <ChevronDown size={14} className="absolute right-2.5 text-[#667085] pointer-events-none" />
                        </div>

                        {/* Exact Staging Select Business Unit Multiselect */}
                        <div className="relative" ref={buMenuRef}>
                            <button
                                type="button"
                                onClick={() => setBuMenuOpen(o => !o)}
                                className={`w-[215px] min-h-9 px-2 py-1 bg-white border rounded-md text-[13px] flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
                                    buMenuOpen ? 'border-[#A4BCFD] ring-4 ring-purple-100/80' : 'border-[#D1D5DD] hover:border-[#98A2B3]'
                                }`}
                            >
                                <div className="flex items-center gap-1 flex-wrap flex-1 min-w-0">
                                    {selectedBUs.length === 0 ? (
                                        <span className="text-[#847F80] pl-1">Select Business Unit</span>
                                    ) : (
                                        selectedBUs.slice(0, 1).map(bu => (
                                            <span key={bu} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-[#E4E7EC] text-[#4B5563] text-xs max-w-[125px] truncate">
                                                <span className="truncate">{bu}</span>
                                                <span
                                                    role="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedBUs(prev => prev.filter(x => x !== bu));
                                                    }}
                                                    className="text-[#667085] hover:text-[#101828]"
                                                >
                                                    <X size={11} />
                                                </span>
                                            </span>
                                        ))
                                    )}
                                    {selectedBUs.length > 1 && (
                                        <span className="text-xs text-[#475467] font-medium">+{selectedBUs.length - 1}</span>
                                    )}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    {selectedBUs.length > 0 && (
                                        <span
                                            role="button"
                                            onClick={(e) => { e.stopPropagation(); setSelectedBUs([]); }}
                                            className="text-[#667085] hover:text-[#101828]"
                                        >
                                            <X size={13} />
                                        </span>
                                    )}
                                    <ChevronDown size={15} className={`transition-transform duration-200 ${buMenuOpen ? 'rotate-180 text-[#444CE7]' : 'text-[#667085]'}`} />
                                </div>
                            </button>

                            {buMenuOpen && (
                                <div className="absolute right-0 top-full mt-1 w-[240px] bg-white rounded border border-[#EAECF0] shadow-lg z-40 overflow-hidden">
                                    <div className="h-[54px] bg-[#F9FAFB] px-3 flex items-center border-b border-[#EAECF0]">
                                        <div className="relative w-full">
                                            <input
                                                type="text"
                                                value={buSearchQuery}
                                                onChange={e => setBuSearchQuery(e.target.value)}
                                                placeholder="Search..."
                                                className="w-full h-8 pl-2.5 pr-8 bg-white border border-[#A4BCFD] rounded-md text-xs text-[#101828] focus:outline-none"
                                            />
                                            <Search size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" />
                                        </div>
                                    </div>
                                    <div className="max-h-[220px] overflow-y-auto py-1">
                                        {businessUnits
                                            .filter(b => b.toLowerCase().includes(buSearchQuery.toLowerCase()))
                                            .map(b => {
                                                const checked = selectedBUs.includes(b);
                                                return (
                                                    <label
                                                        key={b}
                                                        className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer text-[13px] transition-colors ${
                                                            checked ? 'bg-[#EEF4FF] text-[#101828]' : 'text-[#344054] hover:bg-[#F9FAFB]'
                                                        }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={() => setSelectedBUs(prev => prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b])}
                                                            className="w-4 h-4 rounded border-[#D0D5DD] accent-[#444CE7] cursor-pointer"
                                                        />
                                                        <span className="truncate">{b}</span>
                                                    </label>
                                                );
                                            })}
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            onClick={exportExcel}
                            className="h-9 flex items-center gap-2 px-4 bg-[#444CE7] hover:bg-[#3538CD] text-white font-medium text-[13px] rounded-lg transition-colors cursor-pointer shadow-2xs"
                        >
                            <Download size={14} /> Export
                        </button>
                    </div>
                </div>

                {/* Staging Lookup Filter Bar */}
                <div className="flex items-center gap-2 relative">
                    <button
                        type="button"
                        onClick={() => { setLookupDropdownOpen(true); lookupInputRef.current?.focus(); }}
                        className="h-9 px-2.5 border border-[#D0D5DD] rounded-lg bg-white hover:bg-[#F9FAFB] text-[#475467] flex items-center gap-1 text-xs shrink-0 cursor-pointer"
                        title="Look-up Filter"
                    >
                        <Sigma size={14} />
                        <ChevronDown size={13} />
                    </button>

                    <div className="relative flex-1" ref={lookupDropdownRef}>
                        <div
                            onClick={() => { setLookupDropdownOpen(true); lookupInputRef.current?.focus(); }}
                            className="w-full flex flex-wrap items-center gap-2 px-3 py-1 bg-white border border-[#D0D5DD] rounded-lg text-[13px] min-h-[38px] focus-within:border-[#444CE7] transition-all cursor-text pr-9"
                        >
                            {completedFilters.length === 0 && !currentField && (
                                <Search size={14} className="text-[#98A2B3] shrink-0" />
                            )}

                            {completedFilters.map(filter => (
                                <div key={filter.id} className="inline-flex items-center gap-1 bg-[#F9FAFB] border border-[#EAECF0] rounded-md px-2 py-0.5 text-[12px] text-[#344054]">
                                    <span className="font-medium">{filter.field}</span>
                                    <span className="px-1 text-[#667085] bg-white border border-[#EAECF0] rounded text-[11px]">{filter.operator}</span>
                                    <span className="font-semibold text-[#101828] max-w-[140px] truncate">{filter.values.join(', ')}</span>
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setCompletedFilters(prev => prev.filter(x => x.id !== filter.id)); }}
                                        className="ml-0.5 text-[#98A2B3] hover:text-[#101828] cursor-pointer"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}

                            {completedFilters.length > 0 && !currentField && (
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setLookupDropdownOpen(true); }}
                                    className="w-5 h-5 rounded border border-[#D0D5DD] bg-[#F9FAFB] hover:bg-[#EEF4FF] text-[#475467] flex items-center justify-center text-xs cursor-pointer"
                                    title="Add filter"
                                >
                                    <Plus size={12} />
                                </button>
                            )}

                            {currentField && (
                                <div className="inline-flex items-center gap-1 bg-[#EEF4FF] border border-[#C7D7FE] rounded-md px-2 py-0.5 text-[12px] font-medium text-[#3538CD]">
                                    <span>{currentField}</span>
                                </div>
                            )}
                            {currentOperator && (
                                <div className="inline-flex items-center bg-[#F9FAFB] border border-[#EAECF0] rounded-md px-2 py-0.5 text-[12px] font-medium text-[#344054]">
                                    <span>{currentOperator}</span>
                                </div>
                            )}

                            <input
                                ref={lookupInputRef}
                                type="text"
                                value={currentField && currentOperator ? valSearchQuery : search}
                                onChange={(e) => {
                                    if (currentField && currentOperator) {
                                        setValSearchQuery(e.target.value);
                                    } else {
                                        setSearch(e.target.value);
                                        setLookupDropdownOpen(false);
                                    }
                                }}
                                placeholder={
                                    completedFilters.length === 0 && !currentField
                                        ? 'Filter Results...'
                                        : currentField && currentOperator
                                        ? 'Select...'
                                        : ''
                                }
                                className="flex-1 min-w-[80px] bg-transparent border-none outline-none text-[#101828] text-[13px] py-0.5 placeholder-[#98A2B3]"
                            />

                            {(completedFilters.length > 0 || currentField || search) && (
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); clearAllLookupFilters(); }}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#98A2B3] hover:text-[#101828] cursor-pointer"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        {lookupDropdownOpen && (
                            <div className="absolute top-full left-0 mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-[#EAECF0] z-50 py-1.5">
                                {!currentField && (
                                    <div className="py-1">
                                        <div className="px-3 py-1 text-[11px] font-medium text-[#667085] uppercase tracking-wider">Select Field</div>
                                        {LOOKUP_FIELDS.map(f => (
                                            <button
                                                key={f.name}
                                                type="button"
                                                onClick={() => { setCurrentField(f.name); setCurrentOperator(null); setTempValues([]); setValSearchQuery(''); }}
                                                className="w-full text-left px-3 py-2 text-[13px] text-[#344054] hover:bg-[#F9FAFB] flex items-center gap-2.5 cursor-pointer"
                                            >
                                                <f.icon size={14} className="text-[#667085]" />
                                                <span>{f.name}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {currentField && !currentOperator && (
                                    <div className="py-1">
                                        <div className="px-3 py-1 text-[11px] font-medium text-[#667085] uppercase tracking-wider">Select Condition</div>
                                        {(currentField === 'Employee Name' ? ['Is', 'Contains'] : ['Is', 'Is not']).map(op => (
                                            <button
                                                key={op}
                                                type="button"
                                                onClick={() => { setCurrentOperator(op); setTempValues([]); setValSearchQuery(''); }}
                                                className="w-full text-left px-3 py-2 text-[13px] text-[#344054] hover:bg-[#F9FAFB] flex items-center gap-2.5 cursor-pointer"
                                            >
                                                <span className="w-4 text-center font-mono text-xs text-[#667085]">{op === 'Is' ? '=' : op === 'Contains' ? '⊃' : '!='}</span>
                                                <span>{op}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {currentField && currentOperator && (
                                    <div className="flex flex-col max-h-[290px]">
                                        <div className="px-3 py-1.5 text-[11px] font-medium text-[#667085] uppercase tracking-wider border-b border-[#EAECF0]">
                                            {currentField}
                                        </div>
                                        {currentOperator === 'Contains' ? (
                                            <div className="p-3">
                                                <input
                                                    type="text"
                                                    placeholder="Type employee name..."
                                                    value={tempContainsText}
                                                    onChange={e => setTempContainsText(e.target.value)}
                                                    className="w-full px-2.5 py-1.5 bg-[#F9FAFB] border border-[#D0D5DD] rounded-lg text-xs focus:outline-none focus:border-[#444CE7]"
                                                    autoFocus
                                                />
                                            </div>
                                        ) : (
                                            <>
                                                <div className="p-2 border-b border-[#F2F4F7]">
                                                    <input
                                                        type="text"
                                                        placeholder="Search values..."
                                                        value={valSearchQuery}
                                                        onChange={e => setValSearchQuery(e.target.value)}
                                                        className="w-full px-2.5 py-1.5 bg-[#F9FAFB] border border-[#D0D5DD] rounded-lg text-xs focus:outline-none focus:border-[#444CE7]"
                                                    />
                                                </div>
                                                <div className="overflow-y-auto flex-1 py-1 max-h-[160px]">
                                                    {getLookupOptionsForField(currentField)
                                                        .filter(opt => opt.toLowerCase().includes(valSearchQuery.toLowerCase()))
                                                        .map(opt => (
                                                            <label key={opt} className="w-full flex items-center gap-2 px-3 py-1.5 text-[12.5px] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={tempValues.includes(opt)}
                                                                    onChange={() => setTempValues(prev => prev.includes(opt) ? prev.filter(v => v !== opt) : [...prev, opt])}
                                                                    className="rounded accent-[#444CE7] w-3.5 h-3.5 cursor-pointer"
                                                                />
                                                                <span>{opt}</span>
                                                            </label>
                                                        ))}
                                                </div>
                                            </>
                                        )}
                                        <div className="p-2 bg-[#F9FAFB] border-t border-[#EAECF0] flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => { setCurrentField(null); setCurrentOperator(null); setTempValues([]); setTempContainsText(''); setLookupDropdownOpen(false); }}
                                                className="px-2.5 py-1 text-[11px] text-[#667085] font-medium hover:text-[#101828] cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={applyLookupFilter}
                                                disabled={currentOperator === 'Contains' ? tempContainsText.trim() === '' : tempValues.length === 0}
                                                className="px-3 py-1 bg-[#444CE7] text-white text-[11px] font-medium rounded hover:bg-[#3538CD] disabled:opacity-50 cursor-pointer"
                                            >
                                                Done
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setLookupDropdownOpen(o => !o)}
                        className="h-9 px-4 bg-[#EEF4FF] hover:bg-[#E0EAFF] border border-[#C7D7FE] rounded-lg text-[#3538CD] text-[13px] font-medium flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                        Filter
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-5">
                {/* Staging Pill Tabs Container */}
                <div className="bg-white rounded-xl border border-[#EAECF0] px-3 py-2 flex items-center gap-2 shadow-2xs">
                    {([
                        { key: 'LIABILITY', label: 'TDS Liability' },
                        { key: 'PROOF', label: 'Declaration & Proof Status' },
                    ] as { key: TabKey; label: string }[]).map(t => (
                        <button
                            key={t.key}
                            onClick={() => { setActiveTab(t.key); setSelectedIds([]); }}
                            className={`px-4 py-2 rounded-lg text-[13px] transition-colors focus:outline-none cursor-pointer ${
                                activeTab === t.key
                                    ? 'bg-[#EEF4FF] text-[#3538CD] font-semibold'
                                    : 'text-[#475467] hover:text-[#101828] hover:bg-[#F9FAFB] font-medium'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {activeTab === 'LIABILITY' ? (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
                            <StatCard label="Total Tax Liability" value={inr(totals.tax)} sub={`FY ${fyLabel(fyStart)}`} icon={<Scale size={18} />} tone="bg-[#EEF4FF] text-[#3538CD]" />
                            <StatCard label="TDS Deducted" value={inr(totals.deducted)} sub={`Till ${elapsed > 0 ? monthLabel(fyStart, elapsed - 1) : 'date'}`} icon={<Receipt size={18} />} tone="bg-[#ECFDF3] text-[#067647]" />
                            <StatCard label="Pending TDS" value={inr(totals.pending)} sub="Yet to be deducted" icon={<Wallet size={18} />} tone="bg-[#FFFAEB] text-[#B54708]" />
                            <StatCard label="Months Remaining" value={String(fyMonthsLeft)} sub={fyMonthsLeft > 0 ? `${monthLabel(fyStart, elapsed)} to ${monthLabel(fyStart, 11)}` : 'Financial year closed'} icon={<CalendarClock size={18} />} tone="bg-[#F5F8FF] text-[#444CE7]" />
                            <StatCard label="Next Month TDS" value={inr(totals.nextMonth)} sub={fyMonthsLeft > 0 ? monthLabel(fyStart, elapsed) : '-'} icon={<Calculator size={18} />} tone="bg-[#F9F5FF] text-[#6941C6]" />
                        </div>

                        <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden">
                            <div className="px-5 py-3.5 border-b border-[#EAECF0] flex items-center gap-2.5">
                                <h2 className="text-[15px] font-semibold text-[#101828]">TDS Liability</h2>
                                <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[12px] font-medium">
                                    {filtered.length} {filtered.length === 1 ? 'Employee' : 'Employees'}
                                </span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-[13px] whitespace-nowrap">
                                    <thead className="bg-[#F9FAFB] text-[12px] font-medium text-[#475467] border-b border-[#EAECF0]">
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
                                    <tbody className="divide-y divide-[#EAECF0]">
                                        {filtered.map(r => (
                                            <tr key={r.emp.id} onClick={() => setPanelEmpId(r.emp.id)} className="hover:bg-[#F9FAFB] cursor-pointer transition-colors">
                                                <td className="px-4 py-3.5"><EmployeeCell r={r} /></td>
                                                <td className="px-4 py-3.5"><RegimeChip regime={r.emp.regime} /></td>
                                                <td className="px-4 py-3.5 text-right text-[#344054] font-medium tabular-nums">{inr(r.tax.taxableIncome)}</td>
                                                <td className="px-4 py-3.5 text-right font-semibold text-[#101828] tabular-nums">{inr(r.tax.totalTax)}</td>
                                                <td className="px-4 py-3.5 text-right text-[#067647] font-medium tabular-nums">{inr(r.deducted)}</td>
                                                <td className="px-4 py-3.5 text-right font-medium tabular-nums">
                                                    {r.excess > 0
                                                        ? <span className="text-[#B54708]" title="Deducted more than the annual tax">+{inr(r.excess)} excess</span>
                                                        : <span className="text-[#101828]">{inr(r.pending)}</span>}
                                                </td>
                                                <td className="px-4 py-3.5 text-center text-[#475467]">
                                                    {r.monthsLeft}{r.emp.lastWorkingMonth !== undefined && <span className="block text-[11px] text-[#F04438] font-medium">LWD {monthLabel(fyStart, r.emp.lastWorkingMonth)}</span>}
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-semibold text-[#3538CD] tabular-nums">{r.monthsLeft > 0 ? inr(r.monthlyTds) : '-'}</td>
                                                <td className="px-4 py-3.5">
                                                    <span className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border ${LIABILITY_BADGE[r.status]}`}>{r.status}</span>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {canRemind(r) && (
                                                            <button
                                                                onClick={e => { e.stopPropagation(); openProofTabFor(r.emp.id); }}
                                                                title={`${r.proofStatus}: view declaration & proof status`}
                                                                className="p-1.5 rounded-lg text-[#B54708] hover:bg-[#FFFAEB] transition-colors cursor-pointer"
                                                            >
                                                                <FileWarning size={15} />
                                                            </button>
                                                        )}
                                                        <ChevronRight size={15} className="text-[#98A2B3]" />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {filtered.length === 0 && (
                                            <tr><td colSpan={10} className="px-4 py-12 text-center text-[#667085]">No employees match the filters.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
                            <ProofCard status={null} icon={<Users size={18} />} tone="bg-[#EEF4FF] text-[#3538CD]" />
                            <ProofCard status="Not Declared" icon={<FileX2 size={18} />} tone="bg-[#FEF3F2] text-[#B42318]" />
                            <ProofCard status="Proof Pending" icon={<FileClock size={18} />} tone="bg-[#FFFAEB] text-[#B54708]" />
                            <ProofCard status="Partially Submitted" icon={<FileWarning size={18} />} tone="bg-[#F5F8FF] text-[#444CE7]" />
                            <ProofCard status="Complete" icon={<FileCheck2 size={18} />} tone="bg-[#ECFDF3] text-[#067647]" />
                            <ProofCard status="Not Required" icon={<ShieldCheck size={18} />} tone="bg-[#F9FAFB] text-[#475467]" />
                        </div>

                        <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden">
                            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#EAECF0]">
                                <div className="flex items-center gap-2.5">
                                    <h2 className="text-[15px] font-semibold text-[#101828]">Declaration &amp; Proof Status</h2>
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[12px] font-medium">
                                        Showing {proofRows.length} employee{proofRows.length !== 1 ? 's' : ''}
                                    </span>
                                </div>
                                {selectedIds.length > 0 && (
                                    <button
                                        onClick={() => sendReminder(selectedIds)}
                                        className="flex items-center gap-2 px-4 py-2 bg-[#444CE7] text-white rounded-lg text-[13px] font-medium hover:bg-[#3538CD] transition-colors cursor-pointer"
                                    >
                                        <Bell size={14} /> Send Reminder ({selectedIds.length})
                                    </button>
                                )}
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-[13px] whitespace-nowrap">
                                    <thead className="bg-[#F9FAFB] text-[12px] font-medium text-[#475467] border-b border-[#EAECF0]">
                                        <tr>
                                            <th className="px-4 py-3 w-10">
                                                <input
                                                    type="checkbox"
                                                    disabled={selectableProofIds.length === 0}
                                                    checked={selectableProofIds.length > 0 && selectableProofIds.every(id => selectedIds.includes(id))}
                                                    onChange={e => setSelectedIds(e.target.checked ? selectableProofIds : [])}
                                                    className="rounded border-[#D0D5DD] accent-[#444CE7]"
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
                                    <tbody className="divide-y divide-[#EAECF0]">
                                        {proofRows.map(r => {
                                            const actionable = canRemind(r);
                                            return (
                                                <tr key={r.emp.id} onClick={() => setPanelEmpId(r.emp.id)} className={`cursor-pointer transition-colors ${selectedIds.includes(r.emp.id) ? 'bg-[#F5F8FF]' : 'hover:bg-[#F9FAFB]'}`}>
                                                    <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                                                        <input
                                                            type="checkbox"
                                                            disabled={!actionable}
                                                            checked={selectedIds.includes(r.emp.id)}
                                                            onChange={e => setSelectedIds(prev => e.target.checked ? [...prev, r.emp.id] : prev.filter(id => id !== r.emp.id))}
                                                            className="rounded border-[#D0D5DD] accent-[#444CE7] disabled:opacity-30"
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3.5"><EmployeeCell r={r} /></td>
                                                    <td className="px-4 py-3.5"><RegimeChip regime={r.emp.regime} /></td>
                                                    <td className="px-4 py-3.5 text-right font-semibold text-[#101828] tabular-nums">{inr(r.tax.totalTax)}</td>
                                                    <td className="px-4 py-3.5 text-right text-[#475467] tabular-nums">{r.declaredTotal > 0 ? inr(r.declaredTotal) : '-'}</td>
                                                    <td className="px-4 py-3.5 text-right text-[#475467] tabular-nums">{r.declaredTotal > 0 ? inr(r.proofTotal) : '-'}</td>
                                                    <td className="px-4 py-3.5 text-right font-medium text-[#344054] tabular-nums">{r.declaredTotal > r.proofTotal ? inr(r.declaredTotal - r.proofTotal) : '-'}</td>
                                                    <td className="px-4 py-3.5 text-right font-semibold text-[#F04438] tabular-nums">{r.extraTaxIfNoProof > 0 ? inr(r.extraTaxIfNoProof) : '-'}</td>
                                                    <td className="px-4 py-3.5">
                                                        <span className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border ${PROOF_BADGE[r.proofStatus]}`}>
                                                            {r.proofStatus === 'Not Required' ? 'Not Required (New Regime)' : r.proofStatus}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-center" onClick={e => e.stopPropagation()}>
                                                        {actionable ? (
                                                            <button
                                                                onClick={() => sendReminder([r.emp.id])}
                                                                title="Send reminder to this employee"
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#C7D7FE] bg-[#EEF4FF] text-[#3538CD] text-[12px] font-medium hover:bg-[#E0EAFF] transition-colors cursor-pointer"
                                                            >
                                                                <Bell size={12} /> Remind
                                                            </button>
                                                        ) : <span className="text-[#98A2B3]">-</span>}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {proofRows.length === 0 && (
                                            <tr><td colSpan={10} className="px-4 py-12 text-center text-[#667085]">No employees in this list.</td></tr>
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
                    <div className="absolute inset-0 bg-[#101828]/45 backdrop-blur-[1px]" onClick={() => setPanelEmpId(null)} />
                    <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl border-l border-[#EAECF0] flex flex-col animate-in slide-in-from-right duration-200">
                        <div className="px-6 py-4 border-b border-[#EAECF0] bg-white flex items-start justify-between">
                            <div>
                                <div className="flex items-center gap-2.5">
                                    <h2 className="text-[18px] font-semibold text-[#101828]">{panelRow.emp.name}</h2>
                                    <RegimeChip regime={panelRow.emp.regime} />
                                </div>
                                <p className="text-[12.5px] text-[#667085] mt-0.5">{panelRow.emp.id} · {panelRow.emp.designation} · {panelRow.emp.department} · {panelRow.emp.businessUnit}</p>
                            </div>
                            <button onClick={() => setPanelEmpId(null)} className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F9FAFB] rounded-lg transition-colors cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {[
                                    { label: 'Annual Tax', value: inr(panelRow.tax.totalTax), cls: 'text-[#101828]' },
                                    { label: 'Deducted', value: inr(panelRow.deducted), cls: 'text-[#067647]' },
                                    { label: panelRow.excess > 0 ? 'Excess' : 'Pending', value: inr(panelRow.excess > 0 ? panelRow.excess : panelRow.pending), cls: panelRow.excess > 0 ? 'text-[#B54708]' : 'text-[#101828]' },
                                    { label: 'Monthly TDS', value: panelRow.monthsLeft > 0 ? inr(panelRow.monthlyTds) : '-', cls: 'text-[#3538CD]' },
                                ].map(s => (
                                    <div key={s.label} className="p-3.5 rounded-xl border border-[#EAECF0] bg-[#F9FAFB]/50">
                                        <p className="text-[11.5px] font-medium text-[#667085]">{s.label}</p>
                                        <p className={`text-[16px] font-semibold mt-1 tabular-nums ${s.cls}`}>{s.value}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center gap-2.5 flex-wrap">
                                <span className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border ${LIABILITY_BADGE[panelRow.status]}`}>{panelRow.status}</span>
                                {panelRow.status === 'Under-deducted' && <span className="text-[12.5px] text-[#475467] flex items-center gap-1.5"><AlertTriangle size={13} className="text-[#F04438]" /> Less TDS deducted so far than expected; remaining months carry more.</span>}
                                {panelRow.status === 'Over-deducted' && <span className="text-[12.5px] text-[#475467] flex items-center gap-1.5"><AlertTriangle size={13} className="text-[#B54708]" /> More TDS deducted than the annual tax; no further TDS is due.</span>}
                                {panelRow.status === 'On track' && <span className="text-[12.5px] text-[#475467] flex items-center gap-1.5"><CheckCircle2 size={13} className="text-[#17B26A]" /> TDS is in line with the annual tax.</span>}
                            </div>

                            {/* Month-wise schedule */}
                            <div>
                                <h3 className="text-[13.5px] font-semibold text-[#101828] mb-2.5">Month-wise TDS · FY {fyLabel(fyStart)}</h3>
                                <div className="border border-[#EAECF0] rounded-xl overflow-hidden">
                                    <table className="w-full text-[13px]">
                                        <thead className="bg-[#F9FAFB] text-[12px] font-medium text-[#475467] border-b border-[#EAECF0]">
                                            <tr><th className="px-4 py-2.5 text-left">Month</th><th className="px-4 py-2.5 text-left">Type</th><th className="px-4 py-2.5 text-right">TDS</th></tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#EAECF0]">
                                            {panelRow.schedule.map(m => (
                                                <tr key={m.label} className={m.kind === 'Not payable' ? 'text-[#98A2B3]' : ''}>
                                                    <td className="px-4 py-2.5 font-medium text-[#101828]">{m.label}</td>
                                                    <td className="px-4 py-2.5">
                                                        <span className={`text-[12px] font-medium ${m.kind === 'Deducted' ? 'text-[#067647]' : m.kind === 'Projected' ? 'text-[#3538CD]' : 'text-[#98A2B3]'}`}>
                                                            {m.kind === 'Not payable' ? 'After last working day' : m.kind}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right font-medium text-[#101828] tabular-nums">{m.kind === 'Not payable' ? '-' : inr(m.amount)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Tax computation */}
                            <div>
                                <h3 className="text-[13.5px] font-semibold text-[#101828] mb-2.5">Tax Computation ({panelRow.emp.regime === 'OLD' ? 'Old' : 'New'} Regime)</h3>
                                <div className="border border-[#EAECF0] rounded-xl divide-y divide-[#EAECF0] text-[13px]">
                                    {[
                                        ['Projected Annual Gross', inr(panelRow.tax.grossAnnual)],
                                        ['Standard Deduction', `- ${inr(panelRow.tax.standardDeduction)}`],
                                        [`Deductions${panelRow.emp.regime === 'OLD' ? ' (Chapter VI-A, HRA, 24(b))' : ' (80CCD(2))'}${useProofAmounts ? ' · on proofs' : ' · on declared'}`, `- ${inr(panelRow.tax.deductions)}`],
                                        ['Taxable Income', inr(panelRow.tax.taxableIncome)],
                                        ['Tax on Slabs', inr(panelRow.tax.slabTax)],
                                        ['Rebate u/s 87A', `- ${inr(panelRow.tax.rebate)}`],
                                        ['Health & Education Cess (4%)', inr(panelRow.tax.cess)],
                                    ].map(([k, v]) => (
                                        <div key={k} className="flex justify-between px-4 py-2.5"><span className="text-[#475467]">{k}</span><span className="font-medium text-[#101828] tabular-nums">{v}</span></div>
                                    ))}
                                    <div className="flex justify-between px-4 py-3 bg-[#F9FAFB] rounded-b-xl"><span className="font-semibold text-[#101828]">Total Annual Tax</span><span className="font-semibold text-[#101828] tabular-nums">{inr(panelRow.tax.totalTax)}</span></div>
                                </div>
                            </div>

                            {/* Declarations & proofs */}
                            <div>
                                <div className="flex items-center justify-between mb-2.5">
                                    <h3 className="text-[13.5px] font-semibold text-[#101828]">Declarations &amp; Proofs</h3>
                                    <span className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border ${PROOF_BADGE[panelRow.proofStatus]}`}>
                                        {panelRow.proofStatus === 'Not Required' ? 'Not Required (New Regime)' : panelRow.proofStatus}
                                    </span>
                                </div>
                                {panelRow.emp.declarations.length === 0 ? (
                                    <div className="border border-dashed border-[#D0D5DD] rounded-xl px-4 py-6 text-center text-[13px] text-[#667085]">
                                        {panelRow.emp.regime === 'NEW'
                                            ? 'New regime: investment declaration is not needed (only employer NPS 80CCD(2) is allowed).'
                                            : 'No investments declared yet. Tax is being calculated without any deductions.'}
                                    </div>
                                ) : (
                                    <div className="border border-[#EAECF0] rounded-xl overflow-hidden">
                                        <table className="w-full text-[13px]">
                                            <thead className="bg-[#F9FAFB] text-[12px] font-medium text-[#475467] border-b border-[#EAECF0]">
                                                <tr><th className="px-4 py-2.5 text-left">Investment</th><th className="px-4 py-2.5 text-right">Declared</th><th className="px-4 py-2.5 text-right">Proof</th></tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#EAECF0]">
                                                {panelRow.emp.declarations.map((d, i) => (
                                                    <tr key={i}>
                                                        <td className="px-4 py-2.5">
                                                            <p className="font-medium text-[#101828]">{d.title}</p>
                                                            <p className="text-[11.5px] text-[#667085]">{d.section}</p>
                                                        </td>
                                                        <td className="px-4 py-2.5 text-right font-medium text-[#101828] tabular-nums">{inr(d.declared)}</td>
                                                        <td className={`px-4 py-2.5 text-right font-medium tabular-nums ${d.proof >= d.declared ? 'text-[#067647]' : d.proof > 0 ? 'text-[#3538CD]' : 'text-[#B54708]'}`}>
                                                            {d.proof > 0 ? inr(d.proof) : 'Pending'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                                {panelRow.extraTaxIfNoProof > 0 && (
                                    <p className="text-[12.5px] text-[#F04438] font-medium mt-2">If pending proofs are not submitted, tax goes up by {inr(panelRow.extraTaxIfNoProof)}.</p>
                                )}
                            </div>
                        </div>

                        <div className="px-6 py-4 border-t border-[#EAECF0] bg-[#F9FAFB] flex justify-between items-center">
                            <span className="text-[12px] text-[#667085]">{lastReminder[panelRow.emp.id] ? `Last reminder: ${lastReminder[panelRow.emp.id]}` : ''}</span>
                            <div className="flex gap-2.5">
                                {canRemind(panelRow) && (
                                    <button onClick={() => sendReminder([panelRow.emp.id])} className="flex items-center gap-2 px-4 py-2 bg-[#444CE7] text-white rounded-lg text-[13px] font-medium hover:bg-[#3538CD] transition-colors cursor-pointer">
                                        <Bell size={14} /> Send Reminder
                                    </button>
                                )}
                                <button onClick={() => setPanelEmpId(null)} className="px-4 py-2 bg-white border border-[#D0D5DD] text-[#344054] rounded-lg text-[13px] font-medium hover:bg-[#F9FAFB] cursor-pointer">Close</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <div className="fixed bottom-6 right-6 z-[200] flex items-center gap-2 px-4 py-3 bg-[#101828] text-white rounded-xl shadow-2xl text-[13px] font-medium animate-in fade-in slide-in-from-bottom-2">
                    <CheckCircle2 size={16} className="text-[#17B26A]" /> {toast}
                </div>
            )}
        </div>
    );
};

export default TaxSummary;
