import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import {
    AlertCircle,
    AlertTriangle,
    Check,
    CheckCircle,
    ChevronDown,
    Download,
    FileSpreadsheet,
    FileText,
    Info,
    Loader2,
    Trash2,
    UploadCloud,
    X
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { TaxDeclaration } from '../types';

// --- Shared types ---

export interface TdsRecord {
    id: string;
    employee_id: string;
    employee_name: string;
    financial_year: string;
    month: string;        // YYYY-MM
    month_label: string;  // Apr-2026
    source: 'Current Employer' | 'Previous Employer';
    gross_salary: number | null;
    tds_amount: number;
    employer_name: string;
    employer_tan: string;
    imported_by: string;
    imported_at: string;
    import_batch_id: string;
}

export interface ImportEmployee {
    id: string;
    name: string;
    status?: string;
}

export interface ImportSection {
    code: string;     // 80C, 80D, HRA, 80CCD, 80E, 80G, OTHERS
    name: string;
    options: string[];
}

export interface TaxImportResult {
    declarations: TaxDeclaration[];
    tdsRecords: TdsRecord[];
}

export type TaxImportType = 'DECL' | 'TDS';

interface TaxDataImportProps {
    importType: TaxImportType;
    employees: ImportEmployee[];
    declarations: TaxDeclaration[];
    tdsRecords: TdsRecord[];
    sections: ImportSection[];
    onImport: (result: TaxImportResult) => Promise<{ declarationsSaved: boolean; tdsSaved: boolean }>;
    onClose: () => void;
}

type Issue = { level: 'error' | 'warning'; msg: string };

interface DeclRow {
    rowNo: number;
    raw: Record<string, any>;
    employeeId: string;
    employeeName: string;
    regime: 'Old' | 'New' | '';
    sectionCode: string;
    investmentType: string;
    declared: number | null;
    approved: number | null;
    status: 'Pending' | 'Approved';
    remarks: string;
    monthlyRent: number | null;
    landlordPan: string;
    metro: string;
    conflict: boolean;
    issues: Issue[];
}

interface TdsRow {
    rowNo: number;
    raw: Record<string, any>;
    employeeId: string;
    employeeName: string;
    monthKey: string;
    monthLabel: string;
    source: 'Current Employer' | 'Previous Employer' | '';
    gross: number | null;
    tds: number | null;
    employerName: string;
    employerTan: string;
    conflict: boolean;
    issues: Issue[];
}

// --- Template definition ---

const DECL_SHEET = 'Declarations';
const TDS_SHEET = 'TDS Deducted';
const EXAMPLE_SHEET = 'Example';
// Template sheets that are never imported
const SKIPPED_SHEETS = new Set(['example', 'instructions', 'lists']);

const DECL_HEADERS = [
    'Employee ID *', 'Employee Name', 'Tax Regime *', 'Section *', 'Investment Type *', 'Declared Amount *',
    'Approved Amount', 'Status', 'Remarks', 'Monthly Rent (HRA)', 'Landlord PAN (HRA)', 'Metro City (HRA)'
];
const TDS_HEADERS = [
    'Employee ID *', 'Employee Name', 'Month *', 'Source *', 'Gross Salary', 'TDS Deducted *',
    'Previous Employer Name', 'Previous Employer TAN'
];

const SECTION_LIMITS: Record<string, number> = { '80C': 150000, '80D': 100000 };
const RENT_PAN_THRESHOLD = 100000;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const TAN_REGEX = /^[A-Z]{4}[0-9]{5}[A-Z]$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// --- Helpers ---

const str = (v: any) => String(v ?? '').trim();
const headerKey = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');
const normText = (s: string) => s.toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
const formatINR = (n: number | null | undefined) => n === null || n === undefined ? '—' : `₹${n.toLocaleString('en-IN')}`;

export const getCurrentFY = (date = new Date()) => {
    const y = date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
    return `${y}-${String(y + 1).slice(2)}`;
};
const fyStartYear = (fy: string) => parseInt(fy.slice(0, 4), 10);

const parseAmount = (v: any): { blank: boolean; value: number | null } => {
    if (typeof v === 'number') return { blank: false, value: Number.isFinite(v) ? v : null };
    const s = str(v).replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '');
    if (!s) return { blank: true, value: null };
    const n = Number(s);
    return { blank: false, value: Number.isFinite(n) ? n : null };
};

