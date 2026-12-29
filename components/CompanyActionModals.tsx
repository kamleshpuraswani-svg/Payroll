
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
   X,
   Building,
   Users,
   CreditCard,
   Calendar,
   Check,
   AlertTriangle,
   Download,
   FileText,
   Activity,
   Save,
   Database,
   Shield,
   FileSpreadsheet,
   Briefcase,
   MapPin,
   ChevronRight,
   Filter,
   ArrowRight,
   ChevronLeft,
   ChevronDown,
   Lock,
   Info,
   AlertCircle,
   Printer,
   CheckCircle,
   Edit,
   Settings,
   Clock,
   Undo,
   Hourglass,
   Upload,
   PieChart,
   UserCheck,
   FileSignature,
   ShieldCheck,
   Plus,
   Mail,
   Smartphone,
   Award,
   Search,
   MoreHorizontal,
   MinusCircle,
   Play,
   DollarSign,
   Edit2,
   PauseCircle,
   PlayCircle,
   Eye,
   Trash2,
   RefreshCw,
   FileX,
   Maximize2,
   TrendingDown,
   UserMinus
} from 'lucide-react';
import { Company } from '../types';
import { MOCK_EMPLOYEES } from '../constants';
import { supabase } from '../services/supabaseClient';
import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';

const EARNING_COMPONENTS = [
   "Overtime Pay",
   "Performance Bonus",
   "Retention Bonus",
   "Referral Bonus",
   "Leave Encashment",
   "Commission",
   "Shift Allowance",
   "Travel Allowance",
   "Other Earning"
];

const DEDUCTION_COMPONENTS = [
   "Professional Tax",
   "Provident Fund (Employee)",
   "ESI (Employee)",
   "Income Tax (TDS)",
   "Loan Recovery",
   "Advance Recovery",
   "Penalty / Fine",
   "Notice Period Recovery",
   "Other Deduction"
];

// --- View Company Modal ---
export const ViewCompanyModal: React.FC<{ isOpen: boolean; onClose: () => void; company: Company | null }> = ({ isOpen, onClose, company }) => {
   if (!isOpen || !company) return null;

   return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
         <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
               <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 font-bold text-lg shadow-sm">
                     {company.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                     <h2 className="text-lg font-bold text-slate-800">{company.name}</h2>
                     <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="bg-slate-200 px-1.5 py-0.5 rounded text-slate-600 font-mono">{company.id}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><MapPin size={10} /> {company.location}</span>
                     </div>
                  </div>
               </div>
               <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${company.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                     {company.status}
                  </span>
                  <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
                     <X size={20} />
                  </button>
               </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
               <div className="grid grid-cols-3 gap-6 mb-8">
                  <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100">
                     <p className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">Total Workforce</p>
                     <p className="text-2xl font-bold text-indigo-900">{company.employees.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
                     <p className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-1">Current Plan</p>
                     <p className="text-2xl font-bold text-purple-900">{company.plan}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                     <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">Last Payroll</p>
                     <p className="text-2xl font-bold text-emerald-900">{company.last_payroll_run}</p>
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-8">
                  <div>
                     <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Activity size={18} className="text-slate-400" /> Recent Activity
                     </h3>
                     <div className="space-y-4">
                        <div className="flex gap-3">
                           <div className="w-2 h-2 mt-2 rounded-full bg-slate-300"></div>
                           <div>
                              <p className="text-sm font-medium text-slate-700">Payroll for Nov 2025 processed</p>
                              <p className="text-xs text-slate-400">2 days ago by System</p>
                           </div>
                        </div>
                        <div className="flex gap-3">
                           <div className="w-2 h-2 mt-2 rounded-full bg-slate-300"></div>
                           <div>
                              <p className="text-sm font-medium text-slate-700">Added 5 new employees</p>
                              <p className="text-xs text-slate-400">5 days ago by HR Manager</p>
                           </div>
                        </div>
                     </div>
                  </div>

                  <div>
                     <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Shield size={18} className="text-slate-400" /> Compliance Status
                     </h3>
                     <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 border border-slate-100 rounded-lg">
                           <span className="text-sm text-slate-600">PF Filing</span>
                           <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">Up to Date</span>
                        </div>
                        <div className="flex justify-between items-center p-3 border border-slate-100 rounded-lg">
                           <span className="text-sm text-slate-600">TDS Remittance</span>
                           <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded">Due in 2 days</span>
                        </div>
                     </div>
                  </div>
               </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
               <button className="px-4 py-2 border border-slate-200 bg-white text-slate-600 font-medium text-sm rounded-lg hover:bg-slate-50">View Full History</button>
               <button className="px-4 py-2 bg-indigo-600 text-white font-medium text-sm rounded-lg hover:bg-indigo-700">Manage Company</button>
            </div>
         </div>
      </div>
   );
};

// --- Payroll Alerts Modal ---
export const PayrollAlertsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
   if (!isOpen) return null;

   const alerts = [
      { id: 1, severity: 'High', title: 'Compliance Issue', message: 'Basic salary is less than 50% of CTC for 3 employees (Neha Kapoor, +2 others).', action: 'Adjust Structure' },
      { id: 2, severity: 'Medium', title: 'Data Missing', message: 'Bank account details missing for new joinee: Rahul Sharma.', action: 'Update Profile' },
      { id: 3, severity: 'Low', title: 'Policy Check', message: 'LTA claim exceeds eligibility for Priya Sharma.', action: 'Review Claim' },
   ];

   const handleActionClick = (actionName: string) => {
      // In a real app, this would navigate or open the specific module
      alert(`Action Triggered: ${actionName}`);
   };

   return (
      <div
         className="fixed inset-0 z-[150] flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300"
         onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
         }}
      >
         <div className="bg-white w-full max-w-lg h-full shadow-2xl animate-in slide-in-from-right duration-500 overflow-hidden flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-white shrink-0">
               <div className="flex items-center gap-2">
                  <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl shadow-sm"><AlertCircle size={20} /></div>
                  <div>
                     <h3 className="font-bold text-slate-800 text-lg">Critical Payroll Issues</h3>
                     <p className="text-xs text-slate-500 font-medium">Review and resolve alerts before processing</p>
                  </div>
               </div>
               <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={20} />
               </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
               {alerts.map(alert => (
                  <div key={alert.id} className="p-5 border border-slate-200 rounded-2xl hover:border-slate-300 transition-all bg-white shadow-sm group">
                     <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                           <span className={`w-2.5 h-2.5 rounded-full ${alert.severity === 'High' ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]' :
                                 alert.severity === 'Medium' ? 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.4)]' :
                                    'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]'
                              }`}></span>
                           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{alert.title}</span>
                        </div>
                     </div>
                     <p className="text-sm font-medium text-slate-600 mb-5 leading-relaxed">{alert.message}</p>
                     <div className="flex justify-end gap-3 border-t border-slate-50 pt-4">
                        <button className="px-4 py-2 text-slate-400 text-xs font-bold hover:text-slate-600 transition-colors uppercase tracking-widest">Ignore</button>
                        <button
                           onClick={() => handleActionClick(alert.action)}
                           className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all flex items-center gap-1.5 transform group-hover:-translate-y-0.5 active:scale-95"
                        >
                           {alert.action} <ArrowRight size={14} />
                        </button>
                     </div>
                  </div>
               ))}

               {/* Empty State visual helper */}
               {alerts.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                     <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-300 mb-4">
                        <Check size={32} />
                     </div>
                     <p className="text-slate-500 font-bold">No critical issues found</p>
                     <p className="text-xs text-slate-400 mt-1">All compliance checks have passed</p>
                  </div>
               )}
            </div>

            <div className="p-6 border-t border-slate-100 bg-white shrink-0">
               <button
                  onClick={onClose}
                  className="w-full py-3.5 bg-slate-900 text-white text-sm font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 flex items-center justify-center gap-2 group"
               >
                  Close <X size={16} className="text-slate-500 group-hover:rotate-90 transition-transform" />
               </button>
            </div>
         </div>
      </div>
   );
};

// --- Payroll On-hold Panel ---
export const PayrollOnHoldPanel: React.FC<{ isOpen: boolean; onClose: () => void; userRole?: string }> = ({ isOpen, onClose, userRole }) => {
   if (!isOpen) return null;

   const onHoldEmployees = [
      {
         id: 'TF00945',
         name: 'Sameer Sheikh',
         dept: 'Operations',
         designation: 'Operations Lead',
         status: 'On Hold',
         lwd: '2026-03-31',
         reason: 'Full & Final Settlement Pending',
         holdSince: 'March 2026',
         holdAmount: 85000
      },
      {
         id: 'AC04122',
         name: 'Rishabh Pant',
         dept: 'Sales',
         designation: 'Account Manager',
         status: 'On Hold',
         lwd: '-',
         reason: 'Bank Verification Needed',
         holdSince: 'April 2026',
         holdAmount: 62000
      },
      {
         id: 'SU00344',
         name: 'Ishaan Kishan',
         dept: 'Product',
         designation: 'UX Designer',
         status: 'On Hold',
         lwd: '2026-04-10',
         reason: 'Resignation - LWD Adjustment',
         holdSince: 'April 2026',
         holdAmount: 74500
      },
   ];

   return (
      <div
         className="fixed inset-0 z-[200] flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300"
         onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
         }}
      >
         <div className="bg-white w-full max-w-6xl h-full shadow-2xl animate-in slide-in-from-right duration-500 overflow-hidden flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-white shrink-0">
               <div className="flex items-center gap-2">
                  <div className="p-2.5 bg-slate-50 text-slate-600 rounded-xl shadow-sm"><PauseCircle size={20} /></div>
                  <div>
                     <h3 className="font-bold text-slate-800 text-lg">Payroll On-hold</h3>
                     <p className="text-xs text-slate-500 font-medium">Manage employees whose disbursements are paused</p>
                  </div>
               </div>
               <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={20} />
               </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
               {onHoldEmployees.length > 0 ? (
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
                     <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest sticky top-0 z-10">
                           <tr>
                              <th className="px-4 py-3.5">Employee Name</th>
                              <th className="px-4 py-3.5">Employee Code</th>
                              <th className="px-4 py-3.5">Department</th>
                              <th className="px-4 py-3.5">Designation</th>
                              <th className="px-4 py-3.5">Last Working Day</th>
                              <th className="px-4 py-3.5">{userRole === 'HR_MANAGER' ? 'Hold Month' : 'Hold Since'}</th>
                              <th className="px-4 py-3.5 text-right">Hold Amount</th>
                              <th className="px-4 py-3.5">Hold Reason</th>
                              <th className="px-4 py-3.5 text-center">Status</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                           {onHoldEmployees.map(emp => (
                              <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                                 <td className="px-4 py-4">
                                    <div className="flex items-center gap-3">
                                       <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-xs shrink-0 border border-indigo-100">
                                          {emp.name.split(' ').map(n => n[0]).join('')}
                                       </div>
                                       <span className="font-bold text-slate-800 text-sm whitespace-nowrap">{emp.name}</span>
                                    </div>
                                 </td>
                                 <td className="px-4 py-4 text-xs font-mono font-bold text-slate-500 whitespace-nowrap">
                                    {emp.id}
                                 </td>
                                 <td className="px-4 py-4 text-xs font-bold text-slate-700 whitespace-nowrap">
                                    {emp.dept}
                                 </td>
                                 <td className="px-4 py-4 text-xs font-medium text-slate-600 whitespace-nowrap">
                                    {emp.designation}
                                 </td>
                                 <td className="px-4 py-4 text-xs font-bold text-slate-600 whitespace-nowrap">
                                    {emp.lwd}
                                 </td>
                                 <td className="px-4 py-4 text-xs font-bold text-slate-600 whitespace-nowrap">
                                    {emp.holdSince}
                                 </td>
                                 <td className="px-4 py-4 text-xs font-black text-emerald-700 text-right whitespace-nowrap">
                                    ₹{emp.holdAmount.toLocaleString('en-IN')}
                                 </td>
                                 <td className="px-4 py-4">
                                    <div className="inline-block px-2.5 py-1 bg-rose-50 border border-rose-100/80 rounded-lg text-xs font-bold text-rose-700">
                                       {emp.reason}
                                    </div>
                                 </td>
                                 <td className="px-4 py-4 text-center whitespace-nowrap">
                                    <span className="inline-flex items-center px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200/60 rounded-full text-[10px] font-black uppercase tracking-wider shadow-xs">
                                       {emp.status}
                                    </span>
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                     <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-300 mb-4">
                        <Check size={32} />
                     </div>
                     <p className="text-slate-500 font-bold">No employees on hold</p>
                     <p className="text-xs text-slate-400 mt-1">All processed payrolls are active</p>
                  </div>
               )}
            </div>

            <div className="p-4 px-6 border-t border-slate-100 bg-white shrink-0 flex justify-end">
                <button
                   onClick={onClose}
                   className={`px-6 py-2.5 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-2 group ${
                      userRole === 'HR_MANAGER'
                         ? 'bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-100'
                         : 'bg-slate-900 hover:bg-slate-800 shadow-md shadow-slate-200'
                   }`}
                >
                   Close <X size={15} className="text-white/80 group-hover:rotate-90 transition-transform" />
                </button>
             </div>
         </div>
      </div>
   );
};

// --- MultiSelect Component ---
// --- Employment status (Intern / Probation / Confirmed) used by the Run Payroll Step 1 filter ---
const EMPLOYMENT_STATUSES = ['Intern', 'Probation', 'Confirmed'];
// Demo fallback for employees that don't carry an employment status yet (no such column in the DB today)
const DEMO_EMPLOYMENT_STATUS_CYCLE = ['Confirmed', 'Confirmed', 'Probation', 'Confirmed', 'Intern', 'Confirmed', 'Probation'];
const normalizeEmploymentStatus = (value: any): string => {
   const v = String(value || '').trim().toLowerCase();
   return EMPLOYMENT_STATUSES.find(s => s.toLowerCase() === v) || '';
};
const withEmploymentStatus = (list: any[]) =>
   list.map((e, i) => ({
      ...e,
      employment_status: normalizeEmploymentStatus(e.employment_status) || DEMO_EMPLOYMENT_STATUS_CYCLE[i % DEMO_EMPLOYMENT_STATUS_CYCLE.length],
   }));
// Run Payroll Step 1: rows from a Manual Import (Excel) file, shaped like payroll employees
const mapManualImportRows = (rows: any[]) =>
   rows.map((item, idx) => ({
      id: `manual-${idx}`,
      employee_id: String(item['Employee ID'] || item['Employee Code'] || `MAN${String(idx + 1).padStart(3, '0')}`),
      first_name: String(item['Employee Name'] || 'Employee').split(' ')[0],
      last_name: String(item['Employee Name'] || '').split(' ').slice(1).join(' ') || String(idx + 1),
      department: String(item['Department'] || item['Business Unit'] || ''),
      designation: String(item['Designation'] || ''),
      business_unit: String(item['Business Unit'] || ''),
      payrollStatus: 'Eligible',
      holdReason: '',
      holdMonth: '',
      status: 'Active',
      employment_status: normalizeEmploymentStatus(item['Employment Status']),
      avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(String(item['Employee Name'] || idx))}`,
   }));

// Run Payroll Step 1: rows from an imported payroll history file, shaped like payroll employees
const mapImportedPayrollRows = (rows: any[]) =>
   rows.map((item, idx) => ({
      id: `imported-${idx}`,
      employee_id: String(item['Employee Code'] || `IMP${String(idx + 1).padStart(3, '0')}`),
      first_name: String(item['Employee Name'] || 'Employee').split(' ')[0],
      last_name: String(item['Employee Name'] || '').split(' ').slice(1).join(' ') || String(idx + 1),
      department: String(item['Business Unit'] || ''),
      designation: '',
      business_unit: String(item['Business Unit'] || ''),
      payrollStatus: String(item['On Hold?'] || '').toLowerCase() === 'yes' ? 'On Hold' : 'Eligible',
      holdReason: '',
      holdMonth: '',
      status: 'Active',
      employment_status: normalizeEmploymentStatus(item['Employment Status']),
      avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(String(item['Employee Name'] || idx))}`,
   }));

const EMPLOYMENT_STATUS_BADGE: Record<string, string> = {
   Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-100',
   Probation: 'bg-amber-50 text-amber-700 border-amber-100',
   Intern: 'bg-sky-50 text-sky-700 border-sky-100',
};

const MultiSelect: React.FC<{
   label: string;
   options: string[];
   selected: string[];
   onChange: (selected: string[]) => void;
   disabled?: boolean;
}> = ({ label, options, selected, onChange, disabled }) => {
   const [isOpen, setIsOpen] = useState(false);
   const containerRef = useRef<HTMLDivElement>(null);

   useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
         if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
            setIsOpen(false);
         }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
   }, []);

   const toggleOption = (opt: string) => {
      if (selected.includes(opt)) {
         onChange(selected.filter(i => i !== opt));
      } else {
         onChange([...selected, opt]);
      }
   };

   return (
      <div className="flex-1 min-w-[200px]" ref={containerRef}>
         <div className="relative">
            <button
               type="button"
               disabled={disabled}
               onClick={() => setIsOpen(!isOpen)}
               className={`w-full px-3 py-2 border rounded-lg text-sm flex justify-between items-center transition-all focus:outline-none focus:ring-2 focus:ring-sky-500/20 ${disabled ? 'bg-slate-50 border-slate-200 text-slate-400' : 'bg-white border-slate-200 hover:border-sky-300'}`}
            >
               <span className={`truncate pr-4 ${selected.length > 0 ? 'text-slate-800 font-medium' : 'text-slate-400'}`}>
                  {selected.length > 0 ? selected.join(', ') : label}
               </span>
               <ChevronDown size={14} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && !disabled && (
               <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                  <div className="max-h-60 overflow-y-auto p-1 text-sm">
                     {options.map(opt => (
                        <div
                           key={opt}
                           onClick={() => toggleOption(opt)}
                           className={`flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors ${selected.includes(opt) ? 'bg-sky-50 text-sky-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
                        >
                           <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${selected.includes(opt) ? 'bg-sky-600 border-sky-600' : 'bg-white border-slate-300'}`}>
                              {selected.includes(opt) && <Check size={12} className="text-white" />}
                           </div>
                           <span className="truncate">{opt}</span>
                        </div>
                     ))}
                     {options.length === 0 && (
                        <div className="p-3 text-center text-slate-400 text-xs">No options available</div>
                     )}
                  </div>
               </div>
            )}
         </div>
      </div>
   );
};

