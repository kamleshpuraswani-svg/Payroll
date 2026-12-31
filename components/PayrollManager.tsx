
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
    Plus,
    Search,
    Calendar,
    Eye,
    Lock,
    Unlock,
    ChevronRight,
    CheckCircle,
    DollarSign,
    Users,
    Download,
    MoreVertical,
    AlertCircle,
    Clock,
    ArrowRight,
    ShieldCheck,
    FileText,
    X,
    Edit2,
    FileSpreadsheet,
    FileArchive,
    ChevronDown,
    ChevronUp,
    AlertTriangle,
    Play,
    RefreshCw,
    Check,
    Database,
    Filter,
    History,
    ArrowLeft,
    Upload,
    UploadCloud,
    User,
    Send,
    Info,
    PauseCircle,
    Receipt,
    ArrowDownCircle,
    Home,
    ArrowUpDown,
    Trash2,
    Coins,
    ChevronLeft,
    Columns
} from 'lucide-react';
import { RunPayrollModal, PayrollAlertsModal, PayrollOnHoldPanel } from './CompanyActionModals';
import SendPayslipsModal from './SendPayslipsModal';
import PayrollRunDetails from './PayrollRunDetails';
import { MOCK_COMPANIES } from '../constants';
import { supabase } from '../services/supabaseClient';
import { generateTaxSlipPDF } from './taxSlipGenerator';
import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';

const parseCurrency = (str: string) => {
    let val = parseFloat(str.replace(/[^0-9.]/g, ''));
    if (str.includes('Cr')) val *= 10000000;
    else if (str.includes('L')) val *= 100000;
    return val || 0;
};

interface PastPayroll {
    id: string;
    month: string;
    businessUnit: string;
    processedDate: string;
    employeeCount: number;
    grossAmount: string;
    totalDeductions: string;
    holdAmount?: string;
    employerContributions?: string;
    netPay: string;
    status: 'Paid' | 'Locked' | 'Draft' | 'Pending' | 'Processing' | 'Approved' | 'Cancelled' | 'Failed';
    createdBy: string;
    createdAt?: string;
    lastModifiedBy: string;
    lastModifiedAt?: string;
    payrollType?: 'Regular Monthly' | 'F&F Settlement' | 'On-hold';
    currentStep?: number;
}

const fmtPlainInr = (val: string) => {
    if (!val) return '0';
    const num = parseCurrency(val);
    if (!val.includes('Cr') && !val.includes('L') && num > 0) return num.toLocaleString('en-IN');
    if (num > 0) return Math.round(num).toLocaleString('en-IN');
    return '0';
};

const MOCK_HISTORY: PastPayroll[] = [
    { id: 'PR-102', month: 'October 2025', businessUnit: 'Mindinventory', processedDate: '31 Oct 2025', employeeCount: 448, grossAmount: '1,82,00,000', totalDeductions: '42,00,000', holdAmount: '1,20,000', employerContributions: '6,40,000', netPay: '1,40,00,000', status: 'Paid', createdBy: 'Admin', createdAt: '31/Oct/2025, 04:15 PM', lastModifiedBy: 'HR Manager', lastModifiedAt: '31/Oct/2025, 06:00 PM', payrollType: 'Regular Monthly', currentStep: 6 },
    { id: 'PR-101', month: 'September 2025', businessUnit: '300 Minds', processedDate: '30 Sep 2025', employeeCount: 445, grossAmount: '1,80,00,000', totalDeductions: '42,00,000', holdAmount: '0', employerContributions: '6,10,000', netPay: '1,38,00,000', status: 'Paid', createdBy: 'Admin', createdAt: '30/Sep/2025, 03:20 PM', lastModifiedBy: 'HR Manager', lastModifiedAt: '30/Sep/2025, 05:10 PM', payrollType: 'Regular Monthly', currentStep: 6 },
    { id: 'PR-100', month: 'August 2025', businessUnit: 'CollabCRM', processedDate: '31 Aug 2025', employeeCount: 440, grossAmount: '1,78,00,000', totalDeductions: '42,00,000', holdAmount: '80,000', employerContributions: '5,90,000', netPay: '1,36,00,000', status: 'Paid', createdBy: 'Admin', createdAt: '31/Aug/2025, 02:10 PM', lastModifiedBy: 'HR Manager', lastModifiedAt: '31/Aug/2025, 04:45 PM', payrollType: 'Regular Monthly', currentStep: 6 },
    { id: 'PR-099', month: 'July 2025', businessUnit: 'Dots & Boxes', processedDate: '31 Jul 2025', employeeCount: 435, grossAmount: '1,75,00,000', totalDeductions: '41,00,000', holdAmount: '0', employerContributions: '5,75,000', netPay: '1,34,00,000', status: 'Paid', createdBy: 'Admin', createdAt: '31/Jul/2025, 01:40 PM', lastModifiedBy: 'HR Manager', lastModifiedAt: '31/Jul/2025, 04:00 PM', payrollType: 'Regular Monthly', currentStep: 6 },
    { id: 'PR-098', month: 'June 2025', businessUnit: 'Mindinventory', processedDate: '30 Jun 2025', employeeCount: 432, grossAmount: '1,72,00,000', totalDeductions: '40,00,000', holdAmount: '1,50,000', employerContributions: '5,50,000', netPay: '1,32,00,000', status: 'Paid', createdBy: 'Admin', createdAt: '30/Jun/2025, 11:30 AM', lastModifiedBy: 'HR Manager', lastModifiedAt: '30/Jun/2025, 03:25 PM', payrollType: 'Regular Monthly', currentStep: 6 },
];

const MOCK_24Q_HISTORY = [
    { id: 'RET-001', fy: '2025-26', quarter: 'Q2 (Jul-Sep)', filedDate: '31 Oct 2025', ackNo: '3456789012', status: 'Filed', fileName: '24Q_Q2_2526.fvu' },
    { id: 'RET-002', fy: '2025-26', quarter: 'Q1 (Apr-Jun)', filedDate: '31 Jul 2025', ackNo: '9876543210', status: 'Filed', fileName: '24Q_Q1_2526.fvu' },
    { id: 'RET-003', fy: '2024-25', quarter: 'Q4 (Jan-Mar)', filedDate: '31 May 2025', ackNo: '1234567890', status: 'Filed', fileName: '24Q_Q4_2425.fvu' },
    { id: 'RET-004', fy: '2024-25', quarter: 'Q3 (Oct-Dec)', filedDate: '31 Jan 2025', ackNo: '1122334455', status: 'Filed', fileName: '24Q_Q3_2425.fvu' },
];

