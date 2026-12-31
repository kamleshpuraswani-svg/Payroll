import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    Search,
    Filter,
    CheckCircle,
    XCircle,
    Eye,
    Edit2,
    MessageSquare,
    ChevronDown,
    X,
    Download,
    Calendar,
    ShieldCheck,
    Bell,
    Mail,
    Smartphone,
    User,
    TrendingUp,
    FileText,
    Save,
    Check,
    MoreVertical,
    Plus,
    Image as ImageIcon,
    Clock,
    AlertCircle,
    Upload,
    Trash2,
    Paperclip,
    Send,
    CornerDownLeft,
    Info,
    Loader2,
    Shield,
    Lock,
    ChevronRight,
    ChevronLeft,
    FileSpreadsheet,
    CheckSquare,
    ArrowLeft,
    Zap,
    Settings,
    CloudUpload,
    Pause,
    Play,
    Activity,
    Users,
    ChevronUp,
    AlertTriangle,
    DollarSign,
    Wallet,
    Home,
    ArrowUpDown,
    Sigma,
    Maximize2,
    Minimize2,
    Columns,
    ArrowRight
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { MOCK_TAX_DECLARATIONS } from '../constants';
import { TaxDeclaration } from '../types';
import TaxDataImport, { TdsRecord, TaxImportResult, TaxImportType } from './TaxDataImport';

// --- Modals Interfaces ---

interface ModalProps {
    doc: TaxDeclaration;
    onClose: () => void;
}

interface EditModalProps extends ModalProps {
    onSave: (updatedDoc: TaxDeclaration) => void;
}

interface ApproveModalProps extends ModalProps {
    onDecide: (id: string, decision: 'Approved' | 'Rejected' | 'Partially Approved', amount?: number, note?: string, breakdown?: { label: string; amount: number; approved_amount?: number }[]) => void;
    initialDecision?: 'Approved' | 'Partially Approved' | 'Rejected';
}

interface CommentModalProps extends ModalProps {
    onComment: (id: string, comment: string) => void;
}

interface ViewModalProps extends ModalProps {
    onEdit: () => void;
    onApprove: (decision: 'Approved' | 'Rejected') => void;
    allDeclarations: TaxDeclaration[];
    onSwitchDoc: (id: string) => void;
    tdsRecords?: TdsRecord[];
}

const SHOW_GENERATE_FORM16 = false;

const SECTION_LIMITS: Record<string, string> = {
    '80C': '₹1,50,000',
    '80D': '₹75,000',
    '80CCD': '₹50,000',
    'HRA': 'As per Rules',
    '80G': 'Donation Based',
    'Others': 'NA'
};

// Derives the overall/parent status for an employee from all their section statuses
const computeParentStatus = (sections: TaxDeclaration[]): string => {
    if (sections.length === 0) return 'Pending';
    const statuses = sections.map(s => s.status);
    if (statuses.every(s => s === 'Approved')) return 'Approved';
    if (statuses.every(s => s === 'Rejected')) return 'Rejected';
    if (statuses.every(s => s === 'Pending')) return 'Pending';
    return 'Partially Approved'; // If not all Pending, and not all Approved/Rejected, it's mixed
};

// --- Custom Icons ---
const Globe = ({ size, className }: { size?: number, className?: string }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
);
const FileArchive = ({ size, className }: { size?: number, className?: string }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M4 22V4c0-1.1.9-2 2-2h8.5L20 7.5V22c0 1.1-.9 2-2 2H6c-1.1 0-2-.9-2-2z"></path><polyline points="14 2 14 8 20 8"></polyline><path d="M12 12v6"></path><path d="m15 15-3-3-3 3"></path></svg>
);

// --- New Component: Form 16 Generation Screen ---