// --- Mock employees for payroll run (fallback when Supabase is empty) ---
export const MOCK_PAYROLL_EMPLOYEES: any[] = [
   // Mindinventory — 10 employees
   { id: 'mi-1', employee_id: 'MI00101', first_name: 'Priya', last_name: 'Sharma', department: 'Engineering', designation: 'Senior Engineer', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Priya', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'mi-2', employee_id: 'MI00102', first_name: 'Rohan', last_name: 'Verma', department: 'Engineering', designation: 'Backend Developer', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rohan', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'mi-3', employee_id: 'MI00103', first_name: 'Sneha', last_name: 'Patel', department: 'QA', designation: 'QA Lead', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sneha', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'mi-4', employee_id: 'MI00104', first_name: 'Arjun', last_name: 'Mehta', department: 'Product', designation: 'Product Manager', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Arjun', payrollStatus: 'On Hold', holdReason: 'Pending document', holdMonth: 'June 2026' },
   { id: 'mi-4b', employee_id: 'MI00104', first_name: 'Arjun', last_name: 'Mehta', department: 'Product', designation: 'Product Manager', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Arjun', payrollStatus: 'On Hold', holdReason: 'Pending document', holdMonth: 'May 2026' },
   { id: 'mi-5', employee_id: 'MI00105', first_name: 'Kavita', last_name: 'Nair', department: 'Design', designation: 'UI/UX Designer', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Kavita', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'mi-6', employee_id: 'MI00106', first_name: 'Suresh', last_name: 'Kumar', department: 'DevOps', designation: 'DevOps Engineer', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Suresh', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'mi-7', employee_id: 'MI00107', first_name: 'Meera', last_name: 'Joshi', department: 'HR', designation: 'HR Specialist', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Meera', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'mi-8', employee_id: 'MI00108', first_name: 'Vikram', last_name: 'Singh', department: 'Finance', designation: 'Finance Associate', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Vikram', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'mi-9', employee_id: 'MI00109', first_name: 'Ananya', last_name: 'Gupta', department: 'Marketing', designation: 'Marketing Specialist', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ananya', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'mi-10', employee_id: 'MI00110', first_name: 'Rahul', last_name: 'Desai', department: 'Engineering', designation: 'Frontend Developer', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   // 300 Minds — 10 employees
   { id: 'tm-1', employee_id: 'TM00201', first_name: 'Aarav', last_name: 'Shah', department: 'Engineering', designation: 'Full Stack Developer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aarav', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-2', employee_id: 'TM00202', first_name: 'Divya', last_name: 'Reddy', department: 'Sales', designation: 'Account Executive', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Divya', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-3', employee_id: 'TM00203', first_name: 'Nikhil', last_name: 'Bose', department: 'Engineering', designation: 'Mobile Developer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Nikhil', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-4', employee_id: 'TM00204', first_name: 'Pooja', last_name: 'Iyer', department: 'Design', designation: 'Graphic Designer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Pooja', payrollStatus: 'On Hold', holdReason: 'Salary revision pending', holdMonth: 'May 2026' },
   { id: 'tm-5', employee_id: 'TM00205', first_name: 'Karan', last_name: 'Malhotra', department: 'Product', designation: 'Product Analyst', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Karan', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-6', employee_id: 'TM00206', first_name: 'Sonal', last_name: 'Trivedi', department: 'QA', designation: 'Test Engineer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sonal', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-7', employee_id: 'TM00207', first_name: 'Aditya', last_name: 'Kapoor', department: 'DevOps', designation: 'Cloud Engineer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aditya', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'tm-8', employee_id: 'TM00208', first_name: 'Ritu', last_name: 'Saxena', department: 'Finance', designation: 'Accounts Manager', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ritu', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'tm-9', employee_id: 'TM00209', first_name: 'Gaurav', last_name: 'Pandey', department: 'Engineering', designation: 'Systems Architect', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Gaurav', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'tm-10', employee_id: 'TM00210', first_name: 'Ishaan', last_name: 'Chaudhary', department: 'Marketing', designation: 'Content Strategist', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ishaan', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   // CollabCRM — 10 employees
   { id: 'cc-1', employee_id: 'CC00301', first_name: 'Neha', last_name: 'Kapoor', department: 'Sales', designation: 'Sales Manager', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Neha2', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-2', employee_id: 'CC00302', first_name: 'Manish', last_name: 'Agarwal', department: 'Engineering', designation: 'Backend Engineer', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Manish', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-3', employee_id: 'CC00303', first_name: 'Tanvi', last_name: 'Mishra', department: 'HR', designation: 'HR Manager', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Tanvi', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-4', employee_id: 'CC00304', first_name: 'Sahil', last_name: 'Bansal', department: 'Finance', designation: 'CFO', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sahil', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-5', employee_id: 'CC00305', first_name: 'Preeti', last_name: 'Kulkarni', department: 'Design', designation: 'Product Designer', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Preeti', payrollStatus: 'On Hold', holdReason: 'Offer letter revision', holdMonth: 'June 2026' },
   { id: 'cc-6', employee_id: 'CC00306', first_name: 'Rajat', last_name: 'Srivastava', department: 'Engineering', designation: 'Tech Lead', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rajat', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-7', employee_id: 'CC00307', first_name: 'Simran', last_name: 'Oberoi', department: 'Marketing', designation: 'Brand Manager', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Simran', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'cc-8', employee_id: 'CC00308', first_name: 'Harsh', last_name: 'Vardhan', department: 'QA', designation: 'QA Engineer', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Harsh', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'cc-9', employee_id: 'CC00309', first_name: 'Ankita', last_name: 'Bhatt', department: 'Product', designation: 'Product Owner', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ankita', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'cc-10', employee_id: 'CC00310', first_name: 'Deepak', last_name: 'Choudhary', department: 'DevOps', designation: 'SRE', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Deepak', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   // Dots & Boxes — 10 employees
   { id: 'db-1', employee_id: 'DB00401', first_name: 'Varun', last_name: 'Tiwari', department: 'Engineering', designation: 'iOS Developer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Varun', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-2', employee_id: 'DB00402', first_name: 'Nisha', last_name: 'Goyal', department: 'Design', designation: 'UI Designer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Nisha', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-3', employee_id: 'DB00403', first_name: 'Ajay', last_name: 'Rawat', department: 'Sales', designation: 'Business Dev Manager', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ajay', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-4', employee_id: 'DB00404', first_name: 'Shruti', last_name: 'Pathak', department: 'Finance', designation: 'Finance Manager', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Shruti', payrollStatus: 'On Hold', holdReason: 'Bank details update pending', holdMonth: 'April 2026' },
   { id: 'db-5', employee_id: 'DB00405', first_name: 'Yash', last_name: 'Bhardwaj', department: 'Engineering', designation: 'Android Developer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Yash', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-6', employee_id: 'DB00406', first_name: 'Riya', last_name: 'Menon', department: 'Marketing', designation: 'Digital Marketer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Riya', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-7', employee_id: 'DB00407', first_name: 'Tushar', last_name: 'Rane', department: 'QA', designation: 'Automation Engineer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Tushar', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'db-8', employee_id: 'DB00408', first_name: 'Lavanya', last_name: 'Krishnan', department: 'HR', designation: 'Talent Acquisition', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Lavanya', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'db-9', employee_id: 'DB00409', first_name: 'Chirag', last_name: 'Jain', department: 'Product', designation: 'Product Lead', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Chirag', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
   { id: 'db-10', employee_id: 'DB00410', first_name: 'Swati', last_name: 'Doshi', department: 'Engineering', designation: 'React Developer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Swati', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved' },
];

// --- Run Payroll Modal (Full 6-Step Wizard) ---
export const RunPayrollModal: React.FC<{
   isOpen?: boolean;
   onClose: () => void;
   company: Company | null;
   isPage?: boolean;
   readOnly?: boolean;
   initialBusinessUnits?: string[];
   onStatusChange?: (status: 'Draft' | 'Locked' | 'Paid') => void;
   onTypeChange?: (type: 'Regular Monthly' | 'F&F Settlement') => void;
   initialStep?: number;
   unlockedRegularMonthly?: boolean;
   /** Called with the employee ids whose payslips & taxslips were released in Step 6 */
   onPayslipsReleased?: (employeeIds: string[]) => void;
   /** Called when payroll is marked as paid without releasing slips — opens that month's payroll view */
   onViewPayroll?: (month: string) => void;
}> = ({
   isOpen = false,
   onClose,
   company,
   isPage = false,
   readOnly = false,
   initialBusinessUnits = [],
   onStatusChange,
   onTypeChange,
   initialStep = 1,
    unlockedRegularMonthly = false,
    onPayslipsReleased,
    onViewPayroll
}) => {
      const [currentStep, setCurrentStep] = useState(initialStep);
      const [isConfirmed, setIsConfirmed] = useState(false);
      const [isAlertsOpen, setIsAlertsOpen] = useState(false);
      const [isLoading, setIsLoading] = useState(false);
      const [currentRunId, setCurrentRunId] = useState<string | null>(null);
      const [step3Complete, setStep3Complete] = useState(false);
      const [step4Complete, setStep4Complete] = useState(false);
      const [selectedStep3RowIds, setSelectedStep3RowIds] = useState<any[]>([]);
      const [showStep3ConfirmDialog, setShowStep3ConfirmDialog] = useState(false);
      const [showStep4BackConfirmDialog, setShowStep4BackConfirmDialog] = useState(false);
      const [showStep4NextConfirmDialog, setShowStep4NextConfirmDialog] = useState(false);
      const [showStep5BackConfirmDialog, setShowStep5BackConfirmDialog] = useState(false);
      // Step 1: Employee Selection State
      const [payrollEmployees, setPayrollEmployees] = useState<any[]>([]);
      // ids that exist as a real row in the Supabase `employees` table (as opposed to
      // demo/mock employees) — only these can be persisted to payroll_adjustments,
      // since employee_id there has a foreign key to employees.id
      const [realEmployeeIds, setRealEmployeeIds] = useState<Set<string>>(new Set());

      // Sync with Database
      useEffect(() => {
         if (isOpen || isPage) {
            fetchEmployees();
         }
      }, [isOpen, isPage]);

      const fetchEmployees = async () => {
         setIsLoading(true);
         try {
            const { data, error } = await supabase
               .from('employees')
               .select('*')
               .order('eid', { ascending: true });

            if (error) throw error;

            const bus = ["Mindinventory", "300 Minds", "CollabCRM", "Dots & Boxes"];
            const designations: Record<string, string> = {
               'Software Engineering': 'Senior Engineer',
               'Sales': 'Account Executive',
               'Product': 'Product Manager',
               'DevOps': 'Systems Engineer',
               'QA': 'QA Lead',
               'Finance': 'Finance Associate',
               'Design': 'Senior Designer',
               'Marketing': 'Marketing Specialist'
            };

            const mapped = (data || []).map((e, i) => ({
               ...e,
               employee_id: e.eid || e.employee_id || `EMP${String(i + 1).padStart(3, '0')}`,
               business_unit: e.business_unit || bus[i % bus.length],
               designation: e.designation || designations[e.department] || 'Specialist',
               payrollStatus: e.payroll_status || 'Eligible',
               holdReason: e.hold_reason || '',
               holdMonth: e.hold_month || '',
               first_name: e.first_name || (e.name ? e.name.split(' ')[0] : 'Employee'),
               last_name: e.last_name || (e.name ? e.name.split(' ').slice(1).join(' ') : String(i + 1)),
            }));

            // Merge logic: Prioritize DB data (mapped) over mock data
            const supabaseMap = new Map(mapped.map(e => [e.employee_id, e]));
            const mergedMock = MOCK_PAYROLL_EMPLOYEES.map(mockEmp => {
               const dbEmp = supabaseMap.get(mockEmp.employee_id);
               if (dbEmp) {
                  // If found in DB, use DB data but keep mock BU/Designation as fallbacks if needed
                  return { ...mockEmp, ...dbEmp };
               }
               return mockEmp;
            });

            // Get employees that are in DB but NOT in the mock list
            const mockEmpIds = new Set(MOCK_PAYROLL_EMPLOYEES.map(m => m.employee_id));
            const extraSupabase = mapped.filter(e => !mockEmpIds.has(e.employee_id));

            setPayrollEmployees(withEmploymentStatus([...mergedMock, ...extraSupabase]));
            setRealEmployeeIds(new Set(mapped.map(e => e.id)));
         } catch (err) {
            console.error('Error fetching employees:', err);
            setPayrollEmployees(withEmploymentStatus(MOCK_PAYROLL_EMPLOYEES));
            setRealEmployeeIds(new Set());
         } finally {
            setIsLoading(false);
         }
      };
      const [empSearch, setEmpSearch] = useState('');
      const [selectedBUs, setSelectedBUs] = useState<string[]>(initialBusinessUnits);
      useEffect(() => {
         if (isOpen) {
            setSelectedBUs(initialBusinessUnits);
         }
      }, [isOpen, initialBusinessUnits]);

      const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
      const [showWizardOnHoldPanel, setShowWizardOnHoldPanel] = useState(false);
      const [wizardOnHoldListIds, setWizardOnHoldListIds] = useState<string[]>([]);
      const [showWizardExitPanel, setShowWizardExitPanel] = useState(false);
      const [selectedOnHoldIds, setSelectedOnHoldIds] = useState<string[]>([]);
      const [showCriticalIssuesPanel, setShowCriticalIssuesPanel] = useState(false);

      useEffect(() => {
         if (showWizardOnHoldPanel) {
            setWizardOnHoldListIds(payrollEmployees.filter(e => e.payrollStatus === 'On Hold').map(e => e.id));
            setSelectedOnHoldIds([]);
         }
      }, [showWizardOnHoldPanel]);
      const [selectedPayrollMonth, setSelectedPayrollMonth] = useState('July 2026');
      const [payrollType, setPayrollType] = useState('Regular Monthly Payroll');
      const [processingMode, setProcessingMode] = useState<'automatic' | 'manual'>('automatic');
      const [employmentStatuses, setEmploymentStatuses] = useState<string[]>([]);

      // Step 1 "Exclude Employees": excluded employees are left out of Step 2 onwards
      const [excludedEmpIds, setExcludedEmpIds] = useState<string[]>([]);
      const [isExcludeMode, setIsExcludeMode] = useState(false);
      const [excludeSelection, setExcludeSelection] = useState<string[]>([]);
      useEffect(() => {
         // A different payroll scope loads a different employee list, so start fresh
         setExcludedEmpIds([]);
         setIsExcludeMode(false);
         setExcludeSelection([]);
      }, [payrollType, selectedPayrollMonth, processingMode, selectedBUs, employmentStatuses]);
      const isEmpExcluded = (e: { id: any }) => excludedEmpIds.includes(String(e.id));
      const matchesEmploymentStatus = (e: { employment_status?: string }) =>
         employmentStatuses.length === 0 || employmentStatuses.includes(e.employment_status || '');
      const [manualImportStep, setManualImportStep] = useState<1 | 2 | 3>(1);
      const [manualFile, setManualFile] = useState<File | null>(null);
      const [isManualUploading, setIsManualUploading] = useState(false);
      const [manualUploadProgress, setManualUploadProgress] = useState(0);
      const [manualImportDone, setManualImportDone] = useState(false);
      const [considerAttendanceExcel, setConsiderAttendanceExcel] = useState(false);
      const [considerSalaryAdjustmentsExcel, setConsiderSalaryAdjustmentsExcel] = useState(false);
      const [overrideExistingData, setOverrideExistingData] = useState(false);
      const [manualParsedData, setManualParsedData] = useState<any[]>([]);
      const [manualParsedHeaders, setManualParsedHeaders] = useState<string[]>([]);
      const manualFileInputRef = useRef<HTMLInputElement>(null);

      const parseManualExcelFile = (file: File) => {
         const reader = new FileReader();
         reader.onload = (e) => {
            try {
               const data = new Uint8Array(e.target?.result as ArrayBuffer);
               const workbook = XLSX.read(data, { type: 'array' });
               const sheetName = workbook.SheetNames[0];
               const worksheet = workbook.Sheets[sheetName];
               
               const json: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
               if (json && json.length > 0) {
                  const headers = (json[0] as any[]).map(h => String(h || '').trim()).filter(Boolean);
                  const rows = json.slice(1).filter((row: any[]) => row && row.length > 0 && row.some(cell => cell !== null && cell !== undefined && cell !== ""));
                  
                  const formattedRows = rows.map((row: any[]) => {
                     const obj: any = {};
                     headers.forEach((h, idx) => {
                        const val = row[idx];
                        if (val === undefined || val === null) {
                           obj[h] = "";
                        } else if (typeof val === 'object') {
                           obj[h] = JSON.stringify(val);
                        } else {
                           obj[h] = String(val);
                        }
                     });
                     return obj;
                  });
                  
                  setManualParsedHeaders(headers.length > 0 ? headers : ['Employee ID', 'Employee Name', 'Gross Pay', 'Net Pay']);
                  setManualParsedData(formattedRows.length > 0 ? formattedRows : [
                     { 'Employee ID': 'MKR101', 'Employee Name': 'Priya Sharma', 'Gross Pay': '154166', 'Net Pay': '135000' },
                     { 'Employee ID': 'MKR102', 'Employee Name': 'Arjun Mehta', 'Gross Pay': '200000', 'Net Pay': '175000' },
                  ]);
               } else {
                  setManualParsedHeaders(['Employee ID', 'Employee Name', 'Gross Pay', 'Net Pay']);
                  setManualParsedData([
                     { 'Employee ID': 'MKR101', 'Employee Name': 'Priya Sharma', 'Gross Pay': '154166', 'Net Pay': '135000' },
                     { 'Employee ID': 'MKR102', 'Employee Name': 'Arjun Mehta', 'Gross Pay': '200000', 'Net Pay': '175000' },
                  ]);
               }
            } catch (err) {
               console.error('Error parsing manual excel:', err);
               setManualParsedHeaders(['Employee ID', 'Employee Name', 'Gross Pay', 'Net Pay']);
               setManualParsedData([
                  { 'Employee ID': 'MKR101', 'Employee Name': 'Priya Sharma', 'Gross Pay': '154166', 'Net Pay': '135000' },
                  { 'Employee ID': 'MKR102', 'Employee Name': 'Arjun Mehta', 'Gross Pay': '200000', 'Net Pay': '175000' },
               ]);
            }
         };
         reader.readAsArrayBuffer(file);
      };

      const handleManualFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
         if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setManualFile(selectedFile);
            parseManualExcelFile(selectedFile);
         }
      };

      const handleDownloadManualSample = () => {
         const headers = ['Employee ID', 'Employee Name', 'Basic Pay', 'HRA', 'Special Allowance', 'Bonus', 'LOP Days', 'TDS'];
         const sampleData = [
            ['MKR101', 'Priya Sharma', '77083', '38541', '38542', '15000', '0', '12500'],
            ['MKR102', 'Arjun Mehta', '100000', '50000', '50000', '25000', '0', '18000'],
         ];
         const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...sampleData.map(e => e.join(','))].join('\n');
         const encodedUri = encodeURI(csvContent);
         const link = document.createElement('a');
         link.setAttribute('href', encodedUri);
         link.setAttribute('download', 'Payroll_Manual_Import_Sample.csv');
         document.body.appendChild(link);
         link.click();
         document.body.removeChild(link);
      };

      const handleManualNext = () => {
         if (manualImportStep === 1) {
            if (!manualFile) {
               alert("Please upload an Excel file to proceed.");
               return;
            }
            setManualImportStep(2);
            setIsManualUploading(true);
            setManualUploadProgress(0);

            let progress = 0;
            const interval = setInterval(() => {
               progress += 20;
               setManualUploadProgress(progress);
               if (progress >= 100) {
                  clearInterval(interval);
                  setTimeout(() => {
                     setIsManualUploading(false);
                     setManualImportStep(3);
                  }, 300);
               }
            }, 150);
         } else if (manualImportStep === 2) {
            setManualImportStep(3);
         }
      };

      const handleManualBack = () => {
         if (manualImportStep > 1) {
            setManualImportStep((prev) => (prev - 1) as 1 | 2 | 3);
         }
      };

      // Step 2 Pagination
      const [empPage, setEmpPage] = useState(1);
      const empRowsPerPage = 10;

      // Reset pagination on search or filter
      useEffect(() => {
         setEmpPage(1);
      }, [empSearch, selectedBUs]);

      const [showHoldModal, setShowHoldModal] = useState(false);
      const [holdReason, setHoldReason] = useState('');
      const [holdType, setHoldType] = useState<'exit' | 'compliance' | ''>('');
      const [holdCategory, setHoldCategory] = useState('');
      const [holdTargetId, setHoldTargetId] = useState<string | null>(null);
      const [isHoldLocked, setIsHoldLocked] = useState(false);

      // Attendance pagination (step 2)
      const [attPage, setAttPage] = useState(1);
      const attRowsPerPage = 10;

      // Attendance inline editing state
      const [editingAttendanceId, setEditingAttendanceId] = useState<string | null>(null);
      const [editingPayableDays, setEditingPayableDays] = useState(0);
      // HR-edited payable days per employee id for this run (stored in payroll_adjustments.payable_days)
      const [payableDaysOverrides, setPayableDaysOverrides] = useState<Record<string, number>>({});

      const handleEditPayableDays = (id: string, currentValue: number) => {
         setEditingAttendanceId(id);
         setEditingPayableDays(currentValue);
      };

      const handleSavePayableDays = (id: string) => {
         const days = editingPayableDays;
         setPayableDaysOverrides(prev => ({ ...prev, [id]: days }));
         setEditingAttendanceId(null);
         setEditingPayableDays(0);
         if (currentRunId && realEmployeeIds.has(id)) {
            supabase.from('payroll_adjustments')
               .upsert({ payroll_run_id: currentRunId, employee_id: id, payable_days: days }, { onConflict: 'payroll_run_id,employee_id' })
               .then(({ error }) => { if (error) console.error('Error saving payable days:', error); });
         }
      };

      const handleCancelEditPayableDays = () => {
         setEditingAttendanceId(null);
         setEditingPayableDays(0);
      };

      // Recalculating drops HR's payable-days edits so the system value applies again.
      const clearPayableDaysOverrides = (ids: string[] | 'all') => {
         setPayableDaysOverrides(prev => {
            if (ids === 'all') return {};
            const next = { ...prev };
            ids.forEach(id => delete next[id]);
            return next;
         });
         if (!currentRunId) return;
         let query = supabase.from('payroll_adjustments').update({ payable_days: null }).eq('payroll_run_id', currentRunId);
         if (ids !== 'all') query = query.in('employee_id', ids.filter(id => realEmployeeIds.has(id)));
         query.then(({ error }) => { if (error) console.error('Error resetting payable days:', error); });
      };

      const handleRecalculateAttendance = (id: string) => {
         if (!attendanceData.some(r => r.id === id)) return;
         clearPayableDaysOverrides([id]);
      };

      // Adjustments pagination (step 3)
      const [adjPage, setAdjPage] = useState(1);
      const adjRowsPerPage = 8;

      // Review pagination (step 4)
      const [revPage, setRevPage] = useState(1);
      const revRowsPerPage = 5;

      const [exitEmployees, setExitEmployees] = useState([
         { id: 'E100', name: 'Siddharth Jain', department: 'Engineering', designation: 'Senior Lead', lwd: '15/11/2025', isOnHold: false },
         { id: 'E105', name: 'Tanvi Shah', department: 'Marketing', designation: 'Content Strategist', lwd: '28/11/2025', isOnHold: false },
      ]);

      const getPayrollPeriod = (monthYear: string) => {
         try {
            const [monthName, yearStr] = monthYear.split(' ');
            const year = parseInt(yearStr);
            const monthIndex = new Date(`${monthName} 1, ${year}`).getMonth();
            const firstDay = new Date(year, monthIndex, 1);
            const lastDay = new Date(year, monthIndex + 1, 0);

            const format = (d: Date) => {
               const day = String(d.getDate()).padStart(2, '0');
               const month = String(d.getMonth() + 1).padStart(2, '0');
               const fullYear = d.getFullYear();
               return `${day}/${month}/${fullYear}`;
            };
            return `${format(firstDay)} to ${format(lastDay)}`;
         } catch (e) {
            return '01/03/2026 to 31/03/2026';
         }
      };

      const payrollMonthsList = Array.from({ length: 12 }, (_, i) => {
         const date = new Date(2026, 2 + i, 1); // Month index 2 is March
         return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      });

      // Step 6 States
      const [isGenerating, setIsGenerating] = useState(false);
      const [generationProgress, setGenerationProgress] = useState(0);
      const [payslipsGenerated, setPayslipsGenerated] = useState(false);
      const [emailsSent, setEmailsSent] = useState(false);
      const [bankFileDownloaded, setBankFileDownloaded] = useState(false);
      // Step 6: "Mark Payroll as Paid" — optional release of payslips & taxslips to selected employees
      const [releaseSlips, setReleaseSlips] = useState(false);
      const [releaseEmpIds, setReleaseEmpIds] = useState<string[]>([]);

      // Step 3 State & Modals
      const [adjustmentSearch, setAdjustmentSearch] = useState('');
      // Rows for every candidate employee; `adjustments` (derived in render) narrows this to the employees picked in Step 1
      const [allAdjustments, setAdjustments] = useState<any[]>([]);
      const [releasedEmpIds, setReleasedEmpIds] = useState<string[]>([]);

      const handleCustomComponentChange = (rowId: any, compName: string, val: string) => {
         const num = parseFloat(val) || 0;
         setAdjustments(prev => prev.map(row => {
            if (row.id === rowId || row.employee_id === rowId) {
               let customComponents = [...(row.customComponents || [])];
               const compIndex = customComponents.findIndex((c: any) => c.name === compName);

               if (compIndex > -1) {
                  customComponents[compIndex] = { ...customComponents[compIndex], amount: num };
               } else if (num !== 0) {
                  // Find type from any other employee who has this component
                  const existingComp = adjustments.flatMap(r => r.customComponents || []).find(c => c.name === compName);
                  const type = existingComp?.type || 'Earning';
                  customComponents.push({ name: compName, amount: num, type });
               }

               const updatedRow = { ...row, customComponents };
               saveAdjustmentToDb(updatedRow);
               return updatedRow;
            }
            return row;
         }));
      };

      // Build mock adjustments from payrollEmployees when Supabase has no data
      const buildMockAdjustments = (employees: any[]) =>
         employees.map((emp, i) => {
            const grossValues = [154166, 200000, 131666, 176666, 158333, 185000, 142500, 168000, 195000, 122000];
            const gross = emp.ctc ? Math.round(Number(emp.ctc) / 12) : grossValues[i % grossValues.length];
            const tdsRate = [12500, 18000, 8500, 16200, 14000, 17500, 9800, 15000, 19200, 7500];
            return {
               id: emp.id,
               db_id: null,
               employee_id: emp.employee_id,
               name: `${emp.first_name} ${emp.last_name}`,
               gross,
               salaryComponents: computeSalaryComponents(gross),
               customComponents: [],
               bonus: i % 5 === 1 ? 25000 : 0,
               arrears: i % 7 === 2 ? 5000 : 0,
               loanRecovery: i % 4 === 3 ? 5000 : 0,
               salaryAdvanceRecovery: i % 6 === 0 ? 3000 : 0,
               expenseReimbursement: i % 3 === 1 ? 8400 : 0,
               lop: i % 8 === 4 ? 1 : 0,
               lop_reversal: 0,
               lopReversal: 0,
                leaveEncashment: (i % 5) * 1500 + 1000,
               other: 0,
               proposedTds: tdsRate[i % tdsRate.length],
               actualTds: tdsRate[i % tdsRate.length],
               is_exit: false,
               isEditing: false,
            };
         });

      const computeSalaryComponents = (gross: number) => {
         const basic = Math.round(gross * 0.40);
         const hra = Math.round(gross * 0.20);
         const specialAllowance = Math.round(gross * 0.30);
         const transport = gross - basic - hra - specialAllowance;
         return [
            { name: 'Basic', amount: basic, type: 'Earning' },
            { name: 'HRA', amount: hra, type: 'Earning' },
            { name: 'Special Allowance', amount: specialAllowance, type: 'Earning' },
            { name: 'Transport', amount: transport, type: 'Earning' },
         ];
      };

      const fetchAdjustments = async () => {
         if (!currentRunId) return;
         try {
            const { data, error } = await supabase
               .from('payroll_adjustments')
               .select('*, employees(name)')
               .eq('payroll_run_id', currentRunId);

            if (error) throw error;

            // Base rows always come from the employees actually selected in Step 1.
            // Demo/mock employees can't be written to payroll_adjustments (FK constraint
            // on employee_id requires a real employees row), so we can't rely on the
            // DB round-trip alone to know who belongs in this run.
            const baseRows = buildMockAdjustments(getAdjustmentBaseEmployees());
            const dbByEmployeeId = new Map((data || []).map(adj => [adj.employee_id, adj]));

            const mapped = baseRows.map(row => {
               const adj = dbByEmployeeId.get(row.id);
               if (!adj) return row;
               const gross = adj.gross || row.gross;
               return {
                  ...row,
                  db_id: adj.id,
                  name: adj.employees?.name || row.name,
                  gross,
                  bonus: adj.bonus || 0,
                  arrears: adj.arrears || 0,
                  loanRecovery: adj.loan_recovery || 0,
                  salaryAdvanceRecovery: adj.salary_advance_recovery || 0,
                  expenseReimbursement: adj.expense_reimbursement || 0,
                  lop: adj.lop || 0,
                  lop_reversal: adj.lop_reversal || 0,
                  lopReversal: adj.lop_reversal || 0,
                   leaveEncashment: row.leaveEncashment || 0,
                  other: adj.other || 0,
                  proposedTds: adj.proposed_tds || 0,
                  actualTds: adj.actual_tds || 0,
                  is_exit: adj.is_exit,
                  customComponents: Array.isArray(adj.custom_components) ? adj.custom_components : row.customComponents,
                  salaryComponents: computeSalaryComponents(gross),
               };
            });

            setAdjustments(mapped);
            const days: Record<string, number> = {};
            (data || []).forEach(adj => { if (adj.payable_days !== null && adj.payable_days !== undefined) days[adj.employee_id] = Number(adj.payable_days); });
            setPayableDaysOverrides(days);
         } catch (err) {
            console.error('Error fetching adjustments:', err);
            setAdjustments(buildMockAdjustments(getAdjustmentBaseEmployees()));
         }
      };

      const saveAdjustmentToDb = async (adjustment: any) => {
         // payroll_adjustments.employee_id references employees.id, so demo employees can't be stored.
         if (!currentRunId || !realEmployeeIds.has(adjustment.id)) return;
         try {
            const { error } = await supabase
               .from('payroll_adjustments')
               .upsert({
                  payroll_run_id: currentRunId,
                  employee_id: adjustment.id,
                  gross: adjustment.gross,
                  bonus: adjustment.bonus,
                  arrears: adjustment.arrears,
                  loan_recovery: adjustment.loanRecovery,
                  salary_advance_recovery: adjustment.salaryAdvanceRecovery,
                  expense_reimbursement: adjustment.expenseReimbursement,
                  lop: adjustment.lop,
                  lop_reversal: adjustment.lopReversal,
                  other: adjustment.other,
                  proposed_tds: adjustment.proposedTds,
                  actual_tds: adjustment.actualTds,
                  is_exit: adjustment.is_exit,
                  custom_components: adjustment.customComponents || [],
               }, { onConflict: 'payroll_run_id,employee_id' });
            if (error) throw error;
         } catch (err) {
            console.error('Error saving adjustment:', err);
         }
      };

      const [showBonusModal, setShowBonusModal] = useState(false);
      const [showLopModal, setShowLopModal] = useState(false);

      // Temporary State for Modals inputs
      const [selectedBonusEmp, setSelectedBonusEmp] = useState('');
      const [bonusAmount, setBonusAmount] = useState('');

      // LOP Reversal List State
      const [lopReversalList, setLopReversalList] = useState<{ id: number, name: string, days: string, amount: number }[]>([]);
      const [selectedLopEmp, setSelectedLopEmp] = useState('');
      const [showAttendanceUpload, setShowAttendanceUpload] = useState(false);
      const [showImportEmployeesModal, setShowImportEmployeesModal] = useState(false);
      const [isImportedPayroll, setIsImportedPayroll] = useState(false);
      const [importedPayrollData, setImportedPayrollData] = useState<any[]>([]);

      // Row-level LOP Reversal State
      const [showRowLopModal, setShowRowLopModal] = useState(false);
      const [rowLopTargetId, setRowLopTargetId] = useState<number | null>(null);
      const [rowLopDays, setRowLopDays] = useState('0');

      // Add Component Modal State
      const [showAddCompModal, setShowAddCompModal] = useState(false);
      const [addCompTargetId, setAddCompTargetId] = useState<any>(null);
      const [addCompType, setAddCompType] = useState<'Earning' | 'Deduction'>('Earning');
      const [addCompName, setAddCompName] = useState('');
      const [addCompAmount, setAddCompAmount] = useState('');

      // Employees Step 1 can list, before the Business Unit / type / status / exclusion filters
      const getCandidateEmployees = (): any[] =>
         (processingMode === 'manual' && manualImportDone)
            ? mapManualImportRows(manualParsedData)
            : isImportedPayroll
               ? mapImportedPayrollRows(importedPayrollData)
               : payrollEmployees;
      // F&F and On-hold runs pick employees with checkboxes in Step 1; Regular Monthly takes everyone listed
      const usesEmployeeSelection = payrollType === 'F&F Settlement' || payrollType === 'On-hold Payroll';
      const getAdjustmentBaseEmployees = () => {
         const candidates = getCandidateEmployees();
         if (usesEmployeeSelection && selectedEmpIds.length > 0) {
            const selected = candidates.filter(e => selectedEmpIds.includes(e.id));
            if (selected.length > 0) return selected;
         }
         return candidates;
      };

      useEffect(() => {
         if (currentRunId) {
            fetchAdjustments();
         } else {
            const candidates = getCandidateEmployees();
            if (candidates.length > 0) setAdjustments(buildMockAdjustments(candidates));
         }
      }, [currentRunId, payrollEmployees, processingMode, manualImportDone, manualParsedData, isImportedPayroll, importedPayrollData]);

      // If not page mode, check isOpen
      if (!isPage && !isOpen) return null;
      if (!company) return null;

      const handleNext = async () => {
         if (readOnly) {
            setCurrentStep(prev => Math.min(prev + 1, 6));
            return;
         }
         if (currentStep === 1) {
            await initiatePayrollRun();
         }
         if (currentStep === 2) {
            setShowStep3ConfirmDialog(true);
            return;
         }
         if (currentStep === 3) {
            setShowStep4NextConfirmDialog(true);
            return;
         }
         if (currentStep === 5) {
            onStatusChange?.('Locked');
         }
         setCurrentStep(prev => Math.min(prev + 1, 6));
      };

      const initiatePayrollRun = async () => {
         setIsLoading(true);
         try {
            const [month, year] = selectedPayrollMonth.split(' ');

            // 1. Create or get Payroll Run
            const { data: runData, error: runError } = await supabase
               .from('payroll_runs')
               .upsert({
                  month,
                  year: parseInt(year),
                  company_id: company.id,
                  status: 'Processing',
                  business_units: selectedBUs
               })
               .select()
               .single();

            if (runError) throw runError;
            setCurrentRunId(runData.id);

            // 2. Build Step 3 rows immediately from the employees selected in Step 1.
            // Demo/mock employees aren't real rows in the `employees` table, so they
            // can never be written to payroll_adjustments (FK constraint on employee_id) —
            // showing them client-side first means Step 3 is never empty because of that.
            if (selectedEmpIds.length > 0) {
               const selectedEmployees = payrollEmployees.filter(e => selectedEmpIds.includes(e.id));
               setAdjustments(buildMockAdjustments(selectedEmployees));

               // 3. Persist to Supabase only for employees that exist in the real employees table
               const realSelectedIds = selectedEmpIds.filter(id => realEmployeeIds.has(id));
               if (realSelectedIds.length > 0) {
                  const realRows = buildMockAdjustments(selectedEmployees.filter(e => realSelectedIds.includes(e.id)));
                  const adjustmentsToCreate = realRows.map(row => ({
                     payroll_run_id: runData.id,
                     employee_id: row.id,
                     gross: row.gross,
                     bonus: 0,
                     arrears: 0,
                     loan_recovery: 0,
                     salary_advance_recovery: 0,
                     expense_reimbursement: 0,
                     lop: 0,
                     lop_reversal: 0,
                     other: 0,
                     proposed_tds: 0,
                     actual_tds: 0
                  }));

                  const { error: adjError } = await supabase
                     .from('payroll_adjustments')
                     .upsert(adjustmentsToCreate, { onConflict: 'payroll_run_id,employee_id' });

                  if (adjError) throw adjError;
                  await fetchAdjustments();
               }
            }
         } catch (err) {
            console.error('Error initiating payroll run:', err);
         } finally {
            setIsLoading(false);
         }
      };

      const handleBack = () => {
         if (currentStep === 3) {
            setShowStep4BackConfirmDialog(true);
            return;
         }
         if (currentStep === 4) {
            setShowStep5BackConfirmDialog(true);
            return;
         }
         setCurrentStep(prev => Math.max(prev - 1, 1));
      };

      // Same formula as the Net Pay column in the Review step's salary register
      const getRowNetPay = (row: any) => {
         const customImpact = (row.customComponents || []).reduce((acc: number, c: any) =>
            acc + (c.type === 'Earning' ? c.amount : -c.amount), 0
         );
         return (row.gross || 0) + (row.lopReversal || 0) + (row.bonus || 0) + (row.expenseReimbursement || 0) + (row.arrears || 0)
            - (row.loanRecovery || 0) - (row.salaryAdvanceRecovery || 0) - (row.actualTds || 0) + customImpact;
      };

      const toggleReleaseSlips = (checked: boolean) => {
         setReleaseSlips(checked);
         // Select every employee in the run when release is chosen (no per-employee list shown)
         setReleaseEmpIds(checked ? adjustments.map(a => a.id) : []);
      };

      const toggleReleaseEmp = (id: string) => {
         setReleaseEmpIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
      };

      const toggleReleaseAll = () => {
         setReleaseEmpIds(prev => prev.length === adjustments.length ? [] : adjustments.map(a => a.id));
      };

      const handleMarkAsPaid = async () => {
         const idsToRelease = releaseSlips ? [...releaseEmpIds] : [];
         setIsGenerating(true);
         let progress = 0;
         const interval = setInterval(async () => {
            progress += 10;
            setGenerationProgress(progress);
            if (progress >= 100) {
               clearInterval(interval);
               setIsGenerating(false);
               setPayslipsGenerated(true);
               if (idsToRelease.length > 0) onPayslipsReleased?.(idsToRelease);
               await finalizePayrollRun(idsToRelease);
               onViewPayroll?.(selectedPayrollMonth);
            }
         }, 200);
      };

      const finalizePayrollRun = async (releaseIds: string[]) => {
         if (!currentRunId) {
            onStatusChange?.('Locked');
            return;
         }
         try {
            // 1. Update Payroll Run Status
            const { error: runError } = await supabase
               .from('payroll_runs')
               .update({ status: 'Completed' })
               .eq('id', currentRunId);

            if (runError) throw runError;
            onStatusChange?.('Locked');

            // 2. Generate and Insert Payslips — only for employees selected for release
            const payslipRecords = adjustments.filter(adj => releaseIds.includes(adj.id)).map(adj => {
               const netPay = (adj.gross || 0) + (adj.bonus || 0) + (adj.arrears || 0) + (adj.expenseReimbursement || 0) - (adj.lop || 0) - (adj.loanRecovery || 0) - (adj.salary_advance_recovery || 0) - (adj.actual_tds || 0) + (adj.other || 0);

               return {
                  employee_id: adj.employee_id,
                  payroll_run_id: currentRunId,
                  month: selectedPayrollMonth.split(' ')[0],
                  year: selectedPayrollMonth.split(' ')[1],
                  net_pay: netPay,
                  trend: 'flat',
                  total_working_days: 30,
                  processed_days: 30 - (adj.lop_days || 0),
                  earnings: [
                     { name: 'Basic Salary', amount: (adj.gross || 0) * 0.5 },
                     { name: 'House Rent Allowance', amount: (adj.gross || 0) * 0.25 },
                     { name: 'Special Allowance', amount: (adj.gross || 0) * 0.25 },
                     { name: 'Bonus', amount: adj.bonus || 0 },
                     { name: 'Arrears', amount: adj.arrears || 0 }
                  ],
                  deductions: [
                     { name: 'Income Tax', amount: adj.actual_tds || 0 },
                     { name: 'Loan Recovery', amount: adj.loan_recovery || 0 },
                     { name: 'Salary Advance Recovery', amount: adj.salary_advance_recovery || 0 },
                     { name: 'LOP', amount: adj.lop || 0 }
                  ],
                  reimbursements: [
                     { name: 'Expense Reimbursement', amount: adj.expense_reimbursement || 0 }
                  ],
                  tax_donut: [
                     { name: 'Income Tax', value: adj.actual_tds || 0, color: '#EF4444' },
                     { name: 'PF', value: (adj.gross || 0) * 0.06, color: '#F59E0B' },
                     { name: 'Net Salary', value: netPay, color: '#3B82F6' }
                  ]
               };
            });

            if (payslipRecords.length > 0) {
               const { error: payslipError } = await supabase
                  .from('payslips')
                  .upsert(payslipRecords, { onConflict: 'employee_id,month,year' });

               if (payslipError) throw payslipError;
            }

            // 3. Log Audit
            await supabase.from('audit_logs').insert({
               id: crypto.randomUUID(),
               action: payslipRecords.length > 0
                  ? `Payroll marked as Paid for ${selectedPayrollMonth}; payslips & taxslips released to ${payslipRecords.length} employee(s)`
                  : `Payroll marked as Paid for ${selectedPayrollMonth} (payslips not released)`,
               user_name: 'HR Manager',
               severity: 'High',
               timestamp_label: new Date().toLocaleString()
            });
         } catch (err) {
            console.error('Error finalizing payroll run:', err);
         }
      };

      const handleDownloadBankFile = () => {
         const headers = ["Beneficiary Name", "Account Number", "IFSC Code", "Amount", "Remarks"];
         const data = adjustments.map(emp => [
            emp.name,
            `XXXXXX${Math.floor(Math.random() * 10000)}`,
            "HDFC0001234",
            emp.gross - emp.actualTds + emp.bonus + emp.arrears + emp.lopReversal - emp.loanRecovery - emp.salaryAdvanceRecovery + emp.expenseReimbursement,
            "Salary Nov 2025"
         ]);
         const csvContent = [headers, ...data].map(e => e.join(",")).join("\n");
         const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
         const url = URL.createObjectURL(blob);
         const link = document.createElement("a");
         link.setAttribute("href", url);
         link.setAttribute("download", `bank_disbursal_${new Date().toISOString().split('T')[0]}.csv`);
         link.style.visibility = 'hidden';
         document.body.appendChild(link);
         link.click();
         document.body.removeChild(link);
         setBankFileDownloaded(true);
      };

      const handleAdjustmentChange = (id: any, field: string, val: string) => {
         const num = parseFloat(val) || 0;
         setAdjustments(prev => prev.map(row => {
            if (row.id === id || row.employee_id === id) {
               const updatedRow = { ...row, [field]: num };
               saveAdjustmentToDb(updatedRow);
               return updatedRow;
            }
            return row;
         }));
      };

      const handleRowLopClick = (id: number) => {
         setRowLopTargetId(id);
         setRowLopDays('1'); // Default to 1 day
         setShowRowLopModal(true);
      };

      const confirmRowLopReversal = () => {
         if (rowLopTargetId !== null) {
            const emp = adjustments.find(e => e.id === rowLopTargetId);
            if (emp) {
               const daysNum = parseFloat(rowLopDays) || 0;
               const amount = Math.round((emp.gross / 30) * daysNum);
               setAdjustments(prev => prev.map(row => {
                  if (row.id !== rowLopTargetId) return row;
                  const updatedRow = { ...row, lopReversal: row.lopReversal + amount };
                  saveAdjustmentToDb(updatedRow);
                  return updatedRow;
               }));
            }
            setShowRowLopModal(false);
            setRowLopTargetId(null);
            setRowLopDays('0');
         }
      };

      const handleProcessFF = async (empId: string) => {
         const emp = exitEmployees.find(e => e.id === empId);
         if (emp && currentRunId) {
            try {
               // 1. Mark as Processed/Relieved in employees table potentially, 
               // but primarily add to adjustments as an exit case
               const { error: adjError } = await supabase
                  .from('payroll_adjustments')
                  .insert({
                     payroll_run_id: currentRunId,
                     employee_id: empId,
                     gross: 0, // Should fetch real gross
                     is_exit: true
                  });

               if (adjError) throw adjError;

               // 2. Remove from exit list and refresh adjustments
               setExitEmployees(prev => prev.filter(e => e.id !== empId));
               await fetchAdjustments();
            } catch (err) {
               console.error('Error processing F&F:', err);
            }
         }
      };

      const handleHoldFF = async (empId: string) => {
         const emp = exitEmployees.find(e => e.id === empId);
         if (emp) {
            try {
               // 1. Mark as On Hold in main list (employees table)
               const { error: empError } = await supabase
                  .from('employees')
                  .update({ payroll_status: 'On Hold', hold_reason: 'F&F Settlement Pending/Held' })
                  .eq('eid', empId);

               if (empError) throw empError;

               // 2. Remove from exit list (this is local state but reflects separated status)
               setExitEmployees(prev => prev.filter(e => e.id !== empId));

               // 3. Update local employee state to reflect change immediately
               await fetchEmployees();
            } catch (err) {
               console.error('Error holding F&F:', err);
            }
         }
      };

      const toggleEdit = (id: number) => {
         setAdjustments(prev => prev.map(row => row.id === id ? { ...row, isEditing: !row.isEditing } : row));
      };

      const handleAddCustomComponent = () => {
         const amount = parseFloat(addCompAmount);
         if (!addCompName.trim() || !amount || !addCompTargetId) return;
         setAdjustments(prev => prev.map(row => {
            if (row.id === addCompTargetId || row.employee_id === addCompTargetId) {
               return {
                  ...row,
                  customComponents: [...(row.customComponents || []), {
                     name: addCompName.trim(),
                     amount,
                     type: addCompType,
                  }]
               };
            }
            return row;
         }));
         setShowAddCompModal(false);
         setAddCompName('');
         setAddCompAmount('');
         setAddCompType('Earning');
         setAddCompTargetId(null);
      };

      const handleAddBonus = async () => {
         if (selectedBonusEmp && bonusAmount) {
            const empId = selectedBonusEmp;
            const updatedAdjustments = adjustments.map(row => {
               if (row.id === empId || row.employee_id === empId) {
                  const updatedRow = { ...row, bonus: row.bonus + parseFloat(bonusAmount) };
                  saveAdjustmentToDb(updatedRow);
                  return updatedRow;
               }
               return row;
            });
            setAdjustments(updatedAdjustments);
            setShowBonusModal(false);
            setBonusAmount('');
            setSelectedBonusEmp('');
         }
      };

      const handleAddLopEmployee = () => {
         if (selectedLopEmp) {
            const empId = parseInt(selectedLopEmp);
            // Check if already in list
            if (lopReversalList.some(item => item.id === empId)) {
               setSelectedLopEmp('');
               return;
            }

            const emp = adjustments.find(e => e.id === empId);
            if (emp) {
               setLopReversalList(prev => [...prev, {
                  id: empId,
                  name: emp.name,
                  days: '1',
                  amount: Math.round(emp.gross / 30) // Default 1 day amount
               }]);
            }
            setSelectedLopEmp('');
         }
      };

      const updateLopDays = (id: number, days: string) => {
         const emp = adjustments.find(e => e.id === id);
         const daysNum = parseFloat(days) || 0;
         const amount = emp ? Math.round((emp.gross / 30) * daysNum) : 0;

         setLopReversalList(prev => prev.map(item =>
            item.id === id ? { ...item, days, amount } : item
         ));
      };

      const removeLopEmployee = (id: number) => {
         setLopReversalList(prev => prev.filter(item => item.id !== id));
      };

      const handleApplyReversal = async () => {
         if (lopReversalList.length > 0) {
            const updatedAdjustments = adjustments.map(row => {
               const reversalItem = lopReversalList.find(item => item.id === row.id || item.id === row.employee_id);
               if (reversalItem) {
                  const updatedRow = { ...row, lopReversal: row.lopReversal + reversalItem.amount };
                  saveAdjustmentToDb(updatedRow);
                  return updatedRow;
               }
               return row;
            });
            setAdjustments(updatedAdjustments);
            setShowLopModal(false);
            setLopReversalList([]);
         }
      };

      // Step 1: Selection Logic
      // step1Employees: everyone Step 1 lists for the chosen Payroll Type, Business Unit and Employment Status
      const step1Employees = (
         (processingMode === 'manual' && manualImportDone) || isImportedPayroll
            ? getCandidateEmployees()
            : payrollEmployees.filter(e => {
                 const empBU = (e.business_unit || '').toLowerCase();
                 const matchesBU = selectedBUs.length > 0
                    ? selectedBUs.some(bu => bu.toLowerCase() === empBU)
                    : true;
                 const empStatus = e.status || 'Active';
                 const matchesType = payrollType === 'F&F Settlement' ? empStatus === 'Relieved' : payrollType === 'On-hold Payroll' ? e.payrollStatus === 'On Hold' : true;
                 return matchesBU && matchesType;
              })
      ).filter(matchesEmploymentStatus);

      // filteredEmployees: the Step 1 table after the search box (search only narrows the view)
      const empSearchTerm = empSearch.trim().toLowerCase();
      const filteredEmployees = step1Employees.filter(e =>
         !empSearchTerm ||
         `${e.first_name} ${e.last_name}`.toLowerCase().includes(empSearchTerm) ||
         String(e.employee_id || e.eid || '').toLowerCase().includes(empSearchTerm)
      );

      // runEmployees: who carries on into Steps 2, 3 and 4 — Step 1's list, minus excluded employees,
      // and for F&F / On-hold only the ticked employees (all of them if none are ticked)
      const runEmployees = step1Employees.filter(e =>
         !isEmpExcluded(e) &&
         (!usesEmployeeSelection || selectedEmpIds.length === 0 || selectedEmpIds.includes(e.id))
      );
      const runEmployeeIds = new Set(runEmployees.map(e => String(e.id)));

      // adjustments: Step 3+ rows for exactly runEmployees, keeping any edits already made to a row
      const adjustmentsById = new Map(allAdjustments.map(row => [String(row.id), row]));
      const missingAdjustmentRows = new Map(
         buildMockAdjustments(runEmployees.filter(e => !adjustmentsById.has(String(e.id)))).map(row => [String(row.id), row])
      );
      const adjustments = runEmployees.map(e => adjustmentsById.get(String(e.id)) || missingAdjustmentRows.get(String(e.id)));

      const availableBUs = ["Mindinventory", "300 Minds", "CollabCRM", "Dots & Boxes"];

      const eligibleCount = payrollEmployees.filter(e => e.payrollStatus === 'Eligible').length;
      // A hold made in this payroll run carries the run's month; anything else is from a previous payroll.
      const isCurrentMonthHold = (emp: any) => (emp?.holdMonth || '') === selectedPayrollMonth;
      const onHoldEmployeesAll = payrollEmployees.filter(e => e.payrollStatus === 'On Hold');
      const totalOnHoldCount = onHoldEmployeesAll.length;
      // Rows in the details panel: everyone on hold when it was opened, plus anyone held since.
      const onHoldPanelRows = payrollEmployees.filter(e => wizardOnHoldListIds.includes(e.id) || e.payrollStatus === 'On Hold');
      const openOnHoldPanel = () => setShowWizardOnHoldPanel(true);

      // Undo a hold placed in this payroll run: the employee goes back into this run as normal.
      // holdMonth is kept so the row stays under "This month" in the details panel.
      const undoCurrentMonthHold = (id: string) => {
         const emp = payrollEmployees.find(e => String(e.id) === String(id));
         if (!emp) return;
         setPayrollEmployees(prev => prev.map(e =>
            String(e.id) === String(id) ? { ...e, payrollStatus: 'Eligible', holdReason: '' } : e
         ));
         setExitEmployees(prev => prev.map(e => String(e.id) === String(id) ? { ...e, isOnHold: false } : e));
         setSelectedEmpIds(prev => prev.includes(id) ? prev : [...prev, id]);
         supabase.from('employees').update({ payroll_status: 'Eligible', hold_reason: '' }).eq('eid', emp.employee_id)
            .then(({ error }) => { if (error) console.error('Error undoing hold:', error); });
      };

      // Release action in the details panel; the row stays in the panel with status "Released".
      const releaseFromPanel = async (id: string) => {
         const emp = payrollEmployees.find(e => String(e.id) === String(id));
         if (!emp || emp.payrollStatus !== 'On Hold') return;
         if (isCurrentMonthHold(emp)) undoCurrentMonthHold(id);
         else await toggleHold(id);
      };

      // Stored separately so the main status update still works if the hold_month column is missing.
      const saveHoldMonth = (eid: string, month: string | null) => {
         if (!eid) return;
         supabase.from('employees').update({ hold_month: month }).eq('eid', eid)
            .then(({ error }) => { if (error) console.warn('hold_month not saved:', error.message); });
      };

      // Step 3 bulk "Hold Selected" / "Unhold Selected", saved to the employees table.
      const bulkSetHold = (ids: string[], hold: boolean) => {
         const targets = payrollEmployees.filter(e => ids.includes(e.id) && (hold ? e.payrollStatus !== 'On Hold' : e.payrollStatus === 'On Hold'));
         if (targets.length === 0) return;
         const targetIds = targets.map(e => e.id);
         setPayrollEmployees(prev => prev.map(emp => {
            if (!targetIds.includes(emp.id)) return emp;
            return hold
               ? { ...emp, payrollStatus: 'On Hold', holdReason: emp.holdReason || 'Exit Process', holdMonth: selectedPayrollMonth }
               : { ...emp, payrollStatus: 'Eligible', holdReason: '', holdMonth: isCurrentMonthHold(emp) ? '' : (emp as any).holdMonth };
         }));
         setExitEmployees(prev => prev.map(e => targetIds.includes(e.id) ? { ...e, isOnHold: hold } : e));
         targets.forEach(emp => {
            if (!emp.employee_id) return;
            supabase.from('employees')
               .update({ payroll_status: hold ? 'On Hold' : 'Eligible', hold_reason: hold ? (emp.holdReason || 'Exit Process') : '' })
               .eq('eid', emp.employee_id)
               .then(({ error }) => { if (error) console.error('Error saving bulk hold:', error); });
            if (hold) saveHoldMonth(emp.employee_id, selectedPayrollMonth);
            else if (isCurrentMonthHold(emp)) saveHoldMonth(emp.employee_id, null);
         });
      };

      const toggleHold = async (id: string) => {
         const emp = payrollEmployees.find(e => e.id === id);
         if (!emp) return;

         if (emp.payrollStatus === 'Eligible') {
            setHoldTargetId(id);
            setHoldReason('');
            setHoldType('');
            setHoldCategory('');
            setShowHoldModal(true);
         } else {
            // Release from Hold — update UI
            setPayrollEmployees(prev => prev.map(e =>
               e.id === id ? { ...e, payrollStatus: 'Eligible', holdReason: '' } : e
            ));

            // Track released employees for highlighting in Step 4
            setReleasedEmpIds(prev => [...new Set([...prev, id])]);

            // Add to selected IDs so they appear in the payroll run
            setSelectedEmpIds(prev => prev.includes(id) ? prev : [...prev, id]);

            // If a run is in progress, ensure they have a record in payroll_adjustments
            if (currentRunId) {
               await supabase.from('payroll_adjustments').upsert({
                  payroll_run_id: currentRunId,
                  employee_id: id,
                  gross: 0,
               }, { onConflict: 'payroll_run_id,employee_id', ignoreDuplicates: true });

               // Refresh adjustments to show the newly released employee in Step 4
               await fetchAdjustments();
            }

            // Persist status change to DB in background
            supabase.from('employees').update({ payroll_status: 'Eligible', hold_reason: '' }).eq('eid', emp.employee_id)
               .then(({ error }) => { if (error) console.error('Error releasing hold:', error); });
         }
      };

      const confirmHold = () => {
         if (!holdTargetId) return;

         const emp = payrollEmployees.find(e => String(e.id) === String(holdTargetId));
         const currentId = holdTargetId;
         const currentReason = holdCategory === 'Exit Process'
            ? `Exit Process${holdReason.trim() ? ` — ${holdReason.trim()}` : ''}`
            : `Compliance / Regulatory Hold${holdCategory ? ` — ${holdCategory === 'Others' ? (holdReason.trim() || 'Others') : `${holdCategory}${holdReason.trim() ? ` — ${holdReason.trim()}` : ''}`}` : ''}`;

         // Update UI immediately
         setShowHoldModal(false);
         setHoldTargetId(null);
         setHoldReason('');
         setHoldType('');
         setHoldCategory('');
         setIsHoldLocked(false);
         setPayrollEmployees(prev => prev.map(e =>
            String(e.id) === String(currentId) ? { ...e, payrollStatus: 'On Hold', holdReason: currentReason, holdMonth: selectedPayrollMonth } : e
         ));
         setExitEmployees(prev => prev.map(e =>
            String(e.id) === String(currentId) ? { ...e, isOnHold: true } : e
         ));

         // Persist to DB in background (best-effort)
         if (emp) {
            supabase.from('employees').update({ payroll_status: 'On Hold', hold_reason: currentReason }).eq('eid', emp.employee_id)
               .then(({ error }) => { if (error) console.error('Error confirming hold:', error); });
            saveHoldMonth(emp.employee_id, selectedPayrollMonth);
         }
      };

      const handleHoldAgain = async (id: string) => {
         const emp = payrollEmployees.find(e => e.id === id);
         if (!emp) return;

         // Update UI immediately (it was previously released, so it becomes On Hold again)
         setPayrollEmployees(prev => prev.map(e =>
            e.id === id ? { ...e, payrollStatus: 'On Hold', holdReason: 'Restored Hold' } : e
         ));

         // Remove from selected IDs (because it is on hold, so it shouldn't be in the payroll run)
         setSelectedEmpIds(prev => prev.filter(empId => empId !== id));

         // Persist status change to DB
         supabase.from('employees').update({ payroll_status: 'On Hold', hold_reason: 'Restored Hold' }).eq('eid', emp.employee_id)
            .then(({ error }) => { if (error) console.error('Error holding again:', error); });

         // Also delete from payroll_adjustments if there's a current run
         if (currentRunId) {
            await supabase.from('payroll_adjustments')
               .delete()
               .match({ payroll_run_id: currentRunId, employee_id: id });
            await fetchAdjustments();
         }
      };

      const toggleSelection = (id: string) => {
         setSelectedEmpIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
      };

      const toggleSelectAll = () => {
         if (selectedEmpIds.length === filteredEmployees.length) {
            setSelectedEmpIds([]);
         } else {
            setSelectedEmpIds(filteredEmployees.map(e => e.id));
         }
      };

      const bulkAction = (action: 'Hold' | 'Eligible') => {
         setPayrollEmployees(prev => prev.map(e => {
            if (selectedEmpIds.includes(e.id)) {
               return { ...e, payrollStatus: action === 'Hold' ? 'On Hold' : 'Eligible' };
            }
            return e;
         }));
         setSelectedEmpIds([]);
      };

      // Mock Data
      const defaultAttendanceData = [
         { id: 1, name: 'Priya Sharma', days: 22, leaves: 0, lop: 0, pendingLeaves: 0, absent: 0, paidLeaves: 0, unpaidLeaves: 0 },
         { id: 2, name: 'Arjun Mehta', days: 20, leaves: 0, lop: 2, pendingLeaves: 1, absent: 2, paidLeaves: 0, unpaidLeaves: 2 },
         { id: 3, name: 'Rohan Desai', days: 21, leaves: 1, lop: 0, pendingLeaves: 0, absent: 1, paidLeaves: 1, unpaidLeaves: 0 },
         { id: 4, name: 'Neha Kapoor', days: 18, leaves: 0, lop: 4, pendingLeaves: 1, absent: 4, paidLeaves: 0, unpaidLeaves: 4 },
         { id: 5, name: 'Vikram Singh', days: 21, leaves: 0, lop: 1, pendingLeaves: 0, absent: 1, paidLeaves: 0, unpaidLeaves: 1 },
         { id: 6, name: 'Ananya Iyer', days: 22, leaves: 0, lop: 0, pendingLeaves: 0, absent: 0, paidLeaves: 0, unpaidLeaves: 0 },
         { id: 7, name: 'Rahul Verma', days: 19, leaves: 2, lop: 1, pendingLeaves: 1, absent: 3, paidLeaves: 2, unpaidLeaves: 1 },
         { id: 8, name: 'Sanya Malhotra', days: 22, leaves: 0, lop: 0, pendingLeaves: 0, absent: 0, paidLeaves: 0, unpaidLeaves: 0 },
         { id: 9, name: 'Amit Shah', days: 20, leaves: 1, lop: 1, pendingLeaves: 0, absent: 2, paidLeaves: 1, unpaidLeaves: 1 },
         { id: 10, name: 'Kavita Reddy', days: 21, leaves: 0, lop: 1, pendingLeaves: 1, absent: 1, paidLeaves: 0, unpaidLeaves: 1 },
      ];

      const attendanceData = (isImportedPayroll
         ? importedPayrollData.map((item, idx) => ({
              id: `imported-${idx}`,
              name: String(item['Employee Name'] || ''),
              employee_id: String(item['Employee Code'] || `IMP${String(idx + 1).padStart(3, '0')}`),
              days: parseFloat(item['Present Days']) || 0,
              absent: parseFloat(item['Absent Days']) || 0,
              paidLeaves: parseFloat(item['Paid Leaves']) || 0,
              unpaidLeaves: parseFloat(item['Unpaid Leaves']) || 0,
              lop: parseFloat(item['LOP Days']) || 0,
              leaves: parseFloat(item['Paid Leaves']) || 0,
              pendingLeaves: 0,
              payableDays: parseFloat(item['Payable Days']) || 0,
              holdMonth: '',
           }))
         : payrollType === 'F&F Settlement'
            ? runEmployees.map(e => ({
               id: e.id,
               name: `${e.first_name} ${e.last_name}`,
               employee_id: e.employee_id,
               days: 20, leaves: 0, lop: 0, pendingLeaves: 0,
               absent: 2, paidLeaves: 1, unpaidLeaves: 1,
               lwd: '15/11/2025',
               holdMonth: (e as any).holdMonth
            }))
            : runEmployees.map((e, index) => {
               const mock = defaultAttendanceData[index % defaultAttendanceData.length] || { days: 22, leaves: 0, lop: 0, pendingLeaves: 0, absent: 0, paidLeaves: 0, unpaidLeaves: 0 };
               return {
                  id: e.id,
                  name: `${e.first_name} ${e.last_name}`,
                  employee_id: e.employee_id,
                  days: mock.days,
                  leaves: mock.leaves,
                  lop: mock.lop,
                  pendingLeaves: mock.pendingLeaves,
                  absent: mock.absent,
                  paidLeaves: mock.paidLeaves,
                  unpaidLeaves: mock.unpaidLeaves,
                  holdMonth: (e as any).holdMonth
               };
            })).filter(row => runEmployeeIds.has(String(row.id)));

      const handleExport = () => {
         const headers = ["Employee Name", "Working Days", "Present Days", "Absent", "Paid Leaves", "Unpaid Leaves", "LOP Days", "Payable Days"];
         const data = attendanceData.map(row => [
            row.name,
            22,
            row.days,
            (row as any).absent || 0,
            (row as any).paidLeaves || 0,
            (row as any).unpaidLeaves || 0,
            row.lop || 0,
            row.days + (row.leaves || 0)
         ]);
         const csvContent = [headers, ...data].map(e => e.join(",")).join("\n");
         const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
         const url = URL.createObjectURL(blob);
         const link = document.createElement("a");
         link.setAttribute("href", url);
         link.setAttribute("download", `attendance_data_${new Date().toISOString().split('T')[0]}.csv`);
         link.style.visibility = 'hidden';
         document.body.appendChild(link);
         link.click();
         document.body.removeChild(link);
      };

      const filteredAdjustments = adjustments.filter(row =>
         row.name.toLowerCase().includes(adjustmentSearch.toLowerCase())
      );

      const uniqueCustomComponentNames = useMemo(() => {
         const names = new Set<string>();
         adjustments.forEach(row => {
            (row.customComponents || []).forEach((comp: any) => {
               names.add(comp.name);
            });
         });
         return Array.from(names).sort();
      }, [adjustments]);

      // Derived Summary
      const summary = {
         bonus: adjustments.reduce((s, i) => s + i.bonus, 0),
         expenseReimb: adjustments.reduce((s, i) => s + i.expenseReimbursement, 0),
         loanRecovery: adjustments.reduce((s, i) => s + i.loanRecovery, 0),
         salaryAdvance: adjustments.reduce((s, i) => s + i.salaryAdvanceRecovery, 0),
         arrears: adjustments.reduce((s, i) => s + i.arrears, 0),
         lopReversal: adjustments.reduce((s, i) => s + i.lopReversal, 0),
         tds: adjustments.reduce((s, i) => s + i.actualTds, 0),
      };
      const netImpact = summary.bonus + summary.expenseReimb + summary.arrears + summary.lopReversal - summary.loanRecovery - summary.salaryAdvance - summary.tds;

      const onHoldTotalNetPayout = adjustments.filter(row => payrollEmployees.find(e => e.id === row.id)?.payrollStatus === 'On Hold').reduce((sum, row) => {
         const customEarnings = (row.customComponents || []).filter((c: any) => c.type === 'Earning').reduce((s: number, c: any) => s + c.amount, 0);
         const customDeductions = (row.customComponents || []).filter((c: any) => c.type === 'Deduction').reduce((s: number, c: any) => s + c.amount, 0);
         const netPay = row.gross + row.bonus + row.arrears + row.expenseReimbursement - row.loanRecovery - row.salaryAdvanceRecovery - row.actualTds - row.lop + row.lopReversal + (row.leaveEncashment || 0) + row.other + customEarnings - customDeductions;
         return sum + netPay;
      }, 0);

      const formatLakh = (val: number) => {
         return Math.abs(val).toLocaleString('en-IN');
      }

      // Step 4 Review: the same employees (and Step 3 amounts) as Steps 1–3
      const previewEmployees = adjustments.map(row => ({
         ...row,
         role: runEmployees.find(e => String(e.id) === String(row.id))?.designation || '',
      }));

      const renderStepContent = () => {
         switch (currentStep) {
            case 1: { // PERIOD & SCOPE + EMPLOYEES
               const isPayrollPeriodType = payrollType === 'Regular Monthly Payroll' || payrollType === 'F&F Settlement' || payrollType === 'F&F Settlement Period';
               const isTableLoaded = Boolean(payrollType && (payrollType === 'On-hold Payroll' || selectedPayrollMonth) && selectedBUs.length > 0);
               const showExcludeButton = payrollType === 'Regular Monthly Payroll' && !readOnly;
               const canExclude = showExcludeButton && isTableLoaded && !(processingMode === 'manual' && !manualImportDone);
               const toggleExcludeSelection = (id: string) =>
                  setExcludeSelection(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
               const closeExcludeMode = () => {
                  setIsExcludeMode(false);
                  setExcludeSelection([]);
               };
               const applyExclusion = () => {
                  setExcludedEmpIds(excludeSelection);
                  closeExcludeMode();
               };
               const visibleIds = filteredEmployees.map(e => String(e.id));
               const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => excludeSelection.includes(id));
               const tableColCount = 5
                  + ((payrollType === 'F&F Settlement' || payrollType === 'On-hold Payroll') ? 1 : 0)
                  + (payrollType === 'On-hold Payroll' ? 1 : 0)
                  + (isExcludeMode ? 1 : 0);

               return (
                  <div className="w-full space-y-6">
                     {/* Top Fields Grid */}
                     <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                        {/* Select Payroll Type */}
                        <div className="flex flex-col gap-1.5 text-left">
                           <label className="text-[10px] font-bold text-slate-400 uppercase">Payroll Type <span className="text-red-500">*</span></label>
                           <div className="relative">
                              <select
                                 disabled={readOnly}
                                 value={payrollType}
                                 onChange={(e) => {
                                    setPayrollType(e.target.value);
                                    if (e.target.value !== 'On-hold Payroll') {
                                       onTypeChange?.(e.target.value === 'Regular Monthly Payroll' ? 'Regular Monthly' : 'F&F Settlement');
                                    }
                                 }}
                                 className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] disabled:bg-slate-50 appearance-none cursor-pointer pr-10 text-sm"
                              >
                                 <option value="Regular Monthly Payroll">Regular Monthly Payroll</option>
                                 <option value="F&F Settlement">F&F Settlement</option>
                                 <option value="On-hold Payroll">On-hold Payroll</option>
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                           </div>
                        </div>

                        {/* Select Month */}
                        {payrollType !== 'On-hold Payroll' && (
                           <div className="flex flex-col gap-1.5 text-left">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">{isPayrollPeriodType ? 'Payroll Period' : 'Select Month'} <span className="text-red-500">*</span></label>
                              <div className="relative">
                                 <select
                                    disabled={readOnly}
                                    value={selectedPayrollMonth}
                                    onChange={(e) => setSelectedPayrollMonth(e.target.value)}
                                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] disabled:bg-slate-50 appearance-none cursor-pointer pr-10 text-sm"
                                 >
                                    <option value="">Select Month</option>
                                    {payrollMonthsList.map(month => (
                                       <option key={month} value={month}>{month}</option>
                                    ))}
                                 </select>
                                 <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                              </div>
                           </div>
                        )}

                        {/* Select Business Unit */}
                        <div className="flex flex-col gap-1.5 text-left">
                           <label className="text-[10px] font-bold text-slate-400 uppercase">Business Unit <span className="text-red-500">*</span></label>
                           <div className="relative">
                              <MultiSelect
                                 label="Select business unit"
                                 options={availableBUs}
                                 selected={selectedBUs}
                                 onChange={setSelectedBUs}
                                 disabled={readOnly}
                              />
                           </div>
                        </div>

                        {/* Select Employment Status */}
                        <div className="flex flex-col gap-1.5 text-left">
                           <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                              Employment Status
                              <span className="group relative flex items-center normal-case">
                                 <Info size={12} className="text-slate-400 cursor-help hover:text-[#444CE7] transition-colors" />
                                 <span className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 bg-slate-800 text-white text-[11px] font-normal leading-relaxed rounded-lg shadow-xl z-50">
                                    Process payroll only for employees with the selected employment status (Intern, Probation or Confirmed). You can select more than one. Leave it blank to include all employees.
                                    <span className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-slate-800" />
                                 </span>
                              </span>
                           </label>
                           <div className="relative">
                              <MultiSelect
                                 label="Select employment status"
                                 options={EMPLOYMENT_STATUSES}
                                 selected={employmentStatuses}
                                 onChange={setEmploymentStatuses}
                                 disabled={readOnly}
                              />
                           </div>
                        </div>
                     </div>

                     {/* Select Employees Container */}
                     <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[700px]">
                        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                           <h3 className="text-sm font-bold text-slate-800 uppercase flex items-center gap-2">
                              Select Employees
                           </h3>
                           <div className="flex items-center gap-2">
                              {/* Exclude Employees (multi-select, same pattern as Publish Form-16) */}
                              {showExcludeButton && (
                                 <button
                                    type="button"
                                    disabled={!canExclude}
                                    onClick={() => {
                                       if (isExcludeMode) {
                                          closeExcludeMode();
                                       } else {
                                          setExcludeSelection(excludedEmpIds);
                                          setIsExcludeMode(true);
                                       }
                                    }}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed ${isExcludeMode
                                       ? 'bg-rose-600 text-white border border-rose-600 ring-2 ring-rose-200'
                                       : 'bg-white text-rose-600 border border-rose-300 hover:bg-rose-50'
                                       }`}
                                 >
                                    <UserMinus size={14} />
                                    Exclude Employees{excludedEmpIds.length > 0 ? ` (${excludedEmpIds.length})` : ''}
                                 </button>
                              )}
                              {showExcludeButton && (
                                 <span className="group relative flex items-center">
                                    <Info size={14} className="text-slate-400 cursor-help hover:text-[#444CE7] transition-colors" />
                                    <span className="invisible group-hover:visible absolute top-full left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap px-2.5 py-1.5 bg-slate-800 text-white text-[11px] font-normal rounded-lg shadow-xl z-50">
                                       Selected employees will be left out of this payroll run.
                                       <span className="absolute bottom-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-b-slate-800" />
                                    </span>
                                 </span>
                              )}

                              {/* Processing Mode Selection Button */}
                              <div className="relative">
                                 <select
                                    value={processingMode}
                                    onChange={(e) => {
                                       setProcessingMode(e.target.value as 'automatic' | 'manual');
                                       if (e.target.value === 'manual') {
                                          setManualImportStep(1);
                                          setManualImportDone(false);
                                       }
                                    }}
                                    className="px-3 py-1.5 bg-white border border-[#444CE7] text-slate-700 rounded-lg text-xs font-semibold hover:border-[#3538CD] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] cursor-pointer shadow-sm appearance-none pr-8 flex items-center gap-1.5"
                                 >
                                    <option value="automatic">Auto-Process Payroll</option>
                                    <option value="manual">Manual Import</option>
                                 </select>
                                 <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                              </div>

                              {/* Hidden for now - preserved for future use */}
                              {/* 
                              {payrollType === 'Regular Monthly Payroll' && (
                                 <button onClick={() => setShowImportEmployeesModal(true)} className="flex items-center gap-2 px-3 py-1.5 bg-[#444CE7] text-white rounded-lg text-xs font-bold hover:bg-[#3538CD] transition-all shadow-sm">
                                    <Upload size={14} /> Import
                                 </button>
                              )} 
                              */}
                              <button type="button" className="p-1.5 hover:bg-slate-100 rounded-md text-slate-400 transition-colors">
                                 <Maximize2 size={16} />
                              </button>
                           </div>
                        </div>

                        <div className="p-4 border-b border-slate-100">
                           <div className="relative">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                              <input
                                 type="text"
                                 value={empSearch}
                                 onChange={(e) => setEmpSearch(e.target.value)}
                                 placeholder="Search by name, email or code..."
                                 disabled={(processingMode === 'manual' && !manualImportDone) || !isTableLoaded}
                                 className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] disabled:bg-slate-50 disabled:text-slate-400"
                              />
                           </div>
                        </div>

                        {processingMode === 'manual' && !manualImportDone ? (
                           /* Manual Import Container - Matching Screenshot 2 */
                           <div className="flex-1 flex flex-col bg-white overflow-hidden animate-in fade-in duration-200">
                              {/* Top Stepper Header */}
                              <div className="border-b border-slate-100 py-4 px-6 bg-white shrink-0">
                                 <div className="flex items-center justify-center max-w-xl mx-auto relative">
                                    {/* Connecting Background Line */}
                                    <div className="absolute top-[15px] left-12 right-12 h-0.5 bg-slate-200 z-0" />

                                    {[
                                       { id: 1, label: 'Prepare' },
                                       { id: 2, label: 'Upload' },
                                       { id: 3, label: 'Results' }
                                    ].map((s) => {
                                       const isActive = manualImportStep === s.id;
                                       const isCompleted = manualImportStep > s.id;
                                       return (
                                          <div key={s.id} className="flex flex-col items-center gap-2 relative bg-white px-10 z-10">
                                             <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                                                isActive ? 'border-[#444CE7] bg-white ring-4 ring-[#444CE7]/10' :
                                                isCompleted ? 'border-[#444CE7] bg-[#444CE7] text-white' :
                                                'border-slate-200 bg-white text-slate-300'
                                             }`}>
                                                {isCompleted ? (
                                                   <Check size={16} strokeWidth={3} />
                                                ) : isActive ? (
                                                   <div className="w-3 h-3 bg-[#444CE7] rounded-full" />
                                                ) : (
                                                   <div className="w-2.5 h-2.5 bg-slate-200 rounded-full" />
                                                )}
                                             </div>
                                             <span className={`text-xs font-bold transition-all ${
                                                isActive ? 'text-[#444CE7] font-bold' :
                                                isCompleted ? 'text-[#444CE7]' :
                                                'text-slate-400 font-medium'
                                             }`}>
                                                {s.label}
                                             </span>
                                          </div>
                                       );
                                    })}
                                 </div>
                              </div>

                              {/* Step Content */}
                              {manualImportStep === 1 && (
                                 <div className="flex-1 p-8 flex flex-col justify-between overflow-y-auto">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 my-auto">
                                       {/* Left Side */}
                                       <div className="space-y-6 flex flex-col justify-center">
                                          <div className="text-sm text-slate-700 font-semibold">
                                             Download a{' '}
                                             <span
                                                onClick={handleDownloadManualSample}
                                                className="text-[#444CE7] font-bold hover:underline cursor-pointer"
                                             >
                                                Sample File
                                             </span>.
                                          </div>

                                          {/* Dashed Border Line */}
                                          <div className="border-b border-dashed border-slate-200 w-full" />

                                          <div className="space-y-4">
                                             <div
                                                onClick={() => manualFileInputRef.current?.click()}
                                                className="w-full py-3.5 text-center border border-[#444CE7]/30 bg-[#F4F5FF] hover:bg-[#EEF0FF] rounded-lg cursor-pointer transition-all flex items-center justify-center font-bold text-[#444CE7] text-sm shadow-sm"
                                             >
                                                Upload Excel File <span className="text-rose-500 ml-1">*</span>
                                                <input
                                                   type="file"
                                                   ref={manualFileInputRef}
                                                   onChange={handleManualFileChange}
                                                   className="hidden"
                                                   accept=".xlsx,.xls,.csv"
                                                />
                                             </div>

                                             {manualFile && (
                                                <div className="mt-2 text-xs text-slate-600 flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 p-2.5 rounded-lg animate-in fade-in">
                                                   <Check className="text-emerald-600 shrink-0" size={14} strokeWidth={3} />
                                                   Selected: <span className="font-semibold text-slate-800">{manualFile.name}</span>
                                                </div>
                                             )}

                                             <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer pt-2 select-none">
                                                <input
                                                   type="checkbox"
                                                   checked={considerSalaryAdjustmentsExcel}
                                                   onChange={(e) => setConsiderSalaryAdjustmentsExcel(e.target.checked)}
                                                   className="w-4 h-4 rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7]"
                                                />
                                                <span>Consider salary details from excel sheet</span>
                                                <div className="group relative flex items-center">
                                                   <Info size={13} className="text-slate-400 cursor-help hover:text-[#444CE7] transition-colors" />
                                                   <div className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-slate-800 text-white text-[11px] rounded-lg shadow-xl z-50 animate-in fade-in zoom-in-95 duration-200 font-normal leading-relaxed">
                                                      If unchecked, system will calculate salary details.
                                                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-slate-800" />
                                                   </div>
                                                </div>
                                             </label>

                                             <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer select-none">
                                                <input
                                                   type="checkbox"
                                                   checked={overrideExistingData}
                                                   onChange={(e) => setOverrideExistingData(e.target.checked)}
                                                   className="w-4 h-4 rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7]"
                                                />
                                                <span>Override existing data if present</span>
                                             </label>
                                          </div>
                                       </div>

                                       {/* Right Side - Instructions */}
                                       <div className="border-l border-slate-100 pl-12 flex flex-col justify-center space-y-4">
                                          <h4 className="font-bold text-slate-800 text-sm">Instructions:</h4>
                                          <ul className="space-y-3.5">
                                             {[
                                                "Do not change the column names provided in the sample Excel template.",
                                                "Columns indicated in red color are mandatory fields.",
                                                "Ensure to follow correct data types for each column.",
                                                "Once the import is complete, verify that the data has been accurately imported. Cross-check a few records to ensure consistency."
                                             ].map((text, i) => (
                                                <li key={i} className="flex gap-3 text-xs text-slate-600 leading-relaxed font-medium">
                                                   <span className="text-slate-400 transform translate-y-0.5 select-none">•</span>
                                                   <span>{text}</span>
                                                </li>
                                             ))}
                                          </ul>
                                       </div>
                                    </div>

                                    {/* Footer Action Buttons */}
                                    <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3 mt-6">
                                       <button
                                          type="button"
                                          onClick={handleManualNext}
                                          className="px-8 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-sm font-bold shadow-md shadow-indigo-100 transition-all cursor-pointer"
                                       >
                                          Next
                                       </button>
                                    </div>
                                 </div>
                              )}

                              {manualImportStep === 2 && (
                                 <div className="flex-1 p-8 flex flex-col items-center justify-center min-h-[350px]">
                                    {isManualUploading ? (
                                       <div className="w-full max-w-xl space-y-6 animate-in fade-in duration-300">
                                          <div className="bg-indigo-50/50 border border-indigo-200 rounded-xl p-4 flex items-start gap-3.5 shadow-sm">
                                             <div className="p-1 bg-indigo-100 rounded-full text-indigo-600 shrink-0 mt-0.5">
                                                <Info size={18} />
                                             </div>
                                             <div className="text-sm text-indigo-900 leading-relaxed font-medium">
                                                We're currently uploading your file <span className="font-bold font-mono">'{manualFile?.name || 'payroll_data.xlsx'}'</span>.
                                                <br />
                                                <span className="text-indigo-600 font-normal mt-0.5 block">Please be patient while we fully process your data. This could take some time to complete.</span>
                                             </div>
                                          </div>

                                          <div className="space-y-2">
                                             <div className="flex justify-between text-xs font-bold text-slate-500 uppercase">
                                                <span>Uploading & Processing</span>
                                                <span>{manualUploadProgress}%</span>
                                             </div>
                                             <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                                <div
                                                   className="h-full bg-[#444CE7] rounded-full transition-all duration-150"
                                                   style={{ width: `${manualUploadProgress}%` }}
                                                />
                                             </div>
                                          </div>
                                       </div>
                                    ) : (
                                       <div className="text-center space-y-4">
                                          <p className="text-sm font-semibold text-slate-700">Ready to process uploaded file.</p>
                                          <button onClick={handleManualNext} className="px-6 py-2 bg-[#444CE7] text-white font-bold rounded-lg text-sm">Start Processing</button>
                                       </div>
                                    )}
                                 </div>
                              )}

                              {manualImportStep === 3 && (
                                 <div className="flex-1 p-8 flex flex-col space-y-6 overflow-y-auto max-w-5xl mx-auto w-full animate-in fade-in duration-300">
                                    {/* Top Success Banner */}
                                    <div className="w-full bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3.5 shadow-sm">
                                       <div className="p-1 bg-emerald-100 rounded-full text-emerald-600 shrink-0">
                                          <CheckCircle size={18} />
                                       </div>
                                       <div className="text-sm font-semibold text-emerald-800">
                                          All records imported successfully!
                                       </div>
                                    </div>

                                    {/* Summary Cards */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                       <div className="border border-slate-200 bg-white rounded-xl p-6 flex items-center gap-5 shadow-sm">
                                          <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100/50 shrink-0">
                                             <Check size={24} strokeWidth={3} />
                                          </div>
                                          <div className="text-sm font-bold text-slate-700 leading-tight">
                                             {manualParsedData.length > 0 ? manualParsedData.length : 2} record(s) imported successfully.
                                          </div>
                                       </div>

                                       <div className="border border-slate-200 bg-white rounded-xl p-6 flex items-center gap-5 shadow-sm">
                                          <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 border border-rose-100/50 shrink-0">
                                             <X size={24} strokeWidth={3} />
                                          </div>
                                          <div className="text-sm font-bold text-slate-700 leading-tight">
                                             0 record(s) failed to import.
                                          </div>
                                       </div>
                                    </div>

                                    {/* Table Preview */}
                                    <div className="flex-1 flex flex-col space-y-3">
                                       <h4 className="text-sm font-bold text-slate-800">Imported Employee Data:</h4>
                                       <div className="border border-slate-200 bg-white rounded-xl overflow-hidden shadow-sm">
                                          <div className="overflow-x-auto overflow-y-auto max-h-[220px]">
                                             <table className="w-full text-left text-xs border-collapse table-auto">
                                                <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 sticky top-0 z-10 border-b border-slate-200 tracking-wider">
                                                   <tr>
                                                      {manualParsedHeaders.map((header, i) => (
                                                         <th key={i} className="px-4 py-3 whitespace-nowrap">{header}</th>
                                                      ))}
                                                   </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                   {manualParsedData.map((row, i) => (
                                                      <tr key={i} className="hover:bg-slate-50 transition-colors">
                                                         {manualParsedHeaders.map((header, j) => {
                                                            const val = row[header];
                                                            return (
                                                               <td key={j} className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">
                                                                  {val !== undefined && val !== null ? String(val) : '-'}
                                                               </td>
                                                            );
                                                         })}
                                                      </tr>
                                                   ))}
                                                </tbody>
                                             </table>
                                          </div>
                                       </div>
                                    </div>

                                    {/* Footer Action Buttons */}
                                    <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                                       <div className="flex items-center gap-3">
                                          <button
                                             type="button"
                                             onClick={() => {
                                                setManualImportDone(true);
                                             }}
                                             className="px-8 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-sm font-bold shadow-md shadow-indigo-100 transition-all cursor-pointer"
                                          >
                                             Done
                                          </button>
                                       </div>
                                    </div>
                                 </div>
                              )}
                           </div>
                        ) : isTableLoaded ? (
                           <>
                              {/* Exclude selection banner */}
                              {isExcludeMode && (
                                 <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-1">
                                    <div className="text-xs font-bold text-slate-800">
                                       {excludeSelection.length < 10 ? `0${excludeSelection.length}` : excludeSelection.length}{' '}
                                       Employee{excludeSelection.length === 1 ? '' : 's'} Selected
                                    </div>
                                    <div className="flex items-center gap-2">
                                       {(excludeSelection.length > 0 || excludedEmpIds.length > 0) && (
                                          <button
                                             type="button"
                                             onClick={applyExclusion}
                                             className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center gap-1.5"
                                          >
                                             <UserMinus size={13} />
                                             {excludeSelection.length > 0 ? 'Exclude' : 'Include All'}
                                          </button>
                                       )}
                                       <button
                                          type="button"
                                          onClick={closeExcludeMode}
                                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg shadow-sm transition-all"
                                       >
                                          Cancel
                                       </button>
                                    </div>
                                 </div>
                              )}

                              {/* Summary of already-excluded employees */}
                              {!isExcludeMode && excludedEmpIds.length > 0 && (
                                 <div className="px-4 py-2.5 bg-rose-50/60 border-b border-rose-100 flex items-center justify-between gap-4 text-xs">
                                    <span className="text-rose-700 font-medium">
                                       <span className="font-bold">{excludedEmpIds.length}</span> employee{excludedEmpIds.length === 1 ? '' : 's'} excluded from this payroll run. They won't appear in the next steps.
                                    </span>
                                    {!readOnly && (
                                       <button
                                          type="button"
                                          onClick={() => setExcludedEmpIds([])}
                                          className="font-bold text-rose-700 hover:underline shrink-0"
                                       >
                                          Include all
                                       </button>
                                    )}
                                 </div>
                              )}

                              <div className="flex-1 overflow-y-auto">
                                 <table className="w-full text-left text-sm border-collapse">
                                    <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500 sticky top-0 z-10 border-b border-slate-200">
                                       <tr>
                                          {isExcludeMode && (
                                             <th className="px-4 py-3 w-10">
                                                <input
                                                   type="checkbox"
                                                   checked={allVisibleSelected}
                                                   disabled={visibleIds.length === 0}
                                                   onChange={(e) => {
                                                      setExcludeSelection(prev => e.target.checked
                                                         ? [...new Set([...prev, ...visibleIds])]
                                                         : prev.filter(id => !visibleIds.includes(id)));
                                                   }}
                                                   className="w-4 h-4 rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                                   title="Select all employees"
                                                />
                                             </th>
                                          )}
                                          {(payrollType === 'F&F Settlement' || payrollType === 'On-hold Payroll') && (
                                             <th className="px-4 py-3 w-10">
                                                <input
                                                   type="checkbox"
                                                   checked={selectedEmpIds.length === filteredEmployees.length && filteredEmployees.length > 0}
                                                   onChange={(e) => {
                                                      if (e.target.checked) {
                                                         setSelectedEmpIds(filteredEmployees.map(emp => emp.id));
                                                      } else {
                                                         setSelectedEmpIds([]);
                                                      }
                                                   }}
                                                   className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer"
                                                />
                                             </th>
                                          )}
                                          <th className="px-4 py-3">Employee Name</th>
                                          <th className="px-4 py-3">Employee ID</th>
                                          {payrollType === 'On-hold Payroll' && (
                                             <th className="px-4 py-3">Hold Month</th>
                                          )}
                                          <th className="px-4 py-3">Status</th>
                                          <th className="px-4 py-3">Designation</th>
                                          <th className="px-4 py-3">Department</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                       {filteredEmployees.slice((empPage - 1) * empRowsPerPage, empPage * empRowsPerPage).map(emp => (
                                          <tr
                                             key={emp.id}
                                             onClick={isExcludeMode ? () => toggleExcludeSelection(String(emp.id)) : undefined}
                                             className={`hover:bg-slate-50 transition-colors group ${isExcludeMode ? 'cursor-pointer' : ''} ${isExcludeMode && excludeSelection.includes(String(emp.id))
                                                ? 'bg-indigo-50/40 hover:bg-indigo-50/60'
                                                : !isExcludeMode && isEmpExcluded(emp)
                                                   ? 'bg-slate-50 opacity-60'
                                                   : emp.payrollStatus === 'On Hold' && payrollType !== 'On-hold Payroll' ? 'bg-amber-200 hover:bg-amber-300 opacity-90' : selectedEmpIds.includes(emp.id) ? 'bg-sky-50/30' : ''}`}
                                          >
                                             {isExcludeMode && (
                                                <td className="px-4 py-3 w-10" onClick={(e) => e.stopPropagation()}>
                                                   <input
                                                      type="checkbox"
                                                      checked={excludeSelection.includes(String(emp.id))}
                                                      onChange={() => toggleExcludeSelection(String(emp.id))}
                                                      className="w-4 h-4 rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7] cursor-pointer"
                                                      title="Select employee to exclude"
                                                   />
                                                </td>
                                             )}
                                             {(payrollType === 'F&F Settlement' || payrollType === 'On-hold Payroll') && (
                                                <td className="px-4 py-3 w-10">
                                                   <input
                                                      type="checkbox"
                                                      checked={selectedEmpIds.includes(emp.id)}
                                                      onChange={(e) => {
                                                         if (e.target.checked) {
                                                            setSelectedEmpIds(prev => [...prev, emp.id]);
                                                         } else {
                                                            setSelectedEmpIds(prev => prev.filter(id => id !== emp.id));
                                                         }
                                                      }}
                                                      className="w-4 h-4 rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7] cursor-pointer"
                                                   />
                                                </td>
                                             )}
                                             <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                   <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-500 overflow-hidden">
                                                      <img src={emp.avatar_url} alt="" className="w-full h-full object-cover" />
                                                   </div>
                                                   <div className="flex items-center gap-2">
                                                      <div className="font-semibold text-slate-800">{emp.first_name} {emp.last_name}</div>
                                                      {!isExcludeMode && isEmpExcluded(emp) && (
                                                         <span className="px-1.5 py-0.5 rounded border border-rose-200 bg-rose-50 text-rose-700 text-[10px] font-bold uppercase tracking-wider">Excluded</span>
                                                      )}
                                                   </div>
                                                </div>
                                             </td>
                                             <td className="px-4 py-3 text-slate-400 font-bold uppercase tracking-tight text-[10px]">{emp.employee_id}</td>
                                             {payrollType === 'On-hold Payroll' && (
                                                <td className="px-4 py-3 text-slate-600 font-medium">{(emp as any).holdMonth || '-'}</td>
                                             )}
                                             <td className="px-4 py-3">
                                                {emp.employment_status ? (
                                                   <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${EMPLOYMENT_STATUS_BADGE[emp.employment_status] || 'bg-slate-50 text-slate-500 border-slate-100'}`}>
                                                      {emp.employment_status}
                                                   </span>
                                                ) : (
                                                   <span className="text-slate-400">—</span>
                                                )}
                                             </td>
                                             <td className="px-4 py-3 text-slate-600 font-medium">{emp.designation}</td>
                                             <td className="px-4 py-3 text-slate-500">{emp.department}</td>
                                          </tr>
                                       ))}
                                       {filteredEmployees.length === 0 && (
                                          <tr>
                                             <td colSpan={tableColCount} className="px-6 py-12 text-center text-slate-400 italic">
                                                {empSearch ? `No employees found matching "${empSearch}"` : 'No employees found for the selected filters'}
                                             </td>
                                          </tr>
                                       )}
                                    </tbody>
                                 </table>
                              </div>

                              {/* Pagination Controls */}
                              {filteredEmployees.length > empRowsPerPage && (
                                 <div className="px-6 py-4 bg-white border-t border-slate-100 flex items-center justify-between">
                                    <div className="text-xs text-slate-500">
                                       Showing <span className="font-bold text-slate-700">{((empPage - 1) * empRowsPerPage) + 1}</span> to <span className="font-bold text-slate-700">{Math.min(empPage * empRowsPerPage, filteredEmployees.length)}</span> of <span className="font-bold text-slate-700">{filteredEmployees.length}</span> employees
                                    </div>
                                    <div className="flex items-center gap-2">
                                       <button
                                          onClick={() => setEmpPage(prev => Math.max(1, prev - 1))}
                                          disabled={empPage === 1}
                                          className={`p-2 rounded-lg border transition-all ${empPage === 1 ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-600 hover:border-sky-500 hover:text-sky-600'}`}
                                       >
                                          <ChevronLeft size={16} />
                                       </button>
                                       <div className="flex items-center gap-1">
                                          {Array.from({ length: Math.ceil(filteredEmployees.length / empRowsPerPage) }).map((_, i) => (
                                             <button
                                                key={i}
                                                onClick={() => setEmpPage(i + 1)}
                                                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${empPage === i + 1 ? 'bg-sky-600 text-white shadow-md shadow-sky-100' : 'text-slate-500 hover:bg-slate-50'}`}
                                             >
                                                {i + 1}
                                             </button>
                                          ))}
                                       </div>
                                       <button
                                          onClick={() => setEmpPage(prev => Math.min(Math.ceil(filteredEmployees.length / empRowsPerPage), prev + 1))}
                                          disabled={empPage === Math.ceil(filteredEmployees.length / empRowsPerPage)}
                                          className={`p-2 rounded-lg border transition-all ${empPage === Math.ceil(filteredEmployees.length / empRowsPerPage) ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-600 hover:border-sky-500 hover:text-sky-600'}`}
                                       >
                                          <ChevronRight size={16} />
                                       </button>
                                    </div>
                                 </div>
                              )}
                           </>
                        ) : (
                           /* Empty state matching the screenshot */
                           <div className="flex-grow flex flex-col items-center justify-center p-8 bg-white select-none animate-in fade-in duration-200">
                              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center border border-slate-100 mb-4 shadow-inner">
                                 <FileX size={28} className="text-slate-400" />
                              </div>
                              <p className="text-sm font-semibold text-slate-500">
                                 Select Payroll Type, {isPayrollPeriodType ? 'Payroll Period' : 'Month'} and Business Unit to load employees
                              </p>
                           </div>
                        )}
                     </div>
                  </div>
               );
            }

            case 2: // ATTENDANCE
               return (
                  <div className="w-full space-y-6">
                     <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-slate-800">Attendance & Time Data</h3>
                     </div>

<div className="flex flex-wrap gap-4">
                         <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-4 shadow-sm relative overflow-hidden group w-full sm:w-72">
                            <div className="absolute top-0 right-0 p-1 bg-amber-100/50 rounded-bl-lg">
                               <Clock size={14} className="text-amber-500" />
                            </div>
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-amber-600 shadow-sm border border-amber-100 shrink-0">
                               <AlertCircle size={24} />
                            </div>
                            <div>
                               <div className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Pending Leaves</div>
                               <div className="flex items-baseline gap-1.5">
                                  <span className="text-2xl font-black text-amber-900">{attendanceData.filter(row => row.pendingLeaves > 0).length}</span>
                                  <span className="text-xs font-bold text-amber-700/60 uppercase">Employees</span>
                               </div>
                            </div>
                         </div>

                         <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-4 shadow-sm relative overflow-hidden group w-full sm:w-72">
                            <div className="absolute top-0 right-0 p-1 bg-blue-100/50 rounded-bl-lg">
                               <FileText size={14} className="text-blue-500" />
                            </div>
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm border border-blue-100 shrink-0">
                               <AlertCircle size={24} />
                            </div>
                            <div>
                               <div className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">Pending AR Review</div>
                               <div className="flex items-baseline gap-1.5">
                                  <span className="text-2xl font-black text-blue-900">3</span>
                                  <span className="text-xs font-bold text-blue-700/60 uppercase">Employees</span>
                               </div>
                            </div>
                         </div>

                         <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center gap-4 shadow-sm relative overflow-hidden group w-full sm:w-72">
                            <div className="absolute top-0 right-0 p-1 bg-rose-100/50 rounded-bl-lg">
                               <AlertTriangle size={14} className="text-rose-500" />
                            </div>
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-rose-600 shadow-sm border border-rose-100 shrink-0">
                               <AlertCircle size={24} />
                            </div>
                            <div className="flex-1">
                               <div className="text-[10px] font-black text-rose-600 uppercase tracking-widest mb-1">Critical Payroll Issues</div>
                               <div className="flex items-baseline gap-1.5">
                                  <span className="text-2xl font-black text-rose-900">2</span>
                                  <span className="text-xs font-bold text-rose-700/60 uppercase">Employees</span>
                               </div>
                            </div>
                            <button
                               onClick={() => setShowCriticalIssuesPanel(true)}
                               className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-100 rounded-lg transition-colors shrink-0"
                               title="View Critical Issues"
                            >
                               <Eye size={18} />
                            </button>
                         </div>

                      </div>

                     <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex gap-3 w-full sm:w-auto">
                           {!readOnly && !(processingMode === 'manual' && considerAttendanceExcel) && (
                              <button
                                 onClick={handleExport}
                                 className="flex items-center gap-2 px-4 py-2 bg-indigo-50 border border-indigo-100 text-indigo-700 hover:bg-indigo-100 rounded-lg text-sm font-bold transition-colors"
                              >
                                 <Download size={16} /> Export
                              </button>
                           )}
                        </div>
                        {!readOnly && payrollType !== 'On-hold Payroll' && !isImportedPayroll && (
                           <button
                              onClick={() => {
                                 if (window.confirm('This will recalculate attendance and override the existing attendance data. Are you sure you want to proceed?')) {
                                    clearPayableDaysOverrides('all');
                                    alert('Attendance data has been recalculated successfully.');
                                 }
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#444CE7] text-[#444CE7] hover:bg-[#444CE7]/10 rounded-lg text-sm font-bold transition-colors ml-auto"
                           >
                              <RefreshCw size={16} /> Recalculate
                           </button>
                        )}
                     </div>

                     <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                        <table className="w-full text-sm text-left">
<thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                               <tr>
                                  <th className="px-6 py-3">Employee Name</th>
                                  <th className="px-4 py-3">Employee ID</th>
                                  {payrollType === 'On-hold Payroll' && <th className="px-4 py-3 whitespace-nowrap">Hold Month</th>}
                                  <th className="px-4 py-3 text-center">Present Days</th>
                                  <th className="px-4 py-3 text-center">Paid Leaves</th>
                                  <th className="px-4 py-3 text-center">Week Offs</th>
                                  <th className="px-4 py-3 text-center">Holidays</th>
                                  <th className="px-4 py-3 text-center">Unpaid Leaves</th>
                                  <th className="px-4 py-3 text-center">Absent</th>
                                  <th className="px-4 py-3 text-right">Payable Days</th>
                                  <th className="px-4 py-3 text-center">Actions</th>
                               </tr>
                            </thead>
<tbody className="divide-y divide-slate-100">
                               {attendanceData.slice((attPage - 1) * attRowsPerPage, attPage * attRowsPerPage).map((row) => {
                                  const payableDays = payableDaysOverrides[row.id] ?? (row.days + (row.leaves || 0));
                                  const isEditing = editingAttendanceId === row.id;
                                  return (
                                     <tr key={row.id} className={`hover:bg-slate-50 transition-colors ${row.pendingLeaves > 0 ? 'bg-amber-50/50' : ''}`}>
                                        <td className="px-6 py-3">
                                           <div className="flex items-center gap-2">
                                              <span className="font-medium text-slate-800">{row.name}</span>
                                              {row.pendingLeaves > 0 && (
                                                 <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[10px] font-bold uppercase tracking-wider border border-amber-200 shadow-sm animate-pulse">
                                                    <Clock size={10} /> Pending
                                                 </span>
                                              )}
                                           </div>
                                        </td>
                                        <td className="px-4 py-3 text-slate-400 font-bold uppercase tracking-tight text-[10px]">{(row as any).employee_id || `MI00${100 + Number(row.id)}`}</td>
                                        {payrollType === 'On-hold Payroll' && (
                                           <td className="px-4 py-3 text-slate-600 font-medium whitespace-nowrap">{(row as any).holdMonth || '-'}</td>
                                        )}
                                        <td className="px-4 py-3 text-center text-slate-600">{row.days}</td>
                                        <td className="px-4 py-3 text-center text-slate-600">{(row as any).paidLeaves ?? '-'}</td>
                                        <td className="px-4 py-3 text-center text-slate-600">{(row as any).weekOffs ?? 4}</td>
                                        <td className="px-4 py-3 text-center text-slate-600">{(row as any).holidays ?? 2}</td>
                                        <td className="px-4 py-3 text-center text-slate-600">{(row as any).unpaidLeaves ?? '-'}</td>
                                        <td className="px-4 py-3 text-center text-slate-600">{(row as any).absent ?? '-'}</td>
                                        <td className="px-4 py-3 text-right font-bold text-slate-800">
                                           {isEditing ? (
                                              <input
                                                 type="number"
                                                 value={editingPayableDays}
                                                 onChange={(e) => setEditingPayableDays(parseInt(e.target.value) || 0)}
                                                 onBlur={() => handleSavePayableDays(row.id)}
                                                 onKeyDown={(e) => e.key === 'Enter' && handleSavePayableDays(row.id)}
                                                 className="w-20 px-2 py-1 text-right border border-sky-500 rounded text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                 autoFocus
                                              />
                                           ) : (
                                              payableDays
                                           )}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                           {isEditing ? (
                                              <div className="flex items-center justify-center gap-1">
                                                 <button
                                                    onClick={() => handleSavePayableDays(row.id)}
                                                    className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                                                    title="Save"
                                                 >
                                                    <Check size={16} />
                                                 </button>
                                                 <button
                                                    onClick={handleCancelEditPayableDays}
                                                    className="p-1 text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                                    title="Cancel"
                                                 >
                                                    <X size={16} />
                                                 </button>
                                              </div>
                                           ) : (
                                              <div className="flex items-center justify-center gap-1">
                                                 <button
                                                    onClick={() => handleEditPayableDays(row.id, payableDays)}
                                                    className="p-1 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded transition-colors"
                                                    title="Edit payable days"
                                                 >
                                                    <Edit size={16} />
                                                 </button>
                                                 <button
                                                    onClick={() => handleRecalculateAttendance(row.id)}
                                                    className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                                                    title="Recalculate attendance"
                                                 >
                                                    <RefreshCw size={16} />
                                                 </button>
                                              </div>
                                           )}
                                        </td>
                                     </tr>
                                  );
                               })}
                            </tbody>
                        </table>
                        {attendanceData.length > attRowsPerPage && (
                           <div className="px-6 py-4 bg-white border-t border-slate-100 flex items-center justify-between">
                              <div className="text-xs text-slate-500">
                                 Showing <span className="font-bold text-slate-700">{((attPage - 1) * attRowsPerPage) + 1}</span> to <span className="font-bold text-slate-700">{Math.min(attPage * attRowsPerPage, attendanceData.length)}</span> of <span className="font-bold text-slate-700">{attendanceData.length}</span> employees
                              </div>
                              <div className="flex items-center gap-2">
                                 <button
                                    onClick={() => setAttPage(prev => Math.max(1, prev - 1))}
                                    disabled={attPage === 1}
                                    className={`p-2 rounded-lg border transition-all ${attPage === 1 ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-600 hover:border-sky-500 hover:text-sky-600'}`}
                                 >
                                    <ChevronLeft size={16} />
                                 </button>
                                 <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.ceil(attendanceData.length / attRowsPerPage) }).map((_, i) => (
                                       <button
                                          key={i}
                                          onClick={() => setAttPage(i + 1)}
                                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${attPage === i + 1 ? 'bg-sky-600 text-white shadow-md shadow-sky-100' : 'text-slate-500 hover:bg-slate-50'}`}
                                       >
                                          {i + 1}
                                       </button>
                                    ))}
                                 </div>
                                 <button
                                    onClick={() => setAttPage(prev => Math.min(Math.ceil(attendanceData.length / attRowsPerPage), prev + 1))}
                                    disabled={attPage === Math.ceil(attendanceData.length / attRowsPerPage)}
                                    className={`p-2 rounded-lg border transition-all ${attPage === Math.ceil(attendanceData.length / attRowsPerPage) ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-600 hover:border-sky-500 hover:text-sky-600'}`}
                                 >
                                    <ChevronRight size={16} />
                                 </button>
                              </div>
                           </div>
                        )}
                     </div>
                  </div>
               );

            case 3: // ADJUSTMENTS
               return (
                  <div className="flex flex-col h-full space-y-4">

<div className="grid grid-cols-1 md:grid-cols-4 xl:grid-cols-8 gap-3">
                         {payrollType !== 'On-hold Payroll' && (
                            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between transition-all hover:shadow-md group relative overflow-hidden">
                               <div className="absolute top-0 right-0 w-16 h-16 bg-amber-50 rounded-bl-full -mr-8 -mt-8 transition-all group-hover:scale-110"></div>
                               <div className="flex flex-col items-start w-full relative z-10">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-0.5 leading-tight">On-hold Employees</p>
                                  <div className="flex items-center gap-1.5">
                                     <p className="text-xl font-black text-amber-600">{totalOnHoldCount}</p>
                                     <button
                                        onClick={openOnHoldPanel}
                                        className="p-1 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded transition-colors"
                                        title="View On-hold Details"
                                     >
                                        <Eye size={16} />
                                     </button>
                                  </div>
                               </div>
                            </div>
                         )}
                        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between transition-all hover:shadow-md group relative overflow-hidden">
                           <div className="absolute top-0 right-0 w-16 h-16 bg-rose-50 rounded-bl-full -mr-8 -mt-8 transition-all group-hover:scale-110"></div>
                           <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 leading-tight relative z-10">Employees on Notice Period</p>
                              <p className="text-base font-bold text-rose-600 relative z-10">{exitEmployees.length}</p>
                           </div>
                           <button
                              onClick={() => setShowWizardExitPanel(true)}
                              className="mt-2 text-[10px] font-bold text-slate-400 hover:text-rose-600 flex items-center gap-1 transition-colors relative z-10"
                           >
                              <Eye size={12} /> View Details
                           </button>
                        </div>
                     </div>

                     <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                        <div className="relative flex-1 max-w-md">
                           <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                           <input
                              type="text"
                              placeholder="Search employee..."
                              value={adjustmentSearch}
                              onChange={(e) => setAdjustmentSearch(e.target.value)}
                              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all shadow-sm"
                           />
                        </div>
<div className="flex items-center gap-3">
                            {payrollType !== 'On-hold Payroll' && !isImportedPayroll && (
                               <>
                                  <button className="hidden flex items-center gap-2 px-4 py-2 bg-[#444CE7] text-white rounded-lg text-sm font-bold hover:bg-[#3538CD] transition-all shadow-sm">
                                     <Download size={16} /> Export
                                  </button>
                                  <button onClick={() => setShowImportEmployeesModal(true)} className="flex items-center gap-2 px-4 py-2 bg-[#444CE7] text-white rounded-lg text-sm font-bold hover:bg-[#3538CD] transition-all shadow-sm">
                                     <Upload size={16} /> Import
                                  </button>
                               </>
                            )}
                         </div>
                     </div>

                     {selectedStep3RowIds.length > 0 && (
                        <div className="flex items-center gap-3 bg-purple-50 border border-purple-100 px-4 py-3 rounded-xl text-purple-700 font-medium text-sm animate-in fade-in slide-in-from-top-1 duration-200 mb-3">
                           <span>{selectedStep3RowIds.length} employees selected</span>
                           <button
                              onClick={() => {
                                 setAdjustments(prev => prev.map(row => selectedStep3RowIds.includes(row.id) ? { ...row, isEditing: true } : row));
                              }}
                              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1"
                           >
                              <Edit size={12} /> Edit Selected
                           </button>
                           <button
                              onClick={() => {
                                 setAdjustments(prev => prev.map(row => selectedStep3RowIds.includes(row.id) ? { ...row, isEditing: false } : row));
                                 setSelectedStep3RowIds([]);
                              }}
                              className="px-3 py-1 bg-white hover:bg-slate-50 border border-purple-200 text-purple-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                           >
                              <CheckCircle size={12} /> Save Selected
                           </button>
                           <button
                              onClick={() => bulkSetHold(selectedStep3RowIds, true)}
                              className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-sm"
                           >
                              <PauseCircle size={12} /> Hold Selected
                           </button>
                           <button
                              onClick={() => bulkSetHold(selectedStep3RowIds, false)}
                              className="px-3 py-1 bg-white hover:bg-slate-50 border border-purple-200 text-purple-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                           >
                               <PlayCircle size={12} /> Unhold Selected
                            </button>
                         </div>
                      )}

                      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto shadow-sm flex-1 overflow-y-auto">
                        <table className="w-full text-sm text-left table-fixed min-w-[1800px]">
                           <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 sticky top-0 z-10 shadow-sm">
                              <tr>
<th className="px-4 py-3 w-48 text-left uppercase text-[10px] font-black tracking-wider sticky left-0 bg-slate-50 z-20">Employee Name</th>
                                  <th className="px-4 py-3 w-32 text-left uppercase text-[10px] font-black tracking-wider sticky left-48 bg-slate-50 z-20">Employee ID</th>
                                 <th className="px-2 py-3 text-right text-[10px] font-black text-indigo-500 uppercase w-24">Basic</th>
                                 <th className="px-2 py-3 text-right text-[10px] font-black text-indigo-500 uppercase w-24">HRA</th>
                                 <th className="px-2 py-3 text-right text-[10px] font-black text-indigo-500 uppercase w-32">Special Allow.</th>
                                 <th className="px-2 py-3 text-right text-[10px] font-black text-indigo-500 uppercase w-24">Transport</th>
                                 <th className="px-2 py-3 text-right w-28 text-slate-700 font-black uppercase text-[10px] tracking-wider">Gross Total</th>
                                 <th className="px-2 py-3 text-right text-emerald-600 w-24 uppercase text-[10px] font-black tracking-wider">LOP Reversal</th>
                                  <th className="px-2 py-3 text-right text-emerald-600 w-28 uppercase text-[10px] font-black tracking-wider">Leave Encashment</th>
                                 <th className="px-2 py-3 text-right w-24 uppercase text-[10px] font-black tracking-wider">Bonus</th>
                                 <th className="px-2 py-3 text-right w-40 uppercase text-[10px] font-black tracking-wider">Expense Reimbursement</th>
                                 <th className="px-2 py-3 text-right w-24 uppercase text-[10px] font-black tracking-wider">Arrears</th>
                                 <th className="px-2 py-3 text-right text-rose-600 w-28 uppercase text-[10px] font-black tracking-wider">Loan Recovery</th>
                                 <th className="px-2 py-3 text-right text-rose-600 w-32 uppercase text-[10px] font-black tracking-wider">Salary Advance Recovery</th>
                                 <th className="px-2 py-3 text-right w-24 uppercase text-[10px] font-black tracking-wider">TDS</th>
                                 {uniqueCustomComponentNames.map(name => (
                                    <th key={name} className="px-2 py-3 text-right w-28 uppercase text-[10px] font-black tracking-wider text-violet-600 bg-violet-50/30" title={name}>
                                       {name}
                                    </th>
                                 ))}
                                 <th className="px-4 py-3 text-right font-black bg-slate-100 w-32 uppercase text-[10px] tracking-wider">Final Gross</th>
                                 <th className="px-4 py-3 text-right font-black bg-emerald-50 text-emerald-700 w-32 uppercase text-[10px] tracking-wider">Net Pay</th>
                                 <th className="px-4 py-3 w-40 text-center uppercase text-[10px] font-black tracking-wider">Actions</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-slate-100 font-medium">
                              {filteredAdjustments.length > 0 ? filteredAdjustments.slice((adjPage - 1) * adjRowsPerPage, adjPage * adjRowsPerPage).map((row) => {
                                 const customEarnings = (row.customComponents || []).filter((c: any) => c.type === 'Earning').reduce((s: number, c: any) => s + c.amount, 0);
                                 const customDeductions = (row.customComponents || []).filter((c: any) => c.type === 'Deduction').reduce((s: number, c: any) => s + c.amount, 0);
                                 const total = row.gross + row.bonus + row.arrears + row.expenseReimbursement - row.loanRecovery - row.salaryAdvanceRecovery - row.actualTds - row.lop + row.lopReversal + (row.leaveEncashment || 0) + row.other + customEarnings - customDeductions;
                                 const isOnHold = payrollEmployees.find(e => e.id === row.id)?.payrollStatus === 'On Hold';
                                 return (
                                    <React.Fragment key={row.id}>
                                       <tr className={`transition-colors group ${isOnHold ? 'bg-amber-200 hover:bg-amber-300' : row.isEditing ? 'bg-purple-50/30' : 'hover:bg-slate-50/80'}`}>
<td className="px-4 py-3 text-slate-800 truncate sticky left-0 bg-white z-10">{row.name}</td>
                                           <td className="px-4 py-3 text-slate-400 font-bold uppercase tracking-tight text-[10px] sticky left-48 bg-white z-10">{row.employee_id}</td>
                                          {(row.salaryComponents || []).map((comp: any, idx: number) => (
                                             <td key={idx} className="px-2 py-3 text-right text-indigo-700 font-medium">₹{comp.amount.toLocaleString()}</td>
                                          ))}
                                          <td className="px-2 py-3 text-right text-slate-700 font-semibold">₹{row.gross.toLocaleString()}</td>
                                          <td className="px-2 py-3 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.lopReversal || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'lopReversal', e.target.value)}
                                                   className="w-full text-right p-1.5 border border-purple-200 rounded-lg text-emerald-600 font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                                                   placeholder="0"
                                                />
                                             ) : (
<span className="text-emerald-600">{row.lopReversal > 0 ? `₹${row.lopReversal.toLocaleString()}` : '-'}</span>
                                              )}
                                           </td>
<td className="px-2 py-3 text-right">
                                              {row.isEditing ? (
                                                 <input
                                                    type="number"
                                                    value={row.leaveEncashment || ''}
                                                    onChange={(e) => handleAdjustmentChange(row.id, 'leaveEncashment', e.target.value)}
                                                    className="w-full text-right p-1.5 border border-purple-200 rounded-lg text-emerald-600 font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                                                    placeholder="0"
                                                 />
                                              ) : (
                                                 <span className="text-emerald-600">{row.leaveEncashment > 0 ? `₹${row.leaveEncashment.toLocaleString()}` : '-'}</span>
                                              )}
                                           </td>
                                           <td className="px-2 py-3 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.bonus || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'bonus', e.target.value)}
                                                   className="w-full text-right p-1.5 border border-purple-200 rounded-lg text-slate-800 font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span>{row.bonus > 0 ? `₹${row.bonus.toLocaleString()}` : '-'}</span>
                                             )}
                                          </td>
                                          <td className="px-2 py-3 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.expenseReimbursement || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'expenseReimbursement', e.target.value)}
                                                   className="w-full text-right p-1.5 border border-purple-200 rounded-lg text-slate-800 font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span>{row.expenseReimbursement > 0 ? `₹${row.expenseReimbursement.toLocaleString()}` : '-'}</span>
                                             )}
                                          </td>
                                          <td className="px-2 py-3 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.arrears || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'arrears', e.target.value)}
                                                   className="w-full text-right p-1.5 border border-purple-200 rounded-lg text-slate-800 font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span>{row.arrears > 0 ? `₹${row.arrears.toLocaleString()}` : '-'}</span>
                                             )}
                                          </td>
                                          <td className="px-2 py-3 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.loanRecovery || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'loanRecovery', e.target.value)}
                                                   className="w-full text-right p-1.5 border border-purple-200 rounded-lg text-rose-600 font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-rose-600">{row.loanRecovery > 0 ? `- ₹${row.loanRecovery.toLocaleString()}` : '-'}</span>
                                             )}
                                          </td>
                                          <td className="px-2 py-3 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.salaryAdvanceRecovery || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'salaryAdvanceRecovery', e.target.value)}
                                                   className="w-full text-right p-1.5 border border-purple-200 rounded-lg text-rose-600 font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-rose-600">{row.salaryAdvanceRecovery > 0 ? `- ₹${row.salaryAdvanceRecovery.toLocaleString()}` : '-'}</span>
                                             )}
                                          </td>
                                          <td className="px-2 py-3 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.actualTds || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'actualTds', e.target.value)}
                                                   className="w-full text-right p-1.5 border border-purple-200 rounded-lg text-rose-600 font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-rose-600">₹{row.actualTds.toLocaleString()}</span>
                                             )}
                                          </td>
                                          {uniqueCustomComponentNames.map(name => {
                                             const comp = (row.customComponents || []).find((c: any) => c.name === name);
                                             return (
                                                <td key={name} className="px-2 py-3 text-right font-medium">
                                                   {row.isEditing ? (
                                                      <input
                                                         type="number"
                                                         value={comp ? comp.amount : ''}
                                                         onChange={(e) => handleCustomComponentChange(row.id, name, e.target.value)}
                                                         className={`w-full text-right p-1.5 border border-purple-200 rounded-lg font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all ${comp?.type === 'Deduction' ? 'text-rose-600' : 'text-emerald-600'}`}
                                                         placeholder="0"
                                                      />
                                                   ) : comp ? (
                                                      <span className={comp.type === 'Earning' ? 'text-emerald-600' : 'text-rose-600'}>
                                                         {comp.type === 'Earning' ? '+' : '−'}₹{comp.amount.toLocaleString()}
                                                      </span>
                                                   ) : (
                                                      <span className="text-slate-300">-</span>
                                                   )}
                                                </td>
                                             );
                                          })}
                                          <td className="px-4 py-3 text-right font-bold text-slate-800 bg-slate-50 group-hover:bg-slate-100 transition-colors">
                                             ₹{total.toLocaleString()}
                                          </td>
                                          <td className="px-4 py-3 text-right font-bold bg-emerald-50 group-hover:bg-emerald-100 transition-colors">
                                          <span className={total >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                                                ₹{total.toLocaleString()}
                                             </span>
                                          </td>
                                          <td className="px-4 py-3 text-center">
                                             <div className="flex items-center justify-center gap-1.5">
{payrollType !== 'F&F Settlement' && (() => {
                                                    const empStatus = payrollEmployees.find(e => e.id === row.id)?.payrollStatus;
                                                    return empStatus === 'On Hold' ? (
                                                       <button
                                                          onClick={() => !readOnly && payrollType !== 'On-hold Payroll' && !isOnHold && toggleHold(row.id)}
                                                          disabled={readOnly || payrollType === 'On-hold Payroll' || isOnHold}
                                                          className="p-1.5 rounded-lg border bg-amber-50 border-amber-300 text-amber-600 hover:bg-amber-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                          title="Release Hold"
                                                       >
                                                          <PlayCircle size={18} />
                                                       </button>
                                                    ) : (
                                                       <button
                                                          onClick={() => !readOnly && payrollType !== 'On-hold Payroll' && !isOnHold && toggleHold(row.id)}
                                                          disabled={readOnly || payrollType === 'On-hold Payroll' || isOnHold}
                                                          className="p-1.5 rounded-lg border bg-white border-slate-200 text-slate-400 hover:text-amber-600 hover:border-amber-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                          title="Put on Hold"
                                                       >
                                                          <PauseCircle size={18} />
                                                       </button>
                                                    );
                                                 })()}
                                                <button
                                                   onClick={() => !readOnly && payrollType !== 'On-hold Payroll' && !isOnHold && toggleEdit(row.id)}
                                                   disabled={readOnly || payrollType === 'On-hold Payroll' || isOnHold}
                                                   className={`p-1.5 rounded-lg transition-all ${row.isEditing ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'} disabled:opacity-50 disabled:cursor-not-allowed`}
                                                   title={row.isEditing ? "Save Changes" : "Edit Row"}
                                                >
                                                   {row.isEditing ? <CheckCircle size={18} /> : <Edit size={18} />}
                                                </button>
                                                <button
                                                   onClick={() => { if (!readOnly && payrollType !== 'On-hold Payroll' && !isOnHold) { setAddCompTargetId(row.id); setShowAddCompModal(true); } }}
                                                   disabled={readOnly || payrollType === 'On-hold Payroll' || isOnHold}
                                                   className="p-1.5 rounded-lg text-violet-600 bg-violet-50 hover:bg-violet-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                                   title="Add one-time earning or deduction"
                                                >
                                                   <Plus size={18} />
                                                </button>
                                             </div>
                                          </td>
                                       </tr>
                                    </React.Fragment>
                                 );
                              }) : (
                                 <tr>
                                    <td colSpan={17 + uniqueCustomComponentNames.length} className="px-4 py-12 text-center text-slate-400">
                                       <div className="flex flex-col items-center gap-2">
                                          <Search size={32} className="text-slate-200" />
                                          <p>No employees found matching your search.</p>
                                       </div>
                                    </td>
                                 </tr>
                              )}
                           </tbody>
                        </table>
                        {filteredAdjustments.length > adjRowsPerPage && (
                           <div className="px-6 py-4 bg-white border-t border-slate-100 flex items-center justify-between">
                              <div className="text-xs text-slate-500">
                                 Showing <span className="font-bold text-slate-700">{((adjPage - 1) * adjRowsPerPage) + 1}</span> to <span className="font-bold text-slate-700">{Math.min(adjPage * adjRowsPerPage, filteredAdjustments.length)}</span> of <span className="font-bold text-slate-700">{filteredAdjustments.length}</span> employees
                              </div>
                              <div className="flex items-center gap-2">
                                 <button
                                    onClick={() => setAdjPage(prev => Math.max(1, prev - 1))}
                                    disabled={adjPage === 1}
                                    className={`p-2 rounded-lg border transition-all ${adjPage === 1 ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-600 hover:border-sky-500 hover:text-sky-600'}`}
                                 >
                                    <ChevronLeft size={16} />
                                 </button>
                                 <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.ceil(filteredAdjustments.length / adjRowsPerPage) }).map((_, i) => (
                                       <button
                                          key={i}
                                          onClick={() => setAdjPage(i + 1)}
                                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${adjPage === i + 1 ? 'bg-sky-600 text-white shadow-md shadow-sky-100' : 'text-slate-500 hover:bg-slate-50'}`}
                                       >
                                          {i + 1}
                                       </button>
                                    ))}
                                 </div>
                                 <button
                                    onClick={() => setAdjPage(prev => Math.min(Math.ceil(filteredAdjustments.length / adjRowsPerPage), prev + 1))}
                                    disabled={adjPage === Math.ceil(filteredAdjustments.length / adjRowsPerPage)}
                                    className={`p-2 rounded-lg border transition-all ${adjPage === Math.ceil(filteredAdjustments.length / adjRowsPerPage) ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-600 hover:border-sky-500 hover:text-sky-600'}`}
                                 >
                                    <ChevronRight size={16} />
                                 </button>
                              </div>
                           </div>
                        )}
                     </div>

                     {/* Wizard On-hold Employees Detail Panel */}
                     {showWizardOnHoldPanel && (
                        <div className="fixed inset-0 z-[150] flex justify-end">
                           <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setShowWizardOnHoldPanel(false)}></div>
                           <div className="relative w-auto min-w-[640px] max-w-[92vw] bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500 ease-out">
                              <div className="bg-slate-50 border-b border-slate-200 p-6 flex flex-col gap-4">
                                 <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                       <div className="p-2.5 bg-amber-100 text-amber-600 rounded-xl shadow-inner">
                                          <PauseCircle size={22} />
                                       </div>
                                       <div>
                                          <h2 className="text-xl font-black text-slate-800 tracking-tight">On-hold Employees</h2>
                                          <p className="text-xs text-slate-500 font-medium mt-0.5">Holds from previous payrolls and from this payroll ({selectedPayrollMonth})</p>
                                       </div>
                                    </div>
                                    <button
                                       onClick={() => setShowWizardOnHoldPanel(false)}
                                       className="p-2 hover:bg-slate-200 rounded-full transition-colors group"
                                    >
                                       <X size={20} className="text-slate-400 group-hover:text-slate-600" />
                                    </button>
                                 </div>
                                 <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500">
                                       <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sky-500"></span>Current payroll</span>
                                       <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500"></span>Previous payroll</span>
                                    </div>
                                 </div>
                              </div>

                              <div className="flex-1 overflow-y-auto">
                                 <table className="w-full text-left text-sm border-collapse table-auto whitespace-nowrap">
                                    <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 sticky top-0 z-10 border-b border-slate-200 tracking-wider">
                                       <tr>
                                          <th className="px-2.5 py-3 w-10">
                                             <input
                                                type="checkbox"
                                                checked={selectedOnHoldIds.length === onHoldPanelRows.length && onHoldPanelRows.length > 0}
                                                onChange={(e) => {
                                                   if (e.target.checked) {
                                                      setSelectedOnHoldIds(onHoldPanelRows.map(r => r.id));
                                                   } else {
                                                      setSelectedOnHoldIds([]);
                                                   }
                                                }}
                                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                             />
                                          </th>
                                          <th className="px-2.5 py-3">Employee ID</th>
                                          <th className="px-2.5 py-3">Employee Name</th>
                                          <th className="px-2.5 py-3">Department</th>
                                          <th className="px-2.5 py-3">Designation</th>
                                          <th className="px-2.5 py-3">Last Working Date</th>
                                          <th className="px-2.5 py-3">Hold Reason</th>
                                          <th className="px-2.5 py-3">Hold Month</th>
                                          <th className="px-2.5 py-3">Hold Amount</th>
                                          <th className="px-2.5 py-3">Status</th>
                                          <th className="px-2.5 py-3 text-center">Action</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                       {onHoldPanelRows.map(emp => (
                                          <tr key={emp.id} className={`hover:bg-slate-50 transition-colors ${selectedOnHoldIds.includes(emp.id) ? 'bg-indigo-50/50' : ''}`}>
                                             <td className="px-2.5 py-3">
                                                <input
                                                   type="checkbox"
                                                   checked={selectedOnHoldIds.includes(emp.id)}
                                                   onChange={(e) => {
                                                      if (e.target.checked) {
                                                         setSelectedOnHoldIds(prev => [...prev, emp.id]);
                                                      } else {
                                                         setSelectedOnHoldIds(prev => prev.filter(id => id !== emp.id));
                                                      }
                                                   }}
                                                   className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                                />
                                             </td>
                                             <td className="px-2.5 py-3 font-bold text-slate-400">{emp.employee_id}</td>
                                             <td className="px-2.5 py-3">
                                                <div className="flex items-center gap-2">
                                                   <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-400 overflow-hidden ring-2 ring-white">
                                                      <img src={emp.avatar_url} alt="" className="w-full h-full object-cover" />
                                                   </div>
                                                   <div className="font-bold text-slate-700">{emp.first_name} {emp.last_name}</div>
                                                </div>
                                             </td>
                                             <td className="px-2.5 py-3 text-slate-500 font-medium">{emp.department}</td>
                                             <td className="px-2.5 py-3 text-slate-500 font-medium">{emp.designation}</td>
                                             <td className="px-2.5 py-3 text-slate-500 font-bold whitespace-nowrap">30/11/2025</td>
                                             <td className="px-2.5 py-3 font-medium text-slate-600 truncate max-w-[120px]" title={emp.holdReason}>
                                                {emp.holdReason || 'No reason provided'}
                                             </td>
                                             <td className="px-2.5 py-3 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5" title={isCurrentMonthHold(emp) ? 'Held in current payroll' : 'Held in a previous payroll'}>
                                                   <span className={`w-2 h-2 rounded-full shrink-0 ${isCurrentMonthHold(emp) ? 'bg-sky-500' : 'bg-amber-500'}`}></span>
                                                   <span className="text-slate-500 font-bold uppercase text-[10px] tracking-tight">{(emp as any).holdMonth || '-'}</span>
                                                </div>
                                             </td>
                                             <td className="px-2.5 py-3 text-slate-700 font-bold whitespace-nowrap">
                                                {(() => {
                                                   const row = adjustments.find(r => r.id === emp.id);
                                                   if (!row) return '-';
                                                   const customEarnings = (row.customComponents || []).filter((c: any) => c.type === 'Earning').reduce((s: number, c: any) => s + c.amount, 0);
                                                   const customDeductions = (row.customComponents || []).filter((c: any) => c.type === 'Deduction').reduce((s: number, c: any) => s + c.amount, 0);
                                                   const holdAmt = row.gross + row.bonus + row.arrears + row.expenseReimbursement - row.loanRecovery - row.salaryAdvanceRecovery - row.actualTds - row.lop + row.lopReversal + (row.leaveEncashment || 0) + row.other + customEarnings - customDeductions;
                                                   return `₹${holdAmt.toLocaleString()}`;
                                                })()}
                                             </td>
                                             <td className="px-2.5 py-3">
                                                {emp.payrollStatus === 'On Hold' ? (
                                                   <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-50 text-amber-700 text-[10px] font-bold uppercase tracking-wider border border-amber-100">
                                                      <PauseCircle size={10} /> On-hold
                                                   </span>
                                                ) : (
                                                   <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider border border-emerald-100">
                                                      <CheckCircle size={10} /> Released
                                                   </span>
                                                )}
                                             </td>
                                             <td className="px-2.5 py-3">
                                                <div className="flex items-center justify-center gap-2">
                                                   {emp.payrollStatus === 'On Hold' ? (
                                                      <button
                                                         onClick={() => releaseFromPanel(emp.id)}
                                                         disabled={readOnly}
                                                         title="Release: include this employee in this payroll"
                                                         className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 border border-emerald-100 transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-emerald-50"
                                                      >
                                                         <PlayCircle size={16} />
                                                      </button>
                                                   ) : (
                                                      <button
                                                         onClick={() => isCurrentMonthHold(emp) ? toggleHold(emp.id) : handleHoldAgain(emp.id)}
                                                         disabled={readOnly}
                                                         title="Hold Again"
                                                         className="p-1.5 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 border border-amber-100 transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-amber-50"
                                                      >
                                                         <PauseCircle size={16} />
                                                      </button>
                                                   )}
                                                </div>
                                             </td>
                                          </tr>
                                       ))}
                                       {onHoldPanelRows.length === 0 && (
                                          <tr>
                                             <td colSpan={11} className="px-5 py-12 text-center text-slate-400 font-medium italic">
                                                No employees currently on hold for this cycle.
                                             </td>
                                          </tr>
                                       )}
                                    </tbody>
                                 </table>
                              </div>

                              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
                                 <div className="flex items-center gap-3">
                                    {selectedOnHoldIds.length > 0 && (
                                       <div className="flex items-center gap-3 animate-in fade-in slide-in-from-left duration-200">
                                          <span className="text-xs font-bold text-slate-500 bg-slate-200 px-3 py-1.5 rounded-lg">{selectedOnHoldIds.length} Selected</span>
                                          <div className="h-4 w-px bg-slate-300 mx-1"></div>
                                          <button
                                             onClick={async () => {
                                                for (const id of selectedOnHoldIds) {
                                                   await releaseFromPanel(id);
                                                }
                                                setSelectedOnHoldIds([]);
                                             }}
                                             className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-emerald-700 shadow-sm flex items-center gap-2 transition-all"
                                          >
                                             <PlayCircle size={16} /> Release Selected
                                          </button>
                                          <button
                                             className="px-4 py-2 bg-slate-600 text-white rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-slate-700 shadow-sm flex items-center gap-2 transition-all"
                                          >
                                             <CheckCircle size={16} /> Continue Hold Selected
                                          </button>
                                       </div>
                                    )}
                                 </div>
                                 <button
                                    onClick={() => setShowWizardOnHoldPanel(false)}
                                    className="px-8 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-50 shadow-sm transition-all"
                                 >
                                    Close
                                 </button>
                              </div>
                           </div>
                        </div>
                     )}

                     {/* Wizard Employee Exits Detail Panel */}
                     {showWizardExitPanel && (
                        <div className="fixed inset-0 z-[150] flex justify-end">
                           <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setShowWizardExitPanel(false)}></div>
                           <div className="relative w-full max-w-4xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500 ease-out">
                              <div className="bg-slate-50 border-b border-slate-200 p-6 flex flex-col gap-4">
                                 <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                       <div className="p-2.5 bg-rose-100 text-rose-600 rounded-xl shadow-inner">
                                          <AlertTriangle size={22} />
                                       </div>
                                       <div>
                                          <h2 className="text-xl font-black text-slate-800 tracking-tight">Employees on Notice Period</h2>
                                       </div>
                                    </div>
                                    <button
                                       onClick={() => setShowWizardExitPanel(false)}
                                       className="p-2 hover:bg-slate-200 rounded-full transition-colors group"
                                    >
                                       <X size={20} className="text-slate-400 group-hover:text-slate-600" />
                                    </button>
                                 </div>
                              </div>

                              <div className="flex-1 overflow-y-auto">
                                 <table className="w-full text-left text-sm border-collapse">
                                    <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 sticky top-0 z-10 border-b border-slate-200 tracking-wider">
                                       <tr>
                                          <th className="px-5 py-4 w-32">Employee ID</th>
                                          <th className="px-5 py-4">Name</th>
                                          <th className="px-5 py-4">Department</th>
                                          <th className="px-5 py-4">Designation</th>
                                          <th className="px-5 py-4 w-40">Last Working Date</th>
                                          {payrollType !== 'Regular Monthly Payroll' && <th className="px-5 py-4 text-center w-32">Action</th>}
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                       {exitEmployees.map(emp => (
                                          <tr key={emp.id} className={`transition-colors group ${emp.isOnHold ? 'bg-amber-200 hover:bg-amber-300' : 'hover:bg-slate-50'}`}>
                                             <td className="px-5 py-4 font-bold text-slate-400">{emp.id}</td>
                                             <td className="px-5 py-4">
                                                <div className="font-bold text-slate-700">{emp.name}</div>
                                             </td>
                                             <td className="px-5 py-4 text-slate-500 font-medium">{emp.department}</td>
                                             <td className="px-5 py-4 text-slate-500 font-medium">{emp.designation}</td>
                                             <td className="px-5 py-4 text-rose-600 font-black tracking-tight">{emp.lwd}</td>
                                             {payrollType !== 'Regular Monthly Payroll' && (
                                                <td className="px-5 py-4 text-center">
                                                   {emp.isOnHold ? (
                                                      <button
                                                         onClick={() => {
                                                            setExitEmployees(prev => prev.map(e => e.id === emp.id ? { ...e, isOnHold: false } : e));
                                                            setPayrollEmployees(prev => prev.map(e => String(e.id) === String(emp.id) ? { ...e, payrollStatus: 'Eligible', holdReason: '' } : e));
                                                         }}
                                                         className="px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100 border border-emerald-100 transition-all shadow-sm"
                                                      >
                                                         Unhold
                                                      </button>
                                                   ) : (
                                                      <button
                                                         onClick={() => {
                                                            setHoldTargetId(emp.id);
                                                            setHoldType('exit');
                                                            setHoldCategory('Exit Process');
                                                            setIsHoldLocked(true);
                                                            setShowHoldModal(true);
                                                         }}
                                                         className="px-3 py-1.5 bg-slate-50 text-slate-400 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 border border-slate-100 transition-all"
                                                      >
                                                         Hold
                                                      </button>
                                                   )}
                                                </td>
                                             )}
                                          </tr>
                                       ))}
                                       {exitEmployees.length === 0 && (
                                          <tr>
                                             <td colSpan={payrollType === 'Regular Monthly Payroll' ? 5 : 6} className="px-5 py-12 text-center text-slate-400 font-medium italic">
                                                No pending employee exits to process.
                                             </td>
                                          </tr>
                                       )}
                                    </tbody>
                                 </table>
                              </div>

                              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end">
                                 <button
                                    onClick={() => setShowWizardExitPanel(false)}
                                    className="px-8 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-50 shadow-sm transition-all"
                                 >
                                    Close
                                 </button>
                              </div>
                           </div>
</div>
                      )}
                   </div>
                );

            case 4: // REVIEW
               const paginatedPreviewEmployees = previewEmployees.slice(
                  (revPage - 1) * revRowsPerPage,
                  revPage * revRowsPerPage
               );
               const totalPages = Math.ceil(previewEmployees.length / revRowsPerPage);

               return (
                  <div className="w-full flex-1 flex flex-col min-h-0 space-y-4">
                     {/* KPI Summary - 3 Cards */}
                     <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-9 gap-2 shrink-0">
                        <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 leading-tight">Total Gross</p>
                           <p className="text-base font-bold text-slate-800 truncate">₹ {(82_08_000).toLocaleString('en-IN')}</p>
                        </div>
                        <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 leading-tight">Total Deductions</p>
                           <p className="text-base font-bold text-rose-600 truncate">₹ {(9_85_000).toLocaleString('en-IN')}</p>
                        </div>
                        <div className="bg-white p-2 rounded-xl border border-emerald-100 bg-emerald-50 shadow-sm transition-all hover:shadow-md">
                           <p className="text-[10px] font-bold text-emerald-700 uppercase mb-1 leading-tight">Total Net Pay</p>
                           <p className="text-base font-bold text-emerald-800 truncate">₹ {(72_23_000).toLocaleString('en-IN')}</p>
                        </div>
                        <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 leading-tight">Total Bonus</p>
                           <p className="text-base font-bold text-emerald-600 truncate">+ ₹{formatLakh(summary.bonus)}</p>
                        </div>
                        <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 leading-tight">Expense Reimbursement</p>
                           <p className="text-base font-bold text-emerald-600 truncate">+ ₹{formatLakh(summary.expenseReimb)}</p>
                        </div>
                        {/* LOP Reversal card hidden */}
                        <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 leading-tight">Loan & Salary Advance Recovery</p>
                           <p className="text-base font-bold text-rose-600 truncate">- ₹{formatLakh(summary.loanRecovery + summary.salaryAdvance)}</p>
                        </div>
                        <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 leading-tight">TDS Deductions</p>
                           <p className="text-base font-bold text-rose-600 truncate">- ₹{formatLakh(summary.tds)}</p>
                        </div>

                        <div className="bg-amber-50/50 p-2 rounded-xl border border-amber-100 shadow-sm transition-all hover:shadow-md">
                           <p className="text-[10px] font-bold uppercase mb-1 leading-tight text-amber-700">On-hold</p>
                           <p className="text-base font-bold truncate text-amber-800">
                              ₹{formatLakh(onHoldTotalNetPayout)}
                           </p>
                        </div>
                     </div>

                     <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex-1 flex flex-col min-h-0">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                           <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2"><FileText size={16} /> Final Register Preview</h3>
                           <div className="flex gap-2">
                           </div>
                        </div>
                        <div className="overflow-auto flex-1 min-h-0">
                           <table className="w-full text-xs text-left min-w-[2200px]">
                              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider sticky top-0 z-10">
                                 <tr>
                                    <th className="px-6 py-4 sticky left-0 bg-slate-50 z-10 w-[200px]">Employee Name</th>
                                    <th className="px-4 py-4 text-left w-28">Employee ID</th>
                                    <th className="px-4 py-4 text-right text-indigo-500">Basic</th>
                                    <th className="px-4 py-4 text-right text-indigo-500">HRA</th>
                                    <th className="px-4 py-4 text-right text-indigo-500">Special Allow.</th>
                                    <th className="px-4 py-4 text-right text-indigo-500">Transport</th>
                                    <th className="px-4 py-4 text-right text-slate-700 font-black">Gross Total</th>
                                    <th className="px-4 py-4 text-right text-emerald-600">LOP Reversal</th>
                                    <th className="px-4 py-4 text-right">Bonus</th>
                                    <th className="px-4 py-4 text-right">Expense Reimb.</th>
                                    <th className="px-4 py-4 text-right">Arrears</th>
                                    <th className="px-4 py-4 text-right text-rose-600">Loan Recovery</th>
                                    <th className="px-4 py-4 text-right text-rose-600">Salary Adv. Recovery</th>
                                    <th className="px-4 py-4 text-right text-rose-500">TDS</th>
                                    {uniqueCustomComponentNames.map(name => (
                                       <th key={name} className="px-4 py-4 text-right text-violet-600">{name}</th>
                                    ))}
                                    <th className="px-4 py-4 text-right font-black text-slate-900 bg-slate-100">Final Gross</th>
                                    <th className="px-6 py-4 text-right font-black text-emerald-700 bg-emerald-50/50">Net Pay</th>
                                 </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 bg-white">
                                 {paginatedPreviewEmployees.map((emp) => {
                                    // Net Pay = Gross + LOP Reversal + Bonus + Reimb + Arrears + Custom - Loan - Advance - TDS
                                    const customImpact = (emp.customComponents || []).reduce((acc: number, c: any) =>
                                       acc + (c.type === 'Earning' ? c.amount : -c.amount), 0
                                    );
                                    const netPay = emp.gross + (emp.lopReversal || 0) + (emp.bonus || 0) + (emp.expenseReimbursement || 0) + (emp.arrears || 0) - (emp.loanRecovery || 0) - (emp.salaryAdvanceRecovery || 0) - (emp.actualTds || 0) + customImpact;
                                    const finalGross = emp.gross + (emp.bonus || 0) + (emp.arrears || 0) + (emp.expenseReimbursement || 0) + (emp.lopReversal || 0) + customImpact;

                                    return (
                                       <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                                          <td className="px-6 py-4 sticky left-0 bg-white z-10 shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
                                             <div className="flex flex-col">
                                                <span className="font-bold text-slate-800">{emp.name}</span>
                                                <span className="text-[10px] text-slate-500 font-medium">{emp.role}</span>
                                             </div>
                                          </td>
                                          <td className="px-4 py-4 text-slate-400 font-bold uppercase tracking-tight text-[10px]">{(emp as any).employee_id}</td>
                                          {((emp as any).salaryComponents || []).map((comp: any, idx: number) => (
                                             <td key={idx} className="px-4 py-4 text-right text-indigo-700 font-medium">₹{comp.amount.toLocaleString('en-IN')}</td>
                                          ))}
                                          <td className="px-4 py-4 text-right text-slate-700 font-semibold">₹{emp.gross.toLocaleString('en-IN')}</td>
                                          <td className="px-4 py-4 text-right text-emerald-600 font-bold">{emp.lopReversal > 0 ? `₹${emp.lopReversal.toLocaleString('en-IN')}` : '-'}</td>
                                          <td className="px-4 py-4 text-right text-slate-700">{emp.bonus > 0 ? `₹${emp.bonus.toLocaleString('en-IN')}` : '-'}</td>
                                          <td className="px-4 py-4 text-right text-slate-700">{emp.expenseReimbursement > 0 ? `₹${emp.expenseReimbursement.toLocaleString('en-IN')}` : '-'}</td>
                                          <td className="px-4 py-4 text-right text-slate-700">{emp.arrears > 0 ? `₹${emp.arrears.toLocaleString('en-IN')}` : '-'}</td>
                                          <td className="px-4 py-4 text-right text-rose-600 font-medium">{emp.loanRecovery > 0 ? `-₹${emp.loanRecovery.toLocaleString('en-IN')}` : '-'}</td>
                                          <td className="px-4 py-4 text-right text-rose-600 font-medium">{emp.salaryAdvanceRecovery > 0 ? `-₹${emp.salaryAdvanceRecovery.toLocaleString('en-IN')}` : '-'}</td>
                                          <td className="px-4 py-4 text-right text-rose-500 font-bold">₹{emp.actualTds.toLocaleString('en-IN')}</td>
                                          {uniqueCustomComponentNames.map(name => {
                                             const comp = (emp.customComponents || []).find((c: any) => c.name === name);
                                             return (
                                                <td key={name} className="px-4 py-4 text-right font-medium">
                                                   {comp ? (
                                                      <span className={comp.type === 'Earning' ? 'text-emerald-600' : 'text-rose-600'}>
                                                         {comp.type === 'Earning' ? '+' : '−'}₹{comp.amount.toLocaleString('en-IN')}
                                                      </span>
                                                   ) : (
                                                      <span className="text-slate-300">-</span>
                                                   )}
                                                </td>
                                             );
                                          })}
                                          <td className="px-4 py-4 text-right font-black text-slate-900 bg-slate-100/30">
                                             ₹{finalGross.toLocaleString('en-IN')}
                                          </td>
                                          <td className="px-6 py-4 text-right font-black text-emerald-700 bg-emerald-50/30">
                                             ₹{netPay.toLocaleString('en-IN')}
                                          </td>
                                       </tr>
                                    );
                                 })}
                              </tbody>
                           </table>
                        </div>

                        {/* Pagination Controls */}
                        {previewEmployees.length > revRowsPerPage && (
                           <div className="px-6 py-4 bg-white border-t border-slate-100 flex items-center justify-between shrink-0">
                              <div className="text-xs text-slate-500">
                                 Showing <span className="font-bold text-slate-700">{((revPage - 1) * revRowsPerPage) + 1}</span> to <span className="font-bold text-slate-700">{Math.min(revPage * revRowsPerPage, previewEmployees.length)}</span> of <span className="font-bold text-slate-700">{previewEmployees.length}</span> employees
                              </div>
                              <div className="flex items-center gap-2">
                                 <button
                                    onClick={() => setRevPage(prev => Math.max(1, prev - 1))}
                                    disabled={revPage === 1}
                                    className={`p-2 rounded-lg border transition-all ${revPage === 1 ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-500 hover:text-indigo-600'}`}
                                 >
                                    <ChevronLeft size={16} />
                                 </button>
                                 <div className="flex items-center gap-1">
                                    {Array.from({ length: totalPages }).map((_, i) => (
                                       <button
                                          key={i}
                                          onClick={() => setRevPage(i + 1)}
                                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${revPage === i + 1 ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' : 'text-slate-500 hover:bg-slate-50'}`}
                                       >
                                          {i + 1}
                                       </button>
                                    ))}
                                 </div>
                                 <button
                                    onClick={() => setRevPage(prev => Math.min(totalPages, prev + 1))}
                                    disabled={revPage === totalPages}
                                    className={`p-2 rounded-lg border transition-all ${revPage === totalPages ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-500 hover:text-indigo-600'}`}
                                 >
                                    <ChevronRight size={16} />
                                 </button>
                              </div>
                           </div>
                        )}
                     </div>
                  </div>
               );

            case 5: // FINALIZE
               return (
                  <div className="w-full space-y-8">

                     <div className="grid grid-cols-3 gap-6">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 border-t-4 border-t-blue-600 shadow-sm space-y-4">
                           <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Total Gross</p>
                              <p className="text-3xl font-bold text-slate-800 tracking-tight">₹ 18.42 Cr</p>
                           </div>
                           <div className="pt-4 border-t border-slate-100 space-y-2">
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">Base salaries</span>
                                 <span className="text-slate-700">₹ 17.90 Cr</span>
                              </div>
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">Bonuses & arrears</span>
                                 <span className="text-slate-700">₹ 38.40 K</span>
                              </div>
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">Expense reimb.</span>
                                 <span className="text-slate-700">₹ 8.40 K</span>
                              </div>
                           </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-slate-200 border-t-4 border-t-rose-600 shadow-sm space-y-4">
                           <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Total Deductions</p>
                              <p className="text-3xl font-bold text-rose-600 tracking-tight">₹ 3.74 Cr</p>
                           </div>
                           <div className="pt-4 border-t border-slate-100 space-y-2">
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">TDS</span>
                                 <span className="text-slate-700">₹ 2.90 Cr</span>
                              </div>
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">PF (employer + employee)</span>
                                 <span className="text-slate-700">₹ 72.40 K</span>
                              </div>
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">Loan & advance recovery</span>
                                 <span className="text-slate-700">₹ 9.50 K</span>
                              </div>
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">LOP deductions</span>
                                 <span className="text-slate-700">₹ 0</span>
                              </div>
                           </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-slate-200 border-t-4 border-t-emerald-600 shadow-sm space-y-4">
                           <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Net Payable</p>
                              <p className="text-3xl font-bold text-emerald-800 tracking-tight">₹ 14.68 Cr</p>
                           </div>
                           <div className="pt-4 border-t border-slate-100 space-y-2">
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">Employees included</span>
                                 <span className="text-slate-700">450</span>
                              </div>
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">Avg. net per employee</span>
                                 <span className="text-slate-700">₹ 3.26 L</span>
                              </div>
                              <div className="flex justify-between text-[11px] font-medium">
                                 <span className="text-slate-400">Pay period</span>
                                 <span className="text-slate-700">1-30 Nov 2025</span>
                              </div>
                           </div>
                        </div>
                     </div>

                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <h4 className="text-sm font-bold text-slate-700 mb-6 flex items-center gap-2">
                           <UserCheck size={16} className="text-indigo-500" /> Approval Hierarchy
                        </h4>
                        <div className="flex items-center gap-6">
                           <div className="flex-1 p-4 border border-emerald-200 bg-emerald-50/50 rounded-2xl relative">
                              <div className="flex items-center gap-4 mb-4">
                                 <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-lg border-2 border-white shadow-sm">KS</div>
                                 <div>
                                    <p className="text-sm font-bold text-slate-800">Kavita Sharma</p>
                                    <p className="text-[11px] text-slate-400 font-medium">HR Manager</p>
                                 </div>
                              </div>
                              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-emerald-100 rounded-full text-[11px] font-bold text-emerald-600 shadow-sm mb-2">
                                 <CheckCircle size={12} /> Approved
                              </div>
                              <p className="text-[10px] text-slate-400 font-medium">27 Mar 2026 · 11:42 AM</p>
                           </div>

                           <div className="text-slate-300">
                              <ChevronRight size={24} strokeWidth={3} />
                           </div>

                           <div className="flex-1 p-4 border border-slate-200 bg-white rounded-2xl relative">
                              <div className="flex items-center gap-4 mb-4">
                                 <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-lg border-2 border-white shadow-sm">RK</div>
                                 <div>
                                    <p className="text-sm font-bold text-slate-800">Rajesh Kumar</p>
                                    <p className="text-[11px] text-slate-400 font-medium">Finance Head</p>
                                 </div>
                              </div>
                              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 rounded-full text-[11px] font-bold text-amber-700 shadow-sm mb-2">
                                 <Hourglass size={12} /> Pending approval
                              </div>
                           </div>
                        </div>
                     </div>

                     <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-start gap-4 mb-6">
                           <div className="p-2.5 bg-slate-50 text-slate-400 rounded-lg border border-slate-100 italic">
                              <Lock size={20} />
                           </div>
                           <div className="flex-1">
                              <h4 className="text-sm font-bold text-slate-800">Confirm & lock payroll</h4>
                              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed max-w-2xl">
                                 Once locked, payroll cannot be edited. Payslips and bank disbursal files will be generated automatically.
                                 All approvals must be complete before you can lock.
                              </p>
                           </div>
                        </div>

                        <div className="pt-6 border-t border-slate-100">
                           <label className="flex items-center gap-3 cursor-pointer group w-full">
                              <input
                                 type="checkbox"
                                 checked={isConfirmed}
                                 onChange={e => setIsConfirmed(e.target.checked)}
                                 disabled={readOnly}
                                 className="rounded text-indigo-600 focus:ring-indigo-500 w-5 h-5 cursor-pointer disabled:opacity-50 border-slate-300"
                              />
                              <span className="text-[11px] font-semibold text-slate-600 group-hover:text-indigo-600 transition-colors">
                                 I confirm that all figures are accurate and authorise locking this payroll
                              </span>
                           </label>
                        </div>
                     </div>
                  </div>
               );

            case 6: // DISBURSE
               return (
                  <div className="space-y-6">
                     <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-green-500"></div>
                        <div className="h-16 w-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-3">
                           <Award size={32} className="text-emerald-500" />
                        </div>
                        <h2 className="text-2xl font-bold text-emerald-900">November 2025 Payroll Successfully Locked!</h2>
                     </div>

                     <div className="grid grid-cols-2 gap-6 items-start">
                        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col h-full">
                           <div className="flex items-start justify-between mb-4">
                              <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><Download size={20} /></div>
                              {bankFileDownloaded && <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full border border-emerald-100 flex items-center gap-1"><Check size={10} /> Done</span>}
                           </div>
                           <h3 className="font-bold text-slate-800">1. Bank Disbursal Sheet</h3>
                           <button
                              onClick={handleDownloadBankFile}
                              disabled={readOnly}
                              className={`mt-auto w-full py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 ${bankFileDownloaded ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                           >
                              {bankFileDownloaded ? <><CheckCircle size={16} /> File Downloaded</> : <><Download size={16} /> Download File</>}
                           </button>
                        </div>

                        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col h-full">
                           <div className="flex items-start justify-between mb-4">
                              <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><FileText size={20} /></div>
                              {payslipsGenerated && <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full border border-emerald-100 flex items-center gap-1"><Check size={10} /> Paid</span>}
                           </div>
                           <h3 className="font-bold text-slate-800">2. Mark Payroll as Paid</h3>
                           <p className="text-xs text-slate-500 mt-2 mb-4">Update the payroll status to paid and choose whether to release payslips & taxslips to employees.</p>

                           <div className="mt-auto space-y-3">
                              <div className="grid grid-cols-2 gap-2">
                                 <label className={`flex items-center gap-2 ${readOnly || isGenerating || payslipsGenerated ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                                    <input
                                       type="radio"
                                       name="releaseSlipsOption"
                                       checked={!releaseSlips}
                                       onChange={() => toggleReleaseSlips(false)}
                                       disabled={readOnly || isGenerating || payslipsGenerated}
                                       className="text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer disabled:opacity-50 border-slate-300"
                                    />
                                    <span className="text-xs font-medium text-slate-700 leading-tight">Don't release payslips & taxslips now</span>
                                 </label>
                                 <label className={`flex items-center gap-2 ${readOnly || isGenerating || payslipsGenerated ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                                    <input
                                       type="radio"
                                       name="releaseSlipsOption"
                                       checked={releaseSlips}
                                       onChange={() => toggleReleaseSlips(true)}
                                       disabled={readOnly || isGenerating || payslipsGenerated}
                                       className="text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer disabled:opacity-50 border-slate-300"
                                    />
                                    <span className="text-xs font-medium text-slate-700 leading-tight">Release payslips & taxslips</span>
                                 </label>
                              </div>

                              <p className="text-xs text-slate-500 leading-snug">
                                 {releaseSlips
                                    ? 'Select employees and release their payslips from the payroll history page.'
                                    : "Payslips & taxslips will not be sent. You can release them later from the payroll history."}
                              </p>

                              {!payslipsGenerated ? (
                                 !isGenerating ? (
                                    <button
                                       onClick={handleMarkAsPaid}
                                       disabled={readOnly}
                                       className="w-full py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                       {releaseSlips ? 'Mark as Paid & Release' : 'Mark as Paid'}
                                    </button>
                                 ) : (
                                    <div className="space-y-2">
                                       <div className="flex justify-between text-xs font-medium text-slate-600">
                                          <span>{releaseSlips ? 'Marking as paid & releasing payslips...' : 'Marking as paid...'}</span>
                                          <span>{generationProgress}%</span>
                                       </div>
                                       <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                          <div className="bg-purple-600 h-full transition-all duration-200" style={{ width: `${generationProgress}%` }}></div>
                                       </div>
                                    </div>
                                 )
                              ) : (
                                 <button disabled className="w-full py-2 rounded-lg text-sm font-medium bg-slate-50 text-slate-400 border border-slate-200 cursor-not-allowed flex items-center justify-center gap-2">
                                    <CheckCircle size={16} /> Marked as Paid
                                 </button>
                              )}
                           </div>
                        </div>
                     </div>

                  </div>
               );

            default: return <div>Step not found</div>;
         }
      };

      const getStepButtonLabel = () => {
         switch (currentStep) {
            case 1: return 'Next: Attendance';
            case 2: return 'Next: Adjustments';
            case 3: return 'Next: Review';
            case 4: return 'Next: Finalize';
            case 5: return 'Next: Disburse';
            default: return 'Next Step';
         }
      };

      const ModalContainer = isPage ? React.Fragment : 'div';
      const containerProps = isPage ? {} : { className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-200" };
      const stepDescriptions: Record<number, string> = {
         1: 'Select Month, Year, Business Unit and verify employees',
         2: 'Leaves & working days',
         3: 'Arrears & deductions',
         4: 'Final salary register',
         5: 'Totals & approvals',
         6: 'Payslips & bank sheet'
      };

      const stepTitles: Record<number, string> = {
         1: 'Period & Employees',
         2: 'Attendance & Time Data',
         3: 'Salary Adjustments',
         4: 'Review & Verify',
         5: 'Finalize & Lock',
         6: 'Disburse Salaries'
      };

      const stepSubtitles: Record<number, string> = {
         1: 'Select payroll period, business unit, and confirm eligible employees.',
         2: 'Review imported biometric attendance and verify paydays.',
         3: 'Add bonuses, recover LOPs, or process ad-hoc deductions.',
         4: 'Preview final salary calculations before locking.',
         5: 'Approve payroll totals to lock editing and generate files.',
         6: 'Distribute payslips and process bank transfer file.'
      };

      const innerContent = (
         <>
            <div className="flex w-full h-full bg-slate-50 relative flex-col overflow-hidden">
               {/* Top Header */}
               <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0 sticky top-0 z-20">
                  <div className="flex items-center gap-3">
                     <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                     <h2 className="text-lg font-bold text-slate-800">{company.name}</h2>
                     <span className="text-slate-300">/</span>
                     <p className="text-sm text-slate-600">Payroll • Nov 2025</p>
                     {readOnly && <span className="text-xs font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded ml-2">Read Only</span>}
                  </div>
                  <div className="flex items-center gap-3">
                     <button onClick={onClose} className="px-4 py-2 border border-blue-600 rounded-lg text-sm font-medium text-blue-600 hover:bg-blue-50 flex items-center gap-2 transition-colors">
                        <X size={16} className="text-blue-600" /> Close
                     </button>
                  </div>
               </div>

               <div className="flex flex-1 overflow-hidden">
                  {/* Left Sidebar (Stepper) */}
                  <div className="w-64 bg-white border-r border-slate-200 p-6 overflow-y-auto shrink-0 relative">
                     <div className="relative pt-2 pl-2">
                        {/* Vertical Line */}
                        <div className="absolute left-[24px] top-6 bottom-6 w-px border-l-2 border-dashed border-slate-200"></div>

                        {[
                           { id: 1, label: 'Period & Employees' },
                           { id: 2, label: 'Attendance' },
                           { id: 3, label: 'Adjustments' },
                           { id: 4, label: 'Review' },
                           { id: 5, label: 'Finalise' },
                           { id: 6, label: 'Disburse' }
                        ].map((step) => {
                           const isActive = step.id === currentStep;
                           const isCompleted = step.id < currentStep;
                           return (
                              <div key={step.id} className="relative mb-6 last:mb-0 bg-white">
                                 <div
                                    className={`flex items-start gap-4 cursor-pointer group p-3 transition-colors ${isActive ? 'bg-blue-50/60 rounded-xl rounded-l-none -ml-5 pl-5 border-l-4 border-blue-600' : 'hover:bg-slate-50 rounded-xl -ml-5 pl-5 border-l-4 border-transparent'}`}
                                    onClick={() => (isCompleted || !readOnly || readOnly) && setCurrentStep(step.id)}
                                 >
                                    <div className={`relative z-10 w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-bold shadow-sm transition-all outline outline-4 outline-white ${isActive ? 'bg-blue-600 text-white' : isCompleted ? 'bg-white border-2 border-slate-300 text-slate-500' : 'bg-white border-2 border-slate-200 text-slate-400'}`}>
                                       {step.id}
                                    </div>
                                    <div className={`mt-0.5 ${isActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-100 transition-opacity'}`}>
                                       <div className={`text-sm font-bold ${isActive ? 'text-blue-600' : 'text-slate-800'}`}>{step.label}</div>
                                       <div className="text-xs text-slate-500 mt-0.5 leading-snug">{stepDescriptions[step.id]}</div>
                                    </div>
                                 </div>
                              </div>
                           );
                        })}
                     </div>
                  </div>

                  {/* Right Content Area */}
                  <div className="flex-1 flex flex-col min-w-0 bg-slate-50/50 overflow-hidden relative">
                     <div className={`flex-1 p-8 ${currentStep === 4 ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'}`}>
                        <div className={`w-full ${currentStep === 4 ? 'flex-1 flex flex-col min-h-0' : ''}`}>
                           {/* Dynamic Header based on step */}
                           <div className="mb-6 pl-4 shrink-0">
                              <h2 className="text-2xl font-bold text-slate-800">{stepTitles[currentStep]}</h2>
                              <p className="text-slate-500 mt-1">{stepSubtitles[currentStep]}</p>
                              {currentStep >= 2 && currentStep <= 6 && (
                                 <div className="flex items-center gap-2 mt-3">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                                       <Users size={12} /> {selectedBUs.length > 0 ? selectedBUs.join(', ') : 'All Business Units'}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                       <Calendar size={12} /> {selectedPayrollMonth}
                                    </span>
                                 </div>
                              )}
                           </div>

                           {renderStepContent()}
                        </div>
                     </div>

                     {/* Sticky Footer */}
                     <div className="bg-white border-t border-slate-200 px-8 py-5 flex justify-between items-center shrink-0 shadow-[0_-4px_10px_-1px_rgba(0,0,0,0.05)] sticky bottom-0 z-20">
                        {currentStep > 1 && currentStep < 6 ? (
                           <button onClick={handleBack} className="px-6 py-2.5 text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg font-medium text-sm transition-colors flex items-center gap-2 shadow-sm">
                              <ChevronLeft size={16} /> Back
                           </button>
                        ) : <div />}

                        {currentStep === 5 ? (
                           <div className="flex gap-3">
                              {readOnly ? (
                                 <button
                                    onClick={handleNext}
                                    className="px-8 py-2.5 bg-indigo-600 text-white rounded-lg font-bold text-sm hover:bg-indigo-700 shadow-sm flex items-center gap-2 transition-all"
                                 >
                                    Next <ArrowRight size={16} />
                                 </button>
                              ) : (
                                 <>
                                    {isConfirmed && !readOnly && (
                                       <button
                                          onClick={handleNext}
                                          className="px-8 py-2.5 bg-rose-600 text-white rounded-lg font-bold text-sm hover:bg-rose-700 shadow-sm flex items-center gap-2 transition-all"
                                       >
                                          <AlertTriangle size={16} /> Approve & Force Lock
                                       </button>
                                    )}
                                    <button
                                       onClick={handleNext}
                                       disabled={(!isConfirmed && !readOnly) || readOnly}
                                       className="px-8 py-2.5 bg-indigo-600 text-white rounded-lg font-bold text-sm hover:bg-indigo-700 shadow-sm flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                       <Lock size={16} /> Approve & Lock Payroll
                                    </button>
                                 </>
                              )}
                           </div>
                        ) : currentStep === 6 ? (
                           null
                        ) : (
                           <button
                              onClick={currentStep === 2 ? () => setShowStep3ConfirmDialog(true) : handleNext}
                              disabled={currentStep === 1 && (selectedBUs.length === 0 || (processingMode === 'manual' && !manualImportDone) || isExcludeMode || runEmployees.length === 0)}
                              title={currentStep === 1 && isExcludeMode ? 'Click Exclude or Cancel to finish selecting employees' : undefined}
                              className="px-8 py-2.5 bg-indigo-600 text-white rounded-lg font-bold text-sm hover:bg-indigo-700 shadow-sm flex items-center gap-2 transition-all disabled:opacity-50 disabled:bg-slate-300 disabled:shadow-none"
                           >
                              {getStepButtonLabel()} <ArrowRight size={16} />
                           </button>
                        )}
                     </div>
                  </div>
               </div>

            </div>

            {/* Alerts Modal */}
            <PayrollAlertsModal isOpen={isAlertsOpen} onClose={() => setIsAlertsOpen(false)} />

            {/* Mandatory Hold Reason Modal */}
            {showHoldModal && (
               <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
                     <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-amber-50">
                        <div className="p-2 bg-amber-100 text-amber-600 rounded-xl">
                           <svg width={20} height={20} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="8" y="4" width="84" height="58" rx="10" />
                              <rect x="16" y="12" width="68" height="42" rx="6" />
                              <circle cx="35" cy="4" r="3" fill="currentColor" stroke="none" />
                              <circle cx="65" cy="4" r="3" fill="currentColor" stroke="none" />
                              <line x1="26" y1="64" x2="20" y2="90" />
                              <line x1="38" y1="64" x2="35" y2="90" />
                              <line x1="50" y1="64" x2="50" y2="90" />
                              <line x1="62" y1="64" x2="65" y2="90" />
                              <line x1="74" y1="64" x2="80" y2="90" />
                              <path d="M18 90 Q50 98 82 90" />
                              <text x="50" y="42" textAnchor="middle" fontSize="18" fontWeight="900" fontFamily="Arial,sans-serif" fill="currentColor" stroke="none">HOLD</text>
                           </svg>
                        </div>
                        <div>
                           <h3 className="font-extrabold text-slate-800 text-base">Reason for Payroll Hold</h3>
                           <p className="text-xs text-slate-500 mt-0.5">Select the hold type and provide details</p>
                        </div>
                     </div>
                     <div className="p-6 space-y-4">
                        {/* Dropdown Reason Field */}
                        <div>
                           <label className="block text-sm font-bold text-slate-700 mb-2">
                              Hold Reason <span className="text-rose-500">*</span>
                           </label>
                           <div className="relative">
                              <select
                                 value={holdCategory}
                                 onChange={(e) => setHoldCategory(e.target.value)}
                                 disabled={isHoldLocked}
                                 className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none pr-8 disabled:bg-slate-50 disabled:opacity-80 disabled:cursor-not-allowed"
                              >
                                 <option value="">Select reason...</option>
                                 <option value="Exit Process">Exit Process</option>
                                 <option value="Tax Compliance Issue">Tax Compliance Issue</option>
                                 <option value="PF / ESI Discrepancy">PF / ESI Discrepancy</option>
                                 <option value="Document Verification Pending">Document Verification Pending</option>
                                 <option value="Salary Structure Dispute">Salary Structure Dispute</option>
                                 <option value="Statutory Audit Hold">Statutory Audit Hold</option>
                                 <option value="Banking / Payroll Processing Error">Banking / Payroll Processing Error</option>
                                 <option value="Court / Legal Order">Court / Legal Order</option>
                                 <option value="Other Regulatory Issue">Other Regulatory Issue</option>
                                 <option value="Others">Others</option>
                              </select>
                              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                           </div>
                        </div>

                        {/* Optional Remarks Text Field */}
                        <div>
                           <label className="block text-sm font-bold text-slate-700 mb-2">
                              Remarks <span className="text-slate-400 font-normal">(Optional)</span>
                           </label>
                           <textarea
                              placeholder="Enter any additional details or remarks..."
                              value={holdReason}
                              onChange={(e) => setHoldReason(e.target.value)}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 min-h-[80px] resize-none"
                           />
                        </div>

                        <div className="flex gap-4 pt-1">
                           <button
                              onClick={() => { setShowHoldModal(false); setHoldType(''); setHoldCategory(''); setIsHoldLocked(false); }}
                              className="flex-1 py-3 text-slate-500 font-bold text-xs uppercase tracking-widest hover:bg-slate-50 rounded-xl transition-colors border border-slate-200"
                           >
                              Cancel
                           </button>
                           <button
                              onClick={confirmHold}
                              disabled={!holdCategory}
                              className={`flex-1 py-3 text-white rounded-xl font-bold text-xs uppercase tracking-widest shadow-lg transition-all disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none ${holdCategory ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100' : 'bg-amber-600 hover:bg-amber-700 shadow-amber-100'}`}
                           >
                              Confirm
                           </button>
                        </div>
                     </div>
                  </div>
               </div>
            )}

            {/* Attendance Upload Modal */}
            <AttendanceImportModal
               isOpen={showAttendanceUpload}
               onClose={() => setShowAttendanceUpload(false)}
            />

            {/* Import Employees Modal */}
            <ImportEmployeesModal
               isOpen={showImportEmployeesModal}
               onClose={() => setShowImportEmployeesModal(false)}
               onImport={(data, headers) => {
                  // Store the raw imported data
                  setImportedPayrollData(data);
                  setIsImportedPayroll(true);

                  // Build payrollEmployees from imported rows
                  const importedEmployees = data.map((item: any, idx: number) => ({
                     id: `imported-${idx}`,
                     employee_id: String(item['Employee Code'] || `IMP${String(idx + 1).padStart(3, '0')}`),
                     first_name: String(item['Employee Name'] || 'Employee').split(' ')[0],
                     last_name: String(item['Employee Name'] || '').split(' ').slice(1).join(' ') || String(idx + 1),
                     department: String(item['Business Unit'] || ''),
                     designation: '',
                     business_unit: String(item['Business Unit'] || ''),
                     payrollStatus: String(item['On Hold?'] || '').toLowerCase() === 'yes' ? 'On Hold' : 'Eligible',
                     holdReason: '',
                     holdMonth: '',
                     status: 'Active',
                     avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(String(item['Employee Name'] || idx))}`,
                  }));
                  setPayrollEmployees(importedEmployees);

                  // Build adjustments from imported salary data
                  const importedAdjustments = data.map((item: any, idx: number) => {
                     const gross = parseFloat(item['Total Gross']) || parseFloat(item['Basic Salary']) || 0;
                     const basic = parseFloat(item['Basic Salary']) || Math.round(gross * 0.40);
                     const hra = parseFloat(item['HRA']) || Math.round(gross * 0.20);
                     const conveyance = parseFloat(item['Conveyance Allowance']) || 0;
                     const medical = parseFloat(item['Medical Allowance']) || 0;
                     const professional = parseFloat(item['Professional Allowance']) || 0;
                     const transport = gross - basic - hra - conveyance - medical - professional > 0
                        ? gross - basic - hra - conveyance - medical - professional
                        : 0;
                     const tds = parseFloat(item['TDS']) || 0;
                     const employeePF = parseFloat(item['Employee PF']) || 0;
                     const profTax = parseFloat(item['Professional Tax']) || 0;
                     const netPay = parseFloat(item['Net Pay']) || 0;
                     const totalDeductions = parseFloat(item['Total Deductions']) || tds + employeePF + profTax;
                     const statutoryBonus = parseFloat(item['Statutory Bonus']) || 0;
                     return {
                        id: `imported-${idx}`,
                        db_id: null,
                        employee_id: String(item['Employee Code'] || `IMP${String(idx + 1).padStart(3, '0')}`),
                        name: String(item['Employee Name'] || `Employee ${idx + 1}`),
                        gross,
                        salaryComponents: [
                           { name: 'Basic', amount: basic, type: 'Earning' },
                           { name: 'HRA', amount: hra, type: 'Earning' },
                           { name: 'Conveyance Allowance', amount: conveyance, type: 'Earning' },
                           { name: 'Medical Allowance', amount: medical, type: 'Earning' },
                           { name: 'Professional Allowance', amount: professional, type: 'Earning' },
                           { name: 'Statutory Bonus', amount: statutoryBonus, type: 'Earning' },
                        ].filter(c => c.amount > 0),
                        customComponents: [],
                        bonus: 0,
                        arrears: 0,
                        loanRecovery: 0,
                        salaryAdvanceRecovery: 0,
                        expenseReimbursement: 0,
                        lop: 0,
                        lop_reversal: 0,
                        lopReversal: 0,
                leaveEncashment: (idx % 5) * 1500 + 1000,
                        other: 0,
                        proposedTds: tds,
                        actualTds: tds,
                        employeePF,
                        profTax,
                        totalDeductions,
                        netPay,
                        is_exit: false,
                        isEditing: false,
                     };
                  });
                  setAdjustments(importedAdjustments);
               }}
            />
            
            {/* Critical Payroll Issues Panel */}
            {showCriticalIssuesPanel && (
               <div className="fixed inset-0 z-[150] flex justify-end">
                  <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setShowCriticalIssuesPanel(false)}></div>
                  <div className="relative w-full max-w-4xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500 ease-out">
                     <div className="bg-slate-50 border-b border-slate-200 p-6 flex flex-col gap-4">
                        <div className="flex justify-between items-center">
                           <div className="flex items-center gap-3">
                              <div className="p-2.5 bg-rose-100 text-rose-600 rounded-xl shadow-inner">
                                 <AlertTriangle size={22} />
                              </div>
                              <div>
                                 <h2 className="text-xl font-black text-slate-800 tracking-tight">Critical Payroll Issues</h2>
                              </div>
                           </div>
                           <button
                              onClick={() => setShowCriticalIssuesPanel(false)}
                              className="p-2 hover:bg-slate-200 rounded-full transition-colors group"
                           >
                              <X size={20} className="text-slate-400 group-hover:text-slate-600" />
                           </button>
                        </div>
                     </div>

                     <div className="flex-1 overflow-y-auto p-6">
                        <div className="space-y-4">
                           {/* Issue 1 */}
                           <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 shadow-sm">
                              <div className="flex items-start gap-4">
                                 <div className="w-10 h-10 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center shrink-0">
                                    <AlertCircle size={20} />
                                 </div>
                                 <div className="flex-1">
                                    <div className="flex items-center justify-between gap-4">
                                       <h3 className="font-bold text-slate-800">PF Contribution Mismatch</h3>
                                       <span className="px-2.5 py-1 bg-rose-100 text-rose-700 text-[10px] font-bold uppercase tracking-wider rounded-full">High</span>
                                    </div>
                                    <p className="text-slate-600 text-sm mt-1">Employee PF contribution doesn't match employer contribution for Oct 2025.</p>
                                    <div className="mt-3 flex items-center gap-2 text-sm">
                                       <span className="font-medium text-slate-700">EMP001 - Rahul Sharma</span>
                                       <span className="text-slate-400">|</span>
                                       <span className="text-slate-500">Engineering</span>
                                    </div>
                                 </div>
                              </div>
                              <div className="mt-4 flex gap-3">
                                 <button className="px-4 py-2 bg-rose-600 text-white rounded-lg text-sm font-bold hover:bg-rose-700 transition-colors flex-1">
                                    Resolve
                                 </button>
                                 <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50 transition-colors flex-1">
                                    View Details
                                 </button>
                              </div>
                           </div>

                           {/* Issue 2 */}
                           <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 shadow-sm">
                              <div className="flex items-start gap-4">
                                 <div className="w-10 h-10 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center shrink-0">
                                    <AlertCircle size={20} />
                                 </div>
                                 <div className="flex-1">
                                    <div className="flex items-center justify-between gap-4">
                                       <h3 className="font-bold text-slate-800">TDS Calculation Error</h3>
                                       <span className="px-2.5 py-1 bg-amber-100 text-amber-700 text-[10px] font-bold uppercase tracking-wider rounded-full">Medium</span>
                                    </div>
                                    <p className="text-slate-600 text-sm mt-1">TDS not calculated for variable pay components exceeding exemption limit.</p>
                                    <div className="mt-3 flex items-center gap-2 text-sm">
                                       <span className="font-medium text-slate-700">EMP045 - Priya Patel</span>
                                       <span className="text-slate-400">|</span>
                                       <span className="text-slate-500">Sales</span>
                                    </div>
                                 </div>
                              </div>
                              <div className="mt-4 flex gap-3">
                                 <button className="px-4 py-2 bg-rose-600 text-white rounded-lg text-sm font-bold hover:bg-rose-700 transition-colors flex-1">
                                    Resolve
                                 </button>
                                 <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50 transition-colors flex-1">
                                    View Details
                                 </button>
                              </div>
                           </div>
                        </div>
                     </div>

                     <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
                        <button
                           onClick={() => setShowCriticalIssuesPanel(false)}
                           className="px-6 py-2.5 bg-white border border-indigo-600 text-indigo-600 rounded-xl font-bold text-sm hover:bg-indigo-50 shadow-sm transition-all"
                        >
                           Export Issues
                        </button>
                        <button
                           onClick={() => setShowCriticalIssuesPanel(false)}
                           className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 shadow-sm transition-all"
                        >
                           Skip & Proceed
                        </button>
                     </div>
                  </div>
               </div>
            )}

            {/* Add Performance Bonus Modal */}
            {showBonusModal && !readOnly && (
               <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                  <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
                     <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-purple-50/50">
                        <h3 className="font-bold text-purple-900 text-sm">Add Performance Bonus</h3>
                        <button onClick={() => setShowBonusModal(false)}><X size={18} className="text-slate-400 hover:text-slate-600" /></button>
                     </div>
                     <div className="p-6 space-y-4">
                        <div>
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Select Employee</label>
                           <select
                              value={selectedBonusEmp}
                              onChange={(e) => setSelectedBonusEmp(e.target.value)}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 bg-white"
                           >
                              <option value="">Select...</option>
                              {adjustments.map(adj => (
                                 <option key={adj.id} value={adj.id}>{adj.name}</option>
                              ))}
                           </select>
                        </div>
                        {/* ... rest of bonus modal fields ... */}
                        <div>
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Amount</label>
                           <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                              <input
                                 type="number"
                                 value={bonusAmount}
                                 onChange={(e) => setBonusAmount(e.target.value)}
                                 className="w-full pl-6 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                                 placeholder="0.00"
                              />
                           </div>
                        </div>
                     </div>
                     <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                        <button onClick={() => setShowBonusModal(false)} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50">Cancel</button>
                        <button
                           onClick={handleAddBonus}
                           disabled={!selectedBonusEmp || !bonusAmount}
                           className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50 shadow-sm"
                        >
                           Add Bonus
                        </button>
                     </div>
                  </div>
               </div>
            )}

            {/* Add One-Time Component Modal */}
            {showAddCompModal && addCompTargetId && !readOnly && (
               <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                  <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden border border-violet-100">
                     <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-violet-50/50">
                        <div className="flex items-center gap-2">
                           <div>
                              <h3 className="font-bold text-violet-900 text-sm">Add One-Time Component</h3>
                              <p className="text-[11px] text-violet-500 font-medium">
                                 {adjustments.find(a => a.id === addCompTargetId)?.name || ''}
                              </p>
                           </div>
                        </div>
                        <button onClick={() => { setShowAddCompModal(false); setAddCompName(''); setAddCompAmount(''); setAddCompType('Earning'); }}>
                           <X size={18} className="text-slate-400 hover:text-slate-600" />
                        </button>
                     </div>
                     <div className="p-6 space-y-4">
                        <div>
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Component Type</label>
                           <div className="flex gap-3">
                              <label className="flex items-center gap-2 cursor-pointer group flex-1">
                                 <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${addCompType === 'Earning' ? 'border-emerald-600' : 'border-slate-300 group-hover:border-emerald-300'}`}>
                                    {addCompType === 'Earning' && <div className="w-2.5 h-2.5 rounded-full bg-emerald-600" />}
                                 </div>
                                 <input type="radio" name="compType" className="hidden" checked={addCompType === 'Earning'} onChange={() => { setAddCompType('Earning'); setAddCompName(''); }} />
                                 <span className={`text-sm font-semibold ${addCompType === 'Earning' ? 'text-emerald-700' : 'text-slate-500'}`}>Earning</span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer group flex-1">
                                 <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${addCompType === 'Deduction' ? 'border-rose-600' : 'border-slate-300 group-hover:border-rose-300'}`}>
                                    {addCompType === 'Deduction' && <div className="w-2.5 h-2.5 rounded-full bg-rose-600" />}
                                 </div>
                                 <input type="radio" name="compType" className="hidden" checked={addCompType === 'Deduction'} onChange={() => { setAddCompType('Deduction'); setAddCompName(''); }} />
                                 <span className={`text-sm font-semibold ${addCompType === 'Deduction' ? 'text-rose-700' : 'text-slate-500'}`}>Deduction</span>
                              </label>
                           </div>
                        </div>
                        <div>
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Component Name</label>
                           <select
                              value={addCompName}
                              onChange={(e) => setAddCompName(e.target.value)}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 bg-white"
                           >
                              <option value="">Select Component</option>
                              {(addCompType === 'Earning' ? EARNING_COMPONENTS : DEDUCTION_COMPONENTS).map(comp => (
                                 <option key={comp} value={comp}>{comp}</option>
                              ))}
                           </select>
                        </div>
                        <div>
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Amount</label>
                           <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                              <input
                                 type="number"
                                 value={addCompAmount}
                                 onChange={(e) => setAddCompAmount(e.target.value)}
                                 className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
                                 placeholder="0.00"
                              />
                           </div>
                        </div>
                        {addCompName && addCompAmount && (
                           <div className={`px-3 py-2 rounded-lg text-xs font-bold border ${addCompType === 'Earning' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                              {addCompType === 'Earning' ? '+' : '−'}₹{parseFloat(addCompAmount || '0').toLocaleString()} will be {addCompType === 'Earning' ? 'added to' : 'deducted from'} Net Pay
                           </div>
                        )}
                     </div>
                     <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                        <button
                           onClick={() => { setShowAddCompModal(false); setAddCompName(''); setAddCompAmount(''); setAddCompType('Earning'); }}
                           className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50"
                        >
                           Cancel
                        </button>
                        <button
                           onClick={handleAddCustomComponent}
                           disabled={!addCompName.trim() || !addCompAmount}
                           className="px-4 py-2 bg-[#444CE7] text-white rounded-lg text-sm font-medium hover:bg-[#444CE7]/90 disabled:opacity-50 shadow-sm"
                        >
                           Add
                        </button>
                     </div>
                  </div>
               </div>
            )}

            {/* Row-Level LOP Reversal Modal */}
            {showRowLopModal && rowLopTargetId && !readOnly && (
               <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                  <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden border border-amber-100">
                     <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-amber-50/50">
                        <div className="flex items-center gap-2">
                           <Undo size={18} className="text-amber-600" />
                           <h3 className="font-bold text-amber-900 text-sm">Reverse LOP</h3>
                        </div>
                        <button onClick={() => setShowRowLopModal(false)}><X size={18} className="text-slate-400 hover:text-slate-600" /></button>
                     </div>
                     <div className="p-6 space-y-5">
                        <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Employee Name</p>
                           <p className="text-sm font-bold text-slate-800">{adjustments.find(e => e.id === rowLopTargetId)?.name}</p>
                        </div>

                        <div>
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Number of Days to Reversed</label>
                           <div className="relative">
                              <input
                                 type="number"
                                 step="0.5"
                                 value={rowLopDays}
                                 onChange={(e) => setRowLopDays(e.target.value)}
                                 autoFocus
                                 className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                 placeholder="0"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">Days</span>
                           </div>
                        </div>

                        <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-100 flex justify-between items-center">
                           <span className="text-xs font-bold text-emerald-700 uppercase">Calculated Reversal Amount</span>
                           <span className="text-lg font-bold text-emerald-800">
                              ₹ {Math.round((adjustments.find(e => e.id === rowLopTargetId)?.gross || 0) / 30 * (parseFloat(rowLopDays) || 0)).toLocaleString()}
                           </span>
                        </div>
                     </div>
                     <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                        <button onClick={() => setShowRowLopModal(false)} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50">Cancel</button>
                        <button
                           onClick={confirmRowLopReversal}
                           className="px-8 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 shadow-md shadow-blue-200/50 transition-all font-bold"
                        >
                           Submit
                        </button>
                     </div>
                  </div>
               </div>
            )}

            {/* Recover LOP Modal */}
            {showLopModal && !readOnly && (
               <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                  <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
                     <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-amber-50/50">
                        <h3 className="font-bold text-amber-900 text-sm">Recover Loss of Pay</h3>
                        <button onClick={() => setShowLopModal(false)}><X size={18} className="text-slate-400 hover:text-slate-600" /></button>
                     </div>

                     <div className="p-6 flex-1 overflow-y-auto">
                        {/* Add Employee Section */}
                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6">
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Add Employee for Reversal</label>
                           <div className="flex gap-2">
                              <div className="flex-1">
                                 <select
                                    value={selectedLopEmp}
                                    onChange={(e) => setSelectedLopEmp(e.target.value)}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 bg-white"
                                 >
                                    <option value="">Select Employee...</option>
                                    {adjustments.map(adj => (
                                       <option key={adj.id} value={adj.id}>{adj.name}</option>
                                    ))}
                                 </select>
                              </div>
                              <button
                                 onClick={handleAddLopEmployee}
                                 disabled={!selectedLopEmp}
                                 className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-white hover:text-amber-600 hover:border-amber-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                 <Plus size={16} /> Add
                              </button>
                           </div>
                        </div>

                        {/* List Section */}
                        {lopReversalList.length > 0 ? (
                           <div className="space-y-3">
                              <div className="flex text-xs font-bold text-slate-400 px-2 uppercase tracking-wide">
                                 <span className="flex-1">Employee</span>
                                 <span className="w-20 text-center">Days</span>
                                 <span className="w-24 text-right">Amount</span>
                                 <span className="w-8"></span>
                              </div>
                              {lopReversalList.map((item) => (
                                 <div key={item.id} className="flex items-center gap-3 p-3 border border-slate-100 rounded-lg bg-white shadow-sm group hover:border-amber-200 transition-colors">
                                    <div className="flex-1 font-medium text-sm text-slate-700">{item.name}</div>
                                    <div className="w-20">
                                       <input
                                          type="number"
                                          value={item.days}
                                          onChange={(e) => updateLopDays(item.id, e.target.value)}
                                          className="w-full px-2 py-1 border border-slate-200 rounded text-center text-sm focus:outline-none focus:border-amber-500"
                                       />
                                    </div>
                                    <div className="w-24 text-right font-bold text-emerald-600 text-sm">
                                       ₹{item.amount.toLocaleString()}
                                    </div>
                                    <button
                                       onClick={() => removeLopEmployee(item.id)}
                                       className="w-8 flex justify-end text-slate-300 hover:text-rose-500 transition-colors"
                                    >
                                       <Trash2 size={16} />
                                    </button>
                                 </div>
                              ))}
                              <div className="flex justify-between items-center px-3 pt-2 border-t border-dashed border-slate-200 font-bold text-sm text-slate-700">
                                 <span>Total Reversal</span>
                                 <span>₹{lopReversalList.reduce((sum, i) => sum + i.amount, 0).toLocaleString()}</span>
                              </div>
                           </div>
                        ) : (
                           <div className="text-center py-8 text-slate-400 text-sm">
                              No employees selected for reversal yet.
                           </div>
                        )}
                     </div>

                     <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                        <button onClick={() => setShowLopModal(false)} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50">Cancel</button>
                        <button
                           onClick={handleApplyReversal}
                           disabled={lopReversalList.length === 0}
                           className="px-6 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900 disabled:opacity-50 shadow-sm"
                        >
                           Apply Reversal
                        </button>
                     </div>
                  </div>
               </div>
            )}
            {showStep3ConfirmDialog && (
               <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                  <div className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
                     <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-blue-50">
                        <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
                           <Info size={20} />
                        </div>
                        <div>
                           <h3 className="font-extrabold text-slate-800 text-base">Confirm Completion</h3>
                        </div>
                     </div>
                     <div className="p-8 space-y-6">
                        <p className="text-slate-600 leading-relaxed font-medium">
                           Are you sure you want to continue to next step and mark this step as complete?
                        </p>
                     </div>
                     <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                        <button
                           onClick={() => setShowStep3ConfirmDialog(false)}
                           className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-md font-bold text-sm hover:bg-slate-50 transition-colors"
                        >
                           No
                        </button>
                        <button
                           onClick={() => {
                              setCurrentStep(3);
                              setShowStep3ConfirmDialog(false);
                           }}
                           className="px-8 py-2 bg-blue-600 text-white rounded-md font-bold text-sm hover:bg-blue-700 shadow-md shadow-blue-200/50 transition-all"
                        >
                           Yes
                        </button>
                     </div>
                  </div>
               </div>
            )}
            {showStep4BackConfirmDialog && (
               <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                  <div className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
                     <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-rose-50">
                        <div className="p-2 bg-rose-100 text-rose-600 rounded-xl">
                           <AlertTriangle size={20} />
                        </div>
                        <div>
                           <h3 className="font-extrabold text-slate-800 text-base">Confirm Go Back</h3>
                        </div>
                     </div>
                     <div className="p-8 space-y-6">
                        <p className="text-slate-600 leading-relaxed font-medium">
                           Are you sure you want to go back to previous screen, going back will discard your unsaved changes.
                        </p>
                     </div>
                     <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                        <button
                           onClick={() => setShowStep4BackConfirmDialog(false)}
                           className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-md font-bold text-sm hover:bg-slate-50 transition-colors"
                        >
                           No
                        </button>
                        <button
                           onClick={() => {
                              setCurrentStep(2);
                              setShowStep4BackConfirmDialog(false);
                           }}
                           className="px-8 py-2 bg-rose-600 text-white rounded-md font-bold text-sm hover:bg-rose-700 shadow-md shadow-rose-200/50 transition-all"
                        >
                           Yes
                        </button>
                     </div>
                  </div>
               </div>
            )}
            {showStep4NextConfirmDialog && (
               <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                  <div className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
                     <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-blue-50">
                        <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
                           <Info size={20} />
                        </div>
                        <div>
                           <h3 className="font-extrabold text-slate-800 text-base">Confirm Completion</h3>
                        </div>
                     </div>
                     <div className="p-8 space-y-6">
                        <p className="text-slate-600 leading-relaxed font-medium">
                           Are you sure you want to continue to next step and mark this step as complete?
                        </p>
                     </div>
                     <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                        <button
                           onClick={() => setShowStep4NextConfirmDialog(false)}
                           className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-md font-bold text-sm hover:bg-slate-50 transition-colors"
                        >
                           No
                        </button>
                        <button
                           onClick={() => {
                              setCurrentStep(4);
                              setShowStep4NextConfirmDialog(false);
                           }}
                           className="px-8 py-2 bg-blue-600 text-white rounded-md font-bold text-sm hover:bg-blue-700 shadow-md shadow-blue-200/50 transition-all"
                        >
                           Yes
                        </button>
                     </div>
                  </div>
               </div>
            )}
            {showStep5BackConfirmDialog && (
               <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                  <div className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
                     <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-rose-50">
                        <div className="p-2 bg-rose-100 text-rose-600 rounded-xl">
                           <AlertTriangle size={20} />
                        </div>
                        <div>
                           <h3 className="font-extrabold text-slate-800 text-base">Confirm Go Back</h3>
                        </div>
                     </div>
                     <div className="p-8 space-y-6">
                        <p className="text-slate-600 leading-relaxed font-medium">
                           Are you sure you want to go back to previous screen, going back will discard your unsaved changes.
                        </p>
                     </div>
                     <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                        <button
                           onClick={() => setShowStep5BackConfirmDialog(false)}
                           className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-md font-bold text-sm hover:bg-slate-50 transition-colors"
                        >
                           No
                        </button>
                        <button
                           onClick={() => {
                              setCurrentStep(3);
                              setShowStep5BackConfirmDialog(false);
                           }}
                           className="px-8 py-2 bg-rose-600 text-white rounded-md font-bold text-sm hover:bg-rose-700 shadow-md shadow-rose-200/50 transition-all"
                        >
                           Yes
                        </button>
                     </div>
                  </div>
               </div>
            )}
         </>
      );

      return (
         <ModalContainer {...containerProps}>
            {isPage ? (
               <div className="flex flex-col h-full bg-slate-50">
                  {innerContent}
               </div>
            ) : (
               <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl overflow-hidden flex flex-col max-h-[90vh]">
                  {innerContent}
               </div>
            )}
         </ModalContainer>
      );
   };

export const ExportEmployeesModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
   if (!isOpen) return null;
   return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
         <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
               <h3 className="font-bold text-slate-800">Export Employee Data</h3>
               <button onClick={onClose}><X size={20} className="text-slate-400 hover:text-slate-600" /></button>
            </div>
            <div className="p-6 space-y-4">
               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Select Format</label>
                  <div className="grid grid-cols-2 gap-3">
                     <label className="flex items-center justify-center gap-2 p-3 border border-indigo-200 bg-indigo-50 text-indigo-700 rounded-lg cursor-pointer font-medium">
                        <input type="radio" name="format" defaultChecked className="hidden" />
                        <FileSpreadsheet size={18} /> Excel (.xlsx)
                     </label>
                     <label className="flex items-center justify-center gap-2 p-3 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg cursor-pointer font-medium transition-colors">
                        <input type="radio" name="format" className="hidden" />
                        <FileText size={18} /> CSV
                     </label>
                  </div>
               </div>
               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Data Range</label>
                  <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                     <option>All Active Employees</option>
                     <option>All Employees (Including Ex-employees)</option>
                     <option>New Joinees (This Month)</option>
                  </select>
               </div>
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
               <button onClick={onClose} className="px-4 py-2 text-slate-600 hover:bg-white rounded-lg text-sm font-medium transition-colors">Cancel</button>
               <button className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 text-sm font-medium transition-colors flex items-center gap-2">
                  <Download size={16} /> Export
               </button>
            </div>
         </div>
      </div>
   );
};

