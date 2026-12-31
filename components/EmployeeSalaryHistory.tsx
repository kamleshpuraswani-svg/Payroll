import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../services/supabaseClient';
import { formatAuditUser } from './auditUtils';
import {
  ArrowLeft,
  Download,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Eye,
  ShieldCheck,
  Calendar,
  DollarSign,
  TrendingUp,
  User,
  Clock,
  ChevronUp,
  Info,
  Building,
  CreditCard,
  Calculator,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Printer,
  Share2,
  Check,
  FileArchive,
  Loader2,
  // Fixed: Corrected typo in lucide-react import from CheckSquares to CheckSquare
  CheckSquare,
  Pencil,
  AlertTriangle,
  Award,
  Wallet,
  Users,
  Percent,
  Palmtree,
  Home,
  ArrowUpDown,
  Filter,
  Receipt,
  CheckCircle
} from 'lucide-react';
import {
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell
} from 'recharts';

const SALARY_BREAKDOWN_DATA = [
  { name: 'Gross Earnings', value: 250000, fill: '#4f46e5' }, 
  { name: 'Employee Deductions', value: 25000, fill: '#ef4444' }, 
  { name: 'Employer Deductions', value: 15000, fill: '#f97316' }
];

type RepaymentStatus = 'ACTIVE' | 'CLOSED';
type ClosureType = 'Regular' | 'Pre-closed' | 'Adjusted in F&F' | 'Waived';
type RepaymentViewFilter = 'ACTIVE' | 'CLOSED';

interface RepaymentItem {
  id: string;
  name: string;
  status: RepaymentStatus;
  totalAmount: number;
  repaidAmount: number;
  remainingBalance: number;
  emiAmount: number;
  paidMonths: number;
  totalMonths: number;
  closedOn?: string; // ISO date, only for CLOSED
  closureType?: ClosureType; // only for CLOSED
}

const MOCK_LOANS: RepaymentItem[] = [
  {
    id: 'loan-1',
    name: 'Home Appliance Loan',
    status: 'ACTIVE',
    totalAmount: 250000,
    repaidAmount: 150000,
    remainingBalance: 100000,
    emiAmount: 10000,
    paidMonths: 15,
    totalMonths: 25,
  },
  {
    id: 'loan-2',
    name: 'Personal Loan',
    status: 'ACTIVE',
    totalAmount: 150000,
    repaidAmount: 76667,
    remainingBalance: 73333,
    emiAmount: 8333,
    paidMonths: 10,
    totalMonths: 18,
  },
  {
    id: 'loan-3',
    name: 'Vehicle Loan',
    status: 'CLOSED',
    totalAmount: 200000,
    repaidAmount: 200000,
    remainingBalance: 0,
    emiAmount: 10000,
    paidMonths: 20,
    totalMonths: 20,
    closedOn: '2026-08-15',
    closureType: 'Regular',
  },
  {
    id: 'loan-4',
    name: 'Education Loan',
    status: 'CLOSED',
    totalAmount: 120000,
    repaidAmount: 120000,
    remainingBalance: 0,
    emiAmount: 10000,
    paidMonths: 7,
    totalMonths: 12,
    closedOn: '2026-03-10',
    closureType: 'Pre-closed',
  },
  {
    id: 'loan-5',
    name: 'Laptop Loan',
    status: 'CLOSED',
    totalAmount: 60000,
    repaidAmount: 60000,
    remainingBalance: 0,
    emiAmount: 5000,
    paidMonths: 12,
    totalMonths: 12,
    closedOn: '2025-11-30',
    closureType: 'Regular',
  },
];

const MOCK_ADVANCES: RepaymentItem[] = [
  {
    id: 'adv-1',
    name: 'Festival Advance',
    status: 'ACTIVE',
    totalAmount: 40000,
    repaidAmount: 30000,
    remainingBalance: 10000,
    emiAmount: 10000,
    paidMonths: 3,
    totalMonths: 4,
  },
  {
    id: 'adv-2',
    name: 'Medical Advance',
    status: 'ACTIVE',
    totalAmount: 20000,
    repaidAmount: 10000,
    remainingBalance: 10000,
    emiAmount: 5000,
    paidMonths: 2,
    totalMonths: 4,
  },
  {
    id: 'adv-3',
    name: 'Relocation Advance',
    status: 'CLOSED',
    totalAmount: 30000,
    repaidAmount: 30000,
    remainingBalance: 0,
    emiAmount: 10000,
    paidMonths: 3,
    totalMonths: 3,
    closedOn: '2026-06-30',
    closureType: 'Regular',
  },
  {
    id: 'adv-4',
    name: 'Salary Advance',
    status: 'CLOSED',
    totalAmount: 15000,
    repaidAmount: 15000,
    remainingBalance: 0,
    emiAmount: 5000,
    paidMonths: 1,
    totalMonths: 3,
    closedOn: '2026-01-31',
    closureType: 'Pre-closed',
  },
];

// Dummy Tax Liability data per FY (key = FY start year, matches taxYear dropdown)
const MOCK_TAX_LIABILITY: Record<string, { estimatedAnnualTax: number; tdsDeductedYtd: number }> = {
  '2026': { estimatedAnnualTax: 108000, tdsDeductedYtd: 72000 }, // FY 2026-27 (in progress: Apr–Nov)
  '2025': { estimatedAnnualTax: 96500, tdsDeductedYtd: 96500 },  // FY 2025-26 (completed)
  '2024': { estimatedAnnualTax: 84200, tdsDeductedYtd: 84200 },  // FY 2024-25 (completed)
};

// Active: original order. Closed: most recently closed first.
const filterRepaymentItems = (items: RepaymentItem[], filter: RepaymentViewFilter) => {
  const matching = items.filter(i => i.status === filter);
  return filter === 'CLOSED'
    ? matching.sort((a, b) => (b.closedOn || '').localeCompare(a.closedOn || ''))
    : matching;
};

const formatClosedDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const ALL_LOP_DATA = [
  // 2025
  { month: 'Jan', year: '2025', lop: 0, deduction: 0 },
  { month: 'Feb', year: '2025', lop: 1, deduction: 2500 },
  { month: 'Mar', year: '2025', lop: 0, deduction: 0 },
  { month: 'Apr', year: '2025', lop: 0, deduction: 0 },
  { month: 'May', year: '2025', lop: 2, deduction: 5000 },
  { month: 'Jun', year: '2025', lop: 0, deduction: 0 },
  { month: 'Jul', year: '2025', lop: 3, deduction: 7500 },
  { month: 'Aug', year: '2025', lop: 0, deduction: 0 },
  { month: 'Sep', year: '2025', lop: 1, deduction: 2500 },
  { month: 'Oct', year: '2025', lop: 0, deduction: 0 },
  { month: 'Nov', year: '2025', lop: 0, deduction: 0 },
  { month: 'Dec', year: '2025', lop: 1, deduction: 2500 },
  // 2024
  { month: 'Jan', year: '2024', lop: 2, deduction: 5000 },
  { month: 'Feb', year: '2024', lop: 0, deduction: 0 },
  { month: 'Mar', year: '2024', lop: 4, deduction: 10000 },
  { month: 'Apr', year: '2024', lop: 0, deduction: 0 },
  { month: 'May', year: '2024', lop: 1, deduction: 2500 },
  { month: 'Jun', year: '2024', lop: 1, deduction: 2500 },
  { month: 'Jul', year: '2024', lop: 0, deduction: 0 },
  { month: 'Aug', year: '2024', lop: 2, deduction: 5000 },
  { month: 'Sep', year: '2024', lop: 0, deduction: 0 },
  { month: 'Oct', year: '2024', lop: 0, deduction: 0 },
  { month: 'Nov', year: '2024', lop: 3, deduction: 7500 },
  { month: 'Dec', year: '2024', lop: 0, deduction: 0 },
  // 2023
  { month: 'Jan', year: '2023', lop: 0, deduction: 0 },
  { month: 'Feb', year: '2023', lop: 0, deduction: 0 },
  { month: 'Mar', year: '2023', lop: 1, deduction: 2500 },
  { month: 'Apr', year: '2023', lop: 3, deduction: 7500 },
  { month: 'May', year: '2023', lop: 0, deduction: 0 },
  { month: 'Jun', year: '2023', lop: 0, deduction: 0 },
  { month: 'Jul', year: '2023', lop: 2, deduction: 5000 },
  { month: 'Aug', year: '2023', lop: 4, deduction: 10000 },
  { month: 'Sep', year: '2023', lop: 0, deduction: 0 },
  { month: 'Oct', year: '2023', lop: 1, deduction: 2500 },
  { month: 'Nov', year: '2023', lop: 1, deduction: 2500 },
  { month: 'Dec', year: '2023', lop: 0, deduction: 0 },
];

const LOP_TREND_DATA_2025 = ALL_LOP_DATA.filter(d => d.year === '2025');
const LOP_TREND_DATA_2024 = ALL_LOP_DATA.filter(d => d.year === '2024');
const LOP_TREND_DATA_2023 = ALL_LOP_DATA.filter(d => d.year === '2023');

const getLopTrendData = (year: string) => {
  if (year === '2024') return LOP_TREND_DATA_2024;
  if (year === '2023') return LOP_TREND_DATA_2023;
  return LOP_TREND_DATA_2025;
};

const LopCustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 p-3 rounded-lg shadow-lg">
        <p className="text-xs font-bold text-slate-800 mb-1">{label}</p>
        <p className="text-xs text-rose-600 font-semibold">{payload[0].value} days</p>
      </div>
    );
  }
  return null;
};

const REIMBURSEMENT_CLAIMS_DATA_2025 = [
  { month: 'Jun', Travel: 12000, Food: 4000, Communication: 1500, Pending: 2000 },
  { month: 'Jul', Travel: 8000, Food: 3500, Communication: 1500, Pending: 1000 },
  { month: 'Aug', Travel: 15000, Food: 5000, Communication: 1500, Pending: 0 },
  { month: 'Sep', Travel: 10000, Food: 4200, Communication: 1500, Pending: 3500 },
  { month: 'Oct', Travel: 22000, Food: 8000, Communication: 1500, Pending: 1200 },
  { month: 'Nov', Travel: 9000, Food: 3800, Communication: 1500, Pending: 500 },
];

const REIMBURSEMENT_CLAIMS_DATA_2024 = [
  { month: 'Jun', Travel: 18000, Food: 6000, Communication: 2500, Pending: 0 },
  { month: 'Jul', Travel: 12000, Food: 5500, Communication: 2500, Pending: 4000 },
  { month: 'Aug', Travel: 14000, Food: 3000, Communication: 2500, Pending: 1000 },
  { month: 'Sep', Travel: 9000, Food: 2200, Communication: 2500, Pending: 0 },
  { month: 'Oct', Travel: 17000, Food: 4000, Communication: 2500, Pending: 2200 },
  { month: 'Nov', Travel: 11000, Food: 4800, Communication: 2500, Pending: 1500 },
];

const REIMBURSEMENT_CLAIMS_DATA_2023 = [
  { month: 'Jun', Travel: 15000, Food: 3000, Communication: 1000, Pending: 5000 },
  { month: 'Jul', Travel: 11000, Food: 4500, Communication: 1000, Pending: 0 },
  { month: 'Aug', Travel: 25000, Food: 7000, Communication: 1000, Pending: 3000 },
  { month: 'Sep', Travel: 8000, Food: 5200, Communication: 1000, Pending: 1500 },
  { month: 'Oct', Travel: 19000, Food: 6000, Communication: 1000, Pending: 0 },
  { month: 'Nov', Travel: 13000, Food: 2800, Communication: 1000, Pending: 2500 },
];

const getReimbursementData = (year: string) => {
  if (year === '2024') return REIMBURSEMENT_CLAIMS_DATA_2024;
  if (year === '2023') return REIMBURSEMENT_CLAIMS_DATA_2023;
  return REIMBURSEMENT_CLAIMS_DATA_2025;
};

const ReimbursementTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    let total = 0;
    payload.forEach((p: any) => {
      if (p.dataKey !== 'Pending') {
        total += p.value;
      }
    });
    return (
      <div className="bg-white border border-slate-200 p-3 rounded-lg shadow-lg min-w-[200px]">
        <p className="text-xs font-bold text-slate-800 mb-2 border-b border-slate-100 pb-1">{label}</p>
        <div className="space-y-1.5">
          {payload.map((p: any, idx: number) => (
            <div key={idx} className="flex items-center justify-between gap-4 text-xs">
              <span style={{ color: p.color }} className="font-semibold whitespace-nowrap">{p.name}:</span>
              <span className="text-slate-700 font-bold whitespace-nowrap">₹{p.value.toLocaleString()}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 pt-1 border-t border-slate-100 flex justify-between items-center gap-4 text-xs font-bold text-slate-800">
          <span>Total:</span>
          <span>₹{total.toLocaleString()}</span>
        </div>
      </div>
    );
  }
  return null;
};

// Category-wise claims broken down by lifecycle status. Buckets are mutually exclusive:
// Settled = approved & paid, Approved = approved but awaiting payment, Pending, Rejected.
const EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2025 = [
  { category: 'Travel', Settled: 35000, Approved: 10000, Pending: 8000, Rejected: 3000 },
  { category: 'Meal', Settled: 18000, Approved: 4000, Pending: 4000, Rejected: 1000 },
  { category: 'Mobile', Settled: 10000, Approved: 2000, Pending: 1500, Rejected: 500 },
  { category: 'Broadband', Settled: 8000, Approved: 1000, Pending: 1000, Rejected: 0 },
  { category: 'Learning', Settled: 11000, Approved: 4000, Pending: 3000, Rejected: 2000 },
  { category: 'Other', Settled: 4000, Approved: 2000, Pending: 2000, Rejected: 1500 },
];

const EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2024 = [
  { category: 'Travel', Settled: 37000, Approved: 1000, Pending: 5000, Rejected: 2000 },
  { category: 'Meal', Settled: 18000, Approved: 0, Pending: 3000, Rejected: 500 },
  { category: 'Mobile', Settled: 10000, Approved: 0, Pending: 1000, Rejected: 0 },
  { category: 'Broadband', Settled: 8000, Approved: 0, Pending: 500, Rejected: 0 },
  { category: 'Learning', Settled: 19000, Approved: 1000, Pending: 2000, Rejected: 1000 },
  { category: 'Other', Settled: 4000, Approved: 0, Pending: 1500, Rejected: 500 },
];

const EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2023 = [
  { category: 'Travel', Settled: 30000, Approved: 0, Pending: 4000, Rejected: 1500 },
  { category: 'Meal', Settled: 15000, Approved: 0, Pending: 2500, Rejected: 500 },
  { category: 'Mobile', Settled: 8000, Approved: 0, Pending: 800, Rejected: 0 },
  { category: 'Broadband', Settled: 6000, Approved: 0, Pending: 500, Rejected: 0 },
  { category: 'Learning', Settled: 12000, Approved: 0, Pending: 1500, Rejected: 500 },
  { category: 'Other', Settled: 3000, Approved: 0, Pending: 1000, Rejected: 800 },
];

const getExpenseClaimsByCategoryStatus = (year: string) => {
  if (year === '2024') return EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2024;
  if (year === '2023') return EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2023;
  return EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2025;
};

const ExpenseCategoryStatusTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const total = payload.reduce((sum: number, p: any) => sum + p.value, 0);
    return (
      <div className="bg-white border border-slate-200 p-3 rounded-lg shadow-lg min-w-[180px]">
        <p className="text-xs font-bold text-slate-800 mb-2 border-b border-slate-100 pb-1">{label}</p>
        <div className="space-y-1.5">
          {payload.map((p: any, idx: number) => (
            <div key={idx} className="flex items-center justify-between gap-4 text-xs">
              <span style={{ color: p.dataKey === 'Approved' ? '#059669' : p.color }} className="font-semibold whitespace-nowrap">{p.name}:</span>
              <span className="text-slate-700 font-bold whitespace-nowrap">₹{p.value.toLocaleString()}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 pt-1 border-t border-slate-100 flex justify-between items-center gap-4 text-xs font-bold text-slate-800">
          <span>Total:</span>
          <span>₹{total.toLocaleString()}</span>
        </div>
      </div>
    );
  }
  return null;
};

const CTC_TREND_DATA = [
  { year: '2021', ctc: 1800000 },
  { year: '2022', ctc: 2100000 },
  { year: '2023', ctc: 2400000 },
  { year: '2024', ctc: 2800000 },
  { year: '2025', ctc: 3000000 },
];

const CtcTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 p-3 rounded-lg shadow-lg">
        <p className="text-xs font-bold text-slate-800 mb-1">{label}</p>
        <p className="text-xs text-emerald-600 font-semibold">CTC: ₹{payload[0].value.toLocaleString()}</p>
      </div>
    );
  }
  return null;
};