const Form16GenerationModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
    const [viewStep, setViewStep] = useState<'SETUP' | 'PROCESSING' | 'COMPLETE'>('SETUP');
    const [selectedFY, setSelectedFY] = useState('2025-26');
    const [genOption, setGenOption] = useState('full');
    const [isSigning, setIsSigning] = useState(false);
    const [include12BA, setInclude12BA] = useState(false);
    const [isPasswordProtected, setIsPasswordProtected] = useState(false);
    const [selectedEmps, setSelectedEmps] = useState<string[]>([]);

    // Processing State
    const [progress, setProgress] = useState(0);
    const [logs, setLogs] = useState<{ id: number; msg: string; type: 'info' | 'success' | 'error' }[]>([]);
    const logEndRef = useRef<HTMLDivElement>(null);

    // Mock Employee Data for Form 16
    const form16Emps = [
        { id: 'TF00123', name: 'Priya Sharma', pan: 'ABCDE1234F', location: 'Bangalore', status: 'Ready' },
        { id: 'TF00456', name: 'Rahul Varma', pan: 'FGHIJ5678K', location: 'Mumbai', status: 'Proofs Pending' },
        { id: 'TF00789', name: 'Sneha Kapur', pan: 'KLMNO9012P', location: 'Pune', status: 'Generated' },
        { id: 'AC00212', name: 'Arjun Mehta', pan: 'QRSTU3456V', location: 'Delhi', status: 'Ready' },
        { id: 'AC00345', name: 'Anita Desai', pan: 'WXYZA7890B', location: 'Bangalore', status: 'Ready' },
        { id: 'SU00111', name: 'Kunal Singh', pan: 'BCDEF1122C', location: 'Hyderabad', status: 'Proofs Pending' },
    ];

    useEffect(() => {
        if (viewStep === 'PROCESSING') {
            const interval = setInterval(() => {
                setProgress(prev => {
                    if (prev >= 100) {
                        clearInterval(interval);
                        setTimeout(() => setViewStep('COMPLETE'), 500);
                        return 100;
                    }
                    return prev + 2;
                });
            }, 100);

            const logMessages = [
                "Initializing data validation for selected employees...",
                "Validating PAN details from TRACES portal...",
                "Generating PDF for Priya Sharma (TF00123)...",
                "Applying Digital Signature (DSC) to Priya Sharma's PDF...",
                "Generating PDF for Rahul Varma (TF00456)...",
                "Error: Rahul Varma missing mandatory proof for 80C. Skipping...",
                "Applying Password Protection to all generated PDFs...",
                "Compiling batch archive..."
            ];

            let logIdx = 0;
            const logInterval = setInterval(() => {
                if (logIdx < logMessages.length) {
                    setLogs(prev => [...prev, {
                        id: Date.now() + logIdx,
                        msg: logMessages[logIdx],
                        type: logMessages[logIdx].includes('Error') ? 'error' : logMessages[logIdx].includes('Applying') ? 'success' : 'info'
                    }]);
                    logIdx++;
                } else {
                    clearInterval(logInterval);
                }
            }, 800);

            return () => {
                clearInterval(interval);
                clearInterval(logInterval);
            };
        }
    }, [viewStep]);

    useEffect(() => {
        logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    if (!isOpen) return null;

    const toggleSelectAll = () => {
        if (selectedEmps.length === form16Emps.length) {
            setSelectedEmps([]);
        } else {
            setSelectedEmps(form16Emps.map(e => e.id));
        }
    };

    const toggleEmp = (id: string) => {
        setSelectedEmps(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const handleStartGeneration = () => {
        setViewStep('PROCESSING');
        setProgress(0);
        setLogs([{ id: 1, msg: "Starting Form 16 batch generation...", type: 'info' }]);
    };

    const handleReset = () => {
        setViewStep('SETUP');
        setProgress(0);
        setLogs([]);
    };

    return (
        <div className="fixed inset-0 z-[120] bg-slate-50 flex flex-col animate-in fade-in duration-300">
            {/* Header Bar */}
            <div className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between shrink-0 shadow-sm z-10">
                <div className="flex items-center gap-4">
                    <button onClick={viewStep === 'SETUP' ? onClose : handleReset} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors">
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                            <FileText className="text-indigo-600" size={24} /> Generate Form 16
                        </h2>
                        <p className="text-xs text-slate-500 font-medium">
                            {viewStep === 'SETUP' && 'Issue TDS certificates for employees'}
                            {viewStep === 'PROCESSING' && 'Batch process in progress...'}
                            {viewStep === 'COMPLETE' && 'Generation completed successfully'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {viewStep === 'SETUP' && (
                        <>
                            <button onClick={onClose} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-colors text-sm">
                                Close
                            </button>
                            <button
                                onClick={handleStartGeneration}
                                className="px-8 py-2.5 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all transform active:scale-95 flex items-center gap-2"
                            >
                                <Zap size={16} /> Start
                            </button>
                        </>
                    )}
                    {viewStep === 'PROCESSING' && (
                        <button onClick={handleReset} className="px-6 py-2.5 bg-rose-50 text-rose-600 border border-rose-200 font-bold rounded-xl hover:bg-rose-100 transition-colors text-xs uppercase tracking-widest flex items-center gap-2">
                            <X size={16} /> Stop Generation
                        </button>
                    )}
                    {viewStep === 'COMPLETE' && (
                        <button
                            onClick={handleReset}
                            className="px-6 py-2.5 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all transform active:scale-95 flex items-center gap-2"
                        >
                            <Plus size={16} /> Start New Batch
                        </button>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto">
                <div className="max-w-[1600px] mx-auto p-8">

                    {viewStep === 'SETUP' && (
                        <div className="grid grid-cols-1 gap-8 animate-in slide-in-from-bottom-4">
                            <div className="col-span-1 space-y-6">
                                {/* Top Filter Bar */}
                                <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-1">Financial Year</label>
                                        <div className="relative">
                                            <select
                                                value={selectedFY}
                                                onChange={e => setSelectedFY(e.target.value)}
                                                className="w-full pl-3 pr-8 py-2.5 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 bg-white appearance-none focus:outline-none focus:border-indigo-500"
                                            >
                                                <option>2025-26</option>
                                                <option>2024-25</option>
                                            </select>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                        </div>
                                    </div>
                                    <div className="lg:col-span-1">
                                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-1">Reporting Unit</label>
                                        <div className="relative">
                                            <select className="w-full pl-3 pr-8 py-2.5 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 bg-white appearance-none focus:outline-none focus:border-indigo-500">
                                                <option>TechFlow Systems Pvt Ltd</option>
                                                <option>TechFlow Solutions INC</option>
                                            </select>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                        </div>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-1">Search Employee</label>
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                            <input
                                                type="text"
                                                placeholder="Name, Code, or PAN..."
                                                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex items-end">
                                        <button className="w-full px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors">
                                            <Filter size={16} /> More Filters
                                        </button>
                                    </div>
                                </div>

                                {/* Options Panel */}
                                <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
                                    <div className="px-8 py-5 border-b border-slate-100 bg-slate-50/50">
                                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                            <Settings size={16} /> Generation Parameters
                                        </h3>
                                    </div>
                                    <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-10">
                                        <div className="space-y-6">
                                            <div>
                                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Output Option</label>
                                                <div className="space-y-3">
                                                    {[
                                                        { id: 'full', label: 'Generate Full Form 16 (Part A + B)' },
                                                        { id: 'partb', label: 'Generate Part B only' },
                                                        { id: 'regen', label: 'Re-generate' },
                                                    ].map(opt => (
                                                        <label key={opt.id} className="flex items-center gap-3 group cursor-pointer">
                                                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${genOption === opt.id ? 'border-indigo-600' : 'border-slate-300 group-hover:border-indigo-400'}`}>
                                                                {genOption === opt.id && <div className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-in zoom-in-50" />}
                                                            </div>
                                                            <input type="radio" className="hidden" checked={genOption === opt.id} onChange={() => setGenOption(opt.id)} />
                                                            <span className={`text-sm font-bold ${genOption === opt.id ? 'text-slate-900' : 'text-slate-500'}`}>{opt.label}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="space-y-4">
                                                <label className="flex items-center gap-3 cursor-pointer group">
                                                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${isSigning ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-slate-300 group-hover:border-indigo-400'}`}>
                                                        {isSigning && <Check size={14} className="text-white" strokeWidth={4} />}
                                                    </div>
                                                    <input type="checkbox" className="hidden" checked={isSigning} onChange={() => setIsSigning(!isSigning)} />
                                                    <span className="text-sm font-bold text-slate-700">Digitally Sign PDFs (using DSC)</span>
                                                </label>
                                                <label className="flex items-center gap-3 cursor-pointer group">
                                                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${include12BA ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-slate-300 group-hover:border-indigo-400'}`}>
                                                        {include12BA && <Check size={14} className="text-white" strokeWidth={4} />}
                                                    </div>
                                                    <input type="checkbox" className="hidden" checked={include12BA} onChange={() => setInclude12BA(!include12BA)} />
                                                    <span className="text-sm font-bold text-slate-700">Include Form 12BA if applicable</span>
                                                </label>
                                                <label className="flex items-center gap-3 cursor-pointer group">
                                                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${isPasswordProtected ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-slate-300 group-hover:border-indigo-400'}`}>
                                                        {isPasswordProtected && <Check size={14} className="text-white" strokeWidth={4} />}
                                                    </div>
                                                    <input type="checkbox" className="hidden" checked={isPasswordProtected} onChange={() => setIsPasswordProtected(!isPasswordProtected)} />
                                                    <span className="text-sm font-bold text-slate-700">Password Protect PDFs</span>
                                                </label>
                                            </div>
                                        </div>

                                        <div className={`space-y-4 p-6 rounded-2xl border transition-all ${isSigning ? 'bg-slate-50 border-slate-200 border-dashed opacity-100' : 'bg-slate-50/50 border-slate-100 opacity-50 pointer-events-none'}`}>
                                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                                <Shield size={14} className="text-indigo-500" /> Digital Signature Certificate (DSC)
                                            </h4>
                                            <div className="border-2 border-dashed border-slate-200 bg-white p-6 rounded-xl flex flex-col items-center justify-center text-center group cursor-pointer hover:border-indigo-300 transition-colors">
                                                <CloudUpload size={32} className="text-slate-300 group-hover:text-indigo-500 transition-colors mb-2" />
                                                <p className="text-xs font-bold text-slate-600">Click to upload .pfx file</p>
                                                <p className="text-[9px] text-slate-400 mt-1">PKCS#12 Standard</p>
                                            </div>
                                            <div className="relative">
                                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                                                <input
                                                    type="password"
                                                    placeholder="Certificate Password"
                                                    className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Employee Table */}
                                <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
                                    <div className="px-8 py-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
                                        <div className="flex items-center gap-3">
                                            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Employee Selection</h3>
                                            <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-[10px] font-black">{selectedEmps.length} Selected</span>
                                        </div>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                                <tr>
                                                    <th className="px-8 py-4 w-10">
                                                        <input type="checkbox" checked={selectedEmps.length === form16Emps.length} onChange={toggleSelectAll} className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                                                    </th>
                                                    <th className="px-4 py-4">Emp Code</th>
                                                    <th className="px-6 py-4">Employee Name</th>
                                                    <th className="px-6 py-4">PAN Number</th>
                                                    <th className="px-6 py-4">Location</th>
                                                    <th className="px-6 py-4">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {form16Emps.map(emp => (
                                                    <tr key={emp.id} onClick={() => toggleEmp(emp.id)} className={`hover:bg-slate-50/80 transition-colors cursor-pointer group ${selectedEmps.includes(emp.id) ? 'bg-indigo-50/30' : ''}`}>
                                                        <td className="px-8 py-4">
                                                            <input type="checkbox" checked={selectedEmps.includes(emp.id)} readOnly className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                                                        </td>
                                                        <td className="px-4 py-4 font-mono text-xs text-slate-500">{emp.id}</td>
                                                        <td className="px-6 py-4 font-bold text-slate-800">{emp.name}</td>
                                                        <td className="px-6 py-4 font-mono text-xs text-slate-600">{emp.pan}</td>
                                                        <td className="px-6 py-4 text-slate-500 font-medium">{emp.location}</td>
                                                        <td className="px-6 py-4">
                                                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${emp.status === 'Ready' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : emp.status === 'Generated' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                                                                {emp.status}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {viewStep === 'PROCESSING' && (
                        <div className="flex flex-col items-center justify-center min-h-[600px] max-w-4xl mx-auto space-y-12 animate-in zoom-in-95 duration-500">
                            <div className="text-center space-y-4">
                                <div className="inline-flex p-4 bg-indigo-100 text-indigo-600 rounded-3xl animate-bounce mb-4">
                                    <FileText size={48} />
                                </div>
                                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Generating Form 16 Certificates</h2>
                                <p className="text-slate-500 font-medium max-w-lg mx-auto">Please do not close this window. We are processing payroll data and applying digital signatures.</p>
                            </div>
                            <div className="w-full grid grid-cols-1 md:grid-cols-4 gap-6">
                                <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Target</p>
                                    <p className="text-2xl font-black text-slate-800">452</p>
                                </div>
                                <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Completed</p>
                                    <p className="text-2xl font-black text-emerald-600">{Math.floor(452 * (progress / 100))}</p>
                                </div>
                                <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Failed</p>
                                    <p className="text-2xl font-black text-rose-600">1</p>
                                </div>
                                <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Remaining</p>
                                    <p className="text-2xl font-black text-slate-400">{452 - Math.floor(452 * (progress / 100))}</p>
                                </div>
                            </div>
                            <div className="w-full space-y-4">
                                <div className="flex justify-between items-end px-2">
                                    <span className="text-xs font-black text-indigo-600">{progress}% Processed</span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Estimated time: 45s</span>
                                </div>
                                <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden shadow-inner border border-slate-200 p-1">
                                    <div className="h-full bg-indigo-600 rounded-full transition-all duration-300 shadow-[0_0_15px_rgba(79,70,229,0.4)]" style={{ width: `${progress}%` }}></div>
                                </div>
                            </div>
                        </div>
                    )}

                    {viewStep === 'COMPLETE' && (
                        <div className="flex flex-col items-center justify-center min-h-[600px] max-w-4xl mx-auto space-y-12 animate-in zoom-in-95 duration-500">
                            <div className="text-center space-y-4">
                                <div className="inline-flex p-6 bg-emerald-100 text-emerald-600 rounded-[40px] shadow-lg shadow-emerald-100 mb-4 ring-8 ring-emerald-50">
                                    <Check size={64} strokeWidth={3} />
                                </div>
                                <h2 className="text-4xl font-black text-slate-900 tracking-tight">Batch Generated!</h2>
                                <p className="text-slate-500 font-medium max-w-lg mx-auto">Success: <span className="text-emerald-600 font-bold">451 Form 16s</span> were generated and signed. Failed: <span className="text-rose-600 font-bold">1</span> (Missing PAN).</p>
                            </div>
                            <div className="w-full flex justify-center">
                                <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group flex flex-col items-center text-center max-w-md w-full">
                                    <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mb-6 group-hover:bg-blue-600 group-hover:text-white transition-colors"><FileArchive size={32} /></div>
                                    <h4 className="font-black text-slate-800 mb-2">Download All</h4>
                                    <p className="text-xs text-slate-400 mb-8 px-4">Download a single compressed ZIP file containing all certificates.</p>
                                    <button
                                        onClick={() => {
                                            const dummyContent = "This is a mock ZIP file containing Form 16 certificates.";
                                            const blob = new Blob([dummyContent], { type: 'application/zip' });
                                            const url = URL.createObjectURL(blob);
                                            const link = document.createElement('a');
                                            link.href = url;
                                            link.download = `Form16_Batch_${selectedFY}.zip`;
                                            document.body.appendChild(link);
                                            link.click();
                                            document.body.removeChild(link);
                                            URL.revokeObjectURL(url);
                                        }}
                                        className="mt-auto w-full py-4 bg-slate-50 hover:bg-blue-50 text-blue-600 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-slate-100 group-hover:border-blue-200 transition-all text-center"
                                    >
                                        Download ZIP
                                    </button>
                                </div>
                            </div>
                            <button onClick={handleReset} className="px-12 py-4 bg-white border-2 border-slate-200 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-50 transition-all shadow-sm">Back to Setup</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- 1. Edit Declaration Modal ---

const EditDeclarationModal: React.FC<EditModalProps> = ({ doc, onClose, onSave }) => {
    const [amount, setAmount] = useState(doc.amount);
    const [breakdown, setBreakdown] = useState(doc.breakdown);
    const [proofs, setProofs] = useState(doc.proofs);
    const [hrNote, setHrNote] = useState('');

    const handleBreakdownChange = (index: number, field: 'label' | 'amount', value: string) => {
        const newBreakdown = [...breakdown];
        if (field === 'amount') {
            newBreakdown[index].amount = parseInt(value) || 0;
        } else {
            newBreakdown[index].label = value;
        }
        setBreakdown(newBreakdown);
        // Auto update total
        const newTotal = newBreakdown.reduce((sum, item) => sum + item.amount, 0);
        setAmount(newTotal);
    };

    const addRow = () => {
        setBreakdown([...breakdown, { label: '', amount: 0 }]);
    };

    const removeRow = (index: number) => {
        const newBreakdown = breakdown.filter((_, i) => i !== index);
        setBreakdown(newBreakdown);
        const newTotal = newBreakdown.reduce((sum, item) => sum + item.amount, 0);
        setAmount(newTotal);
    };

    const handleSave = () => {
        onSave({ ...doc, amount, breakdown });
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="px-6 py-4 border-b border-sky-100 bg-sky-50 flex justify-between items-center">
                    <div>
                        <h3 className="font-bold text-slate-800 text-lg">Edit Investment Declaration</h3>
                        <p className="text-xs text-sky-700 font-medium">{doc?.employee_name || 'N/A'} ({doc?.employee_id || 'N/A'})</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-sky-100 rounded-full text-slate-400 hover:text-sky-700 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Employee Info Header (Read Only) */}
                    <div className="flex items-start gap-4 p-4 border border-slate-100 rounded-xl bg-slate-50/50">
                        {doc?.avatar_url ? (
                            <img src={doc.avatar_url} alt="" className="w-12 h-12 rounded-full border-2 border-white shadow-sm object-cover" />
                        ) : (
                            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-white shadow-sm">
                                <User size={20} />
                            </div>
                        )}
                        <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 text-sm">
                            <div className="col-span-1 sm:col-span-2">
                                <p className="text-[10px] text-slate-400 font-bold uppercase">Employee</p>
                                <p className="font-bold text-slate-800">{doc?.employee_name || 'N/A'}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">Dept</p>
                                <p className="font-medium text-slate-700">Engineering</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">Regime</p>
                                <p className="font-medium text-slate-700">{doc?.regime || 'N/A'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Editable Fields */}
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Declaration Type</label>
                                <div className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-500 font-medium cursor-not-allowed">
                                    {doc?.status === 'Approved' || doc?.status === 'Partially Approved' ? 'Confirmed Investment' : 'Proposed Investment'}
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Total Declared Amount (₹)</label>
                                <input
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
                                    className="w-full px-3 py-2 bg-white border border-purple-200 rounded-lg text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all shadow-sm"
                                />
                            </div>
                        </div>

                        {/* Breakdown Table */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="text-xs font-bold text-slate-500 uppercase">Breakdown</label>
                                <button onClick={addRow} className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1">
                                    <Plus size={12} /> Add Item
                                </button>
                            </div>
                            <div className="border border-slate-200 rounded-lg overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase">
                                        <tr>
                                            <th className="px-3 py-2 text-left">Sub-Item / Category</th>
                                            <th className="px-3 py-2 text-right">Amount</th>
                                            <th className="px-3 py-2 w-10"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {breakdown.map((item, idx) => (
                                            <tr key={idx}>
                                                <td className="p-2">
                                                    <input
                                                        type="text"
                                                        value={item.label}
                                                        onChange={(e) => handleBreakdownChange(idx, 'label', e.target.value)}
                                                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-sm focus:border-purple-500 focus:outline-none"
                                                    />
                                                </td>
                                                <td className="p-2">
                                                    <input
                                                        type="number"
                                                        value={item.amount}
                                                        onChange={(e) => handleBreakdownChange(idx, 'amount', e.target.value)}
                                                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-sm text-right focus:border-purple-500 focus:outline-none"
                                                    />
                                                </td>
                                                <td className="p-2 text-center">
                                                    <button onClick={() => removeRow(idx)} className="text-slate-400 hover:text-rose-500 transition-colors">
                                                        <Trash2 size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Proofs */}
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Attached Proofs</label>
                            <div className="grid grid-cols-3 gap-3">
                                {(proofs || []).map((proof, i) => (
                                    <div key={i} className="border border-slate-200 rounded-lg p-2 flex flex-col items-center text-center bg-slate-50 relative group">
                                        <div className="mb-1 text-slate-400"><FileText size={20} /></div>
                                        <p className="text-[10px] font-medium text-slate-600 truncate w-full">{proof?.file_name || 'File'}</p>
                                        <button className="absolute top-1 right-1 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <XCircle size={14} />
                                        </button>
                                    </div>
                                ))}
                                <button className="border-2 border-dashed border-purple-200 rounded-lg p-2 flex flex-col items-center justify-center text-purple-600 bg-purple-50 hover:bg-purple-100 transition-colors min-h-[80px]">
                                    <Upload size={20} className="mb-1" />
                                    <span className="text-[10px] font-bold">Upload New</span>
                                </button>
                            </div>
                        </div>

                        {/* HR Note */}
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">HR Note / Reason for Edit</label>
                            <textarea
                                value={hrNote}
                                onChange={(e) => setHrNote(e.target.value)}
                                placeholder="Why are you editing this declaration?"
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-purple-500 min-h-[80px] resize-none"
                            ></textarea>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                    <button onClick={onClose} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm">
                        Cancel
                    </button>
                    <button onClick={handleSave} className="px-6 py-2.5 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-700 shadow-sm transition-colors text-sm flex items-center gap-2">
                        <Save size={16} /> Save Changes
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- 2. Approve Declaration Modal ---

const ApproveDeclarationModal: React.FC<ApproveModalProps> = ({ doc, onClose, onDecide, initialDecision = 'Approved' }) => {
    const [decision, setDecision] = useState<'Approved' | 'Partially Approved' | 'Rejected'>(
        initialDecision === 'Approved' ? 'Partially Approved' : initialDecision
    );
    const [itemApprovals, setItemApprovals] = useState<Record<number, number>>(() => {
        const initialMap: Record<number, number> = {};
        if (doc.breakdown) {
            doc.breakdown.forEach((item, index) => {
                initialMap[index] = item.amount;
            });
        }
        return initialMap;
    });
    const [approvedAmount, setApprovedAmount] = useState<number>(doc.amount);
    const [reason, setReason] = useState('');
    const [rejectedItems, setRejectedItems] = useState<Set<number>>(new Set());

    const toggleItemReject = (idx: number) => {
        setRejectedItems(prev => {
            const next = new Set(prev);
            if (next.has(idx)) {
                next.delete(idx);
                // Restore original amount if un-rejecting (or just leave at 0?)
                // Let's restore to original to be helpful
                setItemApprovals(ia => ({ ...ia, [idx]: doc.breakdown[idx].amount }));
            } else {
                next.add(idx);
                setItemApprovals(ia => ({ ...ia, [idx]: 0 }));
            }
            return next;
        });
    };

    useEffect(() => {
        if (decision === 'Partially Approved' && doc.breakdown && doc.breakdown.length > 0) {
            const total = (Object.values(itemApprovals) as number[]).reduce((sum: number, val: number) => sum + Number(val || 0), 0);
            setApprovedAmount(total);
        }
    }, [itemApprovals, doc.breakdown, decision]);

    const handleSubmit = () => {
        let updatedBreakdown = doc.breakdown;
        if (decision === 'Partially Approved' && doc.breakdown) {
            updatedBreakdown = doc.breakdown.map((item, idx) => ({
                ...item,
                approved_amount: itemApprovals[idx] !== undefined ? itemApprovals[idx] : item.amount
            }));
        } else if (decision === 'Approved' && doc.breakdown) {
            updatedBreakdown = doc.breakdown.map(item => ({
                ...item,
                approved_amount: item.amount
            }));
        } else if (decision === 'Rejected' && doc.breakdown) {
            updatedBreakdown = doc.breakdown.map(item => ({
                ...item,
                approved_amount: 0
            }));
        }
        onDecide(doc.id, decision, approvedAmount, reason, updatedBreakdown);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="px-6 py-4 border-b border-sky-100 bg-sky-50 flex justify-between items-center shrink-0">
                    <div>
                        <h3 className="font-bold text-slate-800 text-lg">Approve Declaration</h3>
                        <p className="text-xs text-sky-700 font-medium">{doc?.employee_name || 'N/A'} ({doc?.employee_id || 'N/A'})</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-sky-100 rounded-full text-slate-400 hover:text-sky-700 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Summary */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex justify-between items-center">
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase">Declaration</p>
                            <p className="font-bold text-slate-800">{doc?.type_label || 'N/A'}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs font-bold text-slate-400 uppercase">Declared Amount</p>
                            <p className="font-bold text-slate-800 text-lg">₹{(doc?.amount || 0).toLocaleString('en-IN')}</p>
                        </div>
                    </div>

                    {/* Approval Options */}
                    <div>
                        <div className="space-y-3">
                            {/* Full Approve hidden as per requirement - hide original block */}
                            {false && (
                                <label className={`flex items-center p-3 border rounded-xl cursor-pointer transition-all ${decision === 'Approved' ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-200 hover:bg-slate-50'}`}>
                                    <input type="radio" name="decision" checked={decision === 'Approved'} onChange={() => {
                                        setDecision('Approved');
                                        setApprovedAmount(doc.amount);
                                    }} className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 border-gray-300" />
                                    <span className="ml-3 font-bold text-slate-700">Full Approve</span>
                                    <span className="ml-auto text-xs font-medium text-emerald-700 bg-emerald-100 px-2 py-1 rounded">₹{(doc?.amount || 0).toLocaleString()}</span>
                                </label>
                            )}

                            <label className={`flex flex-col p-3 border rounded-xl cursor-pointer transition-all ${decision === 'Partially Approved' ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-200 hover:bg-slate-50'}`}>
                                <div className="flex items-center w-full">
                                    <input type="radio" name="decision" checked={decision === 'Partially Approved'} onChange={() => setDecision('Partially Approved')} className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 border-gray-300" />
                                    <span className="ml-3 font-bold text-slate-700">Approve</span>
                                </div>
                                {decision === 'Partially Approved' && (
                                    <div className="mt-3 ml-7 space-y-4 animate-in fade-in slide-in-from-top-1">
                                        <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 space-y-3">
                                            <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-2">Item-wise Approval</p>
                                            {doc.breakdown && doc.breakdown.length > 0 ? (
                                                doc.breakdown.map((item, idx) => (
                                                    <div key={idx} className="flex items-center justify-between gap-4 p-2 bg-white rounded-lg border border-emerald-100/50">
                                                        <div className="flex-1">
                                                            <p className="text-sm font-bold text-slate-700">{item.label}</p>
                                                            <p className="text-[10px] text-slate-500 font-medium">Declared: ₹{item.amount.toLocaleString()}</p>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-xs font-bold text-slate-400">₹</span>
                                                                <input
                                                                    type="text"
                                                                    value={(itemApprovals[idx] || 0).toLocaleString()}
                                                                    disabled={rejectedItems.has(idx)}
                                                                    onChange={(e) => {
                                                                        const rawVal = e.target.value.replace(/[^0-9]/g, '');
                                                                        const val = Math.min(item.amount, Math.max(0, parseInt(rawVal) || 0));
                                                                        setItemApprovals(prev => ({ ...prev, [idx]: val }));
                                                                        if (val > 0 && rejectedItems.has(idx)) {
                                                                            setRejectedItems(prev => {
                                                                                const next = new Set(prev);
                                                                                next.delete(idx);
                                                                                return next;
                                                                            });
                                                                        }
                                                                    }}
                                                                    className={`w-24 px-2 py-1 border rounded text-sm font-bold focus:outline-none text-right transition-all ${rejectedItems.has(idx) ? 'bg-slate-50 border-slate-200 text-slate-400 font-medium' : 'border-slate-200 focus:border-emerald-500'}`}
                                                                />
                                                            </div>
                                                            <button
                                                                onClick={(e) => { e.preventDefault(); toggleItemReject(idx); }}
                                                                title={rejectedItems.has(idx) ? "Approve Item" : "Reject Item"}
                                                                className={`p-1.5 rounded-lg transition-all ${rejectedItems.has(idx) ? 'bg-rose-500 text-white shadow-md' : 'text-slate-300 hover:text-rose-500 hover:bg-rose-50'}`}
                                                            >
                                                                <XCircle size={18} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm text-slate-600">Approved Amount: ₹</span>
                                                    <input
                                                        type="number"
                                                        value={approvedAmount}
                                                        onChange={(e) => setApprovedAmount(parseInt(e.target.value) || 0)}
                                                        className="w-32 px-2 py-1 border border-slate-300 rounded text-sm font-bold focus:border-emerald-500 focus:outline-none"
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center justify-between px-4 py-2 bg-slate-100 rounded-lg">
                                            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Calculated Total Approval</span>
                                            <div className="flex items-center gap-3">
                                                {approvedAmount < (doc?.amount || 0) && (
                                                    <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[9px] font-black uppercase rounded-md border border-amber-200 animate-pulse">
                                                        Partial Approval
                                                    </span>
                                                )}
                                                <span className="text-base font-black text-slate-800">₹{approvedAmount.toLocaleString()}</span>
                                            </div>
                                        </div>

                                        <textarea
                                            placeholder="Reason for partial approval (Mandatory)"
                                            value={reason}
                                            onChange={(e) => setReason(e.target.value)}
                                            className="w-full px-3 py-2 border border-emerald-200 rounded-lg text-sm focus:outline-none focus:border-emerald-500 min-h-[60px]"
                                        ></textarea>
                                    </div>
                                )}
                            </label>

                            <label className={`flex flex-col p-3 border rounded-xl cursor-pointer transition-all ${decision === 'Rejected' ? 'border-rose-500 bg-rose-50/30' : 'border-slate-200 hover:bg-slate-50'}`}>
                                <div className="flex items-center w-full">
                                    <input type="radio" name="decision" checked={decision === 'Rejected'} onChange={() => {
                                        setDecision('Rejected');
                                        setApprovedAmount(0);
                                    }} className="w-4 h-4 text-rose-600 focus:ring-rose-500 border-gray-300" />
                                    <span className="ml-3 font-bold text-slate-700">Reject</span>
                                </div>
                                        <textarea
                                            placeholder="Reason for rejection (Mandatory)"
                                            value={reason}
                                            onChange={(e) => setReason(e.target.value)}
                                            className="w-full px-3 py-2 border border-rose-200 rounded-lg text-sm focus:outline-none focus:border-rose-500 min-h-[60px]"
                                        ></textarea>
                            </label>
                        </div>
                    </div>

                    {/* Note to Employee */}
                    {decision !== 'Rejected' && (
                        <div className="pt-4 border-t border-slate-100">
                            <label className="block text-xs font-bold text-slate-500 uppercase">Remarks</label>
                            <p className="text-[10px] text-slate-400 mb-2 font-medium">These remarks will also be visible to employees</p>
                            <textarea
                                value={reason}
                                onChange={e => setReason(e.target.value)}
                                placeholder="Optional comment..."
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-purple-500 min-h-[80px]"
                            />
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 shrink-0 z-10 relative">
                    <button onClick={onClose} className="px-8 py-2.5 bg-white border border-slate-200 text-slate-600 font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-slate-50 transition-all shadow-sm">
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        className={`px-8 py-2.5 text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg transition-all transform active:scale-95 flex items-center gap-2 ${
                            decision === 'Approved' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-100' :
                            decision === 'Partially Approved' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-100' :
                            'bg-rose-500 hover:bg-rose-600 shadow-rose-100'
                        }`}
                    >
                        Submit
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- 3. Add Comment Modal ---

const AddCommentModal: React.FC<CommentModalProps> = ({ doc, onClose, onComment }) => {
    const [newComment, setNewComment] = useState('');
    const [requestProof, setRequestProof] = useState(false);
    const [notify, setNotify] = useState(true);

    // Mock History
    const history = [
        { author: 'System', text: 'Submitted by employee', date: '10 Dec 2025' },
        { author: 'HR Manager', text: 'Please upload the latest LIC receipt as the current one is blurry.', date: '15 Dec 2025' },
        { author: 'Employee', text: 'Uploaded new receipt.', date: '16 Dec 2025' }
    ];

    const handleSend = () => {
        onComment(doc.id, newComment);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="px-6 py-4 border-b border-sky-100 bg-sky-50 flex justify-between items-center">
                    <div>
                        <h3 className="font-bold text-slate-800 text-lg">Add Comment</h3>
                        <p className="text-xs text-sky-700 font-medium">{doc?.employee_name || 'N/A'} ({doc?.employee_id || 'N/A'})</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-sky-100 rounded-full text-slate-400 hover:text-sky-700 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                    {/* History */}
                    <div className="space-y-3 pb-4">
                        {history.map((msg, i) => (
                            <div key={i} className={`flex flex-col ${msg.author === 'HR Manager' ? 'items-end' : 'items-start'}`}>
                                <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${msg.author === 'HR Manager'
                                    ? 'bg-purple-50 text-purple-900 rounded-br-none'
                                    : msg.author === 'System'
                                        ? 'bg-slate-100 text-slate-500 text-xs text-center w-full rounded-lg italic'
                                        : 'bg-white border border-slate-200 text-slate-700 rounded-bl-none shadow-sm'
                                    }`}>
                                    {msg.author !== 'System' && <p className="text-[10px] font-bold opacity-60 mb-1">{msg.author}</p>}
                                    <p>{msg.text}</p>
                                </div>
                                {msg.author !== 'System' && <span className="text-[9px] text-slate-400 mt-1 px-1">{msg.date}</span>}
                            </div>
                        ))}
                    </div>

                    {/* New Comment Input */}
                    <div className="border-t border-slate-100 pt-4 mt-auto">
                        <textarea
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Type your comment here..."
                            className="w-full p-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 min-h-[100px] resize-none"
                        ></textarea>

                        <div className="flex flex-col gap-2 mt-3">
                            <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2 rounded-lg hover:bg-slate-100 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={requestProof}
                                    onChange={(e) => setRequestProof(e.target.checked)}
                                    className="rounded text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-sm font-medium text-slate-700">Request More Proof / Clarification</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer px-2">
                                <input
                                    type="checkbox"
                                    checked={notify}
                                    onChange={(e) => setNotify(e.target.checked)}
                                    className="rounded text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-xs font-bold text-slate-500">Send Notification to Employee</span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                    <button onClick={onClose} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm">
                        Cancel
                    </button>
                    <button onClick={handleSend} disabled={!newComment.trim()} className="px-6 py-2.5 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-700 shadow-sm transition-colors text-sm flex items-center gap-2 disabled:opacity-50">
                        <Send size={16} /> Send Comment
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- View Declaration Modal (Updated) ---

const ViewDeclarationDetail: React.FC<ViewModalProps> = ({ doc, onClose, onEdit, onApprove, allDeclarations, onSwitchDoc, tdsRecords = [] }) => {
    const sortedTds = [...tdsRecords].sort((a, b) => a.month.localeCompare(b.month) || a.source.localeCompare(b.source));
    const totalTds = sortedTds.reduce((sum, t) => sum + (t.tds_amount || 0), 0);
    const tdsYears = Array.from(new Set(sortedTds.map(t => t.financial_year)));
    const getStagingStatusPill = (status: string) => {
        switch (status) {
            case 'Approved': return 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]';
            case 'Rejected': return 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]';
            case 'Partially Approved': return 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]';
            case 'Pending':
            case 'In Review':
            default:
                return 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]';
        }
    };

    const employeeSections = allDeclarations.filter((d: TaxDeclaration) => d.employee_id === doc.employee_id);
    const parentStatus = computeParentStatus(employeeSections);
    
    const totalDeclared = employeeSections.reduce((sum, section) => sum + (section.amount || 0), 0);
    const totalApproved = employeeSections.reduce((sum, section) => sum + (section.approved_amount || 0), 0);

    const maxLimit = SECTION_LIMITS[doc.type] || '-';

    const getInitials = (name: string) => {
        const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return 'U';
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    };

    const handleViewProof = (fileName: string) => {
        const dummyContent = `<html><head><title>${fileName}</title></head><body style="display:flex;justify-content:center;align-items:center;height:100vh;background:#f1f5f9;font-family:sans-serif;">
      <div style="background:white;padding:40px;border-radius:10px;box-shadow:0 4px 6px -1px rgb(0 0 0 / 0.1);text-align:center;">
        <h2 style="color:#1e293b;">Document Preview</h2>
        <p style="color:#64748b;margin-bottom:20px;">${fileName}</p>
        <div style="background:#f8fafc;border:2px dashed #cbd5e1;padding:40px;border-radius:8px;color:#94a3b8;">[Document Content Placeholder]</div>
      </div>
    </body></html>`;
        const blob = new Blob([dummyContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    };

    const handleDownloadProof = (fileName: string) => {
        const dummyContent = `Placeholder content for ${fileName}\n\nGenerated by CollabCRM system.`;
        const blob = new Blob([dummyContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const [openBreakdownCards, setOpenBreakdownCards] = useState<Record<number, boolean>>({});

    return (
        <div className="min-h-full bg-[#F2F4F7] flex flex-col overflow-hidden animate-in fade-in duration-200">
            {/* Staging Breadcrumb Bar */}
            <div className="bg-white border-b border-[#EAECF0] px-6 py-2.5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 text-[13px] text-[#667085]">
                    <button type="button" onClick={onClose} className="hover:text-[#3538CD] transition-colors cursor-pointer flex items-center">
                        <Home size={14} />
                    </button>
                    <ChevronRight size={13} className="text-[#D0D5DD]" />
                    <button type="button" onClick={onClose} className="hover:text-[#3538CD] transition-colors cursor-pointer font-medium">
                        Tax Declarations
                    </button>
                    <ChevronRight size={13} className="text-[#D0D5DD]" />
                    <span className="font-semibold text-[#444CE7]">{doc?.employee_name || 'Declaration'}</span>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F9FAFB] rounded-lg transition-colors cursor-pointer"
                    title="Close"
                >
                    <X size={18} />
                </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 lg:p-6 space-y-5 max-w-[1600px] w-full mx-auto">
                {/* Staging Top Employee Summary Strip */}
                <div className="bg-white rounded-xl border border-[#EAECF0] px-5 py-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        {doc?.avatar_url ? (
                            <img src={doc.avatar_url} alt="" className="w-11 h-11 rounded-full object-cover border border-[#EAECF0] shrink-0" />
                        ) : (
                            <div className="w-11 h-11 rounded-full bg-[#8098F9] text-white flex items-center justify-center font-semibold text-sm shrink-0">
                                {getInitials(doc?.employee_name || '')}
                            </div>
                        )}
                        <div>
                            <div className="text-[15px] font-semibold text-[#101828]">
                                {doc?.employee_name || 'N/A'} <span className="font-medium text-[#475467]">({doc?.employee_id || 'N/A'})</span>{' '}
                                <span className="text-[#444CE7]">- {doc?.financial_year || '2026-2027'}</span>
                            </div>
                            <div className="text-[12px] text-[#667085] mt-0.5">HR Manager</div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5">
                        <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-[#F9FAFB] text-[#344054] border border-[#EAECF0]">
                                {doc?.regime || 'Old Regime'}
                            </span>
                            <span className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium border ${getStagingStatusPill(parentStatus)}`}>
                                {parentStatus}
                            </span>
                        </div>

                        <div className="flex items-center gap-6">
                            <div>
                                <div className="text-[11px] text-[#667085]">Total Declared</div>
                                <div className="text-[16px] font-semibold text-[#101828] tabular-nums">₹ {totalDeclared.toLocaleString('en-IN')}</div>
                            </div>
                            <div>
                                <div className="text-[11px] text-[#667085]">Total Approved</div>
                                <div className="text-[16px] font-semibold text-[#667085] tabular-nums">₹ {totalApproved.toLocaleString('en-IN')}</div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onEdit}
                                className="w-9 h-9 rounded-lg border border-[#C7D7FE] text-[#444CE7] hover:bg-[#F5F8FF] flex items-center justify-center transition-colors cursor-pointer"
                                title="Edit Declaration"
                            >
                                <Edit2 size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium transition-colors cursor-pointer"
                            >
                                Submit
                            </button>
                        </div>
                    </div>
                </div>

                {/* Master-Detail Split Card */}
                <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
                    {/* Left Sections List */}
                    <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#EAECF0] p-4 bg-white">
                        <div className="mb-3">
                            <h4 className="text-[13.5px] font-semibold text-[#101828]">Sections</h4>
                            <p className="text-[11.5px] text-[#667085] mt-0.5 leading-snug">Select a section to view its declared investments.</p>
                        </div>
                        <div className="space-y-2.5">
                            {employeeSections.map((item) => {
                                const isActive = item.id === doc.id;
                                const proofCount = (item.proofs || []).length;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => onSwitchDoc(item.id)}
                                        className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer ${
                                            isActive
                                                ? 'border-[#8098F9] bg-[#F5F8FF]'
                                                : 'border-[#EAECF0] bg-white hover:border-[#D0D5DD]'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <span className={`text-[12.5px] font-semibold leading-snug ${isActive ? 'text-[#3538CD]' : 'text-[#101828]'}`}>
                                                {item.type_label || item.type}
                                            </span>
                                            <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium border shrink-0 ${getStagingStatusPill(item.status)}`}>
                                                {item.status}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between mt-2 text-[12px]">
                                            <span className="font-semibold text-[#101828] tabular-nums">
                                                ₹ {(item.amount || 0).toLocaleString('en-IN')}
                                            </span>
                                            {proofCount > 0 && (
                                                <span className="inline-flex items-center gap-1 text-[#667085] text-[11.5px]">
                                                    <Paperclip size={11} /> {proofCount}
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right Pane: Active Section Details */}
                    <div className="lg:col-span-9 p-6 space-y-5 bg-white">
                        {/* Section Top Meta & Approve/Reject Icons */}
                        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EAECF0]">
                            <div className="flex items-center gap-10 flex-wrap">
                                <div>
                                    <div className="text-[12px] text-[#667085]">Maximum Limit</div>
                                    <div className="text-[14px] font-semibold text-[#101828] mt-1">{maxLimit}</div>
                                </div>
                                <div>
                                    <div className="text-[12px] text-[#667085]">Declared Amount</div>
                                    <div className="text-[14px] font-semibold text-[#101828] mt-1 tabular-nums">
                                        ₹ {(doc?.amount || 0).toLocaleString('en-IN')}
                                    </div>
                                </div>
                                {(doc?.status === 'Approved' || doc?.status === 'Partially Approved') && (
                                    <div>
                                        <div className="text-[12px] text-[#667085]">Approved Amount</div>
                                        <div className="text-[14px] font-semibold text-[#17B26A] mt-1 tabular-nums">
                                            ₹ {(doc?.approved_amount ?? doc?.amount ?? 0).toLocaleString('en-IN')}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {doc?.status === 'Pending' && (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onApprove('Approved')}
                                        title="Approve Section"
                                        className="w-8 h-8 rounded-lg border border-[#ABEFC6] bg-[#ECFDF3] text-[#17B26A] hover:bg-[#D1FADF] flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                        <CheckCircle size={17} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onApprove('Rejected')}
                                        title="Reject Section"
                                        className="w-8 h-8 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] text-[#F04438] hover:bg-[#FEE4E2] flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                        <XCircle size={17} />
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Investments Count Header */}
                        <div className="flex items-center gap-2">
                            <span className="text-[13.5px] font-semibold text-[#101828]">Investments</span>
                            <span className="px-2 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[11px] font-medium">
                                {(doc?.breakdown || []).length || 1} {(doc?.breakdown || []).length === 1 ? 'Item' : 'Items'}
                            </span>
                        </div>

                        {/* Collapsible Investment Cards */}
                        <div className="space-y-3">
                            {(doc?.breakdown && doc.breakdown.length > 0
                                ? doc.breakdown
                                : [{ label: doc?.type_label || doc?.type || 'Declared Investment', amount: doc?.amount || 0 }]
                            ).map((item: any, idx: number) => {
                                const isCollapsed = openBreakdownCards[idx] === false;
                                return (
                                    <div key={idx} className="border border-[#EAECF0] rounded-xl overflow-hidden bg-white">
                                        <button
                                            type="button"
                                            onClick={() => setOpenBreakdownCards(prev => ({ ...prev, [idx]: isCollapsed }))}
                                            className="w-full px-5 py-3.5 border-b border-[#EAECF0] flex items-center justify-between text-left hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                                        >
                                            <span className="text-[13.5px] font-semibold text-[#101828]">{item?.label || 'N/A'}</span>
                                            {isCollapsed ? <ChevronDown size={16} className="text-[#667085]" /> : <ChevronUp size={16} className="text-[#667085]" />}
                                        </button>
                                        {!isCollapsed && (
                                            <div className="p-5 space-y-4">
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                    <div>
                                                        <div className="text-[11.5px] text-[#667085]">Declared Amount</div>
                                                        <div className="text-[14px] font-semibold text-[#101828] mt-0.5 tabular-nums">
                                                            ₹ {(item?.amount || 0).toLocaleString('en-IN')}
                                                        </div>
                                                    </div>
                                                    {doc?.status === 'Partially Approved' && (
                                                        <div>
                                                            <div className="text-[11.5px] text-[#667085]">Approved Amount</div>
                                                            <div className="text-[14px] font-semibold text-[#17B26A] mt-0.5 tabular-nums">
                                                                ₹ {(item?.approved_amount !== undefined ? item.approved_amount : item?.amount || 0).toLocaleString('en-IN')}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {doc?.hra_details && (
                                                        <>
                                                            <div>
                                                                <div className="text-[11.5px] text-[#667085]">Landlord Name</div>
                                                                <div className="text-[13.5px] font-medium text-[#101828] mt-0.5">{(doc.hra_details as any).landlord_name || '-'}</div>
                                                            </div>
                                                            <div>
                                                                <div className="text-[11.5px] text-[#667085]">Landlord PAN</div>
                                                                <div className="text-[13.5px] font-medium text-[#101828] mt-0.5">{(doc.hra_details as any).landlord_pan || '-'}</div>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>

                                                {/* Proofs Chips if on first item */}
                                                {idx === 0 && (doc?.proofs || []).length > 0 && (
                                                    <div>
                                                        <div className="text-[11.5px] text-[#667085] mb-2">Proofs</div>
                                                        <div className="flex flex-wrap gap-2">
                                                            {(doc.proofs || []).map((proof, pIdx) => (
                                                                <div key={pIdx} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#C7D7FE] bg-[#F5F8FF] text-[#3538CD] text-[12px] font-medium">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleViewProof(proof?.file_name || 'proof.pdf')}
                                                                        className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
                                                                    >
                                                                        <FileText size={13} />
                                                                        <span className="max-w-[180px] truncate">{proof?.file_name || 'File'}</span>
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDownloadProof(proof?.file_name || 'proof.pdf')}
                                                                        className="ml-1 text-[#444CE7] hover:text-[#101828] cursor-pointer"
                                                                        title="Download"
                                                                    >
                                                                        <Download size={12} />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* TDS already deducted (if imported) */}
                        {sortedTds.length > 0 && (
                            <div className="border border-[#EAECF0] rounded-xl overflow-hidden">
                                <div className="px-5 py-3 border-b border-[#EAECF0] bg-[#F9FAFB] flex items-center justify-between">
                                    <span className="text-[13px] font-semibold text-[#101828]">
                                        TDS Deducted So Far {tdsYears.length === 1 ? `(FY ${tdsYears[0]})` : ''}
                                    </span>
                                    <span className="text-[12.5px] font-semibold text-[#101828]">Total: ₹{totalTds.toLocaleString('en-IN')}</span>
                                </div>
                                <table className="w-full text-[13px] text-left">
                                    <thead className="bg-[#F9FAFB] text-[11.5px] font-medium text-[#475467] border-b border-[#EAECF0]">
                                        <tr>
                                            <th className="px-5 py-2.5">Month</th>
                                            <th className="px-5 py-2.5">Source</th>
                                            <th className="px-5 py-2.5 text-right">Gross Salary</th>
                                            <th className="px-5 py-2.5 text-right">TDS Deducted</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#EAECF0]">
                                        {sortedTds.map(t => (
                                            <tr key={t.id}>
                                                <td className="px-5 py-2.5 text-[#101828] font-medium">{t.month_label}</td>
                                                <td className="px-5 py-2.5 text-[#475467]">{t.source}</td>
                                                <td className="px-5 py-2.5 text-right text-[#475467]">{t.gross_salary ? `₹${t.gross_salary.toLocaleString('en-IN')}` : '-'}</td>
                                                <td className="px-5 py-2.5 text-right font-semibold text-[#101828]">₹{(t.tds_amount || 0).toLocaleString('en-IN')}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Mock data for HR Add Declarations feature ---
const MOCK_PENDING_PROOFS = [
    { empId: 'TF00456', name: 'Rahul Varma', dept: 'Marketing', desig: 'Marketing Manager', status: 'Proofs Pending', dueDate: '31 Mar 2026' },
    { empId: 'SU00111', name: 'Kunal Singh', dept: 'Operations', desig: 'Operations Lead', status: 'Proofs Pending', dueDate: '31 Mar 2026' },
    { empId: 'TF00789', name: 'Sneha Kapur', dept: 'Finance', desig: 'Financial Analyst', status: 'Partially Submitted', dueDate: '15 Mar 2026' },
    { empId: 'AC00212', name: 'Arjun Mehta', dept: 'HR', desig: 'HR Executive', status: 'Proofs Pending', dueDate: '31 Mar 2026' },
];

const MOCK_TAX_LIABILITY = [
    { empId: 'TF00123', name: 'Priya Sharma', dept: 'Engineering', desig: 'Senior Developer', annualCTC: 1800000, totalTax: 142600, monthlyTax: 11883, regime: 'New Regime' },
    { empId: 'TF00456', name: 'Rahul Varma', dept: 'Marketing', desig: 'Marketing Manager', annualCTC: 1200000, totalTax: 78000, monthlyTax: 6500, regime: 'Old Regime' },
    { empId: 'TF00789', name: 'Sneha Kapur', dept: 'Finance', desig: 'Financial Analyst', annualCTC: 1500000, totalTax: 112400, monthlyTax: 9367, regime: 'New Regime' },
    { empId: 'AC00212', name: 'Arjun Mehta', dept: 'HR', desig: 'HR Executive', annualCTC: 900000, totalTax: 42900, monthlyTax: 3575, regime: 'New Regime' },
    { empId: 'AC00345', name: 'Anita Desai', dept: 'Engineering', desig: 'Frontend Developer', annualCTC: 1100000, totalTax: 63700, monthlyTax: 5308, regime: 'Old Regime' },
    { empId: 'SU00111', name: 'Kunal Singh', dept: 'Operations', desig: 'Operations Lead', annualCTC: 1350000, totalTax: 95200, monthlyTax: 7933, regime: 'New Regime' },
];

const MOCK_EMPLOYEES_DECL = [
    { id: 'TF00123', name: 'Priya Sharma', department: 'Engineering', designation: 'Senior Developer' },
    { id: 'TF00456', name: 'Rahul Varma', department: 'Marketing', designation: 'Marketing Manager' },
    { id: 'TF00789', name: 'Sneha Kapur', department: 'Finance', designation: 'Financial Analyst' },
    { id: 'AC00212', name: 'Arjun Mehta', department: 'HR', designation: 'HR Executive' },
    { id: 'AC00345', name: 'Anita Desai', department: 'Engineering', designation: 'Frontend Developer' },
    { id: 'SU00111', name: 'Kunal Singh', department: 'Operations', designation: 'Operations Lead' },
];

const LAST_APPROVED_HR_DATA = [
    { id: 1, section: '80C', title: 'Life Insurance Premium (LIC)', amount: 25000 },
    { id: 2, section: '80C', title: 'Public Provident Fund (PPF)', amount: 20000 },
    { id: 3, section: '80D', title: 'Self, Spouse, Children (below 60 years)', amount: 15000 },
    { id: 4, section: 'HRA', title: 'House Rent Allowance', amount: 180000 },
];

const HR_DECL_SECTIONS = [
    { code: '80C', name: 'Section 80C', limit: '₹1,50,000', color: 'purple' },
    { code: '80D', name: 'Section 80D – Medical Insurance', limit: '₹1,00,000', color: 'sky' },
    { code: 'HRA', name: 'House Rent Allowance (HRA)', limit: 'Exemption based on Rent', color: 'orange' },
    { code: '80CCD', name: 'Section 80CCD – NPS', limit: '₹50,000', color: 'indigo' },
    { code: '80E', name: 'Section 80E – Education Loan', limit: 'No Max Limit', color: 'emerald' },
    { code: '80G', name: 'Section 80G – Donations', limit: '50% / 100% of donation', color: 'amber' },
    { code: 'OTHERS', name: 'Other Investments & Exemptions', limit: 'Various', color: 'slate' },
];

const SECTION_80C_OPTS = [
    'Mutual Funds (ELSS)',
    'National Savings Certificate (NSC)',
    'Tax Saving Fixed Deposit',
    'ULIP',
    'Home Loan Principal Repayment',
    'Tuition Fees',
    'Sukanya Samriddhi Yojana (SSY)',
    'Senior Citizen Savings Scheme',
    'NABARD Bonds',
    'Previous Employer PF',
    'Interest on National Saving Certificate',
    'Stamp Duty for Purchase of House Property',
    'Infrastructure Bonds',
    'Employee NPS Contribution – 80CCD(1)',
    'Pension Fund – 80CCC',
];
const SECTION_80D_OPTS = [
    'Health Insurance – Premium Paid by Employer (Deducted from Salary)',
    'Health Insurance – Self, Spouse & Children',
    'Health Insurance – Parents (Below 60)',
    'Health Insurance – Parents (60 & Above)',
    'Preventive Health Checkup – Self, Spouse & Children',
    'Preventive Health Checkup – Parents',
];
const SECTION_80DDB_OPTS = [
    'Medical Treatment – Self (Below 60)',
    'Medical Treatment – Dependent (Below 60)',
    'Medical Treatment – Dependent (60 & Above)',
];
const SECTION_HRA_OPTS = ['House Rent Allowance'];
const SECTION_80CCD_OPTS = ['80CCD(1B) – Additional NPS Contribution'];
const SECTION_80E_OPTS = ['Interest on Education Loan'];
const SECTION_80G_OPTS = ['Donations (100% Tax Exempt)', 'Donations (50% Tax Exempt)'];
const SECTION_OTHERS_OPTS = [
    '80U – Self Disability (Normal)',
    '80U – Self Disability (Severe)',
    '80DD – Dependent Disability (Normal)',
    '80DD – Dependent Disability (Severe)',
    '80E – Education Loan',
    '80G – Donations',
    'Leave Travel Allowance (LTA)',
    '80EE – Additional Home Loan Interest',
    '80EEA – Affordable Housing Loan Interest',
    '80EEB – Electric Vehicle Loan Interest',
    '80GGC – Donation to Political Parties',
    '80RRB – Royalty from Patent',
    '80GGA – Donations to Scientific Research / Rural Development',
];

const getSectionOpts = (code: string) => {
    if (code === '80C') return SECTION_80C_OPTS;
    if (code === '80D') return SECTION_80D_OPTS;
    if (code === '80DDB') return SECTION_80DDB_OPTS;
    if (code === 'HRA') return SECTION_HRA_OPTS;
    if (code === '80CCD') return SECTION_80CCD_OPTS;
    if (code === '80E') return SECTION_80E_OPTS;
    if (code === '80G') return SECTION_80G_OPTS;
    return SECTION_OTHERS_OPTS;
};

interface StagingInvestmentRow {
    id: number;
    type: string;
    amount: string;
    proofs: string[];
    locked?: boolean;
    hint?: string;
}

interface StagingHomeLoanItem {
    id: number;
    title: string;
    sanctionDate: string;
    sanctionedAmount: string;
    interestPaid: string;
    lenderName: string;
    lenderPan: string;
    open: boolean;
}

interface StagingLetOutItem {
    id: number;
    title: string;
    annualRent: string;
    municipalTax: string;
    hasHomeLoan: boolean;
    interestPaid: string;
    lenderName: string;
    lenderPan: string;
    open: boolean;
}

const parseNum = (val: string | number | undefined): number => {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    const digits = String(val).replace(/[^0-9]/g, '');
    return parseInt(digits, 10) || 0;
};

const fmtNum = (val: string | number | undefined): string => {
    const n = parseNum(val);
    return n > 0 ? n.toLocaleString('en-IN') : '';
};

const RupeesInput: React.FC<{
    value: string;
    onChange?: (val: string) => void;
    disabled?: boolean;
    placeholder?: string;
}> = ({ value, onChange, disabled, placeholder }) => (
    <div className="flex items-stretch border border-[#D0D5DD] rounded-lg overflow-hidden bg-white focus-within:border-[#444CE7]">
        <input
            type="text"
            value={value}
            disabled={disabled}
            placeholder={placeholder}
            onChange={(e) => onChange?.(e.target.value.replace(/[^0-9,]/g, ''))}
            className={`w-full px-3 py-2 text-[13.5px] text-[#101828] focus:outline-none tabular-nums ${disabled ? 'bg-[#F9FAFB] text-[#667085] cursor-not-allowed' : 'bg-white'}`}
        />
        <span className="px-3 bg-[#F9FAFB] border-l border-[#EAECF0] text-[#475467] text-[13px] flex items-center justify-center shrink-0">
            ₹
        </span>
    </div>
);

const HRDeclarationForm: React.FC<{
    employeeName: string;
    employeeId: string;
    mode: 'use_last' | 'new';
    regime?: string;
    initialFormData?: any;
    onBack: () => void;
    onSubmitDeclaration?: (
        totalDeclared: number,
        summarySections: any[],
        formData: any,
        allProofNames: string[]
    ) => Promise<void> | void;
}> = ({ employeeName, employeeId, mode, regime = 'Old Regime', initialFormData, onBack, onSubmitDeclaration }) => {
    const [isSaved, setIsSaved] = useState(false);

    // 1. Previous Employment Income
    const [showPrevEmp, setShowPrevEmp] = useState<boolean>(
        initialFormData?.showPrevEmp !== undefined ? !!initialFormData.showPrevEmp : mode === 'use_last'
    );
    const [prevEmp, setPrevEmp] = useState(() => initialFormData?.prevEmp || {
        employerName: mode === 'use_last' ? 'Het Prajapati' : '',
        employerPan: mode === 'use_last' ? 'ABCDE1234F' : '',
        employerAddress: mode === 'use_last' ? '23, harksa' : '',
        empFrom: mode === 'use_last' ? '2026-10-16' : '',
        empTo: mode === 'use_last' ? '2026-10-16' : '',
        taxableSalary: mode === 'use_last' ? '2,13,456' : '',
        tdsDeducted: mode === 'use_last' ? '2' : '',
        profTaxPaid: mode === 'use_last' ? '2' : '',
        proofs: mode === 'use_last' ? ['form16-prev-emp.pdf'] : [] as string[],
    });

    // 2. Home Loan Interest (Section 24B)
    const [homeLoans, setHomeLoans] = useState<StagingHomeLoanItem[]>(
        () => initialFormData?.homeLoans || (mode === 'use_last'
            ? [{ id: 1, title: 'Home Loan 1', sanctionDate: '2026-11-30', sanctionedAmount: '68,688', interestPaid: '6,767', lenderName: '', lenderPan: '', open: true }]
            : [])
    );

    // 3. Income from Let Out Property
    const [letOutProps, setLetOutProps] = useState<StagingLetOutItem[]>(
        () => initialFormData?.letOutProps || (mode === 'use_last'
            ? [{ id: 1, title: 'Let Out Property 1', annualRent: '3,60,000', municipalTax: '1,200', hasHomeLoan: true, interestPaid: '5,000', lenderName: 'HDFC Bank', lenderPan: '', open: true }]
            : [])
    );

    // 4. 80C Investments (includes auto-populated VPF + PF rows like Staging)
    const [sec80CRows, setSec80CRows] = useState<StagingInvestmentRow[]>(() => {
        if (Array.isArray(initialFormData?.sec80CRows)) return initialFormData.sec80CRows;
        const base: StagingInvestmentRow[] = [
            { id: 1, type: 'Voluntary Provident Fund (VPF)', amount: '44,335', proofs: [], locked: true, hint: 'This value is auto-populated from payroll records and cannot be edited.' },
            { id: 2, type: 'Employee Contribution towards PF', amount: '858', proofs: [], locked: true },
        ];
        if (mode === 'use_last') {
            base.push({ id: 3, type: 'Mutual Funds (ELSS)', amount: '25,000', proofs: ['elss-statement.pdf'] });
        }
        return base;
    });

    // 5. 80CCD(1B)
    const [sec80CCDAmt, setSec80CCDAmt] = useState<string>(
        initialFormData?.sec80CCDAmt !== undefined ? String(initialFormData.sec80CCDAmt) : (mode === 'use_last' ? '2,600' : '')
    );
    const [sec80CCDProofs, setSec80CCDProofs] = useState<string[]>(
        () => initialFormData?.sec80CCDProofs || (mode === 'use_last' ? ['nps-receipt.pdf'] : [])
    );
    const [show80CCD, setShow80CCD] = useState<boolean>(
        initialFormData?.show80CCD !== undefined ? !!initialFormData.show80CCD : true
    );

    // 6. 80D Medical Insurance
    const [sec80DRows, setSec80DRows] = useState<StagingInvestmentRow[]>(
        () => initialFormData?.sec80DRows || (mode === 'use_last' ? [{ id: 1, type: 'Health Insurance – Self, Spouse & Children', amount: '15,000', proofs: [] }] : [])
    );

    // 7. 80DDB Medical Treatment
    const [sec80DDBRows, setSec80DDBRows] = useState<StagingInvestmentRow[]>(
        () => initialFormData?.sec80DDBRows || []
    );

    // 8. Other Investments & Exemptions
    const [otherRows, setOtherRows] = useState<StagingInvestmentRow[]>(
        () => initialFormData?.otherRows || (mode === 'use_last' ? [{ id: 1, type: '80U – Self Disability (Normal)', amount: '200', proofs: ['disability-cert.pdf'] }] : [])
    );

    // 9. Professional Tax (auto-populated disabled row like Staging)
    const [profTaxDeclared] = useState<string>(initialFormData?.profTaxDeclared || '1,000');

    const prevEmpTotal = showPrevEmp ? parseNum(prevEmp.taxableSalary) : 0;
    const homeLoanTotal = homeLoans.reduce((s, h) => s + parseNum(h.interestPaid), 0);
    const letOutTotal = letOutProps.reduce((s, p) => s + parseNum(p.annualRent), 0);
    const sec80CTotal = sec80CRows.reduce((s, r) => s + parseNum(r.amount), 0);
    const sec80CCDTotal = show80CCD ? parseNum(sec80CCDAmt) : 0;
    const sec80DTotal = sec80DRows.reduce((s, r) => s + parseNum(r.amount), 0);
    const sec80DDBTotal = sec80DDBRows.reduce((s, r) => s + parseNum(r.amount), 0);
    const otherTotal = otherRows.reduce((s, r) => s + parseNum(r.amount), 0);
    const profTaxTotal = parseNum(profTaxDeclared);

    const totalDeclared =
        prevEmpTotal +
        homeLoanTotal +
        letOutTotal +
        sec80CTotal +
        sec80CCDTotal +
        sec80DTotal +
        sec80DDBTotal +
        otherTotal +
        profTaxTotal;

    const handleUploadProofPick = (onPicked: (fileName: string) => void) => {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.pdf,.png,.jpg,.jpeg';
        inp.onchange = (e: any) => {
            const f = e.target?.files?.[0];
            if (f) onPicked(f.name);
        };
        inp.click();
    };

    const handleSave = async () => {
        setIsSaved(true);
        try {
            const summarySections = [
                ...(showPrevEmp && prevEmpTotal > 0 ? [{ label: 'Previous Employment Income', amount: prevEmpTotal }] : []),
                ...(homeLoanTotal > 0 ? [{ label: 'Home Loan Interest (Section 24B)', amount: homeLoanTotal }] : []),
                ...(letOutTotal > 0 ? [{ label: 'Income from Let Out Property', amount: letOutTotal }] : []),
                ...(sec80CTotal > 0 ? [{ label: '80C Investments', amount: sec80CTotal }] : []),
                ...(sec80CCDTotal > 0 ? [{ label: '80CCD(1B) – Additional NPS Contribution', amount: sec80CCDTotal }] : []),
                ...(sec80DTotal > 0 ? [{ label: '80D Medical Insurance', amount: sec80DTotal }] : []),
                ...(sec80DDBTotal > 0 ? [{ label: '80DDB – Medical Treatment', amount: sec80DDBTotal }] : []),
                ...(otherTotal > 0 ? [{ label: 'Other Investments & Exemptions', amount: otherTotal }] : []),
                ...(profTaxTotal > 0 ? [{ label: 'Professional Tax', amount: profTaxTotal }] : []),
            ];
            const allProofNames = Array.from(new Set([
                ...(showPrevEmp ? prevEmp.proofs : []),
                ...sec80CRows.flatMap(r => r.proofs || []),
                ...(show80CCD ? sec80CCDProofs : []),
                ...sec80DRows.flatMap(r => r.proofs || []),
                ...sec80DDBRows.flatMap(r => r.proofs || []),
                ...otherRows.flatMap(r => r.proofs || []),
            ].filter(Boolean)));

            if (onSubmitDeclaration) {
                await onSubmitDeclaration(
                    totalDeclared,
                    summarySections,
                    { showPrevEmp, prevEmp, homeLoans, letOutProps, sec80CRows, sec80CCDAmt, sec80CCDProofs, show80CCD, sec80DRows, sec80DDBRows, otherRows, profTaxDeclared },
                    allProofNames
                );
            }
            setTimeout(onBack, 400);
        } catch (err: any) {
            setIsSaved(false);
            alert(`Failed to save declaration: ${err?.message || 'Unknown database error'}`);
        }
    };

    const renderTableSection = (
        title: string,
        desc: string,
        rows: StagingInvestmentRow[],
        setRows: React.Dispatch<React.SetStateAction<StagingInvestmentRow[]>>,
        options: string[],
        maxLimitText?: string,
        addDefaultFirst?: boolean,
        showAddButton = true
    ) => {
        const sectionSum = rows.reduce((s, r) => s + parseNum(r.amount), 0);
        return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-3 pt-1">
                    <h3 className="text-[13.5px] font-semibold text-[#101828]">{title}</h3>
                    <p className="text-[12px] text-[#667085] mt-1 leading-relaxed">{desc}</p>
                </div>
                <div className="lg:col-span-9 bg-white rounded-xl border border-[#EAECF0] shadow-2xs p-5 space-y-4">
                    {rows.length === 0 ? (
                        <button
                            type="button"
                            onClick={() => setRows([{ id: Date.now(), type: addDefaultFirst ? options[0] : '', amount: '', proofs: [] }])}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#C7D7FE] bg-[#F5F8FF] hover:bg-[#EEF4FF] text-[#3538CD] rounded-lg text-[12.5px] font-medium cursor-pointer"
                        >
                            <Plus size={14} /> Add
                        </button>
                    ) : (
                        <>
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-[13px] font-semibold text-[#444CE7]">
                                    Total declared: ₹ {sectionSum.toLocaleString('en-IN')}
                                    {maxLimitText ? ` (Max Limit: ${maxLimitText})` : ''}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">
                                    Pending
                                </span>
                            </div>

                            <div className="grid grid-cols-12 gap-3 text-[12px] font-medium text-[#344054]">
                                <div className="col-span-5">Investment Type <span className="text-[#F04438]">*</span></div>
                                <div className="col-span-3">Amount <span className="text-[#F04438]">*</span></div>
                                <div className="col-span-4">Proofs</div>
                            </div>

                            <div className="space-y-3">
                                {rows.map(row => (
                                    <div key={row.id} className="grid grid-cols-12 gap-3 items-center">
                                        <div className="col-span-5">
                                            {row.locked ? (
                                                <div className="relative" title={row.hint || ''}>
                                                    <div className="w-full px-3 py-2 border border-[#EAECF0] bg-[#F9FAFB] rounded-lg text-[13px] text-[#344054] flex items-center justify-between">
                                                        <span className="truncate">{row.type}</span>
                                                        <ChevronDown size={14} className="text-[#98A2B3] shrink-0" />
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="relative">
                                                    <select
                                                        value={row.type}
                                                        onChange={(e) =>
                                                            setRows(prev => prev.map(r => r.id === row.id ? { ...r, type: e.target.value } : r))
                                                        }
                                                        className="w-full px-3 py-2 pr-8 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] bg-white appearance-none focus:outline-none focus:border-[#444CE7]"
                                                    >
                                                        <option value="">Select</option>
                                                        {options.map(opt => (
                                                            <option key={opt} value={opt}>{opt}</option>
                                                        ))}
                                                    </select>
                                                    <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" />
                                                </div>
                                            )}
                                        </div>

                                        <div className="col-span-3">
                                            <RupeesInput
                                                value={row.amount}
                                                disabled={row.locked}
                                                onChange={(val) =>
                                                    setRows(prev => prev.map(r => r.id === row.id ? { ...r, amount: val } : r))
                                                }
                                            />
                                        </div>

                                        <div className="col-span-4 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                                {row.proofs.map((pf, pIdx) => (
                                                    <span key={pIdx} className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#C7D7FE] bg-[#F5F8FF] text-[#3538CD] text-[11.5px] max-w-[125px]">
                                                        <FileText size={11} className="shrink-0" />
                                                        <span className="truncate">{pf}</span>
                                                        {!row.locked && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setRows(prev => prev.map(r => r.id === row.id ? { ...r, proofs: r.proofs.filter((_, i) => i !== pIdx) } : r))}
                                                                className="text-[#444CE7] hover:text-[#101828] cursor-pointer"
                                                            >
                                                                <X size={11} />
                                                            </button>
                                                        )}
                                                    </span>
                                                ))}
                                                <button
                                                    type="button"
                                                    disabled={row.locked}
                                                    onClick={() => handleUploadProofPick((fn) => setRows(prev => prev.map(r => r.id === row.id ? { ...r, proofs: [...r.proofs, fn] } : r)))}
                                                    className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${
                                                        row.locked
                                                            ? 'border-[#EAECF0] text-[#D0D5DD] cursor-not-allowed'
                                                            : 'border-[#C7D7FE] bg-[#F5F8FF] text-[#444CE7] hover:bg-[#EEF4FF] cursor-pointer'
                                                    }`}
                                                    title={row.locked ? 'Auto-populated' : 'Upload proof'}
                                                >
                                                    <Plus size={13} />
                                                </button>
                                            </div>
                                            <button
                                                type="button"
                                                disabled={row.locked}
                                                onClick={() => setRows(prev => prev.filter(r => r.id !== row.id))}
                                                className={`p-1 shrink-0 ${row.locked ? 'text-[#D0D5DD] cursor-not-allowed' : 'text-[#F04438] hover:text-[#B42318] cursor-pointer'}`}
                                                title="Remove row"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {showAddButton && (
                                <button
                                    type="button"
                                    onClick={() => setRows(prev => [...prev, { id: Date.now(), type: '', amount: '', proofs: [] }])}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#C7D7FE] bg-[#F5F8FF] hover:bg-[#EEF4FF] text-[#3538CD] rounded-lg text-[12.5px] font-medium cursor-pointer"
                                >
                                    <Plus size={14} /> Add
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-full bg-[#F2F4F7] flex flex-col overflow-hidden animate-in fade-in duration-200">
            {/* Staging Breadcrumb */}
            <div className="bg-white border-b border-[#EAECF0] px-6 py-2.5 flex items-center gap-2 text-[13px] text-[#667085] shrink-0">
                <button type="button" onClick={onBack} className="hover:text-[#3538CD] cursor-pointer flex items-center">
                    <Home size={14} />
                </button>
                <ChevronRight size={13} className="text-[#D0D5DD]" />
                <button type="button" onClick={onBack} className="hover:text-[#3538CD] cursor-pointer font-medium">
                    Tax Declarations
                </button>
                <ChevronRight size={13} className="text-[#D0D5DD]" />
                <span className="font-medium text-[#667085]">{employeeName}</span>
                <ChevronRight size={13} className="text-[#D0D5DD]" />
                <span className="font-semibold text-[#444CE7]">Edit Declaration</span>
            </div>

            {/* Sticky Staging Header Strip */}
            <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 max-w-[1600px] w-full mx-auto shrink-0">
                <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-[19px] font-semibold text-[#101828]">
                        Edit Declaration - <span className="text-[#444CE7]">2026-2027</span>
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-white text-[#344054] border border-[#EAECF0]">
                        {employeeName} ({employeeId})
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[#EEF4FF] text-[#3538CD] border border-[#C7D7FE]">
                        {regime}
                    </span>
                </div>
                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <div className="text-[11px] text-[#667085]">Total Declared Amount</div>
                        <div className="text-[17px] font-semibold text-[#101828] tabular-nums">₹ {totalDeclared.toLocaleString('en-IN')}</div>
                    </div>
                    <button
                        type="button"
                        onClick={onBack}
                        className="px-4 py-2 bg-white border border-[#D0D5DD] text-[#344054] rounded-lg text-[13px] font-medium hover:bg-[#F9FAFB] cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaved}
                        className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-medium text-[13px] rounded-lg transition-colors flex items-center gap-2 disabled:opacity-70 cursor-pointer"
                    >
                        {isSaved ? <><Check size={15} /> Submitted</> : 'Submit Declaration'}
                    </button>
                </div>
            </div>

            {/* 9 Staging Two-Column Form Sections */}
            <div className="flex-1 overflow-y-auto px-6 pb-10 space-y-6 max-w-[1600px] w-full mx-auto">
                {/* 1. Previous Employment Income */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-3 pt-1">
                        <h3 className="text-[13.5px] font-semibold text-[#101828]">Previous Employment Income</h3>
                        <p className="text-[12px] text-[#667085] mt-1 leading-relaxed">
                            Income and TDS details from previous employer(s) in the current financial year
                        </p>
                    </div>
                    <div className="lg:col-span-9 bg-white rounded-xl border border-[#EAECF0] shadow-2xs p-5">
                        {!showPrevEmp ? (
                            <button
                                type="button"
                                onClick={() => setShowPrevEmp(true)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#C7D7FE] bg-[#F5F8FF] hover:bg-[#EEF4FF] text-[#3538CD] rounded-lg text-[12.5px] font-medium cursor-pointer"
                            >
                                <Plus size={14} /> Add
                            </button>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-center justify-end gap-2">
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">
                                        Pending
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setShowPrevEmp(false)}
                                        className="p-1 text-[#F04438] hover:text-[#B42318] cursor-pointer"
                                        title="Remove Previous Employment Income"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                            Employer Name <span className="text-[#F04438]">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={prevEmp.employerName}
                                            onChange={e => setPrevEmp(p => ({ ...p, employerName: e.target.value }))}
                                            placeholder="Enter employer name"
                                            className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] focus:outline-none focus:border-[#444CE7]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                            Employer PAN <span className="text-[#F04438]">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={prevEmp.employerPan}
                                            onChange={e => setPrevEmp(p => ({ ...p, employerPan: e.target.value.toUpperCase() }))}
                                            placeholder="ABCDE1234F"
                                            className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] uppercase focus:outline-none focus:border-[#444CE7]"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[12px] font-medium text-[#667085] mb-1.5">Employer Address</label>
                                    <input
                                        type="text"
                                        value={prevEmp.employerAddress}
                                        onChange={e => setPrevEmp(p => ({ ...p, employerAddress: e.target.value }))}
                                        placeholder="Enter employer address"
                                        className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] focus:outline-none focus:border-[#444CE7]"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[12px] font-medium text-[#667085] mb-1.5">Employment From</label>
                                        <div className="relative">
                                            <input
                                                type="date"
                                                value={prevEmp.empFrom}
                                                onChange={e => setPrevEmp(p => ({ ...p, empFrom: e.target.value }))}
                                                className="w-full px-3 py-2 pr-8 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] focus:outline-none focus:border-[#444CE7]"
                                            />
                                            {prevEmp.empFrom && (
                                                <button type="button" onClick={() => setPrevEmp(p => ({ ...p, empFrom: '' }))} className="absolute right-8 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828] cursor-pointer">
                                                    <X size={13} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[12px] font-medium text-[#667085] mb-1.5">Employment To</label>
                                        <div className="relative">
                                            <input
                                                type="date"
                                                value={prevEmp.empTo}
                                                onChange={e => setPrevEmp(p => ({ ...p, empTo: e.target.value }))}
                                                className="w-full px-3 py-2 pr-8 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] focus:outline-none focus:border-[#444CE7]"
                                            />
                                            {prevEmp.empTo && (
                                                <button type="button" onClick={() => setPrevEmp(p => ({ ...p, empTo: '' }))} className="absolute right-8 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828] cursor-pointer">
                                                    <X size={13} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="flex items-center gap-1 text-[12px] font-medium text-[#667085] mb-1.5">
                                            Total Taxable Salary <span className="text-[#F04438]">*</span> <Info size={12} className="text-[#98A2B3]" />
                                        </label>
                                        <RupeesInput value={prevEmp.taxableSalary} onChange={val => setPrevEmp(p => ({ ...p, taxableSalary: val }))} placeholder="0" />
                                    </div>
                                    <div>
                                        <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                            Total TDS Deducted <span className="text-[#F04438]">*</span>
                                        </label>
                                        <RupeesInput value={prevEmp.tdsDeducted} onChange={val => setPrevEmp(p => ({ ...p, tdsDeducted: val }))} placeholder="0" />
                                    </div>
                                    <div>
                                        <label className="flex items-center gap-1 text-[12px] font-medium text-[#667085] mb-1.5">
                                            Professional Tax Paid <span className="text-[#F04438]">*</span> <Info size={12} className="text-[#98A2B3]" />
                                        </label>
                                        <RupeesInput value={prevEmp.profTaxPaid} onChange={val => setPrevEmp(p => ({ ...p, profTaxPaid: val }))} placeholder="0" />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="block text-[12px] font-medium text-[#667085]">Proofs</label>
                                    {prevEmp.proofs.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {prevEmp.proofs.map((pf, idx) => (
                                                <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#C7D7FE] bg-[#F5F8FF] text-[#3538CD] text-[12px]">
                                                    <FileText size={12} />
                                                    <span>{pf}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setPrevEmp(p => ({ ...p, proofs: p.proofs.filter((_, i) => i !== idx) }))}
                                                        className="text-[#444CE7] hover:text-[#101828] cursor-pointer"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => handleUploadProofPick(fn => setPrevEmp(p => ({ ...p, proofs: [...p.proofs, fn] })))}
                                        className="px-3.5 py-1.5 rounded-lg border border-[#C7D7FE] bg-[#F5F8FF] hover:bg-[#EEF4FF] text-[#3538CD] text-[12.5px] font-medium cursor-pointer"
                                    >
                                        Upload Proof
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. Home Loan Interest (Section 24B) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-3 pt-1">
                        <h3 className="text-[13.5px] font-semibold text-[#101828]">Home Loan Interest (Section 24B)</h3>
                        <p className="text-[12px] text-[#667085] mt-1 leading-relaxed">
                            Deduction on interest paid on home loan. ₹2,00,000 for self-occupied; no limit for let-out property
                        </p>
                    </div>
                    <div className="lg:col-span-9 bg-white rounded-xl border border-[#EAECF0] shadow-2xs p-5 space-y-4">
                        {homeLoans.length > 0 && (
                            <div className="flex justify-end">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">
                                    Pending
                                </span>
                            </div>
                        )}
                        {homeLoans.map((loan, idx) => (
                            <div key={loan.id} className="border border-[#EAECF0] rounded-xl overflow-hidden bg-white">
                                <div className="px-4 py-3 flex items-center justify-between bg-white border-b border-[#EAECF0]">
                                    <button
                                        type="button"
                                        onClick={() => setHomeLoans(prev => prev.map(h => h.id === loan.id ? { ...h, open: !h.open } : h))}
                                        className="flex items-center gap-2 text-left cursor-pointer"
                                    >
                                        <span className="text-[13.5px] font-semibold text-[#101828]">{loan.title || `Home Loan ${idx + 1}`}</span>
                                        <span className="text-[13px] text-[#667085] tabular-nums">₹ {fmtNum(loan.interestPaid) || '0'}</span>
                                    </button>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setHomeLoans(prev => prev.filter(h => h.id !== loan.id))}
                                            className="p-1 text-[#F04438] hover:text-[#B42318] cursor-pointer"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setHomeLoans(prev => prev.map(h => h.id === loan.id ? { ...h, open: !h.open } : h))}
                                            className="p-1 text-[#667085] cursor-pointer"
                                        >
                                            {loan.open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                        </button>
                                    </div>
                                </div>
                                {loan.open && (
                                    <div className="p-4 space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                                    Loan Sanction Date <span className="text-[#F04438]">*</span>
                                                </label>
                                                <input
                                                    type="date"
                                                    value={loan.sanctionDate}
                                                    onChange={e => setHomeLoans(prev => prev.map(h => h.id === loan.id ? { ...h, sanctionDate: e.target.value } : h))}
                                                    className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] focus:outline-none focus:border-[#444CE7]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                                    Sanctioned Loan Amount <span className="text-[#F04438]">*</span>
                                                </label>
                                                <RupeesInput value={loan.sanctionedAmount} onChange={val => setHomeLoans(prev => prev.map(h => h.id === loan.id ? { ...h, sanctionedAmount: val } : h))} />
                                            </div>
                                            <div>
                                                <label className="flex items-center gap-1 text-[12px] font-medium text-[#667085] mb-1.5">
                                                    Interest Paid on Home Loan <span className="text-[#F04438]">*</span> <Info size={12} className="text-[#98A2B3]" />
                                                </label>
                                                <RupeesInput value={loan.interestPaid} onChange={val => setHomeLoans(prev => prev.map(h => h.id === loan.id ? { ...h, interestPaid: val } : h))} />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-[12px] font-medium text-[#667085] mb-1.5">Name of the Lender</label>
                                                <input
                                                    type="text"
                                                    value={loan.lenderName}
                                                    onChange={e => setHomeLoans(prev => prev.map(h => h.id === loan.id ? { ...h, lenderName: e.target.value } : h))}
                                                    className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] focus:outline-none focus:border-[#444CE7]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[12px] font-medium text-[#667085] mb-1.5">Lender PAN</label>
                                                <input
                                                    type="text"
                                                    value={loan.lenderPan}
                                                    onChange={e => setHomeLoans(prev => prev.map(h => h.id === loan.id ? { ...h, lenderPan: e.target.value.toUpperCase() } : h))}
                                                    className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] uppercase focus:outline-none focus:border-[#444CE7]"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                        <button
                            type="button"
                            onClick={() => setHomeLoans(prev => [...prev, { id: Date.now(), title: `Home Loan ${prev.length + 1}`, sanctionDate: '', sanctionedAmount: '', interestPaid: '', lenderName: '', lenderPan: '', open: true }])}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#C7D7FE] bg-[#F5F8FF] hover:bg-[#EEF4FF] text-[#3538CD] rounded-lg text-[12.5px] font-medium cursor-pointer"
                        >
                            <Plus size={14} /> Add
                        </button>
                    </div>
                </div>

                {/* 3. Income from Let Out Property */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-3 pt-1">
                        <h3 className="text-[13.5px] font-semibold text-[#101828]">Income from Let Out Property</h3>
                        <p className="text-[12px] text-[#667085] mt-1 leading-relaxed">
                            Net annual income from rented property after property tax, 30% standard deduction and home loan interest
                        </p>
                    </div>
                    <div className="lg:col-span-9 bg-white rounded-xl border border-[#EAECF0] shadow-2xs p-5 space-y-4">
                        {letOutProps.length > 0 && (
                            <div className="flex justify-end">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">
                                    Pending
                                </span>
                            </div>
                        )}
                        {letOutProps.map((prop, idx) => (
                            <div key={prop.id} className="border border-[#EAECF0] rounded-xl overflow-hidden bg-white">
                                <div className="px-4 py-3 flex items-center justify-between bg-white border-b border-[#EAECF0]">
                                    <button
                                        type="button"
                                        onClick={() => setLetOutProps(prev => prev.map(p => p.id === prop.id ? { ...p, open: !p.open } : p))}
                                        className="flex items-center gap-2 text-left cursor-pointer"
                                    >
                                        <span className="text-[13.5px] font-semibold text-[#101828]">{prop.title || `Let Out Property ${idx + 1}`}</span>
                                        <span className="text-[13px] text-[#667085] tabular-nums">₹ {fmtNum(prop.annualRent) || '0'}/yr</span>
                                    </button>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setLetOutProps(prev => prev.filter(p => p.id !== prop.id))}
                                            className="p-1 text-[#F04438] hover:text-[#B42318] cursor-pointer"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setLetOutProps(prev => prev.map(p => p.id === prop.id ? { ...p, open: !p.open } : p))}
                                            className="p-1 text-[#667085] cursor-pointer"
                                        >
                                            {prop.open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                        </button>
                                    </div>
                                </div>
                                {prop.open && (
                                    <div className="p-4 space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                                    Annual Rent Received <span className="text-[#F04438]">*</span>
                                                </label>
                                                <RupeesInput value={prop.annualRent} onChange={val => setLetOutProps(prev => prev.map(p => p.id === prop.id ? { ...p, annualRent: val } : p))} />
                                            </div>
                                            <div>
                                                <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                                    Municipal Taxes Paid <span className="text-[#F04438]">*</span>
                                                </label>
                                                <RupeesInput value={prop.municipalTax} onChange={val => setLetOutProps(prev => prev.map(p => p.id === prop.id ? { ...p, municipalTax: val } : p))} />
                                            </div>
                                        </div>

                                        <label className="flex items-center gap-2 text-[13px] font-medium text-[#101828] cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={prop.hasHomeLoan}
                                                onChange={e => setLetOutProps(prev => prev.map(p => p.id === prop.id ? { ...p, hasHomeLoan: e.target.checked } : p))}
                                                className="w-4 h-4 rounded border-[#D0D5DD] accent-[#444CE7] cursor-pointer"
                                            />
                                            <span>Does this property have a home loan?</span>
                                        </label>

                                        {prop.hasHomeLoan && (
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                <div>
                                                    <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                                        Interest Paid <span className="text-[#F04438]">*</span>
                                                    </label>
                                                    <RupeesInput value={prop.interestPaid} onChange={val => setLetOutProps(prev => prev.map(p => p.id === prop.id ? { ...p, interestPaid: val } : p))} />
                                                </div>
                                                <div>
                                                    <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                                        Lender Name <span className="text-[#F04438]">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={prop.lenderName}
                                                        onChange={e => setLetOutProps(prev => prev.map(p => p.id === prop.id ? { ...p, lenderName: e.target.value } : p))}
                                                        className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] focus:outline-none focus:border-[#444CE7]"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[12px] font-medium text-[#667085] mb-1.5">Lender PAN</label>
                                                    <input
                                                        type="text"
                                                        value={prop.lenderPan}
                                                        onChange={e => setLetOutProps(prev => prev.map(p => p.id === prop.id ? { ...p, lenderPan: e.target.value.toUpperCase() } : p))}
                                                        className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] uppercase focus:outline-none focus:border-[#444CE7]"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                        <button
                            type="button"
                            onClick={() => setLetOutProps(prev => [...prev, { id: Date.now(), title: `Let Out Property ${prev.length + 1}`, annualRent: '', municipalTax: '', hasHomeLoan: false, interestPaid: '', lenderName: '', lenderPan: '', open: true }])}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#C7D7FE] bg-[#F5F8FF] hover:bg-[#EEF4FF] text-[#3538CD] rounded-lg text-[12.5px] font-medium cursor-pointer"
                        >
                            <Plus size={14} /> Add
                        </button>
                    </div>
                </div>

                {/* 4. 80C Investments */}
                {renderTableSection(
                    '80C Investments',
                    'Deduction on investments in specified instruments. Combined limit ₹1,50,000',
                    sec80CRows,
                    setSec80CRows,
                    SECTION_80C_OPTS,
                    '₹ 1,50,000',
                    false,
                    true
                )}

                {/* 5. 80CCD(1B) – Additional NPS Contribution */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-3 pt-1">
                        <h3 className="text-[13.5px] font-semibold text-[#101828]">80CCD(1B) – Additional NPS Contribution</h3>
                        <p className="text-[12px] text-[#667085] mt-1 leading-relaxed">
                            80CCD(1B) extra ₹50,000 above 80C ₹1,50,000 limit
                        </p>
                    </div>
                    <div className="lg:col-span-9 bg-white rounded-xl border border-[#EAECF0] shadow-2xs p-5 space-y-4">
                        {!show80CCD ? (
                            <button
                                type="button"
                                onClick={() => setShow80CCD(true)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#C7D7FE] bg-[#F5F8FF] hover:bg-[#EEF4FF] text-[#3538CD] rounded-lg text-[12.5px] font-medium cursor-pointer"
                            >
                                <Plus size={14} /> Add
                            </button>
                        ) : (
                            <>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-[13px] font-semibold text-[#444CE7]">
                                        Total declared: ₹ {sec80CCDTotal.toLocaleString('en-IN')} (Max Limit: ₹ 50,000)
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">
                                        Pending
                                    </span>
                                </div>
                                <div className="grid grid-cols-12 gap-3 text-[12px] font-medium text-[#344054]">
                                    <div className="col-span-5">Investment Type <span className="text-[#F04438]">*</span></div>
                                    <div className="col-span-3">Amount <span className="text-[#F04438]">*</span></div>
                                    <div className="col-span-4">Proofs</div>
                                </div>
                                <div className="grid grid-cols-12 gap-3 items-center">
                                    <div className="col-span-5">
                                        <div className="text-[13px] font-medium text-[#101828]">80CCD(1B) – Additional NPS Contribution</div>
                                        <div className="text-[11.5px] text-[#667085] mt-0.5">Max Limit: ₹ 50,000</div>
                                    </div>
                                    <div className="col-span-3">
                                        <RupeesInput value={sec80CCDAmt} onChange={setSec80CCDAmt} placeholder="0" />
                                    </div>
                                    <div className="col-span-4 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {sec80CCDProofs.map((pf, idx) => (
                                                <span key={idx} className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#C7D7FE] bg-[#F5F8FF] text-[#3538CD] text-[11.5px]">
                                                    <FileText size={11} />
                                                    <span className="max-w-[100px] truncate">{pf}</span>
                                                    <button type="button" onClick={() => setSec80CCDProofs(prev => prev.filter((_, i) => i !== idx))} className="cursor-pointer">
                                                        <X size={11} />
                                                    </button>
                                                </span>
                                            ))}
                                            <button
                                                type="button"
                                                onClick={() => handleUploadProofPick(fn => setSec80CCDProofs(prev => [...prev, fn]))}
                                                className="w-7 h-7 rounded-full border border-[#C7D7FE] bg-[#F5F8FF] text-[#444CE7] hover:bg-[#EEF4FF] flex items-center justify-center cursor-pointer"
                                                title="Upload proof"
                                            >
                                                <Plus size={13} />
                                            </button>
                                        </div>
                                        <button type="button" onClick={() => { setShow80CCD(false); setSec80CCDAmt(''); }} className="p-1 text-[#F04438] hover:text-[#B42318] cursor-pointer">
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* 6. 80D Medical Insurance */}
                {renderTableSection(
                    '80D Medical Insurance',
                    'Deduction on health insurance premiums. ₹25,000 self/family; ₹25,000 parents below 60 or ₹50,000 parents above 60',
                    sec80DRows,
                    setSec80DRows,
                    SECTION_80D_OPTS,
                    '₹ 75,000',
                    false,
                    true
                )}

                {/* 7. 80DDB – Medical Treatment */}
                {renderTableSection(
                    '80DDB – Medical Treatment',
                    'Deduction on medical expenses for specified diseases. ₹40,000 for self/dependent below 60; ₹1,00,000 if patient is senior citizen',
                    sec80DDBRows,
                    setSec80DDBRows,
                    SECTION_80DDB_OPTS,
                    '₹ 1,00,000',
                    false,
                    true
                )}

                {/* 8. Other Investments & Exemptions */}
                {renderTableSection(
                    'Other Investments & Exemptions',
                    'Disability deductions and other specific investment instruments',
                    otherRows,
                    setOtherRows,
                    SECTION_OTHERS_OPTS,
                    undefined,
                    false,
                    true
                )}

                {/* 9. Professional Tax */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-3 pt-1">
                        <h3 className="text-[13.5px] font-semibold text-[#101828]">Professional Tax</h3>
                        <p className="text-[12px] text-[#667085] mt-1 leading-relaxed">
                            Professional tax paid during the financial year deductible under old regime
                        </p>
                    </div>
                    <div className="lg:col-span-9 bg-white rounded-xl border border-[#EAECF0] shadow-2xs p-5 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-[13px] font-semibold text-[#444CE7]">
                                Total declared: ₹ {profTaxTotal.toLocaleString('en-IN')}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">
                                Pending
                            </span>
                        </div>
                        <div className="grid grid-cols-12 gap-3 text-[12px] font-medium text-[#344054]">
                            <div className="col-span-5">Investment Type <span className="text-[#F04438]">*</span></div>
                            <div className="col-span-3">Amount <span className="text-[#F04438]">*</span></div>
                            <div className="col-span-4">Proofs</div>
                        </div>
                        <div className="grid grid-cols-12 gap-3 items-center">
                            <div className="col-span-5 text-[13px] font-medium text-[#101828]">Professional Tax</div>
                            <div className="col-span-3">
                                <RupeesInput value={profTaxDeclared} disabled />
                            </div>
                            <div className="col-span-4 flex items-center justify-between">
                                <button type="button" disabled className="w-7 h-7 rounded-full border border-[#EAECF0] text-[#D0D5DD] flex items-center justify-center cursor-not-allowed">
                                    <Plus size={13} />
                                </button>
                                <button type="button" disabled className="p-1 text-[#D0D5DD] cursor-not-allowed">
                                    <Trash2 size={15} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Main Container ---

interface TaxDeclarationsManagementProps {
    userRole?: string;
}

const TaxDeclarationsManagement: React.FC<TaxDeclarationsManagementProps> = ({ userRole = 'HR_MANAGER' }) => {
    const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
    const [modalMode, setModalMode] = useState<'VIEW' | 'EDIT' | 'APPROVE' | 'COMMENT' | null>(null);
    const [initialDecision, setInitialDecision] = useState<'Approved' | 'Partially Approved' | 'Rejected'>('Approved');
    const [isForm16ModalOpen, setIsForm16ModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [declarations, setDeclarations] = useState<TaxDeclaration[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // HR Add Declarations flow
    const [hrDeclView, setHrDeclView] = useState<'SELECT' | 'FORM' | null>(null);
    const [hrDeclEmpId, setHrDeclEmpId] = useState('');
    const [hrDeclOption, setHrDeclOption] = useState<'use_last' | 'new'>('use_last');
    const [showPendingProofsRSP, setShowPendingProofsRSP] = useState(false);
    const [showTaxLiabilityRSP, setShowTaxLiabilityRSP] = useState(false);
    const [editDeclDocId, setEditDeclDocId] = useState<string | null>(null);

    // Import Declarations & TDS
    // Import button first asks what to import, then opens that import flow
    const [showImportOptions, setShowImportOptions] = useState(false);
    const [importType, setImportType] = useState<TaxImportType | null>(null);
    const [tdsRecords, setTdsRecords] = useState<TdsRecord[]>([]);
    const [dbEmployees, setDbEmployees] = useState<{ id: string; name: string; department?: string; designation?: string; regime?: string; avatar_url?: string }[]>([]);
    const canImport = userRole === 'HR_MANAGER' || userRole === 'SUPER_ADMIN';

    // FIELDS configuration for Staging Lookup Filter
    const FIELDS = [
        { name: 'Employee Name', icon: User },
        { name: 'Type', icon: FileText },
        { name: 'Status', icon: CheckSquare },
        { name: 'Created at', icon: Calendar },
        { name: 'Hidden Profile', icon: Eye }
    ];

    const [currentPage, setCurrentPage] = useState(1);
    const [recordsPerPage, setRecordsPerPage] = useState(10);
    const [sortBy, setSortBy] = useState<'none' | 'name' | 'amount' | 'status'>('none');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [viewOptionsOpen, setViewOptionsOpen] = useState(false);
    const [viewOptionsSub, setViewOptionsSub] = useState<'main' | 'columns' | 'sort' | 'perPage'>('main');
    const viewOptionsRef = useRef<HTMLDivElement>(null);

    const DEFAULT_DECL_COLS = [
        { id: 'no', label: 'No.', visible: true },
        { id: 'employee', label: 'Employee Name & ID', visible: true },
        { id: 'type', label: 'Type', visible: true },
        { id: 'fy', label: 'Financial Year', visible: true },
        { id: 'amount', label: 'Declared Amount', visible: true },
        { id: 'status', label: 'Status', visible: true },
        { id: 'createdBy', label: 'Created By', visible: true },
        { id: 'modifiedBy', label: 'Last Modified By', visible: true },
        { id: 'actions', label: 'Actions', visible: true },
    ];
    const [declColumns, setDeclColumns] = useState(DEFAULT_DECL_COLS);
    const isDeclColVisible = (id: string) => declColumns.find(c => c.id === id)?.visible !== false;

    useEffect(() => {
        const handleVOOutside = (e: MouseEvent) => {
            if (viewOptionsRef.current && !viewOptionsRef.current.contains(e.target as Node)) {
                setViewOptionsOpen(false);
                setViewOptionsSub('main');
            }
        };
        document.addEventListener('mousedown', handleVOOutside);
        return () => document.removeEventListener('mousedown', handleVOOutside);
    }, []);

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

    const getOptionsForField = (field: string) => {
        if (field === 'Type' || field === 'Declaration Type') {
            return ['Investment Declaration', 'Proof of Investment'];
        }
        if (field === 'Status') {
            return ['Pending', 'Approved', 'Partially Approved', 'Rejected', 'Draft'];
        }
        if (field === 'Hidden Profile') {
            return ['Yes', 'No'];
        }
        if (field === 'Section') {
            return ['80C', '80D', '80CCD', 'HRA', '80G', 'Others'];
        }

        const uniqueValues = new Set<string>();
        (declarations || []).forEach(doc => {
            if (field === 'Employee' || field === 'Employee Name') {
                uniqueValues.add(doc.employee_name || '');
            } else if (field === 'Created at') {
                uniqueValues.add(doc.created_at || doc.submitted_date || '');
            }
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
            const vals = currentOperator === 'Contains' ? [tempContainsText] : tempValues;
            if (vals.length > 0 && (currentOperator !== 'Contains' || vals[0].trim() !== '')) {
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

    const fetchDeclarations = async () => {
        setIsLoading(true);
        const [{ data, error }, { data: empRows }] = await Promise.all([
            supabase
                .from('tax_declarations')
                .select('*')
                .order('submitted_date', { ascending: false }),
            supabase
                .from('employees')
                .select('id, eid, name, department, designation, tax_regime, avatar_url')
        ]);

        const empMap = new Map<string, any>();
        if (Array.isArray(empRows)) {
            const mappedEmps = empRows.map((e: any) => ({
                id: e.eid || String(e.id),
                name: e.name || e.eid || `Emp ${e.id}`,
                department: e.department || '',
                designation: e.designation || '',
                regime: e.tax_regime || 'Old Regime',
                avatar_url: e.avatar_url || ''
            }));
            setDbEmployees(mappedEmps);
            empRows.forEach((e: any) => {
                if (e.eid) empMap.set(String(e.eid), e);
                if (e.id) empMap.set(String(e.id), e);
            });
        }

        if (!error && data && data.length > 0) {
            const mappedData = data.map((d: any) => {
                const extra = d.declaration_data || {};
                const emp = empMap.get(String(d.employee_id));
                return {
                    ...d,
                    employee_name: d.employee_name || emp?.name || `Employee (${d.employee_id})`,
                    avatar_url: emp?.avatar_url || d.avatar_url || extra.avatar_url,
                    type: d.type || '80C',
                    type_label: d.type_label || extra.type_label || (d.type === '80C' ? '80C Investments' : d.type) || 'Investment Declaration',
                    amount: Number(d.amount || 0),
                    breakdown: d.breakdown || extra.breakdown || [],
                    proofs: d.proofs || extra.proofs || [],
                    created_by: d.created_by || extra.created_by || 'HR Manager',
                    created_at: d.created_at_label || extra.created_at || d.submitted_date || d.created_at,
                    last_modified_by: d.last_modified_by || 'HR Manager',
                    last_modified_at: extra.last_modified_at || (d.last_updated_at ? new Date(d.last_updated_at).toLocaleString('en-IN') : ''),
                    source: extra.source,
                    hra_details: extra.hra_details,
                    declaration_data: extra
                };
            });
            setDeclarations(mappedData);
        } else {
            setDeclarations(MOCK_TAX_DECLARATIONS);
        }
        setIsLoading(false);
    };

    const fetchTdsRecords = async () => {
        try {
            const { data, error } = await supabase.from('employee_tds_history').select('*').order('month', { ascending: true });
            if (!error && data) setTdsRecords(data as TdsRecord[]);
        } catch { /* table not created yet or database not reachable */ }
    };

    useEffect(() => {
        fetchDeclarations();
        fetchTdsRecords();
    }, []);

    // Employees known on this screen, for Declare Investments & Excel import
    const importEmployees = useMemo(() => {
        const map = new Map<string, { id: string; name: string; department?: string; designation?: string }>();
        dbEmployees.forEach(e => map.set(e.id, { id: e.id, name: e.name, department: e.department, designation: e.designation }));
        MOCK_EMPLOYEES_DECL.forEach(e => { if (!map.has(e.id)) map.set(e.id, e); });
        declarations.forEach(d => { if (d.employee_id && !map.has(d.employee_id)) map.set(d.employee_id, { id: d.employee_id, name: d.employee_name || d.employee_id }); });
        return Array.from(map.values());
    }, [dbEmployees, declarations]);

    const importSections = useMemo(() => HR_DECL_SECTIONS.map(s => ({ code: s.code, name: s.name, options: getSectionOpts(s.code) })), []);

    const handleImportData = async ({ declarations: imported, tdsRecords: importedTds }: TaxImportResult) => {
        // Show the data right away; the database save below is best-effort
        if (imported.length > 0) {
            const ids = new Set(imported.map(d => d.id));
            setDeclarations(prev => [...imported.filter(d => !prev.some(p => p.id === d.id)), ...prev.map(p => ids.has(p.id) ? imported.find(d => d.id === p.id)! : p)]);
        }
        if (importedTds.length > 0) {
            const ids = new Set(importedTds.map(t => t.id));
            setTdsRecords(prev => [...prev.filter(t => !ids.has(t.id)), ...importedTds]);
        }

        let declarationsSaved = true;
        let tdsSaved = true;
        if (imported.length > 0) {
            try {
                const { error } = await supabase.from('tax_declarations').upsert(imported.map(d => ({
                    id: d.id,
                    employee_id: d.employee_id,
                    employee_name: d.employee_name,
                    type: d.type,
                    amount: d.amount,
                    approved_amount: d.approved_amount ?? null,
                    submitted_date: d.submitted_date,
                    status: d.status,
                    notes: d.notes,
                    last_modified_by: d.last_modified_by,
                    regime: d.regime,
                    financial_year: d.financial_year,
                    declaration_data: {
                        source: d.source,
                        type_label: d.type_label,
                        breakdown: d.breakdown,
                        created_by: d.created_by,
                        created_at: d.created_at,
                        hra_details: d.hra_details
                    }
                })));
                if (error) { declarationsSaved = false; console.error('Error saving imported declarations:', error); }
            } catch (err) { declarationsSaved = false; console.error('Error saving imported declarations:', err); }
        }
        if (importedTds.length > 0) {
            try {
                const { error } = await supabase.from('employee_tds_history').upsert(importedTds);
                if (error) { tdsSaved = false; console.error('Error saving imported TDS:', error); }
            } catch (err) { tdsSaved = false; console.error('Error saving imported TDS:', err); }
        }
        return { declarationsSaved, tdsSaved };
    };

    const selectedDoc = declarations.find(d => d.id === selectedDocId);

    const filteredDeclarations = useMemo(() => {
        return (declarations || []).filter(doc => {
            // 1. Text Search (searchTerm)
            const matchesSearch = searchTerm ? (
                (doc.employee_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (doc.employee_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (doc.amount || 0).toString().includes(searchTerm) ||
                (doc.approved_amount || 0).toString().includes(searchTerm)
            ) : true;

            if (!matchesSearch) return false;

            // 2. Lookup Filters
            for (const filter of completedFilters) {
                let docValue = '';
                if (filter.field === 'Employee' || filter.field === 'Employee Name') {
                    docValue = doc.employee_name || '';
                } else if (filter.field === 'Type' || filter.field === 'Declaration Type') {
                    docValue = (doc.proofs && doc.proofs.length > 0) || doc.status === 'Approved' || doc.status === 'Partially Approved'
                        ? 'Proof of Investment'
                        : 'Investment Declaration';
                } else if (filter.field === 'Status') {
                    const empSections = declarations.filter((d: TaxDeclaration) => d.employee_id === doc.employee_id);
                    docValue = computeParentStatus(empSections);
                } else if (filter.field === 'Created at') {
                    docValue = doc.created_at || doc.submitted_date || '';
                } else if (filter.field === 'Hidden Profile') {
                    docValue = 'No';
                } else if (filter.field === 'Section') {
                    docValue = doc.type || '';
                }

                const isMatch = filter.operator === 'Contains'
                    ? docValue.toLowerCase().includes(filter.values[0].toLowerCase())
                    : filter.values.some(val => val.toLowerCase() === docValue.toLowerCase());

                if (filter.operator === 'Is' || filter.operator === 'Contains') {
                    if (!isMatch) return false;
                } else { // 'Is not'
                    if (isMatch) return false;
                }
            }

            return true;
        });
    }, [declarations, searchTerm, completedFilters]);

    const sortedDeclarations = useMemo(() => {
        const list = [...filteredDeclarations];
        if (sortBy === 'none') return list;
        list.sort((a, b) => {
            let cmp = 0;
            if (sortBy === 'name') cmp = (a.employee_name || '').localeCompare(b.employee_name || '');
            else if (sortBy === 'amount') cmp = (a.amount || 0) - (b.amount || 0);
            else if (sortBy === 'status') cmp = (a.status || '').localeCompare(b.status || '');
            return sortDir === 'asc' ? cmp : -cmp;
        });
        return list;
    }, [filteredDeclarations, sortBy, sortDir]);

    const totalDeclPages = Math.max(1, Math.ceil(sortedDeclarations.length / recordsPerPage));
    const safeDeclPage = Math.min(currentPage, totalDeclPages);
    const paginatedDeclarations = sortedDeclarations.slice((safeDeclPage - 1) * recordsPerPage, safeDeclPage * recordsPerPage);

    const handleOpenView = (id: string) => {
        setSelectedDocId(id);
        setModalMode('VIEW');
    };

    const handleOpenEdit = () => setModalMode('EDIT');
    const handleOpenApprove = (decision: 'Approved' | 'Partially Approved' | 'Rejected' = 'Approved') => {
        setInitialDecision(decision);
        setModalMode('APPROVE');
    };
    const handleOpenComment = () => setModalMode('COMMENT');

    const handleClose = () => {
        setModalMode(null);
        setSelectedDocId(null);
    };

    const getStagingStatusPill = (status: string) => {
        switch (status) {
            case 'Approved': return 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]';
            case 'Rejected': return 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]';
            case 'Partially Approved': return 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]';
            case 'Pending':
            case 'In Review':
            default:
                return 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]';
        }
    };

    const getDeclInitials = (name: string) => {
        const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return 'U';
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    };

    const getDeclAvatarBg = (name: string) => {
        const palette = ['#6172F3', '#EE46BC', '#F79009', '#12B76A', '#444CE7', '#0BA5EC', '#F04438'];
        let hash = 0;
        for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
        return palette[hash % palette.length];
    };

    const declCounts = useMemo(() => {
        const total = declarations.length;
        let pending = 0;
        let approved = 0;
        let rejected = 0;
        declarations.forEach(d => {
            const empSections = declarations.filter(x => x.employee_id === d.employee_id);
            const st = computeParentStatus(empSections);
            if (st === 'Pending' || st === 'In Review') pending += 1;
            else if (st === 'Approved' || st === 'Partially Approved') approved += 1;
            else if (st === 'Rejected') rejected += 1;
        });
        return { total, pending, approved, rejected };
    }, [declarations]);

    const toggleQuickStatusChip = (statusVal: string) => {
        setCompletedFilters(prev => {
            const exists = prev.some(f => f.field === 'Status' && f.values.includes(statusVal));
            if (exists) return prev.filter(f => f.field !== 'Status');
            return [...prev.filter(f => f.field !== 'Status'), { id: 'status-quick', field: 'Status', operator: 'Is', values: [statusVal] }];
        });
        setCurrentPage(1);
    };

    const handleUpdateStatus = async (id: string, status: string, approvedAmount?: number, remarks?: string, breakdown?: any[]) => {
        const updateFields: any = {
            status,
            approved_amount: approvedAmount,
            remarks,
            last_modified_by: 'HR Manager',
            last_updated_at: new Date().toISOString()
        };
        if (breakdown !== undefined) {
            updateFields.breakdown = breakdown;
        }

        const { error } = await supabase
            .from('tax_declarations')
            .update(updateFields)
            .eq('id', id);

        if (!error) {
            setDeclarations(prev => prev.map(doc =>
                doc.id === id ? {
                    ...doc,
                    status: status as any,
                    approved_amount: approvedAmount !== undefined ? approvedAmount : doc.approved_amount,
                    remarks: remarks !== undefined ? remarks : doc.remarks,
                    breakdown: breakdown !== undefined ? breakdown : doc.breakdown,
                    last_modified_by: 'HR Manager'
                } : doc
            ));
            setModalMode('VIEW');
        } else {
            console.error('Error updating status:', error);
            alert('Failed to update status in Supabase: ' + error.message);
        }
    };

    const handleSaveEdit = async (updatedDoc: TaxDeclaration) => {
        const { error } = await supabase
            .from('tax_declarations')
            .update({
                amount: updatedDoc.amount,
                breakdown: updatedDoc.breakdown,
                last_modified_by: 'HR Manager',
                last_updated_at: new Date().toISOString()
            })
            .eq('id', updatedDoc.id);

        if (!error) {
            setDeclarations(prev => prev.map(doc => doc.id === updatedDoc.id ? updatedDoc : doc));
        } else {
            console.error('Error saving edit:', error);
            alert('Failed to save changes to Supabase: ' + error.message);
        }
    };

    const hrDeclEmp = importEmployees.find(e => e.id === hrDeclEmpId) || MOCK_EMPLOYEES_DECL.find(e => e.id === hrDeclEmpId);

    return (
        <div className="flex flex-col h-full bg-[#F2F4F7] overflow-hidden animate-in fade-in duration-200">
            {/* Import Options Modal */}
            {showImportOptions && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150"
                    onClick={() => setShowImportOptions(false)}
                >
                    <div
                        className="bg-white rounded-xl shadow-2xl border border-[#EAECF0] w-fit min-w-[min(520px,95vw)] max-w-[95vw] overflow-hidden flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-6 py-4 bg-white">
                            <h2 className="text-[18px] font-semibold text-[#101828]">Import data</h2>
                            <button
                                type="button"
                                onClick={() => setShowImportOptions(false)}
                                className="p-1.5 hover:bg-[#F9FAFB] rounded-lg text-[#667085] hover:text-[#101828] transition-colors cursor-pointer"
                                title="Close"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="px-6 pb-6 space-y-5">
                            <div className="flex items-center gap-2.5 px-4 py-3 bg-white border border-[#C7D7FE] rounded-lg text-[#344054]">
                                <Info size={16} className="text-[#444CE7] shrink-0" />
                                <p className="text-[13.5px]">Choose the appropriate option to proceed.</p>
                            </div>
                            <div className="flex flex-wrap sm:flex-nowrap gap-3">
                                <button
                                    type="button"
                                    onClick={() => { setImportType('DECL'); setShowImportOptions(false); }}
                                    className="flex-1 px-4 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-medium rounded-lg text-[13px] transition-colors whitespace-nowrap cursor-pointer"
                                >
                                    Import Declarations
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setImportType('TDS'); setShowImportOptions(false); }}
                                    className="flex-1 px-4 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-medium rounded-lg text-[13px] transition-colors whitespace-nowrap cursor-pointer"
                                >
                                    Import TDS Deducted
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Declare Investments Modal Dialog (matches Staging dialog pattern) */}
            {hrDeclView === 'SELECT' && (
                <div
                    className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150"
                    onClick={() => { setHrDeclView(null); setHrDeclEmpId(''); }}
                >
                    <div
                        className="bg-white rounded-xl border border-[#EAECF0] shadow-2xl w-full max-w-[540px] overflow-hidden flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-6 py-4 border-b border-[#EAECF0] flex items-center justify-between bg-white">
                            <div>
                                <h2 className="text-[18px] font-semibold text-[#101828]">Declare Investments</h2>
                                <p className="text-[12.5px] text-[#667085] mt-0.5">Select an employee to submit or update declarations for FY 2026-27</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => { setHrDeclView(null); setHrDeclEmpId(''); }}
                                className="p-1.5 hover:bg-[#F9FAFB] rounded-lg text-[#667085] hover:text-[#101828] transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-6 space-y-5">
                            <div>
                                <label className="block text-[12.5px] font-medium text-[#344054] mb-1.5">
                                    Select Employee <span className="text-[#F04438]">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        value={hrDeclEmpId}
                                        onChange={e => setHrDeclEmpId(e.target.value)}
                                        className="w-full px-3 py-2.5 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] bg-white appearance-none focus:outline-none focus:border-[#444CE7]"
                                    >
                                        <option value="">Select Employee</option>
                                        {importEmployees.map(emp => (
                                            <option key={emp.id} value={emp.id}>{emp.name} ({emp.id})</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" size={16} />
                                </div>
                                {hrDeclEmpId && (
                                    <p className="mt-1.5 text-[12px] text-[#667085]">
                                        {MOCK_EMPLOYEES_DECL.find(e => e.id === hrDeclEmpId)?.department || 'Payroll Employee'}
                                        {MOCK_EMPLOYEES_DECL.find(e => e.id === hrDeclEmpId)?.designation ? ` · ${MOCK_EMPLOYEES_DECL.find(e => e.id === hrDeclEmpId)?.designation}` : ''}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-[12.5px] font-medium text-[#344054] mb-2">Declaration Option</label>
                                <div className="space-y-2.5">
                                    {([
                                        { val: 'use_last', label: 'Use last approved request', desc: 'Pre-fill the form with the employee\'s last approved declarations' },
                                        { val: 'new', label: 'Make a new request', desc: 'Start with a blank form for fresh declarations' },
                                    ] as { val: 'use_last' | 'new'; label: string; desc: string }[]).map(opt => (
                                        <label
                                            key={opt.val}
                                            onClick={() => setHrDeclOption(opt.val)}
                                            className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-all ${hrDeclOption === opt.val ? 'border-[#444CE7] bg-[#F5F8FF]' : 'border-[#EAECF0] hover:border-[#D0D5DD] bg-white'}`}
                                        >
                                            <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${hrDeclOption === opt.val ? 'border-[#444CE7]' : 'border-[#D0D5DD]'}`}>
                                                {hrDeclOption === opt.val && <div className="w-2 h-2 rounded-full bg-[#444CE7]" />}
                                            </div>
                                            <div>
                                                <div className="text-[13px] font-semibold text-[#101828]">{opt.label}</div>
                                                <div className="text-[12px] text-[#667085] mt-0.5">{opt.desc}</div>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="px-6 py-3.5 border-t border-[#EAECF0] bg-[#F9FAFB] flex justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => { setHrDeclView(null); setHrDeclEmpId(''); }}
                                className="px-4 py-2 border border-[#D0D5DD] bg-white text-[#344054] rounded-lg text-[13px] font-medium hover:bg-[#F9FAFB] cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={!hrDeclEmpId}
                                onClick={() => setHrDeclView('FORM')}
                                className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-medium text-[13px] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* HR Declaration inline flow */}
            {importType ? (
                <TaxDataImport
                    key={importType}
                    importType={importType}
                    employees={importEmployees}
                    declarations={declarations}
                    tdsRecords={tdsRecords}
                    sections={importSections}
                    onImport={handleImportData}
                    onClose={() => setImportType(null)}
                />
            ) : hrDeclView === 'FORM' && hrDeclEmpId ? (
                <HRDeclarationForm
                    employeeName={importEmployees.find(e => e.id === hrDeclEmpId)?.name || hrDeclEmp?.name || ''}
                    employeeId={hrDeclEmpId}
                    mode={hrDeclOption}
                    regime={declarations.find(d => d.employee_id === hrDeclEmpId)?.regime || dbEmployees.find(e => e.id === hrDeclEmpId)?.regime || 'Old Regime'}
                    initialFormData={editDeclDocId ? (declarations.find(d => d.id === editDeclDocId) as any)?.declaration_data?.formData : undefined}
                    onBack={() => { setHrDeclView(null); setHrDeclEmpId(''); setEditDeclDocId(null); }}
                    onSubmitDeclaration={async (newTotal, summarySections, formData, allProofNames) => {
                        const empObj = importEmployees.find(e => e.id === hrDeclEmpId);
                        const existingDoc = editDeclDocId ? declarations.find(d => d.id === editDeclDocId) : undefined;
                        const nowIso = new Date().toISOString();
                        const todayDate = nowIso.slice(0, 10);
                        const modLabel = new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                        const proofObjects = allProofNames.map(fn => ({
                            file_name: fn,
                            file_type: fn.toLowerCase().endsWith('.pdf') ? 'pdf' : 'image',
                            size: 'Uploaded'
                        }));
                        const payloadId = editDeclDocId || `TD-${hrDeclEmpId}-${Date.now()}`;
                        const resolvedRegime = existingDoc?.regime || dbEmployees.find(e => e.id === hrDeclEmpId)?.regime || 'Old Regime';
                        const resolvedName = empObj?.name || existingDoc?.employee_name || hrDeclEmpId;

                        const dbPayload = {
                            id: payloadId,
                            employee_id: hrDeclEmpId,
                            employee_name: resolvedName,
                            type: existingDoc?.type || '80C',
                            amount: newTotal,
                            approved_amount: existingDoc?.approved_amount ?? 0,
                            submitted_date: existingDoc?.submitted_date || todayDate,
                            status: 'Pending',
                            regime: resolvedRegime,
                            financial_year: existingDoc?.financial_year || '2026-2027',
                            last_modified_by: 'HR Manager',
                            last_updated_at: nowIso,
                            breakdown: summarySections,
                            declaration_data: {
                                ...((existingDoc as any)?.declaration_data || {}),
                                type_label: allProofNames.length > 0 ? 'Proof of Investment' : 'Investment Declaration',
                                proofs: proofObjects,
                                created_by: existingDoc?.created_by || 'HR Manager',
                                created_at: existingDoc?.created_at || modLabel,
                                last_modified_at: modLabel,
                                formData
                            }
                        };

                        const { error } = await supabase
                            .from('tax_declarations')
                            .upsert(dbPayload, { onConflict: 'id' });

                        if (error) throw error;

                        const uiDoc: TaxDeclaration = {
                            ...(existingDoc || ({} as any)),
                            ...dbPayload,
                            type_label: dbPayload.declaration_data.type_label,
                            proofs: proofObjects as any,
                            created_by: dbPayload.declaration_data.created_by,
                            created_at: dbPayload.declaration_data.created_at,
                            last_modified_at: modLabel,
                        };

                        setDeclarations(prev => {
                            const exists = prev.some(d => d.id === payloadId);
                            if (exists) return prev.map(d => d.id === payloadId ? uiDoc : d);
                            return [uiDoc, ...prev];
                        });
                    }}
                />
            ) : modalMode === 'VIEW' && selectedDoc ? (
                <ViewDeclarationDetail
                    doc={selectedDoc}
                    onClose={handleClose}
                    onEdit={() => {
                        setEditDeclDocId(selectedDoc.id);
                        setHrDeclEmpId(selectedDoc.employee_id || '');
                        setHrDeclOption('new');
                        setModalMode(null);
                        setHrDeclView('FORM');
                    }}
                    onApprove={handleOpenApprove}
                    allDeclarations={declarations}
                    onSwitchDoc={(id) => setSelectedDocId(id)}
                    tdsRecords={tdsRecords.filter(t => t.employee_id === selectedDoc.employee_id)}
                />
            ) : (
                <div className={`flex flex-col h-full bg-[#F2F4F7] overflow-hidden ${isFullscreen ? 'fixed inset-0 z-[95]' : ''}`}>
                    {/* Staging Breadcrumb Bar */}
                    <div className="bg-white border-b border-[#EAECF0] px-6 py-2 flex items-center gap-2 text-xs shrink-0">
                        <Home size={14} className="text-[#667085]" />
                        <ChevronRight size={13} className="text-[#D0D5DD]" />
                        <span className="font-semibold text-[#3538CD]">Tax Declarations</span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-5">
                        {/* Top 4 Staging KPI Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <button
                                type="button"
                                onClick={clearAllFilters}
                                className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs px-6 py-5 text-left hover:border-[#C7D7FE] transition-colors cursor-pointer"
                            >
                                <p className="text-sm font-medium text-[#475467]">Total Declarations</p>
                                <p className="text-3xl font-semibold text-[#101828] mt-2 tabular-nums">{declCounts.total}</p>
                            </button>

                            <button
                                type="button"
                                onClick={() => toggleQuickStatusChip('Pending')}
                                className={`rounded-xl border shadow-2xs px-6 py-5 text-left transition-colors cursor-pointer ${
                                    completedFilters.some(f => f.field === 'Status' && f.values.includes('Pending'))
                                        ? 'border-[#8098F9] bg-[#EEF4FF]/70'
                                        : 'bg-white border-[#EAECF0] hover:border-[#C7D7FE]'
                                }`}
                            >
                                <p className="text-sm font-medium text-[#475467]">Pending Approvals</p>
                                <p className="text-3xl font-semibold text-[#101828] mt-2 tabular-nums">{declCounts.pending}</p>
                            </button>

                            <button
                                type="button"
                                onClick={() => toggleQuickStatusChip('Approved')}
                                className={`rounded-xl border shadow-2xs px-6 py-5 text-left transition-colors cursor-pointer ${
                                    completedFilters.some(f => f.field === 'Status' && f.values.includes('Approved'))
                                        ? 'border-[#8098F9] bg-[#EEF4FF]/70'
                                        : 'bg-white border-[#EAECF0] hover:border-[#C7D7FE]'
                                }`}
                            >
                                <p className="text-sm font-medium text-[#475467]">Approved YTD</p>
                                <p className="text-3xl font-semibold text-[#101828] mt-2 tabular-nums">{declCounts.approved}</p>
                            </button>

                            <button
                                type="button"
                                onClick={() => toggleQuickStatusChip('Rejected')}
                                className={`rounded-xl border shadow-2xs px-6 py-5 text-left transition-colors cursor-pointer ${
                                    completedFilters.some(f => f.field === 'Status' && f.values.includes('Rejected'))
                                        ? 'border-[#8098F9] bg-[#EEF4FF]/70'
                                        : 'bg-white border-[#EAECF0] hover:border-[#C7D7FE]'
                                }`}
                            >
                                <p className="text-sm font-medium text-[#475467]">Rejected</p>
                                <p className="text-3xl font-semibold text-[#101828] mt-2 tabular-nums">{declCounts.rejected}</p>
                            </button>
                        </div>

                        {/* Main Table Card */}
                        <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs flex flex-col">
                            {/* Toolbar */}
                            <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <h2 className="text-[16px] font-semibold text-[#101828]">Tax Declarations</h2>
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[12px] font-medium">
                                        {sortedDeclarations.length === 0
                                            ? '0 Declarations'
                                            : `${(safeDeclPage - 1) * recordsPerPage + 1} - ${Math.min(safeDeclPage * recordsPerPage, sortedDeclarations.length)} of ${sortedDeclarations.length} Declarations`}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    {canImport && (
                                        <button
                                            type="button"
                                            onClick={() => setShowImportOptions(true)}
                                            className="px-3.5 py-2 bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] text-[#344054] rounded-lg text-[13px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                                        >
                                            <Upload size={14} /> Import
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => { setHrDeclView('SELECT'); setHrDeclEmpId(''); setHrDeclOption('use_last'); }}
                                        className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium transition-colors cursor-pointer shadow-2xs"
                                    >
                                        Declare Investments
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsFullscreen(f => !f)}
                                        className="w-9 h-9 bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] text-[#475467] rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                                        title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                                    >
                                        {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                                    </button>

                                    {/* Staging View Options Menu */}
                                    <div className="relative" ref={viewOptionsRef}>
                                        <button
                                            type="button"
                                            onClick={() => { setViewOptionsOpen(o => !o); setViewOptionsSub('main'); }}
                                            className="w-9 h-9 bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] text-[#475467] rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                                            title="View Options"
                                        >
                                            {viewOptionsOpen ? <X size={15} /> : <MoreVertical size={15} />}
                                        </button>

                                        {viewOptionsOpen && (
                                            <div className="absolute right-0 top-full mt-1.5 w-64 bg-white rounded-xl border border-[#EAECF0] shadow-xl z-40 py-2 text-[13px]">
                                                <div className="px-4 py-1.5 text-[11.5px] font-medium text-[#667085] border-b border-[#F2F4F7]">
                                                    {viewOptionsSub === 'main' ? 'View Options' : (
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewOptionsSub('main')}
                                                            className="flex items-center gap-1.5 text-[#344054] font-semibold cursor-pointer"
                                                        >
                                                            <ChevronLeft size={14} /> Back
                                                        </button>
                                                    )}
                                                </div>

                                                {viewOptionsSub === 'main' && (
                                                    <div className="py-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewOptionsSub('columns')}
                                                            className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#F9FAFB] text-[#344054] cursor-pointer"
                                                        >
                                                            <span className="flex items-center gap-2.5">
                                                                <Columns size={15} className="text-[#667085]" /> Table Columns
                                                            </span>
                                                            <span className="text-[12px] text-[#667085] flex items-center gap-1">
                                                                {declColumns.filter(c => c.visible).length} shown <ChevronRight size={14} />
                                                            </span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewOptionsSub('sort')}
                                                            className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#F9FAFB] text-[#344054] cursor-pointer"
                                                        >
                                                            <span className="flex items-center gap-2.5">
                                                                <ArrowUpDown size={15} className="text-[#667085]" /> Sort
                                                            </span>
                                                            <span className="text-[12px] text-[#667085] flex items-center gap-1">
                                                                {sortBy === 'none' ? 'None' : sortBy} <ChevronRight size={14} />
                                                            </span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewOptionsSub('perPage')}
                                                            className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#F9FAFB] text-[#344054] cursor-pointer"
                                                        >
                                                            <span className="flex items-center gap-2.5">
                                                                <FileText size={15} className="text-[#667085]" /> Records Per Page
                                                            </span>
                                                            <span className="text-[12px] text-[#667085] flex items-center gap-1">
                                                                {recordsPerPage} <ChevronRight size={14} />
                                                            </span>
                                                        </button>
                                                    </div>
                                                )}

                                                {viewOptionsSub === 'columns' && (
                                                    <div className="p-2 max-h-64 overflow-y-auto space-y-1">
                                                        {declColumns.map(col => (
                                                            <label key={col.id} className="flex items-center gap-2.5 px-2.5 py-1.5 rounded hover:bg-[#F9FAFB] cursor-pointer text-[#344054]">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={col.visible}
                                                                    disabled={col.id === 'employee' || col.id === 'actions'}
                                                                    onChange={() => setDeclColumns(prev => prev.map(c => c.id === col.id ? { ...c, visible: !c.visible } : c))}
                                                                    className="accent-[#444CE7] rounded cursor-pointer"
                                                                />
                                                                <span>{col.label}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                )}

                                                {viewOptionsSub === 'sort' && (
                                                    <div className="p-1.5 space-y-0.5">
                                                        {[
                                                            { id: 'none', label: 'None' },
                                                            { id: 'name', label: 'Employee Name' },
                                                            { id: 'amount', label: 'Declared Amount' },
                                                            { id: 'status', label: 'Status' }
                                                        ].map(opt => (
                                                            <button
                                                                key={opt.id}
                                                                type="button"
                                                                onClick={() => { setSortBy(opt.id as any); setViewOptionsOpen(false); }}
                                                                className={`w-full text-left px-3 py-2 rounded hover:bg-[#F9FAFB] flex items-center justify-between cursor-pointer ${sortBy === opt.id ? 'text-[#3538CD] font-semibold bg-[#F5F8FF]' : 'text-[#344054]'}`}
                                                            >
                                                                <span>{opt.label}</span>
                                                                {sortBy === opt.id && <Check size={14} />}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}

                                                {viewOptionsSub === 'perPage' && (
                                                    <div className="p-1.5 space-y-0.5">
                                                        {[10, 20, 50].map(cnt => (
                                                            <button
                                                                key={cnt}
                                                                type="button"
                                                                onClick={() => { setRecordsPerPage(cnt); setCurrentPage(1); setViewOptionsOpen(false); }}
                                                                className={`w-full text-left px-3 py-2 rounded hover:bg-[#F9FAFB] flex items-center justify-between cursor-pointer ${recordsPerPage === cnt ? 'text-[#3538CD] font-semibold bg-[#F5F8FF]' : 'text-[#344054]'}`}
                                                            >
                                                                <span>{cnt} per page</span>
                                                                {recordsPerPage === cnt && <Check size={14} />}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Staging Lookup Filter Bar */}
                            <div className="px-5 pb-4 flex items-center gap-2 relative">
                                <button
                                    type="button"
                                    onClick={() => { setDropdownOpen(true); inputRef.current?.focus(); }}
                                    className="h-9 px-2.5 border border-[#D0D5DD] rounded-lg bg-white hover:bg-[#F9FAFB] text-[#475467] flex items-center gap-1 text-xs shrink-0 cursor-pointer"
                                    title="Look-up Filter"
                                >
                                    <Sigma size={14} />
                                    <ChevronDown size={13} />
                                </button>

                                <div className="relative flex-1" ref={dropdownRef}>
                                    <div
                                        onClick={() => {
                                            setDropdownOpen(true);
                                            inputRef.current?.focus();
                                        }}
                                        className="w-full flex flex-wrap items-center gap-2 px-3 py-1 bg-white border border-[#D0D5DD] rounded-lg text-[13px] min-h-[38px] focus-within:border-[#444CE7] transition-all cursor-text pr-9"
                                    >
                                        {completedFilters.length === 0 && !currentField && (
                                            <Search size={14} className="text-[#98A2B3] shrink-0" />
                                        )}

                                        {completedFilters.map(filter => (
                                            <div
                                                key={filter.id}
                                                className="inline-flex items-center gap-1 bg-[#F9FAFB] border border-[#EAECF0] rounded-md px-2 py-0.5 text-[12px] text-[#344054]"
                                            >
                                                <span className="font-medium">{filter.field}</span>
                                                <span className="px-1 text-[#667085] bg-white border border-[#EAECF0] rounded text-[11px]">{filter.operator}</span>
                                                <span className="font-semibold text-[#101828] max-w-[140px] truncate">{filter.values.join(', ')}</span>
                                                <button
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); removeFilter(filter.id); }}
                                                    className="ml-0.5 text-[#98A2B3] hover:text-[#101828] cursor-pointer"
                                                >
                                                    <X size={12} />
                                                </button>
                                            </div>
                                        ))}

                                        {completedFilters.length > 0 && !currentField && (
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); setDropdownOpen(true); }}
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
                                            ref={inputRef}
                                            type="text"
                                            value={currentField && currentOperator ? valSearchQuery : searchTerm}
                                            onChange={(e) => {
                                                if (currentField && currentOperator) {
                                                    setValSearchQuery(e.target.value);
                                                } else {
                                                    setSearchTerm(e.target.value);
                                                    setCurrentPage(1);
                                                    setDropdownOpen(false);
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

                                        {(completedFilters.length > 0 || currentField || searchTerm) && (
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); clearAllFilters(); }}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#98A2B3] hover:text-[#101828] cursor-pointer"
                                            >
                                                <X size={14} />
                                            </button>
                                        )}
                                    </div>

                                    {dropdownOpen && (
                                        <div className="absolute top-full left-0 mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-[#EAECF0] z-50 py-1.5">
                                            {!currentField && (
                                                <div className="py-1">
                                                    <div className="px-3 py-1 text-[11px] font-medium text-[#667085] uppercase tracking-wider">Select Field</div>
                                                    {FIELDS.map(f => (
                                                        <button
                                                            key={f.name}
                                                            type="button"
                                                            onClick={() => selectField(f.name)}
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
                                                    {(currentField === 'Employee Name'
                                                        ? ['Is', 'Contains']
                                                        : ['Is', 'Is not']
                                                    ).map(op => (
                                                        <button
                                                            key={op}
                                                            type="button"
                                                            onClick={() => selectOperator(op)}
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
                                                                onChange={(e) => setTempContainsText(e.target.value)}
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
                                                                    onChange={(e) => setValSearchQuery(e.target.value)}
                                                                    className="w-full px-2.5 py-1.5 bg-[#F9FAFB] border border-[#D0D5DD] rounded-lg text-xs focus:outline-none focus:border-[#444CE7]"
                                                                />
                                                            </div>
                                                            <div className="overflow-y-auto flex-1 py-1 max-h-[160px]">
                                                                {getOptionsForField(currentField)
                                                                    .filter(opt => opt.toLowerCase().includes(valSearchQuery.toLowerCase()))
                                                                    .map(opt => (
                                                                        <label key={opt} className="w-full flex items-center gap-2 px-3 py-1.5 text-[12.5px] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer">
                                                                            <input
                                                                                type="checkbox"
                                                                                checked={tempValues.includes(opt)}
                                                                                onChange={() => toggleTempValue(opt)}
                                                                                className="rounded accent-[#444CE7] w-3.5 h-3.5 cursor-pointer"
                                                                            />
                                                                            <span>{opt}</span>
                                                                        </label>
                                                                    ))}
                                                            </div>
                                                        </>
                                                    )}
                                                    <div className="p-2 bg-[#F9FAFB] border-t border-[#EAECF0] flex justify-end gap-2">
                                                        <button type="button" onClick={cancelCurrentFilter} className="px-2.5 py-1 text-[11px] text-[#667085] font-medium hover:text-[#101828] cursor-pointer">
                                                            Cancel
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={applyCurrentFilter}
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
                                    onClick={() => setDropdownOpen(o => !o)}
                                    className="h-9 px-4 bg-[#EEF4FF] hover:bg-[#E0EAFF] border border-[#C7D7FE] rounded-lg text-[#3538CD] text-[13px] font-medium flex items-center gap-1.5 shrink-0 cursor-pointer"
                                >
                                    Filter
                                </button>
                            </div>

                            {/* 9-Column Staging Table */}
                            <div className="overflow-x-auto border-t border-[#EAECF0]">
                                <table className="w-full text-left text-[13px] border-collapse">
                                    <thead className="bg-[#F9FAFB] border-b border-[#EAECF0] text-[12px] font-medium text-[#475467]">
                                        <tr>
                                            {isDeclColVisible('no') && <th className="px-4 py-3 w-14">No.</th>}
                                            {isDeclColVisible('employee') && (
                                                <th className="px-4 py-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => { setSortBy('name'); setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }}
                                                        className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer"
                                                    >
                                                        Employee Name &amp; ID <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                                    </button>
                                                </th>
                                            )}
                                            {isDeclColVisible('type') && <th className="px-4 py-3">Type</th>}
                                            {isDeclColVisible('fy') && <th className="px-4 py-3">Financial Year</th>}
                                            {isDeclColVisible('amount') && (
                                                <th className="px-4 py-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => { setSortBy('amount'); setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }}
                                                        className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer"
                                                    >
                                                        Declared Amount <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                                    </button>
                                                </th>
                                            )}
                                            {isDeclColVisible('status') && (
                                                <th className="px-4 py-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => { setSortBy('status'); setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }}
                                                        className="inline-flex items-center gap-1 hover:text-[#101828] cursor-pointer"
                                                    >
                                                        Status <ArrowUpDown size={12} className="text-[#98A2B3]" />
                                                    </button>
                                                </th>
                                            )}
                                            {isDeclColVisible('createdBy') && <th className="px-4 py-3">Created By</th>}
                                            {isDeclColVisible('modifiedBy') && <th className="px-4 py-3">Last Modified By</th>}
                                            {isDeclColVisible('actions') && <th className="px-4 py-3 text-center">Actions</th>}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#EAECF0]">
                                        {isLoading ? (
                                            Array.from({ length: 5 }).map((_, i) => (
                                                <tr key={i} className="animate-pulse">
                                                    <td colSpan={9} className="px-5 py-4">
                                                        <div className="h-5 bg-[#F2F4F7] rounded w-full" />
                                                    </td>
                                                </tr>
                                            ))
                                        ) : paginatedDeclarations.length === 0 ? (
                                            <tr>
                                                <td colSpan={9} className="px-6 py-12 text-center text-[#667085]">
                                                    No declarations found.
                                                </td>
                                            </tr>
                                        ) : (
                                            paginatedDeclarations.map((doc, idx) => {
                                                const empSections = declarations.filter((d: TaxDeclaration) => d.employee_id === doc.employee_id);
                                                const overallStatus = computeParentStatus(empSections);
                                                const isProof = (doc?.proofs && doc.proofs.length > 0) || doc?.status === 'Approved' || doc?.status === 'Partially Approved';
                                                const canEditRow = overallStatus !== 'Rejected';
                                                const rowNum = (safeDeclPage - 1) * recordsPerPage + idx + 1;

                                                return (
                                                    <tr
                                                        key={doc?.id || rowNum}
                                                        onClick={() => handleOpenView(doc?.id || '')}
                                                        className={`hover:bg-[#F9FAFB] cursor-pointer transition-colors ${selectedDocId === doc?.id ? 'bg-[#F5F8FF]' : ''}`}
                                                    >
                                                        {isDeclColVisible('no') && (
                                                            <td className="px-4 py-3.5 text-[#475467] tabular-nums">{rowNum}</td>
                                                        )}
                                                        {isDeclColVisible('employee') && (
                                                            <td className="px-4 py-3.5">
                                                                <div className="flex items-center gap-3">
                                                                    {doc?.avatar_url ? (
                                                                        <img src={doc.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover border border-[#EAECF0] shrink-0" />
                                                                    ) : (
                                                                        <div
                                                                            className="w-9 h-9 rounded-full text-white flex items-center justify-center font-semibold text-xs shrink-0"
                                                                            style={{ backgroundColor: getDeclAvatarBg(doc?.employee_name || '') }}
                                                                        >
                                                                            {getDeclInitials(doc?.employee_name || '')}
                                                                        </div>
                                                                    )}
                                                                    <div className="min-w-0">
                                                                        <div className="font-medium text-[#101828] truncate max-w-[160px]">{doc?.employee_name || 'N/A'}</div>
                                                                        <div className="text-[12px] text-[#667085] truncate">{doc?.employee_id || 'N/A'}</div>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                        )}
                                                        {isDeclColVisible('type') && (
                                                            <td className="px-4 py-3.5">
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-[#F5F8FF] text-[#3538CD] border border-[#C7D7FE] whitespace-nowrap">
                                                                    {isProof ? 'Proof of Investment' : 'Investment Declaration'}
                                                                </span>
                                                            </td>
                                                        )}
                                                        {isDeclColVisible('fy') && (
                                                            <td className="px-4 py-3.5">
                                                                <div className="text-[#101828] font-medium leading-snug">{doc?.financial_year || '2026-2027'}</div>
                                                                <div className="text-[11.5px] italic text-[#667085]">({doc?.regime || 'Old Regime'})</div>
                                                            </td>
                                                        )}
                                                        {isDeclColVisible('amount') && (
                                                            <td className="px-4 py-3.5 font-medium text-[#101828] tabular-nums whitespace-nowrap">
                                                                ₹ {(doc?.amount || 0).toLocaleString('en-IN')}
                                                            </td>
                                                        )}
                                                        {isDeclColVisible('status') && (
                                                            <td className="px-4 py-3.5">
                                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border whitespace-nowrap ${getStagingStatusPill(overallStatus)}`}>
                                                                    {overallStatus}
                                                                </span>
                                                            </td>
                                                        )}
                                                        {isDeclColVisible('createdBy') && (
                                                            <td className="px-4 py-3.5">
                                                                <div className="text-[#101828] text-[12.5px] font-medium flex items-center gap-1.5">
                                                                    <span>{doc?.created_by || doc?.employee_name || 'Employee'}</span>
                                                                    {doc?.source === 'Excel Import' && (
                                                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#EEF4FF] text-[#3538CD]">
                                                                            Imported
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="text-[11.5px] text-[#667085] mt-0.5">
                                                                    {doc?.created_at || doc?.submitted_date || '10/Dec/2026, 09:00 AM'}
                                                                </div>
                                                            </td>
                                                        )}
                                                        {isDeclColVisible('modifiedBy') && (
                                                            <td className="px-4 py-3.5">
                                                                <div className="text-[#101828] text-[12.5px] font-medium">{doc?.last_modified_by || 'Super User'}</div>
                                                                <div className="text-[11.5px] text-[#667085] mt-0.5">
                                                                    {doc?.last_modified_at || doc?.submitted_date || '-'}
                                                                </div>
                                                            </td>
                                                        )}
                                                        {isDeclColVisible('actions') && (
                                                            <td className="px-4 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                                                                <div className="inline-flex items-center justify-center gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleOpenView(doc?.id || '')}
                                                                        title="View Declaration"
                                                                        className="p-1 text-[#667085] hover:text-[#3538CD] transition-colors cursor-pointer"
                                                                    >
                                                                        <Eye size={16} />
                                                                    </button>
                                                                    {canEditRow && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setEditDeclDocId(doc?.id || null);
                                                                                setHrDeclEmpId(doc?.employee_id || '');
                                                                                setHrDeclOption('new');
                                                                                setHrDeclView('FORM');
                                                                            }}
                                                                            title="Edit Declaration"
                                                                            className="p-1 text-[#667085] hover:text-[#3538CD] transition-colors cursor-pointer"
                                                                        >
                                                                            <Edit2 size={15} />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        )}
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Staging Pagination Footer */}
                            <div className="px-5 py-3.5 border-t border-[#EAECF0] bg-white flex flex-wrap items-center justify-between gap-3 rounded-b-xl">
                                <div className="flex items-center gap-2 text-[12.5px] text-[#475467]">
                                    <span>Records Per Page</span>
                                    <select
                                        value={recordsPerPage}
                                        onChange={(e) => { setRecordsPerPage(Number(e.target.value)); setCurrentPage(1); }}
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
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        disabled={safeDeclPage <= 1}
                                        className="px-3 py-1.5 bg-white border border-[#D0D5DD] rounded-lg text-[12.5px] font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-45 flex items-center gap-1 cursor-pointer"
                                    >
                                        <ArrowLeft size={13} /> Previous
                                    </button>
                                    {Array.from({ length: totalDeclPages }, (_, i) => i + 1).map(pg => (
                                        <button
                                            key={pg}
                                            type="button"
                                            onClick={() => setCurrentPage(pg)}
                                            className={`w-8 h-8 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer ${
                                                safeDeclPage === pg
                                                    ? 'bg-[#3538CD] text-white'
                                                    : 'bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB]'
                                            }`}
                                        >
                                            {pg}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage(p => Math.min(totalDeclPages, p + 1))}
                                        disabled={safeDeclPage >= totalDeclPages}
                                        className="px-3 py-1.5 bg-white border border-[#D0D5DD] rounded-lg text-[12.5px] font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-45 flex items-center gap-1 cursor-pointer"
                                    >
                                        Next <ArrowRight size={13} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {selectedDoc && modalMode === 'EDIT' && (
                <EditDeclarationModal
                    doc={selectedDoc}
                    onClose={() => setModalMode('VIEW')}
                    onSave={handleSaveEdit}
                />
            )}

            {selectedDoc && modalMode === 'APPROVE' && (
                <ApproveDeclarationModal
                    doc={selectedDoc}
                    initialDecision={initialDecision}
                    onClose={() => setModalMode('VIEW')}
                    onDecide={(id, decision, amount, note, breakdown) => handleUpdateStatus(id, decision, amount, note, breakdown)}
                />
            )}

            {selectedDoc && modalMode === 'COMMENT' && (
                <AddCommentModal
                    doc={selectedDoc}
                    onClose={() => setModalMode('VIEW')}
                    onComment={() => { }}
                />
            )}

            <Form16GenerationModal isOpen={isForm16ModalOpen} onClose={() => setIsForm16ModalOpen(false)} />

            {/* Pending Investment Proofs RSP */}
            {showPendingProofsRSP && (
                <div className="fixed inset-0 z-[100] flex">
                    <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={() => setShowPendingProofsRSP(false)} />
                    <div className="w-[700px] bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0">
                            <div>
                                <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                    <AlertTriangle className="text-amber-500" size={20} /> Pending Investment Proofs
                                </h3>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">FY 2025-26 — Employees with outstanding proof submissions</p>
                            </div>
                            <button onClick={() => setShowPendingProofsRSP(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors"><X size={18} /></button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6">
                            <div className="overflow-hidden rounded-xl border border-slate-200">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                                        <tr>
                                            <th className="px-4 py-3">Employee</th>
                                            <th className="px-4 py-3">Department</th>
                                            <th className="px-4 py-3">Designation</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Due Date</th>
                                            <th className="px-4 py-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {MOCK_PENDING_PROOFS.map((row, i) => (
                                            <tr key={i} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-4 py-3">
                                                    <div className="font-bold text-slate-800">{row.name}</div>
                                                    <div className="text-xs text-slate-400 font-mono">{row.empId}</div>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-600">{row.dept}</td>
                                                <td className="px-4 py-3 text-xs text-slate-600">{row.desig}</td>
                                                <td className="px-4 py-3">
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100">{row.status}</span>
                                                </td>
                                                <td className="px-4 py-3 text-xs font-bold text-rose-600">{row.dueDate}</td>
                                                <td className="px-4 py-3 text-right">
                                                    <button className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 text-sky-700 border border-sky-100 rounded-lg text-xs font-bold hover:bg-sky-100 transition-colors ml-auto">
                                                        <Bell size={12} /> Send Reminder
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Proposed Tax Liability RSP */}
            {showTaxLiabilityRSP && (
                <div className="fixed inset-0 z-[100] flex">
                    <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={() => setShowTaxLiabilityRSP(false)} />
                    <div className="w-[800px] bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0">
                            <div>
                                <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                    <DollarSign className="text-violet-500" size={20} /> Proposed Tax Liability
                                </h3>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">FY 2025-26 — Employee-wise estimated tax liability</p>
                            </div>
                            <button onClick={() => setShowTaxLiabilityRSP(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors"><X size={18} /></button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6">
                            <div className="overflow-hidden rounded-xl border border-slate-200">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                                        <tr>
                                            <th className="px-4 py-3">Employee</th>
                                            <th className="px-4 py-3">Department</th>
                                            <th className="px-4 py-3">Annual CTC</th>
                                            <th className="px-4 py-3">Total Tax</th>
                                            <th className="px-4 py-3">Monthly Tax</th>
                                            <th className="px-4 py-3">Regime</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {MOCK_TAX_LIABILITY.map((row, i) => (
                                            <tr key={i} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-4 py-3">
                                                    <div className="font-bold text-slate-800">{row.name}</div>
                                                    <div className="text-xs text-slate-400 font-mono">{row.empId}</div>
                                                    <div className="text-[10px] text-slate-400">{row.desig}</div>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-600">{row.dept}</td>
                                                <td className="px-4 py-3 text-xs font-bold text-slate-700">₹{(row.annualCTC / 100000).toFixed(1)}L</td>
                                                <td className="px-4 py-3 text-xs font-black text-rose-700">₹{row.totalTax.toLocaleString('en-IN')}</td>
                                                <td className="px-4 py-3 text-xs font-bold text-slate-600">₹{row.monthlyTax.toLocaleString('en-IN')}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${row.regime === 'New Regime' ? 'bg-sky-50 text-sky-700 border-sky-100' : 'bg-purple-50 text-purple-700 border-purple-100'}`}>
                                                        {row.regime}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TaxDeclarationsManagement;