export const ExportAllDataModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
   if (!isOpen) return null;
   return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
         <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
               <h3 className="font-bold text-slate-800">Export All Company Data</h3>
               <button onClick={onClose}><X size={20} className="text-slate-400 hover:text-slate-600" /></button>
            </div>
            <div className="p-6 space-y-4">
               <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg flex gap-3">
                  <AlertCircle className="text-amber-600 shrink-0 mt-0.5" size={18} />
                  <div>
                     <p className="text-sm font-bold text-amber-800">Confidential Data</p>
                     <p className="text-xs text-amber-700 mt-1">This export contains sensitive PII and financial data. Please ensure it is handled securely.</p>
                  </div>
               </div>
               <div>
                  <label className="flex items-center gap-2 cursor-pointer mb-4">
                     <input type="checkbox" defaultChecked className="rounded text-indigo-600 focus:ring-indigo-500" />
                     <span className="text-sm text-slate-700 font-medium">Password Protect File (Recommended)</span>
                  </label>
                  <div className="space-y-2">
                     <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer">
                        <input type="checkbox" defaultChecked className="rounded text-indigo-600" />
                        <span className="text-sm text-slate-700">Employee Master Data</span>
                     </label>
                     <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer">
                        <input type="checkbox" defaultChecked className="rounded text-indigo-600" />
                        <span className="text-sm text-slate-700">Payroll History (Current FY)</span>
                     </label>
                     <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer">
                        <input type="checkbox" defaultChecked className="rounded text-indigo-600" />
                        <span className="text-sm text-slate-700">Compliance Documents</span>
                     </label>
                  </div>
               </div>
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
               <button onClick={onClose} className="px-4 py-2 text-slate-600 hover:bg-white rounded-lg text-sm font-medium transition-colors">Cancel</button>
               <button className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 text-sm font-medium transition-colors flex items-center gap-2">
                  <ShieldCheck size={16} /> Secure Export
               </button>
            </div>
         </div>
      </div>
   );
};

