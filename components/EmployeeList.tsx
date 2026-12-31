import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import {
    Search,
    Filter,
    Edit2,
    Trash2,
    Users,
    Calculator,
    Calendar,
    ChevronDown,
    X,
    CheckCircle,
    ArrowRight,
    Briefcase,
    CheckSquare,
    Eye,
    Clock,
    Save,
    MapPin,
    Building,
    Info,
    ChevronLeft,
    Printer,
    Download,
    Share2,
    Plus,
    Check,
    AlertTriangle,
    Upload,
    UploadCloud,
    FileSpreadsheet,
    MoreVertical,
    Columns,
    ListFilter,
    FileText,
    ChevronRight,
    UserPlus,
    ChevronUp,
    Home,
    ArrowUpDown,
    Sigma,
    Award,
    Hash,
    EyeOff,
    CreditCard,
    Banknote
} from 'lucide-react';
import { Employee } from '../types';
import { MOCK_EMPLOYEES } from '../constants';
import { supabase } from '../services/supabaseClient';
import { formatAuditUser } from './auditUtils';
import SalaryBreakupDrawer from './SalaryBreakupDrawer';

interface SalaryHistoryRow {
    id: string;
    period: string;
    gross: number;
    net: number;
    status: 'Disbursed' | 'Pending' | 'Hold';
    date: string;
    bankAcc: string;
    deductions: {
        pf: number;
        tds: number;
        others: number;
    };
}

const STRUCTURE_OPTIONS = [
    "Standard IT 2025",
    "Startup Flexi",
    "Contractor Monthly",
    "Custom – Priya",
    "Sales Incentive Structure"
];

export interface SalaryComponent {
    id: string;
    name: string;
    monthlyAmount: number;
    annualAmount: number;
    type: 'earnings' | 'retirals' | 'deductions';
    isMandatory?: boolean;
}

