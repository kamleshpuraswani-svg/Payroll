import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    Plus,
    Search,
    Edit2,
    Trash2,
    Download,
    X,
    Sigma,
    ChevronDown,
    Tag,
    FileText,
    Calculator,
    CheckCircle,
    Power,
    AlertTriangle,
    Check,
    Info,
    Lock,
    Building2,
    ChevronLeft,
    ChevronRight,
    ChevronDown as ChevronDownIcon,
    Clock,
    ArrowLeft,
    Filter,
    Upload,
    Settings,
    GripVertical,
    Save
} from 'lucide-react';
import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { supabase } from '../services/supabaseClient';
import { formatAuditUser } from './auditUtils';

interface ComponentChangeHistory {
    id: string;
    timestamp: string;
    changedBy: string;
    field: string;
    oldValue: string;
    newValue: string;
}

// Generate months spanning past, current, and upcoming years (unrestricted)
const generateEffectiveMonths = (): string[] => {
    const months: string[] = [];
    const now = new Date();
    const startYear = Math.min(2024, now.getFullYear() - 2);
    const endYear = Math.max(2028, now.getFullYear() + 2);
    for (let y = startYear; y <= endYear; y++) {
        for (let m = 0; m < 12; m++) {
            const d = new Date(y, m, 1);
            months.push(d.toLocaleString('en-IN', { month: 'long', year: 'numeric' }));
        }
    }
    return months;
};
const EFFECTIVE_MONTHS = generateEffectiveMonths();

// Converts display strings like "April 2026" to ISO date "2026-04-01" for DB storage
const toISOEffectiveDate = (monthStr: string): string | null => {
    if (!monthStr) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(monthStr)) return monthStr; // already ISO
    const d = new Date(`1 ${monthStr}`);
    if (isNaN(d.getTime())) return null;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}-01`;
};

// Converts ISO date like "2026-04-01" back to display string "April 2026"
const fromISOEffectiveDate = (dateStr?: string | null, fallback?: string): string => {
    const defaultVal = fallback || new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    if (!dateStr) return defaultVal;
    const d = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(`${dateStr}T00:00:00`) : new Date(`1 ${dateStr}`);
    if (isNaN(d.getTime())) return defaultVal;
    return d.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
};

const isProtectedSalaryComponent = (item?: { name?: string; isSystem?: boolean } | null): boolean => {
    if (!item) return false;
    const normalized = (item.name || '').trim().toLowerCase();
    return Boolean(item.isSystem || normalized === 'basic' || normalized === 'basic salary' || normalized === 'leave encashment');
};

interface SalaryComponent {
    id: string;
    name: string;
    type: 'Fixed Pay' | 'Variable Pay';
    calculation: string;
    taxable: 'Fully Taxable' | 'Partially Exempt' | 'Fully Exempt' | 'Tax Deductible';
    status: boolean;
    category: 'Earnings' | 'Deductions' | 'Benefits' | 'Reimbursements';
    // Additional fields for editing context
    amountOrPercent?: string;
    minAmount?: string;
    calcMethod?: 'Flat' | 'Percentage' | 'PercentOfCTC' | 'PercentOfGross' | 'Balancing';
    payslipName?: string;
    frequency?: 'One-time' | 'Recurring';
    // New fields for Earnings list view
    considerEPF?: boolean;
    considerESI?: boolean;
    considerGratuity?: boolean;
    lastModified?: string;
    created?: string;
    createdAt?: string;
    updatedAt?: string;
    effectiveDate?: string;
    deductionType?: 'Statutory' | 'Non-Statutory';
    showInPayslip?: boolean;
    isSystem?: boolean;
    targetId?: string;
    targetType?: 'Paygroup' | 'BusinessUnit';
    isProRata?: boolean;
    includeMonthlyPayout?: boolean;
    prorateDojDol?: boolean;
    includeInFirstSalaryDeduction?: boolean;
    includeArrears?: boolean;
    deductionTiming?: 'Pre-tax' | 'Post-tax';
    roundOffSetting?: 'Floor' | 'Ceiling';
    taxComputation?: 'Proportionally' | 'Pay month';
    incomeTaxSection?: string;
    sectionMaxLimit?: string;
    nonTaxableLimit?: string;
    includeInCTC?: boolean;
    includeInGross?: boolean;
    includeInPayout?: boolean;
    includeInFirstSalary?: boolean;
    considerPT?: boolean;
    considerLWF?: boolean;
    considerLeaveEncashment?: boolean;
    showOnSalaryRegister?: boolean;
    showRateOnSalarySlip?: boolean;
    history?: ComponentChangeHistory[];
}

const BUSINESS_UNITS = [
    "MindInventory",
    "300 Minds",
    "CollabCRM"
];

interface AddEarningFormProps {
    onCancel: () => void;
    onSave: (data: Partial<SalaryComponent>) => void;
    initialData?: SalaryComponent | null;
    paygroups: any[];
    selectedTarget: string;
}

interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: React.ReactNode;
    confirmLabel: string;
    isDanger?: boolean;
}

// --- Mock Data ---
const INITIAL_DATA: SalaryComponent[] = [
    // Earnings
    {
        id: '1',
        name: 'Basic',
        type: 'Fixed Pay',
        calculation: '50% of CTC',
        taxable: 'Fully Taxable',
        status: true,
        category: 'Earnings',
        amountOrPercent: '50',
        calcMethod: 'Percentage',
        payslipName: 'Basic',
        considerEPF: true,
        considerESI: true,
        isSystem: true,
        lastModified: 'By Kamlesh P.\nAt 6:38 PM, Nov 17, 2025',
        created: 'By Kamlesh P.\nAt 5:38 PM, Nov 17, 2025',
        effectiveDate: '2025-04-01'
    },
    {
        id: 'leave-encashment',
        name: 'Leave Encashment',
        type: 'Variable Pay',
        calculation: 'As per encashment rules',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '0',
        calcMethod: 'Flat',
        payslipName: 'Leave Encashment',
        frequency: 'One-time',
        considerEPF: false,
        considerESI: false,
        isSystem: true,
        includeInCTC: false,
        includeInGross: true,
        includeInPayout: true,
        showInPayslip: true,
        showOnSalaryRegister: true,
        lastModified: 'By System',
        created: 'By System',
        effectiveDate: '2026-04-01'
    },
    {
        id: '2',
        name: 'House Rent Allowance',
        type: 'Fixed Pay',
        calculation: '50% of Basic',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '50',
        calcMethod: 'Percentage',
        payslipName: 'HRA',
        considerEPF: true,
        considerESI: true,
        lastModified: 'By Kamlesh P.\nAt 6:38 PM, Nov 17, 2025',
        created: 'By Kamlesh P.\nAt 5:38 PM, Nov 17, 2025',
        effectiveDate: '2025-04-01'
    },
    {
        id: '3',
        name: 'Fixed Allowance / Special Allowance',
        type: 'Fixed Pay',
        calculation: 'Flat Rs. 5000',
        taxable: 'Fully Taxable',
        status: true,
        category: 'Earnings',
        amountOrPercent: '5000',
        calcMethod: 'Flat',
        payslipName: 'Special Allow',
        considerEPF: true,
        considerESI: true,
        lastModified: 'By Kamlesh P.\nAt 6:38 PM, Nov 17, 2025',
        created: 'By Kamlesh P.\nAt 5:38 PM, Nov 17, 2025'
    },
    {
        id: '4',
        name: 'Conveyance Allowance',
        type: 'Fixed Pay',
        calculation: 'Flat ₹ 1,600 / month',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '1600',
        calcMethod: 'Flat',
        payslipName: 'Conveyance',
        considerEPF: false,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 10, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 10, 2025'
    },
    {
        id: '5',
        name: 'Medical Allowance',
        type: 'Fixed Pay',
        calculation: 'Flat ₹ 1,250 / month',
        taxable: 'Fully Taxable',
        status: true,
        category: 'Earnings',
        amountOrPercent: '1250',
        calcMethod: 'Flat',
        payslipName: 'Medical Allow',
        considerEPF: false,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 10, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 10, 2025'
    },
    {
        id: '6',
        name: 'Commission',
        type: 'Variable Pay',
        calculation: '10% of Basic',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '10',
        calcMethod: 'Percentage',
        payslipName: 'Commission',
        considerEPF: true,
        considerESI: true,
        lastModified: 'By Kamlesh P.\nAt 6:38 PM, Nov 17, 2025',
        created: 'By Kamlesh P.\nAt 5:38 PM, Nov 17, 2025'
    },
    {
        id: '17',
        name: 'Dearness Allowance',
        type: 'Fixed Pay',
        calculation: '15% of Basic',
        taxable: 'Fully Taxable',
        status: true,
        category: 'Earnings',
        amountOrPercent: '15',
        calcMethod: 'Percentage',
        payslipName: 'DA',
        considerEPF: true,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },
    {
        id: '18',
        name: 'Leave Travel Allowance',
        type: 'Fixed Pay',
        calculation: 'Flat ₹ 20,000 / year',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '20000',
        calcMethod: 'Flat',
        payslipName: 'LTA',
        considerEPF: false,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },
    {
        id: '19',
        name: 'Performance Bonus',
        type: 'Variable Pay',
        calculation: 'As per performance rating',
        taxable: 'Fully Taxable',
        status: true,
        category: 'Earnings',
        amountOrPercent: '0',
        calcMethod: 'Flat',
        payslipName: 'Perf Bonus',
        considerEPF: true,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },
    {
        id: '20',
        name: 'Overtime Allowance',
        type: 'Variable Pay',
        calculation: 'As per OT hours',
        taxable: 'Fully Taxable',
        status: true,
        category: 'Earnings',
        amountOrPercent: '0',
        calcMethod: 'Flat',
        payslipName: 'OT Allow',
        considerEPF: true,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },
    {
        id: '21',
        name: 'Night Shift Allowance',
        type: 'Fixed Pay',
        calculation: 'Flat ₹ 500 / shift',
        taxable: 'Fully Taxable',
        status: true,
        category: 'Earnings',
        amountOrPercent: '500',
        calcMethod: 'Flat',
        payslipName: 'Night Shift',
        considerEPF: false,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },
    {
        id: '22',
        name: 'Children Education Allowance',
        type: 'Fixed Pay',
        calculation: '₹ 100 / month per child',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '100',
        calcMethod: 'Flat',
        payslipName: 'CEA',
        considerEPF: false,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },
    {
        id: '23',
        name: 'Hostel Allowance',
        type: 'Fixed Pay',
        calculation: '₹ 300 / month per child',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '300',
        calcMethod: 'Flat',
        payslipName: 'Hostel',
        considerEPF: false,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },
    {
        id: '24',
        name: 'Telephone Allowance',
        type: 'Fixed Pay',
        calculation: 'Flat ₹ 500 / month',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '500',
        calcMethod: 'Flat',
        payslipName: 'Telephone',
        considerEPF: false,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },
    {
        id: '25',
        name: 'Internet Allowance',
        type: 'Fixed Pay',
        calculation: 'Flat ₹ 1,000 / month',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '1000',
        calcMethod: 'Flat',
        payslipName: 'Internet',
        considerEPF: false,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },
    {
        id: '26',
        name: 'Uniform Allowance',
        type: 'Fixed Pay',
        calculation: 'Flat ₹ 2,000 / year',
        taxable: 'Partially Exempt',
        status: true,
        category: 'Earnings',
        amountOrPercent: '2000',
        calcMethod: 'Flat',
        payslipName: 'Uniform',
        considerEPF: false,
        considerESI: true,
        lastModified: 'By Admin\nAt 10:00 AM, Nov 12, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 12, 2025'
    },

    // Deductions
    {
        id: '7',
        name: 'Provident Fund (Employee)',
        type: 'Fixed Deduction',
        calculation: '12% of Basic',
        taxable: 'Tax Deductible Sec 80C',
        status: true,
        category: 'Deductions',
        amountOrPercent: '12',
        calcMethod: 'Percentage',
        payslipName: 'EPF',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '8',
        name: 'Professional Tax (PT)',
        type: 'Statutory Deduction',
        calculation: 'State Slabs (Max ₹250/mo)',
        taxable: 'Tax Deductible Sec 16',
        status: true,
        category: 'Deductions',
        amountOrPercent: '200',
        calcMethod: 'Flat',
        payslipName: 'Professional Tax',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '9',
        name: 'Employee State Insurance (ESI)',
        type: 'Statutory Deduction',
        calculation: '0.75% of Gross Pay',
        taxable: 'Tax Exempt',
        status: true,
        category: 'Deductions',
        amountOrPercent: '0.75',
        calcMethod: 'Percentage',
        payslipName: 'ESI',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '10',
        name: 'Income Tax (TDS)',
        type: 'Tax Deduction',
        calculation: 'As per Tax Regime Slabs',
        taxable: 'Tax Deduction',
        status: true,
        category: 'Deductions',
        amountOrPercent: '0',
        calcMethod: 'Flat',
        payslipName: 'TDS / Income Tax',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '27',
        name: 'Provident Fund (Employer)',
        type: 'Fixed Deduction',
        calculation: '12% of Basic',
        taxable: 'Tax Deductible Sec 80C',
        status: true,
        category: 'Deductions',
        amountOrPercent: '12',
        calcMethod: 'Percentage',
        payslipName: 'EPF Employer',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '28',
        name: 'Employee State Insurance (Employer)',
        type: 'Statutory Deduction',
        calculation: '3.25% of Gross Pay',
        taxable: 'Tax Exempt',
        status: true,
        category: 'Deductions',
        amountOrPercent: '3.25',
        calcMethod: 'Percentage',
        payslipName: 'ESI Employer',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '29',
        name: 'Labour Welfare Fund',
        type: 'Statutory Deduction',
        calculation: 'State Slabs',
        taxable: 'Tax Exempt',
        status: true,
        category: 'Deductions',
        amountOrPercent: '12',
        calcMethod: 'Flat',
        payslipName: 'LWF',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '30',
        name: 'Gratuity',
        type: 'Fixed Deduction',
        calculation: '4.81% of Basic',
        taxable: 'Tax Exempt',
        status: true,
        category: 'Deductions',
        amountOrPercent: '4.81',
        calcMethod: 'Percentage',
        payslipName: 'Gratuity',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '31',
        name: 'NPS (Employee)',
        type: 'Fixed Deduction',
        calculation: '10% of Basic',
        taxable: 'Tax Deductible Sec 80CCD',
        status: true,
        category: 'Deductions',
        amountOrPercent: '10',
        calcMethod: 'Percentage',
        payslipName: 'NPS',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '32',
        name: 'Health Insurance Premium',
        type: 'Fixed Deduction',
        calculation: 'As per policy',
        taxable: 'Tax Deductible Sec 80D',
        status: true,
        category: 'Deductions',
        amountOrPercent: '0',
        calcMethod: 'Flat',
        payslipName: 'Health Ins',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '33',
        name: 'Loan Recovery',
        type: 'Variable Deduction',
        calculation: 'As per loan schedule',
        taxable: 'Tax Exempt',
        status: true,
        category: 'Deductions',
        amountOrPercent: '0',
        calcMethod: 'Flat',
        payslipName: 'Loan Recov',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '34',
        name: 'Advance Recovery',
        type: 'Variable Deduction',
        calculation: 'As per advance schedule',
        taxable: 'Tax Exempt',
        status: true,
        category: 'Deductions',
        amountOrPercent: '0',
        calcMethod: 'Flat',
        payslipName: 'Adv Recov',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '35',
        name: 'Uniform Allowance Recovery',
        type: 'Fixed Deduction',
        calculation: 'Flat ₹ 100 / month',
        taxable: 'Tax Exempt',
        status: true,
        category: 'Deductions',
        amountOrPercent: '100',
        calcMethod: 'Flat',
        payslipName: 'Uniform Rec',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },
    {
        id: '36',
        name: 'Food Coupon Recovery',
        type: 'Fixed Deduction',
        calculation: 'As per coupon value',
        taxable: 'Tax Exempt',
        status: true,
        category: 'Deductions',
        amountOrPercent: '0',
        calcMethod: 'Flat',
        payslipName: 'Food Coupon',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 15, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 15, 2025'
    },


    // Benefits (Data kept for future use, tab hidden)
    { id: '11', name: 'Provident Fund (Employer)', type: 'Variable Pay', calculation: '12% of Basic', taxable: 'Fully Exempt', status: true, category: 'Benefits' },
    { id: '37', name: 'Employee State Insurance (Employer)', type: 'Variable Pay', calculation: '3.25% of Gross', taxable: 'Fully Exempt', status: true, category: 'Benefits' },
    { id: '38', name: 'Gratuity', type: 'Variable Pay', calculation: '4.81% of Basic', taxable: 'Fully Exempt', status: true, category: 'Benefits' },
    { id: '39', name: 'NPS (Employer)', type: 'Variable Pay', calculation: '10% of Basic', taxable: 'Fully Exempt', status: true, category: 'Benefits' },
    { id: '40', name: 'Superannuation', type: 'Variable Pay', calculation: '15% of Basic', taxable: 'Fully Exempt', status: true, category: 'Benefits' },

    // Reimbursements
    { 
        id: '14', 
        name: 'Medical Reimbursement', 
        type: 'Fixed Pay', 
        calculation: 'Up to ₹ 15,000', 
        taxable: 'Partially Exempt', 
        status: true, 
        category: 'Reimbursements', 
        amountOrPercent: '15000', 
        payslipName: 'Medical Reimb', 
        calcMethod: 'Flat',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 11, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 11, 2025'
    },
    { 
        id: '15', 
        name: 'Fuel Reimbursement', 
        type: 'Variable Pay', 
        calculation: 'As per bills', 
        taxable: 'Partially Exempt', 
        status: true, 
        category: 'Reimbursements', 
        amountOrPercent: '0', 
        payslipName: 'Fuel', 
        calcMethod: 'Flat',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 11, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 11, 2025'
    },
    { 
        id: '16', 
        name: 'Books & Periodicals', 
        type: 'Fixed Pay', 
        calculation: '₹ 1,000 / month', 
        taxable: 'Fully Exempt', 
        status: false, 
        category: 'Reimbursements', 
        amountOrPercent: '1000', 
        payslipName: 'Books', 
        calcMethod: 'Flat',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 11, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 11, 2025'
    },
    { 
        id: '41', 
        name: 'Telephone Reimbursement', 
        type: 'Fixed Pay', 
        calculation: 'Up to ₹ 1,000 / month', 
        taxable: 'Partially Exempt', 
        status: true, 
        category: 'Reimbursements', 
        amountOrPercent: '1000', 
        payslipName: 'Telephone Reimb', 
        calcMethod: 'Flat',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 11, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 11, 2025'
    },
    { 
        id: '42', 
        name: 'Internet Reimbursement', 
        type: 'Fixed Pay', 
        calculation: 'Up to ₹ 1,500 / month', 
        taxable: 'Partially Exempt', 
        status: true, 
        category: 'Reimbursements', 
        amountOrPercent: '1500', 
        payslipName: 'Internet Reimb', 
        calcMethod: 'Flat',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 11, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 11, 2025'
    },
    { 
        id: '43', 
        name: 'Driver Salary Reimbursement', 
        type: 'Fixed Pay', 
        calculation: 'As per actuals', 
        taxable: 'Partially Exempt', 
        status: true, 
        category: 'Reimbursements', 
        amountOrPercent: '0', 
        payslipName: 'Driver Salary', 
        calcMethod: 'Flat',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 11, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 11, 2025'
    },
    { 
        id: '44', 
        name: 'Club Membership Reimbursement', 
        type: 'Fixed Pay', 
        calculation: 'As per actuals', 
        taxable: 'Fully Taxable', 
        status: true, 
        category: 'Reimbursements', 
        amountOrPercent: '0', 
        payslipName: 'Club Member', 
        calcMethod: 'Flat',
        lastModified: 'By Admin\nAt 10:00 AM, Nov 11, 2025',
        created: 'By Admin\nAt 09:00 AM, Nov 11, 2025'
    },
];

// --- Confirmation Modal ---
const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message, confirmLabel, isDanger = false }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border-t-4 border-slate-200" style={{ borderColor: isDanger ? '#e11d48' : '#f59e0b' }}>
                <div className="p-6 text-center">
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 ${isDanger ? 'bg-rose-50 text-rose-500' : 'bg-amber-50 text-amber-500'}`}>
                        <AlertTriangle size={28} />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800 mb-2">{title}</h2>
                    <div className="text-sm text-slate-500 mb-6">
                        {message}
                    </div>

                    <div className="flex gap-3">
                        <button onClick={onClose} className="flex-1 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors">
                            Cancel
                        </button>
                        <button
                            onClick={onConfirm}
                            className={`flex-1 px-4 py-2.5 text-white rounded-lg font-medium shadow-sm transition-colors ${isDanger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-amber-500 hover:bg-amber-600'}`}
                        >
                            {confirmLabel}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Detailed Add Earning Form ---