// --- Sub-Modal: Form 16 Distribution ---
const DistributeForm16Modal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [selectedFY, setSelectedFY] = useState('2024-25');
    const [isUploading, setIsUploading] = useState(false);
    const [mappingStep, setMappingStep] = useState<'LIST' | 'IMPORT' | 'PREVIEW'>('LIST');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const manualFileInputRef = useRef<HTMLInputElement>(null);
    const [targetEmpId, setTargetEmpId] = useState<string | null>(null);

    // Mock data for distributed Form 16
    const [form16History, setForm16History] = useState([
        { id: 'F16-101', name: 'Arjun Mehta', pan: 'ABCDE1234F', status: 'Delivered', year: '2024-25', date: '15 Jun 2025' },
        { id: 'F16-102', name: 'Priya Sharma', pan: 'FGHIJ5678K', status: 'Delivered', year: '2024-25', date: '15 Jun 2025' },
        { id: 'F16-103', name: 'Rohan Desai', pan: 'KLMNO9012P', status: 'Opened', year: '2023-24', date: '12 Jun 2024' },
        { id: 'F16-104', name: 'Neha Kapoor', pan: '', status: 'Error', errorMsg: 'Missing PAN', year: '2024-25', date: '-' },
    ]);

    const handleImport = () => {
        setIsUploading(true);
        setTimeout(() => {
            setIsUploading(false);
            setMappingStep('PREVIEW');
        }, 1500);
    };

    const handleManualUploadClick = (id: string) => {
        setTargetEmpId(id);
        manualFileInputRef.current?.click();
    };

    const handleManualFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0 && targetEmpId) {
            // Simulate sending/uploading
            setForm16History(prev => prev.map(h => h.id === targetEmpId ? {
                ...h,
                status: 'Delivered',
                date: 'Just now',
                errorMsg: undefined
            } : h));
            setTargetEmpId(null);
            if (e.target) e.target.value = '';
        }
    };

    const handleSend = (id: string) => {
        // Simulate re-sending or uploading for a successfully mapped employee
        setForm16History(prev => prev.map(h => h.id === id ? {
            ...h,
            status: 'Delivered',
            date: 'Resent Just now'
        } : h));
    };

    const filteredHistory = form16History.filter(h => h.year === selectedFY);

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Hidden Manual File Input */}
                <input
                    type="file"
                    ref={manualFileInputRef}
                    className="hidden"
                    onChange={handleManualFileChange}
                    accept=".pdf"
                />

                <div className="px-8 py-5 border-b border-slate-100 flex justify-between items-center bg-white shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shadow-sm"><FileText size={24} /></div>
                        <div>
                            <h3 className="font-bold text-slate-800 text-lg">Distribute Form 16</h3>
                            <p className="text-xs text-slate-500 font-medium">Bulk map and send TDS certificates to employee accounts</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors"><X size={20} /></button>
                </div>

                <div className="bg-slate-50/50 p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-4">
                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Financial Year</label>
                            <div className="relative">
                                <select
                                    value={selectedFY}
                                    onChange={(e) => setSelectedFY(e.target.value)}
                                    className="appearance-none pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                >
                                    <option value="2025-26">FY 2025-26</option>
                                    <option value="2024-25">FY 2024-25</option>
                                    <option value="2023-24">FY 2023-24</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                            </div>
                        </div>
                        <div className="h-10 w-px bg-slate-200 mx-2"></div>
                        <div className="flex gap-2">
                            <input type="file" ref={fileInputRef} className="hidden" accept=".zip,.pdf" multiple onChange={handleImport} />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2"
                            >
                                <Upload size={16} /> Import Form 16 (ZIP/PDF)
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-100 rounded-xl text-xs font-bold text-blue-700">
                        <Info size={14} />
                        Files are auto-mapped using PAN number
                    </div>
                </div>

                <div className="flex-1 overflow-auto bg-white">
                    {isUploading ? (
                        <div className="flex flex-col items-center justify-center h-full py-20 animate-in fade-in zoom-in-95">
                            <div className="relative mb-6">
                                <div className="w-20 h-20 rounded-full border-4 border-slate-100 border-t-indigo-600 animate-spin"></div>
                                <div className="absolute inset-0 flex items-center justify-center text-indigo-600 font-bold">
                                    <FileArchive size={28} />
                                </div>
                            </div>
                            <h4 className="text-xl font-bold text-slate-800">Processing Upload...</h4>
                            <p className="text-sm text-slate-500 mt-2">Extracting certificates and matching PAN identifiers</p>
                        </div>
                    ) : mappingStep === 'PREVIEW' ? (
                        <div className="p-8 space-y-6 animate-in slide-in-from-bottom-4">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                <h4 className="font-bold text-slate-800">Imported Results (352 files)</h4>
                                <div className="flex gap-2">
                                    <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase rounded-full border border-emerald-100">348 Mapped</span>
                                    <span className="px-3 py-1 bg-rose-50 text-rose-700 text-[10px] font-black uppercase rounded-full border border-rose-100">4 Errors</span>
                                </div>
                            </div>
                            <table className="w-full text-left text-sm">
                                <thead className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                                    <tr>
                                        <th className="px-4 py-3">Employee Name</th>
                                        <th className="px-4 py-3">PAN</th>
                                        <th className="px-4 py-3">Form 16 PAN</th>
                                        <th className="px-4 py-3">Employee Name (as per Form 16)</th>
                                        <th className="px-4 py-3">Matched File</th>
                                        <th className="px-4 py-3">Mapping Status</th>
                                        <th className="px-4 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    <tr className="hover:bg-slate-50">
                                        <td className="px-4 py-4 font-bold text-slate-700">Priya Sharma</td>
                                        <td className="px-4 py-4 font-mono text-slate-500">ABCDE1234F</td>
                                        <td className="px-4 py-4 font-mono text-slate-600">ABCDE1234F</td>
                                        <td className="px-4 py-4 text-slate-700">PRIYA SHARMA</td>
                                        <td className="px-4 py-4 text-slate-400 font-mono text-xs">ABCDE1234F_F16.pdf</td>
                                        <td className="px-4 py-4">
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                                <Check size={12} /> Success
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <button
                                                onClick={() => setMappingStep('LIST')}
                                                className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-black uppercase hover:bg-indigo-100 transition-colors flex items-center justify-center gap-1.5 ml-auto"
                                            >
                                                <Send size={12} /> Send
                                            </button>
                                        </td>
                                    </tr>
                                    <tr className="bg-rose-50/30">
                                        <td className="px-4 py-4 font-bold text-slate-700">Neha Kapoor</td>
                                        <td className="px-4 py-4 font-mono text-rose-500 italic">Not in Profile</td>
                                        <td className="px-4 py-4 font-mono text-slate-600">XYZAB9876C</td>
                                        <td className="px-4 py-4 text-slate-700">NEHA KAPOOR</td>
                                        <td className="px-4 py-4 text-slate-400 font-mono text-xs">XYZ123_NEHA.pdf</td>
                                        <td className="px-4 py-4">
                                            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-rose-600 bg-rose-100/50 px-2 py-0.5 rounded-full border border-rose-200">
                                                <AlertTriangle size={12} /> Unmapped
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <button
                                                onClick={() => handleManualUploadClick('F16-104')}
                                                className="px-3 py-1.5 bg-white border border-rose-200 text-rose-600 rounded-lg text-[10px] font-black uppercase hover:bg-rose-50 transition-colors flex items-center justify-center gap-1.5 ml-auto"
                                            >
                                                <Upload size={12} /> Upload Manually
                                            </button>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                            <div className="flex justify-end gap-3 pt-6">
                                <button onClick={() => setMappingStep('LIST')} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-50 transition-colors">Back to List</button>
                                <button onClick={() => setMappingStep('LIST')} className="px-8 py-2.5 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all flex items-center gap-2">
                                    <Send size={16} /> Publish All to Employee Accounts
                                </button>
                            </div>
                        </div>
                    ) : (
                        <table className="w-full text-left text-sm border-collapse">
                            <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                                <tr>
                                    <th className="px-8 py-5">Employee</th>
                                    <th className="px-6 py-5">PAN Number</th>
                                    <th className="px-6 py-5">Status</th>
                                    <th className="px-6 py-5">Year</th>
                                    <th className="px-6 py-5">Distribution Date</th>
                                    <th className="px-8 py-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredHistory.map((h) => (
                                    <tr key={h.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-8 py-5">
                                            <div className="font-bold text-slate-800">{h.name}</div>
                                        </td>
                                        <td className="px-6 py-5 font-mono text-xs text-slate-600">
                                            {h.pan || <span className="text-rose-500 font-black italic">MISSING PAN</span>}
                                        </td>
                                        <td className="px-6 py-5">
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${h.status === 'Delivered' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                                                h.status === 'Opened' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                                    'bg-rose-50 text-rose-700 border-rose-100'
                                                }`}>
                                                {h.status === 'Error' ? <AlertCircle size={10} /> : <Check size={10} />} {h.status}
                                            </span>
                                            {h.errorMsg && <p className="text-[9px] text-rose-500 font-bold mt-1 uppercase">{h.errorMsg}</p>}
                                        </td>
                                        <td className="px-6 py-5 text-slate-600 font-medium">{h.year}</td>
                                        <td className="px-6 py-5 text-slate-400">{h.date}</td>
                                        <td className="px-8 py-5 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {h.status === 'Error' ? (
                                                    <button
                                                        onClick={() => handleManualUploadClick(h.id)}
                                                        className="px-3 py-1.5 bg-rose-50 border border-rose-100 text-rose-600 rounded-lg text-[10px] font-black uppercase hover:bg-rose-100 transition-colors flex items-center justify-center gap-1.5"
                                                    >
                                                        <Upload size={12} /> Upload Manually
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handleSend(h.id)}
                                                        className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-indigo-700 transition-all shadow-sm flex items-center justify-center gap-1.5"
                                                    >
                                                        <Send size={12} /> Send
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- Sub-Modal: Annexure 1 Details ---
const Annexure1DetailsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[85vh]">
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <div>
                        <h3 className="font-bold text-slate-800 text-lg">Annexure I: Deductee Details</h3>
                        <p className="text-xs text-slate-500">List of all employees with TDS deduction for Q3</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors"><X size={20} /></button>
                </div>

                {/* Toolbar */}
                <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                    <div className="relative w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                        <input type="text" placeholder="Search PAN or Name..." className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-purple-500" />
                    </div>
                    <button className="flex items-center gap-2 text-sm font-bold text-purple-600 hover:bg-purple-50 px-3 py-2 rounded-lg transition-colors">
                        <Filter size={16} /> Filter
                    </button>
                </div>

                <div className="flex-1 overflow-auto">
                    <table className="w-full text-left text-sm border-collapse">
                        <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 text-xs uppercase sticky top-0 z-10">
                            <tr>
                                <th className="px-6 py-3">Sr. No.</th>
                                <th className="px-6 py-3">PAN</th>
                                <th className="px-6 py-3">Name</th>
                                <th className="px-6 py-3">Section</th>
                                <th className="px-6 py-3 text-right">Payment Date</th>
                                <th className="px-6 py-3 text-right">Amount Paid</th>
                                <th className="px-6 py-3 text-right">TDS Deducted</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                                <tr key={i} className="hover:bg-slate-50">
                                    <td className="px-6 py-3 text-slate-500">{i}</td>
                                    <td className="px-6 py-3 font-mono text-slate-600">AAAPA123{i}B</td>
                                    <td className="px-6 py-3 font-medium text-slate-800">Employee Name {i}</td>
                                    <td className="px-6 py-3 text-slate-500">192B</td>
                                    <td className="px-6 py-3 text-right text-slate-600">30-11-2025</td>
                                    <td className="px-6 py-3 text-right font-medium">₹ 75,000</td>
                                    <td className="px-6 py-3 text-right font-bold text-emerald-600">₹ 8,500</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="p-4 border-t border-slate-100 bg-slate-50 text-xs text-center text-slate-400">
                    Showing 10 of 1,842 records
                </div>
            </div>
        </div>
    );
};

// --- Form 24Q Wizard Component ---
const Form24QModalContent: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [mode, setMode] = useState<'GENERATE' | 'HISTORY'>('GENERATE');
    const [quarter, setQuarter] = useState('Q3');
    const [expandedSection, setExpandedSection] = useState<string | null>('ANNEXURE_I');
    const [validationStatus, setValidationStatus] = useState<'IDLE' | 'CHECKING' | 'VALID' | 'ERROR'>('IDLE');
    const [generationStatus, setGenerationStatus] = useState<'IDLE' | 'GENERATING' | 'DONE'>('IDLE');
    const [markAsFiled, setMarkAsFiled] = useState(false);
    const [isNilReturn, setIsNilReturn] = useState(false);

    // Modal Visibility
    const [showAnnexureDetails, setShowAnnexureDetails] = useState(false);

    const toggleSection = (section: string) => {
        setExpandedSection(expandedSection === section ? null : section);
    };

    const handleValidation = () => {
        setValidationStatus('CHECKING');
        setTimeout(() => {
            setValidationStatus('VALID');
        }, 1500);
    };

    const handleGeneration = () => {
        if (validationStatus !== 'VALID') return;
        setGenerationStatus('GENERATING');
        setTimeout(() => {
            setGenerationStatus('DONE');
        }, 2000);
    };

    const handleNilReturnToggle = () => {
        const newState = !isNilReturn;
        setIsNilReturn(newState);
        // Reset statuses when mode changes
        setValidationStatus('IDLE');
        setGenerationStatus('IDLE');
    };

    const downloadFile = (fileName: string) => {
        // Create a dummy text file
        const element = document.createElement("a");
        const file = new Blob([`Content for ${fileName}\nVer: 1.0\n...`], { type: 'text/plain' });
        element.href = URL.createObjectURL(file);
        element.download = fileName;
        document.body.appendChild(element); // Required for this to work in FireFox
        element.click();
        document.body.removeChild(element);
    };

    return (
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><FileSpreadsheet size={20} /></div>
                    <div>
                        <h3 className="font-bold text-slate-800 text-lg">
                            {mode === 'GENERATE' ? 'Form 24Q TDS Return Generation' : 'Form 24Q Filing History'}
                        </h3>
                        <p className="text-xs text-slate-500">Quarterly statement of deduction of tax under sub-section (3) of section 200 of IT Act</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {mode === 'GENERATE' ? (
                        <button
                            onClick={() => setMode('HISTORY')}
                            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-purple-600 transition-colors"
                        >
                            <History size={16} /> View History
                        </button>
                    ) : (
                        <button
                            onClick={() => setMode('GENERATE')}
                            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-bold hover:bg-purple-700 transition-colors shadow-sm"
                        >
                            <Plus size={16} /> Generate New
                        </button>
                    )}
                    <div className="h-6 w-px bg-slate-200"></div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors"><X size={20} /></button>
                </div>
            </div>

            {mode === 'GENERATE' ? (
                /* --- GENERATION WIZARD CONTENT --- */
                <>
                    {/* Main Scrollable Content */}
                    <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50 space-y-6">

                        {/* 1. Return Details Card */}
                        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Database size={14} /> Return Details
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Financial Year</label>
                                    <select disabled className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-700">
                                        <option>2025-26</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Quarter</label>
                                    <select
                                        value={quarter}
                                        onChange={(e) => setQuarter(e.target.value)}
                                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 focus:border-purple-500 focus:outline-none"
                                    >
                                        <option value="Q1">Q1 (Apr-Jun)</option>
                                        <option value="Q2">Q2 (Jul-Sep)</option>
                                        <option value="Q3">Q3 (Oct-Dec)</option>
                                        <option value="Q4">Q4 (Jan-Mar)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-2">Return Type</label>
                                    <div className="flex gap-4">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name="type" defaultChecked className="text-purple-600 focus:ring-purple-500" />
                                            <span className="text-sm font-medium text-slate-700">Regular</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name="type" className="text-purple-600 focus:ring-purple-500" />
                                            <span className="text-sm font-medium text-slate-700">Correction</span>
                                        </label>
                                    </div>
                                </div>
                                <div className="flex items-center justify-end">
                                    <label className="flex items-center gap-2 cursor-pointer p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                                        <div
                                            className={`w-9 h-5 rounded-full relative transition-colors ${isNilReturn ? 'bg-purple-600' : 'bg-slate-200'}`}
                                            onClick={handleNilReturnToggle}
                                        >
                                            <div className={`w-3.5 h-3.5 bg-white rounded-full shadow-sm absolute top-[3px] transition-all ${isNilReturn ? 'left-[18px]' : 'left-[3px]'}`}></div>
                                        </div>
                                        <span className="text-xs font-bold text-slate-600 select-none" onClick={handleNilReturnToggle}>NIL Return</span>
                                    </label>
                                </div>
                            </div>

                            <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Company Name:</span>
                                    <span className="font-bold text-slate-700">TechFlow Systems Pvt Ltd</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">TAN:</span>
                                    <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">DELA12345B</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Responsible Person:</span>
                                    <span className="font-medium text-slate-700">Rajesh Kumar (Finance Head)</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">PAN:</span>
                                    <span className="font-mono font-medium text-slate-700">ABCDE1234F</span>
                                </div>
                            </div>
                        </div>

                        {/* 2. Middle Section: Accordions or NIL State */}
                        {isNilReturn ? (
                            <div className="bg-white border border-slate-200 rounded-xl p-10 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95">
                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 text-slate-400">
                                    <FileText size={32} />
                                </div>
                                <h3 className="text-lg font-bold text-slate-800">NIL Return Mode Active</h3>
                                <p className="text-slate-500 max-w-md mt-2 text-sm">
                                    You have selected a NIL return. Deductee details and challan entries are not required.
                                    Please proceed to validation to verify entity details.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4 animate-in fade-in">
                                {/* Annexure I */}
                                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                                    <div className="w-full px-6 py-4 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors">
                                        <button
                                            onClick={() => toggleSection('ANNEXURE_I')}
                                            className="flex-1 flex items-center text-left"
                                        >
                                            <div>
                                                <h4 className="font-bold text-slate-800 text-sm">Annexure I - Deductee Details</h4>
                                                <p className="text-xs text-slate-500 mt-0.5">Salary details for the selected quarter</p>
                                            </div>
                                        </button>

                                        <div className="flex items-center gap-3">
                                            {/* View Eye Icon for Annexure 1 */}
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setShowAnnexureDetails(true); }}
                                                className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-purple-600 hover:border-purple-200 transition-colors"
                                                title="View Full List"
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button onClick={() => toggleSection('ANNEXURE_I')}>
                                                {expandedSection === 'ANNEXURE_I' ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
                                            </button>
                                        </div>
                                    </div>

                                    {expandedSection === 'ANNEXURE_I' && (
                                        <div className="p-6 border-t border-slate-200 animate-in slide-in-from-top-2">
                                            <div className="flex gap-4 mb-6">
                                                <div className="px-4 py-2 bg-purple-50 text-purple-700 rounded-lg text-xs font-bold border border-purple-100">
                                                    Employees: 1,842
                                                </div>
                                                <div className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold border border-indigo-100">
                                                    Total Salary Paid: ₹ 55.26 Cr
                                                </div>
                                                <div className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-100">
                                                    TDS Deducted: ₹ 6.54 Cr
                                                </div>
                                            </div>
                                            <table className="w-full text-left text-xs border-collapse">
                                                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                                                    <tr>
                                                        <th className="px-4 py-3">Employee PAN</th>
                                                        <th className="px-4 py-3">Name</th>
                                                        <th className="px-4 py-3 text-right">Gross Salary</th>
                                                        <th className="px-4 py-3 text-right">Exempt Allowances</th>
                                                        <th className="px-4 py-3 text-right">Perquisites</th>
                                                        <th className="px-4 py-3 text-right">TDS Deducted</th>
                                                        <th className="px-4 py-3">Reason (Lower Ded.)</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    <tr className="border-b border-slate-100">
                                                        <td className="px-4 py-3 font-mono font-medium text-slate-600">AAAPA1234B</td>
                                                        <td className="px-4 py-3 font-bold text-slate-700">Priya Sharma</td>
                                                        <td className="px-4 py-3 text-right">₹ 7,50,000</td>
                                                        <td className="px-4 py-3 text-right text-emerald-600">₹ 3,00,000</td>
                                                        <td className="px-4 py-3 text-right">₹ 0</td>
                                                        <td className="px-4 py-3 text-right font-bold text-slate-800">₹ 1,20,000</td>
                                                        <td className="px-4 py-3 text-slate-400">-</td>
                                                    </tr>
                                                    {/* More rows would be here */}
                                                    <tr>
                                                        <td colSpan={7} className="px-4 py-3 text-center text-slate-400 italic bg-slate-50/30">+ 1,841 more records</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>

                                {/* Annexure II (Conditional) */}
                                {quarter === 'Q4' && (
                                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                                        <button
                                            onClick={() => toggleSection('ANNEXURE_II')}
                                            className="w-full px-6 py-4 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                                        >
                                            <div>
                                                <h4 className="font-bold text-slate-800 text-sm">Annexure II - Annual Salary Details</h4>
                                                <p className="text-xs text-slate-500 mt-0.5">Required for Q4 filing (Annual Consolidation)</p>
                                            </div>
                                            {expandedSection === 'ANNEXURE_II' ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
                                        </button>

                                        {expandedSection === 'ANNEXURE_II' && (
                                            <div className="p-6 border-t border-slate-200 animate-in slide-in-from-top-2">
                                                <div className="flex gap-4 mb-6">
                                                    <div className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold border border-indigo-100">
                                                        Total Annual Salary: ₹ 221.04 Cr
                                                    </div>
                                                    <div className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-100">
                                                        Total Deductions u/s VI-A: ₹ 18.42 Cr
                                                    </div>
                                                </div>
                                                <table className="w-full text-left text-xs border-collapse">
                                                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                                                        <tr>
                                                            <th className="px-4 py-3">PAN</th>
                                                            <th className="px-4 py-3">Name</th>
                                                            <th className="px-4 py-3">Period</th>
                                                            <th className="px-4 py-3 text-right">Gross Salary YTD</th>
                                                            <th className="px-4 py-3 text-right">Exemptions</th>
                                                            <th className="px-4 py-3 text-right">Taxable Income</th>
                                                            <th className="px-4 py-3 text-right">TDS YTD</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        <tr className="border-b border-slate-100">
                                                            <td className="px-4 py-3 font-mono text-slate-600">AAAPA1234B</td>
                                                            <td className="px-4 py-3 font-bold text-slate-700">Priya Sharma</td>
                                                            <td className="px-4 py-3 text-slate-500">Apr 25 - Mar 26</td>
                                                            <td className="px-4 py-3 text-right">₹ 90,00,000</td>
                                                            <td className="px-4 py-3 text-right text-emerald-600">₹ 2,25,000</td>
                                                            <td className="px-4 py-3 text-right">₹ 87,75,000</td>
                                                            <td className="px-4 py-3 text-right font-bold text-slate-800">₹ 12,60,000</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Annexure III */}
                                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                                    <button
                                        onClick={() => toggleSection('ANNEXURE_III')}
                                        className="w-full px-6 py-4 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                                    >
                                        <div>
                                            <h4 className="font-bold text-slate-800 text-sm">Annexure III - Challan Details</h4>
                                            <p className="text-xs text-slate-500 mt-0.5">Tax payment vouchers for the quarter</p>
                                        </div>
                                        {expandedSection === 'ANNEXURE_III' ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
                                    </button>

                                    {expandedSection === 'ANNEXURE_III' && (
                                        <div className="p-6 border-t border-slate-200 animate-in slide-in-from-top-2">
                                            <div className="flex gap-4 mb-6">
                                                <div className="px-4 py-2 bg-purple-50 text-purple-700 rounded-lg text-xs font-bold border border-purple-100">
                                                    Challans: 3
                                                </div>
                                                <div className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-100">
                                                    Total Deposited: ₹ 6.54 Cr
                                                </div>
                                                <div className="px-4 py-2 bg-amber-50 text-amber-700 rounded-lg text-xs font-bold border border-amber-100">
                                                    Pending: 0
                                                </div>
                                            </div>
                                            <table className="w-full text-left text-xs border-collapse">
                                                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                                                    <tr>
                                                        <th className="px-4 py-3">CIN</th>
                                                        <th className="px-4 py-3">BSR Code</th>
                                                        <th className="px-4 py-3">Serial No.</th>
                                                        <th className="px-4 py-3">Deposit Date</th>
                                                        <th className="px-4 py-3 text-right">TDS Amount</th>
                                                        <th className="px-4 py-3 text-right">Surcharge</th>
                                                        <th className="px-4 py-3 text-right">Cess</th>
                                                        <th className="px-4 py-3 text-right">Interest</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    <tr className="border-b border-slate-100">
                                                        <td className="px-4 py-3 font-mono text-slate-600">123456789</td>
                                                        <td className="px-4 py-3 font-mono text-slate-600">0260001</td>
                                                        <td className="px-4 py-3 font-mono text-slate-600">00005</td>
                                                        <td className="px-4 py-3 text-slate-700 font-medium">07 Dec 2025</td>
                                                        <td className="px-4 py-3 text-right font-bold text-slate-800">₹ 2.18 Cr</td>
                                                        <td className="px-4 py-3 text-right">₹ 0</td>
                                                        <td className="px-4 py-3 text-right text-slate-600">4%</td>
                                                        <td className="px-4 py-3 text-right text-rose-600">₹ 0</td>
                                                    </tr>
                                                    <tr className="border-b border-slate-100">
                                                        <td className="px-4 py-3 font-mono text-slate-600">987654321</td>
                                                        <td className="px-4 py-3 font-mono text-slate-600">0260001</td>
                                                        <td className="px-4 py-3 font-mono text-slate-600">00004</td>
                                                        <td className="px-4 py-3 text-slate-700 font-medium">07 Nov 2025</td>
                                                        <td className="px-4 py-3 text-right font-bold text-slate-800">₹ 2.18 Cr</td>
                                                        <td className="px-4 py-3 text-right">₹ 0</td>
                                                        <td className="px-4 py-3 text-right text-slate-600">4%</td>
                                                        <td className="px-4 py-3 text-right text-rose-600">₹ 0</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* 3. Bottom Section: Actions & Generation */}
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={handleValidation}
                                        disabled={validationStatus === 'VALID' || generationStatus !== 'IDLE'}
                                        className={`px-4 py-2 border rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${validationStatus === 'VALID'
                                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 cursor-default'
                                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                            }`}
                                    >
                                        {validationStatus === 'CHECKING' ? (
                                            <RefreshCw size={16} className="animate-spin" />
                                        ) : validationStatus === 'VALID' ? (
                                            <Check size={16} />
                                        ) : (
                                            <ShieldCheck size={16} />
                                        )}
                                        {validationStatus === 'CHECKING' ? 'Validating...' : validationStatus === 'VALID' ? '0 Errors Found' : (isNilReturn ? 'Validate NIL Declaration' : 'Check for Errors')}
                                    </button>

                                    {validationStatus === 'VALID' && (
                                        <div className="animate-in fade-in slide-in-from-left-2 text-xs font-medium text-emerald-600">
                                            Data validated successfully. Ready for generation.
                                        </div>
                                    )}
                                    {validationStatus === 'ERROR' && (
                                        <div className="animate-in fade-in slide-in-from-left-2 text-xs font-bold text-rose-600 flex items-center gap-1">
                                            <AlertTriangle size={12} /> 3 Missing PANs found. Please correct in Employee Master.
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center gap-2 text-xs text-slate-400">
                                    <Clock size={12} />
                                    <span>Due Date: 31 Jan 2026</span>
                                </div>
                            </div>

                            <div className="flex flex-col md:flex-row items-center gap-6 pt-6 border-t border-slate-100">
                                {generationStatus === 'DONE' ? (
                                    <div className="flex-1 w-full flex items-center justify-between animate-in zoom-in duration-300 bg-emerald-50 border border-emerald-100 p-4 rounded-xl">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-white rounded-full text-emerald-600 shadow-sm"><Check size={20} strokeWidth={3} /></div>
                                            <div>
                                                <h4 className="font-bold text-emerald-800">File Generated Successfully!</h4>
                                                <p className="text-xs text-emerald-600">24Q_Q3_2025-26.fvu</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={() => downloadFile(`24Q_${quarter}_2025-26.fvu`)}
                                                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-emerald-700 flex items-center gap-2"
                                            >
                                                <Download size={16} /> Download 24Q File
                                            </button>
                                            <div className="flex items-center gap-2 ml-4 border-l border-emerald-200 pl-4">
                                                <label className="text-sm font-bold text-emerald-800 cursor-pointer">Mark as Filed</label>
                                                <div
                                                    onClick={() => setMarkAsFiled(!markAsFiled)}
                                                    className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${markAsFiled ? 'bg-emerald-600' : 'bg-emerald-200'}`}
                                                >
                                                    <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${markAsFiled ? 'translate-x-5' : ''}`}></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex-1 space-y-3">
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input type="checkbox" defaultChecked className="rounded text-purple-600 focus:ring-purple-500" />
                                                <span className="text-sm text-slate-600">Include CSI File (Challan Status Inquiry)</span>
                                            </label>
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input type="checkbox" className="rounded text-purple-600 focus:ring-purple-500" />
                                                <span className="text-sm text-slate-600">Export as TXT/CSV for NSDL FVU Tool</span>
                                            </label>
                                        </div>
                                        <button
                                            onClick={handleGeneration}
                                            disabled={validationStatus !== 'VALID' || generationStatus === 'GENERATING'}
                                            className={`px-8 py-3 rounded-xl font-bold text-white shadow-lg flex items-center gap-2 transition-all transform hover:-translate-y-0.5 active:scale-95 ${validationStatus !== 'VALID'
                                                ? 'bg-slate-300 cursor-not-allowed shadow-none hover:transform-none'
                                                : 'bg-purple-600 hover:bg-purple-700 shadow-purple-200'
                                                }`}
                                        >
                                            {generationStatus === 'GENERATING' ? (
                                                <>
                                                    <RefreshCw size={18} className="animate-spin" /> Generating FVU...
                                                </>
                                            ) : (
                                                <>
                                                    <FileSpreadsheet size={18} /> Generate FVU File
                                                </>
                                            )}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Info Banner */}
                        <div className="bg-amber-50 border border-amber-100 rounded-lg p-3 flex items-start gap-3">
                            <AlertTriangle size={16} className="text-amber-600 mt-0.5 shrink-0" />
                            <p className="text-xs text-amber-800 leading-relaxed">
                                <strong>Compliance Warning:</strong> Ensure all employee PANs, declarations, and challans are updated before generation.
                                Late filing penalty is ₹200/day plus 1.5% interest per month on the tax amount.
                            </p>
                        </div>
                    </div>
                </>
            ) : (
                /* --- HISTORY VIEW CONTENT --- */
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50 animate-in fade-in">
                    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                        <table className="w-full text-left text-sm text-slate-600">
                            <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase border-b border-slate-200">
                                <tr>
                                    <th className="px-6 py-4">Financial Year</th>
                                    <th className="px-6 py-4">Quarter</th>
                                    <th className="px-6 py-4">Filing Date</th>
                                    <th className="px-6 py-4">Token / Ack No.</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {MOCK_24Q_HISTORY.map((ret) => (
                                    <tr key={ret.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 font-bold text-slate-800">{ret.fy}</td>
                                        <td className="px-6 py-4 text-slate-700">{ret.quarter}</td>
                                        <td className="px-6 py-4 flex items-center gap-2">
                                            <Calendar size={14} className="text-slate-400" />
                                            {ret.filedDate}
                                        </td>
                                        <td className="px-6 py-4 font-mono text-xs text-slate-500">{ret.ackNo}</td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-emerald-50 text-emerald-700 border-emerald-100">
                                                <CheckCircle size={12} /> {ret.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => downloadFile(ret.fileName)}
                                                    className="p-1.5 bg-white border border-slate-200 text-slate-500 hover:text-purple-600 hover:border-purple-200 rounded-lg transition-colors"
                                                    title="Download FVU File"
                                                >
                                                    <Download size={16} />
                                                </button>
                                                <button
                                                    onClick={() => downloadFile(`Receipt_${ret.ackNo}.pdf`)}
                                                    className="p-1.5 bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-200 rounded-lg transition-colors"
                                                    title="Download Receipt"
                                                >
                                                    <FileText size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Annexure Detail Modal Overlay */}
            {showAnnexureDetails && (
                <Annexure1DetailsModal onClose={() => setShowAnnexureDetails(false)} />
            )}
        </div>
    );
};

interface PayrollManagerProps {
    userRole?: string;
}

const PayrollManager: React.FC<PayrollManagerProps> = ({ userRole }) => {
    const [view, setView] = useState<'HISTORY' | 'WIZARD'>('HISTORY');
    const [showUnlockModal, setShowUnlockModal] = useState<string | null>(null);
    const [showLockModal, setShowLockModal] = useState<string | null>(null);
    const [showDetailsModal, setShowDetailsModal] = useState<PastPayroll | null>(null);
    const [showDownloadModal, setShowDownloadModal] = useState<PastPayroll | null>(null);
    const [sendPayslipsFor, setSendPayslipsFor] = useState<PastPayroll | null>(null);
    // Employees whose payslips & taxslips were sent in this session, keyed by payroll id
    const [sentPayslipsByPayroll, setSentPayslipsByPayroll] = useState<Record<string, string[]>>({});
    const recordSentPayslips = (payrollId: string, employeeIds: string[]) => {
        setSentPayslipsByPayroll(prev => ({
            ...prev,
            [payrollId]: [...new Set([...(prev[payrollId] || []), ...employeeIds])],
        }));
    };
    const [showAlertsModal, setShowAlertsModal] = useState(false);
    const [showOnHoldPanel, setShowOnHoldPanel] = useState(false);
    const [showForm24QModal, setShowForm24QModal] = useState(false);
    const [showForm16Modal, setShowForm16Modal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [unlockedPayrolls, setUnlockedPayrolls] = useState<string[]>([]);
    const [wizardBU, setWizardBU] = useState<string[]>([]);
    const [wizardRunId, setWizardRunId] = useState<string | null>(null);
    const [wizardMonth, setWizardMonth] = useState<string | undefined>(undefined);
    const [wizardPayrollType, setWizardPayrollType] = useState<string | undefined>(undefined);
    const [runsRefreshTick, setRunsRefreshTick] = useState(0);
    const [novPayrollStatus, setNovPayrollStatus] = useState<'Draft' | 'Locked' | 'Paid'>('Draft');
    const [novPayrollType, setNovPayrollType] = useState<'Regular Monthly' | 'F&F Settlement'>('Regular Monthly');
    const [wizardReadOnly, setWizardReadOnly] = useState(false);
    const [wizardInitialStep, setWizardInitialStep] = useState(1);
    const [unlockedRegularMonthly, setUnlockedRegularMonthly] = useState(false);
    const [unlockStep, setUnlockStep] = useState<number>(3);
    const [unlockReason, setUnlockReason] = useState<string>('');
    const [showDeleteModal, setShowDeleteModal] = useState<PastPayroll | null>(null);
    const [deletedRunIds, setDeletedRunIds] = useState<string[]>([]);
    const [dbRuns, setDbRuns] = useState<PastPayroll[]>([]);

    // Staging top BU dropdown, View Options & Pagination states
    const [selectedBUs, setSelectedBUs] = useState<string[]>([]);
    const [buDropdownOpen, setBuDropdownOpen] = useState(false);
    const [buSearch, setBuSearch] = useState('');
    const buRef = useRef<HTMLDivElement>(null);

    const [viewOptionsOpen, setViewOptionsOpen] = useState(false);
    const [viewOptionsSub, setViewOptionsSub] = useState<'main' | 'columns' | 'sort' | 'perPage'>('main');
    const viewOptionsRef = useRef<HTMLDivElement>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [recordsPerPage, setRecordsPerPage] = useState(10);
    const [sortBy, setSortBy] = useState<'none' | 'month' | 'type' | 'status' | 'employees' | 'hold' | 'createdBy' | 'modifiedBy'>('none');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

    const DEFAULT_RUN_COLS = [
        { id: 'no', label: 'No.', visible: true },
        { id: 'month', label: 'Payroll Month', visible: true },
        { id: 'bu', label: 'Business Unit', visible: true },
        { id: 'type', label: 'Payroll Type', visible: true },
        { id: 'status', label: 'Status', visible: true },
        { id: 'employees', label: 'Employees', visible: true },
        { id: 'gross', label: 'Total Gross (₹)', visible: true },
        { id: 'deductions', label: 'Total Employee Deductions (₹)', visible: true },
        { id: 'hold', label: 'Total Hold Amount (₹)', visible: true },
        { id: 'employer', label: 'Total Employer Contributions (₹)', visible: true },
        { id: 'net', label: 'Net Payout (₹)', visible: true },
        { id: 'createdBy', label: 'Created by', visible: true },
        { id: 'modifiedBy', label: 'Last Modified by', visible: true },
        { id: 'actions', label: 'Actions', visible: true },
    ];
    const [runCols, setRunCols] = useState(DEFAULT_RUN_COLS);
    const isRunColVisible = (id: string) => runCols.find(c => c.id === id)?.visible !== false;

    useEffect(() => {
        const onOut = (e: MouseEvent) => {
            if (buRef.current && !buRef.current.contains(e.target as Node)) setBuDropdownOpen(false);
            if (viewOptionsRef.current && !viewOptionsRef.current.contains(e.target as Node)) {
                setViewOptionsOpen(false);
                setViewOptionsSub('main');
            }
        };
        document.addEventListener('mousedown', onOut);
        return () => document.removeEventListener('mousedown', onOut);
    }, []);

    // Load persisted payroll_runs + UI state overrides + custom runs from Supabase
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [{ data: runsData }, { data: uiCfg }, { data: customCfg }, { data: runStatesData }] = await Promise.all([
                    supabase.from('payroll_runs').select('*').order('created_at', { ascending: false }),
                    supabase.from('operational_config').select('config_value').eq('config_key', 'payroll_runs_ui_state').maybeSingle(),
                    supabase.from('operational_config').select('config_value').eq('config_key', 'payroll_runs_custom').maybeSingle(),
                    supabase.from('operational_config').select('config_key, config_value').like('config_key', 'payroll_run_state:%'),
                ]);
                if (cancelled) return;
                if (uiCfg?.config_value) {
                    const saved = uiCfg.config_value as any;
                    if (saved.novStatus) setNovPayrollStatus(saved.novStatus);
                    if (saved.novType) setNovPayrollType(saved.novType);
                    if (Array.isArray(saved.deletedIds)) setDeletedRunIds(saved.deletedIds);
                    if (Array.isArray(saved.unlockedIds)) setUnlockedPayrolls(saved.unlockedIds);
                }

                const stateByRunId = new Map<string, any>();
                (runStatesData || []).forEach((row: any) => {
                    const rid = String(row.config_key || '').replace('payroll_run_state:', '');
                    if (rid && row.config_value) stateByRunId.set(rid, row.config_value);
                });

                const { data: adjData } = await supabase
                    .from('payroll_adjustments')
                    .select('payroll_run_id, gross, bonus, arrears, expense_reimbursement, loan_recovery, salary_advance_recovery, actual_tds, lop, lop_reversal, other');
                const byRun = new Map<string, any[]>();
                (adjData || []).forEach((a: any) => {
                    const list = byRun.get(a.payroll_run_id) || [];
                    list.push(a);
                    byRun.set(a.payroll_run_id, list);
                });

                const summarizeSnapshot = (snap: any, fallbackAdjs: any[]) => {
                    const list = Array.isArray(snap?.adjustments) && snap.adjustments.length > 0 ? snap.adjustments : null;
                    if (list) {
                        const excluded = new Set((snap.excludedEmpIds || []).map((x: any) => String(x)));
                        const activeRows = list.filter((r: any) => !excluded.has(String(r.id)));
                        const grossNum = activeRows.reduce((s: number, a: any) => s + Number(a.gross || 0) + Number(a.bonus || 0) + Number(a.arrears || 0) + Number(a.expenseReimbursement || 0) + Number(a.lopReversal || 0) + Number(a.leaveEncashment || 0) + Number(a.other || 0), 0);
                        const dedNum = activeRows.reduce((s: number, a: any) => s + Number(a.loanRecovery || 0) + Number(a.salaryAdvanceRecovery || 0) + Number(a.actualTds || 0) + Number(a.lop || 0) + Number(a.profTax || 0) + Number(a.employeePF || 0), 0);
                        return { count: activeRows.length, grossNum, dedNum, netNum: Math.max(0, grossNum - dedNum) };
                    }
                    const grossNum = fallbackAdjs.reduce((s, a) => s + Number(a.gross || 0) + Number(a.bonus || 0) + Number(a.arrears || 0) + Number(a.expense_reimbursement || 0) + Number(a.lop_reversal || 0) + Number(a.other || 0), 0);
                    const dedNum = fallbackAdjs.reduce((s, a) => s + Number(a.loan_recovery || 0) + Number(a.salary_advance_recovery || 0) + Number(a.actual_tds || 0) + Number(a.lop || 0), 0);
                    return { count: fallbackAdjs.length || 1, grossNum, dedNum, netNum: Math.max(0, grossNum - dedNum) };
                };

                const mappedDb: PastPayroll[] = (runsData || []).map((r: any) => {
                    const adjs = byRun.get(r.id) || [];
                    const snap = stateByRunId.get(r.id);
                    const totals = summarizeSnapshot(snap, adjs);
                    const rawSt = String(snap?.status || r.status || 'Draft');
                    const uiSt: PastPayroll['status'] = (rawSt === 'Completed' || rawSt === 'Paid') ? 'Paid' : (rawSt === 'Processing' || rawSt === 'Locked') ? 'Locked' : 'Draft';
                    const dt = r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '/') + ', ' + new Date(r.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';
                    const modDt = snap?.updatedAt ? new Date(snap.updatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '/') + ', ' + new Date(snap.updatedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : dt;
                    const buArr = Array.isArray(snap?.selectedBUs) && snap.selectedBUs.length > 0 ? snap.selectedBUs : r.business_units;
                    return {
                        id: r.id,
                        month: snap?.selectedPayrollMonth || `${r.month} ${r.year}`,
                        businessUnit: Array.isArray(buArr) && buArr.length > 0 ? buArr.join(', ') : 'Mindinventory',
                        processedDate: dt || '-',
                        employeeCount: totals.count,
                        grossAmount: Math.round(totals.grossNum).toLocaleString('en-IN'),
                        totalDeductions: Math.round(totals.dedNum).toLocaleString('en-IN'),
                        holdAmount: '0',
                        employerContributions: Math.round(totals.grossNum * 0.03).toLocaleString('en-IN'),
                        netPay: Math.round(totals.netNum).toLocaleString('en-IN'),
                        status: uiSt,
                        createdBy: r.created_by || 'Super User',
                        createdAt: dt,
                        lastModifiedBy: r.created_by || 'Super User',
                        lastModifiedAt: modDt,
                        payrollType: snap?.uiPayrollType || 'Regular Monthly',
                        currentStep: snap?.currentStep || (uiSt === 'Locked' ? 6 : 2),
                    };
                });

                const customList: any[] = Array.isArray(customCfg?.config_value) ? customCfg.config_value : [];
                const mappedCustom: PastPayroll[] = customList.map((c: any) => {
                    const snap = stateByRunId.get(c.id);
                    const totals = summarizeSnapshot(snap, []);
                    const rawSt = String(snap?.status || c.status || 'Draft');
                    const uiSt: PastPayroll['status'] = (rawSt === 'Completed' || rawSt === 'Paid') ? 'Paid' : (rawSt === 'Processing' || rawSt === 'Locked') ? 'Locked' : 'Draft';
                    const dt = c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '/') + ', ' + new Date(c.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';
                    const buArr = Array.isArray(snap?.selectedBUs) && snap.selectedBUs.length > 0 ? snap.selectedBUs : null;
                    return {
                        id: c.id,
                        month: snap?.selectedPayrollMonth || c.month || 'July 2026',
                        businessUnit: buArr ? buArr.join(', ') : (c.businessUnit || 'Mindinventory'),
                        processedDate: dt || '-',
                        employeeCount: totals.count || 1,
                        grossAmount: Math.round(totals.grossNum).toLocaleString('en-IN'),
                        totalDeductions: Math.round(totals.dedNum).toLocaleString('en-IN'),
                        holdAmount: '0',
                        employerContributions: Math.round(totals.grossNum * 0.03).toLocaleString('en-IN'),
                        netPay: Math.round(totals.netNum).toLocaleString('en-IN'),
                        status: uiSt,
                        createdBy: c.createdBy || 'HR Manager',
                        createdAt: dt,
                        lastModifiedBy: c.createdBy || 'HR Manager',
                        lastModifiedAt: dt,
                        payrollType: snap?.uiPayrollType || c.payrollType || 'Regular Monthly',
                        currentStep: snap?.currentStep || (uiSt === 'Locked' ? 6 : 2),
                    };
                });

                setDbRuns([...mappedCustom, ...mappedDb]);
            } catch (e) {
                console.warn('Could not fetch payroll runs from Supabase:', e);
            }
        })();
        return () => { cancelled = true; };
    }, [view, runsRefreshTick]);

    const persistRunUiState = async (patch: Record<string, unknown>) => {
        try {
            const payload = {
                novStatus: novPayrollStatus,
                novType: novPayrollType,
                deletedIds: deletedRunIds,
                unlockedIds: unlockedPayrolls,
                ...patch,
            };
            await supabase.from('operational_config').upsert({
                config_key: 'payroll_runs_ui_state',
                config_value: payload,
                updated_at: new Date().toISOString(),
            }, { onConflict: 'config_key' });
        } catch (err) {
            console.warn('Could not persist payroll run UI state:', err);
        }
    };

    useEffect(() => {
        if (showUnlockModal) {
            setUnlockStep(3);
            setUnlockReason('');
        }
    }, [showUnlockModal]);

    const [searchTerm, setSearchTerm] = useState('');

    // Staging Lookup Filter fields (exact 3 fields on Staging Run Payroll)
    const FIELDS = [
        { name: 'Payroll Month', icon: Calendar },
        { name: 'Payroll Type', icon: FileText },
        { name: 'Status', icon: CheckCircle }
    ];

    // Lookup Filter States
    const [completedFilters, setCompletedFilters] = useState<any[]>([]);
    const [currentField, setCurrentField] = useState<string | null>(null);
    const [currentOperator, setCurrentOperator] = useState<string | null>(null);
    const [tempValues, setTempValues] = useState<string[]>([]);
    const [tempContainsText, setTempContainsText] = useState('');
    const [valSearchQuery, setValSearchQuery] = useState('');
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const dropdownRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Click outside hook
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const combinedPayrolls = useMemo<PastPayroll[]>(() => {
        const currentPayroll: PastPayroll = {
            id: 'Nov-2025-Pending',
            month: 'November 2025',
            businessUnit: 'Mindinventory, 300 Minds',
            processedDate: 'N/A',
            employeeCount: 452,
            grossAmount: '1,85,00,000',
            totalDeductions: '43,00,000',
            holdAmount: '1,50,000',
            employerContributions: '7,20,000',
            netPay: '1,42,00,000',
            status: novPayrollStatus,
            createdBy: 'Admin',
            createdAt: '28/Nov/2025, 10:30 AM',
            lastModifiedBy: 'HR Manager',
            lastModifiedAt: '29/Nov/2025, 04:15 PM',
            payrollType: novPayrollType,
            currentStep: novPayrollStatus === 'Locked' ? 6 : 2
        };
        const merged = [...dbRuns];
        const existingKeys = new Set(merged.map(r => `${r.month.toLowerCase()}|${(r.payrollType || 'Regular Monthly').toLowerCase()}`));
        [currentPayroll, ...MOCK_HISTORY].forEach(m => {
            const key = `${m.month.toLowerCase()}|${(m.payrollType || 'Regular Monthly').toLowerCase()}`;
            if (!existingKeys.has(key)) merged.push(m);
        });
        return merged.filter(r => !deletedRunIds.includes(r.id));
    }, [novPayrollStatus, novPayrollType, dbRuns, deletedRunIds]);

    const availableBUs = useMemo(() => {
        const s = new Set<string>(['Mindinventory', '300 Minds', 'CollabCRM', 'Dots & Boxes']);
        combinedPayrolls.forEach(p => p.businessUnit.split(',').forEach(b => { if (b.trim()) s.add(b.trim()); }));
        return Array.from(s).sort();
    }, [combinedPayrolls]);

    const getOptionsForField = (field: string) => {
        if (field === 'Status') {
            return ['Processing', 'Draft', 'Pending', 'Approved', 'Locked', 'Paid', 'Cancelled'];
        }
        if (field === 'Payroll Type') {
            return ['Regular Monthly', 'F&F Settlement', 'On-hold'];
        }

        const uniqueValues = new Set<string>();
        combinedPayrolls.forEach(p => {
            if (field === 'Payroll Month' && p.month) uniqueValues.add(p.month);
        });
        return Array.from(uniqueValues).filter(Boolean).sort();
    };

    const selectField = (field: string) => {
        setCurrentField(field);
        setCurrentOperator(null);
        setTempValues([]);
        setValSearchQuery('');
    };

    const selectOperator = (operator: string) => {
        setCurrentOperator(operator);
        setTempValues([]);
        setValSearchQuery('');
    };

    const toggleTempValue = (val: string) => {
        setTempValues(prev =>
            prev.includes(val) ? prev.filter(v => v !== val) : [...prev, val]
        );
    };

    const applyCurrentFilter = () => {
        if (currentField && currentOperator) {
            const vals = tempValues;
            if (vals.length > 0) {
                setCompletedFilters(prev => [
                    ...prev,
                    {
                        id: Math.random().toString(),
                        field: currentField,
                        operator: currentOperator,
                        values: vals
                    }
                ]);
                setCurrentField(null);
                setCurrentOperator(null);
                setTempValues([]);
                setTempContainsText('');
                setValSearchQuery('');
                setDropdownOpen(false);
            }
        }
    };

    const cancelCurrentFilter = () => {
        setCurrentField(null);
        setCurrentOperator(null);
        setTempValues([]);
        setTempContainsText('');
        setValSearchQuery('');
        setDropdownOpen(false);
    };

    const removeFilter = (id: string) => {
        setCompletedFilters(prev => prev.filter(f => f.id !== id));
    };

    const clearAllFilters = () => {
        setCompletedFilters([]);
        cancelCurrentFilter();
        setSearchTerm('');
    };

    const displayHistory = useMemo(() => {
        let filtered = [...combinedPayrolls];

        if (selectedBUs.length > 0) {
            filtered = filtered.filter(p => {
                const rowBUs = p.businessUnit.split(',').map(x => x.trim().toLowerCase());
                return selectedBUs.some(bu => rowBUs.includes(bu.toLowerCase()));
            });
        }

        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(p =>
                p.month.toLowerCase().includes(term) ||
                p.id.toLowerCase().includes(term) ||
                p.businessUnit.toLowerCase().includes(term)
            );
        }

        for (const filter of completedFilters) {
            filtered = filtered.filter(p => {
                let pValue = '';
                if (filter.field === 'Payroll Month') pValue = p.month || '';
                else if (filter.field === 'Payroll Type') pValue = p.payrollType || 'Regular Monthly';
                else if (filter.field === 'Status') pValue = p.status || '';

                const isMatch = filter.values.some((val: string) => val.toLowerCase() === pValue.toLowerCase());
                if (filter.operator === 'Is') return isMatch;
                if (filter.operator === 'Is not') return !isMatch;
                return true;
            });
        }

        if (sortBy !== 'none') {
            filtered.sort((a, b) => {
                let cmp = 0;
                if (sortBy === 'month') cmp = a.month.localeCompare(b.month);
                else if (sortBy === 'type') cmp = (a.payrollType || '').localeCompare(b.payrollType || '');
                else if (sortBy === 'status') cmp = a.status.localeCompare(b.status);
                else if (sortBy === 'employees') cmp = a.employeeCount - b.employeeCount;
                else if (sortBy === 'hold') cmp = parseCurrency(a.holdAmount || '0') - parseCurrency(b.holdAmount || '0');
                else if (sortBy === 'createdBy') cmp = a.createdBy.localeCompare(b.createdBy);
                else if (sortBy === 'modifiedBy') cmp = a.lastModifiedBy.localeCompare(b.lastModifiedBy);
                return sortDir === 'asc' ? cmp : -cmp;
            });
        }

        return filtered;
    }, [combinedPayrolls, selectedBUs, searchTerm, completedFilters, sortBy, sortDir]);

    const totalRunPages = Math.max(1, Math.ceil(displayHistory.length / recordsPerPage));
    const safeRunPage = Math.min(currentPage, totalRunPages);
    const paginatedHistory = displayHistory.slice((safeRunPage - 1) * recordsPerPage, safeRunPage * recordsPerPage);

    const kpiMetrics = useMemo(() => {
        const latest = combinedPayrolls[0];
        const totalCost = combinedPayrolls.reduce((s, r) => s + parseCurrency(r.grossAmount), 0);
        const totalHold = combinedPayrolls.filter(r => parseCurrency(r.holdAmount || '0') > 0).length;
        return {
            upcoming: latest?.month || 'December 2025',
            totalEmployees: latest?.employeeCount || 0,
            latestCycleShort: latest?.month ? `${latest.month.split(' ')[0].slice(0, 3)} ${latest.month.split(' ')[1] || ''}`.trim() : '-',
            totalCost,
            holdCount: totalHold,
        };
    }, [combinedPayrolls]);

    const toggleSort = (col: typeof sortBy) => {
        if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortBy(col); setSortDir('asc'); }
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'Paid':
            case 'Approved':
                return 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]';
            case 'Locked':
            case 'Pending':
                return 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]';
            case 'Processing':
                return 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]';
            case 'Draft':
                return 'bg-[#F9FAFB] text-[#475467] border-[#EAECF0]';
            case 'Cancelled':
            case 'Failed':
                return 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]';
            default:
                return 'bg-[#F9FAFB] text-[#475467] border-[#EAECF0]';
        }
    };

    const handleDeleteDraft = async (payroll: PastPayroll) => {
        if (payroll.id.startsWith('custom-')) {
            const { data: customCfg } = await supabase.from('operational_config').select('config_value').eq('config_key', 'payroll_runs_custom').maybeSingle();
            const existingCustoms: any[] = Array.isArray(customCfg?.config_value) ? customCfg.config_value : [];
            await supabase.from('operational_config').upsert({
                config_key: 'payroll_runs_custom',
                config_value: existingCustoms.filter(c => c.id !== payroll.id),
                updated_at: new Date().toISOString(),
            }, { onConflict: 'config_key' });
        } else if (!payroll.id.startsWith('PR-') && payroll.id !== 'Nov-2025-Pending') {
            await supabase.from('payroll_runs').delete().eq('id', payroll.id);
        }
        await supabase.from('operational_config').delete().eq('config_key', `payroll_run_state:${payroll.id}`);
        const nextDeleted = [...deletedRunIds, payroll.id];
        setDeletedRunIds(nextDeleted);
        setDbRuns(prev => prev.filter(r => r.id !== payroll.id));
        persistRunUiState({ deletedIds: nextDeleted });
        setShowDeleteModal(null);
    };

    const handleUnlockConfirm = () => {
        const logAction = async () => {
            const targetMonth = showUnlockModal === 'Nov 2025' ? 'November 2025' : (combinedPayrolls.find(p => p.id === showUnlockModal)?.month || showUnlockModal || 'Unknown Month');
            const uuid = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
            const { error } = await supabase.from('audit_logs').insert({
                id: uuid,
                action: `Unlocked Payroll Run for ${targetMonth} (Step ${unlockStep}) - Reason: ${unlockReason}`,
                user_name: 'HR Manager',
                severity: 'High',
                timestamp_label: new Date().toLocaleString()
            });
            if (error) console.error('Error saving unlock audit log:', error);
        };
        logAction();

        if (showUnlockModal === 'Nov 2025' || showUnlockModal === 'Nov-2025-Pending') {
            setNovPayrollStatus('Draft');
            persistRunUiState({ novStatus: 'Draft' });
            if (novPayrollType === 'Regular Monthly') {
                setWizardRunId(null);
                setWizardMonth('November 2025');
                setWizardPayrollType(novPayrollType);
                setWizardBU(['Mindinventory', '300 Minds']);
                setWizardInitialStep(unlockStep);
                setUnlockedRegularMonthly(true);
                setWizardReadOnly(false);
                setView('WIZARD');
            }
        } else if (showUnlockModal) {
            const payroll = combinedPayrolls.find(p => p.id === showUnlockModal);
            const nextUnlocked = [...unlockedPayrolls, showUnlockModal];
            setUnlockedPayrolls(nextUnlocked);
            persistRunUiState({ unlockedIds: nextUnlocked });
            if (payroll && !payroll.id.startsWith('PR-') && !payroll.id.startsWith('custom-')) {
                supabase.from('payroll_runs').update({ status: 'Draft' }).eq('id', payroll.id);
            }
            if (payroll) {
                supabase.from('operational_config').select('config_value').eq('config_key', `payroll_run_state:${payroll.id}`).maybeSingle().then(({ data }) => {
                    if (data?.config_value) {
                        supabase.from('operational_config').upsert({
                            config_key: `payroll_run_state:${payroll.id}`,
                            config_value: { ...(data.config_value as any), status: 'Draft', currentStep: unlockStep },
                            updated_at: new Date().toISOString(),
                        }, { onConflict: 'config_key' });
                    }
                });
                const bus = payroll.businessUnit.split(',').map(s => s.trim());
                setWizardRunId(payroll.id.startsWith('PR-') ? null : payroll.id);
                setWizardMonth(payroll.month);
                setWizardPayrollType(payroll.payrollType);
                setWizardBU(bus);
                setWizardInitialStep(unlockStep);
                setUnlockedRegularMonthly(true);
                setWizardReadOnly(false);
                setView('WIZARD');
            }
        }
        setShowUnlockModal(null);
    };

    const handleLockConfirm = () => {
        if (showLockModal === 'Nov 2025') {
            setNovPayrollStatus('Locked');
            persistRunUiState({ novStatus: 'Locked' });
        }
        setShowLockModal(null);
    };

    if (view === 'WIZARD') {
        return (
            <RunPayrollModal
                isPage={true}
                company={MOCK_COMPANIES[0]}
                onClose={() => { setRunsRefreshTick(t => t + 1); setView('HISTORY'); }}
                initialBusinessUnits={wizardBU}
                initialRunId={wizardRunId}
                initialMonth={wizardMonth}
                initialPayrollType={wizardPayrollType}
                onRunSaved={() => setRunsRefreshTick(t => t + 1)}
                readOnly={wizardReadOnly}
                onStatusChange={setNovPayrollStatus}
                onTypeChange={setNovPayrollType}
                initialStep={wizardInitialStep}
                unlockedRegularMonthly={unlockedRegularMonthly}
                onPayslipsReleased={ids => recordSentPayslips('Nov-2025-Pending', ids)}
                onViewPayroll={(month) => {
                    setRunsRefreshTick(t => t + 1);
                    setView('HISTORY');
                    setShowDetailsModal({
                        id: wizardRunId || 'PR-CURRENT',
                        month,
                        businessUnit: wizardBU.length ? wizardBU.join(', ') : 'Mindinventory, 300 Minds',
                        processedDate: '-',
                        employeeCount: 450,
                        grossAmount: '₹ 1.85 Cr',
                        totalDeductions: '₹ 43.00 L',
                        netPay: '₹ 1.42 Cr',
                        status: 'Paid',
                        createdBy: 'System',
                        lastModifiedBy: 'HR Manager',
                        payrollType: novPayrollType
                    });
                }}
            />
        );
    }

    if (showDetailsModal) {
        return <PayrollRunDetails payroll={showDetailsModal} onClose={() => setShowDetailsModal(null)} />;
    }

    return (
        <div className="min-h-full bg-[#F7F8FA] animate-in fade-in duration-300">
            {/* Breadcrumb Bar */}
            <div className="px-4 pt-3 pb-1 flex items-center gap-2 text-[13px]">
                <Home size={15} className="text-[#667085]" />
                <ChevronRight size={14} className="text-[#98A2B3]" />
                <span className="font-medium text-[#444CE7]">Payroll Runs</span>
            </div>

            <div className="w-full px-4 pt-2 pb-5 space-y-4">
                {/* Top 4 KPI Cards (Staging) */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white px-5 py-4 rounded-xl border border-[#EAECF0] shadow-2xs flex flex-col justify-between min-h-[104px]">
                        <p className="text-[13px] font-medium text-[#475467]">Upcoming Payroll</p>
                        <p className="text-[26px] leading-tight font-bold text-[#101828] mt-2">{kpiMetrics.upcoming}</p>
                    </div>

                    <div className="bg-white px-5 py-4 rounded-xl border border-[#EAECF0] shadow-2xs flex flex-col justify-between min-h-[104px]">
                        <div className="flex items-center gap-1.5">
                            <p className="text-[13px] font-medium text-[#475467]">Total Employees on Payroll</p>
                            <span className="group relative inline-flex items-center">
                                <Info size={14} className="text-[#98A2B3] cursor-help" />
                                <span className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-52 p-2 bg-[#101828] text-white text-[11px] rounded-lg shadow-lg z-30">
                                    Active employees included in the latest payroll cycle.
                                </span>
                            </span>
                        </div>
                        <div className="mt-2">
                            <p className="text-[26px] leading-tight font-bold text-[#101828]">{kpiMetrics.totalEmployees}</p>
                            <p className="text-[12px] text-[#667085]">({kpiMetrics.latestCycleShort})</p>
                        </div>
                    </div>

                    <div className="bg-white px-5 py-4 rounded-xl border border-[#EAECF0] shadow-2xs flex flex-col justify-between min-h-[104px]">
                        <p className="text-[13px] font-medium text-[#475467]">Total Payroll Cost (All Payroll Cycles)</p>
                        <p className="text-[26px] leading-tight font-bold text-[#101828] mt-2">₹ {Math.round(kpiMetrics.totalCost).toLocaleString('en-IN')}</p>
                    </div>

                    <div className="bg-white px-5 py-4 rounded-xl border border-[#EAECF0] shadow-2xs flex flex-col justify-between min-h-[104px]">
                        <p className="text-[13px] font-medium text-[#475467]">Payroll On-Hold (All Payroll Cycles)</p>
                        <div className="mt-2 flex items-center justify-between">
                            <p className="text-[26px] leading-tight font-bold text-[#101828]">{kpiMetrics.holdCount}</p>
                            <button
                                onClick={() => setShowOnHoldPanel(true)}
                                className="w-8 h-8 rounded-lg bg-[#F2F4F7] border border-[#EAECF0] text-[#667085] hover:text-[#101828] hover:bg-[#EAECF0] flex items-center justify-center transition-colors cursor-pointer"
                                title="View Payroll On-Hold Details"
                            >
                                <Eye size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Main Content Area: Payroll History */}
                <div className="bg-white border border-[#EAECF0] rounded-xl shadow-2xs flex flex-col">
                    {/* Card Header & Toolbar */}
                    <div className="px-5 py-4 flex flex-col gap-3.5 border-b border-[#EAECF0]">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <h2 className="text-[16px] font-semibold text-[#101828]">Payroll History</h2>
                                <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[12px] font-medium text-[#3538CD]">
                                    {displayHistory.length === 0 ? 0 : ((safeRunPage - 1) * recordsPerPage) + 1} - {Math.min(safeRunPage * recordsPerPage, displayHistory.length)} of {displayHistory.length} Runs
                                </span>
                            </div>

                            <div className="flex items-center gap-2.5">
                                {/* Select Business Unit Dropdown */}
                                <div className="relative" ref={buRef}>
                                    <button
                                        type="button"
                                        onClick={() => setBuDropdownOpen(o => !o)}
                                        className="flex items-center justify-between gap-3 min-w-[190px] px-3.5 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[13px] text-[#475467] hover:bg-[#F9FAFB] cursor-pointer"
                                    >
                                        <span className="truncate">
                                            {selectedBUs.length === 0
                                                ? 'Select Business Unit'
                                                : selectedBUs.length === 1
                                                    ? selectedBUs[0]
                                                    : `${selectedBUs.length} Business Units`}
                                        </span>
                                        <ChevronDown size={15} className="text-[#667085] shrink-0" />
                                    </button>
                                    {buDropdownOpen && (
                                        <div className="absolute right-0 top-full mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-[#EAECF0] z-50 overflow-hidden">
                                            <div className="p-2.5 border-b border-[#EAECF0]">
                                                <div className="relative">
                                                    <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
                                                    <input
                                                        type="text"
                                                        value={buSearch}
                                                        onChange={e => setBuSearch(e.target.value)}
                                                        placeholder="Search..."
                                                        className="w-full pl-8 pr-2.5 py-1.5 border border-[#D0D5DD] rounded-lg text-[12px] focus:outline-none focus:border-[#444CE7]"
                                                    />
                                                </div>
                                            </div>
                                            <div className="max-h-56 overflow-y-auto py-1">
                                                {availableBUs.filter(b => b.toLowerCase().includes(buSearch.toLowerCase())).map(bu => {
                                                    const checked = selectedBUs.includes(bu);
                                                    return (
                                                        <label key={bu} className="flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => {
                                                                    setSelectedBUs(prev => prev.includes(bu) ? prev.filter(x => x !== bu) : [...prev, bu]);
                                                                    setCurrentPage(1);
                                                                }}
                                                                className="rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] w-4 h-4 cursor-pointer"
                                                            />
                                                            <span className="truncate">{bu}</span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                            {selectedBUs.length > 0 && (
                                                <div className="px-3 py-2 border-t border-[#EAECF0] bg-[#F9FAFB] flex justify-end">
                                                    <button onClick={() => setSelectedBUs([])} className="text-[12px] font-medium text-[#444CE7] hover:underline cursor-pointer">Clear</button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={() => { setWizardRunId(null); setWizardMonth(undefined); setWizardPayrollType(undefined); setWizardBU([]); setWizardReadOnly(false); setWizardInitialStep(1); setUnlockedRegularMonthly(false); setView('WIZARD'); }}
                                    className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium transition-colors cursor-pointer"
                                >
                                    Initiate Payroll
                                </button>

                                {/* 3-Dots View Options */}
                                <div className="relative" ref={viewOptionsRef}>
                                    <button
                                        type="button"
                                        onClick={() => { setViewOptionsOpen(v => !v); setViewOptionsSub('main'); }}
                                        className="w-9 h-9 border border-[#D0D5DD] rounded-lg bg-white text-[#475467] hover:bg-[#F9FAFB] flex items-center justify-center cursor-pointer"
                                        title="View Options"
                                    >
                                        <MoreVertical size={16} />
                                    </button>
                                    {viewOptionsOpen && (
                                        <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-[#EAECF0] z-50 py-1.5 text-[13px]">
                                            {viewOptionsSub === 'main' && (
                                                <div>
                                                    <button onClick={() => setViewOptionsSub('columns')} className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-[#F9FAFB] text-[#344054]">
                                                        <span className="flex items-center gap-2"><Columns size={14} className="text-[#667085]" /> Table Columns</span>
                                                        <span className="text-[11px] text-[#667085]">{runCols.filter(c => c.visible).length} shown</span>
                                                    </button>
                                                    <button onClick={() => setViewOptionsSub('sort')} className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-[#F9FAFB] text-[#344054]">
                                                        <span className="flex items-center gap-2"><ArrowUpDown size={14} className="text-[#667085]" /> Sort</span>
                                                        <span className="text-[11px] text-[#667085] capitalize">{sortBy}</span>
                                                    </button>
                                                    <button onClick={() => setViewOptionsSub('perPage')} className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-[#F9FAFB] text-[#344054]">
                                                        <span className="flex items-center gap-2"><FileText size={14} className="text-[#667085]" /> Records Per Page</span>
                                                        <span className="text-[11px] text-[#667085]">{recordsPerPage}</span>
                                                    </button>
                                                </div>
                                            )}
                                            {viewOptionsSub === 'columns' && (
                                                <div>
                                                    <button onClick={() => setViewOptionsSub('main')} className="w-full px-3.5 py-2 text-left text-[12px] font-semibold text-[#444CE7] border-b border-[#EAECF0] flex items-center gap-1.5">
                                                        <ChevronLeft size={14} /> Table Columns
                                                    </button>
                                                    <div className="max-h-60 overflow-y-auto py-1">
                                                        {runCols.map(c => (
                                                            <label key={c.id} className="flex items-center gap-2 px-3.5 py-1.5 hover:bg-[#F9FAFB] cursor-pointer text-[12.5px] text-[#344054]">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={c.visible}
                                                                    onChange={() => setRunCols(prev => prev.map(x => x.id === c.id ? { ...x, visible: !x.visible } : x))}
                                                                    className="rounded border-[#D0D5DD] text-[#444CE7] w-3.5 h-3.5"
                                                                />
                                                                <span>{c.label}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {viewOptionsSub === 'sort' && (
                                                <div>
                                                    <button onClick={() => setViewOptionsSub('main')} className="w-full px-3.5 py-2 text-left text-[12px] font-semibold text-[#444CE7] border-b border-[#EAECF0] flex items-center gap-1.5">
                                                        <ChevronLeft size={14} /> Sort By
                                                    </button>
                                                    {[
                                                        { id: 'none', label: 'None' },
                                                        { id: 'month', label: 'Payroll Month' },
                                                        { id: 'type', label: 'Payroll Type' },
                                                        { id: 'status', label: 'Status' },
                                                        { id: 'employees', label: 'Employees' },
                                                        { id: 'hold', label: 'Total Hold Amount' },
                                                        { id: 'createdBy', label: 'Created by' },
                                                        { id: 'modifiedBy', label: 'Last Modified by' },
                                                    ].map(opt => (
                                                        <button
                                                            key={opt.id}
                                                            onClick={() => { setSortBy(opt.id as any); setViewOptionsOpen(false); }}
                                                            className={`w-full px-3.5 py-2 text-left hover:bg-[#F9FAFB] flex justify-between ${sortBy === opt.id ? 'text-[#444CE7] font-semibold' : 'text-[#344054]'}`}
                                                        >
                                                            <span>{opt.label}</span>
                                                            {sortBy === opt.id && <Check size={14} />}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                            {viewOptionsSub === 'perPage' && (
                                                <div>
                                                    <button onClick={() => setViewOptionsSub('main')} className="w-full px-3.5 py-2 text-left text-[12px] font-semibold text-[#444CE7] border-b border-[#EAECF0] flex items-center gap-1.5">
                                                        <ChevronLeft size={14} /> Records Per Page
                                                    </button>
                                                    {[10, 25, 50, 100].map(n => (
                                                        <button
                                                            key={n}
                                                            onClick={() => { setRecordsPerPage(n); setCurrentPage(1); setViewOptionsOpen(false); }}
                                                            className={`w-full px-3.5 py-2 text-left hover:bg-[#F9FAFB] flex justify-between ${recordsPerPage === n ? 'text-[#444CE7] font-semibold' : 'text-[#344054]'}`}
                                                        >
                                                            <span>{n} rows</span>
                                                            {recordsPerPage === n && <Check size={14} />}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Filter Results Bar + Filter Button */}
                        <div className="flex items-center gap-2.5">
                            <div className="relative flex-1" ref={dropdownRef}>
                                <div
                                    onClick={() => {
                                        setDropdownOpen(true);
                                        inputRef.current?.focus();
                                    }}
                                    className="w-full flex flex-wrap items-center gap-2 px-3 py-1.5 bg-white border border-[#D0D5DD] rounded-lg text-[13px] min-h-[38px] focus-within:ring-2 focus-within:ring-[#444CE7]/15 focus-within:border-[#444CE7] transition-all cursor-text pr-9"
                                >
                                    <Search className="h-4 w-4 text-[#98A2B3] shrink-0" />

                                    {completedFilters.map(filter => {
                                        const fObj = FIELDS.find(f => f.name === filter.field);
                                        const FIcon = fObj?.icon;
                                        return (
                                            <div key={filter.id} className="flex items-center gap-1 bg-[#F9FAFB] border border-[#EAECF0] rounded-md px-2 py-0.5 text-[12px] font-medium text-[#344054]">
                                                {FIcon && <FIcon size={12} className="text-[#667085]" />}
                                                <span>{filter.field}</span>
                                                <span className="text-[#667085]">{filter.operator}</span>
                                                <span className="bg-white border border-[#EAECF0] px-1.5 rounded text-[#101828] max-w-[140px] truncate">{filter.values.join(', ')}</span>
                                                <button onClick={(e) => { e.stopPropagation(); removeFilter(filter.id); }} className="ml-0.5 text-[#98A2B3] hover:text-[#475467]">
                                                    <X size={12} />
                                                </button>
                                            </div>
                                        );
                                    })}

                                    {currentField && (
                                        <span className="bg-[#EEF4FF] border border-[#C7D7FE] rounded px-2 py-0.5 text-[12px] font-medium text-[#3538CD]">{currentField}</span>
                                    )}
                                    {currentOperator && (
                                        <span className="bg-[#F2F4F7] border border-[#EAECF0] rounded px-1.5 py-0.5 text-[12px] text-[#475467]">{currentOperator}</span>
                                    )}

                                    <input
                                        ref={inputRef}
                                        type="text"
                                        value={currentField && currentOperator ? valSearchQuery : searchTerm}
                                        onChange={(e) => {
                                            if (currentField && currentOperator) setValSearchQuery(e.target.value);
                                            else { setSearchTerm(e.target.value); setDropdownOpen(false); setCurrentPage(1); }
                                        }}
                                        placeholder={completedFilters.length === 0 && !currentField ? 'Filter Results...' : 'Select...'}
                                        className="flex-1 min-w-[120px] bg-transparent border-none outline-none text-[#101828] text-[13px] py-0.5 placeholder-[#98A2B3] focus:ring-0 p-0"
                                    />

                                    {(completedFilters.length > 0 || currentField || searchTerm) && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); clearAllFilters(); }}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#98A2B3] hover:text-[#475467] rounded-full"
                                        >
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>

                                {/* Lookup Filter Popover */}
                                {dropdownOpen && (
                                    <div className="absolute top-full left-0 mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-[#EAECF0] z-50 py-1.5">
                                        {!currentField && (
                                            <div className="py-1">
                                                {FIELDS.map(f => (
                                                    <button
                                                        key={f.name}
                                                        onClick={() => selectField(f.name)}
                                                        className="w-full text-left px-3.5 py-2 text-[13px] text-[#344054] hover:bg-[#F9FAFB] flex items-center gap-2.5 cursor-pointer"
                                                    >
                                                        <f.icon size={15} className="text-[#667085]" />
                                                        <span>{f.name}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {currentField && !currentOperator && (
                                            <div className="py-1">
                                                <div className="px-3.5 py-1 text-[11px] font-medium text-[#667085] border-b border-[#EAECF0] mb-1">Condition for {currentField}</div>
                                                {['Is', 'Is not'].map(op => (
                                                    <button
                                                        key={op}
                                                        onClick={() => selectOperator(op)}
                                                        className="w-full text-left px-3.5 py-2 text-[13px] text-[#344054] hover:bg-[#F9FAFB] flex items-center gap-2.5 cursor-pointer"
                                                    >
                                                        <span className="w-4 text-center font-mono text-xs text-[#667085]">{op === 'Is' ? '=' : '≠'}</span>
                                                        <span>{op}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {currentField && currentOperator && (
                                            <div className="flex flex-col max-h-[290px]">
                                                <div className="px-3.5 py-1.5 text-[11px] font-medium text-[#667085] border-b border-[#EAECF0]">{currentField} · {currentOperator}</div>
                                                <div className="p-2 border-b border-[#EAECF0]">
                                                    <input
                                                        type="text"
                                                        placeholder="Search values..."
                                                        value={valSearchQuery}
                                                        onChange={(e) => setValSearchQuery(e.target.value)}
                                                        className="w-full px-2.5 py-1.5 bg-[#F9FAFB] border border-[#D0D5DD] rounded-lg text-xs focus:outline-none focus:border-[#444CE7]"
                                                    />
                                                </div>
                                                <div className="overflow-y-auto flex-1 py-1 max-h-[160px]">
                                                    {(() => {
                                                        const opts = getOptionsForField(currentField);
                                                        const filteredOpts = opts.filter(opt => opt.toLowerCase().includes(valSearchQuery.toLowerCase()));
                                                        if (filteredOpts.length === 0) return <div className="px-3.5 py-2 text-xs text-[#98A2B3]">No values found</div>;
                                                        return filteredOpts.map(opt => (
                                                            <label key={opt} className="w-full flex items-center gap-2 px-3.5 py-1.5 text-[12.5px] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={tempValues.includes(opt)}
                                                                    onChange={() => toggleTempValue(opt)}
                                                                    className="rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] w-3.5 h-3.5 cursor-pointer"
                                                                />
                                                                <span>{opt}</span>
                                                            </label>
                                                        ));
                                                    })()}
                                                </div>
                                                <div className="p-2 bg-[#F9FAFB] border-t border-[#EAECF0] flex justify-end gap-2">
                                                    <button onClick={cancelCurrentFilter} className="px-2.5 py-1 text-xs text-[#475467] font-medium">Cancel</button>
                                                    <button
                                                        onClick={() => { applyCurrentFilter(); setCurrentPage(1); }}
                                                        disabled={tempValues.length === 0}
                                                        className="px-3 py-1 bg-[#444CE7] text-white text-xs font-medium rounded-md hover:bg-[#3538CD] disabled:opacity-50"
                                                    >
                                                        Apply
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => { setDropdownOpen(true); inputRef.current?.focus(); }}
                                className="px-4 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
                            >
                                Filter
                            </button>
                        </div>
                    </div>

                    {/* 14-Column History Table (Staging) */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-[12.5px] border-collapse">
                            <thead className="bg-white text-[11.5px] font-medium text-[#475467] border-b border-[#EAECF0]">
                                <tr>
                                    {isRunColVisible('no') && <th className="px-3 py-3 whitespace-nowrap">No.</th>}
                                    {isRunColVisible('month') && (
                                        <th className="px-3 py-3 whitespace-nowrap">
                                            <button onClick={() => toggleSort('month')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                                                Payroll Month <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                            </button>
                                        </th>
                                    )}
                                    {isRunColVisible('bu') && <th className="px-3 py-3 whitespace-nowrap">Business Unit</th>}
                                    {isRunColVisible('type') && (
                                        <th className="px-3 py-3 whitespace-nowrap">
                                            <button onClick={() => toggleSort('type')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                                                Payroll Type <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                            </button>
                                        </th>
                                    )}
                                    {isRunColVisible('status') && (
                                        <th className="px-3 py-3 whitespace-nowrap">
                                            <button onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                                                Status <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                            </button>
                                        </th>
                                    )}
                                    {isRunColVisible('employees') && (
                                        <th className="px-3 py-3 whitespace-nowrap">
                                            <button onClick={() => toggleSort('employees')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                                                Employees <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                            </button>
                                        </th>
                                    )}
                                    {isRunColVisible('gross') && <th className="px-3 py-3 whitespace-nowrap">Total Gross (₹)</th>}
                                    {isRunColVisible('deductions') && <th className="px-3 py-3 whitespace-nowrap">Total Employee Deductions (₹)</th>}
                                    {isRunColVisible('hold') && (
                                        <th className="px-3 py-3 whitespace-nowrap">
                                            <button onClick={() => toggleSort('hold')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                                                Total Hold Amount (₹) <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                            </button>
                                        </th>
                                    )}
                                    {isRunColVisible('employer') && <th className="px-3 py-3 whitespace-nowrap">Total Employer Contributions (₹)</th>}
                                    {isRunColVisible('net') && <th className="px-3 py-3 whitespace-nowrap">Net Payout (₹)</th>}
                                    {isRunColVisible('createdBy') && (
                                        <th className="px-3 py-3 whitespace-nowrap">
                                            <button onClick={() => toggleSort('createdBy')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                                                Created by <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                            </button>
                                        </th>
                                    )}
                                    {isRunColVisible('modifiedBy') && (
                                        <th className="px-3 py-3 whitespace-nowrap">
                                            <button onClick={() => toggleSort('modifiedBy')} className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer">
                                                Last Modified by <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                            </button>
                                        </th>
                                    )}
                                    {isRunColVisible('actions') && <th className="px-3 py-3 text-center whitespace-nowrap">Actions</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EAECF0]">
                                {paginatedHistory.length === 0 ? (
                                    <tr>
                                        <td colSpan={14} className="px-6 py-12 text-center text-[#667085]">No payroll runs match your current filters.</td>
                                    </tr>
                                ) : paginatedHistory.map((payroll, idx) => {
                                    const rowNo = (safeRunPage - 1) * recordsPerPage + idx + 1;
                                    const shortMonth = (() => {
                                        const parts = payroll.month.split(' ');
                                        return parts.length >= 2 ? `${parts[0].slice(0, 3)} ${parts[1]}` : payroll.month;
                                    })();
                                    const rowStatus = payroll.id === 'Nov-2025-Pending' ? novPayrollStatus : payroll.status;
                                    const rowType = payroll.id === 'Nov-2025-Pending' ? novPayrollType : (payroll.payrollType || 'Regular Monthly');
                                    const busList = payroll.businessUnit.split(',').map(s => s.trim()).filter(Boolean);

                                    return (
                                        <tr key={payroll.id} className="hover:bg-[#F9FAFB] transition-colors">
                                            {isRunColVisible('no') && <td className="px-3 py-3 text-[#475467]">{rowNo}</td>}
                                            {isRunColVisible('month') && (
                                                <td className="px-3 py-3 font-semibold text-[#101828] whitespace-nowrap">{shortMonth}</td>
                                            )}
                                            {isRunColVisible('bu') && (
                                                <td className="px-3 py-3 text-[#475467]">{payroll.businessUnit}</td>
                                            )}
                                            {isRunColVisible('type') && (
                                                <td className="px-3 py-3 text-[#475467] whitespace-nowrap">{rowType}</td>
                                            )}
                                            {isRunColVisible('status') && (
                                                <td className="px-3 py-3 whitespace-nowrap">
                                                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border ${getStatusStyle(rowStatus)}`}>
                                                        {rowStatus}
                                                    </span>
                                                </td>
                                            )}
                                            {isRunColVisible('employees') && (
                                                <td className="px-3 py-3 text-[#344054]">{payroll.employeeCount}</td>
                                            )}
                                            {isRunColVisible('gross') && (
                                                <td className="px-3 py-3 text-[#101828] font-medium whitespace-nowrap">{fmtPlainInr(payroll.grossAmount)}</td>
                                            )}
                                            {isRunColVisible('deductions') && (
                                                <td className="px-3 py-3 text-[#101828] font-medium whitespace-nowrap">{fmtPlainInr(payroll.totalDeductions)}</td>
                                            )}
                                            {isRunColVisible('hold') && (
                                                <td className="px-3 py-3 text-[#101828] font-medium whitespace-nowrap">{fmtPlainInr(payroll.holdAmount || '0')}</td>
                                            )}
                                            {isRunColVisible('employer') && (
                                                <td className="px-3 py-3 text-[#101828] font-medium whitespace-nowrap">{fmtPlainInr(payroll.employerContributions || '0')}</td>
                                            )}
                                            {isRunColVisible('net') && (
                                                <td className="px-3 py-3 text-[#101828] font-medium whitespace-nowrap">{fmtPlainInr(payroll.netPay)}</td>
                                            )}
                                            {isRunColVisible('createdBy') && (
                                                <td className="px-3 py-3 whitespace-nowrap">
                                                    <div className="text-[12px] font-medium text-[#101828]">{payroll.createdBy}</div>
                                                    {payroll.createdAt && <div className="text-[10.5px] text-[#667085]">{payroll.createdAt}</div>}
                                                </td>
                                            )}
                                            {isRunColVisible('modifiedBy') && (
                                                <td className="px-3 py-3 whitespace-nowrap">
                                                    <div className="text-[12px] font-medium text-[#101828]">{payroll.lastModifiedBy}</div>
                                                    {payroll.lastModifiedAt && <div className="text-[10.5px] text-[#667085]">{payroll.lastModifiedAt}</div>}
                                                </td>
                                            )}
                                            {isRunColVisible('actions') && (
                                                <td className="px-3 py-3 whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        {rowStatus === 'Locked' && (
                                                            <>
                                                                <button
                                                                    onClick={() => setShowDetailsModal({ ...payroll, status: rowStatus })}
                                                                    className="p-1.5 rounded-lg text-[#475467] hover:text-[#444CE7] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
                                                                    title="View"
                                                                >
                                                                    <Eye size={16} />
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        setWizardRunId(payroll.id.startsWith('PR-') || payroll.id === 'Nov-2025-Pending' ? null : payroll.id);
                                                                        setWizardMonth(payroll.month);
                                                                        setWizardPayrollType(payroll.payrollType);
                                                                        setWizardBU(busList);
                                                                        setWizardInitialStep(6);
                                                                        setUnlockedRegularMonthly(false);
                                                                        setWizardReadOnly(false);
                                                                        setView('WIZARD');
                                                                    }}
                                                                    className="p-1.5 rounded-lg text-[#475467] hover:text-[#444CE7] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
                                                                    title="Disburse"
                                                                >
                                                                    <Coins size={16} />
                                                                </button>
                                                                <button
                                                                    onClick={() => setShowUnlockModal(payroll.id === 'Nov-2025-Pending' ? 'Nov 2025' : payroll.id)}
                                                                    className="p-1.5 rounded-lg text-[#475467] hover:text-[#B54708] hover:bg-[#FFFAEB] transition-colors cursor-pointer"
                                                                    title="Unlock"
                                                                >
                                                                    <Lock size={16} />
                                                                </button>
                                                                <button
                                                                    onClick={() => setShowDownloadModal(payroll)}
                                                                    className="p-1.5 rounded-lg text-[#475467] hover:text-[#101828] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
                                                                    title="Download Reports"
                                                                >
                                                                    <ArrowDownCircle size={16} />
                                                                </button>
                                                            </>
                                                        )}
                                                        {rowStatus === 'Paid' && (
                                                            <>
                                                                <button
                                                                    onClick={() => setShowDetailsModal({ ...payroll, status: rowStatus })}
                                                                    className="p-1.5 rounded-lg text-[#475467] hover:text-[#444CE7] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
                                                                    title="View"
                                                                >
                                                                    <Eye size={16} />
                                                                </button>
                                                                <button
                                                                    onClick={() => setShowDownloadModal(payroll)}
                                                                    className="p-1.5 rounded-lg text-[#475467] hover:text-[#101828] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
                                                                    title="Download Reports"
                                                                >
                                                                    <ArrowDownCircle size={16} />
                                                                </button>
                                                            </>
                                                        )}
                                                        {rowStatus !== 'Locked' && rowStatus !== 'Paid' && (
                                                            <>
                                                                <button
                                                                    onClick={() => {
                                                                        setWizardRunId(payroll.id.startsWith('PR-') || payroll.id === 'Nov-2025-Pending' ? null : payroll.id);
                                                                        setWizardMonth(payroll.month);
                                                                        setWizardPayrollType(payroll.payrollType);
                                                                        setWizardBU(busList);
                                                                        setWizardInitialStep(payroll.currentStep || 1);
                                                                        setUnlockedRegularMonthly(false);
                                                                        setWizardReadOnly(false);
                                                                        setView('WIZARD');
                                                                    }}
                                                                    className="p-1.5 rounded-lg text-[#475467] hover:text-[#444CE7] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
                                                                    title="Edit Draft"
                                                                >
                                                                    <Edit2 size={16} />
                                                                </button>
                                                                <button
                                                                    onClick={() => setShowDeleteModal(payroll)}
                                                                    className="p-1.5 rounded-lg text-[#475467] hover:text-[#B42318] hover:bg-[#FEF3F2] transition-colors cursor-pointer"
                                                                    title="Delete Draft"
                                                                >
                                                                    <Trash2 size={16} />
                                                                </button>
                                                                <button
                                                                    onClick={() => setShowDownloadModal(payroll)}
                                                                    className="p-1.5 rounded-lg text-[#475467] hover:text-[#101828] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
                                                                    title="Download Reports"
                                                                >
                                                                    <ArrowDownCircle size={16} />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Staging Footer Pagination */}
                    <div className="px-5 py-3.5 border-t border-[#EAECF0] bg-white flex flex-wrap justify-between items-center gap-3 text-[13px] text-[#475467]">
                        <div className="flex items-center gap-2">
                            <span>Records Per Page</span>
                            <select
                                value={recordsPerPage}
                                onChange={e => { setRecordsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                                className="px-2.5 py-1 border border-[#D0D5DD] rounded-lg bg-white text-[#101828] text-[13px] focus:outline-none"
                            >
                                {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={safeRunPage === 1}
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB] disabled:opacity-40 cursor-pointer"
                            >
                                <ChevronLeft size={14} /> Previous
                            </button>
                            {Array.from({ length: totalRunPages }, (_, i) => i + 1).map(n => (
                                <button
                                    key={n}
                                    onClick={() => setCurrentPage(n)}
                                    className={`min-w-[32px] h-8 rounded-lg text-[13px] font-medium cursor-pointer ${n === safeRunPage ? 'bg-[#444CE7] text-white' : 'text-[#475467] hover:bg-[#F9FAFB]'}`}
                                >
                                    {n}
                                </button>
                            ))}
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalRunPages, p + 1))}
                                disabled={safeRunPage === totalRunPages}
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB] disabled:opacity-40 cursor-pointer"
                            >
                                Next <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Delete Draft Confirmation Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-[#EAECF0]">
                        <div className="flex items-start justify-between mb-3">
                            <div className="w-10 h-10 rounded-full bg-[#FEF3F2] text-[#D92D20] flex items-center justify-center">
                                <AlertTriangle size={20} />
                            </div>
                            <button onClick={() => setShowDeleteModal(null)} className="text-[#667085] hover:text-[#101828] p-1">
                                <X size={18} />
                            </button>
                        </div>
                        <h3 className="text-[16px] font-semibold text-[#101828]">Delete Payroll Run</h3>
                        <p className="text-[13px] text-[#475467] mt-1.5">
                            Are you sure you want to delete the draft payroll run for <span className="font-semibold text-[#101828]">{showDeleteModal.month}</span>? This action cannot be undone.
                        </p>
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setShowDeleteModal(null)} className="flex-1 py-2 border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB]">Cancel</button>
                            <button onClick={() => handleDeleteDraft(showDeleteModal)} className="flex-1 py-2 bg-[#D92D20] text-white rounded-lg text-[13px] font-medium hover:bg-[#B42318]">Delete</button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- OVERLAYS / MODALS --- */}

            {/* Payroll Alerts Modal */}
            <PayrollAlertsModal
                isOpen={showAlertsModal}
                onClose={() => setShowAlertsModal(false)}
            />

            <PayrollOnHoldPanel
                isOpen={showOnHoldPanel}
                onClose={() => setShowOnHoldPanel(false)}
                userRole={userRole}
            />

            {/* Form 24Q Details Modal */}
            {showForm24QModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <Form24QModalContent onClose={() => setShowForm24QModal(false)} />
                </div>
            )}

            {/* Distribute Form 16 Modal */}
            {showForm16Modal && (
                <DistributeForm16Modal onClose={() => setShowForm16Modal(false)} />
            )}

            {/* Import Employees Modal */}
            <ImportEmployeesRunsModal
                isOpen={showImportModal}
                onClose={() => setShowImportModal(false)}
            />

            {/* Unlock Confirmation */}
            {showUnlockModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-y-auto max-h-[90vh] p-8 text-center border-t-8 border-blue-600 scrollbar-none">
                        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Unlock size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Unlock Payroll Run</h3>
                        <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                            Select the step from which you want to unlock. Steps following the selected step will also be unlocked.
                        </p>

                        {/* Step Selection List */}
                        <div className="text-left mb-6">
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Select Step to Unlock from</label>
                            <div className="space-y-2">
                                {[
                                    { num: 1, name: 'Period & Employees' },
                                    { num: 2, name: 'Attendance & Time Data' },
                                    { num: 3, name: 'Salary Adjustments' },
                                    { num: 4, name: 'Review & Verify' },
                                ].map((step) => {
                                    const isSelected = unlockStep === step.num;
                                    return (
                                        <button
                                            key={step.num}
                                            type="button"
                                            onClick={() => setUnlockStep(step.num)}
                                            className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${isSelected
                                                ? 'border-blue-200 bg-blue-50/50 shadow-sm'
                                                : 'border-slate-100 hover:bg-slate-50'
                                                }`}
                                        >
                                            <div className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center font-bold text-xs transition-colors ${isSelected
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-slate-100 text-slate-500'
                                                }`}>
                                                {step.num}
                                            </div>
                                            <div className="flex-1">
                                                <p className={`text-xs font-bold ${isSelected ? 'text-blue-800' : 'text-slate-700'}`}>
                                                    {step.name}
                                                </p>
                                                {isSelected && (
                                                    <p className="text-[10px] text-blue-500 font-medium mt-0.5">
                                                        Unlocks steps {step.num} to 4
                                                    </p>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Reason Field */}
                        <div className="text-left mb-6">
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Reason for Unlocking <span className="text-rose-500">*</span></label>
                            <textarea
                                value={unlockReason}
                                onChange={(e) => setUnlockReason(e.target.value.slice(0, 200))}
                                placeholder="Enter reason for unlocking this payroll (e.g. attendance corrections)..."
                                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 min-h-[60px] resize-none"
                            />
                            <div className="flex justify-end mt-1">
                                <span className={`text-[10px] font-bold ${unlockReason.length >= 190 ? 'text-rose-500' : 'text-slate-400'}`}>
                                    {unlockReason.length}/200
                                </span>
                            </div>
                        </div>

                        {/* Buttons */}
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowUnlockModal(null)}
                                className="flex-1 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleUnlockConfirm}
                                disabled={!unlockReason.trim()}
                                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Unlock size={18} /> Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Lock Confirmation (for draft) */}
            {showLockModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden p-8 text-center border-t-8 border-indigo-600">
                        <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Lock size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Lock Payroll Cycle?</h3>
                        <p className="text-sm text-slate-500 mb-8 leading-relaxed">
                            You are about to lock the payroll for <strong>{showLockModal}</strong>. Once locked, the calculations will be finalized and bank files will be generated.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowLockModal(null)}
                                className="flex-1 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleLockConfirm}
                                className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2"
                            >
                                <Lock size={18} /> Finalize & Lock
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Download Options Modal */}
            {showDownloadModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col px-4">
                        <div className="py-4 border-b border-slate-200 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-slate-800">Download Reports: {showDownloadModal.month}</h3>
                            <button onClick={() => setShowDownloadModal(null)} aria-label="Close" className="p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors">
                                <X size={22} />
                            </button>
                        </div>
                        <div className="py-4 space-y-4">
                            <div className="flex items-center gap-4 p-4 border border-slate-200 rounded-xl">
                                <div className="w-11 h-11 shrink-0 flex items-center justify-center border border-slate-200 rounded-lg bg-white text-orange-500"><FileText size={20} /></div>
                                <p className="flex-1 text-base font-semibold text-slate-800">Bank disbursal sheet</p>
                                <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors">
                                    <ArrowDownCircle size={16} /> Download
                                </button>
                            </div>
                            <div className="flex items-center gap-4 p-4 border border-slate-200 rounded-xl">
                                <div className="w-11 h-11 shrink-0 flex items-center justify-center border border-slate-200 rounded-lg bg-white text-purple-500"><FileText size={20} /></div>
                                <p className="flex-1 text-base font-semibold text-slate-800">Generate & distribute payslips & taxslips</p>
                                <button
                                    onClick={() => { setShowDetailsModal(showDownloadModal); setShowDownloadModal(null); }}
                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
                                >
                                    <Send size={16} /> Send
                                </button>
                            </div>
                            <div className="flex items-center gap-4 p-4 border border-slate-200 rounded-xl">
                                <div className="w-11 h-11 shrink-0 flex items-center justify-center border border-slate-200 rounded-lg bg-white text-emerald-500"><FileText size={20} /></div>
                                <p className="flex-1 text-base font-semibold text-slate-800">Salary register</p>
                                <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors">
                                    <ArrowDownCircle size={16} /> Download
                                </button>
                            </div>
                        </div>
                        <div className="pt-2 pb-4 flex justify-end">
                            <button onClick={() => setShowDownloadModal(null)} className="px-5 py-2.5 border border-slate-300 text-slate-700 font-semibold text-sm rounded-lg hover:bg-slate-50 transition-colors">Close</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Send Payslips & Taxslips — employee selection */}
            {sendPayslipsFor && (
                <SendPayslipsModal
                    payroll={sendPayslipsFor}
                    previouslySentIds={sentPayslipsByPayroll[sendPayslipsFor.id] || []}
                    onClose={() => setSendPayslipsFor(null)}
                    onSent={ids => recordSentPayslips(sendPayslipsFor.id, ids)}
                />
            )}

        </div>
    );
};

interface ImportEmployeesRunsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onImportSuccess?: () => void;
}

const ImportEmployeesRunsModal: React.FC<ImportEmployeesRunsModalProps> = ({ isOpen, onClose, onImportSuccess }) => {
    const [step, setStep] = useState(1);
    const [file, setFile] = useState<File | null>(null);
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [sendOnboarding, setSendOnboarding] = useState(false);
    const [importMethod, setImportMethod] = useState<'sample' | 'another'>('sample');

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
            setIsSaving(false);
            setSuccessCount(0);
            setFailureCount(0);
            setFailedRecords([]);
            setSendOnboarding(false);
            setImportMethod('sample');
        }
    }, [isOpen]);

    const handleFileDrop = (droppedFile: File) => {
        setFile(droppedFile);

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
        reader.readAsArrayBuffer(droppedFile);
    };

    if (!isOpen) return null;

    const handleDownloadSample = async () => {
        const headers = [
            "Sr. No.",
            "Payroll Type",
            "Payroll Month",
            "Business Unit",
            "Employee Name",
            "Employee Code",
            "Designation",
            "Department",
            "Status",
            "Absent (Days)",
            "Present (Days)",
            "Paid Leaves (Days)",
            "Unpaid Leaves (Days)",
            "LOP Days",
            "Payable Days",
            "Basic Salary",
            "HRA",
            "Conveyance Allowance",
            "Medical Allowance",
            "Statutory Bonus",
            "Professional Allowance",
            "PF Admin Charges (Employer)",
            "EDLI Admin Charges (Employer)",
            "EDLI Charges (Employer)",
            "Provident Fund (Employer)",
            "Gratuity (Employer)",
            "Provident Fund (Employee)",
            "Professional Tax",
            "TDS",
            "Total Gross",
            "Total Deductions (Employee)",
            "Net Pay"
        ];

        const rows = [
            [
                1,                        // Sr. No.
                "Regular",                // Payroll Type
                "2026-06",                // Payroll Month
                "CollabCRM",              // Business Unit
                "Sachin Tendulkar",       // Employee Name
                "CO-059",                 // Employee Code
                "Executive",              // Designation
                "Engineering",            // Department
                "Active",                 // Status
                0,                        // Absent (Days)
                30,                       // Present (Days)
                0,                        // Paid Leaves (Days)
                0,                        // Unpaid Leaves (Days)
                0,                        // LOP Days
                30,                       // Payable Days
                60000,                    // Basic Salary
                24000,                    // HRA
                1600,                     // Conveyance Allowance
                1250,                     // Medical Allowance
                3000,                     // Statutory Bonus
                5000,                     // Professional Allowance
                375,                      // PF Admin Charges (Employer)
                0,                        // EDLI Admin Charges (Employer)
                375,                      // EDLI Charges (Employer)
                9000,                     // Provident Fund (Employer)
                2886,                     // Gratuity (Employer)
                9000,                     // Provident Fund (Employee)
                200,                      // Professional Tax
                4500,                     // TDS
                94850,                    // Total Gross
                13700,                    // Total Deductions (Employee)
                81150                     // Net Pay
            ]
        ];

        // Create workbook & worksheet using ExcelJS
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Payroll History");
        const instructionsWorksheet = workbook.addWorksheet("Instructions");
        instructionsWorksheet.addRow(["Instructions:"]);
        instructionsWorksheet.addRow(["Please refer to subsequent prompts for detailed instructions."]);

        // Define columns
        worksheet.columns = headers.map(header => ({
            header,
            key: header,
            width: header.length + 5
        }));

        // Add rows
        rows.forEach(row => {
            worksheet.addRow(row);
        });

        // Set mandatory columns and style them (red text, bold)
        const mandatoryHeaders = [
            "Employee Code",
            "Employee Name",
            "Business Unit",
            "Payroll Month"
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

        // Add date validation to Payroll Month column (col 3) for rows 2 to 100
        for (let rowNum = 2; rowNum <= 100; rowNum++) {
            const cell = worksheet.getCell(rowNum, 3);
            cell.dataValidation = {
                type: 'date',
                formulae: [],
                allowBlank: true,
                showInputMessage: true,
                promptTitle: 'Payroll Month Format',
                prompt: 'Please select/enter a valid month & year (YYYY-MM)'
            };
            cell.numFmt = 'yyyy-mm';
        }

        // Generate buffer and trigger file download
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "Payroll_history.xlsx";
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
        if (!file) {
            alert("Please select a file first.");
            return;
        }
        setStep(2);
        setIsUploading(true);
        setTimeout(() => {
            setIsUploading(false);
        }, 1500);
    };

    const handleBack = () => {
        setStep(prev => prev - 1);
    };

    const handleImport = async () => {
        setIsSaving(true);
        try {
            if (parsedData.length === 0) {
                alert("No employee data found in the uploaded file.");
                setIsSaving(false);
                return;
            }

            // 1. Fetch active structures
            const { data: structures } = await supabase.from('salary_structures').select('id, name');
            const structuresMap: Record<string, string> = {};
            if (structures) {
                structures.forEach(s => {
                    structuresMap[s.name.toLowerCase().trim()] = s.id;
                });
            }

            // 2. Fetch default company name
            const { data: companies } = await supabase.from('companies').select('name').limit(1);
            const companyName = companies?.[0]?.name || 'TechFlow Systems';

            // 3. Fetch existing employees to resolve IDs by EID
            const { data: existingEmps } = await supabase.from('employees').select('id, eid');
            const eidToIdMap: Record<string, string> = {};
            if (existingEmps) {
                existingEmps.forEach(e => {
                    eidToIdMap[e.eid] = e.id;
                });
            }

            // Helpers for parsing values
            const getExcelValue = (row: any, ...keys: string[]) => {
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

            const cleanNumber = (val: any): number => {
                if (typeof val === 'number') return val;
                if (!val) return 0;
                const cleaned = String(val).replace(/[^0-9.]/g, '');
                return parseFloat(cleaned) || 0;
            };

            const formatDate = (val: any): string => {
                if (!val) return new Date().toISOString().split('T')[0];
                if (val instanceof Date) return val.toISOString().split('T')[0];
                if (typeof val === 'number') {
                    const date = new Date((val - 25569) * 86400 * 1000);
                    return date.toISOString().split('T')[0];
                }
                const str = String(val).trim();
                if (str.match(/^\d{4}-\d{2}-\d{2}$/)) return str;
                const parsed = Date.parse(str);
                if (!isNaN(parsed)) return new Date(parsed).toISOString().split('T')[0];
                return str;
            };

            const mapStatus = (val: any): string => {
                const str = String(val || '').trim();
                const valid = ['Active', 'New Joinee', 'On Notice', 'Relieved'];
                const matched = valid.find(v => v.toLowerCase() === str.toLowerCase());
                return matched || 'Active';
            };

            // 4. Map rows and validate
            const employeesToUpsert: any[] = [];
            const configsToUpsert: any[] = [];
            const failures: any[] = [];

            parsedData.forEach(row => {
                const errors: string[] = [];

                const isPayrollHistoryTemplate = getExcelValue(row, "Payroll Month") !== '';

                const eid = String(getExcelValue(row, "Employee Code", "eid")).trim();
                const name = String(getExcelValue(row, "Employee Name", "name")).trim();
                const department = String(getExcelValue(row, "Department")).trim() || "N/A";
                const designation = String(getExcelValue(row, "Designation")).trim() || "N/A";

                let ctcVal: number;
                let effectiveFrom: any;
                let businessUnit: string;
                let structureName: string;
                let isPfStr: string;
                let isEsiStr: string;
                let isGratuityStr: string;
                let isLwfStr: string;
                let isNpsStr: string;
                let panNumber: string;
                let taxRegime: string;

                if (isPayrollHistoryTemplate) {
                    const payrollMonth = getExcelValue(row, "Payroll Month");
                    ctcVal = cleanNumber(getExcelValue(row, "Total Gross")) * 12 || 1200000;

                    if (payrollMonth instanceof Date) {
                        effectiveFrom = payrollMonth.toISOString().split('T')[0];
                    } else if (typeof payrollMonth === 'number') {
                        const d = new Date((payrollMonth - 25569) * 86400 * 1000);
                        effectiveFrom = d.toISOString().split('T')[0];
                    } else {
                        const pmStr = String(payrollMonth).trim();
                        effectiveFrom = pmStr.match(/^\d{4}-\d{2}$/) ? `${pmStr}-01` : formatDate(pmStr);
                    }

                    businessUnit = String(getExcelValue(row, "Business Unit", "location")).trim();
                    structureName = "Standard IT Structure 2025";
                    isPfStr = cleanNumber(getExcelValue(row, "Provident Fund (Employee)")) > 0 ? "Yes" : "No";
                    isEsiStr = "No";
                    isGratuityStr = "No";
                    isLwfStr = "No";
                    isNpsStr = "No";
                    panNumber = "PANPLACEHOLDER";
                    taxRegime = "New Regime";
                } else {
                    ctcVal = cleanNumber(getExcelValue(row, "Annual CTC (₹)", "ctc"));
                    effectiveFrom = getExcelValue(row, "Effective From", "join_date");
                    businessUnit = String(getExcelValue(row, "Business Unit", "location")).trim();
                    structureName = String(getExcelValue(row, "Salary Structure")).trim();
                    isPfStr = String(getExcelValue(row, "Provident Fund", "Provident Fund Applicable?")).trim();
                    isEsiStr = String(getExcelValue(row, "ESI", "ESI Applicable?")).trim();
                    isGratuityStr = String(getExcelValue(row, "Gratuity", "Gratuity Applicable?")).trim();
                    isLwfStr = String(getExcelValue(row, "Labour Welfare Fund", "Labour Welfare Fund Applicable?")).trim();
                    isNpsStr = String(getExcelValue(row, "National Pension System", "National Pension System Applicable?")).trim();
                    panNumber = String(getExcelValue(row, "PAN Number", "pan_no")).trim();
                    taxRegime = String(getExcelValue(row, "Tax Regime", "regime")).trim();
                }

                if (!eid) errors.push("Employee Code is required");
                if (!name) errors.push("Employee Name is required");
                if (!businessUnit) errors.push("Business Unit is required");
                if (!structureName) errors.push("Salary Structure is required");
                if (ctcVal <= 0) errors.push("Annual CTC must be greater than 0");
                if (!effectiveFrom) errors.push("Effective From date or Payroll Month is required");
                if (!isPfStr) errors.push("Provident Fund option is required (Yes/No)");
                if (!isEsiStr) errors.push("ESI option is required (Yes/No)");
                if (!isGratuityStr) errors.push("Gratuity option is required (Yes/No)");
                if (!isLwfStr) errors.push("Labour Welfare Fund option is required (Yes/No)");
                if (!isNpsStr) errors.push("National Pension System option is required (Yes/No)");
                if (!panNumber) errors.push("PAN Number is required");
                if (!taxRegime) errors.push("Tax Regime is required");

                if (errors.length > 0) {
                    failures.push({
                        ...row,
                        "Error Reason": errors.join(", ")
                    });
                    return;
                }

                const employeeId = eidToIdMap[eid] || (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15));
                const status = mapStatus(getExcelValue(row, "Status"));
                const formattedDate = formatDate(effectiveFrom);

                const isPf = isPfStr.toLowerCase() === "yes";
                const isEsi = isEsiStr.toLowerCase() === "yes";
                const isGratuity = isGratuityStr.toLowerCase() === "yes";
                const isLwf = isLwfStr.toLowerCase() === "yes";
                const isNps = isNpsStr.toLowerCase() === "yes";

                const aadhaarNumber = String(getExcelValue(row, "Aadhaar Number", "aadhaar_no")).trim();
                const pfNumber = String(getExcelValue(row, "PF Number", "pf_no")).trim();
                const uanNumber = String(getExcelValue(row, "UAN Number", "uan_no")).trim();
                const esiNumber = String(getExcelValue(row, "ESI Number", "esi_no")).trim();
                const pranNumber = String(getExcelValue(row, "PRAN Number", "pran_no")).trim();

                const structureId = structuresMap[structureName.toLowerCase()] || null;

                const statutoryDeductions = {
                    providentFund: isPf,
                    esi: isEsi,
                    professionalTax: true,
                    gratuity: isGratuity,
                    lwf: isLwf,
                    tds: true,
                    nps: isNps
                };

                employeesToUpsert.push({
                    id: employeeId,
                    name,
                    eid,
                    company_name: companyName,
                    department,
                    designation,
                    location: businessUnit,
                    ctc: String(ctcVal),
                    join_date: formattedDate,
                    status,
                    salary_structure_id: structureId,
                    effective_date: formattedDate,
                    tax_regime: taxRegime,
                    pan_no: panNumber,
                    aadhaar_no: aadhaarNumber,
                    uan_no: uanNumber,
                    business_unit: businessUnit,
                    annual_gross: ctcVal,
                    payroll_status: 'Eligible',
                    created_by: 'HR Manager',
                    last_updated_by: 'HR Manager'
                });

                configsToUpsert.push({
                    config_key: `emp_statutory:${employeeId}`,
                    config_value: {
                        ...statutoryDeductions,
                        pf_no: pfNumber,
                        esi_no: esiNumber,
                        pran_no: pranNumber,
                        arrears_payout_month: null,
                        appraisal_month: null,
                        salary_input_basis: "Gross CTC"
                    },
                    updated_at: new Date().toISOString()
                });
            });

            setSuccessCount(employeesToUpsert.length);
            setFailureCount(failures.length);
            setFailedRecords(failures);

            if (employeesToUpsert.length > 0) {
                const { error: empError } = await supabase.from('employees').upsert(employeesToUpsert, { onConflict: 'eid' });
                if (empError) throw empError;

                const { error: configError } = await supabase.from('operational_config').upsert(configsToUpsert, { onConflict: 'config_key' });
                if (configError) throw configError;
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 text-slate-800">
            <div className="bg-white rounded-md shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-100 animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between bg-white relative">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#444CE7] rounded-md flex items-center justify-center text-white shrink-0 shadow-md shadow-[#444CE7]/10">
                            <Upload size={20} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-slate-800">Import Payroll - Historical data</h3>
                                <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200">
                                    Step {step} of 3
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 font-medium mt-0.5">
                                {step === 1
                                    ? 'Select your import method and upload a spreadsheet to get started.'
                                    : step === 2
                                        ? 'Upload your historical payroll Excel sheet.'
                                        : 'Review the results of your import.'}
                            </p>
                        </div>
                    </div>
                    {!isSaving && (
                        <button onClick={onClose} className="p-1.5 hover:bg-slate-50 rounded-md text-slate-400 hover:text-slate-600 transition-colors border border-slate-100 cursor-pointer">
                            <X size={18} />
                        </button>
                    )}
                </div>

                {/* Stepper */}
                <div className="border-b border-slate-100 py-5 bg-white select-none">
                    <div className="flex items-center justify-between max-w-2xl mx-auto px-4 relative">
                        {/* Connecting Line */}
                        <div className="absolute left-8 right-8 top-3 h-[2px] bg-slate-100 -translate-y-1/2 -z-0">
                            <div
                                className="h-full bg-[#444CE7] transition-all duration-300"
                                style={{
                                    width: step === 1 ? '0%' : step === 2 ? '50%' : '100%'
                                }}
                            />
                        </div>

                        {[
                            { id: 1, label: 'Prepare' },
                            { id: 2, label: 'Upload & Process' },
                            { id: 3, label: 'Import Results' }
                        ].map((s) => {
                            const isCompleted = step > s.id;
                            const isActive = step === s.id;
                            const showActive = isActive || (isSaving && s.id === 3);
                            const showDone = isCompleted;
                            return (
                                <div key={s.id} className="flex flex-col items-center relative z-10">
                                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white transition-all duration-300 ${showActive || showDone ? 'border-[#444CE7] text-[#444CE7]' : 'border-slate-200 text-slate-400'
                                        }`}>
                                        {showDone ? (
                                            <Check size={12} strokeWidth={3} className="text-[#444CE7]" />
                                        ) : (
                                            <div className={`w-2.5 h-2.5 bg-[#444CE7] rounded-full transition-all duration-300 ${showActive ? 'opacity-100' : 'opacity-0 scale-50'}`} />
                                        )}
                                    </div>
                                    <span className={`text-[11px] mt-2 font-bold transition-all duration-300 ${showActive ? 'text-[#444CE7]' : 'text-slate-400'}`}>
                                        {s.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Body */}
                <div className="p-8 flex-grow overflow-y-auto min-h-[350px] bg-slate-50/20 flex flex-col justify-center">
                    {step === 1 && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
                            {/* Left Side */}
                            <div className="lg:col-span-7 space-y-5">
                                <div>
                                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-3">Import Method</h4>
                                    <div className="space-y-3">
                                        {/* Option 1: Sample Template */}
                                        <div
                                            onClick={() => setImportMethod('sample')}
                                            className={`border-2 rounded-md p-4 bg-white flex justify-between items-center shadow-sm relative cursor-pointer transition-all ${importMethod === 'sample' ? 'border-[#444CE7]' : 'border-slate-200 hover:border-slate-300'
                                                }`}
                                        >
                                            <div>
                                                <h5 className="text-sm font-bold text-slate-800">Use the sample template</h5>
                                                <p className="text-xs text-slate-400 font-medium mt-0.5">Download our pre-formatted file, fill it in, and upload.</p>
                                            </div>
                                            {importMethod === 'sample' && (
                                                <div className="w-5 h-5 bg-[#444CE7]/10 border border-[#444CE7]/20 rounded-full flex items-center justify-center text-[#444CE7] shrink-0 shadow-inner">
                                                    <Check size={12} strokeWidth={3} />
                                                </div>
                                            )}
                                        </div>

                                        {/* Option 2: File from another system */}
                                        <div
                                            onClick={() => setImportMethod('another')}
                                            className={`border-2 rounded-md p-4 bg-white flex justify-between items-center shadow-sm relative cursor-pointer transition-all ${importMethod === 'another' ? 'border-[#444CE7]' : 'border-slate-200 hover:border-slate-300'
                                                }`}
                                        >
                                            <div>
                                                <h5 className="text-sm font-bold text-slate-800">Use a file from another system</h5>
                                                <p className="text-xs text-slate-400 font-medium mt-0.5">Upload any spreadsheet and map columns to CRM fields.</p>
                                            </div>
                                            {importMethod === 'another' && (
                                                <div className="w-5 h-5 bg-[#444CE7]/10 border border-[#444CE7]/20 rounded-full flex items-center justify-center text-[#444CE7] shrink-0 shadow-inner">
                                                    <Check size={12} strokeWidth={3} />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Drag & Drop Box */}
                                <div
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                            handleFileDrop(e.dataTransfer.files[0]);
                                        }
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
                                                <span className="text-sm font-bold text-slate-800 truncate px-1 max-w-[280px]" title={file.name}>
                                                    {file.name}
                                                </span>
                                            </div>

                                            <p className="text-xs text-slate-400 font-semibold tracking-wide">
                                                {(file.size / 1024).toFixed(1)} KB · Ready to import
                                            </p>

                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setFile(null);
                                                    setParsedData([]);
                                                    if (fileInputRef.current) {
                                                        fileInputRef.current.value = '';
                                                    }
                                                }}
                                                className="px-4 py-2 border border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600 font-bold bg-white rounded-md text-[10px] transition-all shadow-sm hover:bg-rose-50/30 cursor-pointer"
                                            >
                                                Remove File
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <div
                                                onClick={handleUploadClick}
                                                className="w-12 h-12 bg-indigo-50 text-[#444CE7] rounded-xl flex items-center justify-center cursor-pointer shadow-sm hover:scale-105 active:scale-95 transition-all border border-indigo-100"
                                            >
                                                <UploadCloud size={20} />
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-xs text-slate-600 font-medium">
                                                    <span onClick={handleUploadClick} className="text-[#444CE7] font-bold hover:underline cursor-pointer">Browse Files</span> or drag and drop your file here
                                                </p>
                                                <p className="text-[10px] text-slate-400 font-medium">Any Excel sheet (.xlsx, .xls) or CSV</p>
                                            </div>
                                            <p className="text-[10px] text-slate-400 font-bold tracking-tight mt-1">.xlsx and .xls supported</p>
                                        </>
                                    )}
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        className="hidden"
                                        accept=".csv,.xlsx,.xls"
                                    />
                                </div>
                            </div>

                            {/* Right Side */}
                            <div className="lg:col-span-5 space-y-4">
                                {importMethod === 'sample' ? (
                                    <>
                                        {/* Sample Download Card */}
                                        <div className="border border-indigo-100 bg-indigo-50/10 rounded-md p-4 flex items-center gap-4">
                                            <div className="w-10 h-10 bg-[#444CE7] rounded-md flex items-center justify-center text-white shrink-0 shadow-md shadow-[#444CE7]/10">
                                                <FileSpreadsheet size={20} />
                                            </div>
                                            <div className="flex-grow">
                                                <h5 className="text-xs font-bold text-slate-800">Sample Template</h5>
                                                <p className="text-[10px] text-slate-400 font-medium">Pre-formatted Excel file</p>
                                            </div>
                                            <button
                                                onClick={handleDownloadSample}
                                                className="px-4 py-2 bg-white hover:bg-slate-50 text-[#444CE7] border border-indigo-200 rounded-md text-[10px] font-bold transition-all shrink-0 shadow-sm cursor-pointer"
                                            >
                                                Download Template
                                            </button>
                                        </div>

                                        {/* Instructions Card */}
                                        <div className="border border-slate-200 rounded-md p-5 space-y-4 bg-white">
                                            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Instructions</h4>
                                            <ul className="space-y-3 pl-1">
                                                <li className="flex items-start gap-3 text-xs text-slate-500 font-medium leading-relaxed">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-2" />
                                                    <span>Do not change the column names provided in the sample Excel template.</span>
                                                </li>
                                                <li className="flex items-start gap-3 text-xs text-slate-500 font-medium leading-relaxed">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-2" />
                                                    <span>Columns indicated in <span className="text-rose-500 font-bold">red color</span> are mandatory fields.</span>
                                                </li>
                                                <li className="flex items-start gap-3 text-xs text-slate-500 font-medium leading-relaxed">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-2" />
                                                    <span>Ensure to follow correct data types for each column.</span>
                                                </li>
                                                <li className="flex items-start gap-3 text-xs text-slate-500 font-medium leading-relaxed">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-2" />
                                                    <span>Once the import is complete, verify that the data has been accurately imported. Cross-check a few records to ensure consistency.</span>
                                                </li>
                                            </ul>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        {/* Instructions Card for Another System */}
                                        <div className="border border-slate-200 rounded-md p-5 space-y-4 bg-white">
                                            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Instructions</h4>
                                            <ul className="space-y-3.5 pl-1">
                                                <li className="flex items-start gap-3 text-xs text-slate-500 font-medium leading-relaxed">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-2" />
                                                    <span>
                                                        For payroll history, the following fields are mandatory: <span className="font-semibold text-slate-700">Employee Code, Employee Name, Business Unit, and Payroll Month.</span> Make sure your file has columns that can be mapped to these fields.
                                                    </span>
                                                </li>
                                                <li className="flex items-start gap-3 text-xs text-slate-500 font-medium leading-relaxed">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-2" />
                                                    <span>Map each column from your file to the corresponding field in CollabCRM. Unmapped columns will be ignored during import.</span>
                                                </li>
                                                <li className="flex items-start gap-3 text-xs text-slate-500 font-medium leading-relaxed">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-2" />
                                                    <span>Use "Apply Auto Mapping" to let the system automatically detect and map columns based on their names.</span>
                                                </li>
                                                <li className="flex items-start gap-3 text-xs text-slate-500 font-medium leading-relaxed">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-2" />
                                                    <span>Once all mandatory fields are mapped, you can proceed with the import. The system will validate data against field types.</span>
                                                </li>
                                            </ul>

                                            {/* Download Sample File */}
                                            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                                                <span className="text-[11px] font-bold text-slate-400">Need a reference example?</span>
                                                <button
                                                    onClick={handleDownloadSample}
                                                    className="w-full py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-md text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer animate-in fade-in"
                                                >
                                                    <Download size={14} /> Download Sample File
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {/* Warning Card */}
                                <div className="border border-amber-200 bg-amber-50/20 rounded-md p-4 flex items-start gap-3 text-xs text-amber-800 font-medium border-l-4">
                                    <Info size={16} className="text-amber-500 shrink-0 mt-0.5" />
                                    <span>Max file size: 10 MB. Accepted formats: .xlsx and .xls.</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="flex flex-col items-center justify-center h-full min-h-[250px] animate-in fade-in duration-200 space-y-4">
                            {isUploading ? (
                                <>
                                    {/* Circular loader with document icon */}
                                    <div className="relative w-16 h-16 flex items-center justify-center animate-spin">
                                        <div className="absolute inset-0 rounded-full border-[3px] border-slate-100" />
                                        <div className="absolute inset-0 rounded-full border-[3px] border-t-[#444CE7] border-r-transparent border-b-transparent border-l-transparent" />
                                        <UploadCloud size={20} className="text-[#444CE7]" />
                                    </div>

                                    {/* Status message */}
                                    <div className="text-center space-y-1.5">
                                        <h4 className="text-sm font-bold text-slate-800">Processing your import...</h4>
                                        <p className="text-xs text-slate-400 font-medium">Please be patient while we validate and map your data.</p>
                                    </div>
                                </>
                            ) : (
                                <div className="space-y-6 text-center animate-in fade-in">
                                    <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto"><Check size={28} strokeWidth={3} /></div>
                                    <div>
                                        <h4 className="text-lg font-bold text-slate-800">File Processed Successfully!</h4>
                                        <p className="text-sm text-slate-500 mt-2 font-mono">{file?.name}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {step === 3 && (
                        <div className="w-full space-y-6 animate-in fade-in">
                            <div className="w-full bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3.5 shadow-sm">
                                <div className="p-1 bg-emerald-100 rounded-full text-emerald-600 shrink-0"><CheckCircle size={18} /></div>
                                <div className="text-sm font-semibold text-emerald-800">All records imported successfully!</div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="border border-slate-200 bg-white rounded-xl p-6 flex items-center gap-5 shadow-sm">
                                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 shrink-0"><Check size={28} strokeWidth={3} /></div>
                                    <div className="text-sm font-bold text-slate-700">{successCount} record(s) imported successfully.</div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                {!isUploading && (
                    <div className="px-6 py-4 border-t border-slate-100 bg-white flex justify-end gap-3">
                        {step === 1 && (
                            <>
                                <button onClick={onClose} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 text-sm cursor-pointer transition-colors">Cancel</button>
                                <button onClick={handleNext} className="px-6 py-2.5 bg-[#444CE7] text-white font-bold rounded-xl hover:bg-[#3538CD] text-sm cursor-pointer transition-colors">Next</button>
                            </>
                        )}
                        {step === 2 && (
                            <>
                                <button onClick={handleBack} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 text-sm cursor-pointer transition-colors">Back</button>
                                <button onClick={handleImport} disabled={isSaving} className="px-6 py-2.5 bg-[#444CE7] text-white font-bold rounded-xl hover:bg-[#3538CD] text-sm disabled:opacity-50 cursor-pointer transition-colors">{isSaving ? 'Saving...' : 'Import'}</button>
                            </>
                        )}
                        {step === 3 && (
                            <button onClick={onClose} className="px-6 py-2.5 bg-[#444CE7] text-white font-bold rounded-xl hover:bg-[#3538CD] text-sm cursor-pointer transition-colors">Done</button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default PayrollManager;