interface SalaryHistoryRow {
  id: string;
  period: string;
  gross: number;
  net: number;
  status: 'Disbursed' | 'Pending' | 'Hold';
  date: string;
  bankAcc: string;
  createdBy: string;
  lastModifiedBy: string;
  deductions: {
    pf: number;
    tds: number;
    others: number;
  };
}

interface EmployeeSalaryHistoryProps {
  onBack: () => void;
  employeeId: string;
  onEdit?: (id: string) => void;
  userRole?: string;
}

const MOCK_HISTORY_ROWS: SalaryHistoryRow[] = [
  // 2025
  { id: '1', period: 'Nov 2025', gross: 245000, net: 201000, status: 'Disbursed', date: '30 Nov 2025', bankAcc: 'XXXX1234', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 17640, tds: 24360, others: 2000 } },
  { id: '2', period: 'Oct 2025', gross: 245000, net: 201000, status: 'Disbursed', date: '31 Oct 2025', bankAcc: 'XXXX1234', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 17640, tds: 24360, others: 2000 } },
  { id: '3', period: 'Sep 2025', gross: 215000, net: 178000, status: 'Disbursed', date: '30 Sep 2025', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'HR Admin', deductions: { pf: 15480, tds: 19520, others: 2000 } },
  { id: '4', period: 'Aug 2025', gross: 215000, net: 178000, status: 'Disbursed', date: '31 Aug 2025', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 15480, tds: 19520, others: 2000 } },
  { id: '5', period: 'Jul 2025', gross: 215000, net: 178000, status: 'Disbursed', date: '31 Jul 2025', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 15480, tds: 19520, others: 2000 } },
  { id: '6', period: 'Jun 2025', gross: 230000, net: 189500, status: 'Disbursed', date: '30 Jun 2025', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'HR Admin', deductions: { pf: 16560, tds: 21940, others: 2000 } },
  { id: '7', period: 'May 2025', gross: 230000, net: 189500, status: 'Disbursed', date: '31 May 2025', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 16560, tds: 21940, others: 2000 } },
  { id: '8', period: 'Apr 2025', gross: 230000, net: 189500, status: 'Disbursed', date: '30 Apr 2025', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 16560, tds: 21940, others: 2000 } },
  { id: '9', period: 'Mar 2025', gross: 210000, net: 174000, status: 'Disbursed', date: '31 Mar 2025', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'HR Admin', deductions: { pf: 15120, tds: 18880, others: 2000 } },
  { id: '10', period: 'Feb 2025', gross: 210000, net: 174000, status: 'Disbursed', date: '28 Feb 2025', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 15120, tds: 18880, others: 2000 } },
  { id: '11', period: 'Jan 2025', gross: 210000, net: 174000, status: 'Disbursed', date: '31 Jan 2025', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 15120, tds: 18880, others: 2000 } },
  
  // 2024
  { id: '12', period: 'Dec 2024', gross: 185000, net: 153000, status: 'Disbursed', date: '31 Dec 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 13320, tds: 16680, others: 2000 } },
  { id: '13', period: 'Nov 2024', gross: 185000, net: 153000, status: 'Disbursed', date: '30 Nov 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 13320, tds: 16680, others: 2000 } },
  { id: '14', period: 'Oct 2024', gross: 185000, net: 153000, status: 'Disbursed', date: '31 Oct 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 13320, tds: 16680, others: 2000 } },
  { id: '15', period: 'Sep 2024', gross: 195000, net: 161000, status: 'Disbursed', date: '30 Sep 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 14040, tds: 17960, others: 2000 } },
  { id: '16', period: 'Aug 2024', gross: 195000, net: 161000, status: 'Disbursed', date: '31 Aug 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 14040, tds: 17960, others: 2000 } },
  { id: '17', period: 'Jul 2024', gross: 195000, net: 161000, status: 'Disbursed', date: '31 Jul 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 14040, tds: 17960, others: 2000 } },
  { id: '18', period: 'Jun 2024', gross: 180000, net: 149000, status: 'Disbursed', date: '30 Jun 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 12960, tds: 16040, others: 2000 } },
  { id: '19', period: 'May 2024', gross: 180000, net: 149000, status: 'Disbursed', date: '31 May 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 12960, tds: 16040, others: 2000 } },
  { id: '20', period: 'Apr 2024', gross: 180000, net: 149000, status: 'Disbursed', date: '30 Apr 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 12960, tds: 16040, others: 2000 } },
  { id: '21', period: 'Mar 2024', gross: 170000, net: 140500, status: 'Disbursed', date: '31 Mar 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 12240, tds: 15260, others: 2000 } },
  { id: '22', period: 'Feb 2024', gross: 170000, net: 140500, status: 'Disbursed', date: '29 Feb 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 12240, tds: 15260, others: 2000 } },
  { id: '23', period: 'Jan 2024', gross: 170000, net: 140500, status: 'Disbursed', date: '31 Jan 2024', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 12240, tds: 15260, others: 2000 } },

  // 2023
  { id: '24', period: 'Dec 2023', gross: 160000, net: 132000, status: 'Disbursed', date: '31 Dec 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 11520, tds: 14480, others: 2000 } },
  { id: '25', period: 'Nov 2023', gross: 160000, net: 132000, status: 'Disbursed', date: '30 Nov 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 11520, tds: 14480, others: 2000 } },
  { id: '26', period: 'Oct 2023', gross: 160000, net: 132000, status: 'Disbursed', date: '31 Oct 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 11520, tds: 14480, others: 2000 } },
  { id: '27', period: 'Sep 2023', gross: 155000, net: 128000, status: 'Disbursed', date: '30 Sep 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 11160, tds: 13840, others: 2000 } },
  { id: '28', period: 'Aug 2023', gross: 155000, net: 128000, status: 'Disbursed', date: '31 Aug 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 11160, tds: 13840, others: 2000 } },
  { id: '29', period: 'Jul 2023', gross: 155000, net: 128000, status: 'Disbursed', date: '31 Jul 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 11160, tds: 13840, others: 2000 } },
  { id: '30', period: 'Jun 2023', gross: 150000, net: 124000, status: 'Disbursed', date: '30 Jun 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 10800, tds: 13200, others: 2000 } },
  { id: '31', period: 'May 2023', gross: 150000, net: 124000, status: 'Disbursed', date: '31 May 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 10800, tds: 13200, others: 2000 } },
  { id: '32', period: 'Apr 2023', gross: 150000, net: 124000, status: 'Disbursed', date: '30 Apr 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 10800, tds: 13200, others: 2000 } },
  { id: '33', period: 'Mar 2023', gross: 145000, net: 120000, status: 'Disbursed', date: '31 Mar 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 10440, tds: 12560, others: 2000 } },
  { id: '34', period: 'Feb 2023', gross: 145000, net: 120000, status: 'Disbursed', date: '28 Feb 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 10440, tds: 12560, others: 2000 } },
  { id: '35', period: 'Jan 2023', gross: 145000, net: 120000, status: 'Disbursed', date: '31 Jan 2023', bankAcc: 'XXXX5678', createdBy: 'System', lastModifiedBy: 'System', deductions: { pf: 10440, tds: 12560, others: 2000 } },
];

const DATE_RANGE_PRESETS = [
  { id: 'THIS_QUARTER', label: 'This Quarter' },
  { id: 'LAST_QUARTER', label: 'Last Quarter' },
  { id: 'THIS_YEAR', label: 'This Year' },
  { id: 'LAST_YEAR', label: 'Last Year' },
];

const REVISION_DATE_PRESETS = [
  { id: 'THIS_YEAR', label: 'This Year' },
  { id: 'LAST_2_YEARS', label: 'Last 2 Years' },
  { id: 'LAST_3_YEARS', label: 'Last 3 Years' },
  { id: 'ALL_TIME', label: 'All Time' },
];

const MONTH_OPTIONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEAR_OPTIONS = ['2026', '2025', '2024', '2023'];

const parseMonthYear = (str: string): { month: number; year: number } | null => {
  if (!str) return null;
  const parts = str.trim().split(/\s+/);
  if (parts.length >= 2) {
    const mIdx = MONTH_OPTIONS.indexOf(parts[0]);
    const y = parseInt(parts[1], 10);
    if (mIdx !== -1 && !isNaN(y)) return { month: mIdx, year: y };
  } else if (parts.length === 1 && !isNaN(parseInt(parts[0], 10))) {
    return { month: 0, year: parseInt(parts[0], 10) };
  }
  return null;
};

const filterSalaryRows = (rows: SalaryHistoryRow[], preset: string, customRange: string) => {
  if (preset === 'THIS_QUARTER') {
    return rows.filter(r => ['Sep 2025', 'Oct 2025', 'Nov 2025'].includes(r.period));
  }
  if (preset === 'LAST_QUARTER') {
    return rows.filter(r => ['Jun 2025', 'Jul 2025', 'Aug 2025'].includes(r.period));
  }
  if (preset === 'LAST_YEAR') {
    return rows.filter(r => r.period.includes('2024'));
  }
  if (preset === 'CUSTOM' && customRange.trim()) {
    const rangeParts = customRange.split('-');
    if (rangeParts.length === 2) {
      const from = parseMonthYear(rangeParts[0]);
      const to = parseMonthYear(rangeParts[1]);
      if (from && to) {
        const fromVal = from.year * 12 + from.month;
        const toVal = to.year * 12 + to.month;
        const minVal = Math.min(fromVal, toVal);
        const maxVal = Math.max(fromVal, toVal);
        return rows.filter(r => {
          const d = parseMonthYear(r.period);
          if (!d) return true;
          const rowVal = d.year * 12 + d.month;
          return rowVal >= minVal && rowVal <= maxVal;
        });
      }
    } else if (rangeParts.length === 1) {
      const single = parseMonthYear(rangeParts[0]);
      if (single) {
        return rows.filter(r => {
          const d = parseMonthYear(r.period);
          return d && d.month === single.month && d.year === single.year;
        });
      }
    }
  }
  // Default THIS_YEAR (2025)
  return rows.filter(r => r.period.includes('2025'));
};

const filterRevisionHistoryRows = (rows: SalaryHistoryRow[], preset: string, customRange: string) => {
  if (preset === 'THIS_YEAR') {
    return rows.filter(r => r.period.includes('2025'));
  }
  if (preset === 'LAST_2_YEARS') {
    return rows.filter(r => r.period.includes('2024') || r.period.includes('2025'));
  }
  if (preset === 'LAST_3_YEARS') {
    return rows.filter(r => r.period.includes('2023') || r.period.includes('2024') || r.period.includes('2025'));
  }
  if (preset === 'ALL_TIME') {
    return [...rows];
  }
  if (preset === 'CUSTOM' && customRange.trim()) {
    const parts = customRange.split('-').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
    if (parts.length === 2) {
      const minYear = Math.min(parts[0], parts[1]);
      const maxYear = Math.max(parts[0], parts[1]);
      return rows.filter(r => {
        const y = parseInt(r.period.split(' ')[1], 10);
        return !isNaN(y) && y >= minYear && y <= maxYear;
      });
    } else if (parts.length === 1) {
      const targetYear = parts[0].toString();
      return rows.filter(r => r.period.includes(targetYear));
    }
  }
  // Default THIS_YEAR (2025)
  return rows.filter(r => r.period.includes('2025'));
};

const getDateRangeLabel = (preset: string, customText: string) => {
  switch (preset) {
    case 'THIS_QUARTER':
      return 'This Quarter';
    case 'LAST_QUARTER':
      return 'Last Quarter';
    case 'THIS_YEAR':
      return 'This Year';
    case 'LAST_YEAR':
      return 'Last Year';
    case 'CUSTOM':
      return customText.trim() ? customText : 'Custom Range';
    default:
      return 'This Year';
  }
};

const getRevisionRangeLabel = (preset: string, customText: string) => {
  switch (preset) {
    case 'THIS_YEAR':
      return 'This Year';
    case 'LAST_2_YEARS':
      return 'Last 2 Years';
    case 'LAST_3_YEARS':
      return 'Last 3 Years';
    case 'ALL_TIME':
      return 'All Time';
    case 'CUSTOM':
      return customText.trim() ? customText : 'Custom Year';
    default:
      return 'This Year';
  }
};

interface DateRangePickerDropdownProps {
  selectedPreset: string;
  customRange: string;
  isOpen: boolean;
  onToggle: () => void;
  onSelectPreset: (presetId: string) => void;
  onApplyCustom: (rangeText: string) => void;
  dropdownRef: React.RefObject<HTMLDivElement>;
  label: string;
  presets?: { id: string; label: string }[];
  isYearOnly?: boolean;
}

const DateRangePickerDropdown: React.FC<DateRangePickerDropdownProps> = ({
  selectedPreset,
  customRange,
  isOpen,
  onToggle,
  onSelectPreset,
  onApplyCustom,
  dropdownRef,
  label,
  presets,
  isYearOnly = false
}) => {
  const [fromMonth, setFromMonth] = useState('Jan');
  const [fromYear, setFromYear] = useState('2025');
  const [toMonth, setToMonth] = useState('Nov');
  const [toYear, setToYear] = useState('2025');

  // Synchronize internal from/to when customRange updates or opens
  useEffect(() => {
    if (isYearOnly) {
      if (customRange && customRange.includes('-')) {
        const [fy, ty] = customRange.split('-').map(s => s.trim());
        if (fy && YEAR_OPTIONS.includes(fy)) setFromYear(fy);
        if (ty && YEAR_OPTIONS.includes(ty)) setToYear(ty);
      } else if (customRange && customRange.trim()) {
        const y = customRange.trim();
        if (YEAR_OPTIONS.includes(y)) {
          setFromYear(y);
          setToYear(y);
        }
      }
    } else {
      if (customRange && customRange.includes('-')) {
        const [fromPart, toPart] = customRange.split('-').map(s => s.trim());
        if (fromPart) {
          const [fm, fy] = fromPart.split(' ');
          if (fm && MONTH_OPTIONS.includes(fm)) setFromMonth(fm);
          if (fy && YEAR_OPTIONS.includes(fy)) setFromYear(fy);
        }
        if (toPart) {
          const [tm, ty] = toPart.split(' ');
          if (tm && MONTH_OPTIONS.includes(tm)) setToMonth(tm);
          if (ty && YEAR_OPTIONS.includes(ty)) setToYear(ty);
        }
      } else if (customRange && customRange.trim()) {
        const [m, y] = customRange.trim().split(' ');
        if (m && MONTH_OPTIONS.includes(m)) {
          setFromMonth(m);
          setToMonth(m);
        }
        if (y && YEAR_OPTIONS.includes(y)) {
          setFromYear(y);
          setToYear(y);
        }
      }
    }
  }, [customRange, isOpen, isYearOnly]);

  const activePresets = presets || DATE_RANGE_PRESETS;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={onToggle}
        className={`bg-slate-50 border text-slate-700 text-xs font-bold rounded-lg px-3 py-1.5 flex items-center gap-2 transition-all shadow-xs cursor-pointer ${
          isOpen ? 'border-indigo-500 ring-2 ring-indigo-100 bg-white' : 'border-slate-200 hover:bg-slate-100 hover:border-slate-300'
        }`}
      >
        <Calendar size={13} className="text-indigo-600 shrink-0" />
        <span className="font-semibold text-slate-800">{label}</span>
        <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-[350px] bg-white rounded-xl shadow-2xl border border-slate-200 z-50 p-4 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold text-slate-700 tracking-tight uppercase">Select Time Period</h4>
          </div>
          
          {/* Preset Buttons Grid (2 columns x 2 rows) */}
          <div className="grid grid-cols-2 gap-2 mb-3">
            {activePresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`px-3 py-2 text-xs font-bold rounded-lg border transition-all text-center cursor-pointer ${
                  selectedPreset === preset.id
                    ? 'bg-[#4338ca] border-[#4338ca] text-white shadow-sm'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Custom Range Section */}
          <div className="pt-3 border-t border-slate-100">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
              {isYearOnly ? 'Custom Year' : 'Custom Month & Year'}
            </div>
            
            {isYearOnly ? (
              <div className="grid grid-cols-2 gap-2.5 mb-3">
                {/* From Year */}
                <div className="bg-slate-50/80 p-2.5 rounded-lg border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">From</span>
                  <select
                    value={fromYear}
                    onChange={(e) => setFromYear(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-md px-2 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-2xs"
                  >
                    {YEAR_OPTIONS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                {/* To Year */}
                <div className="bg-slate-50/80 p-2.5 rounded-lg border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">To</span>
                  <select
                    value={toYear}
                    onChange={(e) => setToYear(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-md px-2 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-2xs"
                  >
                    {YEAR_OPTIONS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 mb-3">
                {/* From */}
                <div className="bg-slate-50/80 p-2.5 rounded-lg border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">From</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={fromMonth}
                      onChange={(e) => setFromMonth(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-md px-1.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-2xs"
                    >
                      {MONTH_OPTIONS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <select
                      value={fromYear}
                      onChange={(e) => setFromYear(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-md px-1.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-2xs"
                    >
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* To */}
                <div className="bg-slate-50/80 p-2.5 rounded-lg border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">To</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={toMonth}
                      onChange={(e) => setToMonth(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-md px-1.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-2xs"
                    >
                      {MONTH_OPTIONS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <select
                      value={toYear}
                      onChange={(e) => setToYear(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-md px-1.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-2xs"
                    >
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                if (isYearOnly) {
                  const minY = Math.min(Number(fromYear), Number(toYear));
                  const maxY = Math.max(Number(fromYear), Number(toYear));
                  const formatted = minY === maxY ? `${minY}` : `${minY} - ${maxY}`;
                  onApplyCustom(formatted);
                } else {
                  const formatted = fromMonth === toMonth && fromYear === toYear
                    ? `${fromMonth} ${fromYear}`
                    : `${fromMonth} ${fromYear} - ${toMonth} ${toYear}`;
                  onApplyCustom(formatted);
                }
              }}
              className="w-full py-2 bg-[#4338ca] text-white hover:bg-[#3730a3] active:scale-[0.99] font-bold text-xs rounded-lg transition-all cursor-pointer shadow-sm text-center flex items-center justify-center gap-1.5"
            >
              <Calendar size={13} />
              <span>Apply Custom Range</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const EmployeeSalaryHistory: React.FC<EmployeeSalaryHistoryProps> = ({ onBack, employeeId, onEdit, userRole }) => {
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'HISTORY' | 'INSIGHTS'>('PROFILE');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [employeeData, setEmployeeData] = useState<any>(null);
  const [appraisalMonth, setAppraisalMonth] = useState('');
  const [arrearsPayoutMonth, setArrearsPayoutMonth] = useState('');
  const [pfNumber, setPfNumber] = useState('');
  const [esiNumber, setEsiNumber] = useState('');
  const [pranNumber, setPranNumber] = useState('');
  const [dbPayslips, setDbPayslips] = useState<SalaryHistoryRow[]>([]);
  const [historyPerPage, setHistoryPerPage] = useState<number>(10);
  const [historySortKey, setHistorySortKey] = useState<'period' | 'gross' | 'deductions' | 'net' | 'status' | 'date'>('period');
  const [historySortDir, setHistorySortDir] = useState<'asc' | 'desc'>('desc');
  const [breakdownChartType, setBreakdownChartType] = useState<'donut' | 'bar'>('donut');
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [lopYear, setLopYear] = useState('2025');
  const [reimbursementYear, setReimbursementYear] = useState('2025');
  const [expenseCategoryStatusYear, setExpenseCategoryStatusYear] = useState('2025');
  const [activeLoanIndex, setActiveLoanIndex] = useState(0);
  const [activeAdvanceIndex, setActiveAdvanceIndex] = useState(0);
  const [repaymentFilter, setRepaymentFilter] = useState<RepaymentViewFilter>('ACTIVE');

  const [structureComponents, setStructureComponents] = useState<{ earnings: any[]; deductions: any[] }>({ earnings: [], deductions: [] });
  const [statutoryDeductions, setStatutoryDeductions] = useState<any>({
    providentFund: false,
    esi: false,
    professionalTax: false,
    lwf: false,
    nps: false,
    gratuity: false,
  });
  const [statutorySettings, setStatutorySettings] = useState<any>(null);
  const [globalRoundOff, setGlobalRoundOff] = useState<'floor' | 'ceiling' | 'nearest_full' | 'nearest_half'>('floor');

  const calculateEstTax = (amount: number, regimeType: 'OLD' | 'NEW') => {
    if (!amount) return 0;
    let taxable = amount;
    let tax = 0;
    if (regimeType === 'OLD') {
      taxable = Math.max(0, amount - 200000);
      if (taxable > 1000000) { tax += (taxable - 1000000) * 0.3; taxable = 1000000; }
      if (taxable > 500000) { tax += (taxable - 500000) * 0.2; taxable = 500000; }
      if (taxable > 250000) { tax += (taxable - 250000) * 0.05; }
    } else {
      taxable = Math.max(0, amount - 75000);
      if (taxable > 2400000) { tax += (taxable - 2400000) * 0.3; taxable = 2400000; }
      if (taxable > 2000000) { tax += (taxable - 2000000) * 0.25; taxable = 2000000; }
      if (taxable > 1600000) { tax += (taxable - 1600000) * 0.20; taxable = 1600000; }
      if (taxable > 1200000) { tax += (taxable - 1200000) * 0.15; taxable = 1200000; }
      if (taxable > 800000) { tax += (taxable - 800000) * 0.10; taxable = 800000; }
      if (taxable > 400000) { tax += (taxable - 400000) * 0.05; }
    }
    return Math.round(tax * 1.04);
  };

  const calculateSalary = (annualCtc: number) => {
    const earnings: any[] = [];
    const employeeDeductions: any[] = [];
    const employerContributions: any[] = [];
    let totalEmployerContrib = 0;

    const applyRoundOff = (value: number): number => {
      if (globalRoundOff === 'ceiling') {
        return Math.ceil(value);
      } else if (globalRoundOff === 'nearest_full') {
        return Math.round(value);
      } else if (globalRoundOff === 'nearest_half') {
        return Math.round(value * 2) / 2;
      } else {
        return Math.floor(value);
      }
    };

    const calcComp = (comp: any, baseValues: any) => {
      const calc = comp.calculation || '';
      let val = 0;
      if (calc.includes('Balancing Figure')) val = 0;
      else if (calc.includes('% of CTC')) val = annualCtc * (parseFloat(calc) / 100);
      else if (calc.includes('% of Basic')) val = baseValues.basic * (parseFloat(calc) / 100);
      else if (calc.includes('Fixed ₹')) val = parseFloat(calc.replace(/[^\d.-]/g, '')) * 12;
      return applyRoundOff(val);
    };

    let basic = 0;
    const basicComp = structureComponents.earnings.find(c => c.name.toLowerCase().includes('basic'));
    if (basicComp) {
      basic = calcComp(basicComp, {});
    }

    structureComponents.earnings.forEach(comp => {
      if (comp.name.toLowerCase().includes('basic')) {
        earnings.push({ name: comp.name, annual: basic, monthly: basic / 12 });
      } else if (!comp.calculation.includes('Balancing Figure')) {
        const val = calcComp(comp, { basic });
        earnings.push({ name: comp.name, annual: val, monthly: val / 12 });
      }
    });

    if (statutoryDeductions.providentFund && statutorySettings?.pf_settings) {
      const pfSet = statutorySettings.pf_settings;
      const rate = parseFloat(pfSet.emprRate || '12') / 100;
      const wageLimit = parseFloat(pfSet.pfWageCeiling || '15000');
      const pfBasis = Math.min(basic, wageLimit * 12);
      const pfContrib = Math.min(pfBasis * rate, (parseFloat(pfSet.emprLimit || '1800') * 12));
      employerContributions.push({ name: 'Provident Fund (Employer)', annual: pfContrib, monthly: pfContrib / 12 });
      totalEmployerContrib += pfContrib;
    } else if (statutoryDeductions.providentFund) {
      const pfContrib = Math.min(basic * 0.12, 1800 * 12);
      employerContributions.push({ name: 'Provident Fund (Employer)', annual: pfContrib, monthly: pfContrib / 12 });
      totalEmployerContrib += pfContrib;
    }

    if (statutoryDeductions.esi && statutorySettings?.statutory_settings?.esi) {
      const esiSet = statutorySettings.statutory_settings.esi;
      const threshold = parseFloat(esiSet.threshold || '21000');
      const rate = parseFloat(esiSet.employer_rate || '3.25') / 100;
      const currentEarningsTotal = earnings.reduce((sum, e) => sum + e.annual, 0);
      if ((currentEarningsTotal / 12) <= threshold) {
        const esiContrib = applyRoundOff(currentEarningsTotal * rate);
        employerContributions.push({ name: 'ESI (Employer)', annual: esiContrib, monthly: esiContrib / 12 });
        totalEmployerContrib += esiContrib;
      }
    }

    if (statutoryDeductions.gratuity) {
      const gratRate = parseFloat(statutorySettings?.config_value?.gratuityProvisionRate || '4.81') / 100;
      const gratContrib = applyRoundOff(basic * gratRate);
      employerContributions.push({ name: 'Gratuity (Employer)', annual: gratContrib, monthly: gratContrib / 12 });
      totalEmployerContrib += gratContrib;
    }

    if (statutoryDeductions.lwf) {
      const lwfEmpr = 40 * 12;
      employerContributions.push({ name: 'LWF (Employer)', annual: lwfEmpr, monthly: lwfEmpr / 12 });
      totalEmployerContrib += lwfEmpr;
    }

    if (statutoryDeductions.nps) {
      const npsRate = parseFloat(statutorySettings?.config_value?.npsEmprRate || '10') / 100;
      const npsContrib = basic * npsRate;
      employerContributions.push({ name: 'NPS (Employer)', annual: npsContrib, monthly: npsContrib / 12 });
      totalEmployerContrib += npsContrib;
    }

    const currentEarningsTotal = earnings.reduce((sum, e) => sum + e.annual, 0);
    const balancingComp = structureComponents.earnings.find(c => c.calculation.includes('Balancing Figure'));
    const specialVal = Math.max(0, annualCtc - currentEarningsTotal - totalEmployerContrib);
    
    if (balancingComp) {
      earnings.push({ name: balancingComp.name, annual: specialVal, monthly: specialVal / 12 });
    }

    const annualGross = earnings.reduce((sum, e) => sum + e.annual, 0);
    const monthlyGross = annualGross / 12;

    if (statutoryDeductions.providentFund) {
      const rate = 0.12;
      const pfEmp = Math.min(basic * rate, 1800 * 12);
      employeeDeductions.push({ name: 'Provident Fund (Employee)', annual: pfEmp, monthly: pfEmp / 12 });
    }

    if (statutoryDeductions.esi && monthlyGross <= 21000) {
      const rate = 0.0075;
      const esiEmp = applyRoundOff(annualGross * rate);
      employeeDeductions.push({ name: 'ESI (Employee)', annual: esiEmp, monthly: esiEmp / 12 });
    }

    if (statutoryDeductions.professionalTax && monthlyGross > 15000) {
      const ptVal = 200 * 12;
      employeeDeductions.push({ name: 'Professional Tax', annual: ptVal, monthly: ptVal / 12 });
    }

    if (statutoryDeductions.lwf) {
      const lwfEmp = 20 * 12;
      employeeDeductions.push({ name: 'LWF (Employee)', annual: lwfEmp, monthly: lwfEmp / 12 });
    }

    if (statutoryDeductions.nps) {
      let npsEmpVal = 0;
      if (statutoryDeductions.npsType === 'amount') {
        const amt = parseFloat(statutoryDeductions.npsAmount) || 0;
        npsEmpVal = amt * 12;
      } else if (statutoryDeductions.npsType === 'percentage') {
        const pct = parseFloat(statutoryDeductions.npsPercentage) || 0;
        npsEmpVal = basic * (pct / 100);
      } else {
        npsEmpVal = basic * 0.10;
      }
      employeeDeductions.push({ name: 'NPS (Employee)', annual: npsEmpVal, monthly: npsEmpVal / 12 });
    }

    const regime = employeeData?.tax_regime || 'New Regime (2025)';
    const taxAnnual = regime.includes('Old') ? calculateEstTax(annualCtc, 'OLD') : calculateEstTax(annualCtc, 'NEW');
    if (statutoryDeductions.tds && taxAnnual > 0) {
      employeeDeductions.push({ name: 'Income Tax (TDS)', annual: taxAnnual, monthly: taxAnnual / 12 });
    }

    return {
      earnings,
      employeeDeductions,
      employerContributions,
      annualGross,
      monthlyGross,
      basic,
      special: specialVal
    };
  };

  const getSalaryDetails = () => {
    if (!employeeData) return null;
    return calculateSalary(Number(employeeData.ctc) || 0);
  };
  const salary = getSalaryDetails();

  useEffect(() => {
    const fetchEmployee = async () => {
      setIsDataLoading(true);
      try {
        const { data, error } = await supabase
          .from('employees')
          .select('*')
          .eq('id', employeeId)
          .single();
        if (!error && data) {
          setEmployeeData(data);
          
          // Fetch structure details
          if (data.salary_structure_id) {
            const { data: struct } = await supabase
              .from('salary_structures')
              .select('earnings, deductions')
              .eq('id', data.salary_structure_id)
              .single();
            if (struct) {
              setStructureComponents({
                earnings: struct.earnings || [],
                deductions: struct.deductions || []
              });
            }
          }

          // Fetch statutory settings
          try {
            const target = 'MindInventory';
            const { data: settingsData } = await supabase
              .from('operational_config')
              .select('config_key, config_value')
              .like('config_key', `%settings:bu:${target}`);
            if (settingsData) {
              const settings: any = {};
              settingsData.forEach(item => {
                const key = item.config_key.split(':')[0];
                settings[key] = item.config_value;
              });
              setStatutorySettings(settings);
            }

            const { data: roundOffData } = await supabase
              .from('operational_config')
              .select('config_value')
              .eq('config_key', 'round_off_settings')
              .maybeSingle();
            if (roundOffData && roundOffData.config_value) {
              setGlobalRoundOff((roundOffData.config_value as any).round_off_rule || 'floor');
            }
          } catch (err) {
            console.error('Error fetching statutory settings:', err);
          }

          // Fetch appraisal month & employee statutory config
          try {
            const { data: configData } = await supabase
              .from('operational_config')
              .select('config_value')
              .eq('config_key', `emp_statutory:${employeeId}`)
              .single();
            
            if (configData?.config_value) {
              setStatutoryDeductions(prev => ({ ...prev, ...configData.config_value, lwf: false }));
              if (configData.config_value.appraisal_month) {
                setAppraisalMonth(configData.config_value.appraisal_month);
              }
              if (configData.config_value.arrears_payout_month) {
                setArrearsPayoutMonth(configData.config_value.arrears_payout_month);
              }
              if (configData.config_value.pf_no) {
                setPfNumber(configData.config_value.pf_no);
              }
              if (configData.config_value.esi_no) {
                setEsiNumber(configData.config_value.esi_no);
              }
              if (configData.config_value.pran_no) {
                setPranNumber(configData.config_value.pran_no);
              }
            }
          } catch (e) {
            console.error('Error fetching appraisal month config:', e);
          }

          // Fetch real payslips for this employee from Supabase
          try {
            const empFilter = data.eid
              ? `employee_id.eq.${employeeId},employee_id.eq.${data.eid}`
              : `employee_id.eq.${employeeId}`;
            const { data: slips } = await supabase
              .from('payslips')
              .select('id, employee_id, month, year, credited_date, net_pay, earnings, deductions, tax_donut, created_at')
              .or(empFilter)
              .order('year', { ascending: false });

            if (Array.isArray(slips) && slips.length > 0) {
              const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
              const maskedBank = data.bank_account_no
                ? `XXXX${String(data.bank_account_no).slice(-4)}`
                : '-';
              const mapped: SalaryHistoryRow[] = slips.map((p: any, idx: number) => {
                const mNum = Number(p.month || 1);
                const mLabel = monthNames[mNum] || String(p.month || '');
                const periodLabel = `${mLabel} ${p.year || new Date().getFullYear()}`.trim();
                const earningsArr = Array.isArray(p.earnings) ? p.earnings : [];
                const deductionsArr = Array.isArray(p.deductions) ? p.deductions : [];
                const sumItems = (arr: any[]) => arr.reduce((s, item) => s + Number(item?.amount || 0), 0);
                const dedTotal = sumItems(deductionsArr);
                const pfItem = deductionsArr.find((d: any) => /pf|provident/i.test(String(d?.name || '')));
                const tdsItem = deductionsArr.find((d: any) => /tds|income\s*tax|^tax$/i.test(String(d?.name || '')));
                const pfVal = pfItem ? Number(pfItem.amount || 0) : Number(p.tax_donut?.pf || 0);
                const tdsVal = tdsItem ? Number(tdsItem.amount || 0) : Number(p.tax_donut?.tds || 0);
                const netVal = Number(p.net_pay || 0);
                const grossVal = earningsArr.length > 0 ? sumItems(earningsArr) : netVal + dedTotal;
                const dateSrc = p.credited_date || p.created_at;
                return {
                  id: p.id || `slip-${idx}`,
                  period: periodLabel,
                  gross: grossVal,
                  deductions: {
                    pf: pfVal,
                    tds: tdsVal,
                    others: Math.max(0, dedTotal - pfVal - tdsVal),
                  },
                  net: netVal,
                  status: 'Disbursed' as any,
                  date: dateSrc ? new Date(dateSrc).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '/') : '-',
                  bankAcc: maskedBank,
                  createdBy: 'Super User',
                  lastModifiedBy: 'Super User',
                };
              });
              setDbPayslips(mapped);
            } else {
              setDbPayslips([]);
            }
          } catch (slipErr) {
            console.warn('Could not load payslips for employee:', slipErr);
            setDbPayslips([]);
          }
        }
      } catch (err) {
        console.error('Error fetching employee details:', err);
      } finally {
        setIsDataLoading(false);
      }
    };
    if (employeeId) fetchEmployee();
  }, [employeeId]);

  // Action Screen states
  const [selectedRow, setSelectedRow] = useState<SalaryHistoryRow | null>(null);
  const [activeAction, setActiveAction] = useState<'VIEW' | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // Bulk Download state
  const [isBulkDownloadOpen, setIsBulkDownloadOpen] = useState(false);
  const [bulkDownloadStep, setBulkDownloadStep] = useState<'OPTIONS' | 'PROGRESS' | 'COMPLETE'>('OPTIONS');
  const [progress, setProgress] = useState(0);

  // Annexure Modal
  const [showAnnexureModal, setShowAnnexureModal] = useState(false);

  // Date Range Filter States
  const [grossDatePreset, setGrossDatePreset] = useState('THIS_YEAR');
  const [grossCustomRange, setGrossCustomRange] = useState('');
  const [grossDateDropdownOpen, setGrossDateDropdownOpen] = useState(false);
  const grossDropdownRef = useRef<HTMLDivElement>(null);

  const [salaryTrendDatePreset, setSalaryTrendDatePreset] = useState('THIS_YEAR');
  const [salaryTrendCustomRange, setSalaryTrendCustomRange] = useState('');
  const [salaryTrendDateDropdownOpen, setSalaryTrendDateDropdownOpen] = useState(false);
  const salaryTrendDropdownRef = useRef<HTMLDivElement>(null);

  const [lopDatePreset, setLopDatePreset] = useState('THIS_YEAR');
  const [lopCustomRange, setLopCustomRange] = useState('');
  const [lopDateDropdownOpen, setLopDateDropdownOpen] = useState(false);
  const lopDropdownRef = useRef<HTMLDivElement>(null);

  const [expenseDatePreset, setExpenseDatePreset] = useState('THIS_YEAR');
  const [expenseCustomRange, setExpenseCustomRange] = useState('');
  const [expenseDateDropdownOpen, setExpenseDateDropdownOpen] = useState(false);
  const expenseDropdownRef = useRef<HTMLDivElement>(null);

  const [statutoryDatePreset, setStatutoryDatePreset] = useState('THIS_YEAR');
  const [statutoryCustomRange, setStatutoryCustomRange] = useState('');
  const [statutoryDateDropdownOpen, setStatutoryDateDropdownOpen] = useState(false);
  const statutoryDropdownRef = useRef<HTMLDivElement>(null);

  // Click outside listener to close date range popups
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (grossDropdownRef.current && !grossDropdownRef.current.contains(e.target as Node)) {
        setGrossDateDropdownOpen(false);
      }
      if (salaryTrendDropdownRef.current && !salaryTrendDropdownRef.current.contains(e.target as Node)) {
        setSalaryTrendDateDropdownOpen(false);
      }
      if (lopDropdownRef.current && !lopDropdownRef.current.contains(e.target as Node)) {
        setLopDateDropdownOpen(false);
      }
      if (expenseDropdownRef.current && !expenseDropdownRef.current.contains(e.target as Node)) {
        setExpenseDateDropdownOpen(false);
      }
      if (statutoryDropdownRef.current && !statutoryDropdownRef.current.contains(e.target as Node)) {
        setStatutoryDateDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const [breakdownYear, setBreakdownYear] = useState('Nov 2025');
  const [taxYear, setTaxYear] = useState('2025');

  const currentBreakdownData = useMemo(() => {
    const row = MOCK_HISTORY_ROWS.find(r => r.period === breakdownYear);
    if (row) {
      const employeeDeductions = (row.deductions?.pf || 0) + (row.deductions?.tds || 0) + (row.deductions?.others || 0);
      const employerDeductions = Math.round(row.gross * 0.06);
      return [
        { name: 'Gross Earnings', value: row.gross, fill: '#4f46e5' },
        { name: 'Employee Deductions', value: employeeDeductions, fill: '#ef4444' },
        { name: 'Employer Deductions', value: employerDeductions, fill: '#f97316' }
      ];
    }
    return SALARY_BREAKDOWN_DATA;
  }, [breakdownYear]);

  // Pagination & Sorting State
  const [currentPage, setCurrentPage] = useState(1);
  const effectiveHistoryRows = useMemo(() => {
    const rows = [...dbPayslips];
    rows.sort((a, b) => {
      const aDed = a.deductions.pf + a.deductions.tds + a.deductions.others;
      const bDed = b.deductions.pf + b.deductions.tds + b.deductions.others;
      let cmp = 0;
      if (historySortKey === 'gross') cmp = a.gross - b.gross;
      else if (historySortKey === 'deductions') cmp = aDed - bDed;
      else if (historySortKey === 'net') cmp = a.net - b.net;
      else if (historySortKey === 'status') cmp = a.status.localeCompare(b.status);
      else if (historySortKey === 'date') cmp = a.date.localeCompare(b.date);
      else cmp = a.period.localeCompare(b.period);
      return historySortDir === 'asc' ? cmp : -cmp;
    });
    return rows;
  }, [dbPayslips, historySortKey, historySortDir]);

  const totalPages = Math.max(1, Math.ceil(effectiveHistoryRows.length / historyPerPage));
  const paginatedRows = effectiveHistoryRows.slice((currentPage - 1) * historyPerPage, currentPage * historyPerPage);

  const toggleHistorySort = (key: 'period' | 'gross' | 'deductions' | 'net' | 'status' | 'date') => {
    if (historySortKey === key) {
      setHistorySortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setHistorySortKey(key);
      setHistorySortDir('desc');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Disbursed': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Pending': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'Hold': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-slate-50 text-slate-700';
    }
  };

  const formatINR = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const handleDownload = (row: SalaryHistoryRow) => {
    setIsDownloading(true);
    // Simulate generation
    setTimeout(() => {
      setIsDownloading(false);
      const dummyText = `PAYSLIP - ${row.period}\nNet Amount: ${formatINR(row.net)}`;
      const blob = new Blob([dummyText], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Payslip_${row.period.replace(' ', '_')}.pdf`;
      link.click();
    }, 1200);
  };

  const handleBulkDownloadStart = () => {
    setBulkDownloadStep('PROGRESS');
    setProgress(0);
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setBulkDownloadStep('COMPLETE');
          return 100;
        }
        return prev + 5;
      });
    }, 100);
  };

  const closeBulkDownload = () => {
    setIsBulkDownloadOpen(false);
    setBulkDownloadStep('OPTIONS');
    setProgress(0);
  };

  // Helper to detect increment/decrement month
  const isIncrementMonth = (row: SalaryHistoryRow) => {
    const idx = MOCK_HISTORY_ROWS.findIndex(r => r.id === row.id);
    if (idx === -1 || idx >= MOCK_HISTORY_ROWS.length - 1) return false;
    return MOCK_HISTORY_ROWS[idx].gross > MOCK_HISTORY_ROWS[idx + 1].gross;
  };

  const isDecrementMonth = (row: SalaryHistoryRow) => {
    const idx = MOCK_HISTORY_ROWS.findIndex(r => r.id === row.id);
    if (idx === -1 || idx >= MOCK_HISTORY_ROWS.length - 1) return false;
    return MOCK_HISTORY_ROWS[idx].gross < MOCK_HISTORY_ROWS[idx + 1].gross;
  };

  // Graph Data (Gross vs Net Pay Trend)
  const graphData = useMemo(() => {
    const rows = filterSalaryRows(MOCK_HISTORY_ROWS, grossDatePreset, grossCustomRange);
    return rows.reverse().map((d) => {
      const totalDeductions = (d.deductions?.pf || 0) + (d.deductions?.tds || 0) + (d.deductions?.others || 0);
      return {
        ...d,
        monthLabel: d.period.split(' ')[0],
        totalDeductions
      };
    });
  }, [grossDatePreset, grossCustomRange]);

  const maxGross = Math.max(...graphData.map(d => d.gross), 1);

  // Salary Revision History widget data
  const salaryTrendData = useMemo(() => {
    const isSingleYear = salaryTrendDatePreset === 'THIS_YEAR' || (salaryTrendDatePreset === 'CUSTOM' && !salaryTrendCustomRange.includes('-'));
    const filteredRows = filterRevisionHistoryRows(MOCK_HISTORY_ROWS, salaryTrendDatePreset, salaryTrendCustomRange);
    const chronoRows = [...filteredRows].reverse();
    const mapped = chronoRows.map((d, i, arr) => {
      const prevGross = i > 0 ? arr[i - 1].gross : d.gross;
      const isIncrement = i > 0 && d.gross > arr[i - 1].gross;
      const isDecrement = i > 0 && d.gross < arr[i - 1].gross;
      const incrementAmount = isIncrement ? d.gross - arr[i - 1].gross : 0;
      const decrementAmount = isDecrement ? arr[i - 1].gross - d.gross : 0;
      return {
        ...d,
        prevGross,
        monthLabel: isSingleYear ? d.period.split(' ')[0] : d.period,
        isIncrement,
        isDecrement,
        incrementAmount,
        decrementAmount
      };
    });
    // On the X-axis and graph, show months when a revision (increment or decrement) occurred
    return mapped.filter(item => item.isIncrement || item.isDecrement);
  }, [salaryTrendDatePreset, salaryTrendCustomRange]);

  // Gradient stops to indicate decrements in red along the line chart
  const salaryTrendGradientStops = useMemo(() => {
    const data = salaryTrendData;
    const n = data.length;
    if (n < 2) {
      return [
        { offset: '0%', stopColor: '#4338ca' },
        { offset: '100%', stopColor: '#4338ca' }
      ];
    }

    const stops: { offset: string; stopColor: string }[] = [];
    const blueColor = '#4338ca';
    const redColor = '#ef4444';

    stops.push({ offset: '0%', stopColor: data[0]?.isDecrement ? redColor : blueColor });

    for (let i = 1; i < n; i++) {
      const prevPct = ((i - 1) / (n - 1)) * 100;
      const currPct = (i / (n - 1)) * 100;
      const isDec = data[i].isDecrement;

      if (isDec) {
        stops.push({ offset: `${Math.max(0, prevPct + 1).toFixed(2)}%`, stopColor: redColor });
        stops.push({ offset: `${currPct.toFixed(2)}%`, stopColor: redColor });
        const nextIsDec = i < n - 1 && data[i + 1]?.isDecrement;
        if (!nextIsDec) {
          stops.push({ offset: `${Math.min(100, currPct + 2.5).toFixed(2)}%`, stopColor: blueColor });
        }
      } else {
        stops.push({ offset: `${currPct.toFixed(2)}%`, stopColor: blueColor });
      }
    }

    stops.push({ offset: '100%', stopColor: data[n - 1]?.isDecrement ? redColor : blueColor });
    return stops;
  }, [salaryTrendData]);

  // LOP Trend Filtered Data
  const currentLopData = useMemo(() => {
    let data = [...ALL_LOP_DATA];
    if (lopDatePreset === 'THIS_QUARTER') {
      data = data.filter(d => d.year === '2025' && ['Sep', 'Oct', 'Nov'].includes(d.month));
    } else if (lopDatePreset === 'LAST_QUARTER') {
      data = data.filter(d => d.year === '2025' && ['Jun', 'Jul', 'Aug'].includes(d.month));
    } else if (lopDatePreset === 'LAST_YEAR') {
      data = data.filter(d => d.year === '2024');
    } else if (lopDatePreset === 'CUSTOM' && lopCustomRange.trim()) {
      const rangeParts = lopCustomRange.split('-');
      if (rangeParts.length === 2) {
        const from = parseMonthYear(rangeParts[0]);
        const to = parseMonthYear(rangeParts[1]);
        if (from && to) {
          const minVal = Math.min(from.year * 12 + from.month, to.year * 12 + to.month);
          const maxVal = Math.max(from.year * 12 + from.month, to.year * 12 + to.month);
          data = data.filter(d => {
            const mIdx = MONTH_OPTIONS.indexOf(d.month);
            const y = parseInt(d.year, 10);
            const val = y * 12 + mIdx;
            return val >= minVal && val <= maxVal;
          });
        }
      } else if (rangeParts.length === 1) {
        const single = parseMonthYear(rangeParts[0]);
        if (single) {
          data = data.filter(d => {
            const mIdx = MONTH_OPTIONS.indexOf(d.month);
            return mIdx === single.month && d.year === single.year.toString();
          });
        }
      }
    } else {
      // THIS_YEAR
      data = data.filter(d => d.year === '2025');
    }
    return data;
  }, [lopDatePreset, lopCustomRange]);

  // Loan & Advance Data Selection (Active / Closed / All)
  const visibleLoans = useMemo(() => filterRepaymentItems(MOCK_LOANS, repaymentFilter), [repaymentFilter]);
  const visibleAdvances = useMemo(() => filterRepaymentItems(MOCK_ADVANCES, repaymentFilter), [repaymentFilter]);

  const handleRepaymentFilterChange = (filter: RepaymentViewFilter) => {
    setRepaymentFilter(filter);
    setActiveLoanIndex(0);
    setActiveAdvanceIndex(0);
  };

  const repaymentSummary = useMemo(() => {
    const all = [...MOCK_LOANS, ...MOCK_ADVANCES];
    const active = all.filter(i => i.status === 'ACTIVE');
    const closed = all.filter(i => i.status === 'CLOSED');
    const sum = (items: RepaymentItem[], key: 'remainingBalance' | 'repaidAmount' | 'emiAmount' | 'totalAmount') =>
      items.reduce((acc, i) => acc + i[key], 0);
    return {
      outstanding: sum(active, 'remainingBalance'),
      upcomingEmi: sum(active, 'emiAmount'),
      activePaid: sum(active, 'repaidAmount'),
      closedDisbursed: sum(closed, 'totalAmount'),
      closedRepaid: sum(closed, 'repaidAmount'),
      closedCount: closed.length,
    };
  }, []);

  const REPAYMENT_ACCENTS = {
    blue: {
      chip: 'text-blue-700 bg-blue-50 border-blue-200',
      navHover: 'hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700',
      bar: 'bg-blue-500',
      dot: 'bg-blue-500',
      link: 'text-blue-600 hover:text-blue-800',
    },
    amber: {
      chip: 'text-amber-700 bg-amber-50 border-amber-200',
      navHover: 'hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700',
      bar: 'bg-amber-500',
      dot: 'bg-amber-500',
      link: 'text-amber-600 hover:text-amber-800',
    },
  } as const;

  const renderRepaymentSection = (opts: {
    label: string;
    singular: string;
    plural: string;
    allItems: RepaymentItem[];
    items: RepaymentItem[];
    index: number;
    setIndex: React.Dispatch<React.SetStateAction<number>>;
    accent: keyof typeof REPAYMENT_ACCENTS;
  }) => {
    const { label, singular, plural, allItems, items, index, setIndex, accent } = opts;
    const colors = REPAYMENT_ACCENTS[accent];
    const activeCount = allItems.filter(i => i.status === 'ACTIVE').length;
    const closedCount = allItems.length - activeCount;
    const item = items[index] || items[0];
    const isClosed = item?.status === 'CLOSED';
    const progress = item ? Math.min(100, Math.round((item.repaidAmount / item.totalAmount) * 100)) : 0;
    const navBtnClass = `w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded border border-slate-200 bg-white text-slate-600 ${colors.navHover} disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs`;

    return (
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">{label}</span>
            <span className={`text-[10px] font-bold border rounded-full px-2 py-0.5 ${colors.chip}`}>
              {repaymentFilter === 'ACTIVE' ? `${activeCount} active` : `${closedCount} closed`}
            </span>
          </div>
          {items.length > 1 && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 mr-0.5">
                {index + 1} of {items.length}
              </span>
              <button
                type="button"
                onClick={() => setIndex(prev => Math.max(0, prev - 1))}
                disabled={index === 0}
                title={`Previous ${singular}`}
                className={navBtnClass}
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => setIndex(prev => Math.min(items.length - 1, prev + 1))}
                disabled={index === items.length - 1}
                title={`Next ${singular}`}
                className={navBtnClass}
              >
                <ChevronRight size={13} />
              </button>
            </div>
          )}
        </div>

        {!item ? (
          <div className="ml-2 sm:ml-4 py-3 px-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>
              No {repaymentFilter === 'ACTIVE' ? 'active' : 'closed'} {plural}
            </span>
            {repaymentFilter === 'ACTIVE' && closedCount > 0 && (
              <button
                type="button"
                onClick={() => handleRepaymentFilterChange('CLOSED')}
                className={`font-bold cursor-pointer ${colors.link}`}
              >
                View closed ({closedCount}) →
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-6 sm:items-center ml-2 sm:ml-4">
            <div className="min-w-[130px]">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                {isClosed ? 'Approved Amount' : 'Remaining Balance'}
              </div>
              <span className={`text-xl sm:text-2xl font-black ${isClosed ? 'text-slate-500' : 'text-slate-800'}`}>
                {formatINR(isClosed ? item.totalAmount : item.remainingBalance)}
              </span>
            </div>
            <div className="flex-1 flex flex-col gap-2">
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>Amount Repaid ({formatINR(item.repaidAmount)})</span>
                {!isClosed && <span>Total: {formatINR(item.totalAmount)}</span>}
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className={`${isClosed ? 'bg-emerald-500' : colors.bar} h-2.5 rounded-full transition-all duration-300`}
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <div className="flex justify-between gap-2 text-xs font-semibold text-slate-500 mt-0.5">
                {isClosed ? (
                  <span className="flex items-center gap-1.5 text-slate-600">
                    Closed on <strong className="text-slate-800">{formatClosedDate(item.closedOn)}</strong>
                    {item.closureType && item.closureType !== 'Regular' && (
                      <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 rounded px-1.5 py-px">
                        {item.closureType}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                    EMI: <strong className="text-slate-800">{formatINR(item.emiAmount)}</strong> / month
                  </span>
                )}
                <span className="flex items-center gap-1.5 text-slate-600 shrink-0">
                  <span className={`w-1.5 h-1.5 rounded-full ${isClosed ? 'bg-emerald-500' : colors.dot}`}></span>
                  <strong className="text-slate-800">{item.paidMonths}</strong> of {item.totalMonths} paid
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Expense Claims Filtered Data
  const currentExpenseClaimsData = useMemo(() => {
    if (expenseDatePreset === 'THIS_QUARTER') {
      return [
        { category: 'Travel', Settled: 10000, Approved: 8000, Pending: 3000, Rejected: 1000 },
        { category: 'Meal', Settled: 6000, Approved: 3000, Pending: 1500, Rejected: 500 },
        { category: 'Mobile', Settled: 3000, Approved: 1500, Pending: 600, Rejected: 200 },
        { category: 'Broadband', Settled: 2500, Approved: 1000, Pending: 400, Rejected: 0 },
        { category: 'Learning', Settled: 3500, Approved: 2500, Pending: 1200, Rejected: 800 },
        { category: 'Other', Settled: 1500, Approved: 1000, Pending: 800, Rejected: 600 },
      ];
    }
    if (expenseDatePreset === 'LAST_QUARTER') {
      return [
        { category: 'Travel', Settled: 13000, Approved: 2000, Pending: 2500, Rejected: 1000 },
        { category: 'Meal', Settled: 7000, Approved: 1000, Pending: 1200, Rejected: 300 },
        { category: 'Mobile', Settled: 4000, Approved: 0, Pending: 500, Rejected: 100 },
        { category: 'Broadband', Settled: 3000, Approved: 0, Pending: 300, Rejected: 0 },
        { category: 'Learning', Settled: 4500, Approved: 500, Pending: 1000, Rejected: 600 },
        { category: 'Other', Settled: 1500, Approved: 500, Pending: 600, Rejected: 400 },
      ];
    }
    if (expenseDatePreset === 'LAST_YEAR') {
      return EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2024;
    }
    if (expenseDatePreset === 'CUSTOM' && expenseCustomRange.includes('2024')) {
      return EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2024;
    }
    if (expenseDatePreset === 'CUSTOM' && expenseCustomRange.includes('2023')) {
      return EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2023;
    }
    return EXPENSE_CLAIMS_BY_CATEGORY_STATUS_2025;
  }, [expenseDatePreset, expenseCustomRange]);
  // Custom dot for the Gross Salary line — highlights months where an increment was applied
  const renderGrossDot = (props: any) => {
    const { cx, cy, payload, index } = props;
    if (payload?.isIncrement) {
      return (
        <g key={`increment-dot-${index}`}>
          <path d={`M ${cx - 4} ${cy - 9} L ${cx} ${cy - 15} L ${cx + 4} ${cy - 9} Z`} fill="#7c3aed" />
          <circle cx={cx} cy={cy} r={5} fill="#7c3aed" stroke="#fff" strokeWidth={2} />
        </g>
      );
    }
    return <circle key={`dot-${index}`} cx={cx} cy={cy} r={3} fill="#6366F1" stroke="#fff" strokeWidth={1.5} />;
  };

  // Custom tooltip for the Gross vs. Net Pay trend chart
  const renderTrendTooltip = ({ active, payload }: any) => {
    if (!active || !payload || payload.length === 0) return null;
    const data = payload[0].payload;
    return (
      <div className="bg-slate-800 text-white text-xs rounded-xl shadow-xl px-3 py-2.5 space-y-1 font-medium">
        <p className="font-bold text-[11px] mb-1">{data.period}</p>
        <p>Gross Salary: <span className="font-bold">{formatINR(data.gross)}</span></p>
        <p>Net Pay: <span className="font-bold">{formatINR(data.net)}</span></p>
        <p>Deductions: <span className="font-bold">{formatINR(data.totalDeductions)}</span></p>
      </div>
    );
  };

  // ===================================================================
  // Salary Insights — additional HR/CEO/Management widgets (mock/derived data)
  // ===================================================================
  const employeeCTC = employeeData?.ctc || 1200000;

  // 1. Compa-Ratio / Market Benchmark
  const bandMin = Math.round(employeeCTC * 0.75);
  const bandMid = Math.round(employeeCTC * 1.0);
  const bandMax = Math.round(employeeCTC * 1.35);
  const compaRatio = Math.round((employeeCTC / bandMid) * 100);
  const compaPosition = Math.min(100, Math.max(0, ((employeeCTC - bandMin) / (bandMax - bandMin)) * 100));

  // 2. Retention Risk Indicator
  const RETENTION_FACTORS: { label: string; value: string; status: 'low' | 'medium' | 'high' }[] = [
    { label: 'Time since last increment', value: '8 months', status: 'low' },
    { label: 'LOP frequency (last 6 months)', value: '3 months affected', status: 'medium' },
    { label: 'Compa-ratio position', value: compaRatio < 90 ? 'Below midpoint' : 'On/above midpoint', status: compaRatio < 90 ? 'medium' : 'low' },
  ];
  const retentionRiskLevel: 'Low' | 'Medium' | 'High' = RETENTION_FACTORS.some(f => f.status === 'high')
    ? 'High'
    : RETENTION_FACTORS.some(f => f.status === 'medium')
      ? 'Medium'
      : 'Low';
  // Static class maps (Tailwind needs literal class strings, not runtime-interpolated ones)
  const RISK_LEVEL_CLASSES: Record<'Low' | 'Medium' | 'High', { badge: string; icon: string; dot: string }> = {
    Low: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: 'text-emerald-600', dot: 'bg-emerald-500' },
    Medium: { badge: 'bg-amber-50 text-amber-700 border-amber-200', icon: 'text-amber-600', dot: 'bg-amber-500' },
    High: { badge: 'bg-rose-50 text-rose-700 border-rose-200', icon: 'text-rose-600', dot: 'bg-rose-500' },
  };
  const FACTOR_STATUS_CLASSES: Record<'low' | 'medium' | 'high', string> = {
    low: 'bg-emerald-500',
    medium: 'bg-amber-500',
    high: 'bg-rose-500',
  };

  // 3. Total Rewards Summary
  const TOTAL_REWARDS_DATA = [
    { label: 'Fixed Cash (CTC)', value: Math.round(employeeCTC * 0.82), color: '#4f46e5' },
    { label: 'Variable Pay / Bonus', value: Math.round(employeeCTC * 0.08), color: '#f59e0b' },
    { label: 'Retirals (PF + Gratuity)', value: Math.round(employeeCTC * 0.08), color: '#10b981' },
    { label: 'Benefits & Perks', value: Math.round(employeeCTC * 0.02), color: '#0ea5e9' },
  ];
  const totalRewardsValue = TOTAL_REWARDS_DATA.reduce((s, i) => s + i.value, 0);

  // 4. Appraisal & Increment History
  const APPRAISAL_HISTORY = [
    { date: 'Jul 2025', hikePercent: 12, newCtc: employeeCTC, rating: 'Exceeds Expectations' },
    { date: 'Jul 2024', hikePercent: 8, newCtc: Math.round(employeeCTC / 1.12), rating: 'Meets Expectations' },
    { date: 'Jul 2023', hikePercent: 10, newCtc: Math.round(employeeCTC / 1.12 / 1.08), rating: 'Exceeds Expectations' },
  ];

  // 5. Tax Liability & TDS Tracking (enhances the existing Total Tax Liability card)
  const { estimatedAnnualTax, tdsDeductedYtd } = MOCK_TAX_LIABILITY[taxYear] || MOCK_TAX_LIABILITY['2026'];
  const tdsDeductedPercent = estimatedAnnualTax > 0 ? Math.min(100, Math.round((tdsDeductedYtd / estimatedAnnualTax) * 100)) : 0;
  const tdsRemaining = Math.max(0, estimatedAnnualTax - tdsDeductedYtd);

  // 6. Investment Declaration Utilization
  const INVESTMENT_DECLARATION_DATA = [
    { section: '80C', declared: 150000, proofSubmitted: 90000 },
    { section: '80D', declared: 25000, proofSubmitted: 25000 },
    { section: 'HRA', declared: 240000, proofSubmitted: 180000 },
  ];

  // 7. Leave Balance & Encashment Liability
  const LEAVE_BALANCE_DATA = [
    { type: 'Earned Leave (EL)', balance: 12, encashable: true },
    { type: 'Casual Leave (CL)', balance: 4, encashable: false },
    { type: 'Sick Leave (SL)', balance: 6, encashable: false },
  ];
  const perDaySalary = Math.round(employeeCTC / 365);
  const encashmentLiability = LEAVE_BALANCE_DATA.filter(l => l.encashable).reduce((s, l) => s + l.balance * perDaySalary, 0);

  // 8. Statutory Compliance Snapshot
  const currentComplianceSnapshot = useMemo(() => {
    let multiplier = 1;
    if (statutoryDatePreset === 'THIS_QUARTER' || statutoryDatePreset === 'LAST_QUARTER') {
      multiplier = 0.25;
    } else if (statutoryDatePreset === 'LAST_YEAR') {
      multiplier = 0.92;
    } else if (statutoryDatePreset === 'CUSTOM') {
      if (statutoryCustomRange.includes('2024')) multiplier = 0.92;
      else if (statutoryCustomRange.includes('2023')) multiplier = 0.85;
      else multiplier = 1;
    }
    return [
      { label: 'Provident Fund (PF)', applicable: true, ytd: Math.round(employeeCTC * 0.04 * multiplier) },
      { label: 'ESI', applicable: false, ytd: 0 },
      { label: 'Gratuity', applicable: true, ytd: Math.round(employeeCTC * 0.0192 * multiplier) },
      { label: 'NPS', applicable: false, ytd: 0 },
    ];
  }, [statutoryDatePreset, statutoryCustomRange, employeeCTC]);

  // 9. Peer Comparison (Department/Designation)
  const PEER_COMPARISON_DATA = [
    { name: 'You', ctc: employeeCTC },
    { name: `${employeeData?.designation || 'Peer'} Avg`, ctc: Math.round(employeeCTC * 0.92) },
    { name: 'Dept Min', ctc: bandMin },
    { name: 'Dept Max', ctc: bandMax },
  ];
  const peerMaxCtc = Math.max(...PEER_COMPARISON_DATA.map(p => p.ctc), 1);

  const rawCtcValue = Number(employeeData?.ctc || 0);
  const hasAssignedSalary = Boolean(employeeData?.salary_structure_id || rawCtcValue > 0);
  const formatShortJoinDate = (val?: string | null) => {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    const dd = String(d.getDate()).padStart(2, '0');
    const mon = d.toLocaleString('en-GB', { month: 'short' });
    return `${dd}/${mon}/${d.getFullYear()}`;
  };
  const formatShortMonthYear = (val?: string | null) => {
    if (!val) return '-';
    const str = String(val).trim();
    const d = new Date(str);
    if (!isNaN(d.getTime()) && /^\d{4}-\d{2}/.test(str)) {
      return `${d.toLocaleString('en-GB', { month: 'short' })} ${d.getFullYear()}`;
    }
    const parts = str.split(/\s+/);
    if (parts.length === 2) return `${parts[0].slice(0, 3)} ${parts[1]}`;
    return str;
  };
  const employeeInitials = (() => {
    const parts = String(employeeData?.name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'E';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  })();
  const monthlyNetDisplay = hasAssignedSalary && salary
    ? Math.max(0, Math.round(salary.monthlyGross - salary.employeeDeductions.reduce((sum: number, d: any) => sum + (d.monthly || 0), 0)))
    : hasAssignedSalary
    ? Math.round(rawCtcValue / 12)
    : 0;

  return (
    <>
    <div className="min-h-full bg-[#F2F4F7] flex flex-col animate-in fade-in duration-200">
      {/* Staging Breadcrumb Bar */}
      <div className="bg-white border-b border-[#EAECF0] px-6 py-3 flex items-center gap-2 text-[13px] text-[#667085]">
        <button
          type="button"
          onClick={onBack}
          className="hover:text-[#3538CD] transition-colors cursor-pointer flex items-center"
          title="Employees Compensation"
        >
          <Home size={15} />
        </button>
        <span className="text-[#D0D5DD]">&gt;</span>
        <button
          type="button"
          onClick={onBack}
          className="hover:text-[#3538CD] transition-colors cursor-pointer font-medium"
        >
          Employees Compensation
        </button>
        <span className="text-[#D0D5DD]">&gt;</span>
        <span className="text-[#444CE7] font-medium truncate">
          {employeeData?.name || 'Employee Profile'}
        </span>
      </div>

      <div className="p-6 space-y-5 max-w-[1600px] mx-auto w-full">
        {/* 1. Staging Top Employee Header Card */}
        <div className="bg-white rounded-xl border border-[#EAECF0] p-5 shadow-2xs flex flex-col lg:flex-row lg:items-start gap-5">
          {/* Initials Circle */}
          <div className="w-16 h-16 rounded-full bg-[#8098F9] text-white flex items-center justify-center font-semibold text-xl shrink-0">
            {employeeData?.avatar_url ? (
              <img src={employeeData.avatar_url} alt={employeeData?.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              employeeInitials
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-2">
                <h1 className="text-[19px] font-semibold text-[#101828]">
                  {employeeData?.name || 'Loading...'}
                </h1>
                <span className="text-[15px] text-[#667085] font-normal">
                  ({employeeData?.eid || '---'})
                </span>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={!hasAssignedSalary}
                  onClick={() => hasAssignedSalary && setShowAnnexureModal(true)}
                  className={`px-3.5 py-2 rounded-lg text-[13px] font-medium flex items-center gap-2 border transition-colors ${
                    hasAssignedSalary
                      ? 'bg-white border-[#8098F9] text-[#3538CD] hover:bg-[#F5F8FF] cursor-pointer'
                      : 'bg-white border-[#EAECF0] text-[#98A2B3] cursor-not-allowed opacity-60'
                  }`}
                >
                  <FileText size={15} />
                  <span>View Salary Annexure</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEdit?.(employeeId)}
                  className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
                >
                  <Pencil size={15} />
                  <span>Edit Payroll Profile</span>
                </button>
              </div>
            </div>

            {/* 7 Metadata Columns */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-5 mt-4 pt-1">
              <div>
                <div className="text-[12px] text-[#667085]">Department</div>
                <div className="text-[13.5px] font-medium text-[#101828] mt-1">{employeeData?.department || '-'}</div>
              </div>
              <div>
                <div className="text-[12px] text-[#667085]">Date of Joining</div>
                <div className="text-[13.5px] font-medium text-[#101828] mt-1">{formatShortJoinDate(employeeData?.join_date)}</div>
              </div>
              <div>
                <div className="text-[12px] text-[#667085]">Current CTC</div>
                <div className="text-[13.5px] font-medium text-[#101828] mt-1 tabular-nums">
                  {hasAssignedSalary ? formatINR(rawCtcValue) : '-'}
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[#667085]">Monthly Net</div>
                <div className="text-[13.5px] font-medium text-[#101828] mt-1 tabular-nums">
                  {hasAssignedSalary ? formatINR(monthlyNetDisplay) : '-'}
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[#667085]">Effective From</div>
                <div className="text-[13.5px] font-medium text-[#101828] mt-1">
                  {hasAssignedSalary ? formatShortMonthYear(employeeData?.effective_date) : '-'}
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[#667085]">Arrears Payout Month</div>
                <div className="text-[13.5px] font-medium text-[#101828] mt-1">
                  {hasAssignedSalary ? formatShortMonthYear(arrearsPayoutMonth || employeeData?.effective_date) : '-'}
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[#667085]">Appraisal Month</div>
                <div className="text-[13.5px] font-medium text-[#101828] mt-1">
                  {appraisalMonth || '-'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Staging 3-Tab Pill Navigation Strip */}
        <div className="bg-white rounded-xl border border-[#EAECF0] px-3 py-2 flex items-center gap-2 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('PROFILE')}
            className={`px-4 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
              activeTab === 'PROFILE'
                ? 'bg-[#EEF4FF] text-[#3538CD] font-semibold'
                : 'text-[#475467] hover:text-[#101828] hover:bg-[#F9FAFB] font-medium'
            }`}
          >
            Salary Profile
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('HISTORY')}
            className={`px-4 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
              activeTab === 'HISTORY'
                ? 'bg-[#EEF4FF] text-[#3538CD] font-semibold'
                : 'text-[#475467] hover:text-[#101828] hover:bg-[#F9FAFB] font-medium'
            }`}
          >
            Salary History
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('INSIGHTS')}
            className={`px-4 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
              activeTab === 'INSIGHTS'
                ? 'bg-[#EEF4FF] text-[#3538CD] font-semibold'
                : 'text-[#475467] hover:text-[#101828] hover:bg-[#F9FAFB] font-medium'
            }`}
          >
            Salary Insights
          </button>
        </div>

        <div className="space-y-5">

          {activeTab === 'INSIGHTS' ? (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* 1. Gross vs. Net Pay Trend (Full Width Staging Card) */}
              <div className="bg-white p-6 rounded-xl border border-[#EAECF0] shadow-2xs w-full">
                <div className="flex flex-wrap justify-between items-center gap-3 mb-3">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-[15px] font-semibold text-[#101828]">Gross vs. Net Pay Trend</h3>
                    <span title="Monthly comparison of Gross Salary and Net Pay">
                      <Info size={14} className="text-[#98A2B3]" />
                    </span>
                  </div>
                  <DateRangePickerDropdown
                    selectedPreset={grossDatePreset}
                    customRange={grossCustomRange}
                    isOpen={grossDateDropdownOpen}
                    onToggle={() => setGrossDateDropdownOpen((prev) => !prev)}
                    onSelectPreset={(id) => {
                      setGrossDatePreset(id);
                      setGrossDateDropdownOpen(false);
                    }}
                    onApplyCustom={(val) => {
                      setGrossCustomRange(val);
                      setGrossDatePreset('CUSTOM');
                      setGrossDateDropdownOpen(false);
                    }}
                    dropdownRef={grossDropdownRef}
                    label={getDateRangeLabel(grossDatePreset, grossCustomRange)}
                  />
                </div>
                <div className="flex justify-end items-center gap-5 mb-4 text-[12px] font-medium text-[#475467]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#8098F9]"></span> Gross Salary
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#47CD89]"></span> Net Pay
                  </span>
                </div>
                <div className="h-64 w-full">
                  {graphData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={graphData} margin={{ top: 10, right: 12, left: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAECF0" />
                        <XAxis dataKey="monthLabel" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#667085' }} dy={8} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#667085' }} tickFormatter={(v) => Number(v).toLocaleString('en-IN')} />
                        <RechartsTooltip
                          cursor={{ fill: '#F9FAFB' }}
                          content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                              const gross = payload.find((p: any) => p.dataKey === 'gross')?.value || 0;
                              const net = payload.find((p: any) => p.dataKey === 'net')?.value || 0;
                              return (
                                <div className="bg-white p-3 border border-[#EAECF0] rounded-lg shadow-lg text-xs min-w-[160px]">
                                  <p className="font-semibold text-[#101828] mb-2 border-b border-[#EAECF0] pb-1.5">{label}</p>
                                  <div className="space-y-1">
                                    <div className="flex justify-between items-center text-[#3538CD]">
                                      <span>Gross Salary:</span>
                                      <span className="font-semibold">{formatINR(gross as number)}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-[#17B26A]">
                                      <span>Net Pay:</span>
                                      <span className="font-semibold">{formatINR(net as number)}</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar dataKey="gross" fill="#8098F9" radius={[4, 4, 0, 0]} maxBarSize={28} />
                        <Bar dataKey="net" fill="#47CD89" radius={[4, 4, 0, 0]} maxBarSize={28} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#667085] text-sm">
                      No salary data available for selected range
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Salary Revision History */}
              <div className="bg-white p-6 rounded-xl border border-[#EAECF0] shadow-2xs w-full">
                <div className="flex flex-wrap justify-between items-center gap-3 mb-3">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-[15px] font-semibold text-[#101828]">Salary Revision History</h3>
                    <span title="Monthly CTC revision milestones">
                      <Info size={14} className="text-[#98A2B3]" />
                    </span>
                  </div>
                  <DateRangePickerDropdown
                    selectedPreset={salaryTrendDatePreset}
                    customRange={salaryTrendCustomRange}
                    isOpen={salaryTrendDateDropdownOpen}
                    onToggle={() => setSalaryTrendDateDropdownOpen((prev) => !prev)}
                    onSelectPreset={(id) => {
                      setSalaryTrendDatePreset(id);
                      setSalaryTrendDateDropdownOpen(false);
                    }}
                    onApplyCustom={(val) => {
                      setSalaryTrendCustomRange(val);
                      setSalaryTrendDatePreset('CUSTOM');
                      setSalaryTrendDateDropdownOpen(false);
                    }}
                    dropdownRef={salaryTrendDropdownRef}
                    label={getRevisionRangeLabel(salaryTrendDatePreset, salaryTrendCustomRange)}
                    presets={REVISION_DATE_PRESETS}
                    isYearOnly={true}
                  />
                </div>
                <div className="flex justify-end items-center gap-5 mb-4 text-[12px] font-medium text-[#475467]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#8098F9]"></span> Monthly CTC
                  </span>
                  <span className="text-[#444CE7]">↑ Increment</span>
                  <span className="text-[#F04438]">↓ Decrement</span>
                </div>
                <div className="h-64 w-full">
                  {salaryTrendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={salaryTrendData} margin={{ top: 24, right: 20, left: 10, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAECF0" />
                        <XAxis dataKey="monthLabel" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#667085' }} dy={8} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#667085' }} allowDecimals={false} domain={[0, 'auto']} tickFormatter={(v) => Number(v).toLocaleString('en-IN')} />
                        <RechartsTooltip
                          cursor={{ fill: '#F9FAFB' }}
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const row = payload[0].payload;
                              return (
                                <div className="bg-white p-3 border border-[#EAECF0] rounded-lg shadow-lg text-xs min-w-[220px]">
                                  <p className="font-semibold text-[#101828] mb-2 border-b border-[#EAECF0] pb-1.5">{row.period}</p>
                                  <div className="flex justify-between items-center gap-4 text-[#475467]">
                                    <span>Previous Monthly CTC:</span>
                                    <span className="font-medium">{formatINR(row.prevGross)}</span>
                                  </div>
                                  <div className="flex justify-between items-center gap-4 text-[#3538CD] pt-1">
                                    <span>Revised Monthly CTC:</span>
                                    <span className="font-semibold">{formatINR(row.gross)}</span>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar dataKey="gross" barSize={32} radius={[4, 4, 0, 0]} fill="#8098F9" />
                        <Line type="monotone" dataKey="gross" stroke="#444CE7" strokeWidth={2} dot={{ r: 3, fill: '#444CE7' }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#667085] text-sm">
                      No salary revisions in this period
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom 2-Column Staging Charts: Salary Breakdown + Loss of Pay (LOP) Trend */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* 3. Salary Breakdown */}
                <div className="bg-white p-6 rounded-xl border border-[#EAECF0] shadow-2xs flex flex-col">
                  <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                    <h3 className="text-[15px] font-semibold text-[#101828]">Salary Breakdown</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] text-[#667085]">Effective Month:</span>
                      <select
                        value={breakdownYear}
                        onChange={(e) => setBreakdownYear(e.target.value)}
                        className="bg-white border border-[#EAECF0] text-[#344054] text-[12px] font-medium rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#444CE7] cursor-pointer"
                      >
                        {MOCK_HISTORY_ROWS.slice(0, 10).map((row) => (
                          <option key={row.id} value={row.period}>
                            {row.period}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setBreakdownChartType(prev => prev === 'donut' ? 'bar' : 'donut')}
                        className="px-3 py-1.5 bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] text-[#344054] rounded-lg text-[12px] font-medium transition-colors cursor-pointer"
                      >
                        Change chart type
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col items-center justify-center relative min-h-[240px]">
                    {breakdownChartType === 'donut' ? (
                      <>
                        <ResponsiveContainer width="100%" height={230}>
                          <RechartsPieChart>
                            <Pie
                              data={currentBreakdownData}
                              cx="50%"
                              cy="50%"
                              innerRadius={62}
                              outerRadius={92}
                              paddingAngle={3}
                              dataKey="value"
                              stroke="none"
                            >
                              {currentBreakdownData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                              ))}
                            </Pie>
                            <RechartsTooltip
                              formatter={(value: any) => formatINR(value)}
                              contentStyle={{ borderRadius: '8px', border: '1px solid #EAECF0', fontSize: '12px' }}
                            />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                        <div className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2 mt-2 text-[12px] font-medium text-[#475467]">
                          {currentBreakdownData.map((entry, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.fill }}></span>
                              {entry.name}
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <ResponsiveContainer width="100%" height={250}>
                        <ComposedChart data={currentBreakdownData} margin={{ top: 10, right: 16, left: 10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAECF0" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#667085' }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#667085' }} tickFormatter={(v) => Number(v).toLocaleString('en-IN')} />
                          <RechartsTooltip formatter={(value: any) => formatINR(value)} />
                          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={44}>
                            {currentBreakdownData.map((entry, index) => (
                              <Cell key={`bar-cell-${index}`} fill={entry.fill} />
                            ))}
                          </Bar>
                        </ComposedChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* 4. Loss of Pay (LOP) Trend */}
                <div className="bg-white p-6 rounded-xl border border-[#EAECF0] shadow-2xs flex flex-col">
                  <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-[15px] font-semibold text-[#101828]">Loss of Pay (LOP) Trend</h3>
                      <span title="Monthly Loss of Pay impact">
                        <Info size={14} className="text-[#98A2B3]" />
                      </span>
                    </div>
                    <DateRangePickerDropdown
                      selectedPreset={lopDatePreset}
                      customRange={lopCustomRange}
                      isOpen={lopDateDropdownOpen}
                      onToggle={() => setLopDateDropdownOpen((prev) => !prev)}
                      onSelectPreset={(id) => {
                        setLopDatePreset(id);
                        setLopDateDropdownOpen(false);
                      }}
                      onApplyCustom={(val) => {
                        setLopCustomRange(val);
                        setLopDatePreset('CUSTOM');
                        setLopDateDropdownOpen(false);
                      }}
                      dropdownRef={lopDropdownRef}
                      label={getDateRangeLabel(lopDatePreset, lopCustomRange)}
                    />
                  </div>
                  <div className="flex-1 w-full min-h-[240px]">
                    <ResponsiveContainer width="100%" height={240}>
                      <ComposedChart data={currentLopData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAECF0" />
                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#667085' }} dy={8} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#667085' }} allowDecimals={false} />
                        <RechartsTooltip content={<LopCustomTooltip />} cursor={{ fill: '#FEF3F2', opacity: 0.4 }} />
                        <Line
                          type="monotone"
                          dataKey="lop"
                          stroke="#F04438"
                          strokeWidth={2.5}
                          dot={{ r: 3.5, fill: '#fff', stroke: '#F04438', strokeWidth: 2 }}
                          activeDot={{ r: 5.5, fill: '#F04438', stroke: '#fff', strokeWidth: 2 }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'HISTORY' ? (
            <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden animate-in fade-in duration-200">
              {/* Header Bar */}
              <div className="px-6 py-4 border-b border-[#EAECF0] flex items-center gap-2.5">
                <h3 className="text-[15px] font-semibold text-[#101828]">Salary History</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[11.5px] font-medium">
                  {effectiveHistoryRows.length === 0
                    ? '0 Payslips'
                    : `${(currentPage - 1) * historyPerPage + 1} - ${Math.min(currentPage * historyPerPage, effectiveHistoryRows.length)} of ${effectiveHistoryRows.length} Payslips`}
                </span>
              </div>

              {effectiveHistoryRows.length === 0 ? (
                <div className="py-16 px-6 flex flex-col items-center justify-center text-center">
                  <div className="w-12 h-12 rounded-full bg-[#EEF4FF] text-[#3538CD] flex items-center justify-center mb-3">
                    <Receipt size={22} />
                  </div>
                  <h4 className="text-[15px] font-semibold text-[#101828]">No Payslips Found</h4>
                  <p className="text-[13px] text-[#667085] mt-1">No salary disbursements have been recorded yet.</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[13px]">
                      <thead className="bg-[#F9FAFB] border-b border-[#EAECF0] text-[12px] font-medium text-[#475467]">
                        <tr>
                          <th className="px-5 py-3 w-14">No.</th>
                          <th className="px-5 py-3">
                            <button type="button" onClick={() => toggleHistorySort('period')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                              Payroll Month <ArrowUpDown size={12} className="text-[#98A2B3]" />
                            </button>
                          </th>
                          <th className="px-5 py-3">
                            <button type="button" onClick={() => toggleHistorySort('gross')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                              Gross Salary <ArrowUpDown size={12} className="text-[#98A2B3]" />
                            </button>
                          </th>
                          <th className="px-5 py-3">
                            <button type="button" onClick={() => toggleHistorySort('deductions')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                              Deductions <ArrowUpDown size={12} className="text-[#98A2B3]" />
                            </button>
                          </th>
                          <th className="px-5 py-3">
                            <button type="button" onClick={() => toggleHistorySort('net')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                              Net Pay <ArrowUpDown size={12} className="text-[#98A2B3]" />
                            </button>
                          </th>
                          <th className="px-5 py-3">
                            <button type="button" onClick={() => toggleHistorySort('status')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                              Status <ArrowUpDown size={12} className="text-[#98A2B3]" />
                            </button>
                          </th>
                          <th className="px-5 py-3">
                            <button type="button" onClick={() => toggleHistorySort('date')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                              Disbursed On <ArrowUpDown size={12} className="text-[#98A2B3]" />
                            </button>
                          </th>
                          <th className="px-5 py-3">Bank Account</th>
                          <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAECF0]">
                        {paginatedRows.map((row, index) => {
                          const totalDeduct = row.deductions.pf + row.deductions.tds + row.deductions.others;
                          const isPaid = row.status === 'Disbursed';
                          const rowNumber = (currentPage - 1) * historyPerPage + index + 1;
                          return (
                            <tr key={row.id} className="hover:bg-[#F9FAFB] transition-colors">
                              <td className="px-5 py-3.5 text-[#475467] tabular-nums">{rowNumber}</td>
                              <td className="px-5 py-3.5 font-medium text-[#101828]">{row.period}</td>
                              <td className="px-5 py-3.5 text-[#101828] tabular-nums">{formatINR(row.gross)}</td>
                              <td className="px-5 py-3.5 text-[#F04438] font-medium tabular-nums">{formatINR(totalDeduct)}</td>
                              <td className="px-5 py-3.5 text-[#101828] font-medium tabular-nums">{formatINR(row.net)}</td>
                              <td className="px-5 py-3.5">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border ${
                                  isPaid
                                    ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
                                    : 'bg-[#F9FAFB] text-[#344054] border-[#EAECF0]'
                                }`}>
                                  {isPaid ? 'Paid' : 'Draft'}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-[#475467]">{row.date || '-'}</td>
                              <td className="px-5 py-3.5 text-[#475467]">{row.bankAcc || '-'}</td>
                              <td className="px-5 py-3.5 text-right">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={!isPaid}
                                    onClick={() => isPaid && handleDownload(row)}
                                    title="Download Payslip"
                                    className={`p-1 rounded transition-colors ${isPaid ? 'text-[#475467] hover:text-[#3538CD] cursor-pointer' : 'text-[#D0D5DD] cursor-not-allowed'}`}
                                  >
                                    <Download size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setShowAnnexureModal(true)}
                                    title="View Salary Breakup"
                                    className="p-1 text-[#475467] hover:text-[#3538CD] rounded transition-colors cursor-pointer"
                                  >
                                    <FileText size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => { setSelectedRow(row); setActiveAction('VIEW'); }}
                                    title="View Payslip"
                                    className="p-1 text-[#475467] hover:text-[#3538CD] rounded transition-colors cursor-pointer"
                                  >
                                    <Eye size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Footer */}
                  <div className="px-6 py-3.5 bg-white border-t border-[#EAECF0] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[12.5px] text-[#475467]">
                      <span>Records Per Page</span>
                      <select
                        value={historyPerPage}
                        onChange={(e) => { setHistoryPerPage(Number(e.target.value)); setCurrentPage(1); }}
                        className="border border-[#D0D5DD] rounded-lg px-2 py-1 text-[12.5px] text-[#101828] bg-white focus:outline-none"
                      >
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-1.5 bg-white border border-[#D0D5DD] rounded-lg text-[12.5px] font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-45 flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft size={14} /> Previous
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                        <button
                          key={pg}
                          type="button"
                          onClick={() => setCurrentPage(pg)}
                          className={`w-8 h-8 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer ${
                            currentPage === pg
                              ? 'bg-[#444CE7] text-white'
                              : 'bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB]'
                          }`}
                        >
                          {pg}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1.5 bg-white border border-[#D0D5DD] rounded-lg text-[12.5px] font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-45 flex items-center gap-1 cursor-pointer"
                      >
                        Next <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : activeTab === 'PROFILE' ? (
            /* Staging Salary Profile Tab: 3 Stacked White Bordered Cards */
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Card 1: Employee Profile Information */}
              <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EAECF0]">
                  <h3 className="text-[15px] font-semibold text-[#101828]">Employee Profile Information</h3>
                </div>
                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-5">
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">Full Name</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.name || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">Designation</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.designation || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">Department</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.department || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">Employee Status</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.status || 'Confirmed'}</div>
                  </div>
                </div>
              </div>

              {/* Card 2: Bank & Payment Details */}
              <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EAECF0]">
                  <h3 className="text-[15px] font-semibold text-[#101828]">Bank & Payment Details</h3>
                </div>
                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-5">
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">Salary Pay Mode</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">
                      {employeeData?.salary_pay_mode === 'Online Transfer' ? 'Online' : (employeeData?.salary_pay_mode || '-')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">Account Number</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.bank_account_no || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">IFSC Code</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.bank_ifsc || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">Bank Name</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.bank_name || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">Branch</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.bank_branch || '-'}</div>
                  </div>
                </div>
              </div>

              {/* Card 3: Statutory & Tax Compliance */}
              <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EAECF0]">
                  <h3 className="text-[15px] font-semibold text-[#101828]">Statutory & Tax Compliance</h3>
                </div>
                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-5">
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">PAN Number</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.pan_no || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">Aadhaar Number</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.aadhaar_no || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">PF Number</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{pfNumber || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">UAN (Provident Fund)</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{employeeData?.uan_no || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">ESI Number</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{esiNumber || '-'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">TAX Regime (Current FY)</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">
                      {(employeeData?.tax_regime || 'New Regime').replace(/\s*\(\d{4}\)/, '')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#667085] mb-1">PRAN Number</div>
                    <div className="text-[13.5px] font-medium text-[#101828]">{pranNumber || '-'}</div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* --- OVERLAY SCREENS --- */}
      {/* Staging Salary Structure Annexure Modal */}
      {showAnnexureModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150"
          onClick={() => setShowAnnexureModal(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl border border-[#EAECF0] w-full max-w-[560px] overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 flex justify-between items-center bg-white">
              <h3 className="text-[18px] font-semibold text-[#101828]">Salary Structure Annexure</h3>
              <button
                type="button"
                onClick={() => setShowAnnexureModal(false)}
                className="p-1 text-[#667085] hover:text-[#101828] rounded-lg transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Body Table */}
            <div className="px-6 pb-6 overflow-y-auto">
              <table className="w-full text-[13px] border-collapse">
                <thead>
                  <tr className="border-b border-[#EAECF0] text-[#667085]">
                    <th className="py-2.5 text-left font-medium">Components</th>
                    <th className="py-2.5 text-right font-medium w-28">Monthly</th>
                    <th className="py-2.5 text-right font-medium w-32">Annual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  <tr>
                    <td colSpan={3} className="pt-3 pb-1.5 text-[12.5px] font-medium italic text-[#101828]">Earnings</td>
                  </tr>
                  {(salary?.earnings || []).map((e: any) => (
                    <tr key={e.name}>
                      <td className="py-2.5 text-[#344054]">{e.name}</td>
                      <td className="py-2.5 text-right text-[#101828] tabular-nums">{formatINR(Math.round(e.monthly))}</td>
                      <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">{formatINR(Math.round(e.annual))}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-[#EAECF0]">
                    <td className="py-3 font-semibold text-[#101828]">Total Gross</td>
                    <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">{formatINR(Math.round(salary?.monthlyGross || 0))}</td>
                    <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">{formatINR(Math.round(salary?.annualGross || 0))}</td>
                  </tr>

                  {(salary?.employeeDeductions || []).length > 0 && (
                    <>
                      <tr className="border-t border-[#EAECF0]">
                        <td colSpan={3} className="pt-3 pb-1.5 text-[12.5px] font-medium italic text-[#101828]">Deductions (Employee Share)</td>
                      </tr>
                      {salary.employeeDeductions.map((d: any) => (
                        <tr key={d.name}>
                          <td className="py-2.5 text-[#344054]">{d.name}</td>
                          <td className="py-2.5 text-right text-[#101828] tabular-nums">{formatINR(Math.round(d.monthly))}</td>
                          <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">{formatINR(Math.round(d.annual))}</td>
                        </tr>
                      ))}
                      <tr className="border-t border-[#EAECF0]">
                        <td className="py-3 font-semibold text-[#F04438]">Total Employee Deductions</td>
                        <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">
                          {formatINR(Math.round(salary.employeeDeductions.reduce((s: number, d: any) => s + d.monthly, 0)))}
                        </td>
                        <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">
                          {formatINR(Math.round(salary.employeeDeductions.reduce((s: number, d: any) => s + d.annual, 0)))}
                        </td>
                      </tr>
                    </>
                  )}

                  {(salary?.employerContributions || []).length > 0 && (
                    <>
                      <tr className="border-t border-[#EAECF0]">
                        <td colSpan={3} className="pt-3 pb-1.5 text-[12.5px] font-medium italic text-[#101828]">Employer Contributions</td>
                      </tr>
                      {salary.employerContributions.map((c: any) => (
                        <tr key={c.name}>
                          <td className="py-2.5 text-[#344054]">{c.name}</td>
                          <td className="py-2.5 text-right text-[#101828] tabular-nums">{formatINR(Math.round(c.monthly))}</td>
                          <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">{formatINR(Math.round(c.annual))}</td>
                        </tr>
                      ))}
                      <tr className="border-t border-[#EAECF0]">
                        <td className="py-3 font-semibold text-[#F04438]">Total Employer Deductions</td>
                        <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">
                          {formatINR(Math.round(salary.employerContributions.reduce((s: number, c: any) => s + c.monthly, 0)))}
                        </td>
                        <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">
                          {formatINR(Math.round(salary.employerContributions.reduce((s: number, c: any) => s + c.annual, 0)))}
                        </td>
                      </tr>
                    </>
                  )}

                  {/* Bottom Totals */}
                  <tr className="border-t border-[#EAECF0]">
                    <td className="py-3 font-semibold text-[#101828]">Total CTC</td>
                    <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">{formatINR(Math.round(rawCtcValue / 12))}</td>
                    <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">{formatINR(rawCtcValue)}</td>
                  </tr>
                  <tr className="border-t border-[#EAECF0]">
                    <td className="py-3 font-semibold text-[#17B26A]">Net Pay (Before Tax)</td>
                    <td className="py-3 text-right font-semibold text-[#17B26A] tabular-nums">{formatINR(monthlyNetDisplay)}</td>
                    <td className="py-3 text-right font-semibold text-[#17B26A] tabular-nums">{formatINR(monthlyNetDisplay * 12)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Download Modal */}
      {isBulkDownloadOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 text-purple-600 rounded-lg"><FileArchive size={20} /></div>
                <div>
                  <h3 className="font-bold text-slate-800">Bulk Download Payslips</h3>
                  <p className="text-xs text-slate-500 uppercase font-black tracking-tighter">Priya Sharma (TF00912)</p>
                </div>
              </div>
              <button onClick={closeBulkDownload} className="p-1.5 hover:bg-slate-200 rounded-full text-slate-400 transition-colors"><X size={20} /></button>
            </div>

            {/* Body Content based on Step */}
            <div className="p-8">
              {bulkDownloadStep === 'OPTIONS' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Select Range</label>
                    <div className="space-y-2">
                      <label className="flex items-center gap-3 p-3 border border-purple-100 bg-purple-50/30 rounded-xl cursor-pointer hover:bg-purple-50 transition-colors group">
                        <input type="radio" name="range" defaultChecked className="w-4 h-4 text-purple-600 focus:ring-purple-500" />
                        <div className="flex-1">
                          <p className="text-sm font-bold text-slate-700">Current FY (2025-26)</p>
                          <p className="text-xs text-slate-400">8 Payslips available</p>
                        </div>
                      </label>
                      <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors group">
                        <input type="radio" name="range" className="w-4 h-4 text-purple-600 focus:ring-purple-500" />
                        <div className="flex-1">
                          <p className="text-sm font-bold text-slate-700">Previous FY (2024-25)</p>
                          <p className="text-xs text-slate-400">12 Payslips available</p>
                        </div>
                      </label>
                      <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors group">
                        <input type="radio" name="range" className="w-4 h-4 text-purple-600 focus:ring-purple-500" />
                        <div className="flex-1">
                          <p className="text-sm font-bold text-slate-700">All Time History</p>
                          <p className="text-xs text-slate-400">35 Payslips total</p>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Export Format</label>
                    <div className="flex gap-3">
                      <button className="flex-1 py-3 bg-white border-2 border-purple-600 text-purple-700 rounded-xl text-xs font-bold flex flex-col items-center gap-1 shadow-sm">
                        <Download size={16} /> Bundled ZIP
                      </button>
                      <button className="flex-1 py-3 bg-white border border-slate-200 text-slate-500 rounded-xl text-xs font-bold flex flex-col items-center gap-1 hover:bg-slate-50 transition-colors">
                        <FileText size={16} /> Combined PDF
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={handleBulkDownloadStart}
                    className="w-full mt-2 py-3 bg-purple-600 text-white rounded-xl font-bold text-sm hover:bg-purple-700 transition-all shadow-xl shadow-purple-100 flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={18} /> Start Bundling Files
                  </button>
                </div>
              )}

              {bulkDownloadStep === 'PROGRESS' && (
                <div className="flex flex-col items-center justify-center py-6 animate-in fade-in">
                  <div className="relative mb-6">
                    <div className="w-24 h-24 rounded-full border-4 border-slate-100 border-t-purple-600 animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center font-bold text-purple-600">
                      {progress}%
                    </div>
                  </div>
                  <h4 className="text-lg font-bold text-slate-800">Generating Archive...</h4>
                  <p className="text-sm text-slate-500 mt-1 text-center">We are bundling all payslips with verified digital signatures and tax stamps.</p>

                  <div className="w-full mt-10 bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-600 transition-all duration-300" style={{ width: `${progress}%` }}></div>
                  </div>
                  <p className="mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Applying encryption to PDFs...</p>
                </div>
              )}

              {bulkDownloadStep === 'COMPLETE' && (
                <div className="flex flex-col items-center justify-center py-6 animate-in zoom-in-95 duration-300">
                  <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-6 border-4 border-emerald-100 ring-8 ring-emerald-50/50">
                    <Check size={40} strokeWidth={3} />
                  </div>
                  <h4 className="text-xl font-black text-slate-800">Archive Ready!</h4>
                  <p className="text-sm text-slate-500 mt-2 text-center">Your bulk payslip package has been generated successfully.</p>

                  <div className="w-full mt-8 p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-4">
                    <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-sm"><FileArchive className="text-purple-600" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">Payslips_Priya_Sharma.zip</p>
                      <p className="text-xs text-slate-400">Total Size: 4.2 MB</p>
                    </div>
                    <button
                      className="p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                      onClick={closeBulkDownload}
                    >
                      <Download size={20} />
                    </button>
                  </div>

                  <button
                    onClick={closeBulkDownload}
                    className="mt-8 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Individual Download Progress Overlay */}
      {isDownloading && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white p-8 rounded-2xl shadow-2xl flex flex-col items-center text-center max-w-sm">
            <div className="relative mb-6">
              <div className="w-16 h-16 rounded-full border-4 border-slate-100 border-t-purple-600 animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center"><Download size={24} className="text-purple-600" /></div>
            </div>
            <h3 className="text-lg font-bold text-slate-800">Generating PDF...</h3>
            <p className="text-sm text-slate-500 mt-1">Preparing high-resolution payslip with verified statutory stamps.</p>
          </div>
        </div>
      )}

      {/* View Payslip Modal */}
      {selectedRow && activeAction === 'VIEW' && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-lg border border-slate-200 shadow-sm text-indigo-600"><FileText size={20} /></div>
                <div>
                  <h3 className="font-bold text-slate-800">Payslip: {selectedRow.period}</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Employee: Priya Sharma (TF00912)</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => { setSelectedRow(null); setActiveAction(null); }} className="p-2 text-slate-400 hover:text-rose-600 bg-white rounded-full transition-colors border border-slate-200"><X size={20} /></button>
              </div>
            </div>

            {/* Payslip Content */}
            <div className="flex-1 overflow-y-auto p-12 bg-slate-100/50">
              <div className="max-w-3xl mx-auto bg-white shadow-sm border border-slate-200 p-10 flex flex-col min-h-[800px]" style={{ fontFamily: 'Times New Roman, serif' }}>
                <div className="flex justify-between items-start border-b-2 border-slate-800 pb-6 mb-8">
                  <div className="h-16 w-16 bg-slate-800 rounded flex items-center justify-center text-white font-black text-2xl shadow-md italic">C</div>
                  <div className="text-right">
                    <h1 className="text-2xl font-bold uppercase tracking-tight text-slate-800">CollabCRM Systems</h1>
                    <p className="text-sm text-slate-500 mt-1">123, Tech Plaza, Bangalore - 560001</p>
                  </div>
                </div>

                <div className="text-center mb-8">
                  <h2 className="text-xl font-bold underline underline-offset-4 decoration-1">PAYSLIP FOR THE MONTH OF {selectedRow.period.toUpperCase()}</h2>
                </div>

                <div className="grid grid-cols-2 gap-x-12 gap-y-4 mb-8 text-sm">
                  <div className="flex justify-between border-b border-slate-100 pb-1"><span className="font-bold text-slate-600">Employee Name</span><span>: Priya Sharma</span></div>
                  <div className="flex justify-between border-b border-slate-100 pb-1"><span className="font-bold text-slate-600">Employee ID</span><span>: TF00912</span></div>
                  <div className="flex justify-between border-b border-slate-100 pb-1"><span className="font-bold text-slate-600">Designation</span><span>: Senior Engineer</span></div>
                  <div className="flex justify-between border-b border-slate-100 pb-1"><span className="font-bold text-slate-600">Department</span><span>: Engineering</span></div>
                  <div className="flex justify-between border-b border-slate-100 pb-1"><span className="font-bold text-slate-600">Bank A/c No.</span><span>: {selectedRow.bankAcc}</span></div>
                  <div className="flex justify-between border-b border-slate-100 pb-1"><span className="font-bold text-slate-600">PAN Number</span><span>: ABCDE1234F</span></div>
                </div>

                <div className="flex-1">
                  <table className="w-full border-collapse border border-slate-300 text-sm">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="border border-slate-300 p-2 text-left">EARNINGS</th>
                        <th className="border border-slate-300 p-2 text-right">AMOUNT</th>
                        <th className="border border-slate-300 p-2 text-left">DEDUCTIONS</th>
                        <th className="border border-slate-300 p-2 text-right">AMOUNT</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-slate-300 p-2">Basic Salary</td>
                        <td className="border border-slate-300 p-2 text-right">{formatINR(selectedRow.gross * 0.5)}</td>
                        <td className="border border-slate-300 p-2">Provident Fund</td>
                        <td className="border border-slate-300 p-2 text-right">{formatINR(selectedRow.deductions.pf)}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-2">House Rent Allowance</td>
                        <td className="border border-slate-300 p-2 text-right">{formatINR(selectedRow.gross * 0.25)}</td>
                        <td className="border border-slate-300 p-2">Professional Tax</td>
                        <td className="border border-slate-300 p-2 text-right">{formatINR(selectedRow.deductions.others)}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-2">Special Allowance</td>
                        <td className="border border-slate-300 p-2 text-right">{formatINR(selectedRow.gross * 0.25)}</td>
                        <td className="border border-slate-300 p-2">Income Tax (TDS)</td>
                        <td className="border border-slate-300 p-2 text-right">{formatINR(selectedRow.deductions.tds)}</td>
                      </tr>
                      <tr className="bg-slate-50 font-bold">
                        <td className="border border-slate-300 p-2">TOTAL EARNINGS</td>
                        <td className="border border-slate-300 p-2 text-right">{formatINR(selectedRow.gross)}</td>
                        <td className="border border-slate-300 p-2">TOTAL DEDUCTIONS</td>
                        <td className="border border-slate-300 p-2 text-right">{formatINR(selectedRow.deductions.pf + selectedRow.deductions.tds + selectedRow.deductions.others)}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="mt-8 flex justify-end">
                    <div className="w-1/2 border-2 border-slate-800 p-4 flex justify-between items-center bg-slate-50">
                      <span className="font-bold text-slate-700">NET PAYABLE:</span>
                      <span className="text-2xl font-black text-slate-900">{formatINR(selectedRow.net)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-auto pt-12 border-t border-slate-200">
                  <div className="flex justify-between italic text-xs text-slate-400">
                    <span>Note: This is a computer generated payslip, no signature required.</span>
                    <span>Issued On: {selectedRow.date}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button onClick={() => { setSelectedRow(null); setActiveAction(null); }} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors">Close</button>
              <button onClick={() => handleDownload(selectedRow)} className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-100 flex items-center gap-2"><Download size={18} /> Download PDF</button>
            </div>
          </div>
        </div>
      )}

    </div>
    </>
  );
};

export default EmployeeSalaryHistory;