const AddEarningComponentForm: React.FC<AddEarningFormProps> = ({ onCancel, onSave, initialData, paygroups, selectedTarget }) => {
    const [name, setName] = useState(initialData?.name || '');
    const [payslipName, setPayslipName] = useState(initialData?.payslipName || '');
    const currentMonthStrEarning = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    const [effectiveDate, setEffectiveDate] = useState(() =>
        initialData ? fromISOEffectiveDate(initialData.effectiveDate, currentMonthStrEarning) : currentMonthStrEarning
    );
    const [activeTab, setActiveTab] = useState<'Configuration' | 'History'>('Configuration');
    const [history] = useState<ComponentChangeHistory[]>((initialData as any)?.history || []);
    const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [localSelectedTarget, setLocalSelectedTarget] = useState(() => {
        if (initialData?.targetId && initialData?.targetType) {
            const prefix = initialData.targetType === 'Paygroup' ? 'pg' : 'bu';
            return `${prefix}:${initialData.targetId}`;
        }
        return selectedTarget === 'all' ? "bu:MindInventory" : selectedTarget;
    });

    const [natureOfPay, setNatureOfPay] = useState<'Fixed' | 'Variable'>(
        initialData?.type === 'Variable Pay' ? 'Variable' : 'Fixed'
    );
    const [calcMethod, setCalcMethod] = useState<'Flat' | 'Percentage' | 'PercentOfCTC' | 'PercentOfGross' | 'Balancing'>(
        initialData?.calcMethod || 'Flat'
    );
    const [amount, setAmount] = useState(initialData?.amountOrPercent || '');
    const [minAmount, setMinAmount] = useState(initialData?.minAmount || '');
    const [selectedComponents, setSelectedComponents] = useState<string[]>(['CTC']);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const [earningsList, setEarningsList] = useState<string[]>(['CTC', 'Basic', 'Gross']);

    useEffect(() => {
        const fetchActiveEarnings = async () => {
            try {
                const { data, error } = await supabase
                    .from('salary_components')
                    .select('name')
                    .eq('category', 'Earnings')
                    .eq('status', true);
                if (!error && data) {
                    const names = data.map(item => item.name);
                    const combined = Array.from(new Set(['CTC', 'Basic', 'Gross', ...names]));
                    setEarningsList(combined);
                }
            } catch (err) {
                console.error('Error fetching active earnings:', err);
            }
        };
        fetchActiveEarnings();
    }, []);

    // Configurations
    const [isTaxable, setIsTaxable] = useState(true);
    const [taxTreatment, setTaxTreatment] = useState(() => {
        if (initialData?.taxable === 'Fully Exempt') return 'Fully Taxable';
        return initialData?.taxable || 'Fully Taxable';
    });
    const [taxPreference, setTaxPreference] = useState('Subsequent');
    const [isProRata, setIsProRata] = useState(true);
    const [isConsiderEPF, setIsConsiderEPF] = useState(initialData?.considerEPF ?? true);
    const [isConsiderESI, setIsConsiderESI] = useState(initialData?.considerESI ?? true);
    const [isConsiderGratuity, setIsConsiderGratuity] = useState(initialData?.considerGratuity ?? true);
    const [includeInCTC, setIncludeInCTC] = useState(initialData?.includeInCTC ?? false);
    const [includeInGross, setIncludeInGross] = useState(initialData?.includeInGross ?? false);
    const [includeInFirstSalary, setIncludeInFirstSalary] = useState(initialData?.includeInFirstSalary ?? true);
    const [includeInPayout, setIncludeInPayout] = useState(initialData?.includeInPayout ?? false);
    const [isConsiderPT, setIsConsiderPT] = useState(initialData?.considerPT ?? false);
    const [isConsiderLWF, setIsConsiderLWF] = useState(initialData?.considerLWF ?? false);
    const [isConsiderLeaveEncashment, setIsConsiderLeaveEncashment] = useState(initialData?.considerLeaveEncashment ?? false);
    const [isConsiderNPS, setIsConsiderNPS] = useState(initialData?.considerNPS ?? false);
    const [showInPayslip, setShowInPayslip] = useState(true);
    const [isShowOnSalaryRegister, setIsShowOnSalaryRegister] = useState(initialData?.showOnSalaryRegister ?? false);
    const [isShowRateOnSalarySlip, setIsShowRateOnSalarySlip] = useState(initialData?.showRateOnSalarySlip ?? false);
    const [isActive, setIsActive] = useState(initialData?.status ?? true);
    const [roundOffSetting, setRoundOffSetting] = useState<'Floor' | 'Ceiling'>(initialData?.roundOffSetting || 'Floor');
    const [taxComputation, setTaxComputation] = useState<'Proportionally' | 'Pay month'>(initialData?.taxComputation || 'Proportionally');
    const [incomeTaxSection, setIncomeTaxSection] = useState(initialData?.incomeTaxSection || '');
    const [sectionMaxLimit, setSectionMaxLimit] = useState(initialData?.sectionMaxLimit || '');
    const [nonTaxableLimit, setNonTaxableLimit] = useState(initialData?.nonTaxableLimit || '');
    const [isSectionDropdownOpen, setIsSectionDropdownOpen] = useState(false);

    const handleSave = () => {
        if (!name) {
            setError('Component Name is mandatory');
            return;
        }
        if (!payslipName) {
            setError('Name in Payslip is mandatory');
            return;
        }
        if (!localSelectedTarget) {
            setError('Business Unit or Paygroup is mandatory');
            return;
        }
        if (isTaxable && taxTreatment === 'Partially Exempt' && !incomeTaxSection) {
            setError('Income tax section is mandatory');
            return;
        }
        setError(null);

        const updatedData: Partial<SalaryComponent> = {
            name,
            payslipName,
            effectiveDate,
            type: natureOfPay === 'Variable' ? 'Variable Pay' : 'Fixed Pay',
            calcMethod: natureOfPay === 'Fixed' ? calcMethod : undefined,
            amountOrPercent: natureOfPay === 'Fixed' ? amount : undefined,
            minAmount: (natureOfPay === 'Fixed' && name.toLowerCase() === 'basic salary' && (calcMethod === 'PercentOfGross' || calcMethod === 'PercentOfCTC')) ? minAmount : undefined,
            calculation: natureOfPay === 'Fixed'
                ? (calcMethod === 'Flat' ? `Flat ₹${amount}` : (calcMethod === 'PercentOfCTC' ? `${amount}% of CTC${(name.toLowerCase() === 'basic salary' && minAmount) ? ` (Min: ₹${minAmount})` : ''}` : (calcMethod === 'PercentOfGross' ? `${amount}% of Gross${(name.toLowerCase() === 'basic salary' && minAmount) ? ` (Min: ₹${minAmount})` : ''}` : (calcMethod === 'Balancing' ? 'Balancing Component' : `${amount}% of ${selectedComponents.join(', ')}`))))
                : 'Variable',
            taxable: isTaxable ? taxTreatment : 'Fully Exempt',
            considerEPF: isConsiderEPF,
            considerESI: isConsiderESI,
            considerGratuity: isConsiderGratuity,
            status: isActive,
            category: 'Earnings',
            roundOffSetting: roundOffSetting,
            taxComputation: isTaxable ? taxComputation : undefined,
            incomeTaxSection: isTaxable ? incomeTaxSection : undefined,
            sectionMaxLimit: (isTaxable && taxTreatment === 'Partially Exempt') ? sectionMaxLimit : undefined,
            nonTaxableLimit: (isTaxable && taxTreatment === 'Partially Exempt') ? nonTaxableLimit : undefined,
            includeInCTC,
            includeInGross,
            includeInFirstSalary,
            includeInPayout,
            considerPT: isConsiderPT,
            considerLWF: isConsiderLWF,
            considerLeaveEncashment: isConsiderLeaveEncashment,
            considerNPS: isConsiderNPS,
            showOnSalaryRegister: isShowOnSalaryRegister,
            showRateOnSalarySlip: isShowRateOnSalarySlip
        };

        const [targetTypeRaw, targetId] = localSelectedTarget.split(':');
        const targetType = targetTypeRaw === 'pg' ? 'Paygroup' : 'BusinessUnit';

        const newHistoryRecords: any[] = [];
        const timestamp = new Date().toLocaleString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: true
        });
        const changedBy = 'Admin';

        const addHistory = (field: string, oldVal: any, newVal: any) => {
            const o = Array.isArray(oldVal) ? oldVal.join(', ') : String(oldVal ?? 'Not set');
            const n = Array.isArray(newVal) ? newVal.join(', ') : String(newVal ?? 'Not set');
            if (o !== n) {
                newHistoryRecords.push({
                    id: Math.random().toString(36).substr(2, 9),
                    timestamp,
                    changedBy,
                    field,
                    oldValue: o,
                    newValue: n
                });
            }
        };

        const yn = (v: any) => (v ? 'Yes' : 'No');
        if (initialData) {
            addHistory('Component Name', initialData.name, name);
            addHistory('Name in Payslip', initialData.payslipName, payslipName);
            addHistory('Effective Month', initialData.effectiveDate, effectiveDate);
            addHistory('Status', initialData.status !== false ? 'Active' : 'Inactive', isActive ? 'Active' : 'Inactive');
            addHistory('Nature of Pay', initialData.type, natureOfPay === 'Variable' ? 'Variable Pay' : 'Fixed Pay');
            addHistory('Calculation Method', initialData.calcMethod, natureOfPay === 'Fixed' ? calcMethod : 'N/A');
            addHistory('Amount / %', initialData.amountOrPercent, natureOfPay === 'Fixed' ? (amount || 'Not set') : 'N/A');
            addHistory('Minimum Amount', initialData.minAmount, natureOfPay === 'Fixed' ? (minAmount || 'Not set') : 'N/A');
            addHistory('Taxable Earning', initialData.taxable !== 'Fully Exempt' ? 'Yes' : 'No', isTaxable ? 'Yes' : 'No');
            addHistory('Tax Treatment', initialData.taxable || 'N/A', isTaxable ? taxTreatment : 'Fully Exempt');
            addHistory('Tax Computation', initialData.taxComputation, isTaxable ? taxComputation : 'N/A');
            addHistory('Income Tax Section', initialData.incomeTaxSection, isTaxable ? (isCreatingSection ? customTaxSection : incomeTaxSection) : 'N/A');
            addHistory('Round Off', initialData.roundOffSetting, roundOffSetting);
            addHistory('Consider EPF', yn(initialData.considerEPF), yn(isConsiderEPF));
            addHistory('Consider ESI', yn(initialData.considerESI), yn(isConsiderESI));
            addHistory('Consider Gratuity', yn(initialData.considerGratuity), yn(isConsiderGratuity));
            addHistory('Consider PT', yn(initialData.considerPT), yn(isConsiderPT));
            addHistory('Consider LWF', yn(initialData.considerLWF), yn(isConsiderLWF));
            addHistory('Consider Leave Enc.', yn(initialData.considerLeaveEncashment), yn(isConsiderLeaveEncashment));
            addHistory('Consider NPS', yn(initialData.considerNPS), yn(isConsiderNPS));
            addHistory('Include in CTC', yn(initialData.includeInCTC), yn(includeInCTC));
            addHistory('Include in Gross', yn(initialData.includeInGross), yn(includeInGross));
            addHistory('Include in Payout', yn(initialData.includeInPayout), yn(includeInPayout));
            addHistory('Include in First Salary', yn(initialData.includeInFirstSalary), yn(includeInFirstSalary));
            addHistory('Show on Salary Register', yn(initialData.showOnSalaryRegister), yn(isShowOnSalaryRegister));
            addHistory('Show Rate on Slip', yn(initialData.showRateOnSalarySlip), yn(isShowRateOnSalarySlip));
        }

        onSave({
            ...updatedData,
            targetId,
            targetType,
            history: [...((initialData as any)?.history || []), ...newHistoryRecords]
        });
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col w-full animate-in slide-in-from-right-2 duration-300">
                <div className="bg-slate-50 border-b border-slate-200">
                    <div className="flex justify-between items-center px-6 py-4">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => { if (activeTab === 'History') setActiveTab('Configuration'); else onCancel(); }}
                                className="p-2 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-all group border border-slate-200 bg-white"
                                title={activeTab === 'History' ? 'Back to Config' : 'Back to List'}
                            >
                                <ArrowLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                            </button>
                            <div>
                                <h3 className="text-xl font-bold text-slate-800">
                                    {activeTab === 'History' ? 'Audit History' : (initialData ? 'Edit Earning Component' : 'Add Earning Component')}
                                </h3>
                                <p className="text-xs text-slate-500 font-medium">
                                    {activeTab === 'History' ? 'View all changes made to this component' : 'Configure earning rules and tax treatment'}
                                </p>
                            </div>
                        </div>
                        {activeTab === 'Configuration' && initialData && (
                            <button onClick={() => setActiveTab('History')} className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-slate-600 hover:text-sky-600 hover:bg-sky-50 border border-slate-200 rounded-lg transition-all bg-white shadow-sm">
                                <Clock size={16} /> Audit History
                            </button>
                        )}
                    </div>
                </div>

                {activeTab === 'History' ? (
                    <div className="flex-1 overflow-y-auto p-6 animate-in fade-in slide-in-from-right-2 duration-300">
                        <div className="flex flex-col lg:flex-row gap-0 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm min-h-[420px]">
                            {/* Left: Configuration snapshot */}
                            <div className="flex-1 p-8 bg-white border-r border-slate-100">
                                <div className="mb-6 flex items-center gap-2">
                                    <h4 className="text-base font-bold text-slate-800">Configuration Details</h4>
                                    {(!selectedRecordId || selectedRecordId === history[0]?.id) && history.length > 0 && (
                                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase rounded border border-emerald-100">Current Version</span>
                                    )}
                                </div>
                                {history.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-20 text-center">
                                        <div className="p-4 bg-slate-50 rounded-2xl text-slate-300 mb-4"><Clock size={40} strokeWidth={1.5} /></div>
                                        <p className="text-slate-800 font-bold text-lg">No history available</p>
                                        <p className="text-slate-500 text-sm max-w-xs mt-2">Changes are recorded when you save updates to an existing component.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                                        {(() => {
                                            const yn = (v: any) => (v ? 'Yes' : 'No');
                                            const selectedIndex = selectedRecordId ? history.findIndex(r => r.id === selectedRecordId) : 0;
                                            const histState: any = {
                                                'Component Name': name,
                                                'Name in Payslip': payslipName,
                                                'Effective Month': effectiveDate,
                                                'Status': isActive ? 'Active' : 'Inactive',
                                                'Nature of Pay': natureOfPay + ' Pay',
                                                'Calculation Method': natureOfPay === 'Fixed' ? calcMethod : 'N/A',
                                                'Amount / %': natureOfPay === 'Fixed' ? (amount || 'Not set') : 'N/A',
                                                'Taxable Earning': isTaxable ? 'Yes' : 'No',
                                                'Tax Treatment': isTaxable ? taxTreatment : 'Fully Exempt',
                                                'Tax Computation': isTaxable ? taxComputation : 'N/A',
                                                'Income Tax Section': isTaxable ? (incomeTaxSection || 'Not set') : 'N/A',
                                                'Round Off': roundOffSetting,
                                                'Consider EPF': yn(isConsiderEPF),
                                                'Consider ESI': yn(isConsiderESI),
                                                'Consider Gratuity': yn(isConsiderGratuity),
                                                'Consider PT': yn(isConsiderPT),
                                                'Consider LWF': yn(isConsiderLWF),
                                                'Consider Leave Enc.': yn(isConsiderLeaveEncashment),
                                                'Consider NPS': yn(isConsiderNPS),
                                                'Include in CTC': yn(includeInCTC),
                                                'Include in Gross': yn(includeInGross),
                                                'Include in Payout': yn(includeInPayout),
                                                'Include in First Salary': yn(includeInFirstSalary),
                                                'Show on Salary Register': yn(isShowOnSalaryRegister),
                                                'Show Rate on Slip': yn(isShowRateOnSalarySlip),
                                            };
                                            if (selectedIndex > 0) {
                                                for (let i = 0; i < selectedIndex; i++) {
                                                    histState[history[i].field] = history[i].oldValue;
                                                }
                                            }
                                            const renderField = (label: string) => {
                                                const isChanged = selectedRecordId
                                                    ? history[selectedIndex]?.field === label
                                                    : (history.length > 0 && history[0].field === label);
                                                return (
                                                    <div className="space-y-1.5" key={label}>
                                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
                                                        <div className={`text-sm font-medium p-3 rounded-xl border ${isChanged ? 'bg-sky-50/50 border-sky-100 text-sky-900 shadow-sm' : 'bg-slate-50/30 border-slate-100 text-slate-700'}`}>
                                                            {histState[label] ?? 'Not set'}
                                                            {isChanged && <span className="ml-2 text-[10px] bg-sky-100 text-sky-600 px-1.5 py-0.5 rounded font-bold">CHANGED</span>}
                                                        </div>
                                                    </div>
                                                );
                                            };
                                            const renderSection = (title: string) => (
                                                <div className="md:col-span-2 pt-2 pb-1 border-b border-slate-100">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em]">{title}</span>
                                                </div>
                                            );
                                            return <>
                                                {renderSection('Basic Info')}
                                                {renderField('Component Name')}
                                                {renderField('Name in Payslip')}
                                                {renderField('Effective Month')}
                                                {renderField('Status')}
                                                {renderSection('Pay Configuration')}
                                                {renderField('Nature of Pay')}
                                                {renderField('Calculation Method')}
                                                {renderField('Amount / %')}
                                                {renderField('Round Off')}
                                                {renderSection('Tax')}
                                                {renderField('Taxable Earning')}
                                                {renderField('Tax Treatment')}
                                                {renderField('Tax Computation')}
                                                {renderField('Income Tax Section')}
                                                {renderSection('Statutory Contributions')}
                                                {renderField('Consider EPF')}
                                                {renderField('Consider ESI')}
                                                {renderField('Consider Gratuity')}
                                                {renderField('Consider PT')}
                                                {renderField('Consider LWF')}
                                                {renderField('Consider Leave Enc.')}
                                                {renderSection('Inclusions')}
                                                {renderField('Include in CTC')}
                                                {renderField('Include in Gross')}
                                                {renderField('Include in Payout')}
                                                {renderField('Include in First Salary')}
                                                {renderSection('Display Settings')}
                                                {renderField('Show on Salary Register')}
                                                {renderField('Show Rate on Slip')}
                                            </>;
                                        })()}
                                    </div>
                                )}
                            </div>
                            {/* Right: Version sidebar */}
                            <div className="w-full lg:w-[300px] bg-slate-50 p-6 overflow-y-auto max-h-[520px]">
                                <div className="mb-5">
                                    <h4 className="text-[12px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Version History</h4>
                                    <p className="text-[11px] text-slate-400 font-medium">View previous versions of this component.</p>
                                </div>
                                <div className="space-y-3">
                                    {history.length === 0 ? (
                                        <div className="py-12 text-center text-slate-400 text-xs italic">No versions recorded.</div>
                                    ) : history.map((record, index) => (
                                        <button key={record.id} onClick={() => setSelectedRecordId(record.id)}
                                            className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 relative ${(selectedRecordId === record.id || (!selectedRecordId && index === 0)) ? 'bg-white border-sky-200 shadow-md ring-1 ring-sky-100' : 'bg-transparent border-slate-200/60 hover:bg-white hover:border-slate-300'}`}>
                                            <div className="flex flex-col gap-2.5">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex flex-col">
                                                        <span className="text-[13px] font-bold text-slate-800">{record.timestamp.split(', ')[0]}</span>
                                                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{record.timestamp.split(', ')[1]}</span>
                                                    </div>
                                                    {index === 0 && <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[9px] font-bold rounded uppercase border border-emerald-100 shrink-0">Current</span>}
                                                </div>
                                                <div className="bg-slate-100 rounded-lg px-2.5 py-1.5 space-y-0.5">
                                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{record.field}</span>
                                                    <div className="flex items-center gap-1.5 text-[11px]">
                                                        <span className="text-slate-400 line-through">{record.oldValue}</span>
                                                        <span className="text-slate-300">→</span>
                                                        <span className="text-sky-700 font-semibold">{record.newValue}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-5 h-5 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500 uppercase">{record.changedBy.charAt(0)}</div>
                                                    <span className="text-[11px] font-medium text-slate-500">{record.changedBy}</span>
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (<>
                <div className="p-8 space-y-8 overflow-y-auto flex-1">
                    {/* Target Selection */}
                    <div className="w-1/2 hidden">
                        <label className="block text-xs font-bold text-slate-500 mb-1.5">Business Unit or Paygroup <span className="text-rose-500">*</span></label>
                        <div className="relative">
                            <select
                                disabled
                                value={localSelectedTarget}
                                onChange={(e) => setLocalSelectedTarget(e.target.value)}
                                className={`w-full px-3 py-2.5 border rounded-lg text-sm bg-slate-50 opacity-80 cursor-not-allowed text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 ${error && error.includes('Business Unit') ? 'border-rose-500' : 'border-slate-200'}`}
                            >
                                <option value="">Select a unit or paygroup</option>
                                <optgroup label="Business Units">
                                    {BUSINESS_UNITS.map(bu => (
                                        <option key={bu} value={`bu:${bu}`}>{bu}</option>
                                    ))}
                                </optgroup>
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                        </div>
                        {error && error.includes('Business Unit') && <p className="text-[10px] text-rose-500 mt-1">{error}</p>}
                    </div>

                    {/* Section 1 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1.5">Component Name <span className="text-rose-500">*</span></label>
                            <input type="text" value={name} onChange={e => { setName(e.target.value); setError(null); }} placeholder="Enter Component Name" className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 ${error === 'Component Name is mandatory' ? 'border-rose-500' : 'border-slate-200'}`} />
                            {error === 'Component Name is mandatory' && <p className="text-[10px] text-rose-500 mt-1 font-medium">{error}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1.5">Name in Payslip <span className="text-rose-500">*</span></label>
                            <input type="text" value={payslipName} onChange={e => { setPayslipName(e.target.value); setError(null); }} placeholder="Enter Name in Payslip" className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 ${error === 'Name in Payslip is mandatory' ? 'border-rose-500' : 'border-slate-200'}`} />
                            {error === 'Name in Payslip is mandatory' && <p className="text-[10px] text-rose-500 mt-1 font-medium">{error}</p>}
                        </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Effective Month <span className="text-rose-500">*</span></label>
                                <div className="relative w-44">
                                    <select value={effectiveDate} onChange={e => setEffectiveDate(e.target.value)} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-slate-600 appearance-none bg-white">
                                        {Array.from(new Set([...EFFECTIVE_MONTHS, ...(effectiveDate ? [effectiveDate] : [])])).map(m => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                </div>
                                {initialData?.effectiveDate && (
                                    <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                                        Originally effective from: <span className="font-bold text-slate-500">{initialData.effectiveDate}</span>
                                    </p>
                                )}
                            </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 mb-2">Nature of Pay <span className="text-rose-500">*</span></label>
                        <div className="flex gap-6">
                            {['Fixed', 'Variable'].map((type) => (
                                <label key={type} 
                                       className="flex items-center gap-2 cursor-pointer group"
                                >
                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${natureOfPay === type ? 'border-purple-600' : 'border-slate-300'}`}>
                                        {natureOfPay === type && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                                    </div>
                                    <input type="radio" className="hidden" checked={natureOfPay === type} onChange={() => setNatureOfPay(type as any)} />
                                    <span className="text-sm text-slate-700 font-medium">{type}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Calculation Method - Visible for Both Fixed and Variable per request */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 mb-2">Calculation Method <span className="text-rose-500">*</span></label>
                            <div className="relative">
                                <select
                                    value={calcMethod}
                                    onChange={(e) => {
                                        const val = e.target.value as 'Flat' | 'Balancing' | 'PercentOfCTC' | 'PercentOfGross' | 'Percentage';
                                        setCalcMethod(val);
                                        if (val === 'Balancing') setAmount('0');
                                        if (val === 'PercentOfCTC') setSelectedComponents(['CTC']);
                                    }}
                                    className="w-full pl-3 pr-10 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 bg-white appearance-none focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                                >
                                    <option value="Flat">Flat Amount</option>
                                    <option value="Balancing">Balancing Component</option>
                                    <option value="PercentOfCTC">Percentage of CTC</option>
                                    <option value="PercentOfGross">Percentage of Gross</option>
                                    <option value="Percentage">Percentage of Component</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                            </div>
                            {/* Component selector shown only for Percentage of Component */}
                            {calcMethod === 'Percentage' && (
                                <div className="mt-3 relative">
                                    <button
                                        type="button"
                                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                        className="w-full h-9 px-3 border border-slate-200 rounded-lg text-sm text-slate-600 bg-slate-50 flex items-center gap-2 focus:outline-none focus:border-purple-500 justify-between"
                                    >
                                        <span className="truncate">
                                            {selectedComponents.length > 0 ? selectedComponents.join(', ') : 'Select Component(s)'}
                                        </span>
                                        <ChevronDown size={14} className="text-slate-400 shrink-0" />
                                    </button>
                                    {isDropdownOpen && (
                                        <>
                                            <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />
                                            <div className="absolute top-full left-0 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg z-50 py-1 max-h-48 overflow-y-auto hidden-scrollbar animate-in slide-in-from-top-2">
                                                {earningsList.map(comp => (
                                                    <label key={comp} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedComponents.includes(comp)}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedComponents([...selectedComponents, comp]);
                                                                } else {
                                                                    setSelectedComponents(selectedComponents.filter(c => c !== comp));
                                                                }
                                                            }}
                                                            className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                                        />
                                                        <span className="text-sm text-slate-700">{comp}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                        {calcMethod !== 'Balancing' && (
                            <div>
                                {name.toLowerCase() === 'basic salary' && (calcMethod === 'PercentOfGross' || calcMethod === 'PercentOfCTC') ? (
                                    <div className="space-y-2">
                                        <div className="flex items-end gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-2">Enter Percentage <span className="text-rose-500">*</span></label>
                                                <div className="relative max-w-[200px]">
                                                    <input type="text" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter Percentage" className="w-full pl-3 pr-10 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500" />
                                                    <div className="absolute right-0 top-0 h-full px-3 bg-slate-100 border-l border-slate-200 rounded-r-lg flex items-center text-slate-500 font-medium text-sm">
                                                        %
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="pb-3 text-xs font-bold text-slate-400">OR</div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-2">Minimum Amount <span className="text-rose-500">*</span></label>
                                                <div className="relative max-w-[200px]">
                                                    <input type="text" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} placeholder="Enter Minimum Amount" className="w-full pl-3 pr-10 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500" />
                                                    <div className="absolute right-0 top-0 h-full px-3 bg-slate-100 border-l border-slate-200 rounded-r-lg flex items-center text-slate-500 font-medium text-sm">
                                                        ₹
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-450 mt-1 font-medium">Amount which ever is higher will be applicable.</p>
                                    </div>
                                ) : (
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 mb-2">{calcMethod === 'Flat' ? 'Enter Amount (Annual)' : 'Enter Percentage'} <span className="text-rose-500">*</span></label>
                                        <div className="relative max-w-[200px]">
                                            <input type="text" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={calcMethod === 'Flat' ? 'Enter Amount (Annual)' : 'Enter Percentage'} className="w-full pl-3 pr-10 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500" />
                                            <div className="absolute right-0 top-0 h-full px-3 bg-slate-100 border-l border-slate-200 rounded-r-lg flex items-center text-slate-500 font-medium text-sm">
                                                {calcMethod === 'Flat' ? '₹' : '%'}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {calcMethod === 'Balancing' && (
                        <div className="bg-sky-50 border border-sky-100 rounded-lg p-4 animate-in fade-in slide-in-from-top-2 duration-300">
                            <div className="flex gap-3">
                                <Info className="text-sky-500 shrink-0" size={18} />
                                <p className="text-xs text-sky-800 leading-relaxed font-medium">
                                    This is a Balancing Component. System will automatically calculate this value as the remainder needed to reach the Total Gross.
                                    <span className="block mt-1 font-bold">Formula = Total Gross - (Sum of all other components in Earnings)</span>
                                    <span className="block mt-1 font-bold">Total Gross = Total Annual CTC - Total of Employer's Deductions</span>
                                </p>
                            </div>
                        </div>
                    )}



                    <div className="pt-6 border-t border-slate-300 space-y-5">
                        <h3 className="font-bold text-slate-800 text-sm">Other Configurations</h3>

                        {/* Taxable */}
                        <div className="space-y-4">
                            <div className="space-y-3">
                                <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                                    <div className="w-1/2">
                                        <label className="block text-xs font-bold text-slate-500 mb-1.5">Tax Treatment <span className="text-rose-500">*</span></label>
                                        <div className="relative">
                                            <select
                                                value={taxTreatment}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setTaxTreatment(val);
                                                    if (val === 'Partially Exempt' && incomeTaxSection === 'NULL') {
                                                        setIncomeTaxSection('');
                                                    }
                                                }}
                                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all appearance-none bg-white"
                                            >
                                                <option value="Fully Taxable">Fully Taxable</option>
                                                <option value="Partially Exempt">Partially Exempt</option>
                                                <option value="Non Taxable">Non Taxable</option>
                                            </select>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1.5">
                                            {taxTreatment === 'Fully Taxable' && "Entire amount is added to taxable income."}
                                            {taxTreatment === 'Partially Exempt' && "Only a part of the amount is exempt; the rest is taxable."}
                                        </p>
                                    </div>
                                    {/* Tax Deduction Preference for Variable Pay */}
                                    {natureOfPay === 'Variable' && (
                                        <div className="space-y-2">
                                            <label className="block text-xs font-bold text-slate-500 mb-1">Tax Deduction Preference <span className="text-rose-500">*</span></label>
                                            <div className="space-y-2">
                                                <label className="flex items-start gap-2 cursor-pointer">
                                                    <div className={`w-4 h-4 mt-0.5 rounded-full border flex items-center justify-center transition-colors ${taxPreference === 'Subsequent' ? 'border-purple-600' : 'border-slate-300'}`}>
                                                        {taxPreference === 'Subsequent' && <div className="w-2 h-2 rounded-full bg-purple-600" />}
                                                    </div>
                                                    <input type="radio" className="hidden" checked={taxPreference === 'Subsequent'} onChange={() => setTaxPreference('Subsequent')} />
                                                    <div>
                                                        <span className="text-sm text-slate-700 font-medium">Deduct tax in subsequent payrolls of the financial year</span>
                                                        <p className="text-xs text-slate-500">The income tax amount will be divided equally and deducted every month.</p>
                                                    </div>
                                                </label>
                                                <label className="flex items-start gap-2 cursor-pointer">
                                                    <div className={`w-4 h-4 mt-0.5 rounded-full border flex items-center justify-center transition-colors ${taxPreference === 'Same' ? 'border-purple-600' : 'border-slate-300'}`}>
                                                        {taxPreference === 'Same' && <div className="w-2 h-2 rounded-full bg-purple-600" />}
                                                    </div>
                                                    <input type="radio" className="hidden" checked={taxPreference === 'Same'} onChange={() => setTaxPreference('Same')} />
                                                    <div>
                                                        <span className="text-sm text-slate-700 font-medium">Deduct tax in same payroll</span>
                                                        <p className="text-xs text-slate-500">The entire income tax amount will be deducted when it is paid.</p>
                                                    </div>
                                                </label>
                                            </div>
                                        </div>
                                    )}

                                    {/* Additional Tax Fields */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                                        {taxTreatment === 'Partially Exempt' && (
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Non Taxable Limit</label>
                                                <input
                                                    type="text"
                                                    value={nonTaxableLimit}
                                                    onChange={e => setNonTaxableLimit(e.target.value.replace(/[^0-9]/g, ''))}
                                                    placeholder="Enter Amount"
                                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium text-slate-700"
                                                />
                                            </div>
                                        )}

                                        {taxTreatment !== 'Non Taxable' && (
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-2">Tax computation <span className="text-rose-500">*</span></label>
                                                <div className="flex gap-6 h-[40px] items-center">
                                                    {['Proportionally', 'Pay month'].map((option) => (
                                                        <label key={option} className="flex items-center gap-2 cursor-pointer group">
                                                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${taxComputation === option ? 'border-purple-600' : 'border-slate-300'}`}>
                                                                {taxComputation === option && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                                                            </div>
                                                            <input type="radio" className="hidden" checked={taxComputation === option} onChange={() => setTaxComputation(option as any)} />
                                                            <span className="text-sm text-slate-700 font-medium">{option}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {taxTreatment !== 'Non Taxable' && (
                                            <div className="relative">
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">
                                                    Income tax section {taxTreatment === 'Partially Exempt' && <span className="text-rose-500">*</span>}
                                                </label>
                                                <div
                                                    onClick={() => setIsSectionDropdownOpen(!isSectionDropdownOpen)}
                                                    className={`w-full px-3 py-2 border rounded-lg text-sm bg-white cursor-pointer flex justify-between items-center text-slate-700 font-medium ${error === 'Income tax section is mandatory' ? 'border-rose-500 focus:ring-rose-500/20 focus:border-rose-500' : 'border-slate-200 focus:ring-purple-500/20 focus:border-purple-500'}`}
                                                >
                                                    <span>{incomeTaxSection || 'Select Section'}</span>
                                                    <ChevronDown className={`text-slate-400 transition-transform ${isSectionDropdownOpen ? 'rotate-180' : ''}`} size={16} />
                                                </div>
                                                {error === 'Income tax section is mandatory' && <p className="text-[10px] text-rose-500 mt-1 font-medium">{error}</p>}
                                                {isSectionDropdownOpen && (
                                                    <>
                                                        <div className="fixed inset-0 z-[60]" onClick={() => setIsSectionDropdownOpen(false)} />
                                                        <div className="absolute top-full left-0 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg z-[70] py-1 max-h-48 overflow-y-auto animate-in fade-in slide-in-from-top-2">
                                                            {[
                                                                ...(taxTreatment === 'Fully Taxable' ? ['NULL'] : []),
                                                                "Section_10(14)(i)",
                                                                "Section_10(14)(ii)",
                                                                "Section_10(5)",
                                                                "Section_17(2)(Viii)",
                                                                "Section_10(13)(a)"
                                                            ].map(section => (
                                                                <div
                                                                    key={section}
                                                                    onClick={() => {
                                                                        setIncomeTaxSection(section);
                                                                        setIsSectionDropdownOpen(false);
                                                                        setError(null);
                                                                    }}
                                                                    className="px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center justify-between"
                                                                >
                                                                    {section}
                                                                    {incomeTaxSection === section && <Check size={14} className="text-purple-600" />}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        )}

                                        {taxTreatment !== 'Partially Exempt' && taxTreatment !== 'Non Taxable' && (
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Section maximum limit</label>
                                                <input
                                                    type="text"
                                                    value={sectionMaxLimit}
                                                    onChange={e => setSectionMaxLimit(e.target.value.replace(/[^0-9]/g, ''))}
                                                    placeholder="Enter Amount"
                                                    className="w-32 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium text-slate-700"
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Hide as per request: Round off settings */}
                        {false && (
                        <div>
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-2">
                                <span>Round off settings <span className="text-rose-500">*</span></span>
                                <div className="group relative">
                                    <Info size={14} className="text-slate-400 cursor-help hover:text-purple-500 transition-colors" />
                                    <div className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-slate-800 text-white text-[11px] rounded-xl shadow-xl z-50 animate-in fade-in zoom-in-95 duration-200 font-normal">
                                        <div className="space-y-1.5 leading-relaxed">
                                            <p><span className="font-bold text-purple-300">Floor:</span> Rounds decimals down to the nearest whole number (e.g. 3.7 to 3)</p>
                                            <p><span className="font-bold text-purple-300">Ceiling:</span> Rounds decimals up to the nearest whole number (e.g. 3.2 to 4)</p>
                                        </div>
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-slate-800" />
                                    </div>
                                </div>
                            </label>
                            <div className="flex gap-6">
                                {['Floor', 'Ceiling'].map((option) => (
                                    <label key={option} className="flex items-center gap-2 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${roundOffSetting === option ? 'border-purple-600' : 'border-slate-300'}`}>
                                            {roundOffSetting === option && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                                        </div>
                                        <input type="radio" className="hidden" checked={roundOffSetting === option} onChange={() => setRoundOffSetting(option as any)} />
                                        <span className="text-sm text-slate-700 font-medium">{option}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                        )}

                        <div className="space-y-4">
                            <label className="flex items-start gap-2 cursor-pointer">
                                <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${includeInCTC ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {includeInCTC && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={includeInCTC} onChange={() => {
                                    const next = !includeInCTC;
                                    setIncludeInCTC(next);
                                    if (!next) setIncludeInGross(false);
                                }} />
                                <div className="flex items-center gap-1.5">
                                    <span className="block text-sm font-bold text-slate-700">Include this component in CTC</span>
                                    <div className="group/tip relative">
                                        <Info size={13} className="text-slate-400 cursor-help hover:text-purple-500 transition-colors" />
                                        <div className="invisible group-hover/tip:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-slate-900 text-white text-[10px] rounded-xl shadow-xl z-50 text-center font-medium leading-relaxed">
                                            Included in the employee's total annual CTC package
                                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-slate-900"></div>
                                        </div>
                                    </div>
                                </div>
                            </label>

                            <label className={`flex items-start gap-2 ${includeInCTC ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}>
                                <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${includeInGross ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {includeInGross && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={includeInGross} disabled={!includeInCTC} onChange={() => setIncludeInGross(!includeInGross)} />
                                <div className="flex items-center gap-1.5">
                                    <span className="block text-sm font-bold text-slate-700">Include this component in Gross salary</span>
                                    <div className="group/tip relative">
                                        <Info size={13} className="text-slate-400 cursor-help hover:text-purple-500 transition-colors" />
                                        <div className="invisible group-hover/tip:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 bg-slate-900 text-white text-[10px] rounded-xl shadow-xl z-50 text-center font-medium leading-relaxed">
                                            Included in gross salary for computing statutory and tax deductions
                                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-slate-900"></div>
                                        </div>
                                    </div>
                                </div>
                            </label>

                            {/* Hidden per user request */}
                            {false && (
                            <label className="flex items-start gap-2 cursor-pointer">
                                <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${includeInFirstSalary ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {includeInFirstSalary && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={includeInFirstSalary} onChange={() => setIncludeInFirstSalary(!includeInFirstSalary)} />
                                <div className="flex items-center gap-1.5">
                                    <span className="block text-sm font-bold text-slate-700">Include in the employee's first salary</span>
                                    <div className="group/tip relative">
                                        <Info size={13} className="text-slate-400 cursor-help hover:text-purple-500 transition-colors" />
                                        <div className="invisible group-hover/tip:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-slate-900 text-white text-[10px] rounded-xl shadow-xl z-50 text-center font-medium leading-relaxed">
                                            Included in employee's first payroll cycle upon joining
                                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-slate-900"></div>
                                        </div>
                                    </div>
                                </div>
                            </label>
                            )}

                            {/* Pro Rata moved here */}
                            <label className="flex items-start gap-2 cursor-pointer">
                                <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${isProRata ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isProRata && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isProRata} onChange={() => setIsProRata(!isProRata)} />
                                <span className="text-sm font-bold text-slate-700">Calculate on pro-rata basis</span>
                            </label>
                        </div>

                        <h3 className="font-bold text-slate-800 text-sm mt-6 mb-4 pt-4 border-t border-slate-200">Statutory Settings</h3>

                        {/* EPF */}
                        <div className="flex flex-col md:flex-row md:items-start gap-4">
                            <label className="flex items-start gap-2 cursor-pointer">
                                <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${isConsiderEPF ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isConsiderEPF && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isConsiderEPF} onChange={() => setIsConsiderEPF(!isConsiderEPF)} />
                                <span className="text-sm font-bold text-slate-700">Consider for EPF Contribution</span>
                            </label>

                        </div>

                        {/* ESI & Payslip & other configurations */}
                        <div className="space-y-4">
                            <label className="flex items-start gap-2 cursor-pointer">
                                <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${isConsiderESI ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isConsiderESI && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isConsiderESI} onChange={() => setIsConsiderESI(!isConsiderESI)} />
                                <span className="text-sm font-bold text-slate-700">Consider for ESI Contribution</span>
                            </label>

                            <label className="flex items-start gap-2 cursor-pointer">
                                <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${isConsiderGratuity ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isConsiderGratuity && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isConsiderGratuity} onChange={() => setIsConsiderGratuity(!isConsiderGratuity)} />
                                <span className="text-sm font-bold text-slate-700">Consider for Gratuity</span>
                            </label>

                            <label className="flex items-start gap-2 cursor-pointer">
                                <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${isConsiderNPS ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isConsiderNPS && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isConsiderNPS} onChange={() => setIsConsiderNPS(!isConsiderNPS)} />
                                <span className="text-sm font-bold text-slate-700">Consider for NPS</span>
                            </label>

                            {/* Hidden per user request */}
                            {false && (
                            <label className="flex items-center gap-2 cursor-pointer">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isConsiderPT ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isConsiderPT && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isConsiderPT} onChange={() => setIsConsiderPT(!isConsiderPT)} />
                                <span className="text-sm font-bold text-slate-700">Consider for Professional tax</span>
                            </label>
                            )}

                            {/* Hidden per user request */}
                            {false && (
                            <label className="flex items-center gap-2 cursor-pointer">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isConsiderLWF ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isConsiderLWF && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isConsiderLWF} onChange={() => setIsConsiderLWF(!isConsiderLWF)} />
                                <span className="text-sm font-bold text-slate-700">Consider for Labour Welfare Fund</span>
                            </label>
                            )}

                            <label className="flex items-center gap-2 cursor-pointer">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${showInPayslip ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {showInPayslip && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={showInPayslip} onChange={() => setShowInPayslip(!showInPayslip)} />
                                <span className="text-sm font-bold text-slate-700">Show in Payslip</span>
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isShowOnSalaryRegister ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isShowOnSalaryRegister && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isShowOnSalaryRegister} onChange={() => setIsShowOnSalaryRegister(!isShowOnSalaryRegister)} />
                                <span className="text-sm font-bold text-slate-700">Show on salary register</span>
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isShowRateOnSalarySlip ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isShowRateOnSalarySlip && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isShowRateOnSalarySlip} onChange={() => setIsShowRateOnSalarySlip(!isShowRateOnSalarySlip)} />
                                <span className="text-sm font-bold text-slate-700">Show rate on salary slip</span>
                            </label>
                        </div>

                        <div className="pt-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isActive ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white'}`}>
                                    {isActive && <Check size={14} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={isActive} onChange={() => setIsActive(!isActive)} />
                                <span className="text-sm font-medium text-slate-700">Mark as Active</span>
                            </label>
                        </div>
                    </div>
                </div>

                <div className="px-8 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 shrink-0">
                    <button onClick={onCancel} className="px-6 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium text-sm transition-colors">Cancel</button>
                    <button onClick={handleSave} className="px-6 py-2 bg-[#444CE7] text-white rounded-lg hover:bg-[#3538CD] font-medium text-sm shadow-sm transition-colors">{initialData ? 'Update' : 'Save'}</button>
                </div>
                </>)}
            </div>
    );
};

// --- Detailed Add Deduction Form ---
const AddDeductionComponentForm: React.FC<AddEarningFormProps> = ({ onCancel, onSave, initialData, paygroups, selectedTarget }) => {
    const [name, setName] = useState(initialData?.name || '');
    const [payslipName, setPayslipName] = useState(initialData?.payslipName || '');
    const [frequency, setFrequency] = useState<'One-time' | 'Recurring'>(initialData?.frequency || 'One-time');
    const [isActive, setIsActive] = useState(initialData?.status ?? true);
    const [isProRata, setIsProRata] = useState(initialData?.isProRata ?? false);
    const [includeMonthlyPayout, setIncludeMonthlyPayout] = useState(initialData?.includeMonthlyPayout ?? false);
    const [prorateDojDol, setProrateDojDol] = useState(initialData?.prorateDojDol ?? false);
    const [includeInFirstSalaryDeduction, setIncludeInFirstSalaryDeduction] = useState(initialData?.includeInFirstSalaryDeduction ?? false);
    const [includeArrears, setIncludeArrears] = useState(initialData?.includeArrears ?? false);
    const [showInPayslip, setShowInPayslip] = useState(initialData?.showInPayslip ?? true);
    const [deductionTiming, setDeductionTiming] = useState<'Pre-tax' | 'Post-tax'>(initialData?.deductionTiming || 'Post-tax');
    const [roundOffSetting, setRoundOffSetting] = useState<'Floor' | 'Ceiling'>(initialData?.roundOffSetting || 'Ceiling');
    // Taxable earning fields
    const [isTaxableEarning, setIsTaxableEarning] = useState(true);
    const [taxTreatment, setTaxTreatment] = useState(initialData?.taxable && initialData.taxable !== 'Tax Deductible' ? initialData.taxable : 'Fully Taxable');
    const [taxComputation, setTaxComputation] = useState<'Proportionally' | 'Pay month'>(initialData?.taxComputation || 'Proportionally');
    const [incomeTaxSection, setIncomeTaxSection] = useState(initialData?.incomeTaxSection || '');
    const [sectionMaxLimit, setSectionMaxLimit] = useState(initialData?.sectionMaxLimit || '');
    const [nonTaxableLimit, setNonTaxableLimit] = useState(initialData?.nonTaxableLimit || '');
    const [isCreatingSection, setIsCreatingSection] = useState(false);
    const [customTaxSection, setCustomTaxSection] = useState('');
    const [isSectionDropdownOpen, setIsSectionDropdownOpen] = useState(false);
    const currentMonthStrDeduction = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    const [effectiveDate, setEffectiveDate] = useState(() =>
        initialData ? fromISOEffectiveDate(initialData.effectiveDate, currentMonthStrDeduction) : currentMonthStrDeduction
    );
    const [activeTab, setActiveTab] = useState<'Configuration' | 'History'>('Configuration');
    const [history] = useState<ComponentChangeHistory[]>((initialData as any)?.history || []);
    const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
    const [deductionType, setDeductionType] = useState<'Statutory' | 'Non-Statutory'>(initialData?.deductionType || 'Statutory');
    const [error, setError] = useState<string | null>(null);

    const [localSelectedTarget, setLocalSelectedTarget] = useState(() => {
        if (initialData?.targetId && initialData?.targetType) {
            const prefix = initialData.targetType === 'Paygroup' ? 'pg' : 'bu';
            return `${prefix}:${initialData.targetId}`;
        }
        return selectedTarget === 'all' ? "bu:MindInventory" : selectedTarget;
    });

    const [natureOfDeduction, setNatureOfDeduction] = useState<'Fixed' | 'Variable'>(
        initialData?.type === 'Fixed Pay' ? 'Fixed' : 'Variable'
    );

    // Calculation Method State
    const [calcMethod, setCalcMethod] = useState<'Flat' | 'Percentage'>(
        initialData?.calcMethod || 'Flat'
    );
    const [amountOrPercent, setAmountOrPercent] = useState(initialData?.amountOrPercent || '');
    const [selectedComponents, setSelectedComponents] = useState<string[]>(['CTC']);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const handleSave = () => {
        if (!name) {
            setError('Component Name is mandatory');
            return;
        }
        if (!payslipName) {
            setError('Name in Payslip is mandatory');
            return;
        }
        if (!localSelectedTarget) {
            setError('Business Unit or Paygroup is mandatory');
            return;
        }
        setError(null);

        const updatedData: Partial<SalaryComponent> = {
            name,
            payslipName,
            frequency,
            status: isActive,
            showInPayslip,
            effectiveDate,
            deductionType,
            calcMethod,
            amountOrPercent,
            type: natureOfDeduction === 'Variable' ? 'Variable Pay' : 'Fixed Pay',
            category: 'Deductions',
            calculation: calcMethod === 'Flat' ? `Flat ₹${amountOrPercent}` : `${amountOrPercent}% of ${selectedComponents.join(', ')}`,
            isProRata,
            includeMonthlyPayout,
            prorateDojDol,
            includeInFirstSalaryDeduction,
            includeArrears,
            deductionTiming,
            roundOffSetting,
            taxable: isTaxableEarning ? taxTreatment as SalaryComponent['taxable'] : 'Tax Deductible',
            taxComputation: isTaxableEarning ? taxComputation : undefined,
            incomeTaxSection: isTaxableEarning ? (isCreatingSection ? customTaxSection : incomeTaxSection) : undefined,
            sectionMaxLimit: (isTaxableEarning && taxTreatment === 'Partially Exempt') ? sectionMaxLimit : undefined,
            nonTaxableLimit: (isTaxableEarning && taxTreatment === 'Partially Exempt') ? nonTaxableLimit : undefined,
        };

        const [targetTypeRaw, targetId] = localSelectedTarget.split(':');
        const targetType = targetTypeRaw === 'pg' ? 'Paygroup' : 'BusinessUnit';

        const newHistoryRecords: any[] = [];
        const timestamp = new Date().toLocaleString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: true
        });
        const changedBy = 'Admin';

        const addHistory = (field: string, oldVal: any, newVal: any) => {
            const o = Array.isArray(oldVal) ? oldVal.join(', ') : String(oldVal ?? 'Not set');
            const n = Array.isArray(newVal) ? newVal.join(', ') : String(newVal ?? 'Not set');
            if (o !== n) {
                newHistoryRecords.push({
                    id: Math.random().toString(36).substr(2, 9),
                    timestamp,
                    changedBy,
                    field,
                    oldValue: o,
                    newValue: n
                });
            }
        };

        const yn = (v: any) => (v ? 'Yes' : 'No');
        if (initialData) {
            addHistory('Component Name', initialData.name, name);
            addHistory('Name in Payslip', initialData.payslipName, payslipName);
            addHistory('Effective Month', initialData.effectiveDate, effectiveDate);
            addHistory('Status', initialData.status !== false ? 'Active' : 'Inactive', isActive ? 'Active' : 'Inactive');
            addHistory('Deduction Type', initialData.deductionType, deductionType);
            addHistory('Nature of Deduction', initialData.type, natureOfDeduction === 'Variable' ? 'Variable Pay' : 'Fixed Pay');
            addHistory('Calculation Method', initialData.calcMethod, calcMethod);
            addHistory('Amount / %', initialData.amountOrPercent, amountOrPercent || 'Not set');
            addHistory('Deduction Timing', initialData.deductionTiming, deductionTiming);
            addHistory('Round Off', initialData.roundOffSetting, roundOffSetting);
            addHistory('Taxable Earning', initialData.taxable !== 'Tax Deductible' ? 'Yes' : 'No', isTaxableEarning ? 'Yes' : 'No');
            addHistory('Tax Treatment', initialData.taxable || 'N/A', isTaxableEarning ? taxTreatment : 'Tax Deductible');
            addHistory('Tax Computation', initialData.taxComputation, isTaxableEarning ? taxComputation : 'N/A');
            addHistory('Income Tax Section', initialData.incomeTaxSection, isTaxableEarning ? incomeTaxSection : 'N/A');
            addHistory('Pro-Rata', yn(initialData.isProRata), yn(isProRata));
            addHistory('Include Monthly Payout', yn(initialData.includeMonthlyPayout), yn(includeMonthlyPayout));
            addHistory('Prorate DOJ/DOL', yn(initialData.prorateDojDol), yn(prorateDojDol));
            addHistory('Include in First Salary', yn(initialData.includeInFirstSalaryDeduction), yn(includeInFirstSalaryDeduction));
            addHistory('Include Arrears', yn(initialData.includeArrears), yn(includeArrears));
            addHistory('Show in Payslip', yn(initialData.showInPayslip), yn(showInPayslip));
        }

        onSave({
            ...updatedData,
            targetId,
            targetType,
            history: [...((initialData as any)?.history || []), ...newHistoryRecords]
        });
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col w-full animate-in slide-in-from-right-2 duration-300">
                <div className="bg-slate-50 border-b border-slate-200">
                    <div className="flex justify-between items-center px-6 py-4">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => { if (activeTab === 'History') setActiveTab('Configuration'); else onCancel(); }}
                                className="p-2 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-all group border border-slate-200 bg-white"
                                title={activeTab === 'History' ? 'Back to Config' : 'Back to List'}
                            >
                                <ArrowLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                            </button>
                            <div>
                                <h3 className="text-xl font-bold text-slate-800">
                                    {activeTab === 'History' ? 'Audit History' : (initialData ? 'Edit Deduction Component' : 'Add Deduction Component')}
                                </h3>
                                <p className="text-xs text-slate-500 font-medium">
                                    {activeTab === 'History' ? 'View all changes made to this component' : 'Configure deduction rules and timing'}
                                </p>
                            </div>
                        </div>
                        {activeTab === 'Configuration' && initialData && (
                            <button onClick={() => setActiveTab('History')} className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-slate-600 hover:text-sky-600 hover:bg-sky-50 border border-slate-200 rounded-lg transition-all bg-white shadow-sm">
                                <Clock size={16} /> Audit History
                            </button>
                        )}
                    </div>
                </div>

                {activeTab === 'History' ? (
                    <div className="flex-1 overflow-y-auto p-6 animate-in fade-in slide-in-from-right-2 duration-300">
                        <div className="flex flex-col lg:flex-row gap-0 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm min-h-[420px]">
                            {/* Left: Configuration snapshot */}
                            <div className="flex-1 p-8 bg-white border-r border-slate-100">
                                <div className="mb-6 flex items-center gap-2">
                                    <h4 className="text-base font-bold text-slate-800">Configuration Details</h4>
                                    {(!selectedRecordId || selectedRecordId === history[0]?.id) && history.length > 0 && (
                                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase rounded border border-emerald-100">Current Version</span>
                                    )}
                                </div>
                                {history.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-20 text-center">
                                        <div className="p-4 bg-slate-50 rounded-2xl text-slate-300 mb-4"><Clock size={40} strokeWidth={1.5} /></div>
                                        <p className="text-slate-800 font-bold text-lg">No history available</p>
                                        <p className="text-slate-500 text-sm max-w-xs mt-2">Changes are recorded when you save updates to an existing component.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                                        {(() => {
                                            const yn = (v: any) => (v ? 'Yes' : 'No');
                                            const selectedIndex = selectedRecordId ? history.findIndex(r => r.id === selectedRecordId) : 0;
                                            const histState: any = {
                                                'Component Name': name,
                                                'Name in Payslip': payslipName,
                                                'Effective Month': effectiveDate,
                                                'Status': isActive ? 'Active' : 'Inactive',
                                                'Deduction Type': deductionType,
                                                'Nature of Deduction': natureOfDeduction === 'Variable' ? 'Variable Pay' : 'Fixed Pay',
                                                'Calculation Method': calcMethod,
                                                'Amount / %': amountOrPercent || 'Not set',
                                                'Deduction Timing': deductionTiming,
                                                'Round Off': roundOffSetting,
                                                'Taxable Earning': isTaxableEarning ? 'Yes' : 'No',
                                                'Tax Treatment': isTaxableEarning ? taxTreatment : 'Tax Deductible',
                                                'Tax Computation': isTaxableEarning ? taxComputation : 'N/A',
                                                'Income Tax Section': isTaxableEarning ? (incomeTaxSection || 'Not set') : 'N/A',
                                                'Pro-Rata': yn(isProRata),
                                                'Include Monthly Payout': yn(includeMonthlyPayout),
                                                'Prorate DOJ/DOL': yn(prorateDojDol),
                                                'Include in First Salary': yn(includeInFirstSalaryDeduction),
                                                'Include Arrears': yn(includeArrears),
                                                'Show in Payslip': yn(showInPayslip),
                                            };
                                            if (selectedIndex > 0) {
                                                for (let i = 0; i < selectedIndex; i++) {
                                                    histState[history[i].field] = history[i].oldValue;
                                                }
                                            }
                                            const renderField = (label: string) => {
                                                const isChanged = selectedRecordId
                                                    ? history[selectedIndex]?.field === label
                                                    : (history.length > 0 && history[0].field === label);
                                                return (
                                                    <div className="space-y-1.5" key={label}>
                                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
                                                        <div className={`text-sm font-medium p-3 rounded-xl border ${isChanged ? 'bg-sky-50/50 border-sky-100 text-sky-900 shadow-sm' : 'bg-slate-50/30 border-slate-100 text-slate-700'}`}>
                                                            {histState[label] ?? 'Not set'}
                                                            {isChanged && <span className="ml-2 text-[10px] bg-sky-100 text-sky-600 px-1.5 py-0.5 rounded font-bold">CHANGED</span>}
                                                        </div>
                                                    </div>
                                                );
                                            };
                                            const renderSection = (title: string) => (
                                                <div className="md:col-span-2 pt-2 pb-1 border-b border-slate-100">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em]">{title}</span>
                                                </div>
                                            );
                                            return <>
                                                {renderSection('Basic Info')}
                                                {renderField('Component Name')}
                                                {renderField('Name in Payslip')}
                                                {renderField('Effective Month')}
                                                {renderField('Status')}
                                                {renderSection('Deduction Configuration')}
                                                {renderField('Deduction Type')}
                                                {renderField('Nature of Deduction')}
                                                {renderField('Calculation Method')}
                                                {renderField('Amount / %')}
                                                {renderField('Deduction Timing')}
                                                {renderField('Round Off')}
                                                {renderSection('Tax')}
                                                {renderField('Taxable Earning')}
                                                {renderField('Tax Treatment')}
                                                {renderField('Tax Computation')}
                                                {renderField('Income Tax Section')}
                                                {renderSection('Payout & Proration')}
                                                {renderField('Pro-Rata')}
                                                {renderField('Include Monthly Payout')}
                                                {renderField('Prorate DOJ/DOL')}
                                                {renderField('Include in First Salary')}
                                                {renderField('Include Arrears')}
                                                {renderField('Show in Payslip')}
                                            </>;
                                        })()}
                                    </div>
                                )}
                            </div>
                            {/* Right: Version sidebar */}
                            <div className="w-full lg:w-[300px] bg-slate-50 p-6 overflow-y-auto max-h-[520px]">
                                <div className="mb-5">
                                    <h4 className="text-[12px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Version History</h4>
                                    <p className="text-[11px] text-slate-400 font-medium">View previous versions of this component.</p>
                                </div>
                                <div className="space-y-3">
                                    {history.length === 0 ? (
                                        <div className="py-12 text-center text-slate-400 text-xs italic">No versions recorded.</div>
                                    ) : history.map((record, index) => (
                                        <button key={record.id} onClick={() => setSelectedRecordId(record.id)}
                                            className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 relative ${(selectedRecordId === record.id || (!selectedRecordId && index === 0)) ? 'bg-white border-sky-200 shadow-md ring-1 ring-sky-100' : 'bg-transparent border-slate-200/60 hover:bg-white hover:border-slate-300'}`}>
                                            <div className="flex flex-col gap-2.5">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex flex-col">
                                                        <span className="text-[13px] font-bold text-slate-800">{record.timestamp.split(', ')[0]}</span>
                                                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{record.timestamp.split(', ')[1]}</span>
                                                    </div>
                                                    {index === 0 && <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[9px] font-bold rounded uppercase border border-emerald-100 shrink-0">Current</span>}
                                                </div>
                                                <div className="bg-slate-100 rounded-lg px-2.5 py-1.5 space-y-0.5">
                                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{record.field}</span>
                                                    <div className="flex items-center gap-1.5 text-[11px]">
                                                        <span className="text-slate-400 line-through">{record.oldValue}</span>
                                                        <span className="text-slate-300">→</span>
                                                        <span className="text-sky-700 font-semibold">{record.newValue}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-5 h-5 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500 uppercase">{record.changedBy.charAt(0)}</div>
                                                    <span className="text-[11px] font-medium text-slate-500">{record.changedBy}</span>
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (<>
                <div className="p-8 space-y-6 overflow-y-auto flex-1">
                    {/* Target Selection */}
                    <div className="w-1/2 hidden">
                        <label className="block text-xs font-bold text-slate-500 mb-1.5">Business Unit or Paygroup <span className="text-rose-500">*</span></label>
                        <div className="relative">
                            <select
                                disabled
                                value={localSelectedTarget}
                                onChange={(e) => setLocalSelectedTarget(e.target.value)}
                                className={`w-full px-3 py-2.5 border rounded-lg text-sm bg-slate-50 opacity-80 cursor-not-allowed text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 ${error && error.includes('Business Unit') ? 'border-rose-500' : 'border-slate-200'}`}
                            >
                                <option value="">Select a unit or paygroup</option>
                                <optgroup label="Business Units">
                                    {BUSINESS_UNITS.map(bu => (
                                        <option key={bu} value={`bu:${bu}`}>{bu}</option>
                                    ))}
                                </optgroup>
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                        </div>
                        {error && error.includes('Business Unit') && <p className="text-[10px] text-rose-500 mt-1">{error}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Component Name <span className="text-rose-500">*</span></label>
                            <input type="text" value={name} onChange={(e) => { setName(e.target.value); setError(null); }} placeholder="Enter Component Name" className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 ${error === 'Component Name is mandatory' ? 'border-rose-500' : 'border-slate-200'}`} />
                            {error === 'Component Name is mandatory' && <p className="text-[10px] text-rose-500 mt-1 font-medium">{error}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Name in Payslip <span className="text-rose-500">*</span></label>
                            <input type="text" value={payslipName} onChange={(e) => { setPayslipName(e.target.value); setError(null); }} placeholder="Enter Payslip Name" className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 ${error === 'Name in Payslip is mandatory' ? 'border-rose-500' : 'border-slate-200'}`} />
                            {error === 'Name in Payslip is mandatory' && <p className="text-[10px] text-rose-500 mt-1 font-medium">{error}</p>}
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Effective Month <span className="text-rose-500">*</span></label>
                                <div className="relative w-44">
                                    <select value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-slate-600 appearance-none bg-white">
                                        {Array.from(new Set([...EFFECTIVE_MONTHS, ...(effectiveDate ? [effectiveDate] : [])])).map(m => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                </div>
                                {initialData?.effectiveDate && (
                                    <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                                        Originally effective from: <span className="font-bold text-slate-500">{initialData.effectiveDate}</span>
                                    </p>
                                )}
                            </div>
                    </div>

                    {/* Nature of Deduction */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Nature of Deduction <span className="text-rose-500">*</span></label>
                        <div className="flex gap-6">
                            {(['Fixed', 'Variable'] as const).map((option) => (
                                <label key={option} className="flex items-center gap-2 cursor-pointer group">
                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${natureOfDeduction === option ? 'border-purple-600' : 'border-slate-300'}`}>
                                        {natureOfDeduction === option && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                                    </div>
                                    <input type="radio" className="hidden" checked={natureOfDeduction === option} onChange={() => {
                                        setNatureOfDeduction(option);
                                        setCalcMethod('Flat');
                                    }} />
                                    <span className="text-sm text-slate-700 font-medium">{option}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Calculation Method */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-3">Calculation Method <span className="text-rose-500">*</span></label>
                            <div className="flex items-center gap-2 h-[42px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg w-fit">
                                <div className="w-2 h-2 rounded-full bg-sky-600"></div>
                                <span className="text-sm text-slate-700 font-medium">Flat Amount</span>
                            </div>
                        </div>
                        <div className="w-1/2">
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Enter Amount (Annual) <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={amountOrPercent}
                                    onChange={(e) => setAmountOrPercent(e.target.value)}
                                    placeholder={calcMethod === 'Percentage' ? 'Enter Percentage' : 'Enter Amount (Annual)'}
                                    className="w-full pl-3 pr-10 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                                />
                                <div className="absolute right-0 top-0 h-full px-3 bg-slate-100 border-l border-slate-200 rounded-r-lg flex items-center text-slate-500 font-medium text-sm">
                                    {calcMethod === 'Percentage' ? '%' : '₹'}
                                </div>
                            </div>
                        </div>
                    </div>



                    {/* Taxable deduction fields - always visible */}
                    <div className="space-y-4">
                        <div className="space-y-3">
                            <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                                <div className="w-1/2">
                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Tax Treatment <span className="text-rose-500">*</span></label>
                                    <div className="relative">
                                        <select
                                            value={taxTreatment}
                                            onChange={(e) => setTaxTreatment(e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all appearance-none bg-white"
                                        >
                                            <option value="Fully Taxable">Fully Taxable</option>
                                            <option value="Partially Exempt">Partially Exempt</option>
                                            <option value="Non Taxable">Non Taxable</option>
                                        </select>
                                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1.5">
                                        {taxTreatment === 'Fully Taxable' && "Entire amount is added to taxable income."}
                                        {taxTreatment === 'Partially Exempt' && "Only a part of the amount is exempt; the rest is taxable."}
                                        {taxTreatment === 'Non Taxable' && "Entire amount is exempt from income tax."}
                                    </p>
                                </div>

                                {taxTreatment !== 'Non Taxable' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                                    {taxTreatment === 'Partially Exempt' && (
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1.5">Non Taxable Limit</label>
                                            <input
                                                type="text"
                                                value={nonTaxableLimit}
                                                onChange={e => setNonTaxableLimit(e.target.value.replace(/[^0-9]/g, ''))}
                                                placeholder="Enter Amount"
                                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium text-slate-700"
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 mb-2">Tax computation <span className="text-rose-500">*</span></label>
                                        <div className="flex gap-6 h-[40px] items-center">
                                            {(['Proportionally', 'Pay month'] as const).map((option) => (
                                                <label key={option} className="flex items-center gap-2 cursor-pointer group">
                                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${taxComputation === option ? 'border-purple-600' : 'border-slate-300'}`}>
                                                        {taxComputation === option && <div className="w-2 h-2 rounded-full bg-purple-600" />}
                                                    </div>
                                                    <input type="radio" className="hidden" checked={taxComputation === option} onChange={() => setTaxComputation(option)} />
                                                    <span className="text-sm text-slate-700 font-medium">{option}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="relative">
                                        <label className="block text-xs font-bold text-slate-500 mb-1.5">
                                            Income tax section {taxTreatment === 'Partially Exempt' && <span className="text-rose-500">*</span>}
                                        </label>
                                        <div
                                            onClick={() => setIsSectionDropdownOpen(!isSectionDropdownOpen)}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white cursor-pointer flex justify-between items-center text-slate-700 font-medium"
                                        >
                                            <span>{incomeTaxSection || 'Select Section'}</span>
                                            <ChevronDown className={`text-slate-400 transition-transform ${isSectionDropdownOpen ? 'rotate-180' : ''}`} size={16} />
                                        </div>
                                        {isSectionDropdownOpen && (
                                            <>
                                                <div className="fixed inset-0 z-[60]" onClick={() => setIsSectionDropdownOpen(false)} />
                                                <div className="absolute top-full left-0 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg z-[70] py-1 max-h-48 overflow-y-auto animate-in fade-in slide-in-from-top-2">
                                                    {[
                                                        "Section_10(14)(i)",
                                                        "Section_10(14)(ii)",
                                                        "Section_10(5)",
                                                        "Section_17(2)(Viii)",
                                                        "Section_10(13)(a)"
                                                    ].map(section => (
                                                        <div
                                                            key={section}
                                                            onClick={() => { setIncomeTaxSection(section); setIsSectionDropdownOpen(false); }}
                                                            className="px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center justify-between"
                                                        >
                                                            {section}
                                                            {incomeTaxSection === section && <Check size={14} className="text-purple-600" />}
                                                        </div>
                                                    ))}
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {taxTreatment !== 'Partially Exempt' && taxTreatment !== 'Non Taxable' && (
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1.5">Section maximum limit</label>
                                            <input
                                                type="text"
                                                value={sectionMaxLimit}
                                                onChange={e => setSectionMaxLimit(e.target.value.replace(/[^0-9]/g, ''))}
                                                placeholder="Enter Amount"
                                                className="w-32 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium text-slate-700"
                                            />
                                        </div>
                                    )}
                                </div>
                                )}
                            </div>
                        </div>

                        {/* Deduction Timing - hidden when Non Taxable */}
                        {taxTreatment !== 'Non Taxable' && (
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Deduction Timing <span className="text-rose-500">*</span></label>
                            <div className="flex gap-6">
                                {(['Pre-tax', 'Post-tax'] as const).map(timing => (
                                    <label key={timing} className="flex items-center gap-2 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${deductionTiming === timing ? 'border-purple-600' : 'border-slate-300'}`}>
                                            {deductionTiming === timing && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                                        </div>
                                        <input
                                            type="radio"
                                            className="hidden"
                                            checked={deductionTiming === timing}
                                            onChange={() => setDeductionTiming(timing)}
                                        />
                                        <span className="text-sm text-slate-700 font-medium">{timing === 'Pre-tax' ? 'Pre-tax deduction' : 'Post-tax deduction'}</span>
                                    </label>
                                ))}
                            </div>
                            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                                Pre-tax — deducted before income tax calculation, reducing taxable income (e.g. PF, NPS). <br />
                                Post-tax — deducted after income tax calculation (e.g. loan recovery, salary advance).
                            </p>
                        </div>
                        )}
                    </div>

                    <div className="pt-2 flex flex-col gap-3">
                        {/* Hide as per request: Round off settings */}
                        {false && (
                        <div className="pb-1">
                            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                                <span>Round off settings <span className="text-rose-500">*</span></span>
                                <div className="group relative">
                                    <Info size={14} className="text-slate-400 cursor-help hover:text-purple-500 transition-colors" />
                                    <div className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-slate-800 text-white text-[11px] rounded-xl shadow-xl z-50 animate-in fade-in zoom-in-95 duration-200 font-normal">
                                        <div className="space-y-1.5 leading-relaxed">
                                            <p><span className="font-bold text-purple-300">Floor:</span> Rounds decimals down to the nearest whole number (e.g. 3.7 to 3)</p>
                                            <p><span className="font-bold text-purple-300">Ceiling:</span> Rounds decimals up to the nearest whole number (e.g. 3.2 to 4)</p>
                                        </div>
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-slate-800" />
                                    </div>
                                </div>
                            </label>
                            <div className="flex gap-6">
                                {(['Floor', 'Ceiling'] as const).map((option) => (
                                    <label key={option} className="flex items-center gap-2 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${roundOffSetting === option ? 'border-purple-600' : 'border-slate-300'}`}>
                                            {roundOffSetting === option && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                                        </div>
                                        <input type="radio" className="hidden" checked={roundOffSetting === option} onChange={() => setRoundOffSetting(option)} />
                                        <span className="text-sm text-slate-700 font-medium">{option}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                        )}

                        <label className="flex items-start gap-2 cursor-pointer group">
                            <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${isProRata ? "bg-purple-600 border-purple-600" : "border-slate-300 bg-white group-hover:border-purple-400"}`}>
                                {isProRata && <Check size={14} className="text-white" />}
                            </div>
                            <input type="checkbox" className="hidden" checked={isProRata} onChange={() => setIsProRata(!isProRata)} />
                            <div>
                                <span className="text-sm font-bold text-slate-700">Calculate on pro-rata basis</span>
                                <p className="text-xs text-slate-500">Deduction will be adjusted based on employee working days.</p>
                            </div>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${prorateDojDol ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white group-hover:border-purple-400'}`}>
                                {prorateDojDol && <Check size={14} className="text-white" />}
                            </div>
                            <input type="checkbox" className="hidden" checked={prorateDojDol} onChange={() => setProrateDojDol(!prorateDojDol)} />
                            <span className="text-sm font-medium text-slate-700">Prorate as per D.O.J / D.O.L</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${includeInFirstSalaryDeduction ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white group-hover:border-purple-400'}`}>
                                {includeInFirstSalaryDeduction && <Check size={14} className="text-white" />}
                            </div>
                            <input type="checkbox" className="hidden" checked={includeInFirstSalaryDeduction} onChange={() => setIncludeInFirstSalaryDeduction(!includeInFirstSalaryDeduction)} />
                            <span className="text-sm font-medium text-slate-700">Include in the employee's first salary</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${includeArrears ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white group-hover:border-purple-400'}`}>
                                {includeArrears && <Check size={14} className="text-white" />}
                            </div>
                            <input type="checkbox" className="hidden" checked={includeArrears} onChange={() => setIncludeArrears(!includeArrears)} />
                            <span className="text-sm font-medium text-slate-700">Include Arrears</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${showInPayslip ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white group-hover:border-purple-400'}`}>
                                {showInPayslip && <Check size={14} className="text-white" />}
                            </div>
                            <input type="checkbox" className="hidden" checked={showInPayslip} onChange={() => setShowInPayslip(!showInPayslip)} />
                            <span className="text-sm font-medium text-slate-700">Show in Payslip</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isActive ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white group-hover:border-purple-400'}`}>
                                {isActive && <Check size={14} className="text-white" />}
                            </div>
                            <input type="checkbox" className="hidden" checked={isActive} onChange={() => setIsActive(!isActive)} />
                            <span className="text-sm font-medium text-slate-700">Mark as Active</span>
                        </label>
                    </div>
                </div>
                <div className="px-8 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 shrink-0">
                    <button onClick={onCancel} className="px-6 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium text-sm transition-colors">Cancel</button>
                    <button onClick={handleSave} className="px-6 py-2 bg-[#444CE7] text-white rounded-lg hover:bg-[#3538CD] font-medium text-sm shadow-sm transition-colors">{initialData ? 'Update' : 'Save'}</button>
                </div>
                </>)}
            </div>
    );
};

// --- Detailed Add Reimbursement Form ---
const AddReimbursementComponentForm: React.FC<AddEarningFormProps> = ({ onCancel, onSave, initialData, paygroups, selectedTarget }) => {
    const [name, setName] = useState(initialData?.name || '');
    const [payslipName, setPayslipName] = useState(initialData?.payslipName || '');
    const [amount, setAmount] = useState(initialData?.amountOrPercent || '');
    const [isActive, setIsActive] = useState(initialData?.status ?? true);
    const [effectiveDate, setEffectiveDate] = useState(initialData?.effectiveDate || new Date().toISOString().split('T')[0]);
    const [showInPayslip, setShowInPayslip] = useState(initialData?.showInPayslip ?? true);
    const [taxTreatment, setTaxTreatment] = useState(initialData?.taxable && initialData.taxable !== 'Tax Deductible' ? initialData.taxable : 'Fully Taxable');
    const [error, setError] = useState<string | null>(null);

    const [localSelectedTarget, setLocalSelectedTarget] = useState(() => {
        if (initialData?.targetId && initialData?.targetType) {
            const prefix = initialData.targetType === 'Paygroup' ? 'pg' : 'bu';
            return `${prefix}:${initialData.targetId}`;
        }
        return selectedTarget === 'all' ? "bu:MindInventory" : selectedTarget;
    });

    const [natureOfPay, setNatureOfPay] = useState<'Fixed' | 'Variable'>(
        initialData?.type === 'Variable Pay' ? 'Variable' : 'Fixed'
    );

    const [activeTab, setActiveTab] = useState<'Configuration' | 'History'>('Configuration');
    const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
    const [calcMethod, setCalcMethod] = useState<'Flat' | 'Percentage'>(
        initialData?.calcMethod || 'Flat'
    );
    const [selectedComponents, setSelectedComponents] = useState<string[]>(['CTC']);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const history = (initialData as any)?.history || [];

    const handleSave = () => {
        if (!name) {
            setError('Component Name is mandatory');
            return;
        }
        if (!localSelectedTarget) {
            setError('Business Unit or Paygroup is mandatory');
            return;
        }
        setError(null);

        const updatedData: Partial<SalaryComponent> = {
            name,
            payslipName,
            amountOrPercent: amount,
            status: isActive,
            effectiveDate,
            showInPayslip,
            type: natureOfPay === 'Variable' ? 'Variable Pay' : 'Fixed Pay',
            category: 'Reimbursements',
            calcMethod: calcMethod,
            calculation: calcMethod === 'Flat' ? `Fixed Amount` : `${amount}% of ${selectedComponents.join(', ')}`,
            taxable: taxTreatment as any,
        };

        const [targetTypeRaw, targetId] = localSelectedTarget.split(':');
        const targetType = targetTypeRaw === 'pg' ? 'Paygroup' : 'BusinessUnit';

        const newHistoryRecords: any[] = [];
        const timestamp = new Date().toLocaleString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: true
        });
        const changedBy = 'Admin';

        const addHistory = (field: string, oldVal: any, newVal: any) => {
            const o = Array.isArray(oldVal) ? oldVal.join(', ') : String(oldVal ?? 'Not set');
            const n = Array.isArray(newVal) ? newVal.join(', ') : String(newVal ?? 'Not set');
            if (o !== n) {
                newHistoryRecords.push({
                    id: Math.random().toString(36).substr(2, 9),
                    timestamp,
                    changedBy,
                    field,
                    oldValue: o,
                    newValue: n
                });
            }
        };

        const yn = (v: any) => (v ? 'Yes' : 'No');
        if (initialData) {
            addHistory('Component Name', initialData.name, name);
            addHistory('Name in Payslip', initialData.payslipName, payslipName);
            addHistory('Effective Month', initialData.effectiveDate, effectiveDate);
            addHistory('Status', initialData.status !== false ? 'Active' : 'Inactive', isActive ? 'Active' : 'Inactive');
            addHistory('Nature of Pay', initialData.type, natureOfPay === 'Variable' ? 'Variable Pay' : 'Fixed Pay');
            addHistory('Calculation Method', initialData.calcMethod, calcMethod);
            addHistory('Amount / %', amount, amount);
            addHistory('Tax Treatment', initialData.taxable || 'N/A', taxTreatment);
            addHistory('Show in Payslip', yn(initialData.showInPayslip), yn(showInPayslip));
        }

        onSave({ 
            ...updatedData, 
            targetId, 
            targetType,
            history: [...((initialData as any)?.history || []), ...newHistoryRecords]
        });
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col w-full animate-in slide-in-from-right-2 duration-300 min-h-[500px]">
            <div className="bg-slate-50 border-b border-slate-200">
                <div className="flex justify-between items-center px-6 py-4">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => { if (activeTab === 'History') setActiveTab('Configuration'); else onCancel(); }}
                            className="p-2 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-all group border border-slate-200 bg-white"
                            title={activeTab === 'History' ? 'Back to Config' : 'Back to List'}
                        >
                            <ArrowLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                        </button>
                        <div>
                            <h3 className="text-xl font-bold text-slate-800">
                                {activeTab === 'History' ? 'Audit History' : (initialData ? `Edit Reimbursement Component` : 'Add Reimbursement Component')}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                {activeTab === 'History' ? 'Track all modifications and version updates' : 'Define and configure reimbursement parameters'}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                        <button
                            onClick={() => setActiveTab('Configuration')}
                            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center gap-2 ${activeTab === 'Configuration' ? 'bg-sky-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
                        >
                            <Settings size={16} /> Configuration
                        </button>
                        {initialData && (
                            <button
                                onClick={() => setActiveTab('History')}
                                className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center gap-2 ${activeTab === 'History' ? 'bg-sky-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
                            >
                                <History size={16} /> Audit History
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
                {activeTab === 'History' ? (
                    <div className="flex-1 flex overflow-hidden">
                        <div className="flex-1 p-8 overflow-y-auto bg-white">
                            <div className="max-w-4xl mx-auto space-y-8">
                                <div className="flex items-center justify-between group">
                                    <h4 className="text-base font-bold text-slate-800">Configuration Details</h4>
                                    {(!selectedRecordId || selectedRecordId === history[0]?.id) && history.length > 0 && (
                                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase rounded border border-emerald-100">Current Version</span>
                                    )}
                                </div>
                                {history.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-20 text-center">
                                        <div className="p-4 bg-slate-50 rounded-2xl text-slate-300 mb-4"><Clock size={40} strokeWidth={1.5} /></div>
                                        <p className="text-slate-800 font-bold text-lg">No history available</p>
                                        <p className="text-slate-500 text-sm max-w-xs mt-2">Changes are recorded when you save updates to an existing component.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                                        {(() => {
                                            const yn = (v: any) => (v ? 'Yes' : 'No');
                                            const selectedIndex = selectedRecordId ? history.findIndex((r: any) => r.id === selectedRecordId) : 0;
                                            const histState: any = {
                                                'Component Name': name,
                                                'Name in Payslip': payslipName,
                                                'Effective Month': effectiveDate,
                                                'Status': isActive ? 'Active' : 'Inactive',
                                                'Nature of Pay': natureOfPay === 'Variable' ? 'Variable Pay' : 'Fixed Pay',
                                                'Calculation Method': calcMethod,
                                                'Amount / %': amount || 'Not set',
                                                'Tax Treatment': taxTreatment,
                                                'Show in Payslip': yn(showInPayslip),
                                            };
                                            if (selectedIndex > 0) {
                                                for (let i = 0; i < selectedIndex; i++) {
                                                    histState[history[i].field] = history[i].oldValue;
                                                }
                                            }
                                            const renderField = (label: string) => {
                                                const isChanged = selectedRecordId
                                                    ? history[selectedIndex]?.field === label
                                                    : (history.length > 0 && history[0].field === label);
                                                return (
                                                    <div className="space-y-1.5" key={label}>
                                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
                                                        <div className={`text-sm font-medium p-3 rounded-xl border ${isChanged ? 'bg-sky-50/50 border-sky-100 text-sky-900 shadow-sm' : 'bg-slate-50/30 border-slate-100 text-slate-700'}`}>
                                                            {histState[label] ?? 'Not set'}
                                                            {isChanged && <span className="ml-2 text-[10px] bg-sky-100 text-sky-600 px-1.5 py-0.5 rounded font-bold">CHANGED</span>}
                                                        </div>
                                                    </div>
                                                );
                                            };
                                            const renderSection = (title: string) => (
                                                <div className="md:col-span-2 pt-2 pb-1 border-b border-slate-100">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em]">{title}</span>
                                                </div>
                                            );
                                            return <>
                                                {renderSection('Basic Info')}
                                                {renderField('Component Name')}
                                                {renderField('Name in Payslip')}
                                                {renderField('Effective Month')}
                                                {renderField('Status')}
                                                {renderSection('Configuration')}
                                                {renderField('Nature of Pay')}
                                                {renderField('Calculation Method')}
                                                {renderField('Amount / %')}
                                                {renderField('Tax Treatment')}
                                                {renderField('Show in Payslip')}
                                            </>;
                                        })()}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="w-full lg:w-[300px] bg-slate-50 p-6 overflow-y-auto max-h-[520px]">
                            <div className="mb-5">
                                <h4 className="text-[12px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Version History</h4>
                                <p className="text-[11px] text-slate-400 font-medium">View previous versions of this component.</p>
                            </div>
                            <div className="space-y-3">
                                {history.length === 0 ? (
                                    <div className="py-12 text-center text-slate-400 text-xs italic">No versions recorded.</div>
                                ) : (
                                    history.map((record: any, idx: number) => (
                                        <button
                                            key={record.id}
                                            onClick={() => setSelectedRecordId(record.id)}
                                            className={`w-full text-left p-4 rounded-xl border transition-all ${selectedRecordId === record.id || (!selectedRecordId && idx === 0) ? 'bg-white border-sky-200 shadow-md shadow-sky-100/50 scale-[1.02]' : 'bg-white/50 border-slate-100 hover:border-slate-200'}`}
                                        >
                                            <div className="flex justify-between items-start mb-2">
                                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${record.field === 'Status' ? (record.newValue === 'Active' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600') : 'bg-sky-50 text-sky-600'}`}>
                                                    {record.field} Update
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-medium">{record.timestamp}</span>
                                            </div>
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                                                    <span className="text-xs text-slate-400 line-through truncate">{record.oldValue}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-sky-500"></div>
                                                    <span className="text-xs font-bold text-slate-700 truncate">{record.newValue}</span>
                                                </div>
                                            </div>
                                            <div className="mt-2 pt-2 border-t border-slate-50 flex items-center gap-2">
                                                <div className="w-4 h-4 rounded-full bg-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-500">{record.changedBy[0]}</div>
                                                <span className="text-[10px] font-medium text-slate-500">Modified by {record.changedBy}</span>
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="p-8 space-y-6 overflow-y-auto flex-1 bg-white">
                            {/* Names */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Component Name <span className="text-rose-500">*</span></label>
                                    <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter Component Name" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Name in Payslip <span className="text-rose-500">*</span></label>
                                    <input type="text" value={payslipName} onChange={(e) => setPayslipName(e.target.value)} placeholder="Enter Name in Payslip" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all" />
                                </div>
                                {initialData && (
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 mb-1.5">Effective Date</label>
                                        <input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-slate-600 transition-all" />
                                    </div>
                                )}
                            </div>

                            {/* Nature of Pay */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-2">Nature of Pay <span className="text-rose-500">*</span></label>
                                    <div className="flex gap-6">
                                        {['Fixed', 'Variable'].map(type => (
                                            <label key={type} className="flex items-center gap-2 cursor-pointer group">
                                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${natureOfPay === type ? 'border-purple-600' : 'border-slate-300'}`}>
                                                    {natureOfPay === type && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                                                </div>
                                                <input type="radio" className="hidden" checked={natureOfPay === type} onChange={() => setNatureOfPay(type as any)} />
                                                <span className="text-sm text-slate-700 font-medium">{type} Pay</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Calculation Method, Enter Amount & Tax Treatment */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-2">Calculation Method <span className="text-rose-500">*</span></label>
                                    <div className="flex items-center gap-6 h-[42px]">
                                        <label className="flex items-center gap-2 cursor-pointer group">
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${calcMethod === 'Flat' ? 'border-purple-600' : 'border-slate-300'}`}>
                                                {calcMethod === 'Flat' && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                                            </div>
                                            <input type="radio" className="hidden" checked={calcMethod === 'Flat'} onChange={() => setCalcMethod('Flat')} />
                                            <span className="text-sm text-slate-700 font-medium">Flat Amount</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer group">
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${calcMethod === 'Percentage' ? 'border-purple-600' : 'border-slate-300'}`}>
                                                {calcMethod === 'Percentage' && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                                            </div>
                                            <input type="radio" className="hidden" checked={calcMethod === 'Percentage'} onChange={() => setCalcMethod('Percentage')} />
                                            <span className="text-sm text-slate-700 font-medium">Percentage of</span>
                                        </label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                disabled={calcMethod !== 'Percentage'}
                                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                                className="h-9 px-3 border border-slate-200 rounded text-sm text-slate-600 bg-slate-50 flex items-center gap-2 focus:outline-none focus:border-purple-500 disabled:opacity-50 min-w-[100px] justify-between transition-all"
                                            >
                                                <span className="truncate max-w-[80px]">
                                                    {selectedComponents.length > 0 ? selectedComponents.join(', ') : 'Select'}
                                                </span>
                                                <ChevronDown size={14} className="text-slate-400" />
                                            </button>

                                            {isDropdownOpen && calcMethod === 'Percentage' && (
                                                <>
                                                    <div
                                                        className="fixed inset-0 z-40"
                                                        onClick={() => setIsDropdownOpen(false)}
                                                    />
                                                    <div className="absolute top-full left-0 mt-1 w-40 bg-white border border-slate-200 rounded-lg shadow-lg z-50 py-1 max-h-48 overflow-y-auto hidden-scrollbar animate-in slide-in-from-top-2">
                                                        {['CTC', 'Basic', 'Gross'].map(comp => (
                                                            <label key={comp} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedComponents.includes(comp)}
                                                                    onChange={(e) => {
                                                                        if (e.target.checked) {
                                                                            setSelectedComponents([...selectedComponents, comp]);
                                                                        } else {
                                                                            setSelectedComponents(selectedComponents.filter(c => c !== comp));
                                                                        }
                                                                    }}
                                                                    className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                                                />
                                                                <span className="text-sm text-slate-700">{comp}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-2">
                                        {calcMethod === 'Percentage' ? 'Enter Percentage' : 'Enter Amount'} <span className="text-rose-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder={calcMethod === 'Percentage' ? 'Enter Percentage' : 'Enter Amount'}
                                            className="w-full pl-3 pr-10 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium text-slate-800"
                                        />
                                        <div className="absolute right-0 top-0 h-full px-3 bg-slate-100 border-l border-slate-200 rounded-r-lg flex items-center text-slate-500 font-medium text-sm">
                                            {calcMethod === 'Percentage' ? '%' : '₹'}
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Tax Treatment <span className="text-rose-500">*</span></label>
                                    <div className="relative">
                                        <select
                                            value={taxTreatment}
                                            onChange={(e) => setTaxTreatment(e.target.value as any)}
                                            className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 appearance-none bg-white text-slate-700 font-medium"
                                        >
                                            <option value="Fully Taxable">Fully Taxable</option>
                                            <option value="Fully Exempt">Fully Exempt</option>
                                            <option value="Partially Exempt">Partially Exempt</option>
                                        </select>
                                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                    </div>
                                    <p className="text-[10px] text-slate-500 mt-1.5">
                                        {taxTreatment === 'Fully Taxable' && "Entire amount is added to taxable income."}
                                        {taxTreatment === 'Fully Exempt' && "Entire amount is exempt from income tax."}
                                        {taxTreatment === 'Partially Exempt' && "Only a part of the amount is exempt; the rest is taxable."}
                                    </p>
                                </div>
                            </div>

                            {/* Checkboxes */}
                            <div className="pt-2 flex flex-col gap-3">
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${showInPayslip ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white group-hover:border-purple-400'}`}>
                                        {showInPayslip && <Check size={14} className="text-white" />}
                                    </div>
                                    <input type="checkbox" className="hidden" checked={showInPayslip} onChange={() => setShowInPayslip(!showInPayslip)} />
                                    <span className="text-sm font-medium text-slate-700">Show in Payslip</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isActive ? 'bg-purple-600 border-purple-600' : 'border-slate-300 bg-white group-hover:border-purple-400'}`}>
                                        {isActive && <Check size={14} className="text-white" />}
                                    </div>
                                    <input type="checkbox" className="hidden" checked={isActive} onChange={() => setIsActive(!isActive)} />
                                    <span className="text-sm font-medium text-slate-700">Mark as Active</span>
                                </label>
                            </div>
                        </div>

                        <div className="px-8 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 shrink-0">
                            <button onClick={onCancel} className="px-6 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium text-sm transition-colors">Cancel</button>
                            <button onClick={handleSave} className="px-6 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 font-medium text-sm shadow-sm transition-colors">{initialData ? 'Update' : 'Save'}</button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

const EARNINGS_FIELDS = [
    { name: 'Component Name', icon: Tag },
    { name: 'Nature of Pay', icon: FileText },
    { name: 'Calculation Method', icon: Calculator },
    { name: 'Taxable', icon: CheckCircle },
];

const DEDUCTIONS_FIELDS = [
    { name: 'Component Name', icon: Tag },
    { name: 'Nature of Deduction', icon: FileText },
    { name: 'Taxable', icon: CheckCircle },
];

const HRSalaryComponents: React.FC = () => {
    const [activeTab, setActiveTab] = useState('Earnings');
    const [selectedTarget, setSelectedTarget] = useState('all');
    const [paygroups, setPaygroups] = useState<any[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;
    const [searchQuery, setSearchQuery] = useState('');
    const [showConfigureOrderPanel, setShowConfigureOrderPanel] = useState(false);
    const [configuredOrder, setConfiguredOrder] = useState<string[]>([]);
    const [draggedItem, setDraggedItem] = useState<string | null>(null);
    const [panelComponents, setPanelComponents] = useState<SalaryComponent[]>([]);

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery, selectedTarget]);

    // Initialize state
    const [components, setComponents] = useState<SalaryComponent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const fetchPaygroups = async () => {
        const { data, error } = await supabase
            .from('paygroups')
            .select('*');
        if (error) console.error('Error fetching paygroups:', error);
        else setPaygroups(data || []);
    };

    const fetchComponents = async () => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from('salary_components')
            .select('*')
            .order('created_at', { ascending: false });

        if (error || !data || data.length === 0) {
            if (error) console.error('Error fetching components:', error);
            setComponents(INITIAL_DATA);
        } else {
            const mappedData: SalaryComponent[] = data.map(item => ({
                id: item.id,
                name: item.name,
                type: item.type,
                calculation: item.calculation,
                taxable: item.taxable,
                status: item.status,
                category: item.category,
                amountOrPercent: item.amount_or_percent,
                minAmount: item.min_amount,
                calcMethod: item.calc_method,
                payslipName: item.payslip_name,
                frequency: item.frequency,
                considerEPF: item.consider_epf,
                considerESI: item.consider_esi,
                effectiveDate: item.effective_date,
                deductionType: item.deduction_type,
                showInPayslip: item.show_in_payslip,
                created: item.created_by,
                lastModified: item.last_updated_by,
                createdAt: item.created_at,
                updatedAt: item.updated_at,
                isSystem: isProtectedSalaryComponent({ name: item.name, isSystem: item.is_system }),
                targetId: item.target_id,
                targetType: item.target_type,
                considerGratuity: item.consider_gratuity,
                isProRata: item.is_pro_rata,
                deductionTiming: item.deduction_timing,
                includeMonthlyPayout: item.include_monthly_payout,
                prorateDojDol: item.prorate_doj_dol,
                includeInFirstSalaryDeduction: item.include_in_first_salary,
                includeInFirstSalary: item.include_in_first_salary,
                includeArrears: item.include_arrears,
                roundOffSetting: item.round_off_setting,
                taxComputation: item.tax_computation,
                incomeTaxSection: item.income_tax_section,
                sectionMaxLimit: item.section_max_limit,
                nonTaxableLimit: item.non_taxable_limit,
                includeInCTC: item.include_in_ctc,
                includeInGross: item.include_in_gross,
                includeInPayout: item.include_in_payout,
                considerPT: item.consider_pt,
                considerLWF: item.consider_lwf,
                considerLeaveEncashment: item.consider_leave_encashment,
                considerNPS: item.consider_nps,
                showOnSalaryRegister: item.show_on_salary_register,
                showRateOnSalarySlip: item.show_rate_on_salary_slip,
                history: item.history || []
            }));
            setComponents(mappedData);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchComponents();
        fetchPaygroups();
    }, []);

    const [isAdding, setIsAdding] = useState(false);
    const [editingComponent, setEditingComponent] = useState<SalaryComponent | null>(null);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);

    // Lookup Filter state
    const [completedFilters, setCompletedFilters] = useState<any[]>([]);
    const [currentField, setCurrentField] = useState<string | null>(null);
    const [currentOperator, setCurrentOperator] = useState<string | null>(null);
    const [tempValues, setTempValues] = useState<string[]>([]);
    const [valSearchQuery, setValSearchQuery] = useState('');
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const scFields = activeTab === 'Earnings' ? EARNINGS_FIELDS : DEDUCTIONS_FIELDS;

    const getOperatorsForField = (field: string) => {
        if (field === 'Component Name') return ['Is', 'Contains'];
        return ['Is'];
    };

    const getOptionsForField = (field: string) => {
        if (field === 'Nature of Pay') return ['Fixed Pay', 'Variable Pay'];
        if (field === 'Nature of Deduction') return ['Variable'];
        if (field === 'Taxable') return ['Yes', 'No'];
        const uniqueValues = new Set<string>();
        components.forEach(c => {
            if (c.category !== activeTab) return;
            if (field === 'Component Name') uniqueValues.add(c.name);
            if (field === 'Calculation Method' && c.calculationMethod) uniqueValues.add(c.calculationMethod);
        });
        return Array.from(uniqueValues).filter(Boolean).sort();
    };

    const [tempContainsText, setTempContainsText] = useState('');

    const scSelectField = (field: string) => { setCurrentField(field); setCurrentOperator(null); setTempValues([]); setTempContainsText(''); setValSearchQuery(''); };
    const scSelectOperator = (op: string) => { setCurrentOperator(op); setTempValues([]); setTempContainsText(''); setValSearchQuery(''); };
    const scToggleTempValue = (val: string) => { setTempValues(prev => prev.includes(val) ? prev.filter(v => v !== val) : [...prev, val]); };

    const scApplyFilter = () => {
        if (currentField && currentOperator) {
            const vals = currentOperator === 'Contains' ? [tempContainsText] : tempValues;
            if (vals.length > 0 && (currentOperator !== 'Contains' || vals[0].trim() !== '')) {
                setCompletedFilters(prev => [...prev, { id: Math.random().toString(), field: currentField, operator: currentOperator, values: vals }]);
                setCurrentField(null); setCurrentOperator(null); setTempValues([]); setTempContainsText(''); setValSearchQuery(''); setDropdownOpen(false);
            }
        }
    };

    const scCancelFilter = () => { setCurrentField(null); setCurrentOperator(null); setTempValues([]); setTempContainsText(''); setValSearchQuery(''); setDropdownOpen(false); };
    const scRemoveFilter = (id: string) => { setCompletedFilters(prev => prev.filter(f => f.id !== id)); };
    const scClearAllFilters = () => { setCompletedFilters([]); scCancelFilter(); setSearchQuery(''); };

    // Modal States
    const [deleteConfirmation, setDeleteConfirmation] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });
    const [statusChangeRequest, setStatusChangeRequest] = useState<{ isOpen: boolean; id: string | null; newStatus: boolean }>({ isOpen: false, id: null, newStatus: false });

    // Filter out Benefits for now
    const tabs = ['Earnings', 'Deductions'];

    const filteredData = useMemo(() => {
        let allComponents = [...components];

        if (selectedTarget !== 'all') {
            const [targetTypeRaw, targetId] = selectedTarget.split(':');
            const targetType = targetTypeRaw === 'pg' ? 'Paygroup' : 'BusinessUnit';
            
            // Filter components saved for this target
            const savedForTarget = components.filter(c => c.targetId === targetId && c.targetType === targetType);
            
            // Add INITIAL_DATA as defaults, but skip any that have already been saved/modified
            const defaultsForTarget = INITIAL_DATA
                .filter(mock => !savedForTarget.some(saved => saved.name === mock.name))
                .map(c => ({
                    ...c,
                    id: `mock-${c.id}`,
                    targetType,
                    targetId: targetId
                }));
            
            allComponents = [...defaultsForTarget, ...savedForTarget];
        }

        const filtered = allComponents.filter(c => c.category === activeTab);
        
        let result = filtered;

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            result = result.filter(c =>
                c.name.toLowerCase().includes(query) ||
                (c.payslipName && c.payslipName.toLowerCase().includes(query))
            );
        }

        for (const filter of completedFilters) {
            result = result.filter(c => {
                let val = '';
                if (filter.field === 'Component Name') val = c.name || '';
                else if (filter.field === 'Nature of Pay' || filter.field === 'Nature of Deduction') val = c.natureOfPay || c.category || '';
                else if (filter.field === 'Calculation Method') val = c.calculationMethod || '';
                else if (filter.field === 'Taxable') val = c.isTaxable ? 'Yes' : 'No';
                if (filter.operator === 'Contains') return val.toLowerCase().includes(filter.values[0].toLowerCase());
                const isMatch = filter.values.some((v: string) => v.toLowerCase() === val.toLowerCase());
                return filter.operator === 'Is' ? isMatch : !isMatch;
            });
        }

        return result;
    }, [components, activeTab, selectedTarget, searchQuery, completedFilters]);

    const handleEditClick = (component: SalaryComponent) => {
        setEditingComponent(component);
        setIsAdding(true);
    };

    const handleDeleteClick = (id: string) => {
        setDeleteConfirmation({ isOpen: true, id });
    };

    const confirmDelete = async () => {
        if (deleteConfirmation.id) {
            const targetComp = components.find(c => c.id === deleteConfirmation.id) || filteredData.find(c => c.id === deleteConfirmation.id);
            const isMock = deleteConfirmation.id.startsWith('mock-');
            if (isMock || isProtectedSalaryComponent(targetComp)) {
                alert("System defined components cannot be deleted.");
                setDeleteConfirmation({ isOpen: false, id: null });
                return;
            }

            const { error } = await supabase
                .from('salary_components')
                .delete()
                .eq('id', deleteConfirmation.id);

            if (error) {
                console.error('Error deleting component:', error);
            } else {
                fetchComponents();
            }
            setDeleteConfirmation({ isOpen: false, id: null });
            if (isAdding && editingComponent?.id === deleteConfirmation.id) {
                handleCancel();
            }
        }
    };

    const handleStatusClick = (id: string, currentStatus: boolean) => {
        const newStatus = !currentStatus;
        if (newStatus === false) { // Deactivating
            setStatusChangeRequest({ isOpen: true, id, newStatus });
        } else { // Activating (Direct)
            confirmStatusChange(id, true);
        }
    };

    const confirmStatusChange = async (id: string | null = statusChangeRequest.id, statusToSet: boolean = statusChangeRequest.newStatus) => {
        if (id) {
            const isMock = id.startsWith('mock-');
            if (isMock) {
                // Find in INITIAL_DATA and insert it as a real record
                const originalId = id.replace('mock-', '');
                const mockComp = INITIAL_DATA.find(c => c.id === originalId);
                if (mockComp) {
                    const [targetTypeRaw, targetId] = selectedTarget.split(':');
                    const targetType = targetTypeRaw === 'pg' ? 'Paygroup' : 'BusinessUnit';
                    
                    const payload = {
                        name: mockComp.name,
                        type: mockComp.type,
                        calculation: mockComp.calculation,
                        taxable: mockComp.taxable,
                        status: statusToSet,
                        category: mockComp.category,
                        amount_or_percent: mockComp.amountOrPercent,
                        calc_method: mockComp.calcMethod,
                        payslip_name: mockComp.payslipName,
                        frequency: mockComp.frequency,
                        consider_epf: mockComp.considerEPF,
                        consider_esi: mockComp.considerESI,
                        target_id: targetId,
                        target_type: targetType,
                        created_by: 'Admin',
                        last_updated_by: 'Admin'
                    };
                    const { error } = await supabase.from('salary_components').insert([payload]);
                    if (error) console.error('Error inserting mock component status change:', error);
                    else fetchComponents();
                }
            } else {
                const { error } = await supabase
                    .from('salary_components')
                    .update({ status: statusToSet, last_updated_by: 'Admin' })
                    .eq('id', id);

                if (error) {
                    console.error('Error updating status:', error);
                } else {
                    fetchComponents();
                }
            }
            setStatusChangeRequest({ isOpen: false, id: null, newStatus: false });
        }
    };

    const handleSave = async (data: Partial<SalaryComponent>) => {
        const payload = {
            name: data.name || 'New Component',
            type: data.type || 'Fixed Pay',
            calculation: data.calculation || '',
            taxable: data.taxable || 'Fully Taxable',
            status: data.status ?? true,
            category: activeTab as any,
            amount_or_percent: data.amountOrPercent,
            min_amount: data.minAmount,
            calc_method: data.calcMethod,
            payslip_name: data.payslipName,
            frequency: data.frequency,
            consider_epf: data.considerEPF,
            consider_esi: data.considerESI,
            consider_gratuity: data.considerGratuity,
            effective_date: toISOEffectiveDate(data.effectiveDate || ''),
            deduction_type: data.deductionType,
            show_in_payslip: data.showInPayslip,
            target_id: data.targetId,
            target_type: data.targetType,
            is_pro_rata: data.isProRata,
            deduction_timing: data.deductionTiming,
            include_monthly_payout: data.includeMonthlyPayout,
            prorate_doj_dol: data.prorateDojDol,
            include_in_first_salary: data.includeInFirstSalaryDeduction || data.includeInFirstSalary,
            include_arrears: data.includeArrears,
            round_off_setting: data.roundOffSetting,
            tax_computation: data.taxComputation,
            income_tax_section: data.incomeTaxSection,
            section_max_limit: data.sectionMaxLimit,
            non_taxable_limit: data.nonTaxableLimit,
            include_in_ctc: data.includeInCTC,
            include_in_gross: data.includeInGross,
            include_in_payout: data.includeInPayout,
            consider_pt: data.considerPT,
            consider_lwf: data.considerLWF,
            consider_leave_encashment: data.considerLeaveEncashment,
            consider_nps: data.considerNPS,
            show_on_salary_register: data.showOnSalaryRegister,
            show_rate_on_salary_slip: data.showRateOnSalarySlip,
            is_system: editingComponent?.isSystem || isProtectedSalaryComponent({ name: data.name }),
            last_updated_by: 'Admin'
        } as any;

        const updatedComp: SalaryComponent = {
            id: editingComponent ? editingComponent.id : Date.now().toString(),
            name: data.name || 'New Component',
            type: data.type || 'Fixed Pay',
            calculation: data.calculation || `${data.amountOrPercent || 0}%`,
            taxable: data.taxable || 'Fully Taxable',
            status: data.status ?? true,
            category: activeTab as any,
            amountOrPercent: data.amountOrPercent,
            minAmount: data.minAmount,
            calcMethod: data.calcMethod,
            payslipName: data.payslipName,
            frequency: data.frequency,
            considerEPF: data.considerEPF,
            considerESI: data.considerESI,
            effectiveDate: data.effectiveDate,
            lastModified: `By Admin\nAt ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}, ${new Date().toLocaleDateString()}`
        };

        try {
            if (editingComponent) {
                setComponents(prev => prev.map(c => c.id === editingComponent.id ? { ...c, ...updatedComp } : c));
            } else {
                setComponents(prev => [updatedComp, ...prev]);
            }

            if (editingComponent && !editingComponent.id.startsWith('mock-')) {
                const { error } = await supabase.from('salary_components').update(payload).eq('id', editingComponent.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('salary_components').insert([payload]);
                if (error) throw error;
            }
        } catch (err: any) {
            console.error('Error saving component to db:', err);
        } finally {
            fetchComponents();
            handleCancel();
        }
    };

    const handleCancel = () => {
        setIsAdding(false);
        setEditingComponent(null);
    };

    if (isAdding) {
        const editLabel = editingComponent
            ? (activeTab === 'Earnings' ? 'Edit Earning Component' : activeTab === 'Deductions' ? 'Edit Deduction Component' : 'Edit Reimbursement Component')
            : (activeTab === 'Earnings' ? 'Add Earning Component' : activeTab === 'Deductions' ? 'Add Deduction Component' : 'Add Reimbursement Component');
        return (
            <div className="p-4 lg:p-6 w-full space-y-6">
                <div className="flex items-center gap-2 mb-2">
                    <button
                        onClick={handleCancel}
                        className="text-slate-500 hover:text-slate-700 text-sm font-medium transition-colors"
                    >
                        Salary Components
                    </button>
                    <ChevronRight size={14} className="text-slate-300" />
                    <span className="text-slate-800 font-bold text-sm">{editLabel}</span>
                </div>
                {activeTab === 'Earnings' ? (
                    <AddEarningComponentForm onCancel={handleCancel} onSave={handleSave} initialData={editingComponent} paygroups={paygroups} selectedTarget={selectedTarget} />
                ) : activeTab === 'Deductions' ? (
                    <AddDeductionComponentForm onCancel={handleCancel} onSave={handleSave} initialData={editingComponent} paygroups={paygroups} selectedTarget={selectedTarget} />
                ) : (
                    <AddReimbursementComponentForm onCancel={handleCancel} onSave={handleSave} initialData={editingComponent} paygroups={paygroups} selectedTarget={selectedTarget} />
                )}
            </div>
        );
    }

    return (
        <div className="p-4 lg:p-6 w-full space-y-6 animate-in fade-in duration-300 pb-20">

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        Salary Components
                    </h1>
                    <p className="text-slate-500 mt-1">Configure earnings, deductions, and reimbursement rules.</p>
                </div>

            </div>

            {/* Main Content */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm min-h-[500px]">
                    {/* Tabs */}
                    <div className="flex items-center justify-between border-b border-slate-100 overflow-visible">
                        <div className="flex">
                            {tabs.map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => { setActiveTab(tab); setCurrentPage(1); }}
                                    className={`px-8 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === tab
                                        ? 'border-purple-600 text-purple-700 bg-purple-50/50'
                                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                                        }`}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 relative">
                            <div className="group relative flex items-center">
                                <Info size={16} className="text-slate-400 hover:text-indigo-600 cursor-help transition-colors" />
                                <span className="invisible group-hover:visible absolute right-full top-1/2 -translate-y-1/2 mr-2 w-80 p-2.5 bg-slate-800 text-white text-[11px] font-normal leading-relaxed rounded-lg shadow-xl z-[100] whitespace-normal">
                                    Set the display order of earning and deduction components. The configured order will apply to import templates, payroll processing, salary registers, completed payroll details, payslips, salary history, and other relevant payroll views and exports.
                                    <span className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full border-[6px] border-transparent border-l-slate-800" />
                                </span>
                            </div>
                            <button
                                onClick={() => {
                                    const filtered = components
                                        .filter(c => c.status && (c.category === 'Earnings' || c.category === 'Deductions'))
                                        .sort((a, b) => {
                                            if (a.category === 'Earnings' && b.category === 'Deductions') return -1;
                                            if (a.category === 'Deductions' && b.category === 'Earnings') return 1;
                                            return 0;
                                        });
                                    setPanelComponents(filtered);
                                    setShowConfigureOrderPanel(true);
                                }}
                                className="px-4 py-2 border border-indigo-600 text-indigo-600 hover:bg-indigo-50 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                            >
                                <Settings size={16} /> Configure Component Order
                            </button>
                        </div>
                    </div>

                    {/* Toolbar */}
                    <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center">
                        <div className="flex items-center gap-2 w-full sm:flex-1">
                            <div className="relative flex-1" ref={dropdownRef}>
                                <div
                                    onClick={() => { setDropdownOpen(true); inputRef.current?.focus(); }}
                                    className="w-full flex flex-wrap items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm min-h-[40px] focus-within:ring-2 focus-within:ring-purple-500/20 focus-within:border-purple-500 transition-all cursor-text pr-10 shadow-sm"
                                >
                                    {completedFilters.length === 0 && !currentField && (
                                        <Search className="h-4 w-4 text-slate-400 shrink-0" />
                                    )}
                                    {completedFilters.map(filter => {
                                        const fObj = scFields.find(f => f.name === filter.field);
                                        const FIcon = fObj?.icon;
                                        return (
                                            <div key={filter.id} className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                                {FIcon && <FIcon size={12} className="text-slate-500" />}
                                                <span>{filter.field}</span>
                                                <span className="text-slate-400 font-bold lowercase text-[10px]">{filter.operator}</span>
                                                <span className="bg-slate-200/60 px-1 rounded text-slate-800 max-w-[120px] truncate">{filter.values.join(', ')}</span>
                                                <button onClick={(e) => { e.stopPropagation(); scRemoveFilter(filter.id); }} className="ml-1 text-slate-400 hover:text-slate-600 transition-colors"><X size={12} /></button>
                                            </div>
                                        );
                                    })}
                                    {currentField && (
                                        <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-2 py-0.5 text-xs font-bold text-slate-700">
                                            {(() => { const fObj = scFields.find(f => f.name === currentField); const FIcon = fObj?.icon; return FIcon ? <FIcon size={12} className="text-slate-500" /> : null; })()}
                                            <span>{currentField}</span>
                                        </div>
                                    )}
                                    {currentOperator && (
                                        <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-1.5 py-0.5 text-xs font-bold text-slate-600">
                                            <span>{currentOperator}</span>
                                        </div>
                                    )}
                                    <input
                                        ref={inputRef}
                                        type="text"
                                        value={currentField && currentOperator ? valSearchQuery : searchQuery}
                                        onChange={(e) => {
                                            if (currentField && currentOperator) { setValSearchQuery(e.target.value); }
                                            else { setSearchQuery(e.target.value); setDropdownOpen(false); }
                                        }}
                                        placeholder={completedFilters.length === 0 && !currentField ? "Filter Results..." : currentField && currentOperator ? "Select..." : ""}
                                        className="flex-1 min-w-[60px] bg-transparent border-none outline-none text-slate-800 text-sm py-0.5 placeholder-slate-400 focus:ring-0 p-0"
                                    />
                                    {(completedFilters.length > 0 || currentField || searchQuery) && (
                                        <button onClick={(e) => { e.stopPropagation(); scClearAllFilters(); }} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all">
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                                {dropdownOpen && (
                                    <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 z-50 py-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                                        {!currentField && (
                                            <div className="py-1">
                                                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Select Field</div>
                                                {scFields.map(f => (
                                                    <button key={f.name} onClick={() => scSelectField(f.name)} className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors">
                                                        <f.icon size={14} className="text-slate-400" />
                                                        <span>{f.name}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {currentField && !currentOperator && (
                                            <div className="py-1">
                                                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Select Condition</div>
                                                {getOperatorsForField(currentField).map(op => (
                                                    <button key={op} onClick={() => scSelectOperator(op)} className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors">
                                                        <div className="w-4 h-4 flex items-center justify-center font-mono text-xs font-bold text-slate-400">{op === 'Is' ? '=' : '⊃'}</div>
                                                        <span>{op}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {currentField && currentOperator && (
                                            <div className="flex flex-col max-h-[300px]">
                                                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">Select values for {currentField}</div>
                                                {currentOperator === 'Contains' ? (
                                                    <div className="p-3">
                                                        <input
                                                            type="text"
                                                            placeholder="Type component name..."
                                                            value={tempContainsText}
                                                            onChange={(e) => setTempContainsText(e.target.value)}
                                                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-purple-500"
                                                            autoFocus
                                                        />
                                                    </div>
                                                ) : (
                                                    <>
                                                        <div className="p-2 border-b border-slate-100">
                                                            <input type="text" placeholder="Search values..." value={valSearchQuery} onChange={(e) => setValSearchQuery(e.target.value)} className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-purple-500" />
                                                        </div>
                                                        <div className="overflow-y-auto flex-1 py-1 max-h-[160px]">
                                                            {(() => {
                                                                const opts = getOptionsForField(currentField).filter(opt => opt.toLowerCase().includes(valSearchQuery.toLowerCase()));
                                                                if (opts.length === 0) return <div className="px-3 py-2 text-xs text-slate-400 italic">No values found</div>;
                                                                return opts.map(opt => (
                                                                    <label key={opt} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors">
                                                                        <input type="checkbox" checked={tempValues.includes(opt)} onChange={() => scToggleTempValue(opt)} className="rounded text-purple-600 focus:ring-purple-500 cursor-pointer w-3.5 h-3.5" />
                                                                        <span>{opt}</span>
                                                                    </label>
                                                                ));
                                                            })()}
                                                        </div>
                                                    </>
                                                )}
                                                <div className="p-2 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                                                    <button onClick={scCancelFilter} className="px-2.5 py-1 text-[10px] text-slate-500 font-bold hover:text-slate-700 transition-colors">Cancel</button>
                                                    <button onClick={scApplyFilter} disabled={currentOperator === 'Contains' ? tempContainsText.trim() === '' : tempValues.length === 0} className="px-3 py-1 bg-purple-600 text-white text-[10px] font-bold rounded hover:bg-purple-700 transition-colors disabled:opacity-50">Done</button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            <button onClick={() => setDropdownOpen(!dropdownOpen)} className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 text-sm font-medium flex items-center gap-2 shadow-sm shrink-0 h-[40px]">
                                <Filter size={16} /> Filter
                            </button>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="relative hidden">
                                <select
                                    value={selectedTarget}
                                    onChange={(e) => setSelectedTarget(e.target.value)}
                                    className="pl-4 pr-10 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none cursor-pointer focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all appearance-none shadow-sm"
                                >
                                    <optgroup label="Business Units">
                                        {BUSINESS_UNITS.map(bu => (
                                            <option key={bu} value={`bu:${bu}`}>{bu}</option>
                                        ))}
                                    </optgroup>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                            </div>

                            {(activeTab === 'Earnings' || activeTab === 'Deductions') && (
                                <button
                                    onClick={() => setIsImportModalOpen(true)}
                                    className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 rounded-lg text-sm font-bold hover:bg-slate-50 shadow-sm transition-all cursor-pointer"
                                >
                                    <Upload size={16} /> Import
                                </button>
                            )}
                            <button
                                onClick={() => setIsAdding(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-[#444CE7] text-white rounded-md transition-colors text-sm font-medium shadow-sm w-full sm:w-auto justify-center"
                            >
                                Add Component
                            </button>
                        </div>
                    </div>

                    {/* Data Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-600">
                            <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500 border-b border-slate-200">
                                <tr>
                                    <th className="px-6 py-4">Component Name</th>
                                    <th className="px-6 py-4">Name in Payslip</th>
                                    {activeTab !== 'Deductions' && <th className="px-6 py-4">Nature of Pay</th>}

                                    {/* Columns Specific to Earnings vs Others */}
                                    {activeTab === 'Earnings' ? (
                                        <>
                                            <th className="px-6 py-4">Calculation Method</th>
                                            <th className="px-6 py-4">Taxable Earning</th>
                                            <th className="px-6 py-4">Last Modified By</th>
                                            <th className="px-6 py-4">Created By</th>
                                        </>
                                    ) : (
                                        <>
                                            {activeTab === 'Reimbursements' && (
                                                <>
                                                    <th className="px-6 py-4">Calculation Method</th>
                                                </>
                                            )}
                                            {activeTab === 'Deductions' && (
                                                <>
                                                    <th className="px-6 py-4">Nature of Deduction</th>
                                                    <th className="px-6 py-4">Calculation Method</th>
                                                    <th className="px-6 py-4">Taxable deduction</th>
                                                    <th className="px-6 py-4">Deduction Timing</th>
                                                </>
                                            )}
                                            <th className="px-6 py-4">Last Modified By</th>
                                            <th className="px-6 py-4">Created By</th>
                                        </>
                                    )}

                                    <th className="px-6 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={9} className="px-6 py-12 text-center text-slate-400 bg-slate-50/30">
                                            <div className="flex flex-col items-center gap-2">
                                                <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                                                <span>Loading components...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredData.length > 0 ? (
                                    filteredData.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map((item) => (
                                        <tr key={item.id} className={`hover:bg-slate-50/80 transition-colors group ${item.isSystem ? 'bg-slate-50/30' : ''}`}>
                                            <td className="px-6 py-4 font-semibold text-slate-800">
                                                <div className="flex items-center gap-2">
                                                    {item.name}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600 font-medium">
                                                {item.payslipName || '-'}
                                            </td>
                                            {activeTab !== 'Deductions' && (
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${item.type === 'Variable Pay' ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-sky-50 text-sky-700 border-sky-100'}`}>
                                                        {item.type === 'Fixed Pay' ? 'Fixed' : item.type === 'Variable Pay' ? 'Variable' : item.type}
                                                    </span>
                                                </td>
                                            )}

                                            {activeTab === 'Earnings' ? (
                                                <>
                                                    <td className="px-6 py-4">
                                                        <div className="flex flex-col">
                                                            <span className="font-bold text-slate-700">{item.calcMethod === 'Flat' ? 'Flat' : item.calculation}</span>
                                                            {item.calcMethod === 'Flat' && <span className="text-xs text-slate-500">Rs. {item.amountOrPercent}</span>}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 font-medium text-slate-700">{item.taxable !== 'Fully Exempt' ? 'Yes' : 'No'}</td>
                                                    <td className="px-6 py-4 text-xs text-slate-500 whitespace-pre-line">
                                                        {formatAuditUser(item.lastModified, item.updatedAt)}
                                                    </td>
                                                    <td className="px-6 py-4 text-xs text-slate-500 whitespace-pre-line">
                                                        {formatAuditUser(item.created, item.createdAt)}
                                                    </td>
                                                </>
                                            ) : (
                                                <>
                                                    {activeTab === 'Reimbursements' && (
                                                        <>
                                                            <td className="px-6 py-4 font-medium text-slate-700">
                                                                <div className="flex flex-col">
                                                                    <span>{item.calcMethod === 'Flat' ? 'Flat' : item.calculation || '-'}</span>
                                                                    {item.calcMethod === 'Flat' && <span className="text-xs text-slate-500">Rs. {item.amountOrPercent || '0'}</span>}
                                                                </div>
                                                            </td>
                                                        </>
                                                    )}
                                                     {activeTab === 'Deductions' && (
                                                        <>
                                                            <td className="px-6 py-4">
                                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium border border-slate-200">
                                                                    {item.type === 'Variable Pay' ? 'Variable' : 'Fixed'}
                                                                </span>
                                                            </td>
                                                            <td className="px-6 py-4 text-slate-600 font-medium">{item.calculation || '-'}</td>
                                                            <td className="px-6 py-4 font-medium text-slate-700">{item.taxable !== 'Tax Deductible' ? 'Yes' : 'No'}</td>
                                                            <td className="px-6 py-4 font-medium text-slate-700">{item.deductionTiming || '-'}</td>
                                                        </>
                                                    )}
                                                    <td className="px-6 py-4 text-xs text-slate-500 whitespace-pre-line">
                                                        {formatAuditUser(item.lastModified, item.updatedAt)}
                                                    </td>
                                                    <td className="px-6 py-4 text-xs text-slate-500 whitespace-pre-line">
                                                        {formatAuditUser(item.created, item.createdAt)}
                                                    </td>
                                                </>
                                            )}

                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => handleEditClick(item)}
                                                        className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-md transition-colors"
                                                        title="Edit"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <div className="relative group/toggle">
                                                        <button
                                                            onClick={() => !item.isSystem && handleStatusClick(item.id, item.status)}
                                                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${item.isSystem ? 'bg-slate-200 cursor-not-allowed opacity-60' : item.status ? 'bg-sky-500' : 'bg-slate-200'}`}
                                                            title={item.isSystem ? 'System defined components cannot be deactivated' : (item.status ? 'Deactivate' : 'Activate')}
                                                            disabled={item.isSystem}
                                                        >
                                                            <span
                                                                className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${item.status ? 'translate-x-5' : 'translate-x-1'}`}
                                                            />
                                                        </button>
                                                        {item.isSystem && (
                                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover/toggle:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50 shadow-lg">
                                                                System defined components cannot be deactivated
                                                                <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45 -mt-1" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <button
                                                        onClick={() => {
                                                            if (!isProtectedSalaryComponent(item)) {
                                                                handleDeleteClick(item.id);
                                                            }
                                                        }}
                                                        disabled={isProtectedSalaryComponent(item)}
                                                        className={`p-1.5 rounded-md transition-colors ${
                                                            isProtectedSalaryComponent(item)
                                                                ? 'text-slate-200 cursor-not-allowed bg-slate-50/50' 
                                                                : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                                        }`}
                                                        title={isProtectedSalaryComponent(item) ? "System defined components cannot be deleted." : "Delete"}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={9} className="px-6 py-12 text-center text-slate-400 bg-slate-50/30">
                                            <div className="flex flex-col items-center gap-2">
                                                <Info size={24} className="opacity-50" />
                                                <p>No components found for this category.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {filteredData.length > 0 && (
                        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="text-sm text-slate-500">
                                Showing <span className="font-medium text-slate-700">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> to{' '}
                                <span className="font-medium text-slate-700">{Math.min(currentPage * ITEMS_PER_PAGE, filteredData.length)}</span> of{' '}
                                <span className="font-medium text-slate-700">{filteredData.length}</span> entries
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    <ChevronLeft size={16} className="text-slate-600" />
                                </button>
                                {[...Array(Math.ceil(filteredData.length / ITEMS_PER_PAGE))].map((_, i) => (
                                    <button
                                        key={i + 1}
                                        onClick={() => setCurrentPage(i + 1)}
                                        className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                                            currentPage === i + 1
                                                ? 'bg-purple-600 text-white shadow-sm'
                                                : 'text-slate-600 hover:bg-white border border-transparent hover:border-slate-200'
                                        }`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredData.length / ITEMS_PER_PAGE)))}
                                    disabled={currentPage === Math.ceil(filteredData.length / ITEMS_PER_PAGE)}
                                    className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    <ChevronRight size={16} className="text-slate-600" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

            {/* Confirmation Modals */}
            <ConfirmationModal
                isOpen={deleteConfirmation.isOpen}
                onClose={() => setDeleteConfirmation({ isOpen: false, id: null })}
                onConfirm={confirmDelete}
                title="Delete Component?"
                message={
                    <span>
                        Are you sure you want to delete this component? <br />
                        <strong>This action will affect employees currently assigned to this rule.</strong>
                    </span>
                }
                confirmLabel="Yes, Delete"
                isDanger={true}
            />

            <ConfirmationModal
                isOpen={statusChangeRequest.isOpen}
                onClose={() => setStatusChangeRequest({ isOpen: false, id: null, newStatus: false })}
                onConfirm={() => confirmStatusChange()}
                title="Deactivate Component?"
                message="Are you sure you want to mark this component as inactive? It will no longer be applied to new payroll runs."
                confirmLabel="Yes, Deactivate"
                isDanger={false}
            />

            <ImportComponentsModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                onImportSuccess={fetchComponents}
                category={activeTab as 'Earnings' | 'Deductions'}
            />

            {/* Configure Component Order Panel */}
            {showConfigureOrderPanel && (
                <div className="fixed inset-0 z-[100] flex justify-end">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setShowConfigureOrderPanel(false)}></div>
                    <div className="relative w-full max-w-3xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500 ease-out">
                        <div className="bg-slate-50 border-b border-slate-200 p-6 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-slate-800">Configure Component Order</h2>
                            <button
                                onClick={() => setShowConfigureOrderPanel(false)}
                                className="p-2 hover:bg-slate-200 rounded-full transition-colors group"
                            >
                                <X size={20} className="text-slate-400 group-hover:text-slate-600" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            {/* Info Note */}
                            <div className="mb-6 p-4 bg-indigo-50 border border-indigo-100 rounded-xl flex gap-3">
                                <div className="flex-shrink-0 mt-0.5">
                                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                                        <Info size={16} className="text-indigo-600" />
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-indigo-800 mb-1">How Component Order Works</p>
                                    <p className="text-sm text-indigo-700 leading-relaxed">
                                        Drag and drop to reorder components. The sequence determines the display order in payslips, salary registers, and payroll reports. Earnings appear first (green), followed by Deductions (rose). Changes are saved per Business Unit/Paygroup.
                                    </p>
                                </div>
                            </div>

                            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50 border-b border-slate-200">
                                        <tr>
                                            <th className="px-4 py-3 w-12 text-center text-[10px] font-bold text-slate-500 uppercase">Order</th>
                                            <th className="px-4 py-3 text-left text-[10px] font-bold text-slate-500 uppercase">Category</th>
                                            <th className="px-4 py-3 text-left text-[10px] font-bold text-slate-500 uppercase">Component Name</th>
                                            <th className="px-4 py-3 text-left text-[10px] font-bold text-slate-500 uppercase">Payslip Name</th>
                                            <th className="px-4 py-3 w-12 text-center text-[10px] font-bold text-slate-500 uppercase">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {panelComponents
                                            .map((component, index) => (
                                                <tr 
                                                    key={component.id} 
                                                    className={`hover:bg-slate-50 ${component.category === 'Earnings' ? 'bg-emerald-50/30' : 'bg-rose-50/30'} ${draggedItem === component.id ? 'opacity-50' : ''}`}
                                                    draggable
                                                    onDragStart={(e) => {
                                                        setDraggedItem(component.id);
                                                        e.dataTransfer.effectAllowed = 'move';
                                                    }}
                                                    onDragOver={(e) => {
                                                        e.preventDefault();
                                                        e.dataTransfer.dropEffect = 'move';
                                                    }}
                                                    onDragEnd={() => setDraggedItem(null)}
onDrop={(e) => {
                                                        e.preventDefault();
                                                        if (draggedItem && draggedItem !== component.id) {
                                                            setPanelComponents(prevPanelComponents => {
                                                                const fromIndex = prevPanelComponents.findIndex(c => c.id === draggedItem);
                                                                const toIndex = prevPanelComponents.findIndex(c => c.id === component.id);
                                                                const newPanelComponents = [...prevPanelComponents];
                                                                const [removed] = newPanelComponents.splice(fromIndex, 1);
                                                                newPanelComponents.splice(toIndex, 0, removed);
                                                                return newPanelComponents;
                                                            });
                                                        }
                                                        setDraggedItem(null);
                                                    }}
                                                >
                                                    <td className="px-4 py-3 text-center text-slate-600 font-medium">
                                                        <span className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-600 font-bold text-sm mx-auto">
                                                            {index + 1}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 font-medium">
                                                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${component.category === 'Earnings' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                                            {component.category}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 font-medium text-slate-800">{component.name}</td>
                                                    <td className="px-4 py-3 text-slate-500">{component.payslipName || component.name}</td>
                                                    <td className="px-4 py-3 text-center">
                                                        <GripVertical size={20} className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing mx-auto" />
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
                            <button
                                onClick={() => setShowConfigureOrderPanel(false)}
                                className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-50 shadow-sm transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    // Save the configured order
                                    console.log('Saving order:', configuredOrder);
                                    setShowConfigureOrderPanel(false);
                                }}
                                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 shadow-sm transition-all"
                            >
                                Save
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// ==========================================
// IMPORT COMPONENTS MODAL COMPONENT
// ==========================================
interface ImportComponentsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onImportSuccess?: () => void;
    category: 'Earnings' | 'Deductions';
}

const ImportComponentsModal: React.FC<ImportComponentsModalProps> = ({ isOpen, onClose, onImportSuccess, category }) => {
    const [step, setStep] = useState(1);
    const [file, setFile] = useState<File | null>(null);
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Success and failure state for step 3 Results screen
    const [successCount, setSuccessCount] = useState(0);
    const [failureCount, setFailureCount] = useState(0);
    const [failedRecords, setFailedRecords] = useState<any[]>([]);

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setFile(null);
            setParsedData([]);
            setIsUploading(false);
            setUploadProgress(0);
            setIsSaving(false);
            setSuccessCount(0);
            setFailureCount(0);
            setFailedRecords([]);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleDownloadSample = async () => {
        const headers = [
            "Sr. No.",
            "Component Name",
            "Name in Payslip",
            "Effective Month",
            "Nature of Pay",
            "Calculation Method",
            "Enter Amount (Annual)",
            "Enter Percentage",
            "Select Components",
            "Enter Percentage",
            "Tax Treatment",
            "Tax Computation",
            "Income Tax Section",
            "Non-Taxable Limit",
            "Show in Payslip",
            "Show on Salary Register",
            "Show rate on Salary Slip",
            "Calculate on Pro-rata basis",
            "Include in CTC",
            "Include in Gross",
            "Include for EPF Contribution",
            "Include for ESI Contribution",
            "Include for Gratuity",
            "Include for Professional Tax",
            "Include for NPS",
            "Status"
        ];
        
        const rows = [
            [
                1,
                "Basic Salary",
                "Basic",
                "April 2026",
                "Fixed",
                "Flat Amount",
                600000,
                "",
                "",
                "",
                "Fully Taxable",
                "Proportionally",
                "NULL",
                "",
                "Yes",
                "Yes",
                "No",
                "Yes",
                "Yes",
                "Yes",
                "Yes",
                "No",
                "Yes",
                "Yes",
                "No",
                "Active"
            ],
            [
                2,
                "House Rent Allowance",
                "HRA",
                "April 2026",
                "Fixed",
                "Percentage of Component",
                "",
                "",
                "Basic Salary",
                50,
                "Partially Exempt",
                "Proportionally",
                "Section_10(13)(a)",
                0,
                "Yes",
                "Yes",
                "Yes",
                "Yes",
                "Yes",
                "Yes",
                "No",
                "No",
                "No",
                "No",
                "No",
                "Active"
            ]
        ];

        // Create workbook & worksheet using ExcelJS
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Salary Components");
        const instructionsWorksheet = workbook.addWorksheet("Instructions");
        instructionsWorksheet.addRow(["Instructions:"]);
        instructionsWorksheet.addRow(["Please refer to subsequent prompts for detailed instructions."]);

        const columnKeys = [
            "sr_no",
            "component_name",
            "name_in_payslip",
            "effective_month",
            "nature_of_pay",
            "calculation_method",
            "enter_amount_annual",
            "enter_percentage_1",
            "select_components",
            "enter_percentage_2",
            "tax_treatment",
            "tax_computation",
            "income_tax_section",
            "non_taxable_limit",
            "show_in_payslip",
            "show_on_salary_register",
            "show_rate_on_salary_slip",
            "is_pro_rata",
            "include_in_ctc",
            "include_in_gross",
            "consider_epf",
            "consider_esi",
            "consider_gratuity",
            "consider_pt",
            "consider_nps",
            "status"
        ];

        // Define columns
        worksheet.columns = headers.map((header, index) => ({
            header,
            key: columnKeys[index],
            width: header.length + 5
        }));

        // Add rows
        rows.forEach(row => {
            worksheet.addRow(row);
        });

        // Set mandatory columns and style them (red text, bold)
        const mandatoryHeaders = [
            "Component Name",
            "Name in Payslip",
            "Effective Month",
            "Nature of Pay",
            "Calculation Method",
            "Tax Treatment",
            "Tax Computation"
        ];

        // Format headers row
        const firstRow = worksheet.getRow(1);
        headers.forEach((header, index) => {
            const cell = firstRow.getCell(index + 1);
            if (mandatoryHeaders.includes(header)) {
                cell.font = {
                    name: 'Segoe UI',
                    size: 11,
                    bold: true,
                    color: { argb: 'FFFF0000' } // Red color
                };
            } else {
                cell.font = {
                    name: 'Segoe UI',
                    size: 11,
                    bold: true
                };
            }
        });

        const validationMonths = EFFECTIVE_MONTHS.slice(0, 12).join(',');

        // Add dropdowns
        for (let rowNum = 2; rowNum <= 100; rowNum++) {
            // Effective Month
            worksheet.getCell(rowNum, 4).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: [`"${validationMonths}"`]
            };
            // Nature of Pay
            worksheet.getCell(rowNum, 5).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Fixed,Variable"']
            };
            // Calculation Method
            worksheet.getCell(rowNum, 6).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Flat Amount,Balancing Component,Percentage of CTC,Percentage of Gross,Percentage of Component"']
            };
            // Tax Treatment
            worksheet.getCell(rowNum, 11).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Fully Taxable,Partially Exempt,Non Taxable"']
            };
            // Tax Computation
            worksheet.getCell(rowNum, 12).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Proportionally,Pay Month"']
            };
            // Income Tax Section
            worksheet.getCell(rowNum, 13).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"NULL,Section_10(14)(i),Section_10(14)(ii),Section_10(5),Section_17(2)(Viii),Section_10(13)(a)"']
            };
            // Non-Taxable Limit
            worksheet.getCell(rowNum, 14).dataValidation = {
                type: 'decimal',
                operator: 'greaterThanOrEqual',
                formulae: ['0'],
                allowBlank: true,
                showErrorMessage: true,
                error: 'Please enter a valid number (greater than or equal to 0)',
                errorTitle: 'Invalid Number'
            };
            // Show / Include Yes/No Columns (15 to 25)
            for (let col = 15; col <= 25; col++) {
                worksheet.getCell(rowNum, col).dataValidation = {
                    type: 'list',
                    allowBlank: true,
                    formulae: ['"Yes,No"']
                };
            }
            // Status
            worksheet.getCell(rowNum, 26).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Active,Inactive"']
            };
        }

        // Generate buffer and trigger file download
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "salary_components_sample.xlsx";
        anchor.click();
        window.URL.revokeObjectURL(url);
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
            
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = new Uint8Array(event.target?.result as ArrayBuffer);
                    const workbook = XLSX.read(data, { type: 'array', cellDates: true });
                    const sheetName = workbook.SheetNames[0];
                    const sheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(sheet);
                    setParsedData(jsonData);
                } catch (err) {
                    console.error("Error reading file:", err);
                }
            };
            reader.readAsArrayBuffer(selectedFile);
        }
    };

    const handleNext = () => {
        if (step === 1) {
            if (!file) {
                alert("Please upload an Excel file to proceed.");
                return;
            }
            setStep(2);
            setIsUploading(true);
            setUploadProgress(0);
            
            let progress = 0;
            const interval = setInterval(() => {
                progress += 10;
                if (progress >= 100) {
                    setUploadProgress(100);
                    setIsUploading(false);
                    clearInterval(interval);
                } else {
                    setUploadProgress(progress);
                }
            }, 150);
        }
    };

    const handleBack = () => {
        if (step > 1) {
            setStep(prev => prev - 1);
        }
    };

    const handleDownloadFailedRecords = () => {
        if (failedRecords.length === 0) return;
        const ws = XLSX.utils.json_to_sheet(failedRecords);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Failed Records");
        XLSX.writeFile(wb, "components_import_failed_records.xlsx");
    };

    const handleImport = async () => {
        setIsSaving(true);
        try {
            if (parsedData.length === 0) {
                alert("No salary components data found in the uploaded file.");
                setIsSaving(false);
                return;
            }

            const componentsToUpsert: any[] = [];
            const failures: any[] = [];

            const getExcelVal = (row: any, ...keys: string[]): any => {
                for (const key of keys) {
                    if (row[key] !== undefined && row[key] !== null) return row[key];
                    const lowerKey = key.toLowerCase().trim();
                    const foundKey = Object.keys(row).find(
                        k => k.toLowerCase().trim() === lowerKey
                    );
                    if (foundKey !== undefined && row[foundKey] !== null) return row[foundKey];
                }
                return '';
            };

            const cleanNum = (val: any): number => {
                if (typeof val === 'number') return val;
                if (!val) return 0;
                const cleaned = String(val).replace(/[^0-9.]/g, '');
                return parseFloat(cleaned) || 0;
            };

            const getBoolExcelVal = (row: any, ...keys: string[]): boolean => {
                const val = String(getExcelVal(row, ...keys)).trim().toLowerCase();
                return val === 'yes';
            };

            parsedData.forEach((row, i) => {
                const errors: string[] = [];
                
                const name = String(getExcelVal(row, "Component Name", "name")).trim();
                const payslipName = String(getExcelVal(row, "Name in Payslip", "payslip_name")).trim();
                
                // Effective Month validation
                const effectiveMonthVal = String(getExcelVal(row, "Effective Month", "effective_month")).trim();
                const effectiveDate = toISOEffectiveDate(effectiveMonthVal);
                
                // Nature of Pay validation
                const natureOfPayStr = String(getExcelVal(row, "Nature of Pay", "nature_of_pay")).trim();
                let dbType = '';
                
                // Calculation Method validation
                const calcMethodStr = String(getExcelVal(row, "Calculation Method", "calculation_method")).trim();
                let dbCalcMethod = '';
                
                // Amount / Percent parsing
                const enterAmountAnnual = cleanNum(getExcelVal(row, "Enter Amount (Annual)", "enter_amount_annual"));
                
                // Find all keys in row that match "Enter Percentage" case-insensitively
                const enterPercentageKeys = Object.keys(row).filter(k => k.toLowerCase().trim().startsWith("enter percentage"));
                // Sort keys to correctly separate first occurrence (column 8) and second occurrence (column 10)
                enterPercentageKeys.sort((a, b) => {
                    const aHasSuffix = a.includes('_');
                    const bHasSuffix = b.includes('_');
                    if (aHasSuffix && !bHasSuffix) return 1;
                    if (!aHasSuffix && bHasSuffix) return -1;
                    return a.localeCompare(b);
                });
                
                const firstEnterPercentage = enterPercentageKeys[0] ? cleanNum(row[enterPercentageKeys[0]]) : 0;
                const secondEnterPercentage = enterPercentageKeys[1] ? cleanNum(row[enterPercentageKeys[1]]) : 0;
                
                const selectComponentsStr = String(getExcelVal(row, "Select Components", "select_components")).trim();
                
                // Tax Treatment & Tax Computation
                const taxTreatmentStr = String(getExcelVal(row, "Tax Treatment", "tax_treatment")).trim();
                let dbTaxable = '';
                
                const taxComputationStr = String(getExcelVal(row, "Tax Computation", "tax_computation")).trim();
                let dbTaxComputation = '';
                
                // New Columns Parsing & Validation
                const incomeTaxSectionVal = String(getExcelVal(row, "Income Tax Section", "income_tax_section")).trim() || null;
                
                const nonTaxableLimitVal = getExcelVal(row, "Non-Taxable Limit", "non_taxable_limit");
                let parsedNonTaxableLimit: string | null = null;
                if (nonTaxableLimitVal !== undefined && nonTaxableLimitVal !== null && String(nonTaxableLimitVal).trim() !== '') {
                    const cleaned = String(nonTaxableLimitVal).replace(/[^0-9.]/g, '');
                    if (isNaN(Number(cleaned))) {
                        errors.push("Non-Taxable Limit must be a number");
                    } else {
                        parsedNonTaxableLimit = cleaned;
                    }
                }
                
                const showInPayslipVal = getBoolExcelVal(row, "Show in Payslip", "show_in_payslip");
                const showOnSalaryRegisterVal = getBoolExcelVal(row, "Show on Salary Register", "show_on_salary_register");
                const showRateOnSalarySlipVal = getBoolExcelVal(row, "Show rate on Salary Slip", "show_rate_on_salary_slip");
                const isProRataVal = getBoolExcelVal(row, "Calculate on Pro-rata basis", "calculate_on_pro_rata_basis", "is_pro_rata");
                const includeInCtcVal = getBoolExcelVal(row, "Include in CTC", "include_in_ctc");
                const includeInGrossVal = getBoolExcelVal(row, "Include in Gross", "include_in_gross");
                const considerEpfVal = getBoolExcelVal(row, "Include for EPF Contribution", "include_for_epf_contribution", "consider_epf");
                const considerEsiVal = getBoolExcelVal(row, "Include for ESI Contribution", "include_for_esi_contribution", "consider_esi");
                const considerGratuityVal = getBoolExcelVal(row, "Include for Gratuity", "include_for_gratuity", "consider_gratuity");
                const considerPtVal = getBoolExcelVal(row, "Include for Professional Tax", "include_for_professional_tax", "consider_pt");
                const considerNpsVal = getBoolExcelVal(row, "Include for NPS", "include_for_nps", "consider_nps");
                
                const statusStr = String(getExcelVal(row, "Status", "status")).trim().toLowerCase();
                const isComponentActive = statusStr === 'inactive' ? false : true;

                // 1. Mandatory Validations
                if (!name) errors.push("Component Name is required");
                if (!payslipName) errors.push("Name in Payslip is required");
                
                if (!effectiveMonthVal) {
                    errors.push("Effective Month is required");
                } else if (!effectiveDate) {
                    errors.push("Effective Month must be in format 'Month Year' (e.g. April 2026)");
                }
                
                if (!natureOfPayStr) {
                    errors.push("Nature of Pay is required");
                } else if (natureOfPayStr === "Fixed") {
                    dbType = 'Fixed Pay';
                } else if (natureOfPayStr === "Variable") {
                    dbType = 'Variable Pay';
                } else {
                    errors.push("Nature of Pay must be 'Fixed' or 'Variable'");
                }
                
                if (!calcMethodStr) {
                    errors.push("Calculation Method is required");
                } else if (calcMethodStr === "Flat Amount") {
                    dbCalcMethod = 'Flat';
                } else if (calcMethodStr === "Balancing Component") {
                    dbCalcMethod = 'Balancing';
                } else if (calcMethodStr === "Percentage of CTC") {
                    dbCalcMethod = 'PercentOfCTC';
                } else if (calcMethodStr === "Percentage of Gross") {
                    dbCalcMethod = 'PercentOfGross';
                } else if (calcMethodStr === "Percentage of Component") {
                    dbCalcMethod = 'Percentage';
                } else {
                    errors.push("Calculation Method must be one of: Flat Amount, Balancing Component, Percentage of CTC, Percentage of Gross, Percentage of Component");
                }
                
                // 2. Amount / Percentage logic depending on method
                let amountOrPercentVal = '0';
                let dbCalculation = '';
                
                if (dbCalcMethod === 'Flat') {
                    if (enterAmountAnnual <= 0) {
                        errors.push("Enter Amount (Annual) must be greater than 0 for Flat Amount calculation method");
                    }
                    amountOrPercentVal = String(enterAmountAnnual);
                    dbCalculation = `Flat ₹${enterAmountAnnual}`;
                } else if (dbCalcMethod === 'Balancing') {
                    amountOrPercentVal = '0';
                    dbCalculation = 'Balancing Component';
                } else if (dbCalcMethod === 'PercentOfCTC') {
                    if (firstEnterPercentage <= 0) {
                        errors.push("Enter Percentage (first column) must be greater than 0 for Percentage of CTC calculation method");
                    }
                    amountOrPercentVal = String(firstEnterPercentage);
                    dbCalculation = `${firstEnterPercentage}% of CTC`;
                } else if (dbCalcMethod === 'PercentOfGross') {
                    if (firstEnterPercentage <= 0) {
                        errors.push("Enter Percentage (first column) must be greater than 0 for Percentage of Gross calculation method");
                    }
                    amountOrPercentVal = String(firstEnterPercentage);
                    dbCalculation = `${firstEnterPercentage}% of Gross`;
                } else if (dbCalcMethod === 'Percentage') {
                    if (!selectComponentsStr) {
                        errors.push("Select Components is required for Percentage of Component calculation method");
                    }
                    if (secondEnterPercentage <= 0) {
                        errors.push("Enter Percentage (second column) must be greater than 0 for Percentage of Component calculation method");
                    }
                    amountOrPercentVal = String(secondEnterPercentage);
                    dbCalculation = `${secondEnterPercentage}% of ${selectComponentsStr}`;
                }
                
                // 3. Tax Treatment & Tax Computation
                if (!taxTreatmentStr) {
                    errors.push("Tax Treatment is required");
                } else if (taxTreatmentStr === "Fully Taxable") {
                    dbTaxable = 'Fully Taxable';
                } else if (taxTreatmentStr === "Partially Exempt") {
                    dbTaxable = 'Partially Exempt';
                } else if (taxTreatmentStr === "Non Taxable") {
                    dbTaxable = category === 'Earnings' ? 'Fully Exempt' : 'Tax Deductible';
                } else {
                    errors.push("Tax Treatment must be one of: Fully Taxable, Partially Exempt, Non Taxable");
                }
                
                if (!taxComputationStr) {
                    errors.push("Tax Computation is required");
                } else if (taxComputationStr === "Proportionally") {
                    dbTaxComputation = 'Proportionally';
                } else if (taxComputationStr === "Pay Month") {
                    dbTaxComputation = 'Pay month';
                } else {
                    errors.push("Tax Computation must be 'Proportionally' or 'Pay Month'");
                }
                
                if (errors.length > 0) {
                    failures.push({
                        ...row,
                        "Component Name": name || `Row ${i + 1}`,
                        "Error Reason": errors.join(", ")
                    });
                    return;
                }

                componentsToUpsert.push({
                    name,
                    payslip_name: payslipName,
                    type: dbType,
                    category: category,
                    calc_method: dbCalcMethod,
                    amount_or_percent: amountOrPercentVal,
                    calculation: dbCalculation,
                    taxable: dbTaxable,
                    tax_computation: dbTaxComputation,
                    effective_date: effectiveDate,
                    income_tax_section: incomeTaxSectionVal,
                    non_taxable_limit: parsedNonTaxableLimit,
                    show_in_payslip: showInPayslipVal,
                    show_on_salary_register: showOnSalaryRegisterVal,
                    show_rate_on_salary_slip: showRateOnSalarySlipVal,
                    is_pro_rata: isProRataVal,
                    include_in_ctc: includeInCtcVal,
                    include_in_gross: includeInGrossVal,
                    consider_epf: considerEpfVal,
                    consider_esi: considerEsiVal,
                    consider_gratuity: considerGratuityVal,
                    consider_pt: considerPtVal,
                    consider_nps: considerNpsVal,
                    status: isComponentActive,
                    created_by: 'Admin',
                    last_updated_by: 'Admin'
                });
            });

            setSuccessCount(componentsToUpsert.length);
            setFailureCount(failures.length);
            setFailedRecords(failures);

            if (componentsToUpsert.length > 0) {
                const { error } = await supabase.from('salary_components').insert(componentsToUpsert);
                if (error) throw error;
            }

            if (onImportSuccess) onImportSuccess();
            setStep(3);
        } catch (err: any) {
            console.error('Import process failed:', err);
            alert(`Error importing records: ${err.message || err}`);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-100 animate-in zoom-in-95 duration-200">
                
                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white">
                    <h3 className="text-lg font-bold text-slate-800 font-sans">Import Salary Components</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Stepper */}
                <div className="border-b border-slate-100 py-4 bg-white select-none">
                    <div className="flex items-center justify-center max-w-xl mx-auto px-4">
                        {/* Step 1: Prepare */}
                        <div className="flex flex-col items-center relative">
                            <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 bg-white transition-all ${
                                step === 1 ? 'border-indigo-600' : 'border-indigo-600 text-indigo-600'
                            }`}>
                                {step === 1 ? (
                                    <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full" />
                                ) : (
                                    <Check size={16} strokeWidth={3} />
                                )}
                            </div>
                            <span className={`text-xs mt-2 transition-all ${step === 1 ? 'font-bold text-indigo-600' : 'font-medium text-slate-400'}`}>
                                Prepare
                            </span>
                        </div>

                        {/* Line 1 */}
                        <div className={`h-[2px] flex-1 -mt-5 mx-2 transition-all ${step > 1 ? 'bg-indigo-600' : 'bg-slate-200'}`} />

                        {/* Step 2: Upload */}
                        <div className="flex flex-col items-center relative">
                            <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 bg-white transition-all ${
                                step === 2 ? 'border-indigo-600' : step > 2 ? 'border-indigo-600 text-indigo-600' : 'border-slate-300'
                            }`}>
                                {step === 2 ? (
                                    <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full" />
                                ) : step > 2 ? (
                                    <Check size={16} strokeWidth={3} />
                                ) : null}
                            </div>
                            <span className={`text-xs mt-2 transition-all ${step === 2 ? 'font-bold text-indigo-600' : 'font-medium text-slate-400'}`}>
                                Upload
                            </span>
                        </div>

                        {/* Line 2 */}
                        <div className={`h-[2px] flex-1 -mt-5 mx-2 transition-all ${step > 2 ? 'bg-indigo-600' : 'bg-slate-200'}`} />

                        {/* Step 3: Results */}
                        <div className="flex flex-col items-center relative">
                            <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 bg-white transition-all ${
                                step === 3 ? 'border-indigo-600 text-indigo-600' : 'border-slate-300'
                            }`}>
                                {step === 3 ? (
                                    <Check size={16} strokeWidth={3} />
                                ) : null}
                            </div>
                            <span className={`text-xs mt-2 transition-all ${step === 3 ? 'font-bold text-indigo-600' : 'font-medium text-slate-400'}`}>
                                Results
                            </span>
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="p-8 flex-grow relative min-h-[280px] bg-white">
                    {step === 1 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full font-sans">
                            {/* Left Side */}
                            <div className="space-y-6 flex flex-col justify-center pr-0 md:pr-8">
                                <div className="text-sm text-slate-600">
                                    Download a{' '}
                                    <span 
                                        onClick={handleDownloadSample} 
                                        className="text-indigo-600 hover:underline cursor-pointer font-semibold"
                                    >
                                        Sample File
                                    </span>
                                    .
                                </div>
                                <div>
                                    <button
                                        onClick={handleUploadClick}
                                        className="w-full py-4 text-center border border-indigo-200 bg-indigo-50/20 text-indigo-600 font-bold rounded-xl hover:bg-indigo-50/55 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        Upload Excel File <span className="text-rose-500">*</span>
                                    </button>
                                    <input 
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        className="hidden"
                                        accept=".xlsx,.xls"
                                    />
                                    {file && (
                                        <div className="mt-2 text-xs text-slate-500 flex items-center gap-1.5 animate-in fade-in">
                                            <Check className="text-emerald-600" size={14} strokeWidth={3} />
                                            Selected: <span className="font-semibold text-slate-700">{file.name}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            {/* Right Side (Instructions) */}
                            <div className="bg-slate-50/50 rounded-xl p-6 border border-slate-100 flex flex-col justify-center space-y-4">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Instructions:</h4>
                                <ul className="space-y-2 text-xs text-slate-600">
                                    <li className="flex items-start gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                                        <span>Do not change the column names provided in the sample Excel template.</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                                        <span>Columns indicated in red color are mandatory fields.</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                                        <span>Ensure to follow correct data types for each column.</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                                        <span>Once the import is complete, verify that the data has been accurately imported. Cross-check a few records to ensure consistency.</span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="flex flex-col items-center justify-center py-10 space-y-4 font-sans">
                            {isUploading ? (
                                <>
                                    <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                                    <p className="text-sm font-semibold text-slate-700">Uploading and processing file...</p>
                                    <div className="w-64 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                        <div className="bg-indigo-600 h-full transition-all duration-150" style={{ width: `${uploadProgress}%` }} />
                                    </div>
                                    <p className="text-xs text-slate-400">{uploadProgress}%</p>
                                </>
                            ) : (
                                <>
                                    <CheckCircle className="h-16 w-16 text-emerald-500 animate-bounce" />
                                    <p className="text-sm font-semibold text-slate-700">File processed successfully!</p>
                                    <p className="text-xs text-slate-400">{parsedData.length} records ready to import.</p>
                                    <button 
                                        onClick={handleImport}
                                        disabled={isSaving}
                                        className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
                                    >
                                        {isSaving ? "Saving..." : "Start Import"}
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-6 font-sans">
                            <div className="flex items-center gap-4 bg-slate-50/50 p-6 rounded-xl border border-slate-100">
                                <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-lg">
                                    <Check size={24} />
                                </div>
                                <div>
                                    <h4 className="text-base font-bold text-slate-800">Import Complete</h4>
                                    <p className="text-xs text-slate-400 mt-0.5">We processed {parsedData.length} records from your file.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/20 text-center">
                                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Successfully Imported</p>
                                    <p className="text-2xl font-bold text-emerald-700 mt-1">{successCount} Rows</p>
                                </div>
                                <div className="p-4 rounded-xl border border-rose-100 bg-rose-50/20 text-center">
                                    <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Failed / Skipped</p>
                                    <p className="text-2xl font-bold text-rose-700 mt-1">{failureCount} Rows</p>
                                </div>
                            </div>

                            {failedRecords.length > 0 && (
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Failed Records Details:</h5>
                                        <button 
                                            onClick={handleDownloadFailedRecords}
                                            className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1.5"
                                        >
                                            <Download size={14} /> Download Failed Records Excel
                                        </button>
                                    </div>
                                    <div className="border border-slate-100 rounded-xl overflow-hidden max-h-[160px] overflow-y-auto">
                                        <table className="w-full text-left text-xs text-slate-500">
                                            <thead className="bg-slate-50 font-semibold text-slate-600 border-b border-slate-100 sticky top-0">
                                                <tr>
                                                    <th className="px-4 py-2">Row No.</th>
                                                    <th className="px-4 py-2">Details</th>
                                                    <th className="px-4 py-2 text-rose-600">Error Reason</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 bg-white">
                                                {failedRecords.map((rec, i) => (
                                                    <tr key={i}>
                                                        <td className="px-4 py-2 font-medium">{rec["Sr. No."] || (i + 1)}</td>
                                                        <td className="px-4 py-2">{rec["Component Name"] || "N/A"}</td>
                                                        <td className="px-4 py-2 text-rose-600 font-medium">{rec["Error Reason"]}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-slate-100 flex justify-between bg-slate-50/50 font-sans">
                    {step > 1 && step < 3 ? (
                        <button 
                            onClick={handleBack}
                            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-all"
                        >
                            Back
                        </button>
                    ) : (
                        <div />
                    )}
                    
                    {step === 1 ? (
                        <div className="flex gap-2">
                            <button 
                                onClick={onClose}
                                className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-all"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleNext}
                                disabled={!file}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-all disabled:opacity-50"
                            >
                                Next
                            </button>
                        </div>
                    ) : step === 3 ? (
                        <button 
                            onClick={onClose}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-all"
                        >
                            Close
                        </button>
                    ) : null}
                </div>
            </div>
        </div>
    );
};

export default HRSalaryComponents;