// Accepts Excel date serials and text like "Apr-2026", "April 2026", "04/2026", "2026-04" or just "Apr"
const parseMonth = (v: any, fy: string): { y: number; m: number } | null => {
    if (typeof v === 'number' && v > 1000) {
        const d = XLSX.SSF.parse_date_code(v);
        return d ? { y: d.y, m: d.m - 1 } : null;
    }
    const s = str(v);
    if (!s) return null;
    const monthIndex = (name: string) => MONTHS.findIndex(m => m.toLowerCase() === name.slice(0, 3).toLowerCase());
    let match = s.match(/^([A-Za-z]{3,9})[\s\-\/'.,]*(\d{2}|\d{4})$/);
    if (match) {
        const m = monthIndex(match[1]);
        const y = match[2].length === 2 ? 2000 + parseInt(match[2], 10) : parseInt(match[2], 10);
        return m >= 0 ? { y, m } : null;
    }
    match = s.match(/^(\d{1,2})[\-\/](\d{4})$/);
    if (match) {
        const m = parseInt(match[1], 10) - 1;
        return m >= 0 && m < 12 ? { y: parseInt(match[2], 10), m } : null;
    }
    match = s.match(/^(\d{4})[\-\/](\d{1,2})$/);
    if (match) {
        const m = parseInt(match[2], 10) - 1;
        return m >= 0 && m < 12 ? { y: parseInt(match[1], 10), m } : null;
    }
    match = s.match(/^([A-Za-z]{3,9})$/);
    if (match) {
        const m = monthIndex(match[1]);
        if (m < 0) return null;
        const start = fyStartYear(fy);
        return { y: m >= 3 ? start : start + 1, m };
    }
    return null;
};

const monthKeyOf = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, '0')}`;
const monthLabelOf = (y: number, m: number) => `${MONTHS[m]}-${y}`;

const savedTypeOf = (code: string) => (code === 'OTHERS' ? 'Others' : code) as TaxDeclaration['type'];

const normalizeSection = (v: string): string => {
    const up = v.toUpperCase().replace(/^SECTION\s*/, '').replace(/\s/g, '');
    if (up === 'OTHER' || up === 'OTHERS') return 'OTHERS';
    if (up.startsWith('80CCD')) return '80CCD';
    return up;
};

const matchOption = (input: string, options: string[]): string => {
    const n = normText(input);
    if (!n) return '';
    const exact = options.find(o => normText(o) === n);
    if (exact) return exact;
    if (n.length >= 4) {
        const starts = options.filter(o => normText(o).startsWith(n));
        if (starts.length === 1) return starts[0];
    }
    return '';
};

const nowStamp = () => {
    const d = new Date();
    const date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    return { date, dateTime: `${date}, ${time}`, iso: d.toISOString() };
};

const rowResult = (issues: Issue[]): 'error' | 'warning' | 'valid' =>
    issues.some(i => i.level === 'error') ? 'error' : issues.length > 0 ? 'warning' : 'valid';

// --- Component ---

const TaxDataImport: React.FC<TaxDataImportProps> = ({ importType, employees, declarations, tdsRecords, sections, onImport, onClose }) => {
    const isDeclImport = importType === 'DECL';
    const importTitle = isDeclImport ? 'Import Declarations' : 'Import TDS Deducted';
    const activeTab = importType;
    const currentFY = getCurrentFY();
    const fyOptions = [currentFY, `${fyStartYear(currentFY) - 1}-${String(fyStartYear(currentFY)).slice(2)}`];

    // 1 = Upload File, 2 = Review Data, 3 = Import Results
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [financialYear, setFinancialYear] = useState(currentFY);
    const [file, setFile] = useState<File | null>(null);
    const [parseError, setParseError] = useState('');
    const [isParsing, setIsParsing] = useState(false);
    const [rawDeclRows, setRawDeclRows] = useState<Record<string, any>[]>([]);
    const [rawTdsRows, setRawTdsRows] = useState<Record<string, any>[]>([]);
    const [rowFilter, setRowFilter] = useState<'ALL' | 'ERROR' | 'WARNING' | 'CONFLICT'>('ALL');
    const [conflictMode, setConflictMode] = useState<'SKIP' | 'REPLACE'>('SKIP');
    const [isImporting, setIsImporting] = useState(false);
    const [summary, setSummary] = useState<null | {
        rowsImported: number; rowsSkipped: number;
        declCreated: number; declUpdated: number; declSkipped: number; declErrors: number;
        tdsCreated: number; tdsUpdated: number; tdsSkipped: number; tdsErrors: number;
        declarationsSaved: boolean; tdsSaved: boolean;
    }>(null);
    const [dbEmployees, setDbEmployees] = useState<ImportEmployee[]>([]);
    const [finalizedMonths, setFinalizedMonths] = useState<Set<string>>(new Set());
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Employees and finalized payroll months from the database, when it is reachable
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const { data } = await supabase.from('employees').select('eid, first_name, last_name, status');
                if (!cancelled && data) {
                    setDbEmployees(data.filter((e: any) => e.eid).map((e: any) => ({
                        id: String(e.eid),
                        name: [e.first_name, e.last_name].filter(Boolean).join(' '),
                        status: e.status || ''
                    })));
                }
            } catch { /* database not reachable: use the employees on screen */ }
            try {
                const { data } = await supabase.from('payroll_runs').select('month, year, status').eq('status', 'Completed');
                if (!cancelled && data) {
                    const keys = new Set<string>();
                    data.forEach((r: any) => {
                        const m = MONTHS.findIndex(x => x.toLowerCase() === String(r.month || '').slice(0, 3).toLowerCase());
                        if (m >= 0 && r.year) keys.add(monthKeyOf(Number(r.year), m));
                    });
                    setFinalizedMonths(keys);
                }
            } catch { /* no finalized months known */ }
        })();
        return () => { cancelled = true; };
    }, []);

    const allEmployees: Map<string, ImportEmployee> = useMemo(() => {
        const map = new Map<string, ImportEmployee>();
        [...employees, ...dbEmployees].forEach(e => {
            const key = e.id.toUpperCase();
            if (!map.has(key)) map.set(key, e);
        });
        return map;
    }, [employees, dbEmployees]);

    const sectionByCode: Map<string, ImportSection> = useMemo(() => new Map(sections.map(s => [s.code, s])), [sections]);

    // --- Template (one per import type) ---

    const downloadTemplate = async () => {
        const isDecl = importType === 'DECL';
        const start = fyStartYear(financialYear);
        const empRows = Array.from(allEmployees.values()).filter(e => e.status !== 'Relieved');
        const lastRow = Math.max(empRows.length + 1, 2) + 300; // room for extra rows per employee
        const fyMonths = Array.from({ length: 12 }, (_, i) => monthLabelOf(i < 9 ? start : start + 1, (i + 3) % 12));
        const dataSheet = isDecl ? DECL_SHEET : TDS_SHEET;
        const headers = isDecl ? DECL_HEADERS : TDS_HEADERS;

        const wb = new ExcelJS.Workbook();

        // Instructions
        const info = wb.addWorksheet('Instructions');
        info.columns = [{ width: 42 }, { width: 110 }];
        const instructions: any[][] = isDecl ? [
            [`Declarations Import Template — FY ${financialYear}`],
            [],
            ['How to use'],
            ['1. Fill the "Declarations" sheet with investment declarations. Use one row per investment (e.g. LIC and PPF are two 80C rows).'],
            ['2. Pick Tax Regime, Section, Investment Type, Status and Metro City from the dropdowns. Choose the Section first; the Investment Type list follows it.'],
            ['3. Leave rows you do not need empty. Rows with only Employee ID and Name are ignored.'],
            ['4. Columns in red with * are required. Do not rename the column headings.'],
            ['5. See the "Example" sheet for a filled sample: one employee with several sections and investments. The Example sheet is never imported.'],
            [],
            ['Column', 'What to enter'],
            ['Tax Regime *', 'Old or New. In the New regime only 80CCD(2) – Employer NPS Contribution is allowed.'],
            ['Section *', sections.map(s => s.code).join(', ')],
            ['Investment Type *', 'One of the values listed below for the chosen section'],
            ['Declared Amount *', 'Yearly amount in rupees, numbers only'],
            ['Approved Amount', 'Optional. Cannot be more than the declared amount'],
            ['Status', 'Pending or Approved. Empty means Pending'],
            ['Monthly Rent / Landlord PAN / Metro City', 'HRA rows only. Landlord PAN is required when yearly rent is above ₹1,00,000. Metro City: Yes or No'],
            [],
            ['Allowed Investment Types'],
            ['Section', 'Investment Type'],
            ...sections.flatMap(s => s.options.map(o => [s.code, o]))
        ] : [
            [`TDS Deducted Import Template — FY ${financialYear}`],
            [],
            ['How to use'],
            ['1. Fill the "TDS Deducted" sheet with TDS already deducted this financial year, one row per employee per month.'],
            ['2. Pick Month and Source from the dropdowns.'],
            ['3. Leave rows you do not need empty. Rows with only Employee ID and Name are ignored.'],
            ['4. Columns in red with * are required. Do not rename the column headings.'],
            ['5. See the "Example" sheet for a filled sample. The Example sheet is never imported.'],
            [],
            ['Column', 'What to enter'],
            ['Month *', `A month between ${fyMonths[0]} and ${fyMonths[11]}`],
            ['Source *', 'Current Employer (TDS deducted by this company before payroll ran in this system) or Previous Employer'],
            ['Gross Salary', 'Optional. Gross salary paid in that month, in rupees'],
            ['TDS Deducted *', 'TDS deducted in that month, in rupees'],
            ['Previous Employer Name / TAN', 'Required when Source is Previous Employer. TAN looks like ABCD12345E'],
            ['Note', 'Months whose payroll is already finalized in this system cannot be imported; their TDS comes from payroll.']
        ];
        instructions.forEach(r => info.addRow(r));
        info.getRow(1).font = { bold: true, size: 14 };
        const boldLabels = new Set(['How to use', 'Allowed Investment Types', 'Column', 'Section']);
        info.eachRow(row => { if (boldLabels.has(String(row.getCell(1).value ?? ''))) row.font = { bold: true }; });

        // Hidden sheet with the investment type lists. Each section gets a named range
        // (S_80C, S_HRA, ...) so the Investment Type dropdown follows the chosen Section.
        if (isDecl) {
            const lists = wb.addWorksheet('Lists', { state: 'veryHidden' });
            sections.forEach((s, col) => {
                const colLetter = lists.getColumn(col + 1).letter;
                lists.getCell(1, col + 1).value = s.code;
                s.options.forEach((o, i) => { lists.getCell(i + 2, col + 1).value = o; });
                wb.definedNames.add(`Lists!$${colLetter}$2:$${colLetter}$${s.options.length + 1}`, `S_${s.code}`);
            });
        }

        const styleHeaderRow = (ws: ExcelJS.Worksheet, rowNo: number, rowHeaders: string[]) => {
            const row = ws.getRow(rowNo);
            rowHeaders.forEach((h, i) => {
                const cell = row.getCell(i + 1);
                cell.value = h;
                cell.font = { bold: true, color: { argb: h.endsWith('*') ? 'FFE11D48' : 'FF1E293B' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF2FF' } };
                cell.alignment = { vertical: 'middle' };
            });
            row.height = 22;
        };
        const setWidths = (ws: ExcelJS.Worksheet) => {
            headers.forEach((h, i) => { ws.getColumn(i + 1).width = Math.max(16, h.length + 6); });
            if (isDecl) ws.getColumn(5).width = 46;
        };

        // Example sheet: a filled sample, skipped by the importer (see handleFile)
        const opt = (code: string, startsWith: string) => {
            const options = sectionByCode.get(code)?.options || [];
            return options.find(o => o.startsWith(startsWith)) || options[0] || '';
        };
        const noteHeader = 'What this row shows';
        const exampleRows: any[][] = isDecl ? [
            ['EMP001', 'Sample Employee 1', 'Old', '80C', opt('80C', 'Life Insurance'), 60000, '', 'Pending', 'Premium receipt to follow', '', '', '', 'First 80C investment'],
            ['EMP001', '', 'Old', '80C', opt('80C', 'Public Provident'), 50000, '', 'Pending', '', '', '', '', 'Second 80C investment: a new row, same employee and section. Name can be left empty'],
            ['EMP001', '', 'Old', '80D', opt('80D', 'Parents above'), 25000, '', 'Pending', '', '', '', '', 'Different section for the same employee'],
            ['EMP001', '', 'Old', 'HRA', opt('HRA', 'House Rent'), 240000, '', 'Pending', '', 20000, 'ABCDE1234F', 'Yes', 'HRA: yearly rent above ₹1,00,000, so Landlord PAN is filled'],
            ['EMP002', 'Sample Employee 2', 'New', '80CCD', opt('80CCD', '80CCD(2)'), 50000, 50000, 'Approved', '', '', '', '', 'New regime: only 80CCD(2) Employer NPS is allowed. Already approved'],
        ] : [
            ['EMP001', 'Sample Employee 1', fyMonths[0], 'Current Employer', 150000, 12000, '', '', 'TDS deducted by this company before payroll ran in this system'],
            ['EMP001', '', fyMonths[1], 'Current Employer', 150000, 12000, '', '', 'Next month: a new row. Name can be left empty'],
            ['EMP002', 'Sample Employee 2', fyMonths[0], 'Previous Employer', 90000, 6000, 'ABC Technologies Pvt Ltd', 'MUMA12345B', 'Joined mid-year: previous employer name and TAN are required'],
        ];
        const example = wb.addWorksheet(EXAMPLE_SHEET, { properties: { tabColor: { argb: 'FFF59E0B' } } });
        example.getCell('A1').value = `EXAMPLE ONLY — this sheet shows how to fill the template and is never imported. Enter your data in the "${dataSheet}" sheet.`;
        example.getCell('A1').font = { bold: true, color: { argb: 'FFB45309' } };
        example.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        example.mergeCells(1, 1, 1, headers.length + 1);
        example.getCell('A2').value = isDecl
            ? 'One row per investment. Rows of the same employee and section are combined into one declaration.'
            : 'One row per employee per month.';
        example.getCell('A2').font = { italic: true, color: { argb: 'FF64748B' } };
        styleHeaderRow(example, 4, [...headers, noteHeader]);
        exampleRows.forEach((r, i) => {
            const row = example.getRow(5 + i);
            row.values = r;
            row.getCell(headers.length + 1).font = { italic: true, color: { argb: 'FF64748B' } };
        });
        setWidths(example);
        example.getColumn(headers.length + 1).width = 70;

        // Data sheet with dropdowns
        const listRule = (formula: string, error: string, prompt?: string): ExcelJS.DataValidation => ({
            type: 'list',
            allowBlank: true,
            formulae: [formula],
            showErrorMessage: true,
            errorStyle: 'stop',
            errorTitle: 'Invalid value',
            error,
            ...(prompt ? { showInputMessage: true, promptTitle: 'Investment Type', prompt } : {})
        });
        // exceljs supports range validations at runtime, but its typings do not include them
        const addDropdown = (ws: ExcelJS.Worksheet, range: string, rule: ExcelJS.DataValidation) =>
            (ws as unknown as { dataValidations: { add: (r: string, v: ExcelJS.DataValidation) => void } }).dataValidations.add(range, rule);

        const data = wb.addWorksheet(dataSheet);
        styleHeaderRow(data, 1, headers);
        setWidths(data);
        data.views = [{ state: 'frozen', ySplit: 1 }];
        empRows.forEach((e, i) => { data.getCell(i + 2, 1).value = e.id; data.getCell(i + 2, 2).value = e.name; });

        if (isDecl) {
            // C Regime, D Section, E Investment Type, H Status, L Metro City
            addDropdown(data, `C2:C${lastRow}`, listRule('"Old,New"', 'Please select Old or New.'));
            addDropdown(data, `D2:D${lastRow}`, listRule(`"${sections.map(s => s.code).join(',')}"`, 'Please select a section from the list.'));
            addDropdown(data, `E2:E${lastRow}`, listRule('INDIRECT("S_"&$D2)', 'Please select an investment type for the chosen section.', 'Select the Section first, then pick the investment type.'));
            addDropdown(data, `H2:H${lastRow}`, listRule('"Pending,Approved"', 'Please select Pending or Approved.'));
            addDropdown(data, `L2:L${lastRow}`, listRule('"Yes,No"', 'Please select Yes or No.'));
        } else {
            // C Month, D Source
            data.getColumn(3).numFmt = '@'; // keep months as text so Excel does not turn them into dates
            addDropdown(data, `C2:C${lastRow}`, listRule(`"${fyMonths.join(',')}"`, `Please select a month between ${fyMonths[0]} and ${fyMonths[11]}.`));
            addDropdown(data, `D2:D${lastRow}`, listRule('"Current Employer,Previous Employer"', 'Please select Current Employer or Previous Employer.'));
        }

        // Open on the data sheet (it is the last sheet; the hidden Lists sheet counts in the index)
        wb.views = [{ x: 0, y: 0, width: 10000, height: 20000, firstSheet: 0, activeTab: wb.worksheets.length - 1, visibility: 'visible' }];

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `${isDecl ? 'Declarations' : 'TDS_Deducted'}_Import_Template_FY_${financialYear}.xlsx`;
        anchor.click();
        window.URL.revokeObjectURL(url);
    };


    // --- File parsing ---

    const removeFile = () => {
        setFile(null);
        setRawDeclRows([]);
        setRawTdsRows([]);
        setParseError('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    // DEMO ONLY: lets Step 1 continue without a file. Loads sample rows (a few with
    // errors and warnings on purpose) so the Review step has something to show.
    const loadDemoRows = () => {
        const emps = Array.from(allEmployees.values()).filter(e => e.status !== 'Relieved');
        const emp = (i: number) => emps[i % Math.max(emps.length, 1)] || { id: `EMP00${i + 1}`, name: `Sample Employee ${i + 1}` };
        const opt = (code: string, startsWith: string) => {
            const options = sectionByCode.get(code)?.options || [];
            return options.find(o => o.startsWith(startsWith)) || options[0] || '';
        };
        const toRow = (headers: string[], values: any[]) => Object.fromEntries(headers.map((h, i) => [h, values[i] ?? '']));
        if (isDeclImport) {
            setRawDeclRows([
                [emp(0).id, emp(0).name, 'Old', '80C', opt('80C', 'Life Insurance'), 60000, '', 'Pending', 'Premium receipt to follow'],
                [emp(0).id, '', 'Old', '80C', opt('80C', 'Public Provident'), 50000, '', 'Pending'],
                [emp(0).id, '', 'Old', '80D', opt('80D', 'Parents above'), 25000, '', 'Pending'],
                [emp(1).id, emp(1).name, 'Old', 'HRA', opt('HRA', 'House Rent'), 240000, '', 'Pending', '', 20000, 'ABCDE1234F', 'Yes'],
                [emp(2).id, emp(2).name, 'New', '80CCD', opt('80CCD', '80CCD(2)'), 50000, 50000, 'Approved'],
                [emp(3).id, emp(3).name, 'Old', '80C', opt('80C', 'ELSS'), 160000, '', 'Pending'],          // warning: above the 80C limit
                [emp(4).id, emp(4).name, 'New', '80C', opt('80C', 'Tuition'), 40000, '', 'Pending'],          // error: 80C not allowed in New regime
            ].map(v => toRow(DECL_HEADERS, v)));
        } else {
            const start = fyStartYear(financialYear);
            const apr = monthLabelOf(start, 3), may = monthLabelOf(start, 4);
            setRawTdsRows([
                [emp(0).id, emp(0).name, apr, 'Current Employer', 150000, 12000],
                [emp(0).id, '', may, 'Current Employer', 150000, 12000],
                [emp(1).id, emp(1).name, apr, 'Previous Employer', 90000, 6000, 'ABC Technologies Pvt Ltd', 'MUMA12345B'],
                [emp(2).id, emp(2).name, apr, 'Current Employer', 80000, 95000],                              // warning: TDS above gross
                [emp(3).id, emp(3).name, apr, 'Previous Employer', 70000, 5000, 'XYZ Solutions'],             // error: TAN missing
            ].map(v => toRow(TDS_HEADERS, v)));
        }
        setRowFilter('ALL');
        setParseError('');
    };

    const handleFile = (selected: File) => {
        setParseError('');
        if (!/\.(xlsx|xls|csv)$/i.test(selected.name)) {
            setParseError('Please upload an Excel (.xlsx, .xls) or CSV file.');
            return;
        }
        if (selected.size > 10 * 1024 * 1024) {
            setParseError('This file is larger than 10 MB.');
            return;
        }
        setIsParsing(true);
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const wb = XLSX.read(new Uint8Array(e.target?.result as ArrayBuffer), { type: 'array' });
                const decl: Record<string, any>[] = [];
                const tds: Record<string, any>[] = [];
                wb.SheetNames.forEach(name => {
                    if (SKIPPED_SHEETS.has(name.trim().toLowerCase())) return;
                    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[name], { defval: '', raw: true });
                    if (rows.length === 0) return;
                    const keys = Object.keys(rows[0]).map(headerKey);
                    if (keys.includes('tdsdeducted')) tds.push(...rows);
                    else if (keys.includes('investmenttype') || keys.includes('declaredamount')) decl.push(...rows);
                });
                // Only the sheet for the chosen import type is read
                const wanted = isDeclImport ? decl : tds;
                const other = isDeclImport ? tds : decl;
                if (wanted.length === 0) {
                    setParseError(other.length > 0
                        ? `This file has ${isDeclImport ? 'TDS Deducted' : 'Declarations'} data. Please upload the ${isDeclImport ? 'Declarations' : 'TDS Deducted'} template, or go back and choose ${isDeclImport ? 'Import TDS Deducted' : 'Import Declarations'}.`
                        : `No ${isDeclImport ? 'Declarations' : 'TDS Deducted'} sheet found. Please use the downloaded template.`);
                    return;
                }
                setRawDeclRows(isDeclImport ? decl : []);
                setRawTdsRows(isDeclImport ? [] : tds);
                setFile(selected);
                setRowFilter('ALL');
            } catch {
                setParseError('This file could not be read. Please check it and try again.');
            } finally {
                setIsParsing(false);
            }
        };
        reader.onerror = () => { setParseError('This file could not be read.'); setIsParsing(false); };
        reader.readAsArrayBuffer(selected);
    };

    // Row values by normalized heading, so "Employee ID *" and "employee id" both work
    const pick = (row: Record<string, any>) => {
        const byKey: Record<string, any> = {};
        Object.keys(row).forEach(k => { byKey[headerKey(k)] = row[k]; });
        return (...keys: string[]) => {
            for (const k of keys) if (byKey[k] !== undefined && str(byKey[k]) !== '') return byKey[k];
            return '';
        };
    };

    const checkEmployee = (id: string, name: string, issues: Issue[]) => {
        if (!id) { issues.push({ level: 'error', msg: 'Employee ID is missing' }); return ''; }
        const emp = allEmployees.get(id.toUpperCase());
        if (!emp) { issues.push({ level: 'error', msg: `Employee ID ${id} was not found` }); return name; }
        if (emp.status === 'Relieved') issues.push({ level: 'error', msg: 'Employee is relieved' });
        if (name && emp.name && normText(name) !== normText(emp.name)) {
            issues.push({ level: 'warning', msg: `Name does not match the system (${emp.name})` });
        }
        return emp.name || name;
    };

    // --- Validation: declarations ---

    const declRows: DeclRow[] = useMemo(() => {
        const rows: DeclRow[] = [];
        rawDeclRows.forEach((raw, idx) => {
            const get = pick(raw);
            const employeeIdIn = str(get('employeeid', 'empid', 'employeecode'));
            const filled = ['taxregime', 'regime', 'section', 'investmenttype', 'declaredamount', 'amount', 'approvedamount', 'status', 'remarks', 'monthlyrenthra', 'monthlyrent', 'landlordpanhra', 'landlordpan']
                .some(k => str(get(k)) !== '');
            if (!filled) return; // template row with only ID and name

            const issues: Issue[] = [];
            const employeeName = checkEmployee(employeeIdIn, str(get('employeename', 'name')), issues);
            const employeeId = allEmployees.get(employeeIdIn.toUpperCase())?.id || employeeIdIn;

            const regimeIn = str(get('taxregime', 'regime')).toLowerCase();
            const regime: DeclRow['regime'] = regimeIn.startsWith('old') ? 'Old' : regimeIn.startsWith('new') ? 'New' : '';
            if (!regime) issues.push({ level: 'error', msg: regimeIn ? 'Tax Regime must be Old or New' : 'Tax Regime is missing' });

            const sectionIn = str(get('section'));
            const sectionCode = sectionIn ? normalizeSection(sectionIn) : '';
            const section = sectionByCode.get(sectionCode);
            if (!sectionIn) issues.push({ level: 'error', msg: 'Section is missing' });
            else if (!section) issues.push({ level: 'error', msg: `Section "${sectionIn}" is not valid` });

            let investmentType = str(get('investmenttype', 'investment', 'subtype'));
            if (section) {
                if (!investmentType && section.options.length === 1) investmentType = section.options[0];
                const matched = matchOption(investmentType, section.options);
                if (!investmentType) issues.push({ level: 'error', msg: 'Investment Type is missing' });
                else if (!matched) issues.push({ level: 'error', msg: `Investment Type is not valid for ${section.code}` });
                else investmentType = matched;
            }

            const declaredIn = parseAmount(get('declaredamount', 'amount'));
            const declared = declaredIn.value;
            if (declaredIn.blank) issues.push({ level: 'error', msg: 'Declared Amount is missing' });
            else if (declared === null || declared < 0) issues.push({ level: 'error', msg: 'Declared Amount must be a positive number' });
            else if (declared === 0) issues.push({ level: 'warning', msg: 'Declared Amount is 0' });

            const statusIn = str(get('status')).toLowerCase();
            const status: DeclRow['status'] = statusIn === 'approved' ? 'Approved' : 'Pending';
            if (statusIn && statusIn !== 'approved' && statusIn !== 'pending') {
                issues.push({ level: 'error', msg: 'Status must be Pending or Approved' });
            }

            const approvedIn = parseAmount(get('approvedamount'));
            let approved = approvedIn.value;
            if (!approvedIn.blank && (approved === null || approved < 0)) issues.push({ level: 'error', msg: 'Approved Amount must be a positive number' });
            else if (approved !== null && declared !== null && approved > declared) issues.push({ level: 'error', msg: 'Approved Amount is more than the Declared Amount' });
            if (approvedIn.blank && status === 'Approved') approved = declared;

            if (regime === 'New' && section && !(section.code === '80CCD' && investmentType.startsWith('80CCD(2)'))) {
                issues.push({ level: 'error', msg: 'Not allowed in the New regime (only 80CCD(2) Employer NPS is allowed)' });
            }

            const rentIn = parseAmount(get('monthlyrenthra', 'monthlyrent'));
            const landlordPan = str(get('landlordpanhra', 'landlordpan')).toUpperCase();
            const metro = str(get('metrocityhra', 'metrocity', 'metro'));
            if (sectionCode === 'HRA') {
                if (!rentIn.blank && (rentIn.value === null || rentIn.value < 0)) issues.push({ level: 'error', msg: 'Monthly Rent must be a positive number' });
                const yearlyRent = rentIn.value !== null ? rentIn.value * 12 : (declared || 0);
                if (yearlyRent > RENT_PAN_THRESHOLD && !landlordPan) {
                    issues.push({ level: 'error', msg: 'Landlord PAN is required when yearly rent is above ₹1,00,000' });
                }
                if (landlordPan && !PAN_REGEX.test(landlordPan)) issues.push({ level: 'error', msg: 'Landlord PAN format is not valid (e.g. ABCDE1234F)' });
                if (metro && !/^(yes|no|y|n)$/i.test(metro)) issues.push({ level: 'warning', msg: 'Metro City should be Yes or No' });
            }

            rows.push({
                rowNo: idx + 2, raw, employeeId, employeeName, regime, sectionCode, investmentType,
                declared, approved, status, remarks: str(get('remarks')),
                monthlyRent: rentIn.value, landlordPan, metro, conflict: false, issues
            });
        });

        // Checks across rows
        const seen = new Map<string, number>();
        rows.forEach(r => {
            if (!r.employeeId || !r.sectionCode || !r.investmentType) return;
            const key = `${r.employeeId}|${r.sectionCode}|${r.investmentType}`;
            if (seen.has(key)) r.issues.push({ level: 'error', msg: `Duplicate of row ${seen.get(key)}` });
            else seen.set(key, r.rowNo);
        });

        const byEmployee = new Map<string, DeclRow[]>();
        rows.forEach(r => { if (r.employeeId) byEmployee.set(r.employeeId, [...(byEmployee.get(r.employeeId) || []), r]); });
        byEmployee.forEach((empRows, empId) => {
            const regimes = new Set(empRows.map(r => r.regime).filter(Boolean));
            if (regimes.size > 1) empRows.forEach(r => r.issues.push({ level: 'error', msg: 'Different tax regimes for the same employee in this file' }));
            const systemRegime = declarations.find(d => d.employee_id === empId)?.regime;
            if (regimes.size === 1 && systemRegime && !regimes.has(systemRegime)) {
                empRows.forEach(r => r.issues.push({ level: 'warning', msg: `System has ${systemRegime} regime for this employee` }));
            }
            Object.entries(SECTION_LIMITS).forEach(([code, limit]) => {
                const secRows = empRows.filter(r => r.sectionCode === code);
                const total = secRows.reduce((s, r) => s + (r.declared || 0), 0);
                if (total > limit) secRows.forEach(r => r.issues.push({ level: 'warning', msg: `${code} total ${formatINR(total)} is above the ${formatINR(limit)} limit` }));
            });
            const nps1b = empRows.filter(r => r.investmentType.startsWith('80CCD(1B)'));
            const npsTotal = nps1b.reduce((s, r) => s + (r.declared || 0), 0);
            if (npsTotal > 50000) nps1b.forEach(r => r.issues.push({ level: 'warning', msg: `80CCD(1B) total ${formatINR(npsTotal)} is above the ₹50,000 limit` }));
        });

        rows.forEach(r => {
            if (!r.employeeId || !r.sectionCode) return;
            const type = savedTypeOf(r.sectionCode);
            r.conflict = declarations.some(d => d.employee_id === r.employeeId && d.type === type && (!(d as any).financial_year || (d as any).financial_year === financialYear));
        });
        return rows;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rawDeclRows, allEmployees, sectionByCode, declarations, financialYear]);

    // --- Validation: TDS ---

    const tdsRows: TdsRow[] = useMemo(() => {
        const rows: TdsRow[] = [];
        const start = fyStartYear(financialYear);
        const now = new Date();
        const currentKey = monthKeyOf(now.getFullYear(), now.getMonth());

        rawTdsRows.forEach((raw, idx) => {
            const get = pick(raw);
            const employeeIdIn = str(get('employeeid', 'empid', 'employeecode'));
            const filled = ['month', 'source', 'grosssalary', 'tdsdeducted', 'previousemployername', 'previousemployertan'].some(k => str(get(k)) !== '');
            if (!filled) return;

            const issues: Issue[] = [];
            const employeeName = checkEmployee(employeeIdIn, str(get('employeename', 'name')), issues);
            const employeeId = allEmployees.get(employeeIdIn.toUpperCase())?.id || employeeIdIn;

            const monthIn = get('month');
            const parsed = parseMonth(monthIn, financialYear);
            let monthKey = '';
            let monthLabel = str(monthIn);
            if (!str(monthIn)) issues.push({ level: 'error', msg: 'Month is missing' });
            else if (!parsed) issues.push({ level: 'error', msg: `Month should look like Apr-${start}` });
            else {
                monthKey = monthKeyOf(parsed.y, parsed.m);
                monthLabel = monthLabelOf(parsed.y, parsed.m);
                if (monthKey < monthKeyOf(start, 3) || monthKey > monthKeyOf(start + 1, 2)) {
                    issues.push({ level: 'error', msg: `Month is outside FY ${financialYear}` });
                } else if (monthKey > currentKey) {
                    issues.push({ level: 'error', msg: 'Month is in the future' });
                }
            }

            const sourceIn = str(get('source')).toLowerCase();
            const source: TdsRow['source'] = sourceIn.startsWith('prev') ? 'Previous Employer' : sourceIn.startsWith('curr') ? 'Current Employer' : '';
            if (!source) issues.push({ level: 'error', msg: sourceIn ? 'Source must be Current Employer or Previous Employer' : 'Source is missing' });

            const tdsIn = parseAmount(get('tdsdeducted', 'tds'));
            if (tdsIn.blank) issues.push({ level: 'error', msg: 'TDS Deducted is missing' });
            else if (tdsIn.value === null || tdsIn.value < 0) issues.push({ level: 'error', msg: 'TDS Deducted must be a positive number' });

            const grossIn = parseAmount(get('grosssalary', 'gross'));
            if (!grossIn.blank && (grossIn.value === null || grossIn.value < 0)) issues.push({ level: 'error', msg: 'Gross Salary must be a positive number' });
            else if (grossIn.value !== null && tdsIn.value !== null && tdsIn.value > grossIn.value) issues.push({ level: 'warning', msg: 'TDS is more than the Gross Salary' });

            const employerName = str(get('previousemployername', 'employername'));
            const employerTan = str(get('previousemployertan', 'employertan', 'tan')).toUpperCase();
            if (source === 'Previous Employer') {
                if (!employerName) issues.push({ level: 'error', msg: 'Previous Employer Name is required' });
                if (!employerTan) issues.push({ level: 'error', msg: 'Previous Employer TAN is required' });
                else if (!TAN_REGEX.test(employerTan)) issues.push({ level: 'error', msg: 'TAN format is not valid (e.g. ABCD12345E)' });
            }
            if (source === 'Current Employer' && monthKey && finalizedMonths.has(monthKey)) {
                issues.push({ level: 'error', msg: `Payroll for ${monthLabel} is already finalized here; its TDS comes from payroll` });
            }

            rows.push({
                rowNo: idx + 2, raw, employeeId, employeeName, monthKey, monthLabel, source,
                gross: grossIn.value, tds: tdsIn.value,
                employerName: source === 'Previous Employer' ? employerName : '',
                employerTan: source === 'Previous Employer' ? employerTan : '',
                conflict: false, issues
            });
        });

        const seen = new Map<string, number>();
        rows.forEach(r => {
            if (!r.employeeId || !r.monthKey || !r.source) return;
            const key = `${r.employeeId}|${r.monthKey}|${r.source}`;
            if (seen.has(key)) r.issues.push({ level: 'error', msg: `Duplicate of row ${seen.get(key)}` });
            else seen.set(key, r.rowNo);
            r.conflict = tdsRecords.some(t => t.employee_id === r.employeeId && t.month === r.monthKey && t.source === r.source);
        });
        return rows;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rawTdsRows, allEmployees, tdsRecords, financialYear, finalizedMonths]);

    // --- Counts ---

    const countOf = (rows: { issues: Issue[]; conflict: boolean }[]) => {
        const errors = rows.filter(r => rowResult(r.issues) === 'error').length;
        const warnings = rows.filter(r => rowResult(r.issues) === 'warning').length;
        const conflicts = rows.filter(r => r.conflict && rowResult(r.issues) !== 'error').length;
        const willImport = rows.filter(r => rowResult(r.issues) !== 'error' && (!r.conflict || conflictMode === 'REPLACE')).length;
        return { total: rows.length, errors, warnings, valid: rows.length - errors - warnings, conflicts, willImport };
    };
    const declCount = countOf(declRows);
    const tdsCount = countOf(tdsRows);
    const totalWillImport = declCount.willImport + tdsCount.willImport;
    const totalConflicts = declCount.conflicts + tdsCount.conflicts;
    const totalErrors = declCount.errors + tdsCount.errors;

    // --- Error file ---

    const downloadErrorFile = () => {
        const wb = XLSX.utils.book_new();
        const addSheet = (rows: (DeclRow | TdsRow)[], name: string) => {
            const errorRows = rows.filter(r => rowResult(r.issues) === 'error');
            if (errorRows.length === 0) return;
            const data = errorRows.map(r => ({
                ...r.raw,
                'Row in file': r.rowNo,
                Errors: r.issues.filter(i => i.level === 'error').map(i => i.msg).join('; ')
            }));
            XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), name);
        };
        addSheet(declRows, DECL_SHEET);
        addSheet(tdsRows, TDS_SHEET);
        XLSX.writeFile(wb, `${isDeclImport ? "Declarations" : "TDS_Deducted"}_Import_Errors_FY_${financialYear}.xlsx`);
    };

    // --- Import ---

    const handleImport = async () => {
        setIsImporting(true);
        const stamp = nowStamp();
        const batchId = `IMP-${Date.now()}`;
        const sectionName = (code: string) => sectionByCode.get(code)?.name || code;

        // One declaration per employee + section, built from all its rows
        const groups = new Map<string, DeclRow[]>();
        declRows.filter(r => rowResult(r.issues) !== 'error').forEach(r => {
            const key = `${r.employeeId}|${r.sectionCode}`;
            groups.set(key, [...(groups.get(key) || []), r]);
        });

        const newDeclarations: TaxDeclaration[] = [];
        let declCreated = 0, declUpdated = 0, declSkipped = 0, declRowsImported = 0, n = 0;
        groups.forEach(rows => {
            const first = rows[0];
            const type = savedTypeOf(first.sectionCode);
            const existing = declarations.find(d => d.employee_id === first.employeeId && d.type === type && (!(d as any).financial_year || (d as any).financial_year === financialYear));
            if (existing && conflictMode === 'SKIP') { declSkipped += rows.length; return; }
            declRowsImported += rows.length;

            const allApproved = rows.every(r => r.status === 'Approved');
            const amount = rows.reduce((s, r) => s + (r.declared || 0), 0);
            const approvedTotal = rows.reduce((s, r) => s + (r.approved ?? 0), 0);
            const hra = first.sectionCode === 'HRA' ? { monthlyRent: first.monthlyRent, landlordPan: first.landlordPan, metro: first.metro } : undefined;
            n += 1;
            newDeclarations.push({
                ...(existing || {}),
                id: existing?.id || `TX-${batchId}-${n}`,
                employee_id: first.employeeId,
                employee_name: first.employeeName,
                avatar_url: existing?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(first.employeeName.split(' ')[0] || first.employeeId)}`,
                type,
                type_label: sectionName(first.sectionCode),
                amount,
                approved_amount: allApproved ? approvedTotal : (rows.some(r => r.approved !== null) ? approvedTotal : undefined),
                submitted_date: stamp.date,
                proofs: existing?.proofs || [],
                status: allApproved ? 'Approved' : 'Pending',
                notes: rows.map(r => r.remarks).filter(Boolean).join('; '),
                created_by: existing?.created_by || 'HR Manager',
                created_at: existing?.created_at || stamp.dateTime,
                last_modified_by: 'HR Manager',
                last_modified_at: existing ? stamp.dateTime : undefined,
                ctc: existing?.ctc || '',
                regime: (first.regime || 'Old') as 'Old' | 'New',
                breakdown: rows.map(r => ({ label: r.investmentType, amount: r.declared || 0, ...(r.approved !== null ? { approved_amount: r.approved } : {}) })),
                source: 'Excel Import',
                financial_year: financialYear,
                ...(hra ? { hra_details: hra } : {})
            } as TaxDeclaration);
            if (existing) declUpdated += 1; else declCreated += 1;
        });

        const newTds: TdsRecord[] = [];
        let tdsCreated = 0, tdsUpdated = 0, tdsSkipped = 0;
        tdsRows.filter(r => rowResult(r.issues) !== 'error').forEach((r, i) => {
            const existing = tdsRecords.find(t => t.employee_id === r.employeeId && t.month === r.monthKey && t.source === r.source);
            if (existing && conflictMode === 'SKIP') { tdsSkipped += 1; return; }
            newTds.push({
                id: existing?.id || `${batchId}-${i + 1}`,
                employee_id: r.employeeId,
                employee_name: r.employeeName,
                financial_year: financialYear,
                month: r.monthKey,
                month_label: r.monthLabel,
                source: r.source as TdsRecord['source'],
                gross_salary: r.gross,
                tds_amount: r.tds || 0,
                employer_name: r.employerName,
                employer_tan: r.employerTan,
                imported_by: 'HR Manager',
                imported_at: stamp.iso,
                import_batch_id: batchId
            });
            if (existing) tdsUpdated += 1; else tdsCreated += 1;
        });

        const saved = await onImport({ declarations: newDeclarations, tdsRecords: newTds });
        setSummary({
            rowsImported: declRowsImported + tdsCreated + tdsUpdated,
            rowsSkipped: declSkipped + tdsSkipped,
            declCreated, declUpdated, declSkipped, declErrors: declCount.errors,
            tdsCreated, tdsUpdated, tdsSkipped, tdsErrors: tdsCount.errors,
            ...saved
        });
        setIsImporting(false);
        setStep(3);
    };

    // --- Small UI pieces ---

    const ResultBadge: React.FC<{ issues: Issue[]; conflict: boolean }> = ({ issues, conflict }) => {
        const result = rowResult(issues);
        return (
            <div className="flex flex-wrap items-center gap-1">
                {result === 'error' && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-rose-50 text-rose-700 border-rose-100"><AlertCircle size={10} /> Error</span>}
                {result === 'warning' && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-amber-50 text-amber-700 border-amber-100"><AlertTriangle size={10} /> Warning</span>}
                {result === 'valid' && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-emerald-50 text-emerald-700 border-emerald-100"><CheckCircle size={10} /> Valid</span>}
                {conflict && result !== 'error' && <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-sky-50 text-sky-700 border-sky-100">Already exists</span>}
            </div>
        );
    };

    const Messages: React.FC<{ issues: Issue[] }> = ({ issues }) => issues.length === 0 ? <span className="text-slate-300">—</span> : (
        <ul className="space-y-0.5">
            {issues.map((i, k) => (
                <li key={k} className={`text-[11px] leading-snug ${i.level === 'error' ? 'text-rose-600' : 'text-amber-700'}`}>{i.msg}</li>
            ))}
        </ul>
    );

    const filterRows = <T extends { issues: Issue[]; conflict: boolean }>(rows: T[]) => rows.filter(r => {
        const result = rowResult(r.issues);
        if (rowFilter === 'ERROR') return result === 'error';
        if (rowFilter === 'WARNING') return result === 'warning';
        if (rowFilter === 'CONFLICT') return r.conflict && result !== 'error';
        return true;
    });


    const activeCount = activeTab === 'DECL' ? declCount : tdsCount;
    const showResultsStep = step === 3 || isImporting;
    const stepperSteps = [
        { id: 1, label: 'Upload File' },
        { id: 2, label: 'Review Data' },
        { id: 3, label: 'Import Results' }
    ];
    const subtitle = showResultsStep
        ? 'Review the results of your import and download any failed records.'
        : step === 2
            ? 'Check each row before importing. Rows with errors will not be imported.'
            : isDeclImport
                ? 'Upload a filled template to import employee investment declarations.'
                : 'Upload a filled template to import TDS already deducted this financial year.';
    const failureCount = summary ? summary.declErrors + summary.tdsErrors : 0;

    const bullet = (text: React.ReactNode, key: number) => (
        <li key={key} className="flex items-start gap-3 text-xs text-slate-500 font-medium leading-relaxed">
            <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-2" />
            <span>{text}</span>
        </li>
    );

    return (
        <div className="fixed inset-0 top-[64px] z-[90] bg-slate-50 flex flex-col animate-in fade-in duration-200 overflow-hidden">
            {/* Header */}
            <div className="px-8 py-5 border-b border-slate-200 bg-white shadow-sm flex items-start justify-between relative shrink-0">
                <div className="flex items-start gap-4 w-full">
                    <div className="w-10 h-10 bg-[#444CE7] rounded-lg flex items-center justify-center text-white shrink-0 shadow-md shadow-[#444CE7]/20 mt-0.5">
                        <FileText size={20} />
                    </div>
                    <div className="w-full">
                        <div className="flex items-center gap-3">
                            <h3 className="text-xl font-bold text-slate-800">{importTitle}</h3>
                            <span className="text-[11px] font-bold text-[#444CE7] bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                                Step {showResultsStep ? 3 : step} of 3
                            </span>
                        </div>
                        <p className="text-sm text-slate-500 font-medium mt-1">{subtitle}</p>
                    </div>
                </div>
                {!isImporting && (
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors border border-slate-200 shadow-sm shrink-0" title="Close">
                        <X size={18} strokeWidth={2.5} />
                    </button>
                )}
            </div>

            {/* Stepper */}
            <div className="border-b border-slate-100 py-5 bg-white select-none shrink-0">
                <div className="flex items-center justify-between max-w-2xl mx-auto px-4 relative">
                    <div className="absolute left-8 right-8 top-3 h-[2px] bg-slate-100 -translate-y-1/2 -z-0">
                        <div
                            className="h-full bg-[#444CE7] transition-all duration-300"
                            style={{ width: showResultsStep ? '100%' : step === 2 ? '50%' : '0%' }}
                        />
                    </div>
                    {stepperSteps.map(s => {
                        const current = showResultsStep ? 3 : step;
                        const showDone = current > s.id || (step === 3 && s.id === 3 && !isImporting);
                        const showActive = current === s.id && !showDone;
                        return (
                            <div key={s.id} className="flex flex-col items-center relative z-10">
                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white transition-all duration-300 ${showActive || showDone ? 'border-[#444CE7] text-[#444CE7]' : 'border-slate-200 text-slate-400'}`}>
                                    {showDone ? (
                                        <Check size={12} strokeWidth={3} className="text-[#444CE7]" />
                                    ) : (
                                        <div className={`w-2.5 h-2.5 bg-[#444CE7] rounded-full transition-all duration-300 ${showActive ? 'opacity-100' : 'opacity-0 scale-50'}`} />
                                    )}
                                </div>
                                <span className={`text-[11px] mt-2 font-bold transition-all duration-300 ${showActive || showDone ? 'text-[#444CE7]' : 'text-slate-400'}`}>
                                    {s.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Body */}
            <div className="p-8 flex-grow overflow-y-auto min-h-[350px] bg-slate-50/20 flex flex-col">
                {isImporting ? (
                    <div className="flex flex-col items-center justify-center flex-1 min-h-[250px] animate-in fade-in duration-200 space-y-4">
                        <div className="relative w-16 h-16 flex items-center justify-center">
                            <div className="absolute inset-0 rounded-full border-[3px] border-slate-100" />
                            <div className="absolute inset-0 rounded-full border-[3px] border-t-[#444CE7] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                            <UploadCloud size={20} className="text-[#444CE7]" />
                        </div>
                        <div className="text-center space-y-1.5">
                            <h4 className="text-sm font-bold text-slate-800">Processing your import...</h4>
                            <p className="text-xs text-slate-400 font-semibold">This may take a moment. Please do not close this window.</p>
                        </div>
                        <div className="flex gap-1.5 justify-center pt-2">
                            <div className="w-2 h-2 bg-[#444CE7] rounded-full animate-bounce [animation-delay:-0.3s]" />
                            <div className="w-2 h-2 bg-[#444CE7] rounded-full animate-bounce [animation-delay:-0.15s]" />
                            <div className="w-2 h-2 bg-[#444CE7] rounded-full animate-bounce" />
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Step 1: Upload File */}
                        {step === 1 && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-auto">
                                {/* Left Side */}
                                <div className="lg:col-span-7 space-y-5">
                                    <div>
                                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-3">Financial Year</h4>
                                        <div className="relative max-w-xs">
                                            <select
                                                value={financialYear}
                                                onChange={e => setFinancialYear(e.target.value)}
                                                className="w-full pl-4 pr-10 py-2.5 border-2 border-slate-200 rounded-md text-sm font-bold text-slate-800 bg-white appearance-none focus:outline-none focus:border-[#444CE7] cursor-pointer"
                                            >
                                                {fyOptions.map(fy => <option key={fy} value={fy}>FY {fy}</option>)}
                                            </select>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                        </div>
                                    </div>

                                    {/* Drag & Drop Box */}
                                    <div
                                        onDragOver={e => e.preventDefault()}
                                        onDrop={e => {
                                            e.preventDefault();
                                            if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
                                        }}
                                        className={`border-2 border-dashed rounded-md p-8 flex flex-col items-center justify-center text-center transition-all ${file
                                            ? 'border-emerald-300 bg-emerald-50/5 gap-4'
                                            : 'border-indigo-200 bg-indigo-50/5 gap-3 hover:bg-indigo-50/10'
                                            }`}
                                    >
                                        {file ? (
                                            <div className="flex flex-col items-center gap-4 animate-in fade-in duration-200 w-full">
                                                <div className="w-14 h-14 bg-emerald-100/60 rounded-xl flex items-center justify-center text-emerald-600 shadow-sm border border-emerald-200/50">
                                                    <FileSpreadsheet size={24} />
                                                </div>
                                                <div className="flex items-center justify-center gap-2 max-w-full">
                                                    <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                                                    <span className="text-sm font-bold text-slate-800 truncate px-1 max-w-[280px]" title={file.name}>{file.name}</span>
                                                </div>
                                                <p className="text-xs text-slate-400 font-semibold tracking-wide">
                                                    {(file.size / 1024).toFixed(1)} KB · {activeCount.total} row{activeCount.total === 1 ? '' : 's'} found · Ready to import
                                                </p>
                                                <button
                                                    onClick={e => { e.stopPropagation(); removeFile(); }}
                                                    className="px-4 py-2 border border-rose-200 bg-rose-50/40 hover:bg-rose-50/70 text-rose-600 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer mt-1"
                                                >
                                                    <Trash2 size={13} /> Remove file
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="w-12 h-12 bg-indigo-50 rounded-md flex items-center justify-center text-[#444CE7] shadow-sm border border-indigo-100">
                                                    {isParsing ? <Loader2 size={24} className="animate-spin" /> : <UploadCloud size={24} />}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-slate-700">{isParsing ? 'Reading file...' : 'Drag & drop your file here'}</p>
                                                    <p className="text-xs text-slate-400 mt-1 font-medium">or click the button below to browse from your computer</p>
                                                </div>
                                                <button
                                                    onClick={() => fileInputRef.current?.click()}
                                                    disabled={isParsing}
                                                    className="px-8 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-md font-bold text-sm shadow-md transition-all cursor-pointer mt-2 disabled:opacity-50"
                                                >
                                                    Browse Files
                                                </button>
                                                <p className="text-[10px] text-slate-400 font-bold tracking-tight mt-2">Max file size: 10 MB. Accepted formats: .xlsx, .xls and .csv.</p>
                                            </>
                                        )}
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
                                            className="hidden"
                                            accept=".csv,.xlsx,.xls"
                                        />
                                    </div>
                                    {parseError && (
                                        <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-md px-3 py-2">
                                            <AlertCircle size={14} /> {parseError}
                                        </div>
                                    )}

                                    {/* Override existing data */}
                                    <label className="flex items-center gap-3 mt-4 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={conflictMode === 'REPLACE'}
                                            onChange={e => setConflictMode(e.target.checked ? 'REPLACE' : 'SKIP')}
                                            className="rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7] cursor-pointer w-4 h-4"
                                        />
                                        <span className="text-sm font-bold text-slate-700 leading-none flex items-center gap-1.5">
                                            Override the existing data.
                                            <span className="relative group flex items-center">
                                                <Info size={14} className="text-slate-400 cursor-help hover:text-slate-600 transition-colors" />
                                                <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:block w-max max-w-xs bg-slate-800 text-white text-xs px-2 py-1.5 rounded shadow-lg z-10 whitespace-normal text-center font-normal">
                                                    {isDeclImport
                                                        ? "Checking this will replace an employee's existing declaration for the same section. Otherwise those rows are skipped."
                                                        : "Checking this will replace an employee's existing TDS for the same month and source. Otherwise those rows are skipped."}
                                                    <span className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-slate-800"></span>
                                                </span>
                                            </span>
                                        </span>
                                    </label>
                                </div>

                                {/* Right Side */}
                                <div className="lg:col-span-5 space-y-4">
                                    <div className="border border-indigo-100 bg-indigo-50/10 rounded-md p-4 flex items-center gap-4">
                                        <div className="w-10 h-10 bg-[#444CE7] rounded-md flex items-center justify-center text-white shrink-0 shadow-md shadow-[#444CE7]/10">
                                            <FileSpreadsheet size={20} />
                                        </div>
                                        <div className="flex-grow">
                                            <h5 className="text-xs font-bold text-slate-800">Sample Template</h5>
                                            <p className="text-[10px] text-slate-400 font-medium">{isDeclImport ? 'Declarations' : 'TDS Deducted'} sheet with an example, FY {financialYear}</p>
                                        </div>
                                        <button
                                            onClick={downloadTemplate}
                                            className="px-5 py-2.5 bg-white hover:bg-slate-50 text-[#444CE7] border border-indigo-200 rounded-md text-sm font-bold transition-all shrink-0 shadow-sm"
                                        >
                                            Download Template
                                        </button>
                                    </div>

                                    <div className="border border-slate-200 rounded-md p-5 space-y-4 bg-white">
                                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Instructions</h4>
                                        <ul className="space-y-3 pl-1">
                                            {[
                                                'Do not change the column names provided in the sample Excel template.',
                                                <>Columns marked with <span className="text-rose-500 font-bold">*</span> are mandatory fields.</>,
                                                ...(isDeclImport ? [
                                                    <>Fill the <span className="font-semibold text-slate-700">Declarations</span> sheet with one row per investment, e.g. LIC and PPF are two 80C rows. The allowed sections and investment types are listed in the Instructions sheet.</>,
                                                    'Choose the Section first; the Investment Type dropdown then shows only that section\'s options.',
                                                    'In the New regime only 80CCD(2) – Employer NPS Contribution is allowed.'
                                                ] : [
                                                    <>Fill the <span className="font-semibold text-slate-700">TDS Deducted</span> sheet with TDS already deducted this financial year, one row per employee per month. Previous employer rows need the employer name and TAN.</>,
                                                    'Months whose payroll is already finalized in this system cannot be imported; their TDS comes from payroll.'
                                                ]),
                                                <>See the <span className="font-semibold text-slate-700">Example</span> sheet in the template for a filled sample.</>,
                                                'You will see every row with its errors and warnings before anything is saved. Rows with errors are not imported.'
                                            ].map((t, i) => bullet(t, i))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Review Data */}
                        {step === 2 && (
                            <div className="w-full flex flex-col min-h-[450px]">
                                <div className="flex-1 min-w-0 flex flex-col bg-white border border-slate-200 rounded-lg shadow-sm">
                                    <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
                                        <div className="flex items-center gap-4 flex-wrap">
                                            <h4 className="text-[15px] font-bold text-slate-800">Review Data</h4>
                                            <span className="text-xs text-slate-500 font-medium mt-0.5">{activeCount.total} {isDeclImport ? 'declaration' : 'TDS'} row{activeCount.total === 1 ? '' : 's'} {file ? `in ${file.name}` : '(demo data, no file selected)'}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {([['ALL', `All (${activeCount.total})`, ''], ['ERROR', `Errors (${activeCount.errors})`, 'bg-rose-500'], ['WARNING', `Warnings (${activeCount.warnings})`, 'bg-amber-500'], ['CONFLICT', `Already exist (${activeCount.conflicts})`, 'bg-blue-500']] as const).map(([key, label, dot]) => (
                                                <button key={key} onClick={() => setRowFilter(key)} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${rowFilter === key ? 'bg-[#EEF2FF] text-[#444CE7] border-[#444CE7]/30' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
                                                    {dot && <span className={`w-2 h-2 rounded-full ${dot}`} />}{label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex-1 overflow-auto p-4 max-h-[55vh]">
                                        {activeTab === 'DECL' ? (
                                            <table className="w-full text-sm text-left">
                                                <thead>
                                                    <tr className="text-xs font-bold text-slate-400 border-b border-slate-100">
                                                        <th className="pb-3 px-3 font-semibold uppercase">Row</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Employee</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Regime</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Section · Investment Type</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase text-right">Declared</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase text-right">Approved</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Status</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Result</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase min-w-[220px]">Messages</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50">
                                                    {filterRows(declRows).map(r => (
                                                        <tr key={r.rowNo} className={`transition-colors ${rowResult(r.issues) === 'error' ? 'bg-rose-50/40' : 'hover:bg-slate-50/50'}`}>
                                                            <td className="py-3 px-3 text-slate-400 font-medium">{String(r.rowNo).padStart(2, '0')}</td>
                                                            <td className="py-3 px-3">
                                                                <div className="font-semibold text-slate-700">{r.employeeName || '—'}</div>
                                                                <div className="text-[11px] text-slate-400 font-mono">{r.employeeId || '—'}</div>
                                                            </td>
                                                            <td className="py-3 px-3 text-slate-600">{r.regime || '—'}</td>
                                                            <td className="py-3 px-3">
                                                                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#444CE7] font-bold text-xs border border-blue-100">{r.sectionCode || '—'}</span>
                                                                <span className="ml-2 text-slate-600 text-xs">{r.investmentType || '—'}</span>
                                                            </td>
                                                            <td className="py-3 px-3 text-right font-semibold text-slate-700">{formatINR(r.declared)}</td>
                                                            <td className="py-3 px-3 text-right font-semibold text-emerald-700">{formatINR(r.approved)}</td>
                                                            <td className="py-3 px-3 text-slate-600">{r.status}</td>
                                                            <td className="py-3 px-3"><ResultBadge issues={r.issues} conflict={r.conflict} /></td>
                                                            <td className="py-3 px-3"><Messages issues={r.issues} /></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        ) : (
                                            <table className="w-full text-sm text-left">
                                                <thead>
                                                    <tr className="text-xs font-bold text-slate-400 border-b border-slate-100">
                                                        <th className="pb-3 px-3 font-semibold uppercase">Row</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Employee</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Month</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Source</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase text-right">Gross Salary</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase text-right">TDS Deducted</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Previous Employer</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase">Result</th>
                                                        <th className="pb-3 px-3 font-semibold uppercase min-w-[220px]">Messages</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50">
                                                    {filterRows(tdsRows).map(r => (
                                                        <tr key={r.rowNo} className={`transition-colors ${rowResult(r.issues) === 'error' ? 'bg-rose-50/40' : 'hover:bg-slate-50/50'}`}>
                                                            <td className="py-3 px-3 text-slate-400 font-medium">{String(r.rowNo).padStart(2, '0')}</td>
                                                            <td className="py-3 px-3">
                                                                <div className="font-semibold text-slate-700">{r.employeeName || '—'}</div>
                                                                <div className="text-[11px] text-slate-400 font-mono">{r.employeeId || '—'}</div>
                                                            </td>
                                                            <td className="py-3 px-3 text-slate-600">{r.monthLabel || '—'}</td>
                                                            <td className="py-3 px-3 text-slate-600">{r.source || '—'}</td>
                                                            <td className="py-3 px-3 text-right text-slate-600">{formatINR(r.gross)}</td>
                                                            <td className="py-3 px-3 text-right font-semibold text-slate-800">{formatINR(r.tds)}</td>
                                                            <td className="py-3 px-3 text-slate-600 text-xs">
                                                                {r.employerName ? <><div>{r.employerName}</div><div className="text-[11px] text-slate-400 font-mono">{r.employerTan}</div></> : '—'}
                                                            </td>
                                                            <td className="py-3 px-3"><ResultBadge issues={r.issues} conflict={r.conflict} /></td>
                                                            <td className="py-3 px-3"><Messages issues={r.issues} /></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        )}
                                        {(activeTab === 'DECL' ? filterRows(declRows) : filterRows(tdsRows)).length === 0 && (
                                            <div className="px-6 py-12 text-center text-sm text-slate-400 font-medium">
                                                {activeCount.total === 0 ? `This file has no ${activeTab === 'DECL' ? 'declaration' : 'TDS'} rows.` : 'No rows match this filter.'}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Import Results */}
                        {step === 3 && summary && (
                            <div className="w-full space-y-6 animate-in fade-in duration-300 my-auto">
                                {failureCount > 0 ? (
                                    <div className="w-full bg-amber-50/50 border border-amber-200 rounded-md p-4 flex items-center gap-3.5 shadow-sm">
                                        <div className="p-1 bg-amber-100 rounded-full text-amber-600 shrink-0"><Info size={18} /></div>
                                        <div className="text-sm font-semibold text-amber-800">Some records failed to import. Please review and correct them.</div>
                                    </div>
                                ) : (
                                    <div className="w-full bg-emerald-50/50 border border-emerald-200 rounded-md p-4 flex items-center gap-3.5 shadow-sm">
                                        <div className="p-1 bg-emerald-100 rounded-full text-emerald-600 shrink-0"><CheckCircle size={18} /></div>
                                        <div className="text-sm font-semibold text-emerald-800">All records imported successfully!</div>
                                    </div>
                                )}

                                {(!summary.declarationsSaved || !summary.tdsSaved) && (
                                    <div className="w-full bg-amber-50/50 border border-amber-200 rounded-md p-4 flex items-center gap-3.5 shadow-sm">
                                        <div className="p-1 bg-amber-100 rounded-full text-amber-600 shrink-0"><AlertTriangle size={18} /></div>
                                        <div className="text-sm font-semibold text-amber-800">
                                            {!summary.declarationsSaved && !summary.tdsSaved ? 'The database could not be reached, so this data' : !summary.declarationsSaved ? 'The declarations could not be saved to the database, so they' : 'The TDS records could not be saved to the database, so they'}
                                            {' '}are only on this screen for now and will be lost if you refresh the page.
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="border border-slate-200 bg-white rounded-md p-6 flex items-center gap-5 shadow-sm">
                                        <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100/50 shrink-0">
                                            <Check size={28} strokeWidth={3} />
                                        </div>
                                        <div>
                                            <div className="text-sm font-bold text-slate-700 leading-tight">{summary.rowsImported} record(s) imported successfully.</div>
                                            <div className="text-xs text-slate-400 font-medium mt-1.5 leading-relaxed">
                                                {isDeclImport
                                                    ? <>{summary.declCreated} declaration{summary.declCreated === 1 ? '' : 's'} added, {summary.declUpdated} replaced</>
                                                    : <>{summary.tdsCreated} TDS record{summary.tdsCreated === 1 ? '' : 's'} added, {summary.tdsUpdated} replaced</>}
                                                {summary.rowsSkipped > 0 && <> · {summary.rowsSkipped} skipped (already existed)</>}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border border-slate-200 bg-white rounded-md p-6 flex flex-col justify-center gap-3 shadow-sm min-h-[110px]">
                                        <div className="flex items-center gap-5">
                                            <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 border border-rose-100/50 shrink-0">
                                                <X size={28} strokeWidth={3} />
                                            </div>
                                            <div className="text-sm font-bold text-slate-700 leading-tight">{failureCount} record(s) failed to import.</div>
                                        </div>
                                        {failureCount > 0 && (
                                            <div className="pl-21">
                                                <button
                                                    onClick={downloadErrorFile}
                                                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-md text-xs transition-all flex items-center gap-2 mt-1 cursor-pointer"
                                                >
                                                    <Download size={14} /> Download Failed Records
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Footer */}
            {!isImporting && (
                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center gap-3 shrink-0">
                    <div className="text-xs text-slate-500 font-medium">
                        {step === 2 && totalErrors > 0 && <><b className="text-rose-600">{totalErrors} row{totalErrors === 1 ? '' : 's'} with errors</b> will not be imported.</>}
                    </div>
                    <div className="flex gap-3">
                        {step === 1 && (
                            <button
                                onClick={() => { if (!file) loadDemoRows(); setStep(2); }}
                                disabled={isParsing}
                                className="px-8 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold rounded-md transition-all text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed animate-in fade-in cursor-pointer"
                            >
                                Import
                            </button>
                        )}
                        {step === 2 && (
                            <>
                                <button
                                    onClick={() => setStep(1)}
                                    className="px-6 py-2.5 bg-transparent text-[#444CE7] font-bold rounded-md text-sm hover:bg-[#EEF2FF] transition-colors border border-transparent hover:border-[#444CE7]/20"
                                >
                                    Go Back
                                </button>
                                <button
                                    onClick={handleImport}
                                    disabled={totalWillImport === 0}
                                    className="px-8 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold rounded-md transition-all text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed animate-in fade-in cursor-pointer"
                                >
                                    Import {totalWillImport} Record{totalWillImport === 1 ? '' : 's'}
                                </button>
                            </>
                        )}
                        {step === 3 && (
                            <button
                                onClick={onClose}
                                className="px-8 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold rounded-md transition-all text-sm shadow-md animate-in fade-in cursor-pointer"
                            >
                                Done
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default TaxDataImport;