// --- Attendance Import Modal (Multi-step CSV Upload) ---
const AttendanceImportModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
   const [step, setStep] = useState(1);

   if (!isOpen) return null;

   return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
         <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white">
               <h3 className="font-bold text-slate-800 text-lg">Import Employees Attendance</h3>
               <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
                  <X size={20} />
               </button>
            </div>

            {/* Stepper */}
            <div className="px-12 py-8 bg-white border-b border-slate-50">
               <div className="flex items-center justify-between max-w-2xl mx-auto relative">
                  <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-100 -z-10 -translate-y-1/2"></div>
                  {[
                     { id: 1, label: 'Prepare' },
                     { id: 2, label: 'Upload' },
                     { id: 3, label: 'Results' }
                  ].map((s) => (
                     <div key={s.id} className="flex flex-col items-center gap-2 relative bg-white px-4">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ring-4 ring-white ${step === s.id ? 'bg-indigo-600 text-white ring-indigo-50' :
                           step > s.id ? 'bg-indigo-100 text-indigo-600' :
                              'bg-white border-2 border-slate-200 text-slate-300'
                           }`}>
                           {step > s.id ? <Check size={12} /> : s.id}
                        </div>
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${step === s.id ? 'text-indigo-600' : 'text-slate-400'}`}>{s.label}</span>
                     </div>
                  ))}
               </div>
            </div>

            {/* Content (Prepare Step) */}
            <div className="flex-1 overflow-y-auto p-8 flex gap-12">
               {/* Left side */}
               <div className="flex-1 space-y-8">
                  <div className="p-6 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 flex flex-col items-center text-center">
                     <p className="text-sm text-slate-600 mb-6">
                        Download a <button className="text-indigo-600 font-bold hover:underline">Sample File</button>.
                     </p>

                     <button className="w-full max-w-md py-3 px-6 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-xl font-bold text-sm hover:bg-indigo-100 transition-all flex items-center justify-center gap-2 mb-4">
                        Upload Excel File
                     </button>
                  </div>
               </div>

               {/* Right side - Instructions */}
               <div className="w-80 border-l border-slate-100 pl-8 space-y-6">
                  <h4 className="font-bold text-slate-800">Instructions:</h4>
                  <ul className="space-y-4">
                     {[
                        "Do not change the column names provided in the sample Excel template.",
                        "Columns indicated in red color are mandatory fields.",
                        "Ensure to follow correct data types for each column.",
                        "Once the import is complete, verify that the data has been accurately imported. Cross-check a few records to ensure consistency."
                     ].map((text, i) => (
                        <li key={i} className="flex gap-3 text-sm text-slate-500 leading-relaxed">
                           <span className="text-slate-300 transform translate-y-2">•</span>
                           <span>{text}</span>
                        </li>
                     ))}
                  </ul>
               </div>
            </div>

            {/* Footer */}
            <div className="px-8 py-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
               <button onClick={onClose} className="px-10 py-2.5 border border-slate-200 bg-white text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors">
                  Cancel
               </button>
               <button
                  onClick={() => step < 3 && setStep(s => s + 1)}
                  className="px-10 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 shadow-md shadow-indigo-100 transition-all"
               >
                  {step === 3 ? 'Finish' : 'Next'}
               </button>
            </div>
         </div>
      </div>
   );
};