// --- Sub-Component: Salary Annexure Preview Modal ---
const SalaryAnnexureModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    employee: Employee;
    annualCtc: number;
    structureName: string;
    initialComponents?: SalaryComponent[];
    onSave?: (components: SalaryComponent[]) => void;
}> = ({ isOpen, onClose, employee, annualCtc, structureName, initialComponents, onSave }) => {
    if (!isOpen) return null;

    const [components, setComponents] = useState<SalaryComponent[]>([]);
    const [isEditing, setIsEditing] = useState(false);
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    const [pickerSearch, setPickerSearch] = useState('');
    const [dbComponents, setDbComponents] = useState<{ id: string; name: string; category: string }[] | null>(null);

    // Component picker options come from the salary_components table in Supabase
    useEffect(() => {
        if (!isPickerOpen || dbComponents) return;
        supabase.from('salary_components').select('id, name, category, status').then(({ data, error }) => {
            if (error || !data) { console.error('Error loading salary components:', error); return; }
            const seen = new Set<string>();
            setDbComponents(data
                .filter((c: any) => c.status !== false && c.name)
                .filter((c: any) => { const k = String(c.name).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
                .map((c: any) => ({ id: String(c.id), name: c.name, category: c.category || 'Earnings' })));
        });
    }, [isPickerOpen, dbComponents]);

    useEffect(() => {
        if (isOpen) {
            if (initialComponents && initialComponents.length > 0) {
                setComponents(initialComponents);
            } else {
                const ctc = annualCtc || 0;
                const basic = Math.round(ctc * 0.4);
                const hra = Math.round(basic * 0.5);
                const lta = ctc > 0 ? 50000 : 0;
                const pf = ctc > 0 ? 21600 : 0;
                const grat = Math.round(basic * 0.0443);
                const retirals = pf + grat;
                const gross = ctc - retirals;
                const special = Math.max(0, gross - basic - hra - lta);

                setComponents([
                    { id: 'basic', name: 'Basic Salary', annualAmount: basic, monthlyAmount: Math.round(basic / 12), type: 'earnings', isMandatory: true },
                    { id: 'hra', name: 'House Rent Allowance', annualAmount: hra, monthlyAmount: Math.round(hra / 12), type: 'earnings' },
                    { id: 'special', name: 'Special Allowance', annualAmount: special, monthlyAmount: Math.round(special / 12), type: 'earnings' },
                    { id: 'lta', name: 'Leave Travel Allowance', annualAmount: lta, monthlyAmount: Math.round(lta / 12), type: 'earnings' },
                    { id: 'pf', name: 'Provident Fund (Employer)', annualAmount: pf, monthlyAmount: Math.round(pf / 12), type: 'retirals', isMandatory: false },
                    { id: 'gratuity', name: 'Gratuity', annualAmount: grat, monthlyAmount: Math.round(grat / 12), type: 'retirals', isMandatory: false },
                ]);
            }
        }
    }, [isOpen, annualCtc, initialComponents]);

    const calculateTotals = () => {
        const earnings = components.filter(c => c.type === 'earnings').reduce((sum, c) => sum + c.annualAmount, 0);
        const retirals = components.filter(c => c.type === 'retirals').reduce((sum, c) => sum + c.annualAmount, 0);
        return { earnings, retirals, ctc: earnings + retirals };
    };

    const handleUpdateAmount = (id: string, newAnnual: number) => {
        setComponents(prev => {
            const newComps = prev.map(c => {
                if (c.id === id) {
                    return { ...c, annualAmount: newAnnual, monthlyAmount: Math.round(newAnnual / 12) };
                }
                return c;
            });

            // Balancing logic: If CTC should stay fixed (which is often expected in salary editing),
            // update Special Allowance. However, for true "manual edit", we'll just update the component
            // and let the total CTC reflect the sum unless it's a specific balancing field.
            return newComps;
        });
    };

    const handleRemoveComponent = (id: string) => {
        setComponents(prev => prev.filter(c => c.id !== id || c.isMandatory));
    };

    const handleAddComponent = () => {
        setIsPickerOpen(true);
    };

    const handleSelectComponent = (configComp: any) => {
        const amount = parseInt(prompt(`Enter Annual Amount for ${configComp.name}:`) || "0");
        if (isNaN(amount) || amount === 0) return;

        let type: 'earnings' | 'retirals' | 'deductions' = 'earnings';
        if (configComp.category === 'Deductions') type = 'deductions';
        if (configComp.category === 'Benefits' || configComp.name.toLowerCase().includes('employer')) type = 'retirals';

        const newComp: SalaryComponent = {
            id: `custom-${Date.now()}`,
            name: configComp.name,
            annualAmount: amount,
            monthlyAmount: Math.round(amount / 12),
            type
        };
        setComponents([...components, newComp]);
        setIsPickerOpen(false);
        setPickerSearch('');
    };

    // Load available components from config
    const availableComponents = (() => {
        const configComps = dbComponents && dbComponents.length > 0 ? dbComponents : [
            { id: '1', name: 'Basic', category: 'Earnings' },
            { id: '2', name: 'House Rent Allowance', category: 'Earnings' },
            { id: '3', name: 'Fixed Allowance', category: 'Earnings' },
            { id: '4', name: 'Commission', category: 'Earnings' },
            { id: '14', name: 'Medical Reimbursement', category: 'Reimbursements' },
            { id: '15', name: 'Fuel Reimbursement', category: 'Reimbursements' },
            { id: '7', name: 'Professional Tax (PT)', category: 'Deductions' },
            { id: '8', name: 'Provident Fund (Employee)', category: 'Deductions' },
            { id: '9', name: 'Income Tax (TDS)', category: 'Deductions' },
            { id: '11', name: 'Provident Fund (Employer)', category: 'Benefits' },
        ];

        // Filter out components already in the list
        return configComps.filter((cc: any) =>
            !components.some(c => c.name.toLowerCase() === cc.name.toLowerCase()) &&
            (cc.name.toLowerCase().includes(pickerSearch.toLowerCase()))
        );
    })();

    const handleSave = () => {
        if (onSave) onSave(components);
        onClose();
    };

    const { earnings: totalEarnings, retirals: totalRetirals, ctc: totalCtc } = calculateTotals();

    const formatNum = (val: number) => val.toLocaleString('en-IN');
    const formatMonthly = (val: number) => Math.round(val / 12).toLocaleString('en-IN');

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-300">
                {/* Header */}
                <div className="px-8 py-5 border-b border-slate-100 flex justify-between items-start bg-white">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 tracking-tight">Salary Structure Annexure</h3>
                        <p className="text-sm text-sky-600 font-bold mt-0.5">{employee.first_name} {employee.last_name} <span className="text-slate-400 font-medium">({employee.employee_id})</span></p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setIsEditing(!isEditing)}
                            className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${isEditing ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                        >
                            {isEditing ? 'Viewing' : 'Edit Structure'}
                        </button>
                        <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                        <table className="w-full text-sm text-left border-collapse">
                            <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-4">Component</th>
                                    <th className="px-6 py-4 text-right">Monthly (₹)</th>
                                    <th className="px-6 py-4 text-right">Annual (₹)</th>
                                    {isEditing && <th className="px-6 py-4 text-center w-20">Action</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {/* A. Earnings */}
                                <tr className="bg-emerald-50/20">
                                    <td colSpan={isEditing ? 4 : 3} className="px-6 py-3 font-black text-emerald-800 text-[10px] uppercase tracking-widest bg-emerald-50/40 border-y border-emerald-100/50">A. Earnings</td>
                                </tr>
                                {components.filter(c => c.type === 'earnings').map(comp => (
                                    <tr key={comp.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <p className="text-sm font-bold text-slate-700">{comp.name}</p>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-slate-500 font-medium tracking-tight">₹ {formatMonthly(comp.annualAmount)}</span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {isEditing ? (
                                                <div className="relative inline-block w-32">
                                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                                    <input
                                                        type="number"
                                                        value={comp.annualAmount}
                                                        onChange={(e) => handleUpdateAmount(comp.id, parseInt(e.target.value) || 0)}
                                                        className="w-full pl-6 pr-2 py-1.5 bg-white border border-slate-200 rounded-md text-right font-black text-slate-800 focus:outline-none focus:border-sky-500 transition-all text-xs"
                                                    />
                                                </div>
                                            ) : (
                                                <span className="text-slate-800 font-black tracking-tight">₹ {formatNum(comp.annualAmount)}</span>
                                            )}
                                        </td>
                                        {isEditing && (
                                            <td className="px-6 py-4 text-center">
                                                {!comp.isMandatory && (
                                                    <button
                                                        onClick={() => handleRemoveComponent(comp.id)}
                                                        className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                                <tr className="bg-slate-50/50 font-black border-t border-slate-200">
                                    <td className="px-6 py-4 text-slate-700 text-xs">Total Gross Salary (A)</td>
                                    <td className="px-6 py-4 text-right text-slate-900 text-xs tracking-tight">₹ {formatMonthly(totalEarnings)}</td>
                                    <td className="px-6 py-4 text-right text-slate-900 text-sm tracking-tight">₹ {formatNum(totalEarnings)}</td>
                                    {isEditing && <td />}
                                </tr>

                                {/* B. Retirals */}
                                <tr className="bg-sky-50/20">
                                    <td colSpan={isEditing ? 4 : 3} className="px-6 py-3 font-black text-sky-800 text-[10px] uppercase tracking-widest bg-sky-50/40 border-y border-sky-100/50">B. Retirals (Employer)</td>
                                </tr>
                                {components.filter(c => c.type === 'retirals').map(comp => (
                                    <tr key={comp.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <p className="text-sm font-bold text-slate-700">{comp.name}</p>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-slate-500 font-medium tracking-tight">₹ {formatMonthly(comp.annualAmount)}</span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {isEditing ? (
                                                <div className="relative inline-block w-32">
                                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                                    <input
                                                        type="number"
                                                        value={comp.annualAmount}
                                                        onChange={(e) => handleUpdateAmount(comp.id, parseInt(e.target.value) || 0)}
                                                        className="w-full pl-6 pr-2 py-1.5 bg-white border border-slate-200 rounded-md text-right font-black text-slate-800 focus:outline-none focus:border-sky-500 transition-all text-xs"
                                                    />
                                                </div>
                                            ) : (
                                                <span className="text-slate-800 font-black tracking-tight">₹ {formatNum(comp.annualAmount)}</span>
                                            )}
                                        </td>
                                        {isEditing && (
                                            <td className="px-6 py-4 text-center">
                                                {!comp.isMandatory && (
                                                    <button
                                                        onClick={() => handleRemoveComponent(comp.id)}
                                                        className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                                <tr className="bg-slate-50/50 font-black border-t border-slate-200">
                                    <td className="px-6 py-4 text-slate-700 text-xs">Total Retirals (B)</td>
                                    <td className="px-6 py-4 text-right text-slate-900 text-xs tracking-tight">₹ {formatMonthly(totalRetirals)}</td>
                                    <td className="px-6 py-4 text-right text-slate-900 text-sm tracking-tight">₹ {formatNum(totalRetirals)}</td>
                                    {isEditing && <td />}
                                </tr>

                                {/* C. Deductions (Only if added) */}
                                {components.some(c => c.type === 'deductions') && (
                                    <>
                                        <tr className="bg-rose-50/20">
                                            <td colSpan={isEditing ? 4 : 3} className="px-6 py-3 font-black text-rose-800 text-[10px] uppercase tracking-widest bg-rose-50/40 border-y border-rose-100/50">C. Deductions (Employee)</td>
                                        </tr>
                                        {components.filter(c => c.type === 'deductions').map(comp => (
                                            <tr key={comp.id} className="group hover:bg-slate-50/50 transition-colors text-rose-600">
                                                <td className="px-6 py-4">
                                                    <p className="text-sm font-bold">{comp.name}</p>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className="font-medium tracking-tight">₹ {formatMonthly(comp.annualAmount)}</span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    {isEditing ? (
                                                        <div className="relative inline-block w-32">
                                                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-rose-300 font-bold">₹</span>
                                                            <input
                                                                type="number"
                                                                value={comp.annualAmount}
                                                                onChange={(e) => handleUpdateAmount(comp.id, parseInt(e.target.value) || 0)}
                                                                className="w-full pl-6 pr-2 py-1.5 bg-white border border-rose-100 rounded-md text-right font-black text-rose-700 focus:outline-none focus:border-rose-300 transition-all text-xs"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <span className="font-black tracking-tight">₹ {formatNum(comp.annualAmount)}</span>
                                                    )}
                                                </td>
                                                {isEditing && (
                                                    <td className="px-6 py-4 text-center">
                                                        <button
                                                            onClick={() => handleRemoveComponent(comp.id)}
                                                            className="p-1.5 text-rose-200 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </>
                                )}
                            </tbody>
                            <tfoot className="bg-slate-900 text-white font-black overflow-hidden rounded-b-2xl">
                                <tr>
                                    <td className="px-6 py-6 text-sm">Total Cost to Company (A + B)</td>
                                    <td className="px-6 py-6 text-right text-sm border-l border-white/5">₹ {formatMonthly(totalCtc)}</td>
                                    <td className="px-6 py-6 text-right text-2xl tracking-tighter border-l border-white/5">₹ {formatNum(totalCtc)}</td>
                                    {isEditing && <td />}
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {isEditing && (
                        <div className="relative">
                            <button
                                onClick={handleAddComponent}
                                className="mt-4 w-full py-3 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 font-bold hover:border-sky-300 hover:text-sky-600 hover:bg-sky-50 transition-all flex items-center justify-center gap-2 group"
                            >
                                <Plus size={18} className="group-hover:scale-110 transition-transform" />
                                Add Salary Component
                            </button>

                            {isPickerOpen && (
                                <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-[120] animate-in slide-in-from-bottom-2 duration-300 max-h-[300px] flex flex-col">
                                    <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                                        <div className="relative flex-1">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                            <input
                                                type="text"
                                                placeholder="Search components..."
                                                value={pickerSearch}
                                                onChange={(e) => setPickerSearch(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-sky-400 transition-all"
                                                autoFocus
                                            />
                                        </div>
                                        <button onClick={() => setIsPickerOpen(false)} className="ml-2 p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
                                            <X size={16} />
                                        </button>
                                    </div>
                                    <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                                        {availableComponents.length > 0 ? (
                                            <div className="grid grid-cols-1 gap-1">
                                                {['Earnings', 'Reimbursements', 'Deductions', 'Benefits'].map(category => {
                                                    const categoryItems = availableComponents.filter(c => c.category === category);
                                                    if (categoryItems.length === 0) return null;
                                                    return (
                                                        <div key={category} className="mb-2">
                                                            <div className="px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-widest">{category}</div>
                                                            {categoryItems.map(cc => (
                                                                <button
                                                                    key={cc.id}
                                                                    onClick={() => handleSelectComponent(cc)}
                                                                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-sky-50 hover:text-sky-700 transition-all flex items-center justify-between group"
                                                                >
                                                                    <span className="text-xs font-bold text-slate-600 group-hover:text-sky-700">{cc.name}</span>
                                                                    <Plus size={14} className="opacity-0 group-hover:opacity-100 text-sky-400" />
                                                                </button>
                                                            ))}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="p-8 text-center text-slate-400 text-xs italic">
                                                No more components found
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="mt-8 flex items-start gap-4 p-5 bg-sky-50/50 rounded-2xl border border-sky-100/50 shadow-sm shadow-sky-50">
                        <div className="p-2 bg-white rounded-xl shadow-sm border border-sky-100">
                            <Info size={16} className="text-sky-600" />
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                            <span className="font-bold text-sky-700 uppercase tracking-widest text-[9px] block mb-1">Calculation Method: {structureName}</span>
                            Editing components here will create a <span className="font-bold text-slate-700 italic">custom structure</span> specifically for this employee. Ensure manual edits comply with your company policy and local labor laws.
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-8 py-2.5 bg-sky-600 text-white rounded-xl font-bold text-sm hover:bg-sky-700 transition-all shadow-lg shadow-sky-100 flex items-center gap-2"
                    >
                        <Save size={18} />
                        Update Annexure
                    </button>
                </div>
            </div>
        </div>
    );
};

const AssignStructureModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    preSelectedIds: string[];
    employees: Employee[];
}> = ({ isOpen, onClose, preSelectedIds, employees }) => {
    const [step, setStep] = useState(1);

    // Selection & Data States
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [assignments, setAssignments] = useState<Record<string, string>>({});
    const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
    const [isLoading, setIsLoading] = useState(false);
    const [availableStructures, setAvailableStructures] = useState<string[]>(STRUCTURE_OPTIONS);

    useEffect(() => {
        const fetchStructures = async () => {
            const { data, error } = await supabase
                .from('salary_structures')
                .select('name');
            if (data && !error) {
                setAvailableStructures(data.map(s => s.name));
            }
        };
        fetchStructures();
    }, []);

    // Step 2 Data
    const [ctcValues, setCtcValues] = useState<Record<string, string>>({});
    const [arrearsDefaults, setArrearsDefaults] = useState<Record<string, string>>({});
    const [componentOverrides, setComponentOverrides] = useState<Record<string, SalaryComponent[]>>({});

    // Preview State
    const [previewEmployee, setPreviewEmployee] = useState<Employee | null>(null);

    // Filters (Step 1)
    const [searchTerm, setSearchTerm] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');
    const [locFilter, setLocFilter] = useState('All');

    // Mock Current Data
    const [currentStructures] = useState<Record<string, string>>(() => {
        const map: Record<string, string> = {};
        employees.forEach((e, i) => {
            map[e.id] = i % 4 === 0 ? "Standard IT 2025" : i % 4 === 1 ? "Not Assigned" : i % 4 === 2 ? "Startup Flexi" : "Contractor Monthly";
        });
        return map;
    });

    const departments = useMemo(() => ['All', ...Array.from(new Set(employees.map(e => e.department)))], [employees]);
    const locations = useMemo(() => ['All', ...Array.from(new Set(employees.map(e => e.location)))], [employees]);

    useEffect(() => {
        if (isOpen) {
            setSelectedIds(preSelectedIds);
            setStep(1); // Reset to step 1 on open
            setCtcValues({});
        }
    }, [isOpen, preSelectedIds]);

    if (!isOpen) return null;

    // --- Logic Helpers ---

    const handleClose = () => {
        setStep(1);
        onClose();
    };

    const filteredEmployees = employees.filter(e => {
        const matchesSearch = `${e.first_name} ${e.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) || e.employee_id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDept = deptFilter === 'All' || e.department === deptFilter;
        const matchesLoc = locFilter === 'All' || e.location === locFilter;
        return matchesSearch && matchesDept && matchesLoc;
    });

    const selectedEmployeesList = employees.filter(e => selectedIds.includes(e.id));

    // Step 1 Handlers
    const handleToggleSelect = (id: string) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const handleSelectAll = () => {
        if (selectedIds.length === filteredEmployees.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(filteredEmployees.map(e => e.id));
        }
    };

    const handleAssignmentChange = (id: string, value: string) => {
        setAssignments(prev => ({ ...prev, [id]: value }));
        if (!selectedIds.includes(id)) {
            handleToggleSelect(id);
        }
    };

    const handleBulkAssign = (value: string) => {
        if (!value) return;
        const newAssignments = { ...assignments };
        selectedIds.forEach(id => {
            newAssignments[id] = value;
        });
        setAssignments(newAssignments);
    };

    // Step 2 Handlers
    const handleCtcChange = (id: string, val: string) => {
        setCtcValues(prev => ({ ...prev, [id]: val }));
    };

    const calculateMonthly = (ctc: string) => {
        const val = parseFloat(ctc);
        if (!val || isNaN(val)) return '-';
        return (val / 12).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
    };

    const calculateTDS = (ctc: string, regime: 'OLD' | 'NEW') => {
        const annualIncome = parseFloat(ctc);
        if (!annualIncome || isNaN(annualIncome)) return '-';

        let tax = 0;
        let taxableIncome = annualIncome;

        if (regime === 'OLD') {
            // Simplified Old Regime Logic (Standard Deduction 50k)
            taxableIncome = Math.max(0, taxableIncome - 50000);

            if (taxableIncome > 1000000) {
                tax += (taxableIncome - 1000000) * 0.30;
                taxableIncome = 1000000;
            }
            if (taxableIncome > 500000) {
                tax += (taxableIncome - 500000) * 0.20;
                taxableIncome = 500000;
            }
            if (taxableIncome > 250000) {
                tax += (taxableIncome - 250000) * 0.05;
            }
        } else {
            // New Regime FY 25-26 (Standard Deduction 75k)
            taxableIncome = Math.max(0, taxableIncome - 75000);

            // Slabs: 0-4 (0), 4-8 (5), 8-12 (10), 12-16 (15), 16-20 (20), 20-24 (25), >24 (30)
            if (taxableIncome > 2400000) { tax += (taxableIncome - 2400000) * 0.30; taxableIncome = 2400000; }
            if (taxableIncome > 2000000) { tax += (taxableIncome - 2000000) * 0.25; taxableIncome = 2000000; }
            if (taxableIncome > 1600000) { tax += (taxableIncome - 1600000) * 0.20; taxableIncome = 1600000; }
            if (taxableIncome > 1200000) { tax += (taxableIncome - 1200000) * 0.15; taxableIncome = 1200000; }
            if (taxableIncome > 800000) { tax += (taxableIncome - 800000) * 0.10; taxableIncome = 800000; }
            if (taxableIncome > 400000) { tax += (taxableIncome - 400000) * 0.05; }
        }

        // Cess 4%
        const totalTax = Math.round(tax * 1.04);
        return totalTax > 0 ? totalTax.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }) : 'Nil';
    };

    const handleConfirmAssignment = async () => {
        setIsLoading(true);
        try {
            for (const id of selectedIds) {
                const structureName = assignments[id];
                const ctcValue = ctcValues[id];

                if (!structureName) continue;

                // Find structure ID
                const { data: structData } = await supabase
                    .from('salary_structures')
                    .select('id')
                    .eq('name', structureName)
                    .single();

                const { error } = await supabase
                    .from('employees')
                    .update({
                        salary_structure_id: structData?.id,
                        ctc: ctcValue,
                        effective_date: effectiveDate
                    })
                    .eq('id', id);

                if (error) throw error;
            }
            setStep(3);
        } catch (error) {
            console.error('Error in handleConfirmAssignment:', error);
            alert('Failed to save assignments. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    // --- RENDER STEP 3: SUCCESS ---
    if (step === 3) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
                    <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                        <h3 className="text-lg font-bold text-slate-800">Confirmation</h3>
                        <button onClick={handleClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
                    </div>
                    <div className="p-8 flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6">
                            <CheckCircle size={32} strokeWidth={3} />
                        </div>
                        <h2 className="text-xl font-bold text-slate-800 mb-2">Structure Assigned Successfully!</h2>
                        <p className="text-sm text-slate-500 max-w-xs leading-relaxed">
                            The salary structure <strong className="text-slate-700">{selectedEmployeesList.length > 0 ? assignments[selectedEmployeesList[0].id] || 'Selected Structure' : 'Structure'}</strong> has been assigned to <strong className="text-slate-700">{selectedIds.length} employees</strong>. Changes will be reflected in the {effectiveDate} payroll cycle.
                        </p>
                    </div>
                    <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-center">
                        <button
                            onClick={handleClose}
                            className="px-8 py-2.5 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-900 transition-colors shadow-sm"
                        >
                            Done
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // --- RENDER STEP 2: CTC CONFIGURATION ---
    if (step === 2) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl overflow-hidden flex flex-col max-h-[90vh]">
                    {/* Header */}
                    <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                        <div>
                            <h3 className="text-lg font-bold text-slate-800">Configure Salary Details</h3>
                            <p className="text-xs text-slate-500">Step 2: Define CTC for selected employees</p>
                        </div>
                        <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-200 rounded-full"><X size={20} /></button>
                    </div>

                    {/* Body */}
                    <div className="flex-1 overflow-auto bg-white p-6">
                        {/* Info Banner */}
                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3 mb-6">
                            <div className="p-1 bg-blue-100 rounded text-blue-600 mt-0.5"><Calculator size={16} /></div>
                            <p className="text-sm text-blue-700">Enter the <span className="font-bold">Annual CTC</span> for each employee. Monthly gross and TDS estimates will be calculated automatically.</p>
                        </div>

                        {/* Table */}
                        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                            <table className="w-full text-left text-sm border-collapse">
                                <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200">
                                    <tr>
                                        <th className="px-4 py-4">Employee</th>
                                        <th className="px-4 py-4">Joining Date</th>
                                        <th className="px-4 py-4">Salary Structure</th>
                                        <th className="px-4 py-4">Annual CTC <span className="text-rose-500">*</span></th>
                                        <th className="px-4 py-4 text-right">Monthly Gross</th>
                                        <th className="px-4 py-4 text-center">Proposed TDS<br /><span className="text-[9px] font-normal text-slate-400">(Old Regime)</span></th>
                                        <th className="px-4 py-4 text-center">Proposed TDS<br /><span className="text-[9px] text-purple-600 font-bold">(New Regime)</span></th>
                                        <th className="px-4 py-4">Arrears Payout</th>
                                        <th className="px-4 py-4 text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {selectedEmployeesList.map(emp => (
                                        <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-4 py-4">
                                                <div className="font-bold text-slate-800">{emp.first_name} {emp.last_name}</div>
                                                <div className="text-xs text-slate-500">{emp.employee_id}</div>
                                            </td>
                                            <td className="px-4 py-4 text-slate-600">
                                                <div className="flex items-center gap-2">
                                                    <Calendar size={14} className="text-slate-400" />
                                                    {emp.date_of_joining}
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className="inline-flex items-center px-2 py-1 rounded bg-purple-50 text-purple-700 border border-purple-100 text-xs font-semibold">
                                                    {assignments[emp.id] || 'Not Assigned'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="relative">
                                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                                    <input
                                                        type="number"
                                                        placeholder="e.g. 1200000"
                                                        value={ctcValues[emp.id] || ''}
                                                        onChange={(e) => handleCtcChange(emp.id, e.target.value)}
                                                        className="w-36 pl-6 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                                                    />
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 text-right font-medium text-slate-700">
                                                {calculateMonthly(ctcValues[emp.id])}
                                            </td>
                                            <td className="px-4 py-4 text-center text-slate-600 font-medium">
                                                {calculateTDS(ctcValues[emp.id], 'OLD')}
                                            </td>
                                            <td className="px-4 py-4 text-center text-purple-700 font-bold">
                                                {calculateTDS(ctcValues[emp.id], 'NEW')}
                                            </td>
                                            <td className="px-4 py-4">
                                                <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-purple-500 cursor-pointer">
                                                    <option>Nov 2025</option>
                                                    <option>Dec 2025</option>
                                                    <option>Jan 2026</option>
                                                </select>
                                            </td>
                                            <td className="px-4 py-4 text-center">
                                                <button
                                                    onClick={() => setPreviewEmployee(emp)}
                                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                                    title="View Annexure Preview"
                                                >
                                                    <Eye size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 border-t border-slate-200 bg-white flex justify-between items-center">
                        <div>
                            <button onClick={() => setStep(1)} className="px-4 py-2 text-slate-500 hover:text-slate-700 font-medium text-sm flex items-center gap-2 transition-colors">
                                <ChevronLeft size={16} /> Back
                            </button>
                        </div>
                        <div className="flex gap-3">
                            <button onClick={handleClose} className="px-5 py-2.5 bg-white border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm">
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmAssignment}
                                disabled={isLoading}
                                className="px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-colors text-sm flex items-center gap-2"
                            >
                                {isLoading ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : <CheckCircle size={18} />}
                                Confirm Assignment
                            </button>
                        </div>
                    </div>
                </div>

                {/* Annexure Preview Modal */}
                {previewEmployee && (
                    <SalaryAnnexureModal
                        isOpen={!!previewEmployee}
                        onClose={() => setPreviewEmployee(null)}
                        employee={previewEmployee}
                        annualCtc={parseFloat(ctcValues[previewEmployee.id] || '0')}
                        structureName={assignments[previewEmployee.id] || 'Standard'}
                        initialComponents={componentOverrides[previewEmployee.id]}
                        onSave={(newComponents) => {
                            setComponentOverrides(prev => ({
                                ...prev,
                                [previewEmployee.id]: newComponents
                            }));
                            // Update the CTC value in the main table to reflect the sum of custom components
                            const newTotal = newComponents.reduce((sum, c) => sum + c.annualAmount, 0);
                            setCtcValues(prev => ({
                                ...prev,
                                [previewEmployee.id]: newTotal.toString()
                            }));
                        }}
                    />
                )}
            </div>
        );
    }

    // --- RENDER STEP 1: SELECTION ---
    const activeAssignmentCount = Object.keys(assignments).filter(id => selectedIds.includes(id) && assignments[id]).length;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col max-h-[90vh]">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">Assign Salary Structure</h3>
                        <p className="text-xs text-slate-500">Configure payroll structures and effective dates for employees</p>
                    </div>
                    <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-200 rounded-full"><X size={20} /></button>
                </div>

                {/* Body Content */}
                <div className="flex-1 flex flex-col overflow-hidden">

                    {/* Toolbar: Search & Filters */}
                    <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 items-center bg-white">
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search employee..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                            />
                        </div>

                        {/* Department Filter */}
                        <div className="relative min-w-[160px]">
                            <Building className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                            <select
                                value={deptFilter}
                                onChange={e => setDeptFilter(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-600 appearance-none focus:outline-none focus:border-purple-500 cursor-pointer"
                            >
                                {departments.map(d => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                        </div>

                        {/* Location Filter */}
                        <div className="relative min-w-[160px]">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                            <select
                                value={locFilter}
                                onChange={e => setLocFilter(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-600 appearance-none focus:outline-none focus:border-purple-500 cursor-pointer"
                            >
                                {locations.map(l => <option key={l} value={l}>{l === 'All' ? 'All Locations' : l}</option>)}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                        </div>
                    </div>

                    {/* Bulk Action Bar - Visible when multiple rows selected */}
                    {selectedIds.length > 1 && (
                        <div className="bg-purple-50 px-6 py-2 border-b border-purple-100 flex items-center justify-between animate-in slide-in-from-top-2">
                            <span className="text-sm font-bold text-purple-800 flex items-center gap-2">
                                <CheckCircle size={16} /> {selectedIds.length} Employees Selected
                            </span>
                            <div className="flex items-center gap-3">
                                <span className="text-xs font-semibold text-purple-700 uppercase tracking-wide">Bulk Assign Structure:</span>
                                <div className="relative">
                                    <select
                                        onChange={(e) => handleBulkAssign(e.target.value)}
                                        className="pl-3 pr-8 py-1.5 border border-purple-200 rounded-lg text-sm bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                                        defaultValue=""
                                    >
                                        <option value="" disabled>Select Structure...</option>
                                        {STRUCTURE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                    </select>
                                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Table */}
                    <div className="flex-1 overflow-auto bg-white relative">
                        <table className="w-full text-left text-sm border-collapse">
                            <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase sticky top-0 z-10 border-b border-slate-200 shadow-sm">
                                <tr>
                                    <th className="px-6 py-3 w-12 text-center">
                                        <input
                                            type="checkbox"
                                            checked={filteredEmployees.length > 0 && selectedIds.length === filteredEmployees.length}
                                            onChange={handleSelectAll}
                                            className="rounded text-purple-600 focus:ring-purple-500 cursor-pointer w-4 h-4"
                                        />
                                    </th>
                                    <th className="px-6 py-3">EMPLOYEE ID</th>
                                    <th className="px-6 py-3">NAME</th>
                                    <th className="px-6 py-3">DEPARTMENT</th>
                                    <th className="px-6 py-3">CURRENT STRUCTURE</th>
                                    <th className="px-6 py-3">ASSIGNED STRUCTURE</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredEmployees.map(emp => {
                                    const isSelected = selectedIds.includes(emp.id);
                                    return (
                                        <tr key={emp.id} className={`hover:bg-slate-50 transition-colors ${isSelected ? 'bg-purple-50/10' : ''}`}>
                                            <td className="px-6 py-3 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => handleToggleSelect(emp.id)}
                                                    className="rounded text-purple-600 focus:ring-purple-500 cursor-pointer w-4 h-4"
                                                />
                                            </td>
                                            <td className="px-6 py-3 font-mono text-slate-700 font-semibold">{emp?.employee_id || 'N/A'}</td>
                                            <td className="px-6 py-3">
                                                <div className="flex items-center gap-3">
                                                    {emp?.avatar_url ? (
                                                        <img src={emp.avatar_url} alt="" className="w-9 h-9 rounded-full border border-slate-200 object-cover" />
                                                    ) : (
                                                        <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
                                                            <Users size={14} />
                                                        </div>
                                                    )}
                                                    <div className="font-bold text-slate-800">{emp?.first_name || 'N/A'} {emp?.last_name || ''}</div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-3 text-slate-600">{emp.department}</td>
                                            <td className="px-6 py-3">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border ${currentStructures[emp.id] === 'Not Assigned'
                                                    ? 'bg-amber-50 text-amber-700 border-amber-100'
                                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                                    }`}>
                                                    {currentStructures[emp.id]}
                                                </span>
                                            </td>
                                            <td className="px-6 py-3">
                                                <div className="relative w-full max-w-[220px]">
                                                    <select
                                                        value={assignments[emp.id] || ''}
                                                        onChange={(e) => handleAssignmentChange(emp.id, e.target.value)}
                                                        className={`w-full pl-3 pr-8 py-2 border rounded-lg text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-purple-500/20 cursor-pointer transition-colors ${assignments[emp.id]
                                                            ? 'border-purple-200 bg-purple-50 text-purple-900 font-medium'
                                                            : 'border-slate-200 bg-white text-slate-500'
                                                            }`}
                                                    >
                                                        <option value="">Select Structure...</option>
                                                        {STRUCTURE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                                    </select>
                                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {filteredEmployees.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="p-8 text-center text-slate-400">No employees found matching filters.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Effective Date Section */}
                    <div className="px-6 py-4 bg-slate-50 border-t border-slate-200">
                        <div className="flex items-center gap-4">
                            <label className="text-sm font-bold text-slate-700">Effective From:</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Calendar className="text-purple-600" size={16} />
                                </div>
                                <input
                                    type="date"
                                    value={effectiveDate}
                                    onChange={(e) => setEffectiveDate(e.target.value)}
                                    className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-800 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 cursor-pointer"
                                />
                            </div>
                            <span className="text-xs text-slate-500 ml-2">Changes will be applicable for payroll runs from this date onwards.</span>
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="px-6 py-4 border-t border-slate-200 bg-white flex justify-between items-center">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg border border-blue-100">
                        <Briefcase size={16} />
                        <span className="text-xs font-bold">Assigning salary structures to {activeAssignmentCount} employees</span>
                    </div>

                    <div className="flex gap-3">
                        <button onClick={handleClose} className="px-5 py-2.5 bg-white border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm">
                            Cancel
                        </button>
                        <button onClick={handleClose} className="px-5 py-2.5 bg-purple-50 text-purple-700 font-bold rounded-xl hover:bg-purple-100 transition-colors text-sm flex items-center gap-2 border border-purple-100">
                            <Clock size={16} /> Save as Draft
                        </button>
                        <button
                            onClick={() => setStep(2)}
                            disabled={activeAssignmentCount === 0}
                            className="px-6 py-2.5 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-700 shadow-lg shadow-purple-200 transition-colors text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <CheckCircle size={18} /> Assign Structures
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Fixed: Added missing EmployeeListProps interface to resolve the "Cannot find name 'EmployeeListProps'" error.
interface EmployeeListProps {
    onEdit: (id: string) => void;
    onView: (id: string) => void;
    userRole?: string;
}

const EmployeeList: React.FC<EmployeeListProps> = ({ onEdit, onView, userRole }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showViewOptions, setShowViewOptions] = useState(false);
    const [viewOptionsSubmenu, setViewOptionsSubmenu] = useState<null | 'columns' | 'sort' | 'perPage'>(null);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);

    // Toolbar selectors & pagination/sort states
    const [selectedBusinessUnits, setSelectedBusinessUnits] = useState<string[]>([]);
    const [isBuOpen, setIsBuOpen] = useState(false);
    const [buSearchQuery, setBuSearchQuery] = useState('');
    const [selectedSalaryStructures, setSelectedSalaryStructures] = useState<string[]>([]);
    const [isStructOpen, setIsStructOpen] = useState(false);
    const [activeStructBuTab, setActiveStructBuTab] = useState<string>('');
    const [salaryStructuresList, setSalaryStructuresList] = useState<any[]>([]);
    const [filterBarMode, setFilterBarMode] = useState<'lookup' | 'quick'>('lookup');
    const [isFilterModeOpen, setIsFilterModeOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [recordsPerPage, setRecordsPerPage] = useState(10);
    const [sortField, setSortField] = useState<string | null>(null);
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
    const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);

    const buDropdownRef = useRef<HTMLDivElement>(null);
    const structDropdownRef = useRef<HTMLDivElement>(null);
    const viewOptionsRef = useRef<HTMLDivElement>(null);
    const filterModeRef = useRef<HTMLDivElement>(null);

    const ALL_TABLE_COLUMNS = [
        { key: 'no', label: 'No.' },
        { key: 'employee', label: 'Employee' },
        { key: 'joiningDate', label: 'Joining Date' },
        { key: 'department', label: 'Department' },
        { key: 'designation', label: 'Designation' },
        { key: 'businessUnit', label: 'Business Unit' },
        { key: 'status', label: 'Status' },
        { key: 'salaryStructure', label: 'Salary Structure' },
        { key: 'pf', label: 'PF Applicable?' },
        { key: 'esi', label: 'ESI Applicable?' },
        { key: 'nps', label: 'NPS Applicable?' },
        { key: 'gratuity', label: 'Gratuity Applicable?' },
        { key: 'actions', label: 'Actions' },
    ];

    const isColVisible = (key: string) => !hiddenColumns.includes(key);
    const toggleColVisible = (key: string) => {
        setHiddenColumns(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
    };

    // Exact 23 Staging Lookup Filter Fields
    const FIELDS = [
        { name: 'Employee Status', icon: CheckCircle },
        { name: 'Account Status', icon: CheckCircle },
        { name: 'Employee', icon: Users },
        { name: 'Hidden Profile', icon: EyeOff },
        { name: 'Department', icon: Building },
        { name: 'Designation', icon: Award },
        { name: 'Salary Structure Status', icon: FileText },
        { name: 'PF', icon: CheckSquare },
        { name: 'ESI', icon: CheckSquare },
        { name: 'LWF', icon: CheckSquare },
        { name: 'NPS', icon: CheckSquare },
        { name: 'Gratuity', icon: CheckSquare },
        { name: 'Appraisal Month', icon: Calendar },
        { name: 'Tax Regime', icon: Banknote },
        { name: 'Salary Pay Mode', icon: CreditCard },
        { name: 'IFSC Code', icon: Hash },
        { name: 'Account Number', icon: Hash },
        { name: 'PAN Number', icon: Hash },
        { name: 'Aadhaar Number', icon: Hash },
        { name: 'PF Number', icon: Hash },
        { name: 'UAN Number', icon: Hash },
        { name: 'ESI Number', icon: Hash },
        { name: 'PRAN Number', icon: Hash },
    ];

    // Lookup Filter States (matching Staging defaults: Employee Status Is not Relieved, Account Status Is Active)
    const [completedFilters, setCompletedFilters] = useState<any[]>([
        { id: 'default-emp-status', field: 'Employee Status', operator: 'Is not', values: ['Relieved'] },
        { id: 'default-acc-status', field: 'Account Status', operator: 'Is', values: ['Active'] },
    ]);
    const [currentField, setCurrentField] = useState<string | null>(null);
    const [currentOperator, setCurrentOperator] = useState<string | null>(null);
    const [tempValues, setTempValues] = useState<string[]>([]);
    const [tempContainsText, setTempContainsText] = useState('');
    const [valSearchQuery, setValSearchQuery] = useState('');
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const dropdownRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
            if (buDropdownRef.current && !buDropdownRef.current.contains(event.target as Node)) {
                setIsBuOpen(false);
            }
            if (structDropdownRef.current && !structDropdownRef.current.contains(event.target as Node)) {
                setIsStructOpen(false);
            }
            if (viewOptionsRef.current && !viewOptionsRef.current.contains(event.target as Node)) {
                setShowViewOptions(false);
                setViewOptionsSubmenu(null);
            }
            if (filterModeRef.current && !filterModeRef.current.contains(event.target as Node)) {
                setIsFilterModeOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const isTextFilterField = (field: string) =>
        ['IFSC Code', 'Account Number', 'PAN Number', 'Aadhaar Number', 'PF Number', 'UAN Number', 'ESI Number', 'PRAN Number'].includes(field);

    const getOptionsForField = (field: string) => {
        if (field === 'Employee Status') return ['Confirmed', 'Probation', 'Intern', 'Relieved'];
        if (field === 'Account Status') return ['Active', 'Inactive'];
        if (field === 'Hidden Profile') return ['Yes', 'No'];
        if (field === 'Salary Structure Status') return ['Assigned', 'Unassigned'];
        if (['PF', 'ESI', 'LWF', 'NPS', 'Gratuity'].includes(field)) return ['Yes', 'No'];
        if (field === 'Appraisal Month') {
            return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        }
        if (field === 'Tax Regime') return ['New Regime', 'Old Regime'];
        if (field === 'Salary Pay Mode') return ['Online Transfer', 'Bank Transfer', 'Cheque', 'Cash'];

        const uniqueValues = new Set<string>();
        (employees || []).forEach((emp: any) => {
            if (field === 'Department' && emp.department) uniqueValues.add(emp.department);
            if (field === 'Designation' && emp.designation) uniqueValues.add(emp.designation);
            if (field === 'Employee') uniqueValues.add(`${emp.first_name || ''} ${emp.last_name || ''}`.trim());
            if (field === 'IFSC Code' && emp.bank_ifsc) uniqueValues.add(emp.bank_ifsc);
            if (field === 'Account Number' && emp.bank_account_no) uniqueValues.add(emp.bank_account_no);
            if (field === 'PAN Number' && emp.pan_no) uniqueValues.add(emp.pan_no);
            if (field === 'Aadhaar Number' && emp.aadhaar_no) uniqueValues.add(emp.aadhaar_no);
            if (field === 'UAN Number' && emp.uan_no) uniqueValues.add(emp.uan_no);
        });
        return Array.from(uniqueValues).filter(Boolean).sort();
    };

    const selectField = (field: string) => {
        setCurrentField(field);
        setCurrentOperator(null);
        setTempValues([]);
        setTempContainsText('');
        setValSearchQuery('');
    };

    const selectOperator = (operator: string) => {
        setCurrentOperator(operator);
        setTempValues([]);
        setTempContainsText('');
        setValSearchQuery('');
        setTimeout(() => inputRef.current?.focus(), 0);
    };

    const toggleTempValue = (val: string) => {
        setTempValues(prev => prev.includes(val) ? prev.filter(v => v !== val) : [...prev, val]);
    };

    const applyCurrentFilter = (overrideVals?: string[]) => {
        if (!currentField || !currentOperator) return;
        const vals = overrideVals ?? (currentOperator === 'Contains' || isTextFilterField(currentField) && tempValues.length === 0 ? [tempContainsText || valSearchQuery] : tempValues);
        const cleaned = vals.filter(v => v && v.trim() !== '');
        if (cleaned.length > 0) {
            setCompletedFilters(prev => [...prev, { id: Math.random().toString(), field: currentField, operator: currentOperator, values: cleaned }]);
            setCurrentField(null);
            setCurrentOperator(null);
            setTempValues([]);
            setTempContainsText('');
            setValSearchQuery('');
            setDropdownOpen(false);
            setCurrentPage(1);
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
        setCurrentPage(1);
    };

    const clearAllFilters = () => {
        setCompletedFilters([]);
        setSelectedBusinessUnits([]);
        setSelectedSalaryStructures([]);
        cancelCurrentFilter();
        setSearchTerm('');
        setCurrentPage(1);
    };

    const toggleQuickFilter = (field: string, value: string, operator = 'Is') => {
        setCompletedFilters(prev => {
            const exists = prev.some(f => f.field === field && f.operator === operator && f.values.includes(value));
            if (exists) {
                return prev.filter(f => !(f.field === field && f.operator === operator && f.values.includes(value)));
            }
            return [...prev.filter(f => f.field !== field), { id: `quick-${field}-${value}`, field, operator, values: [value] }];
        });
        setCurrentPage(1);
    };

    const fetchEmployees = async () => {
        setIsLoading(true);
        setFetchError(null);
        try {
            const [empRes, configRes, structListRes] = await Promise.all([
                supabase.from('employees').select('*, salary_structures(name)').order('name', { ascending: true }),
                supabase.from('operational_config').select('config_key, config_value').like('config_key', 'emp_statutory:%'),
                supabase.from('salary_structures').select('id, name, target_id, target_type, status')
            ]);

            if (!structListRes.error && structListRes.data) {
                setSalaryStructuresList(structListRes.data);
            }

            let data = empRes.data;
            let error = empRes.error;

            if (error && error.message.includes('relationship')) {
                const [empResFallback, structRes] = await Promise.all([
                    supabase.from('employees').select('*').order('name', { ascending: true }),
                    supabase.from('salary_structures').select('id, name')
                ]);
                if (empResFallback.error) throw empResFallback.error;
                const structuresMap = (structRes.data || []).reduce((acc: any, s) => { acc[s.id] = s.name; return acc; }, {});
                data = (empResFallback.data || []).map(emp => ({ ...emp, salary_structures: { name: structuresMap[emp.salary_structure_id] || 'Not Assigned' } }));
                error = null;
            }

            if (error) {
                console.warn('Supabase fetch error, falling back to mock employees:', error);
                setEmployees(MOCK_EMPLOYEES);
                setFetchError(null);
            } else {
                const configMap: Record<string, any> = {};
                (configRes.data || []).forEach(row => {
                    const parts = row.config_key.split(':');
                    if (parts.length > 1) configMap[parts[1]] = row.config_value;
                });

                const mappedData: any[] = (data || []).map(item => {
                    let statutory = configMap[item.id] || null;
                    if (!statutory && item.statutory_deductions) {
                        try {
                            statutory = typeof item.statutory_deductions === 'string'
                                ? JSON.parse(item.statutory_deductions)
                                : item.statutory_deductions;
                        } catch (e) { console.error('Error parsing statutory deductions:', e); }
                    }
                    return {
                        id: item.id,
                        first_name: item.name || 'N/A',
                        last_name: '',
                        employee_id: item.eid,
                        company_id: item.company_id || '',
                        department: item.department || 'N/A',
                        designation: item.designation || 'N/A',
                        location: item.location || 'N/A',
                        ctc: item.ctc || 'N/A',
                        date_of_joining: item.join_date || 'N/A',
                        status: item.status || 'Active',
                        avatar_url: item.avatar_url,
                        email: item.email || '',
                        business_unit: item.business_unit || item.location || 'CollabCRM',
                        created_by: item.created_by || 'HR Manager',
                        last_modified_by: item.last_updated_by || item.created_by || 'HR Manager',
                        salary_structure_name: item.salary_structures?.name || 'Not Assigned',
                        statutory_deductions: statutory || undefined,
                        tax_regime: item.tax_regime || 'New Regime',
                        salary_pay_mode: item.salary_pay_mode || 'Online Transfer',
                        bank_ifsc: item.bank_ifsc || '',
                        bank_account_no: item.bank_account_no || '',
                        pan_no: item.pan_no || '',
                        aadhaar_no: item.aadhaar_no || '',
                        uan_no: item.uan_no || '',
                    };
                });
                setEmployees(mappedData.length > 0 ? mappedData : MOCK_EMPLOYEES);
            }
        } catch (err: any) {
            console.warn('Unexpected error in fetchEmployees, using mock employees:', err);
            setEmployees(MOCK_EMPLOYEES);
            setFetchError(null);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchEmployees(); }, []);

    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isImportOptionsModalOpen, setIsImportOptionsModalOpen] = useState(false);
    const [importOption, setImportOption] = useState<string>('');
    const [historyDrawerEmployee, setHistoryDrawerEmployee] = useState<Employee | null>(null);

    const availableBusinessUnits = useMemo(() => {
        const set = new Set<string>(['MindInventory', '300 Minds', 'CollabCRM']);
        (employees || []).forEach(e => { if (e.business_unit) set.add(e.business_unit); });
        return Array.from(set).sort();
    }, [employees]);

    useEffect(() => {
        if (!activeStructBuTab && availableBusinessUnits.length > 0) {
            setActiveStructBuTab(availableBusinessUnits[0]);
        }
    }, [availableBusinessUnits, activeStructBuTab]);

    const structuresForActiveBuTab = useMemo(() => {
        const set = new Set<string>();
        salaryStructuresList.forEach(s => {
            if (s.name && (!s.target_id || s.target_id === activeStructBuTab)) {
                set.add(s.name);
            }
        });
        (employees || []).forEach(e => {
            if ((e.business_unit || '') === activeStructBuTab && e.salary_structure_name && e.salary_structure_name !== 'Not Assigned') {
                set.add(e.salary_structure_name);
            }
        });
        return Array.from(set).sort();
    }, [salaryStructuresList, employees, activeStructBuTab]);

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
        setCurrentPage(1);
    };

    const filteredEmployees = useMemo(() => {
        return (employees || []).filter((emp: any) => {
            if (selectedBusinessUnits.length > 0 && !selectedBusinessUnits.includes(emp.business_unit || '')) {
                return false;
            }
            if (selectedSalaryStructures.length > 0 && !selectedSalaryStructures.includes(emp.salary_structure_name || 'Not Assigned')) {
                return false;
            }

            const matchesSearch = searchTerm ? (
                (emp?.first_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (emp?.employee_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (emp?.department || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (emp?.designation || '').toLowerCase().includes(searchTerm.toLowerCase())
            ) : true;
            if (!matchesSearch) return false;

            if (completedFilters.length > 0) {
                for (const filter of completedFilters) {
                    let empValue = '';
                    const rawStatus = emp.status || 'Active';
                    if (filter.field === 'Employee Status') empValue = rawStatus === 'Active' ? 'Confirmed' : rawStatus;
                    else if (filter.field === 'Account Status') empValue = rawStatus === 'Relieved' || rawStatus === 'Inactive' ? 'Inactive' : 'Active';
                    else if (filter.field === 'Status') empValue = rawStatus;
                    else if (filter.field === 'Hidden Profile') empValue = emp.hidden_profile ? 'Yes' : 'No';
                    else if (filter.field === 'Department') empValue = emp.department || '';
                    else if (filter.field === 'Designation') empValue = emp.designation || '';
                    else if (filter.field === 'Business Unit') empValue = emp.business_unit || '';
                    else if (filter.field === 'Salary Structure') empValue = emp.salary_structure_name || 'Not Assigned';
                    else if (filter.field === 'Salary Structure Status' || filter.field === 'CTC Status') {
                        const assigned = emp.salary_structure_name && emp.salary_structure_name !== 'Not Assigned';
                        empValue = assigned ? 'Assigned' : 'Unassigned';
                    }
                    else if (filter.field === 'Employee') empValue = `${emp.first_name || ''} ${emp.last_name || ''}`.trim();
                    else if (filter.field === 'PF' || filter.field === 'PF Applicable?') empValue = emp.statutory_deductions?.providentFund ? 'Yes' : 'No';
                    else if (filter.field === 'ESI' || filter.field === 'ESI Applicable?') empValue = emp.statutory_deductions?.esi ? 'Yes' : 'No';
                    else if (filter.field === 'LWF' || filter.field === 'LWF Applicable?') empValue = emp.statutory_deductions?.lwf ? 'Yes' : 'No';
                    else if (filter.field === 'NPS' || filter.field === 'NPS Applicable?') empValue = emp.statutory_deductions?.nps ? 'Yes' : 'No';
                    else if (filter.field === 'Gratuity' || filter.field === 'Gratuity Applicable?') empValue = emp.statutory_deductions?.gratuity ? 'Yes' : 'No';
                    else if (filter.field === 'Tax Regime') empValue = emp.tax_regime || 'New Regime';
                    else if (filter.field === 'Salary Pay Mode') empValue = emp.salary_pay_mode || 'Online Transfer';
                    else if (filter.field === 'IFSC Code') empValue = emp.bank_ifsc || '';
                    else if (filter.field === 'Account Number') empValue = emp.bank_account_no || '';
                    else if (filter.field === 'PAN Number') empValue = emp.pan_no || '';
                    else if (filter.field === 'Aadhaar Number') empValue = emp.aadhaar_no || '';
                    else if (filter.field === 'UAN Number') empValue = emp.uan_no || '';

                    const isMatch = filter.operator === 'Contains'
                        ? empValue.toLowerCase().includes((filter.values[0] || '').toLowerCase())
                        : filter.values.some((val: string) => val.toLowerCase() === empValue.toLowerCase());

                    if (filter.operator === 'Is' || filter.operator === 'Contains') {
                        if (!isMatch) return false;
                    } else {
                        if (isMatch) return false;
                    }
                }
            }

            return true;
        });
    }, [employees, searchTerm, completedFilters, selectedBusinessUnits, selectedSalaryStructures]);

    const sortedEmployees = useMemo(() => {
        if (!sortField) return filteredEmployees;
        return [...filteredEmployees].sort((a, b) => {
            const getVal = (e: Employee) => {
                if (sortField === 'employee') return `${e.first_name || ''} ${e.last_name || ''}`.toLowerCase();
                if (sortField === 'joiningDate') return e.date_of_joining || '';
                if (sortField === 'department') return (e.department || '').toLowerCase();
                if (sortField === 'designation') return (e.designation || '').toLowerCase();
                if (sortField === 'businessUnit') return (e.business_unit || '').toLowerCase();
                if (sortField === 'status') return (e.status || '').toLowerCase();
                return '';
            };
            const av = getVal(a);
            const bv = getVal(b);
            if (av < bv) return sortDirection === 'asc' ? -1 : 1;
            if (av > bv) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
    }, [filteredEmployees, sortField, sortDirection]);

    const totalPages = Math.max(1, Math.ceil(sortedEmployees.length / recordsPerPage));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedEmployees = sortedEmployees.slice((safePage - 1) * recordsPerPage, safePage * recordsPerPage);

    const handleSortClick = (field: string) => {
        if (sortField === field) {
            setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    const payrollActiveCount = (employees || []).filter(e => e.status !== 'Relieved').length;
    const unassignedCtcCount = (employees || []).filter(emp => !emp.salary_structure_name || emp.salary_structure_name === 'Not Assigned').length;
    const pfCount = (employees || []).filter(e => e.statutory_deductions?.providentFund).length;
    const esiCount = (employees || []).filter(e => e.statutory_deductions?.esi).length;
    const lwfCount = (employees || []).filter(e => e.statutory_deductions?.lwf).length;
    const npsCount = (employees || []).filter(e => e.statutory_deductions?.nps).length;
    const gratuityCount = (employees || []).filter(e => e.statutory_deductions?.gratuity).length;

    const AVATAR_COLORS = ['#9E77ED', '#F04438', '#F79009', '#2E90FA', '#17B26A', '#6172F3'];
    const getAvatarColor = (name: string) => {
        let sum = 0;
        for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
        return AVATAR_COLORS[sum % AVATAR_COLORS.length];
    };
    const getInitials = (name: string) => {
        const parts = (name || 'NA').trim().split(/\s+/);
        if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
        return name.slice(0, 2).toUpperCase();
    };
    const formatJoinDate = (raw?: string) => {
        if (!raw || raw === 'N/A') return '-';
        const d = new Date(raw);
        if (isNaN(d.getTime())) return raw;
        const dd = String(d.getDate()).padStart(2, '0');
        const mmm = d.toLocaleString('en-US', { month: 'short' });
        const yyyy = d.getFullYear();
        return `${dd}/${mmm}/${yyyy}`;
    };

    const renderApplicableBadge = (emp: Employee, key: 'providentFund' | 'esi' | 'nps' | 'gratuity') => {
        if (!emp.statutory_deductions) {
            return <span className="text-[#667085]">-</span>;
        }
        const enabled = !!emp.statutory_deductions[key];
        return enabled ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF4FF] text-[#3538CD] border border-[#C7D7FE]">
                Yes
            </span>
        ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA]">
                No
            </span>
        );
    };

    const renderStatusBadge = (status?: string) => {
        const val = status || 'Active';
        const lower = val.toLowerCase();
        if (lower === 'intern') {
            return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-pink-50 text-pink-700 border border-pink-200">{val}</span>;
        }
        if (lower === 'probation') {
            return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF4FF] text-[#3538CD] border border-[#C7D7FE]">{val}</span>;
        }
        if (lower === 'relieved' || lower === 'inactive') {
            return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-[#475467] border border-[#D0D5DD]">{val}</span>;
        }
        return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6]">
                {val === 'Active' ? 'Confirmed' : val}
            </span>
        );
    };

    const availableLookupFields = FIELDS.filter(f => !completedFilters.some(cf => cf.field === f.name));

    return (
        <div className="w-full min-w-0 bg-[#F2F4F7] min-h-full overflow-x-hidden animate-in fade-in duration-300">
            {/* Staging Breadcrumb Bar */}
            <div className="bg-white border-b border-[#EAECF0] px-4 lg:px-6 py-2 flex items-center gap-2 text-xs">
                <Home size={14} className="text-[#667085]" />
                <ChevronRight size={13} className="text-[#D0D5DD]" />
                <span className="font-semibold text-[#3538CD]">Employees Compensation</span>
            </div>

            <div className="p-4 lg:p-6 space-y-5">
                {/* Top 3 Summary Cards (Staging Layout) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <button
                        type="button"
                        onClick={clearAllFilters}
                        className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs px-6 py-5 text-left hover:border-[#C7D7FE] transition-colors cursor-pointer"
                    >
                        <p className="text-sm font-medium text-[#475467]">Employees on Payroll</p>
                        <p className="text-3xl 2xl:text-4xl font-semibold text-[#101828] mt-2 tabular-nums">{payrollActiveCount}</p>
                    </button>

                    <button
                        type="button"
                        onClick={() => toggleQuickFilter('Salary Structure Status', 'Unassigned')}
                        className={`bg-white rounded-xl border shadow-2xs px-6 py-5 text-left transition-colors cursor-pointer ${
                            completedFilters.some(f => f.field === 'Salary Structure Status' && f.values.includes('Unassigned'))
                                ? 'border-[#C7D7FE] bg-[#F5F8FF]'
                                : 'border-[#EAECF0] hover:border-[#C7D7FE] hover:bg-[#F5F8FF]/60'
                        }`}
                    >
                        <p className="text-sm font-medium text-[#475467]">Salary Structure Unassigned</p>
                        <p className="text-3xl 2xl:text-4xl font-semibold text-[#101828] mt-2 tabular-nums">{unassignedCtcCount}</p>
                    </button>

                    <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs px-6 py-5">
                        <p className="text-sm font-medium text-[#475467] mb-2">Statutory Applicability</p>
                        <div className="grid grid-cols-4 gap-2">
                            {[
                                { label: 'PF', count: pfCount, field: 'PF' },
                                { label: 'ESI', count: esiCount, field: 'ESI' },
                                { label: 'NPS', count: npsCount, field: 'NPS' },
                                { label: 'Gratuity', count: gratuityCount, field: 'Gratuity' },
                            ].map(stat => {
                                const active = completedFilters.some(f => f.field === stat.field && f.values.includes('Yes'));
                                return (
                                    <button
                                        key={stat.label}
                                        type="button"
                                        onClick={() => toggleQuickFilter(stat.field, 'Yes')}
                                        className={`p-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                                            active ? 'border-[#C7D7FE] bg-[#EEF4FF]' : 'border-transparent hover:border-[#C7D7FE] hover:bg-[#F5F8FF]'
                                        }`}
                                    >
                                        <span className="text-xs text-[#667085] block truncate">{stat.label}</span>
                                        <span className="text-base font-semibold text-[#101828] mt-0.5 block tabular-nums">{stat.count}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Main Employees Card Container */}
                <div className="bg-white border border-[#EAECF0] rounded-lg shadow-2xs flex flex-col">
                    {/* Table Card Toolbar */}
                    <div className="px-5 py-3.5 border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-wrap">
                            <h2 className="text-base font-semibold text-[#101828]">Employees Compensation</h2>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF4FF] text-[#3538CD] border border-[#C7D7FE]">
                                {sortedEmployees.length === 0 ? '0' : (safePage - 1) * recordsPerPage + 1} - {Math.min(safePage * recordsPerPage, sortedEmployees.length)} of {sortedEmployees.length} Employees
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {/* 1. Exact Staging Select Business Unit (p-multiselect style with top search input + rounded checkboxes) */}
                            <div className="relative" ref={buDropdownRef}>
                                <button
                                    type="button"
                                    onClick={() => { setIsBuOpen(prev => !prev); setIsStructOpen(false); }}
                                    className={`w-[215px] min-h-9 px-2.5 py-1 bg-white border rounded-md text-xs 2xl:text-sm flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                                        isBuOpen ? 'border-[#A4BCFD] ring-2 ring-[#EEF4FF]' : 'border-[#D1D5DB] hover:border-[#98A2B3]'
                                    }`}
                                >
                                    <div className="flex items-center gap-1 flex-wrap flex-1 min-w-0">
                                        {selectedBusinessUnits.length === 0 ? (
                                            <span className="text-[#847F80]">Select Business Unit</span>
                                        ) : (
                                            selectedBusinessUnits.slice(0, 1).map(bu => (
                                                <span key={bu} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#F2F4F7] border border-[#E4E7EC] text-[#333333] text-xs max-w-[130px] truncate">
                                                    <span className="truncate">{bu}</span>
                                                    <span
                                                        role="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedBusinessUnits(prev => prev.filter(x => x !== bu));
                                                            setCurrentPage(1);
                                                        }}
                                                        className="text-[#667085] hover:text-[#101828]"
                                                    >
                                                        <X size={11} />
                                                    </span>
                                                </span>
                                            ))
                                        )}
                                        {selectedBusinessUnits.length > 1 && (
                                            <span className="text-xs text-[#475467] font-medium">+{selectedBusinessUnits.length - 1}</span>
                                        )}
                                    </div>
                                    <ChevronDown size={15} className="text-[#667085] shrink-0" />
                                </button>

                                {isBuOpen && (
                                    <div className="absolute right-0 top-full mt-1 w-[220px] bg-white rounded-md border border-[#D1D5DB] shadow-lg z-40 overflow-hidden">
                                        {/* Header search bar matching Staging .p-multiselect-header */}
                                        <div className="h-[58px] bg-[#F9FAFB] px-3 flex items-center border-b border-[#EAECF0]">
                                            <div className="relative w-full">
                                                <input
                                                    type="text"
                                                    value={buSearchQuery}
                                                    onChange={e => setBuSearchQuery(e.target.value)}
                                                    placeholder="Search..."
                                                    className="w-full h-9 pl-2.5 pr-8 bg-white border border-[#A4BCFD] rounded-md text-xs text-[#101828] focus:outline-none"
                                                />
                                                <Search size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" />
                                            </div>
                                        </div>
                                        <div className="max-h-[245px] overflow-y-auto py-1">
                                            {availableBusinessUnits
                                                .filter(bu => bu.toLowerCase().includes(buSearchQuery.toLowerCase()))
                                                .map(bu => {
                                                    const checked = selectedBusinessUnits.includes(bu);
                                                    return (
                                                        <label
                                                            key={bu}
                                                            className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer text-xs 2xl:text-sm text-black transition-colors ${
                                                                checked ? 'bg-[#EEF4FF]' : 'hover:bg-[#F9FAFB]'
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => {
                                                                    setSelectedBusinessUnits(prev => prev.includes(bu) ? prev.filter(x => x !== bu) : [...prev, bu]);
                                                                    setCurrentPage(1);
                                                                }}
                                                                className="w-4 h-4 rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] cursor-pointer"
                                                            />
                                                            <span className="truncate">{bu}</span>
                                                        </label>
                                                    );
                                                })}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 2. Exact Staging Select Salary Structure (Grouped horizontal BU tabs + checkboxes below) */}
                            <div className="relative" ref={structDropdownRef}>
                                <button
                                    type="button"
                                    onClick={() => { setIsStructOpen(prev => !prev); setIsBuOpen(false); }}
                                    className={`w-[215px] min-h-9 px-2 py-1 bg-white border rounded-md text-xs 2xl:text-sm flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
                                        isStructOpen ? 'border-[#A4BCFD] ring-4 ring-purple-100/80' : 'border-[#D1D5DB] hover:border-[#98A2B3]'
                                    }`}
                                >
                                    <div className="flex items-center gap-1 flex-wrap flex-1 min-w-0">
                                        {selectedSalaryStructures.length === 0 ? (
                                            <span className="text-[#847F80] pl-1">Select Salary Structure</span>
                                        ) : (
                                            selectedSalaryStructures.slice(0, 1).map(st => (
                                                <span key={st} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-[#E4E7EC] text-[#4B5563] text-xs max-w-[125px] truncate">
                                                    <span className="truncate">{st}</span>
                                                    <span
                                                        role="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedSalaryStructures(prev => prev.filter(x => x !== st));
                                                            setCurrentPage(1);
                                                        }}
                                                        className="text-[#667085] hover:text-[#101828]"
                                                    >
                                                        <X size={11} />
                                                    </span>
                                                </span>
                                            ))
                                        )}
                                        {selectedSalaryStructures.length > 1 && (
                                            <span className="text-xs text-[#475467] font-medium">+{selectedSalaryStructures.length - 1}</span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                        {selectedSalaryStructures.length > 0 && (
                                            <span
                                                role="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedSalaryStructures([]);
                                                    setCurrentPage(1);
                                                }}
                                                className="text-[#667085] hover:text-[#101828]"
                                            >
                                                <X size={13} />
                                            </span>
                                        )}
                                        <ChevronDown size={15} className={`transition-transform duration-200 ${isStructOpen ? 'rotate-180 text-[#444CE7]' : 'text-[#667085]'}`} />
                                    </div>
                                </button>

                                {isStructOpen && (
                                    <div className="absolute right-0 top-full mt-1 w-[240px] bg-white rounded border border-[#EAECF0] shadow-lg z-40 max-h-[300px] flex flex-col overflow-hidden">
                                        {/* Top Horizontal BU Tabs */}
                                        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#EAECF0] p-2 shrink-0">
                                            {availableBusinessUnits.map(bu => {
                                                const isTabActive = activeStructBuTab === bu;
                                                return (
                                                    <button
                                                        key={bu}
                                                        type="button"
                                                        onClick={() => setActiveStructBuTab(bu)}
                                                        className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                                                            isTabActive
                                                                ? 'bg-[#444CE7] text-white'
                                                                : 'border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
                                                        }`}
                                                    >
                                                        {bu}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {/* Salary Structures Checklist for Active BU */}
                                        <div className="overflow-y-auto p-1.5 space-y-0.5">
                                            {structuresForActiveBuTab.length === 0 ? (
                                                <p className="px-2 py-3 text-xs text-[#667085] text-center">No salary structures</p>
                                            ) : (
                                                structuresForActiveBuTab.map(st => {
                                                    const checked = selectedSalaryStructures.includes(st);
                                                    return (
                                                        <label
                                                            key={st}
                                                            className="flex items-center gap-2.5 px-2.5 py-2 rounded hover:bg-[#F9FAFB] cursor-pointer text-xs text-[#344054]"
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => {
                                                                    setSelectedSalaryStructures(prev => prev.includes(st) ? prev.filter(x => x !== st) : [...prev, st]);
                                                                    setCurrentPage(1);
                                                                }}
                                                                className="w-4 h-4 rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] cursor-pointer"
                                                            />
                                                            <span className="leading-snug">{st}</span>
                                                        </label>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Primary Import Button (#444CE7) */}
                            <button
                                type="button"
                                onClick={() => setIsImportOptionsModalOpen(true)}
                                className="h-9 px-4 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                            >
                                <Upload size={15} /> Import
                            </button>

                            {/* View Options (⋮) */}
                            <div className="relative" ref={viewOptionsRef}>
                                <button
                                    type="button"
                                    onClick={() => { setShowViewOptions(prev => !prev); setViewOptionsSubmenu(null); }}
                                    className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                                        showViewOptions
                                            ? 'border-[#C7D7FE] bg-[#EEF4FF] text-[#3538CD] ring-2 ring-indigo-100'
                                            : 'border-[#D0D5DD] bg-white text-[#475467] hover:bg-slate-50'
                                    }`}
                                    aria-label="View Options"
                                >
                                    {showViewOptions ? <X size={17} /> : <MoreVertical size={17} />}
                                </button>

                                {showViewOptions && (
                                    <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-lg shadow-lg border border-[#EAECF0] z-50 overflow-hidden animate-in fade-in slide-in-from-top-1">
                                        <div className="px-4 py-2.5 border-b border-[#EAECF0]">
                                            <span className="text-xs font-medium text-[#667085]">View Options</span>
                                        </div>

                                        {viewOptionsSubmenu === null && (
                                            <div className="py-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewOptionsSubmenu('columns')}
                                                    className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 text-xs text-[#101828]"
                                                >
                                                    <span className="flex items-center gap-2.5 font-medium"><Columns size={15} className="text-[#475467]" /> Table Columns</span>
                                                    <span className="flex items-center gap-1 text-[#667085]">{ALL_TABLE_COLUMNS.length - hiddenColumns.length} shown <ChevronRight size={14} /></span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setViewOptionsSubmenu('sort')}
                                                    className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 text-xs text-[#101828]"
                                                >
                                                    <span className="flex items-center gap-2.5 font-medium"><ListFilter size={15} className="text-[#475467]" /> Sort</span>
                                                    <span className="flex items-center gap-1 text-[#667085]">{sortField || 'None'} <ChevronRight size={14} /></span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setViewOptionsSubmenu('perPage')}
                                                    className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 text-xs text-[#101828]"
                                                >
                                                    <span className="flex items-center gap-2.5 font-medium"><FileText size={15} className="text-[#475467]" /> Records Per Page</span>
                                                    <span className="flex items-center gap-1 text-[#667085]">{recordsPerPage} <ChevronRight size={14} /></span>
                                                </button>
                                                <div className="border-t border-[#EAECF0] mt-1 pt-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => { setShowViewOptions(false); setIsExportModalOpen(true); }}
                                                        className="w-full px-4 py-2.5 flex items-center gap-2.5 hover:bg-slate-50 text-xs font-medium text-[#101828]"
                                                    >
                                                        <Download size={15} className="text-[#475467]" /> Export Data
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {viewOptionsSubmenu === 'columns' && (
                                            <div className="p-2 max-h-72 overflow-y-auto space-y-1">
                                                <button type="button" onClick={() => setViewOptionsSubmenu(null)} className="w-full text-left px-2 py-1 text-xs font-semibold text-[#3538CD] flex items-center gap-1">
                                                    <ChevronLeft size={14} /> Back
                                                </button>
                                                {ALL_TABLE_COLUMNS.map(c => (
                                                    <label key={c.key} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-50 text-xs text-[#344054] cursor-pointer">
                                                        <input type="checkbox" checked={isColVisible(c.key)} onChange={() => toggleColVisible(c.key)} className="rounded text-[#444CE7]" />
                                                        <span>{c.label}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        )}

                                        {viewOptionsSubmenu === 'sort' && (
                                            <div className="p-2 space-y-1">
                                                <button type="button" onClick={() => setViewOptionsSubmenu(null)} className="w-full text-left px-2 py-1 text-xs font-semibold text-[#3538CD] flex items-center gap-1">
                                                    <ChevronLeft size={14} /> Back
                                                </button>
                                                {[
                                                    { key: 'employee', label: 'Employee' },
                                                    { key: 'joiningDate', label: 'Joining Date' },
                                                    { key: 'department', label: 'Department' },
                                                    { key: 'designation', label: 'Designation' },
                                                    { key: 'businessUnit', label: 'Business Unit' },
                                                    { key: 'status', label: 'Status' },
                                                ].map(opt => (
                                                    <button
                                                        key={opt.key}
                                                        type="button"
                                                        onClick={() => { handleSortClick(opt.key); setShowViewOptions(false); setViewOptionsSubmenu(null); }}
                                                        className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between hover:bg-slate-50 ${sortField === opt.key ? 'font-semibold text-[#3538CD] bg-[#EEF4FF]' : 'text-[#344054]'}`}
                                                    >
                                                        <span>{opt.label}</span>
                                                        {sortField === opt.key && <span>{sortDirection.toUpperCase()}</span>}
                                                    </button>
                                                ))}
                                                <button
                                                    type="button"
                                                    onClick={() => { setSortField(null); setShowViewOptions(false); setViewOptionsSubmenu(null); }}
                                                    className="w-full text-left px-2.5 py-1.5 rounded text-xs text-[#667085] hover:bg-slate-50"
                                                >
                                                    Reset Sort
                                                </button>
                                            </div>
                                        )}

                                        {viewOptionsSubmenu === 'perPage' && (
                                            <div className="p-2 space-y-1">
                                                <button type="button" onClick={() => setViewOptionsSubmenu(null)} className="w-full text-left px-2 py-1 text-xs font-semibold text-[#3538CD] flex items-center gap-1">
                                                    <ChevronLeft size={14} /> Back
                                                </button>
                                                {[10, 25, 50, 100].map(n => (
                                                    <button
                                                        key={n}
                                                        type="button"
                                                        onClick={() => { setRecordsPerPage(n); setCurrentPage(1); setShowViewOptions(false); setViewOptionsSubmenu(null); }}
                                                        className={`w-full text-left px-2.5 py-1.5 rounded text-xs hover:bg-slate-50 ${recordsPerPage === n ? 'font-semibold text-[#3538CD] bg-[#EEF4FF]' : 'text-[#344054]'}`}
                                                    >
                                                        {n} per page
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Exact Staging Lookup Filter Bar */}
                    <div className="p-2 border-b border-[#EAECF0] bg-white flex items-center gap-2">
                        {/* Left: Σ v Mode Switcher (Look-up Filter vs Quick Search) */}
                        <div className="relative shrink-0" ref={filterModeRef}>
                            <button
                                type="button"
                                onClick={() => setIsFilterModeOpen(prev => !prev)}
                                title={filterBarMode === 'lookup' ? 'Look-up Filter' : 'Quick Search'}
                                className="w-[46px] h-[42px] rounded-lg border border-[#D0D5DD] bg-white flex items-center justify-center gap-0.5 text-[#3538CD] hover:bg-slate-50 cursor-pointer"
                            >
                                {filterBarMode === 'lookup' ? <Sigma size={16} /> : <Search size={15} />}
                                <ChevronDown size={13} className="text-[#667085]" />
                            </button>

                            {isFilterModeOpen && (
                                <div className="absolute left-0 top-full mt-1 w-44 bg-white rounded-md shadow-lg border border-[#EAECF0] z-50 py-1 overflow-hidden">
                                    <button
                                        type="button"
                                        onClick={() => { setFilterBarMode('lookup'); setIsFilterModeOpen(false); }}
                                        className={`w-full px-3 py-2 text-left text-xs flex items-center gap-2 cursor-pointer ${
                                            filterBarMode === 'lookup'
                                                ? 'bg-[#444CE7] text-white font-medium'
                                                : 'text-[#344054] hover:bg-slate-50'
                                        }`}
                                    >
                                        <Sigma size={14} /> Look-up Filter
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setFilterBarMode('quick'); setIsFilterModeOpen(false); }}
                                        className={`w-full px-3 py-2 text-left text-xs flex items-center gap-2 cursor-pointer ${
                                            filterBarMode === 'quick'
                                                ? 'bg-[#444CE7] text-white font-medium'
                                                : 'text-[#344054] hover:bg-slate-50'
                                        }`}
                                    >
                                        <Search size={14} /> Quick Search
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Middle Input Box Containing Chips + '+' + Inline Select + Clear '×' */}
                        <div
                            className="flex-1 min-h-[42px] bg-white border border-[#EAECF0] rounded-lg px-2.5 py-1 flex items-center justify-between gap-2 relative"
                            ref={dropdownRef}
                        >
                            {filterBarMode === 'quick' ? (
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                    <Search size={15} className="text-[#667085] shrink-0" />
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={handleSearch}
                                        placeholder="Quick search by employee name, ID, department, or designation..."
                                        className="flex-1 bg-transparent border-none outline-none text-xs 2xl:text-sm text-[#101828] placeholder-[#667085]"
                                        autoFocus
                                    />
                                </div>
                            ) : (
                                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                                    {completedFilters.map(filter => {
                                        const fObj = FIELDS.find(f => f.name === filter.field);
                                        const FIcon = fObj?.icon;
                                        return (
                                            <div key={filter.id} className="inline-flex items-center rounded-md border border-[#D0D5DD] bg-white text-xs overflow-hidden shadow-2xs">
                                                <span className="inline-flex items-center gap-1.5 px-2 py-1 text-[#344054] font-medium border-r border-[#EAECF0]">
                                                    {FIcon && <FIcon size={12} className="text-[#667085]" />}
                                                    {filter.field}
                                                </span>
                                                <span className="px-2 py-1 text-[#667085] bg-[#F9FAFB] border-r border-[#EAECF0]">
                                                    {filter.operator}
                                                </span>
                                                <span className="px-2 py-1 font-medium text-[#101828] max-w-[160px] truncate">
                                                    {filter.values.join(', ')}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeFilter(filter.id)}
                                                    className="px-1.5 py-1 text-[#667085] hover:text-[#101828] hover:bg-slate-50 border-l border-[#EAECF0] cursor-pointer"
                                                >
                                                    <X size={12} />
                                                </button>
                                            </div>
                                        );
                                    })}

                                    {/* Draft chip segments when picking Field -> Condition -> Value */}
                                    {currentField && (
                                        <div className="inline-flex items-center rounded-md border border-[#C7D7FE] bg-white text-xs overflow-hidden">
                                            <span className="inline-flex items-center gap-1.5 px-2 py-1 text-[#3538CD] font-medium border-r border-[#EAECF0] bg-[#EEF4FF]">
                                                {(() => {
                                                    const FIcon = FIELDS.find(f => f.name === currentField)?.icon;
                                                    return FIcon ? <FIcon size={12} /> : null;
                                                })()}
                                                {currentField}
                                            </span>
                                            {currentOperator && (
                                                <span className="px-2 py-1 text-[#475467] bg-[#F9FAFB]">
                                                    {currentOperator}
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {/* Staging '+' Add Filter Button */}
                                    {!currentField && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDropdownOpen(true);
                                                setTimeout(() => inputRef.current?.focus(), 0);
                                            }}
                                            title="Add Filter"
                                            className="w-7 h-7 rounded-lg border border-[#C7D7FE] bg-[#EEF4FF] text-[#3538CD] hover:bg-[#E0EAFF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    )}

                                    <input
                                        ref={inputRef}
                                        type="text"
                                        value={currentField && currentOperator ? valSearchQuery : searchTerm}
                                        onChange={e => {
                                            if (currentField && currentOperator) {
                                                setValSearchQuery(e.target.value);
                                                if (currentOperator === 'Contains' || isTextFilterField(currentField)) {
                                                    setTempContainsText(e.target.value);
                                                }
                                            } else {
                                                handleSearch(e);
                                            }
                                        }}
                                        onKeyDown={e => {
                                            if (e.key === 'Enter' && currentField && currentOperator) {
                                                e.preventDefault();
                                                applyCurrentFilter();
                                            } else if (e.key === 'Escape') {
                                                cancelCurrentFilter();
                                            }
                                        }}
                                        placeholder={currentField && currentOperator ? 'Select...' : ''}
                                        className="flex-1 min-w-[90px] bg-transparent border-none outline-none text-xs text-[#101828] placeholder-[#847F80]"
                                    />
                                </div>
                            )}

                            {(completedFilters.length > 0 || currentField || searchTerm || selectedBusinessUnits.length > 0 || selectedSalaryStructures.length > 0) && (
                                <button
                                    type="button"
                                    onClick={clearAllFilters}
                                    title="Clear all filters"
                                    className="p-1 text-[#667085] hover:text-[#101828] hover:bg-slate-100 rounded-md cursor-pointer shrink-0"
                                >
                                    <X size={15} />
                                </button>
                            )}

                            {/* Popovers below the filter input */}
                            {dropdownOpen && filterBarMode === 'lookup' && (
                                <div className="absolute top-full left-2 mt-1.5 z-50 animate-in fade-in slide-in-from-top-1">
                                    {/* Stage 1: 23-Field Picker */}
                                    {!currentField && (
                                        <div className="w-[260px] max-h-[300px] overflow-y-auto bg-white rounded-md py-1.5 shadow-lg ring-1 ring-gray-900/5">
                                            {availableLookupFields.map(f => (
                                                <button
                                                    key={f.name}
                                                    type="button"
                                                    onClick={() => selectField(f.name)}
                                                    className="w-full text-left px-3 py-2 text-xs 2xl:text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] flex items-center gap-2.5 cursor-pointer"
                                                >
                                                    <f.icon size={15} className="text-[#667085] shrink-0" />
                                                    <span className="truncate">{f.name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {/* Stage 2: Condition Picker */}
                                    {currentField && !currentOperator && (
                                        <div className="w-44 bg-white rounded-md py-1 shadow-lg ring-1 ring-gray-900/5">
                                            {(currentField === 'Employee'
                                                ? ['Is', 'Contains']
                                                : ['PF', 'ESI', 'LWF', 'NPS', 'Gratuity', 'Hidden Profile', 'Account Status', 'Salary Structure Status'].includes(currentField)
                                                    ? ['Is']
                                                    : isTextFilterField(currentField)
                                                        ? ['Is', 'Contains']
                                                        : ['Is', 'Is not']
                                            ).map(op => (
                                                <button
                                                    key={op}
                                                    type="button"
                                                    onClick={() => selectOperator(op)}
                                                    className="w-full text-left px-3 py-2 text-xs 2xl:text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
                                                >
                                                    {op}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {/* Stage 3: Checkbox Multi-Select / Text Value Picker */}
                                    {currentField && currentOperator && (
                                        <div className="w-[300px] max-h-[300px] bg-white rounded-md shadow-lg ring-1 ring-gray-900/5 flex flex-col overflow-hidden">
                                            {currentOperator === 'Contains' || (isTextFilterField(currentField) && getOptionsForField(currentField).length === 0) ? (
                                                <div className="p-3 space-y-2">
                                                    <input
                                                        type="text"
                                                        placeholder={`Enter ${currentField}...`}
                                                        value={tempContainsText}
                                                        onChange={e => setTempContainsText(e.target.value)}
                                                        onKeyDown={e => { if (e.key === 'Enter') applyCurrentFilter(); }}
                                                        className="w-full px-2.5 py-1.5 border border-[#D0D5DD] rounded-md text-xs text-[#101828]"
                                                        autoFocus
                                                    />
                                                </div>
                                            ) : (
                                                <div className="overflow-y-auto flex-1 py-1 max-h-[245px]">
                                                    {getOptionsForField(currentField)
                                                        .filter(o => o.toLowerCase().includes(valSearchQuery.toLowerCase()))
                                                        .map(opt => {
                                                            const checked = tempValues.includes(opt);
                                                            return (
                                                                <label
                                                                    key={opt}
                                                                    className={`flex items-center gap-2.5 px-3 py-2 text-xs 2xl:text-sm text-[#101828] cursor-pointer ${
                                                                        checked ? 'bg-[#EEF4FF]' : 'hover:bg-[#F9FAFB]'
                                                                    }`}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={checked}
                                                                        onChange={() => toggleTempValue(opt)}
                                                                        className="w-4 h-4 rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] cursor-pointer"
                                                                    />
                                                                    <span className="truncate">{opt}</span>
                                                                </label>
                                                            );
                                                        })}
                                                </div>
                                            )}
                                            <div className="p-2 bg-[#F9FAFB] border-t border-[#EAECF0] flex justify-end gap-2 shrink-0">
                                                <button type="button" onClick={cancelCurrentFilter} className="px-2.5 py-1 text-xs font-medium text-[#667085] hover:text-[#101828]">
                                                    Cancel
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => applyCurrentFilter()}
                                                    disabled={currentOperator === 'Contains' || (isTextFilterField(currentField) && getOptionsForField(currentField).length === 0) ? (tempContainsText || valSearchQuery).trim() === '' : tempValues.length === 0}
                                                    className="px-3 py-1 bg-[#444CE7] hover:bg-[#3538CD] text-white text-xs font-semibold rounded-md disabled:opacity-50"
                                                >
                                                    Apply
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Right: Secondary Filter Action Button (#EEF4FF / #C7D7FE) */}
                        <button
                            type="button"
                            onClick={() => {
                                if (currentField && currentOperator) {
                                    applyCurrentFilter();
                                } else {
                                    setFilterBarMode('lookup');
                                    setDropdownOpen(prev => !prev);
                                }
                            }}
                            className="h-[42px] px-4 rounded-lg bg-[#EEF4FF] border border-[#C7D7FE] hover:bg-[#E0EAFF] text-[#3538CD] text-xs 2xl:text-sm font-semibold cursor-pointer shrink-0 transition-colors"
                        >
                            Filter
                        </button>
                    </div>

                    {/* Staging 13-Column Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs 2xl:text-sm text-[#475467]">
                            <thead className="bg-[#F9FAFB] text-xs font-medium text-[#475467] border-b border-[#EAECF0]">
                                <tr>
                                    {isColVisible('no') && <th className="py-2.5 px-4 w-14">No.</th>}
                                    {isColVisible('employee') && (
                                        <th className="py-2.5 px-4 min-w-[220px]">
                                            <button type="button" onClick={() => handleSortClick('employee')} className="inline-flex items-center gap-1.5 hover:text-[#101828] cursor-pointer">
                                                Employee <ArrowUpDown size={12} className="text-[#D0D5DD]" />
                                            </button>
                                        </th>
                                    )}
                                    {isColVisible('joiningDate') && (
                                        <th className="py-2.5 px-4 min-w-[120px]">
                                            <button type="button" onClick={() => handleSortClick('joiningDate')} className="inline-flex items-center gap-1.5 hover:text-[#101828] cursor-pointer">
                                                Joining Date <ArrowUpDown size={12} className="text-[#D0D5DD]" />
                                            </button>
                                        </th>
                                    )}
                                    {isColVisible('department') && (
                                        <th className="py-2.5 px-4 min-w-[140px]">
                                            <button type="button" onClick={() => handleSortClick('department')} className="inline-flex items-center gap-1.5 hover:text-[#101828] cursor-pointer">
                                                Department <ArrowUpDown size={12} className="text-[#D0D5DD]" />
                                            </button>
                                        </th>
                                    )}
                                    {isColVisible('designation') && (
                                        <th className="py-2.5 px-4 min-w-[160px]">
                                            <button type="button" onClick={() => handleSortClick('designation')} className="inline-flex items-center gap-1.5 hover:text-[#101828] cursor-pointer">
                                                Designation <ArrowUpDown size={12} className="text-[#D0D5DD]" />
                                            </button>
                                        </th>
                                    )}
                                    {isColVisible('businessUnit') && (
                                        <th className="py-2.5 px-4 min-w-[130px]">
                                            <button type="button" onClick={() => handleSortClick('businessUnit')} className="inline-flex items-center gap-1.5 hover:text-[#101828] cursor-pointer">
                                                Business Unit <ArrowUpDown size={12} className="text-[#D0D5DD]" />
                                            </button>
                                        </th>
                                    )}
                                    {isColVisible('status') && (
                                        <th className="py-2.5 px-4 min-w-[110px]">
                                            <button type="button" onClick={() => handleSortClick('status')} className="inline-flex items-center gap-1.5 hover:text-[#101828] cursor-pointer">
                                                Status <ArrowUpDown size={12} className="text-[#D0D5DD]" />
                                            </button>
                                        </th>
                                    )}
                                    {isColVisible('salaryStructure') && <th className="py-2.5 px-4 min-w-[180px]">Salary Structure</th>}
                                    {isColVisible('pf') && <th className="py-2.5 px-4 min-w-[125px] whitespace-nowrap">PF Applicable?</th>}
                                    {isColVisible('esi') && <th className="py-2.5 px-4 min-w-[125px] whitespace-nowrap">ESI Applicable?</th>}
                                    {isColVisible('nps') && <th className="py-2.5 px-4 min-w-[125px] whitespace-nowrap">NPS Applicable?</th>}
                                    {isColVisible('gratuity') && <th className="py-2.5 px-4 min-w-[135px] whitespace-nowrap">Gratuity Applicable?</th>}
                                    {isColVisible('actions') && (
                                        <th className="sticky right-0 bg-[#F9FAFB] border-l border-[#EAECF0] py-2.5 px-4 text-center w-[120px] z-20">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EAECF0] bg-white">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={13} className="px-6 py-12 text-center text-[#667085]">
                                            <div className="flex flex-col items-center gap-2">
                                                <div className="w-7 h-7 border-2 border-[#444CE7] border-t-transparent rounded-full animate-spin" />
                                                <span>Loading employees...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : fetchError ? (
                                    <tr>
                                        <td colSpan={13} className="px-6 py-12 text-center text-rose-600">
                                            <div className="flex flex-col items-center gap-2">
                                                <AlertTriangle size={22} />
                                                <span className="font-semibold">Error loading employees</span>
                                                <p className="text-xs text-rose-400">{fetchError}</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : paginatedEmployees.length === 0 ? (
                                    <tr>
                                        <td colSpan={13} className="px-6 py-12 text-center text-[#667085]">
                                            No employees found matching filters.
                                        </td>
                                    </tr>
                                ) : paginatedEmployees.map((emp, idx) => {
                                    const fullName = `${emp?.first_name || 'N/A'} ${emp?.last_name || ''}`.trim();
                                    const isUnassigned = !emp?.salary_structure_name || emp.salary_structure_name === 'Not Assigned';
                                    const rowNumber = (safePage - 1) * recordsPerPage + idx + 1;
                                    return (
                                        <tr key={emp?.id || idx} className="h-[64px] hover:bg-[#F9FAFB] transition-colors group">
                                            {isColVisible('no') && (
                                                <td className="px-4 py-3 text-sm text-[#475467] tabular-nums">{rowNumber}</td>
                                            )}
                                            {isColVisible('employee') && (
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        {emp?.avatar_url ? (
                                                            <img src={emp.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#EAECF0]" />
                                                        ) : (
                                                            <div
                                                                className="w-9 h-9 rounded-full text-white flex items-center justify-center font-semibold text-xs shrink-0"
                                                                style={{ backgroundColor: getAvatarColor(fullName) }}
                                                            >
                                                                {getInitials(fullName)}
                                                            </div>
                                                        )}
                                                        <div className="min-w-0">
                                                            <button
                                                                type="button"
                                                                onClick={() => onView(emp?.id || '')}
                                                                className="font-semibold text-[#101828] hover:text-[#3538CD] leading-snug text-left truncate block max-w-[160px] cursor-pointer"
                                                            >
                                                                {fullName}
                                                            </button>
                                                            <div className="text-xs text-[#667085] truncate">{emp?.employee_id || '-'}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                            )}
                                            {isColVisible('joiningDate') && (
                                                <td className="px-4 py-3 text-[#475467] whitespace-nowrap">{formatJoinDate(emp?.date_of_joining)}</td>
                                            )}
                                            {isColVisible('department') && (
                                                <td className="px-4 py-3 font-medium text-[#101828]">{emp?.department || '-'}</td>
                                            )}
                                            {isColVisible('designation') && (
                                                <td className="px-4 py-3 text-[#475467]">{emp?.designation || '-'}</td>
                                            )}
                                            {isColVisible('businessUnit') && (
                                                <td className="px-4 py-3 text-[#475467]">{emp?.business_unit || 'CollabCRM'}</td>
                                            )}
                                            {isColVisible('status') && (
                                                <td className="px-4 py-3">{renderStatusBadge(emp?.status)}</td>
                                            )}
                                            {isColVisible('salaryStructure') && (
                                                <td className="px-4 py-3">
                                                    {isUnassigned ? (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA]">
                                                            Unassigned
                                                        </span>
                                                    ) : (
                                                        <span className="text-sm font-medium text-[#101828]">{emp.salary_structure_name}</span>
                                                    )}
                                                </td>
                                            )}
                                            {isColVisible('pf') && <td className="px-4 py-3">{renderApplicableBadge(emp, 'providentFund')}</td>}
                                            {isColVisible('esi') && <td className="px-4 py-3">{renderApplicableBadge(emp, 'esi')}</td>}
                                            {isColVisible('nps') && <td className="px-4 py-3">{renderApplicableBadge(emp, 'nps')}</td>}
                                            {isColVisible('gratuity') && <td className="px-4 py-3">{renderApplicableBadge(emp, 'gratuity')}</td>}
                                            {isColVisible('actions') && (
                                                <td className="sticky right-0 bg-white group-hover:bg-[#F9FAFB] border-l border-[#EAECF0] px-4 py-3 text-center z-10">
                                                    <div className="inline-flex items-center justify-center gap-2.5">
                                                        <button
                                                            type="button"
                                                            disabled={isUnassigned}
                                                            onClick={() => !isUnassigned && emp && setHistoryDrawerEmployee(emp)}
                                                            title={isUnassigned ? 'No salary structure assigned' : 'Salary Breakup History'}
                                                            className={`p-1 transition-colors ${
                                                                isUnassigned
                                                                    ? 'text-[#D0D5DD] cursor-not-allowed'
                                                                    : 'text-[#667085] hover:text-[#3538CD] cursor-pointer'
                                                            }`}
                                                        >
                                                            <Clock size={16} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onView(emp?.id || '')}
                                                            title="View Profile"
                                                            className="p-1 text-[#667085] hover:text-[#3538CD] transition-colors cursor-pointer"
                                                        >
                                                            <Eye size={16} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onEdit(emp?.id || '')}
                                                            title="Edit Payroll Profile"
                                                            className="p-1 text-[#667085] hover:text-[#3538CD] transition-colors cursor-pointer"
                                                        >
                                                            <Edit2 size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Staging Pagination Footer */}
                    <div className="px-5 py-3 border-t border-[#EAECF0] bg-white flex flex-wrap items-center justify-between gap-3 rounded-b-lg">
                        <div className="flex items-center gap-2 text-xs text-[#475467]">
                            <span>Records Per Page</span>
                            <select
                                value={recordsPerPage}
                                onChange={e => { setRecordsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                                className="h-8 px-2 bg-white border border-[#D0D5DD] rounded-md text-xs font-medium text-[#101828] cursor-pointer focus:outline-none focus:border-[#444CE7]"
                            >
                                {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                disabled={safePage <= 1}
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                className="px-2.5 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-xs font-medium text-[#344054] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                            >
                                <ChevronLeft size={14} /> Previous
                            </button>

                            {Array.from({ length: totalPages }, (_, i) => i + 1)
                                .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                                .map((p, idx, arr) => (
                                    <React.Fragment key={p}>
                                        {idx > 0 && arr[idx - 1] !== p - 1 && (
                                            <span className="px-2 text-xs text-[#667085]">...</span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage(p)}
                                            className={`min-w-[32px] h-8 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                                p === safePage
                                                    ? 'bg-[#EEF4FF] text-[#3538CD] border border-[#C7D7FE] font-semibold'
                                                    : 'text-[#475467] hover:bg-slate-50'
                                            }`}
                                        >
                                            {p}
                                        </button>
                                    </React.Fragment>
                                ))}

                            <button
                                type="button"
                                disabled={safePage >= totalPages}
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                className="px-2.5 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-xs font-medium text-[#344054] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                            >
                                Next <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <AssignStructureModal
                isOpen={isAssignModalOpen}
                onClose={() => setIsAssignModalOpen(false)}
                preSelectedIds={selectedEmployeeIds}
                employees={employees}
            />

            <ExportDataModal 
                isOpen={isExportModalOpen}
                onClose={() => setIsExportModalOpen(false)}
                employees={employees || []}
                filteredEmployees={filteredEmployees || []}
            />

            <ImportOptionsModal
                isOpen={isImportOptionsModalOpen}
                onClose={() => setIsImportOptionsModalOpen(false)}
                onSelectOption={(option) => {
                    setImportOption(option);
                    setIsImportOptionsModalOpen(false);
                    setIsImportModalOpen(true);
                }}
            />

            <ImportEmployeesModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                onImportSuccess={fetchEmployees}
                importOption={importOption}
            />

            <SalaryBreakupDrawer
                isOpen={!!historyDrawerEmployee}
                onClose={() => setHistoryDrawerEmployee(null)}
                employee={historyDrawerEmployee}
            />
        </div>
    );
};

// ==========================================
// EXPORT DATA MODAL COMPONENT
// ==========================================
interface ExportDataModalProps {
    isOpen: boolean;
    onClose: () => void;
    employees: Employee[];
    filteredEmployees: Employee[];
}

const ExportDataModal: React.FC<ExportDataModalProps> = ({ isOpen, onClose, employees, filteredEmployees }) => {
    const [exportFormat, setExportFormat] = useState<'Excel' | 'CSV'>('Excel');
    const [showColumnSelector, setShowColumnSelector] = useState(false);
    const [columnSearch, setColumnSearch] = useState('');
    const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
    const [salaryValue, setSalaryValue] = useState<'Monthly' | 'Annual' | 'Both'>('Monthly');
    const [salaryStructure, setSalaryStructure] = useState<'Current' | 'All'>('Current');

    if (!isOpen) return null;

    const SYSTEM_COLUMNS = [
        { id: 'employee_id', label: 'Employee Code', alwaysOn: true },
        { id: 'employee_name', label: 'Employee Name', alwaysOn: true },
        { id: 'date_of_joining', label: 'Joining Date' },
        { id: 'department', label: 'Department' },
        { id: 'designation', label: 'Designation' },
        { id: 'business_unit', label: 'Business Unit' },
        { id: 'status', label: 'Status' },
        { id: 'salary_structure', label: 'Salary Structure' },
        { id: 'annual_ctc', label: 'Annual CTC' },
        { id: 'effective_from', label: 'Effective From' },
        { id: 'pf_applicable', label: 'PF Applicable' },
        { id: 'esi_applicable', label: 'ESI Applicable' },
        { id: 'gratuity_applicable', label: 'Gratuity Applicable' },
        { id: 'nps_applicable', label: 'NPS Applicable' },
        { id: 'vpf_applicable', label: 'VPF Applicable' },
        { id: 'monthly_salary_values', label: 'Monthly Salary Values', alwaysOn: true },
        { id: 'annual_salary_values', label: 'Annual Salary Values' },
        { id: 'salary_pay_mode', label: 'Salary Pay Mode' },
        { id: 'account_number', label: 'Account Number' },
        { id: 'ifsc_code', label: 'IFSC Code' },
        { id: 'bank_name', label: 'Bank Name' },
        { id: 'branch', label: 'Branch' },
        { id: 'pan_number', label: 'PAN Number' },
        { id: 'aadhaar_number', label: 'Aadhaar Number' },
        { id: 'pf_number', label: 'PF Number' },
        { id: 'uan_number', label: 'UAN Number' },
        { id: 'esi_number', label: 'ESI Number' },
        { id: 'pran_number', label: 'PRAN Number' },
        { id: 'tax_regime', label: 'Tax Regime' },
        { id: 'appraisal_month', label: 'Appraisal Month' },
    ];

    const toggleColumn = (id: string) => {
        setSelectedColumns(prev => 
            prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
        );
    };

    const toggleAll = () => {
        const selectable = SYSTEM_COLUMNS.filter(c => !c.alwaysOn);
        if (selectedColumns.length === selectable.length) {
            setSelectedColumns([]);
        } else {
            setSelectedColumns(selectable.map(c => c.id));
        }
    };

    const handleExport = (type: 'all' | 'filtered') => {
        const dataToExport = type === 'all' ? employees : filteredEmployees;
        
        const flatData = dataToExport.map(emp => {
            const row: any = {};
            const isSelected = (id: string) => {
                const col = SYSTEM_COLUMNS.find(c => c.id === id);
                return col?.alwaysOn || selectedColumns.includes(id);
            };

            if (isSelected('employee_id')) row['Employee Code'] = emp.employee_id || '';
            if (isSelected('first_name')) row['First Name'] = emp.first_name || '';
            if (isSelected('last_name')) row['Last Name'] = emp.last_name || '';
            if (isSelected('middle_name')) row['Middle Name'] = '';
            if (isSelected('business_unit')) row['Business Unit'] = emp.business_unit || '';
            if (isSelected('email')) row['Work Email'] = emp.email || '';
            if (isSelected('department')) row['Department'] = emp.department || '';
            if (isSelected('designation')) row['Designation'] = emp.designation || '';
            if (isSelected('reporting_to')) row['Reporting to'] = '';
            if (isSelected('reporting_manager_code')) row['Reporting Manager Code'] = '';
            if (isSelected('status')) row['Status'] = emp.status || '';
            if (isSelected('date_of_joining')) row['Joining Date'] = emp.date_of_joining || '';
            if (isSelected('ctc')) row['CTC'] = emp.ctc || '';
            if (isSelected('salary_structure')) row['Salary Structure'] = emp.salary_structure_name || 'N/A';
            if (isSelected('pf_applicable')) row['PF Applicable'] = emp.statutory_deductions?.providentFund ? 'Yes' : 'No';
            if (isSelected('esi_applicable')) row['ESI Applicable'] = emp.statutory_deductions?.esi ? 'Yes' : 'No';
            if (isSelected('lwf_applicable')) row['LWF Applicable'] = emp.statutory_deductions?.lwf ? 'Yes' : 'No';
            if (isSelected('nps_applicable')) row['NPS Applicable'] = emp.statutory_deductions?.nps ? 'Yes' : 'No';
            if (isSelected('pt_applicable')) row['Professional Tax'] = emp.statutory_deductions?.professionalTax ? 'Yes' : 'No';
            if (isSelected('gratuity_applicable')) row['Gratuity'] = emp.statutory_deductions?.gratuity ? 'Yes' : 'No';
            if (isSelected('tds_applicable')) row['TDS'] = emp.statutory_deductions?.tds ? 'Yes' : 'No';
            return row;
        });

        const ws = XLSX.utils.json_to_sheet(flatData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Employees");
        
        if (exportFormat === 'CSV') {
            XLSX.writeFile(wb, `Employees_${type}_data.csv`, { bookType: 'csv' });
        } else {
            XLSX.writeFile(wb, `Employees_${type}_data.xlsx`, { bookType: 'xlsx' });
        }
        
        onClose();
    };

    const alwaysOnCount = SYSTEM_COLUMNS.filter(c => c.alwaysOn).length;
    const totalSelected = alwaysOnCount + selectedColumns.length;
    const totalColumns = SYSTEM_COLUMNS.length;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-xl overflow-hidden flex flex-col">
                <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-white">
                    <div className="flex items-center gap-3">
                        <h2 className="text-xl font-bold text-slate-800">Export data</h2>
                        <div className="relative">
                            <select 
                                value={exportFormat}
                                onChange={(e) => setExportFormat(e.target.value as 'Excel' | 'CSV')}
                                className="appearance-none bg-white border border-slate-200 rounded-lg py-1.5 pl-3 pr-8 text-sm text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
                            >
                                <option value="Excel">Excel</option>
                                <option value="CSV">CSV</option>
                            </select>
                            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-full text-slate-500 transition-colors">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-6">
                    <div 
                        className={`flex items-center justify-between px-4 py-3 border rounded-lg cursor-pointer transition-colors ${showColumnSelector ? 'border-b-0 rounded-b-none border-slate-200 bg-white' : 'border-slate-200 hover:border-slate-300 mb-4'}`}
                        onClick={() => setShowColumnSelector(!showColumnSelector)}
                    >
                        <span className="text-sm text-slate-600">Columns to export: <span className="font-bold text-slate-800">{totalSelected} of {totalColumns}</span></span>
                        <button className="text-sm font-medium text-[#444CE7] flex items-center gap-1">
                            Choose columns {showColumnSelector ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                    </div>

                    {showColumnSelector && (
                        <div className="border border-t-0 border-slate-200 rounded-b-lg mb-4 bg-white overflow-hidden animate-in slide-in-from-top-1">
                            <div className="flex items-center border-b border-slate-200 px-2">
                                <button className="px-4 py-2.5 text-sm font-semibold text-[#444CE7] border-b-2 border-[#444CE7]">
                                    System Fields ({totalColumns})
                                </button>
                                <button className="px-4 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-700">
                                    Custom Fields (0)
                                </button>
                            </div>
                            <div className="p-3 border-b border-slate-200 flex items-center gap-3">
                                <div className="relative flex-1">
                                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input 
                                        type="text" 
                                        placeholder="Search columns..." 
                                        value={columnSearch}
                                        onChange={(e) => setColumnSearch(e.target.value)}
                                        className="w-full pl-8 pr-3 py-1.5 text-sm border-none bg-transparent focus:outline-none focus:ring-0 text-slate-700 placeholder:text-slate-400"
                                    />
                                </div>
                                <button onClick={toggleAll} className="text-sm font-medium text-[#444CE7] hover:underline whitespace-nowrap">
                                    {selectedColumns.length === SYSTEM_COLUMNS.filter(c => !c.alwaysOn).length ? 'Deselect all' : 'Select all'}
                                </button>
                            </div>
                            <div className="p-4 max-h-[260px] overflow-y-auto">
                                <div className="grid grid-cols-2 gap-y-4 gap-x-8">
                                    {SYSTEM_COLUMNS.filter(col => col.label.toLowerCase().includes(columnSearch.toLowerCase())).map(col => (
                                        <label key={col.id} className={`flex items-center justify-between group ${col.alwaysOn ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                                            <div className="flex items-center gap-3">
                                                <div className="relative flex items-center justify-center w-4 h-4 shrink-0">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={col.alwaysOn || selectedColumns.includes(col.id)}
                                                        onChange={() => !col.alwaysOn && toggleColumn(col.id)}
                                                        disabled={col.alwaysOn}
                                                        className={`appearance-none w-4 h-4 rounded border transition-colors ${col.alwaysOn ? 'bg-slate-200 border-slate-300 cursor-not-allowed' : selectedColumns.includes(col.id) ? 'bg-[#444CE7] border-[#444CE7] cursor-pointer' : 'border-slate-300 bg-white cursor-pointer'}`}
                                                    />
                                                    {(col.alwaysOn || selectedColumns.includes(col.id)) && (
                                                        <Check size={12} strokeWidth={3} className={`absolute pointer-events-none ${col.alwaysOn ? 'text-slate-400' : 'text-white'}`} />
                                                    )}
                                                </div>
                                                <span className="text-sm text-slate-700 font-medium group-hover:text-slate-900 transition-colors select-none">{col.label}</span>
                                            </div>
                                            {col.alwaysOn && (
                                                <span className="text-xs font-semibold text-slate-300 tracking-wide select-none">always on</span>
                                            )}
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                    
                    <div className="mb-6 space-y-6">
                        <div>
                            <div className="text-[13px] font-semibold text-slate-500 mb-3 uppercase tracking-wider">Salary Structure</div>
                            <div className="flex gap-3">
                                <label className={`flex-1 border rounded-xl p-3.5 cursor-pointer flex items-start gap-3 transition-colors ${salaryStructure === 'Current' ? 'bg-[#EEF2F6] border-slate-800' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                    <input type="radio" name="salaryStructure" value="Current" checked={salaryStructure === 'Current'} onChange={() => setSalaryStructure('Current')} className="w-4 h-4 mt-0.5 accent-slate-900" />
                                    <div className="flex flex-col">
                                        <span className="font-medium text-slate-900 text-base leading-tight mb-1">Current structure</span>
                                        <span className="text-sm text-slate-500 leading-tight">Latest active structure only</span>
                                    </div>
                                </label>
                                <label className={`flex-1 border rounded-xl p-3.5 cursor-pointer flex items-start gap-3 transition-colors ${salaryStructure === 'All' ? 'bg-[#EEF2F6] border-slate-800' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                    <input type="radio" name="salaryStructure" value="All" checked={salaryStructure === 'All'} onChange={() => setSalaryStructure('All')} className="w-4 h-4 mt-0.5 accent-slate-900" />
                                    <div className="flex flex-col">
                                        <span className="font-medium text-slate-900 text-base leading-tight mb-1">All structures</span>
                                        <span className="text-sm text-slate-500 leading-tight">Full revision history</span>
                                    </div>
                                </label>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-lg flex gap-3 text-indigo-700">
                        <Info size={20} className="shrink-0 mt-0.5" />
                        <p className="text-sm leading-relaxed">
                            Are you sure you want to export the data? The exported file will reflect the current filters. Please choose an option:
                        </p>
                    </div>
                </div>
                
                <div className="p-6 pt-2 flex gap-3">
                    <button 
                        onClick={() => handleExport('all')}
                        className="flex-1 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-sm font-bold transition-colors text-center"
                    >
                        Export All Data
                    </button>
                    <button 
                        onClick={() => handleExport('filtered')}
                        className="flex-1 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-sm font-bold transition-colors text-center"
                    >
                        {selectedColumns.length > 0 ? 'Export Data' : 'Export Filtered Data'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ==========================================
// IMPORT OPTIONS MODAL COMPONENT
// ==========================================
interface ImportOptionsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectOption: (option: string) => void;
}

const ImportOptionsModal: React.FC<ImportOptionsModalProps> = ({ isOpen, onClose, onSelectOption }) => {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-xl shadow-2xl border border-[#EAECF0] w-fit min-w-[min(740px,95vw)] max-w-[95vw] overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-6 py-4 bg-white">
                    <h2 className="text-[18px] font-semibold text-[#101828]">Import data</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 hover:bg-[#F9FAFB] rounded-lg text-[#667085] hover:text-[#101828] transition-colors cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="px-6 pb-6 space-y-5">
                    <div className="flex items-center gap-2.5 px-4 py-3 bg-white border border-[#C7D7FE] rounded-lg text-[#344054]">
                        <Info size={16} className="text-[#444CE7] shrink-0" />
                        <p className="text-[13.5px] font-normal">Choose the appropriate option to proceed.</p>
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                        <button
                            type="button"
                            onClick={() => onSelectOption('new')}
                            className="px-4 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-medium rounded-lg text-[13px] transition-colors whitespace-nowrap cursor-pointer shadow-2xs"
                        >
                            Update Statutory Details
                        </button>
                        <button
                            type="button"
                            onClick={() => onSelectOption('update')}
                            className="px-4 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-medium rounded-lg text-[13px] transition-colors whitespace-nowrap cursor-pointer shadow-2xs"
                        >
                            Import &amp; Auto-calculate Salary Details
                        </button>
                        <button
                            type="button"
                            onClick={() => onSelectOption('emergency')}
                            className="px-4 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-medium rounded-lg text-[13px] transition-colors whitespace-nowrap cursor-pointer shadow-2xs"
                        >
                            Manually Import Salary Details
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// ==========================================
// IMPORT EMPLOYEES MODAL COMPONENT
// ==========================================
interface ImportEmployeesModalProps {
    isOpen: boolean;
    onClose: () => void;
    onImportSuccess?: () => void;
    importOption?: string;
}

// Helper to extract value case-insensitively from Excel row object
const getExcelValue = (row: any, ...keys: string[]): any => {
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

// Formats arbitrary dates (serial, JS Date, or string) to YYYY-MM-DD
const formatDate = (val: any): string => {
    if (!val) return new Date().toISOString().split('T')[0];
    if (val instanceof Date) {
        return val.toISOString().split('T')[0];
    }
    if (typeof val === 'number') {
        const date = new Date((val - 25569) * 86400 * 1000);
        return date.toISOString().split('T')[0];
    }
    const str = String(val).trim();
    if (str.match(/^\d{4}-\d{2}-\d{2}$/)) return str;
    
    const parsed = Date.parse(str);
    if (!isNaN(parsed)) {
        return new Date(parsed).toISOString().split('T')[0];
    }
    return str;
};

// Formats numeric strings or numbers
const cleanNumber = (val: any): number => {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    const cleaned = String(val).replace(/[^0-9.]/g, '');
    return parseFloat(cleaned) || 0;
};

// Status mapper to check constraints
const mapStatus = (val: any): string => {
    const str = String(val || '').trim();
    const valid = ['Active', 'New Joinee', 'On Notice', 'Relieved'];
    const matched = valid.find(v => v.toLowerCase() === str.toLowerCase());
    return matched || 'Active';
};

const mapRegime = (val: any): 'Old Regime' | 'New Regime' => {
    const str = String(val || '').trim().toLowerCase();
    if (str.includes('new')) return 'New Regime';
    return 'Old Regime';
};

const ImportEmployeesModal: React.FC<ImportEmployeesModalProps> = ({ isOpen, onClose, onImportSuccess, importOption }) => {
    const [step, setStep] = useState(1);
    const [file, setFile] = useState<File | null>(null);
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [importMethod, setImportMethod] = useState<'sample' | 'another'>('sample');
    const [eraseEmptyCells, setEraseEmptyCells] = useState(false);
    const [sampleDataType, setSampleDataType] = useState<'all' | 'filtered' | 'dummy'>('all');

    // Success and failure state for step 2 Results screen
    const [successCount, setSuccessCount] = useState(0);
    const [failureCount, setFailureCount] = useState(0);
    const [failedRecords, setFailedRecords] = useState<any[]>([]);

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setFile(null);
            setParsedData([]);
            setIsSaving(false);
            setSuccessCount(0);
            setFailureCount(0);
            setFailedRecords([]);
            setImportMethod('sample');
            setEraseEmptyCells(false);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleDownloadSample = async () => {
        let headers: string[] = [];
        let rows: any[][] = [];

        if (importOption === 'new') {
            headers = [
                "Employee Code",
                "PAN Number",
                "Aadhaar Number",
                "Tax Regime",
                "PF Applicable",
                "PF Number",
                "UAN Number",
                "ESI Applicable",
                "ESI Number",
                "NPS Applicable",
                "PRAN Number",
                "Salary Pay Mode",
                "Account Number",
                "IFSC Code",
                "Bank Name",
                "Branch",
                "Appraisal Month"
            ];
            rows = [
                [
                    "CO-059",
                    "ABCDE1234F",
                    "123456789012",
                    "New Regime",
                    "Yes",
                    "MH/BAN/1234567/123",
                    "100987654321",
                    "No",
                    "3112345678",
                    "Yes",
                    "110098765432",
                    "Online Transfer",
                    "1234567890",
                    "HDFC0000123",
                    "HDFC Bank",
                    "Koramangala",
                    "April"
                ]
            ];
        } else if (importOption === 'update') {
            headers = [
                "Employee Code",
                "Salary Structure",
                "Effective From",
                "Annual CTC",
                "PF Applicable",
                "ESI Applicable",
                "Gratuity Applicable",
                "NPS Applicable",
                "NPS Fixed Amount (Monthly)",
                "NPS Percentage",
                "VPF Applicable",
                "VPF Fixed Amount (Monthly)",
                "VPF Percentage"
            ];
            rows = [
                [
                    "CO-059",
                    "Executive Structure",
                    "2026-06-01",
                    1800000,
                    "Yes",
                    "No",
                    "Yes",
                    "Yes",
                    0,
                    10,
                    "No",
                    0,
                    0
                ]
            ];
        } else if (importOption === 'emergency') {
            headers = [
                "Employee Code",
                "Salary Structure",
                "Effective From",
                "Annual CTC",
                "Basic Salary (Monthly)",
                "Conveyance Allowance (Monthly)",
                "Medical Allowance (Monthly)",
                "House Rent Allowance (Monthly)",
                "Professional Allowance (Monthly)",
                "Statutory Bonus (Monthly)",
                "PF Applicable",
                "ESI Applicable",
                "Gratuity Applicable",
                "NPS Applicable",
                "NPS Fixed Amount (Monthly)",
                "NPS Percentage",
                "VPF Applicable",
                "VPF Fixed Amount (Monthly)",
                "VPF Percentage"
            ];
            rows = [
                [
                    "CO-059",
                    "Executive Structure",
                    "2026-06-01",
                    1800000,
                    60000, // Basic Salary (Monthly)
                    1600,  // Conveyance Allowance (Monthly)
                    0,     // Medical Allowance (Monthly)
                    24000, // House Rent Allowance (Monthly)
                    0,     // Professional Allowance (Monthly)
                    0,     // Statutory Bonus (Monthly)
                    "Yes",
                    "No",
                    "Yes",
                    "Yes",
                    0,
                    10,
                    "No",
                    0,
                    0
                ]
            ];
        } else {
            headers = [
                "Sr. No.",
                "Employee Code",
                "Employee Name",
                "Business Unit",
                "Salary Structure",
                "Annual CTC (₹)",
                "Basic Salary",
                "Dearness Allowance (DA)",
                "Conveyance Allowance",
                "Child Education Allowance",
                "Child hostel allowance",
                "House Rent Allowance (HRA)",
                "Meal Allowance",
                "Medical Allowance",
                "Professional Allowance",
                "Statutory Bonus",
                "PF (Employee)",
                "ESI (Employee)",
                "Gratuity (Employer)",
                "PF (Employer)",
                "ESI (Employer)",
                "NPS (Employer)",
                "LWF (Employee)",
                "LWF (Employer)",
                "Voluntary Provident Fund (Employee)",
                "Professional Tax",
                "Effective From",
                "Arrears Payout Month",
                "PF Applicable",
                "ESI Applicable",
                "Gratuity Applicable",
                "NPS Applicable",
                "Fixed Amount (Monthly)",
                "Percentage (%)",
                "VPF Applicable",
                "Fixed Amount (Monthly)",
                "Percentage (%)",
                "PAN Number",
                "Aadhaar Number",
                "PF Number",
                "UAN Number",
                "ESI Number",
                "PRAN Number",
                "Tax Regime",
                "Total Gross (Annual)",
                "Total CTC (Annual)",
                "Total Net Pay (Annual)",
                "Salary Pay Mode",
                "Account Number",
                "IFSC Code",
                "Bank Name",
                "Branch",
                "Appraisal Month"
            ];
            
            rows = [
                [
                    1,
                    "CO-059",
                    "Sachin Tendulkar",
                    "CollabCRM",
                    "Executive Structure",
                    1800000,
                    720000, // Basic Salary
                    0, // Dearness Allowance (DA)
                    19200, // Conveyance Allowance
                    2400, // Child Education Allowance
                    4800, // Child hostel allowance
                    288000, // House Rent Allowance (HRA)
                    0, // Meal Allowance
                    0, // Medical Allowance
                    0, // Professional Allowance
                    0, // Statutory Bonus
                    21600, // PF (Employee)
                    0, // ESI (Employee)
                    34600, // Gratuity (Employer)
                    21600, // PF (Employer)
                    0, // ESI (Employer)
                    0, // NPS (Employer)
                    120, // LWF (Employee)
                    240, // LWF (Employer)
                    0, // Voluntary Provident Fund (Employee)
                    2500, // Professional Tax
                    "2026-06-01",
                    "2026-05-01",
                    "Yes", // PF Applicable
                    "No", // ESI Applicable
                    "Yes", // Gratuity Applicable
                    "Yes", // NPS Applicable
                    0, // Fixed Amount (Monthly) for NPS
                    10, // Percentage (%) for NPS
                    "No", // VPF Applicable
                    0, // Fixed Amount (Monthly) for VPF
                    0, // Percentage (%) for VPF
                    "ABCDE1234F", // PAN
                    "123456789012", // Aadhaar
                    "MH/BAN/1234567/123", // PF No
                    "100987654321", // UAN No
                    "3112345678", // ESI No
                    "110098765432", // PRAN No
                    "New Regime", // Tax Regime
                    1620000, // Total Gross (Annual)
                    1800000, // Total CTC (Annual)
                    1500000, // Total Net Pay (Annual)
                    "Online Transfer", // Salary Pay Mode
                    "1234567890", // Account Number
                    "HDFC0000123", // IFSC Code
                    "HDFC Bank", // Bank Name
                    "Koramangala", // Branch
                    "April" // Appraisal Month
                ]
            ];
        }

        // Create workbook & worksheet using ExcelJS
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Employees Compensation");

        // Define columns
        worksheet.columns = headers.map(header => ({
            header,
            key: header,
            width: 20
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
            "Salary Structure",
            "Annual CTC (₹)",
            "Effective From",
            "Arrears Payout Month",
            "PAN Number",
            "Aadhaar Number",
            "Tax Regime",
            "Total Gross (Annual)",
            "Total CTC (Annual)",
            "Total Net Pay (Annual)",
            "Salary Pay Mode",
            "Account Number",
            "IFSC Code",
            "Bank Name",
            "Branch",
            "Appraisal Month"
        ];

        // Apply styles to header row
        const headerRow = worksheet.getRow(1);
        headerRow.eachCell((cell, colNumber) => {
            const headerText = cell.value as string;
            
            // Standard formatting
            cell.font = {
                name: 'Segoe UI',
                size: 11,
                bold: true,
                color: { argb: 'FF333333' }
            };
            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFF5F5F5' }
            };

            // Custom formatting for mandatory headers by text or column number (1-based index)
            const isMandatory = mandatoryHeaders.includes(headerText) || 
                               colNumber === 33 || // Fixed Amount (Monthly) for NPS
                               colNumber === 34 || // Percentage (%) for NPS
                               colNumber === 36 || // Fixed Amount (Monthly) for VPF
                               colNumber === 37;   // Percentage (%) for VPF

            if (isMandatory) {
                cell.font = {
                    name: 'Segoe UI',
                    size: 11,
                    bold: true,
                    color: { argb: 'FFFF0000' } // Red Color for mandatory
                };
            }
        });

        // Force Excel to open calendar date picker for "Effective From" and "Arrears Payout Month"
        const effectiveFromColIndex = 27;
        const arrearsPayoutColIndex = 28;

        // Apply number format to cells to force date input representation
        for (let rowIdx = 2; rowIdx <= 100; rowIdx++) {
            const effFromCell = worksheet.getCell(rowIdx, effectiveFromColIndex);
            effFromCell.numFmt = 'yyyy-mm';
        }

        // Add date validation to column 27 & 28
        (worksheet as any).dataValidations.add('AA2:AA100', {
            type: 'date',
            operator: 'greaterThanOrEqual',
            formulae: [new Date(1900, 0, 1)],
            showErrorMessage: true,
            errorTitle: 'Invalid Date Format',
            error: 'Please select or enter a valid date in YYYY-MM format.',
            prompt: 'Please enter or select a date (YYYY-MM)'
        });

        (worksheet as any).dataValidations.add('AB2:AB100', {
            type: 'date',
            operator: 'greaterThanOrEqual',
            formulae: [new Date(1900, 0, 1)],
            showErrorMessage: true,
            errorTitle: 'Invalid Date Format',
            error: 'Please select or enter a valid date in YYYY-MM format.',
            prompt: 'Please enter or select a date (YYYY-MM)'
        });

        // Add Dropdowns for Yes/No columns and Pay Mode/Regime
        for (let rowIdx = 2; rowIdx <= 100; rowIdx++) {
            // PF Applicable (Col 29)
            worksheet.getCell(rowIdx, 29).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Yes,No"']
            };
            // ESI Applicable (Col 30)
            worksheet.getCell(rowIdx, 30).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Yes,No"']
            };
            // Gratuity Applicable (Col 31)
            worksheet.getCell(rowIdx, 31).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Yes,No"']
            };
            // NPS Applicable (Col 32)
            worksheet.getCell(rowIdx, 32).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Yes,No"']
            };
            // VPF Applicable (Col 35)
            worksheet.getCell(rowIdx, 35).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Yes,No"']
            };
            // Salary Pay Mode (Col 48)
            worksheet.getCell(rowIdx, 48).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Online Transfer,Cash,Cheque"']
            };
            // Tax Regime (Col 44)
            worksheet.getCell(rowIdx, 44).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ['"Old Regime,New Regime"']
            };
        }

        // Write to buffer and trigger download
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = "employees_compensation_sample.xlsx";
        anchor.click();
        window.URL.revokeObjectURL(url);
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileProcess = (selectedFile: File) => {
        setFile(selectedFile);
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = new Uint8Array(event.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array', cellDates: true });
                const sheetName = workbook.SheetNames[0];
                const sheet = workbook.Sheets[sheetName];
                const objRows = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, any>[];
                const validRows = objRows.filter(r => {
                    const code = getExcelValue(r, 'Employee Code', 'Employee ID', 'EID');
                    return code !== undefined && code !== null && String(code).trim() !== '';
                });
                setParsedData(validRows);
            } catch (err) {
                console.error("Error reading file:", err);
            }
        };
        reader.readAsArrayBuffer(selectedFile);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFileProcess(e.target.files[0]);
        }
    };

    const handleFileDrop = (droppedFile: File) => {
        handleFileProcess(droppedFile);
    };

    const handleDownloadFailedRecords = () => {
        if (failedRecords.length === 0) return;
        const ws = XLSX.utils.json_to_sheet(failedRecords);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Failed Records");
        XLSX.writeFile(wb, "employees_import_failed_records.xlsx");
    };

    const handleImport = async () => {
        if (parsedData.length === 0) {
            alert("No employee data found in the uploaded file.");
            return;
        }

        setIsSaving(true);
        try {
            const { data: structures, error: sError } = await supabase
                .from('salary_structures')
                .select('id, name');
            if (sError) throw sError;

            const structuresMap = new Map<string, string>();
            structures?.forEach(s => {
                if (s.name) structuresMap.set(s.name.toLowerCase().trim(), s.id);
            });

            const { data: existingEmps, error: empFetchErr } = await supabase.from('employees').select('*');
            if (empFetchErr) throw empFetchErr;
            const eidMap = new Map<string, any>();
            existingEmps?.forEach(e => {
                if (e.eid) eidMap.set(String(e.eid).trim(), e);
            });

            const { data: existingConfigs } = await supabase.from('operational_config').select('config_key, config_value');
            const configMap = new Map<string, any>();
            existingConfigs?.forEach(c => {
                configMap.set(c.config_key, c.config_value);
            });

            const employeesToUpsert: any[] = [];
            const configsToUpsert: any[] = [];
            const failures: any[] = [];

            const parseYesNo = (v: any, fallback: boolean) => {
                const s = String(v ?? '').trim().toLowerCase();
                if (!s) return fallback;
                return s === 'yes' || s === 'true' || s === '1';
            };

            parsedData.forEach((row: Record<string, any>) => {
                const errors: string[] = [];
                const rawEid = String(getExcelValue(row, 'Employee Code', 'Employee ID', 'EID') || '').trim();
                if (!rawEid) {
                    failures.push({ ...row, "Error Reason": "Missing 'Employee Code'" });
                    return;
                }

                const existingEmp = eidMap.get(rawEid);
                const employeeId = existingEmp?.id || (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15));
                const existingConfig = configMap.get(`emp_statutory:${employeeId}`) || configMap.get(`emp_statutory:${rawEid}`) || {};

                if (importOption === 'new') {
                    // Update Statutory Details template
                    if (!existingEmp) {
                        failures.push({ ...row, "Error Reason": `Employee '${rawEid}' not found` });
                        return;
                    }
                    const panVal = String(getExcelValue(row, 'PAN Number') || '').trim();
                    const aadhaarVal = String(getExcelValue(row, 'Aadhaar Number') || '').trim();
                    const regimeRaw = String(getExcelValue(row, 'Tax Regime') || '').trim();
                    const pfCheck = parseYesNo(getExcelValue(row, 'PF Applicable'), !!existingConfig.providentFund);
                    const esiCheck = parseYesNo(getExcelValue(row, 'ESI Applicable'), !!existingConfig.esi);
                    const npsCheck = parseYesNo(getExcelValue(row, 'NPS Applicable'), !!existingConfig.nps);
                    const pfNo = String(getExcelValue(row, 'PF Number') || '').trim() || (eraseEmptyCells ? null : existingConfig.pf_no || null);
                    const uanNo = String(getExcelValue(row, 'UAN Number') || '').trim() || (eraseEmptyCells ? null : existingEmp.uan_no || null);
                    const esiNo = String(getExcelValue(row, 'ESI Number') || '').trim() || (eraseEmptyCells ? null : existingConfig.esi_no || null);
                    const pranNo = String(getExcelValue(row, 'PRAN Number') || '').trim() || (eraseEmptyCells ? null : existingConfig.pran_no || null);
                    const payMode = String(getExcelValue(row, 'Salary Pay Mode') || '').trim() || existingEmp.salary_pay_mode || 'Online Transfer';
                    const bankAcc = String(getExcelValue(row, 'Account Number') || '').trim() || (eraseEmptyCells ? '' : existingEmp.bank_account_no || '');
                    const bankIfsc = String(getExcelValue(row, 'IFSC Code') || '').trim() || (eraseEmptyCells ? '' : existingEmp.bank_ifsc || '');
                    const bankName = String(getExcelValue(row, 'Bank Name') || '').trim() || (eraseEmptyCells ? '' : existingEmp.bank_name || '');
                    const bankBranch = String(getExcelValue(row, 'Branch') || '').trim() || (eraseEmptyCells ? '' : existingEmp.bank_branch || '');
                    const appMonth = String(getExcelValue(row, 'Appraisal Month') || '').trim() || existingConfig.appraisal_month || '';

                    employeesToUpsert.push({
                        ...existingEmp,
                        pan_no: panVal || (eraseEmptyCells ? null : existingEmp.pan_no),
                        aadhaar_no: aadhaarVal || (eraseEmptyCells ? null : existingEmp.aadhaar_no),
                        uan_no: uanNo,
                        tax_regime: regimeRaw ? mapRegime(regimeRaw) : existingEmp.tax_regime,
                        salary_pay_mode: payMode,
                        bank_account_no: bankAcc,
                        bank_ifsc: bankIfsc,
                        bank_name: bankName,
                        bank_branch: bankBranch,
                        last_updated_by: 'Excel Import'
                    });

                    configsToUpsert.push({
                        config_key: `emp_statutory:${employeeId}`,
                        config_value: {
                            ...existingConfig,
                            providentFund: pfCheck,
                            esi: esiCheck,
                            nps: npsCheck,
                            pf_no: pfNo,
                            esi_no: esiNo,
                            pran_no: pranNo,
                            appraisal_month: appMonth,
                        },
                        updated_at: new Date().toISOString()
                    });
                } else if (importOption === 'update' || importOption === 'emergency') {
                    // Import & Auto-calculate OR Manually Import Salary Details
                    const rawStruct = String(getExcelValue(row, 'Salary Structure') || '').trim();
                    const matchedStructureId = rawStruct ? structuresMap.get(rawStruct.toLowerCase()) : existingEmp?.salary_structure_id || null;
                    if (rawStruct && !matchedStructureId) {
                        errors.push(`Salary Structure '${rawStruct}' not found`);
                    }
                    const rawEff = getExcelValue(row, 'Effective From');
                    let effectiveDateStr = existingEmp?.effective_date || new Date().toISOString().substring(0, 10);
                    if (rawEff) {
                        const d = new Date(rawEff);
                        if (!isNaN(d.getTime())) effectiveDateStr = d.toISOString().substring(0, 10);
                        else errors.push("Invalid 'Effective From' date format");
                    }
                    const rawCtc = cleanNumber(getExcelValue(row, 'Annual CTC', 'Annual CTC (₹)'));
                    if (rawCtc <= 0) errors.push("Invalid 'Annual CTC'");

                    if (errors.length > 0) {
                        failures.push({ ...row, "Error Reason": errors.join('; ') });
                        return;
                    }

                    const pfCheck = parseYesNo(getExcelValue(row, 'PF Applicable'), !!existingConfig.providentFund);
                    const esiCheck = parseYesNo(getExcelValue(row, 'ESI Applicable'), !!existingConfig.esi);
                    const gratuityCheck = parseYesNo(getExcelValue(row, 'Gratuity Applicable'), !!existingConfig.gratuity);
                    const npsCheck = parseYesNo(getExcelValue(row, 'NPS Applicable'), !!existingConfig.nps);
                    const vpfCheck = parseYesNo(getExcelValue(row, 'VPF Applicable'), !!existingConfig.vpf);

                    const componentOverrides: Record<string, number> = { ...(existingConfig.componentOverrides || {}) };
                    if (importOption === 'emergency') {
                        const compMappings: [string, string][] = [
                            ['Basic Salary (Monthly)', 'Basic'],
                            ['Conveyance Allowance (Monthly)', 'Conveyance Allowance'],
                            ['Medical Allowance (Monthly)', 'Medical Allowance'],
                            ['House Rent Allowance (Monthly)', 'HRA'],
                            ['Professional Allowance (Monthly)', 'Professional Allowance'],
                            ['Statutory Bonus (Monthly)', 'Statutory Bonus'],
                        ];
                        compMappings.forEach(([colName, compKey]) => {
                            const val = cleanNumber(getExcelValue(row, colName));
                            if (val > 0) componentOverrides[compKey] = val * 12;
                        });
                    }

                    employeesToUpsert.push({
                        ...(existingEmp || {
                            id: employeeId,
                            eid: rawEid,
                            name: String(getExcelValue(row, 'Employee Name') || rawEid).trim(),
                            department: 'Engineering',
                            designation: 'Software Engineer',
                            business_unit: String(getExcelValue(row, 'Business Unit') || 'CollabCRM').trim(),
                            join_date: effectiveDateStr,
                        }),
                        ctc: String(rawCtc),
                        annual_gross: String(rawCtc),
                        salary_structure_id: matchedStructureId,
                        effective_date: effectiveDateStr,
                        last_updated_by: 'Excel Import'
                    });

                    configsToUpsert.push({
                        config_key: `emp_statutory:${employeeId}`,
                        config_value: {
                            ...existingConfig,
                            providentFund: pfCheck,
                            esi: esiCheck,
                            gratuity: gratuityCheck,
                            nps: npsCheck,
                            vpf: vpfCheck,
                            npsAmount: String(cleanNumber(getExcelValue(row, 'NPS Fixed Amount (Monthly)')) || existingConfig.npsAmount || ''),
                            npsPercentage: String(cleanNumber(getExcelValue(row, 'NPS Percentage')) || existingConfig.npsPercentage || ''),
                            vpfAmount: String(cleanNumber(getExcelValue(row, 'VPF Fixed Amount (Monthly)')) || existingConfig.vpfAmount || ''),
                            vpfPercentage: String(cleanNumber(getExcelValue(row, 'VPF Percentage')) || existingConfig.vpfPercentage || ''),
                            componentOverrides,
                        },
                        updated_at: new Date().toISOString()
                    });
                } else {
                    // Full 53-column fallback
                    const rawName = String(getExcelValue(row, 'Employee Name') || '').trim();
                    const rawBu = String(getExcelValue(row, 'Business Unit') || '').trim();
                    const rawStructureName = String(getExcelValue(row, 'Salary Structure') || '').trim();
                    const ctcVal = cleanNumber(getExcelValue(row, 'Annual CTC (₹)', 'Annual CTC'));
                    const rawEffectiveFrom = getExcelValue(row, 'Effective From');
                    const matchedStructureId = rawStructureName ? structuresMap.get(rawStructureName.toLowerCase()) : null;
                    if (!rawName) errors.push("Missing 'Employee Name'");
                    if (!ctcVal) errors.push("Invalid 'Annual CTC'");
                    if (rawStructureName && !matchedStructureId) errors.push(`Salary Structure '${rawStructureName}' not found`);

                    if (errors.length > 0) {
                        failures.push({ ...row, "Error Reason": errors.join('; ') });
                        return;
                    }

                    const effDate = formatDate(rawEffectiveFrom);
                    employeesToUpsert.push({
                        id: employeeId,
                        eid: rawEid,
                        name: rawName,
                        department: existingEmp?.department || 'Engineering',
                        designation: existingEmp?.designation || 'Software Engineer',
                        join_date: existingEmp?.join_date || effDate,
                        location: existingEmp?.location || 'Bangalore',
                        ctc: String(ctcVal),
                        annual_gross: String(cleanNumber(getExcelValue(row, 'Total Gross (Annual)')) || ctcVal),
                        tax_regime: mapRegime(getExcelValue(row, 'Tax Regime')),
                        salary_structure_id: matchedStructureId,
                        effective_date: effDate,
                        salary_pay_mode: String(getExcelValue(row, 'Salary Pay Mode') || 'Online Transfer').trim(),
                        bank_account_no: String(getExcelValue(row, 'Account Number') || '').trim(),
                        bank_ifsc: String(getExcelValue(row, 'IFSC Code') || '').trim(),
                        bank_name: String(getExcelValue(row, 'Bank Name') || '').trim(),
                        bank_branch: String(getExcelValue(row, 'Branch') || '').trim(),
                        pan_no: String(getExcelValue(row, 'PAN Number') || '').trim() || null,
                        aadhaar_no: String(getExcelValue(row, 'Aadhaar Number') || '').trim() || null,
                        uan_no: String(getExcelValue(row, 'UAN Number') || '').trim() || null,
                        business_unit: rawBu || existingEmp?.business_unit || 'CollabCRM'
                    });

                    configsToUpsert.push({
                        config_key: `emp_statutory:${employeeId}`,
                        config_value: {
                            ...existingConfig,
                            providentFund: parseYesNo(getExcelValue(row, 'PF Applicable'), false),
                            esi: parseYesNo(getExcelValue(row, 'ESI Applicable'), false),
                            gratuity: parseYesNo(getExcelValue(row, 'Gratuity Applicable'), false),
                            nps: parseYesNo(getExcelValue(row, 'NPS Applicable'), false),
                            vpf: parseYesNo(getExcelValue(row, 'VPF Applicable'), false),
                            pf_no: String(getExcelValue(row, 'PF Number') || '').trim() || null,
                            esi_no: String(getExcelValue(row, 'ESI Number') || '').trim() || null,
                            pran_no: String(getExcelValue(row, 'PRAN Number') || '').trim() || null,
                            appraisal_month: String(getExcelValue(row, 'Appraisal Month') || '').trim() || null,
                        },
                        updated_at: new Date().toISOString()
                    });
                }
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
            setStep(2);
        } catch (err: any) {
            console.error('Import process failed:', err);
            alert(`Error importing records: ${err.message || err}`);
        } finally {
            setIsSaving(false);
        }
    };

    const showResultsStep = step === 2 || isSaving;

    const optionHeaderTitle =
        importOption === 'new'
            ? 'Employees Compensation - Update Statutory Details'
            : importOption === 'update'
            ? 'Employees Compensation - Import & Auto-calculate Salary Details'
            : 'Employees Compensation - Manually Import Salary Details';

    const importCtaLabel =
        importOption === 'new'
            ? 'Import Statutory Details'
            : importOption === 'update'
            ? 'Import & Auto-calculate Salary'
            : 'Import Salary Details';

    return (
        <div className="fixed inset-0 top-[52px] 2xl:top-[60px] z-[90] bg-white border-t-2 border-[#444CE7] flex flex-col animate-in fade-in duration-150 overflow-hidden">
            {/* Header */}
            <div className="px-7 py-4 border-b border-[#EAECF0] bg-white flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 bg-[#444CE7] rounded-lg flex items-center justify-center text-white shrink-0">
                        <FileText size={20} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="text-[17px] font-semibold text-[#101828]">
                                Import <span className="text-[#444CE7]">{optionHeaderTitle}</span>
                            </h3>
                            <span className="text-[12px] font-medium text-[#3538CD] bg-[#EEF4FF] px-2.5 py-0.5 rounded-full">
                                Step {showResultsStep ? '2' : '1'} of 2
                            </span>
                        </div>
                        <p className="text-[12.5px] text-[#667085] mt-0.5">
                            {showResultsStep
                                ? 'Review the results of your import and download any failed records.'
                                : 'Select your import method and upload a spreadsheet to get started.'}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 hover:bg-[#F9FAFB] rounded-lg text-[#667085] hover:text-[#101828] transition-colors border border-[#EAECF0] flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label="Close Import Wizard"
                >
                    <X size={16} />
                </button>
            </div>

            {/* 2-Step Horizontal Progress Stepper */}
            <div className="border-b border-[#EAECF0] py-4 bg-white select-none shrink-0">
                <div className="max-w-[1160px] mx-auto px-12 relative flex items-center justify-between">
                    <div className="absolute left-16 right-16 top-3 h-[2px] bg-[#EAECF0]">
                        <div
                            className="h-full bg-[#444CE7] transition-all duration-300"
                            style={{ width: showResultsStep ? '100%' : '0%' }}
                        />
                    </div>

                    {/* Step 1: Upload File */}
                    <div className="flex flex-col items-center relative z-10">
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white transition-all ${
                            'border-[#444CE7] text-[#444CE7]'
                        }`}>
                            {showResultsStep ? (
                                <Check size={12} strokeWidth={3} className="text-[#444CE7]" />
                            ) : (
                                <div className="w-2 h-2 bg-[#444CE7] rounded-full" />
                            )}
                        </div>
                        <span className="text-[12px] mt-1.5 font-medium text-[#3538CD]">Upload File</span>
                    </div>

                    {/* Step 2: Import Results */}
                    <div className="flex flex-col items-center relative z-10">
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white transition-all ${
                            showResultsStep ? 'border-[#444CE7] text-[#444CE7]' : 'border-[#D0D5DD] text-[#98A2B3]'
                        }`}>
                            {showResultsStep ? (
                                <div className="w-2 h-2 bg-[#444CE7] rounded-full" />
                            ) : (
                                <div className="w-2 h-2 bg-[#D0D5DD] rounded-full" />
                            )}
                        </div>
                        <span className={`text-[12px] mt-1.5 font-medium ${showResultsStep ? 'text-[#3538CD]' : 'text-[#98A2B3]'}`}>
                            Import Results
                        </span>
                    </div>
                </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-8 lg:px-12 py-8 bg-white">
                {isSaving ? (
                    <div className="flex flex-col items-center justify-center h-full min-h-[320px] animate-in fade-in duration-200 space-y-4">
                        <div className="relative w-14 h-14 flex items-center justify-center rounded-full bg-[#EEF4FF]">
                            <div className="absolute inset-0 rounded-full border-[2.5px] border-[#C7D7FE]" />
                            <div className="absolute inset-0 rounded-full border-[2.5px] border-t-[#444CE7] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                            <UploadCloud size={18} className="text-[#444CE7]" />
                        </div>
                        <div className="text-center space-y-1">
                            <h4 className="text-[14.5px] font-semibold text-[#101828]">Processing your import...</h4>
                            <p className="text-[12.5px] text-[#667085]">
                                This may take a moment. You can close this window; the import will continue in the background.
                            </p>
                        </div>
                        <div className="flex gap-1.5 justify-center pt-1">
                            <div className="w-1.5 h-1.5 bg-[#444CE7] rounded-full animate-bounce [animation-delay:-0.3s]" />
                            <div className="w-1.5 h-1.5 bg-[#8098F9] rounded-full animate-bounce [animation-delay:-0.15s]" />
                            <div className="w-1.5 h-1.5 bg-[#C7D7FE] rounded-full animate-bounce" />
                        </div>
                    </div>
                ) : !showResultsStep ? (
                    <div className="max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left Side */}
                        <div className="lg:col-span-6 space-y-4">
                            <div>
                                <h4 className="text-[12.5px] font-medium text-[#475467] mb-2">Import Method</h4>
                                <div
                                    onClick={() => setImportMethod('sample')}
                                    className="border border-[#444CE7] rounded-xl px-4 py-3.5 bg-white flex justify-between items-center cursor-pointer"
                                >
                                    <div>
                                        <h5 className="text-[13.5px] font-semibold text-[#444CE7]">Use the sample template</h5>
                                        <p className="text-[12px] text-[#667085] mt-0.5">
                                            Download our pre-formatted file, fill it in, and upload.
                                        </p>
                                    </div>
                                    <div className="w-5 h-5 rounded-full border border-[#444CE7] flex items-center justify-center text-[#444CE7] shrink-0">
                                        <Check size={12} strokeWidth={2.5} />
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
                                className={`border border-dashed rounded-xl p-10 flex flex-col items-center justify-center text-center min-h-[250px] transition-all ${
                                    file ? 'border-[#17B26A] bg-[#ECFDF3]/20 gap-3' : 'border-[#D0D5DD] bg-[#F9FAFB]/70 gap-3 hover:bg-[#F9FAFB]'
                                }`}
                            >
                                {file ? (
                                    <div className="flex flex-col items-center gap-3 w-full">
                                        <div className="w-12 h-12 bg-[#ECFDF3] rounded-xl flex items-center justify-center text-[#17B26A] border border-[#ABEFC6]">
                                            <FileSpreadsheet size={22} />
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <CheckCircle size={15} className="text-[#17B26A]" />
                                            <span className="text-[13.5px] font-semibold text-[#101828] truncate max-w-[280px]">
                                                {file.name}
                                            </span>
                                        </div>
                                        <p className="text-[12px] text-[#667085]">
                                            {(file.size / 1024).toFixed(1)} KB · Ready to import
                                        </p>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setFile(null);
                                                setParsedData([]);
                                                if (fileInputRef.current) fileInputRef.current.value = '';
                                            }}
                                            className="px-3.5 py-1.5 border border-[#FECDCA] bg-[#FEF3F2] hover:bg-[#FEE4E2] text-[#B42318] rounded-lg text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <Trash2 size={13} /> Remove file
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="w-10 h-10 bg-[#EEF4FF] rounded-lg flex items-center justify-center text-[#444CE7]">
                                            <UploadCloud size={20} />
                                        </div>
                                        <div>
                                            <p className="text-[13.5px] font-semibold text-[#101828]">Drag &amp; drop your file here</p>
                                            <p className="text-[12px] text-[#667085] mt-1">
                                                or click the button below to browse from your computer
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleUploadClick}
                                            className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg font-medium text-[13px] transition-colors cursor-pointer mt-1"
                                        >
                                            Browse Files
                                        </button>
                                        <p className="text-[12px] text-[#B54708] mt-2">
                                            Max file size: 10 MB. Accepted formats: .xlsx and .xls.
                                        </p>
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

                            {/* Override Checkbox */}
                            <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={eraseEmptyCells}
                                    onChange={(e) => setEraseEmptyCells(e.target.checked)}
                                    className="rounded border-[#D0D5DD] accent-[#444CE7] w-4 h-4 cursor-pointer"
                                />
                                <span className="text-[13px] font-medium text-[#101828]">
                                    Override the existing data.
                                </span>
                            </label>
                        </div>

                        {/* Right Side */}
                        <div className="lg:col-span-6 space-y-4">
                            {/* Sample Template Card */}
                            <div className="border border-[#EAECF0] rounded-xl p-4 bg-white space-y-3.5">
                                <div className="flex items-center gap-3.5">
                                    <div className="w-10 h-10 bg-[#444CE7] rounded-lg flex items-center justify-center text-white shrink-0">
                                        <FileSpreadsheet size={18} />
                                    </div>
                                    <div>
                                        <h5 className="text-[13.5px] font-semibold text-[#101828]">Sample Template</h5>
                                        <p className="text-[12px] text-[#667085]">Pre-formatted Excel file</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleDownloadSample}
                                    className="w-full py-2 px-4 bg-white hover:bg-[#F9FAFB] text-[#344054] border border-[#D0D5DD] rounded-lg text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                >
                                    <Download size={14} /> Download Template
                                </button>
                            </div>

                            {/* Instructions Card */}
                            <div className="border border-[#EAECF0] rounded-xl p-5 bg-white space-y-3">
                                <h4 className="text-[14px] font-semibold text-[#101828]">Instructions</h4>
                                <ul className="space-y-2.5 text-[12.5px] text-[#475467]">
                                    <li className="flex items-start gap-2.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-1.5" />
                                        <span>Do not change the column names provided in the sample Excel template.</span>
                                    </li>
                                    <li className="flex items-start gap-2.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-1.5" />
                                        <span>
                                            Columns indicated in <span className="text-[#F04438] font-medium">red color</span> are mandatory fields.
                                        </span>
                                    </li>
                                    <li className="flex items-start gap-2.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-1.5" />
                                        <span>Existing employee details can be updated through this import.</span>
                                    </li>
                                    <li className="flex items-start gap-2.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#444CE7] shrink-0 mt-1.5" />
                                        <span>Once the import is complete, verify that the data has been accurately imported. Cross-check a few records to ensure consistency.</span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="max-w-[1160px] mx-auto space-y-5 animate-in fade-in duration-200">
                        {failureCount > 0 ? (
                            <div className="w-full bg-[#FFFAEB] border border-[#FEDF89] rounded-xl p-4 flex items-center gap-3">
                                <Info size={18} className="text-[#B54708] shrink-0" />
                                <div className="text-[13.5px] font-medium text-[#B54708]">
                                    Some records failed to import. Please review and correct them.
                                </div>
                            </div>
                        ) : (
                            <div className="w-full bg-[#ECFDF3] border border-[#ABEFC6] rounded-xl p-4 flex items-center gap-3">
                                <CheckCircle size={18} className="text-[#067647] shrink-0" />
                                <div className="text-[13.5px] font-medium text-[#067647]">
                                    All records imported successfully!
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="border border-[#EAECF0] bg-white rounded-xl p-5 flex items-center gap-4">
                                <div className="w-12 h-12 bg-[#ECFDF3] rounded-full flex items-center justify-center text-[#17B26A] border border-[#ABEFC6] shrink-0">
                                    <Check size={22} strokeWidth={2.5} />
                                </div>
                                <div className="text-[14px] font-semibold text-[#101828]">
                                    {successCount} record(s) imported successfully.
                                </div>
                            </div>

                            <div className="border border-[#EAECF0] bg-white rounded-xl p-5 flex flex-col justify-center gap-3">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-[#FEF3F2] rounded-full flex items-center justify-center text-[#F04438] border border-[#FECDCA] shrink-0">
                                        <X size={22} strokeWidth={2.5} />
                                    </div>
                                    <div className="text-[14px] font-semibold text-[#101828]">
                                        {failureCount} record(s) failed to import.
                                    </div>
                                </div>
                                {failureCount > 0 && (
                                    <div>
                                        <button
                                            type="button"
                                            onClick={handleDownloadFailedRecords}
                                            className="px-3.5 py-2 border border-[#D0D5DD] hover:bg-[#F9FAFB] text-[#344054] font-medium rounded-lg text-[12.5px] flex items-center gap-2 cursor-pointer"
                                        >
                                            <Download size={14} /> Download Failed Records
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="px-7 py-3.5 border-t border-[#EAECF0] bg-[#F9FAFB] flex justify-end items-center gap-3 shrink-0">
                {!showResultsStep ? (
                    <button
                        type="button"
                        onClick={handleImport}
                        disabled={!file}
                        className={`px-5 py-2 rounded-lg font-medium text-[13px] transition-colors ${
                            file
                                ? 'bg-[#444CE7] hover:bg-[#3538CD] text-white cursor-pointer'
                                : 'bg-[#C7D7FE] text-white cursor-not-allowed'
                        }`}
                    >
                        {importCtaLabel}
                    </button>
                ) : (
                    <button
                        type="button"
                        disabled={isSaving}
                        onClick={onClose}
                        className={`px-5 py-2 rounded-lg font-medium text-[13px] transition-colors ${
                            isSaving
                                ? 'bg-[#C7D7FE] text-white cursor-not-allowed'
                                : 'bg-[#444CE7] hover:bg-[#3538CD] text-white cursor-pointer'
                        }`}
                    >
                        Done
                    </button>
                )}
            </div>
        </div>
    );
};

export default EmployeeList;