// --- Import Employees Modal ---
interface ImportEmployeesModalProps {
   isOpen: boolean;
   onClose: () => void;
   onImport?: (data: any[], headers: string[]) => void;
}

export const ImportEmployeesModal: React.FC<ImportEmployeesModalProps> = ({ isOpen, onClose, onImport }) => {
   const [step, setStep] = useState(1);
   const [file, setFile] = useState<File | null>(null);
   const [sendOnboardingEmails, setSendOnboardingEmails] = useState(false);
   const [isUploading, setIsUploading] = useState(false);
   const [uploadProgress, setUploadProgress] = useState(0);
   const fileInputRef = useRef<HTMLInputElement>(null);
   const [parsedData, setParsedData] = useState<any[]>([]);
   const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);

   useEffect(() => {
      if (!isOpen) {
         setStep(1);
         setFile(null);
         setSendOnboardingEmails(false);
         setIsUploading(false);
         setUploadProgress(0);
         setParsedData([]);
         setParsedHeaders([]);
      }
   }, [isOpen]);

   const parseExcelFile = (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
         try {
            const data = new Uint8Array(e.target?.result as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            
            const json: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            if (json.length > 0) {
               const headers = (json[0] as any[]).map(h => String(h || '').trim()).filter(Boolean);
               const rows = json.slice(1).filter((row: any[]) => row && row.length > 0 && row.some(cell => cell !== null && cell !== undefined && cell !== ""));
               
               const formattedRows = rows.map((row: any[]) => {
                  const obj: any = {};
                  headers.forEach((h, idx) => {
                     obj[h] = row[idx] !== undefined && row[idx] !== null ? row[idx] : "";
                  });
                  return obj;
               });
               
               setParsedHeaders(headers);
               setParsedData(formattedRows);
            }
         } catch (error) {
            console.error("Error parsing excel file:", error);
         }
      };
      reader.readAsArrayBuffer(file);
   };

   if (!isOpen) return null;

   const handleDownloadSample = async () => {
      const headers = [
         "Payroll Type",
         "Month",
         "Business Unit",
         "Employee Name",
         "Employee Code",
         "Absent Days",
         "Present Days",
         "Paid Leaves",
         "Unpaid Leaves",
         "LOP Days",
         "Payable Days",
         "Basic Salary",
         "Conveyance Allowance",
         "HRA",
         "Medical Allowance",
         "Professional Allowance",
         "Statutory Bonus",
         "Professional Tax",
         "Employee PF",
         "TDS",
         "PF Charges",
         "EDLI Contribution",
         "EDLI Charges",
         "Employer PF",
         "Employer Gratuity",
         "Total Gross",
         "Total Deductions",
         "Net Pay",
         "Total CTC",
         "On Hold?"
      ];
      
      const rows = [
         [
            "Regular Monthly Payroll",
            "July 2026",
            "Mindinventory",
            "Sachin Tendulkar",
            "CO-059",
            ...Array(25).fill("")
         ]
      ];

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Variable Pay Adjustments");

      worksheet.columns = headers.map(header => ({
         header,
         key: header,
         width: Math.max(header.length + 5, 15)
      }));

      rows.forEach(row => {
         worksheet.addRow(row);
      });

      const firstRow = worksheet.getRow(1);
      headers.forEach((header, index) => {
         const cell = firstRow.getCell(index + 1);
         cell.font = {
            name: 'Segoe UI',
            size: 11,
            bold: true
         };
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
         type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "variable_pay_adjustments_sample.xlsx";
      anchor.click();
      window.URL.revokeObjectURL(url);
   };

   const handleUploadClick = () => {
      fileInputRef.current?.click();
   };

   const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
         setFile(e.target.files[0]);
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
         parseExcelFile(file);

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
      } else if (step === 2) {
         setStep(3);
      }
   };

   const handleBack = () => {
      if (step > 1) {
         setStep(prev => prev - 1);
      }
   };

   return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
         <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-100 animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white">
               <h3 className="font-bold text-slate-800 text-lg">Import Variable Pay - Create new records</h3>
               <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
                  <X size={20} />
               </button>
            </div>

            {/* Stepper */}
            <div className="px-12 py-8 bg-white border-b border-slate-100">
               <div className="flex items-center justify-between max-w-2xl mx-auto relative">
                  <div className="absolute top-4 left-0 w-full h-0.5 bg-slate-200 -translate-y-1/2 -z-10"></div>
                  {[
                     { id: 1, label: 'Prepare' },
                     { id: 2, label: 'Upload' },
                     { id: 3, label: 'Results' }
                  ].map((s) => {
                     const isActive = step === s.id;
                     const isCompleted = step > s.id;
                     return (
                        <div key={s.id} className="flex flex-col items-center gap-2 relative bg-white px-6 z-10">
                           <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                              isActive ? 'border-blue-600 bg-white ring-4 ring-blue-50' :
                              isCompleted ? 'border-blue-600 bg-blue-600 text-white' :
                              'border-slate-200 bg-white text-slate-300'
                           }`}>
                              {isCompleted ? (
                                 <Check size={16} strokeWidth={3} />
                              ) : isActive ? (
                                 <div className="w-3.5 h-3.5 bg-blue-600 rounded-full" />
                              ) : (
                                 <span className="text-xs font-bold text-slate-300">{s.id}</span>
                              )}
                           </div>
                           <span className={`text-xs font-bold transition-all ${
                              isActive ? 'text-blue-600 font-extrabold' :
                              isCompleted ? 'text-blue-600' :
                              'text-slate-400 font-medium'
                           }`}>
                              {s.label}
                           </span>
                        </div>
                     );
                  })}
               </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-8 flex flex-col bg-white">
               {step === 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12 min-h-[300px]">
                     {/* Left side */}
                     <div className="space-y-6 flex flex-col justify-center">
                        <div className="text-sm text-slate-600">
                           Download a{' '}
                           <span onClick={handleDownloadSample} className="text-blue-600 font-bold hover:underline cursor-pointer">
                              Sample File
                           </span>.
                        </div>

                        <div className="space-y-4">
                           <div 
                              onClick={handleUploadClick}
                              className="w-full py-3.5 text-center border border-blue-200 bg-blue-50/40 hover:bg-blue-50/60 rounded-lg cursor-pointer transition-all flex items-center justify-center font-bold text-blue-700 text-sm"
                           >
                              Upload Excel File <span className="text-rose-500 ml-1">*</span>
                              <input
                                 type="file"
                                 ref={fileInputRef}
                                 onChange={handleFileChange}
                                 className="hidden"
                                 accept=".xlsx,.xls,.csv"
                              />
                           </div>

                           {file && (
                              <div className="mt-2 text-xs text-slate-500 flex items-center gap-1.5 animate-in fade-in">
                                 <Check className="text-emerald-600" size={14} strokeWidth={3} />
                                 Selected: <span className="font-semibold text-slate-700">{file.name}</span>
                              </div>
                           )}
                        </div>
                     </div>

                     {/* Right side - Instructions */}
                     <div className="border-l border-slate-100 pl-12 flex flex-col justify-center space-y-4">
                        <h4 className="font-bold text-slate-800 text-sm">Instructions:</h4>
                        <ul className="space-y-3.5">
                           {[
                              "Do not change the column names provided in the sample Excel template.",
                              "Columns indicated in red color are mandatory fields.",
                              "Ensure to follow correct data types for each column.",
                              "Once the import is complete, verify that the data has been accurately imported. Cross-check a few records to ensure consistency."
                           ].map((text, i) => (
                              <li key={i} className="flex gap-3 text-xs text-slate-500 leading-relaxed font-medium">
                                 <span className="text-slate-300 transform translate-y-1 select-none">•</span>
                                 <span>{text}</span>
                              </li>
                           ))}
                        </ul>
                     </div>
                  </div>
               )}

               {step === 2 && (
                  <div className="flex-1 flex flex-col items-center justify-center min-h-[300px]">
                     {isUploading ? (
                        <div className="w-full max-w-xl space-y-6 animate-in fade-in duration-300">
                           <div className="bg-indigo-50/50 border border-indigo-200 rounded-xl p-4 flex items-start gap-3.5 shadow-sm">
                              <div className="p-1 bg-indigo-100 rounded-full text-indigo-600 shrink-0 mt-0.5">
                                 <Info size={18} />
                              </div>
                              <div className="text-sm text-indigo-800 leading-relaxed font-medium">
                                 We're currently uploading your file <span className="font-bold font-mono">'{file?.name || 'employees_compensation_sample.xlsx'}'</span>.
                                 <br />
                                 <span className="text-indigo-600 font-normal mt-0.5 block">Please be patient while we fully process your data. This could take some time to complete.</span>
                              </div>
                           </div>

                           <div className="space-y-2">
                              <div className="flex justify-between text-xs font-bold text-slate-500 uppercase">
                                 <span>Uploading & Processing</span>
                                 <span>{uploadProgress}%</span>
                              </div>
                              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                 <div 
                                    className="h-full bg-indigo-600 rounded-full transition-all duration-150"
                                    style={{ width: `${uploadProgress}%` }}
                                 />
                              </div>
                           </div>
                           
                           <div className="flex justify-center items-center py-6">
                              <div className="relative w-12 h-12 animate-spin">
                                 {[...Array(12)].map((_, i) => (
                                    <div
                                       key={i}
                                       className="absolute w-2 h-2 bg-indigo-500 rounded-full"
                                       style={{
                                          top: `${50 + 40 * Math.sin((i * 2 * Math.PI) / 12)}%`,
                                          left: `${50 + 40 * Math.cos((i * 2 * Math.PI) / 12)}%`,
                                          transform: 'translate(-50%, -50%)',
                                          opacity: 0.15 + (i * 0.85) / 11,
                                       }}
                                    />
                                 ))}
                              </div>
                           </div>
                        </div>
                     ) : (
                        <div className="space-y-6 text-center animate-in fade-in duration-300">
                           <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto animate-bounce">
                              <Check size={32} strokeWidth={3} />
                           </div>
                           <div>
                              <h4 className="text-lg font-bold text-slate-800">File Processed Successfully!</h4>
                              <p className="text-sm text-slate-500 mt-2">File name: <span className="font-semibold text-slate-700 font-mono">{file?.name}</span></p>
                              <p className="text-xs text-slate-400 mt-1">Ready for database integration.</p>
                           </div>
                        </div>
                     )}
                  </div>
               )}

               {step === 3 && (
                  <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full space-y-6 min-h-[300px] animate-in fade-in duration-300">
                     <div className="w-full bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3.5 shadow-sm">
                        <div className="p-1 bg-emerald-100 rounded-full text-emerald-600 shrink-0">
                           <CheckCircle size={18} />
                        </div>
                        <div className="text-sm font-semibold text-emerald-800">
                           All records imported successfully!
                        </div>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="border border-slate-200 bg-white rounded-xl p-6 flex items-center gap-5 shadow-sm">
                           <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100/50 shrink-0">
                              <Check size={24} strokeWidth={3} />
                           </div>
                           <div className="text-sm font-bold text-slate-700 leading-tight">
                              {parsedData.length > 0 ? parsedData.length : 5} record(s) imported successfully.
                           </div>
                        </div>

                        <div className="border border-slate-200 bg-white rounded-xl p-6 flex items-center gap-5 shadow-sm">
                           <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 border border-rose-100/50 shrink-0">
                              <X size={24} strokeWidth={3} />
                           </div>
                           <div className="text-sm font-bold text-slate-700 leading-tight">
                              0 record(s) failed to import.
                           </div>
                        </div>
                     </div>

                     {parsedData.length > 0 && (
                        <div className="flex-1 flex flex-col space-y-3">
                           <h4 className="text-sm font-bold text-slate-800">Imported Employee Data:</h4>
                           <div className="border border-slate-200 bg-white rounded-xl overflow-hidden shadow-sm">
                              <div className="overflow-x-auto overflow-y-auto max-h-[300px]">
                                 <table className="w-full text-left text-xs border-collapse table-auto">
                                    <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 sticky top-0 z-10 border-b border-slate-200 tracking-wider">
                                       <tr>
                                          {parsedHeaders.map((header, i) => (
                                             <th key={i} className="px-4 py-3 whitespace-nowrap">{header}</th>
                                          ))}
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                       {parsedData.map((row, i) => (
                                          <tr key={i} className="hover:bg-slate-50 transition-colors">
                                             {parsedHeaders.map((header, j) => {
                                                const val = row[header];
                                                const normalizedHeader = header.trim().toLowerCase();
                                                const isMetadata = 
                                                   normalizedHeader === 'sr. no.' || 
                                                   normalizedHeader === 'sr.no.' || 
                                                   normalizedHeader === 'sr no' || 
                                                   normalizedHeader === 'sr no.' ||
                                                   normalizedHeader === 'employee name' || 
                                                   normalizedHeader === 'employee code' ||
                                                   normalizedHeader === 'name' ||
                                                   normalizedHeader === 'code';
                                                
                                                const displayVal = isMetadata 
                                                   ? (val !== undefined && val !== null ? String(val) : "") 
                                                   : (val === undefined || val === null || String(val).trim() === "" ? "0" : String(val));
                                                
                                                return (
                                                   <td key={j} className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">
                                                      {displayVal}
                                                   </td>
                                                );
                                             })}
                                          </tr>
                                       ))}
                                    </tbody>
                                 </table>
                              </div>
                           </div>
                        </div>
                     )}
                  </div>
               )}
            </div>

            {/* Footer */}
            {!isUploading && (
                <div className="px-8 py-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                   {step === 1 && (
                      <>
                         <button 
                            onClick={onClose} 
                            className="px-10 py-2.5 border border-slate-200 bg-white text-slate-600 rounded-lg font-bold text-sm hover:bg-slate-50 transition-colors"
                         >
                            Cancel
                         </button>
                         <button 
                            onClick={handleNext}
                            className="px-10 py-2.5 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700 shadow-md shadow-blue-100 transition-all"
                         >
                            Next
                         </button>
                      </>
                   )}

                   {step === 2 && (
                      <>
                         <button 
                            onClick={handleBack} 
                            className="px-10 py-2.5 border border-slate-200 bg-white text-slate-600 rounded-lg font-bold text-sm hover:bg-slate-50 transition-colors"
                         >
                            Back
                         </button>
                         <button 
                            onClick={handleNext}
                            className="px-10 py-2.5 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700 shadow-md shadow-blue-100 transition-all"
                         >
                            Next
                         </button>
                      </>
                   )}

                   {step === 3 && (
                      <button 
                         onClick={() => {
                            if (onImport) {
                               onImport(parsedData, parsedHeaders);
                            }
                            onClose();
                         }} 
                         className="px-10 py-2.5 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700 shadow-md shadow-blue-100 transition-all"
                      >
                         Done
                      </button>
                   )}
                </div>
             )}
         </div>
      </div>
   );
};
