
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
   UserMinus,
   Home,
   ArrowUpDown,
   ExternalLink
} from 'lucide-react';
import { Company } from '../types';
import { MOCK_EMPLOYEES } from '../constants';
import { supabase } from '../services/supabaseClient';
import {
   FnfChecklistDrawer, FnfChecklistButton, FnfCellNote,
   useFnfOverrides, getFnfChecklist, applyFnfChecklistToRow, getPendingItems, FNF_GRATUITY_COMPONENT,
   type FnfEmployeeRow,
} from './FnFChecklist';
import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';

const EARNING_COMPONENTS = [
   "Expense Reimbursement",
   "Loss of Pay Reversal",
   "Variable Bonus",
   "Meal Allowance",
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
   "Salary Advance Recovery",
   "Loan Recovery",
   "Notice Period Recovery",
   "Loss of Pay",
   "Professional Tax",
   "Provident Fund (Employee)",
   "ESI (Employee)",
   "Income Tax (TDS)",
   "Advance Recovery",
   "Penalty / Fine",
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

// --- Payroll On-hold Panel (Staging Drawer UI) ---
export const PayrollOnHoldPanel: React.FC<{ isOpen: boolean; onClose: () => void; userRole?: string }> = ({ isOpen, onClose }) => {
   const [search, setSearch] = useState('');
   if (!isOpen) return null;

   const onHoldEmployees = [
      {
         id: 'TF00945',
         name: 'Sameer Sheikh',
         dept: 'Operations',
         designation: 'Operations Lead',
         status: 'On-hold',
         lwd: '31/Mar/2026',
         reason: 'Full & Final Settlement Pending',
         holdSince: 'Mar 2026',
         holdAmount: 85000
      },
      {
         id: 'AC04122',
         name: 'Rishabh Pant',
         dept: 'Sales',
         designation: 'Account Manager',
         status: 'On-hold',
         lwd: '-',
         reason: 'Bank Verification Needed',
         holdSince: 'Apr 2026',
         holdAmount: 62000
      },
      {
         id: 'SU00344',
         name: 'Ishaan Kishan',
         dept: 'Product',
         designation: 'UX Designer',
         status: 'On-hold',
         lwd: '10/Apr/2026',
         reason: 'Exit Process',
         holdSince: 'Apr 2026',
         holdAmount: 74500
      },
   ];

   const filteredRows = onHoldEmployees.filter(emp =>
      !search.trim() || `${emp.name} ${emp.id} ${emp.dept}`.toLowerCase().includes(search.toLowerCase())
   );

   return (
      <div
         className="fixed inset-0 z-[200] flex justify-end bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150"
         onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
         }}
      >
         <div className="bg-white w-full max-w-5xl h-full shadow-2xl border-l border-[#EAECF0] animate-in slide-in-from-right duration-300 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#EAECF0] flex justify-between items-center bg-white shrink-0">
               <div>
                  <div className="flex items-center gap-2.5">
                     <h3 className="font-semibold text-[#101828] text-[18px]">On-hold Employees</h3>
                     <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[12px] font-medium text-[#3538CD]">
                        {onHoldEmployees.length}
                     </span>
                  </div>
                  <p className="text-[12.5px] text-[#667085] mt-0.5">Employees whose disbursements are paused across payroll cycles</p>
               </div>
               <button onClick={onClose} className="p-1.5 hover:bg-[#F9FAFB] rounded-lg text-[#667085] hover:text-[#101828] transition-colors cursor-pointer">
                  <X size={18} />
               </button>
            </div>

            <div className="px-6 py-3 border-b border-[#EAECF0] bg-white shrink-0">
               <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
                  <input
                     type="text"
                     value={search}
                     onChange={e => setSearch(e.target.value)}
                     placeholder="Search employees by name or code..."
                     className="w-full pl-9 pr-4 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] placeholder-[#98A2B3] focus:outline-none focus:border-[#444CE7]"
                  />
               </div>
            </div>

            <div className="flex-1 overflow-auto bg-white">
               {filteredRows.length > 0 ? (
                  <table className="w-full text-left border-collapse text-[13px]">
                     <thead className="bg-[#F9FAFB] border-b border-[#EAECF0] text-[12px] font-medium text-[#475467] sticky top-0 z-10">
                        <tr>
                           <th className="px-4 py-3 w-12">No.</th>
                           <th className="px-4 py-3">Employee Name</th>
                           <th className="px-4 py-3">Department</th>
                           <th className="px-4 py-3">Designation</th>
                           <th className="px-4 py-3">Hold Reason</th>
                           <th className="px-4 py-3">Hold Month</th>
                           <th className="px-4 py-3 text-right">Hold Amount (₹)</th>
                           <th className="px-4 py-3">Status</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#EAECF0]">
                        {filteredRows.map((emp, idx) => (
                           <tr key={emp.id} className="hover:bg-[#F9FAFB] transition-colors">
                              <td className="px-4 py-3.5 text-[#475467]">{idx + 1}</td>
                              <td className="px-4 py-3.5">
                                 <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-[#6172F3] flex items-center justify-center text-white font-semibold text-xs shrink-0">
                                       {emp.name.split(' ').map(n => n[0]).join('')}
                                    </div>
                                    <div>
                                       <div className="font-medium text-[#101828] whitespace-nowrap">{emp.name}</div>
                                       <div className="text-[11px] text-[#667085]">{emp.id}</div>
                                    </div>
                                 </div>
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                 <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[11.5px] font-medium">{emp.dept}</span>
                              </td>
                              <td className="px-4 py-3.5 text-[#475467] whitespace-nowrap">{emp.designation}</td>
                              <td className="px-4 py-3.5 text-[#344054] whitespace-nowrap">{emp.reason}</td>
                              <td className="px-4 py-3.5 text-[#475467] whitespace-nowrap">{emp.holdSince}</td>
                              <td className="px-4 py-3.5 text-[#101828] font-medium text-right whitespace-nowrap">
                                 {emp.holdAmount.toLocaleString('en-IN')}
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                 <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89] rounded-full text-[11.5px] font-medium">
                                    {emp.status}
                                 </span>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                     <div className="w-14 h-14 bg-[#F2F4F7] rounded-full flex items-center justify-center text-[#667085] mb-3">
                        <Check size={24} />
                     </div>
                     <p className="text-[#101828] font-semibold text-[14px]">No employees on hold</p>
                     <p className="text-[12.5px] text-[#667085] mt-1">All processed payrolls are active</p>
                  </div>
               )}
            </div>

            <div className="px-6 py-3.5 border-t border-[#EAECF0] bg-white shrink-0 flex justify-end">
               <button
                  onClick={onClose}
                  className="px-4 py-2 bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] text-[13px] font-medium rounded-lg transition-colors cursor-pointer"
               >
                  Close
               </button>
            </div>
         </div>
      </div>
   );
};

// --- MultiSelect Component ---
// --- Employment status (Intern / Probation / Confirmed) used by the Run Payroll Step 1 filter ---
const EMPLOYMENT_STATUSES = ['Probation', 'Confirmed', 'Notice Period', 'Intern'];
// Demo fallback for employees that don't carry an employment status yet (no such column in the DB today)
const DEMO_EMPLOYMENT_STATUS_CYCLE = ['Confirmed', 'Confirmed', 'Probation', 'Confirmed', 'Intern', 'Notice Period', 'Confirmed'];
const normalizeEmploymentStatus = (value: any): string => {
   const v = String(value || '').trim().toLowerCase();
   return EMPLOYMENT_STATUSES.find(s => s.toLowerCase() === v) || '';
};
const withEmploymentStatus = (list: any[]) =>
   list.map((e, i) => ({
      ...e,
      employment_status:
         e.status === 'Relieved' || String(e.employment_status || '').toLowerCase() === 'relieved'
            ? 'Relieved'
            : normalizeEmploymentStatus(e.employment_status) || DEMO_EMPLOYMENT_STATUS_CYCLE[i % DEMO_EMPLOYMENT_STATUS_CYCLE.length],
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
   Confirmed: 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]',
   Probation: 'bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]',
   'Notice Period': 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]',
   Intern: 'bg-[#F0F9FF] text-[#026AA2] border-[#B9E6FE]',
   Relieved: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
};

const MultiSelect: React.FC<{
   label: string;
   options: string[];
   selected: string[];
   onChange: (selected: string[]) => void;
   disabled?: boolean;
   searchable?: boolean;
}> = ({ label, options, selected, onChange, disabled, searchable }) => {
   const [isOpen, setIsOpen] = useState(false);
   const [query, setQuery] = useState('');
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
      <div className="flex-1 min-w-[180px]" ref={containerRef}>
         <div className="relative">
            <button
               type="button"
               disabled={disabled}
               onClick={() => setIsOpen(!isOpen)}
               className={`w-full px-3.5 py-2 border rounded-lg text-[13px] flex justify-between items-center transition-all focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 ${disabled ? 'bg-[#F9FAFB] border-[#EAECF0] text-[#98A2B3]' : 'bg-white border-[#D0D5DD] hover:border-[#444CE7]'}`}
            >
               <span className={`truncate pr-3 ${selected.length > 0 ? 'text-[#101828] font-medium' : 'text-[#667085]'}`}>
                  {selected.length > 0 ? selected.join(', ') : label}
               </span>
               <ChevronDown size={14} className={`text-[#667085] transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && !disabled && (
               <div className="absolute z-50 top-full left-0 right-0 mt-1.5 bg-white border border-[#EAECF0] rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 min-w-[210px]">
                  {searchable && (
                     <div className="p-2 border-b border-[#EAECF0]">
                        <div className="relative">
                           <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
                           <input
                              type="text"
                              value={query}
                              onChange={e => setQuery(e.target.value)}
                              placeholder="Search..."
                              className="w-full pl-8 pr-2.5 py-1.5 border border-[#D0D5DD] rounded-lg text-[12px] text-[#101828] focus:outline-none focus:border-[#444CE7]"
                           />
                        </div>
                     </div>
                  )}
                  <div className="max-h-60 overflow-y-auto p-1 text-[13px]">
                     {options.filter(o => !query || o.toLowerCase().includes(query.toLowerCase())).map(opt => (
                        <div
                           key={opt}
                           onClick={() => toggleOption(opt)}
                           className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${selected.includes(opt) ? 'bg-[#EEF4FF] text-[#3538CD] font-medium' : 'text-[#344054] hover:bg-[#F9FAFB]'}`}
                        >
                           <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${selected.includes(opt) ? 'bg-[#444CE7] border-[#444CE7]' : 'bg-white border-[#D0D5DD]'}`}>
                              {selected.includes(opt) && <Check size={11} className="text-white" />}
                           </div>
                           <span className="truncate">{opt}</span>
                        </div>
                     ))}
                     {options.filter(o => !query || o.toLowerCase().includes(query.toLowerCase())).length === 0 && (
                        <div className="p-3 text-center text-[#98A2B3] text-xs">No options available</div>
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
   { id: 'mi-7', employee_id: 'MI00107', first_name: 'Meera', last_name: 'Joshi', department: 'HR', designation: 'HR Specialist', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Meera', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '19-Dec-2026' },
   { id: 'mi-8', employee_id: 'MI00108', first_name: 'Vikram', last_name: 'Singh', department: 'Finance', designation: 'Finance Associate', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Vikram', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '21-Dec-2026' },
   { id: 'mi-9', employee_id: 'MI00109', first_name: 'Ananya', last_name: 'Gupta', department: 'Marketing', designation: 'Marketing Specialist', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ananya', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '15-Jun-2026' },
   { id: 'mi-10', employee_id: 'MI00110', first_name: 'Rahul', last_name: 'Desai', department: 'Engineering', designation: 'Frontend Developer', business_unit: 'Mindinventory', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '10-Jun-2026' },
   // 300 Minds — 10 employees
   { id: 'tm-1', employee_id: 'TM00201', first_name: 'Aarav', last_name: 'Shah', department: 'Engineering', designation: 'Full Stack Developer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aarav', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-2', employee_id: 'TM00202', first_name: 'Divya', last_name: 'Reddy', department: 'Sales', designation: 'Account Executive', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Divya', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-3', employee_id: 'TM00203', first_name: 'Nikhil', last_name: 'Bose', department: 'Engineering', designation: 'Mobile Developer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Nikhil', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-4', employee_id: 'TM00204', first_name: 'Pooja', last_name: 'Iyer', department: 'Design', designation: 'Graphic Designer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Pooja', payrollStatus: 'On Hold', holdReason: 'Salary revision pending', holdMonth: 'May 2026' },
   { id: 'tm-5', employee_id: 'TM00205', first_name: 'Karan', last_name: 'Malhotra', department: 'Product', designation: 'Product Analyst', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Karan', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-6', employee_id: 'TM00206', first_name: 'Sonal', last_name: 'Trivedi', department: 'QA', designation: 'Test Engineer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sonal', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'tm-7', employee_id: 'TM00207', first_name: 'Aditya', last_name: 'Kapoor', department: 'DevOps', designation: 'Cloud Engineer', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aditya', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '19-Dec-2026' },
   { id: 'tm-8', employee_id: 'TM00208', first_name: 'Ritu', last_name: 'Saxena', department: 'Finance', designation: 'Accounts Manager', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ritu', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '22-Dec-2026' },
   { id: 'tm-9', employee_id: 'TM00209', first_name: 'Gaurav', last_name: 'Pandey', department: 'Engineering', designation: 'Systems Architect', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Gaurav', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '05-Jun-2026' },
   { id: 'tm-10', employee_id: 'TM00210', first_name: 'Ishaan', last_name: 'Chaudhary', department: 'Marketing', designation: 'Content Strategist', business_unit: '300 Minds', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ishaan', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '14-Jun-2026' },
   // CollabCRM — 10 employees
   { id: 'cc-1', employee_id: 'CC00301', first_name: 'Neha', last_name: 'Kapoor', department: 'Sales', designation: 'Sales Manager', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Neha2', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-2', employee_id: 'CC00302', first_name: 'Manish', last_name: 'Agarwal', department: 'Engineering', designation: 'Backend Engineer', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Manish', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-3', employee_id: 'CC00303', first_name: 'Tanvi', last_name: 'Mishra', department: 'HR', designation: 'HR Manager', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Tanvi', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-4', employee_id: 'CC00304', first_name: 'Sahil', last_name: 'Bansal', department: 'Finance', designation: 'CFO', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sahil', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-5', employee_id: 'CC00305', first_name: 'Preeti', last_name: 'Kulkarni', department: 'Design', designation: 'Product Designer', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Preeti', payrollStatus: 'On Hold', holdReason: 'Offer letter revision', holdMonth: 'June 2026' },
   { id: 'cc-6', employee_id: 'CC00306', first_name: 'Rajat', last_name: 'Srivastava', department: 'Engineering', designation: 'Tech Lead', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rajat', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'cc-7', employee_id: 'CC00307', first_name: 'Simran', last_name: 'Oberoi', department: 'Marketing', designation: 'Brand Manager', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Simran', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '18-Dec-2026' },
   { id: 'cc-8', employee_id: 'CC00308', first_name: 'Harsh', last_name: 'Vardhan', department: 'QA', designation: 'QA Engineer', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Harsh', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '20-Dec-2026' },
   { id: 'cc-9', employee_id: 'CC00309', first_name: 'Ankita', last_name: 'Bhatt', department: 'Product', designation: 'Product Owner', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ankita', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '11-Jun-2026' },
   { id: 'cc-10', employee_id: 'CC00310', first_name: 'Deepak', last_name: 'Choudhary', department: 'DevOps', designation: 'SRE', business_unit: 'CollabCRM', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Deepak', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '16-Jun-2026' },
   // Dots & Boxes — 10 employees
   { id: 'db-1', employee_id: 'DB00401', first_name: 'Varun', last_name: 'Tiwari', department: 'Engineering', designation: 'iOS Developer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Varun', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-2', employee_id: 'DB00402', first_name: 'Nisha', last_name: 'Goyal', department: 'Design', designation: 'UI Designer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Nisha', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-3', employee_id: 'DB00403', first_name: 'Ajay', last_name: 'Rawat', department: 'Sales', designation: 'Business Dev Manager', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ajay', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-4', employee_id: 'DB00404', first_name: 'Shruti', last_name: 'Pathak', department: 'Finance', designation: 'Finance Manager', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Shruti', payrollStatus: 'On Hold', holdReason: 'Bank details update pending', holdMonth: 'April 2026' },
   { id: 'db-5', employee_id: 'DB00405', first_name: 'Yash', last_name: 'Bhardwaj', department: 'Engineering', designation: 'Android Developer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Yash', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-6', employee_id: 'DB00406', first_name: 'Riya', last_name: 'Menon', department: 'Marketing', designation: 'Digital Marketer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Riya', payrollStatus: 'Eligible', holdReason: '' },
   { id: 'db-7', employee_id: 'DB00407', first_name: 'Tushar', last_name: 'Rane', department: 'QA', designation: 'Automation Engineer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Tushar', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '19-Dec-2026' },
   { id: 'db-8', employee_id: 'DB00408', first_name: 'Lavanya', last_name: 'Krishnan', department: 'HR', designation: 'Talent Acquisition', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Lavanya', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '23-Dec-2026' },
   { id: 'db-9', employee_id: 'DB00409', first_name: 'Chirag', last_name: 'Jain', department: 'Product', designation: 'Product Lead', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Chirag', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '09-Jun-2026' },
   { id: 'db-10', employee_id: 'DB00410', first_name: 'Swati', last_name: 'Doshi', department: 'Engineering', designation: 'React Developer', business_unit: 'Dots & Boxes', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Swati', payrollStatus: 'Eligible', holdReason: '', status: 'Relieved', employment_status: 'Relieved', last_working_date: '12-Jun-2026' },
];

// --- Run Payroll Modal (Full 6-Step Wizard) ---
export const RunPayrollModal: React.FC<{
   isOpen?: boolean;
   onClose: () => void;
   company: Company | null;
   isPage?: boolean;
   readOnly?: boolean;
   initialBusinessUnits?: string[];
   initialRunId?: string | null;
   initialMonth?: string;
   initialPayrollType?: string;
   onRunSaved?: () => void;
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
   initialRunId = null,
   initialMonth,
   initialPayrollType,
   onRunSaved,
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
      const [currentRunId, setCurrentRunId] = useState<string | null>(initialRunId || null);
      const hydratingRef = useRef(false);
      const isUuid = (s?: string | null) => Boolean(s && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s));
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
      const normalizeInitialPayrollType = (t?: string) => {
         if (t === 'F&F Settlement') return 'F&F Settlement';
         if (t === 'On-hold' || t === 'On-hold Payroll') return 'On-hold Payroll';
         return 'Regular Monthly Payroll';
      };
      const [selectedPayrollMonth, setSelectedPayrollMonth] = useState(initialMonth || 'July 2026');
      const [payrollType, setPayrollType] = useState(normalizeInitialPayrollType(initialPayrollType));
      const [processingMode, setProcessingMode] = useState<'automatic' | 'manual'>('automatic');
      const [employmentStatuses, setEmploymentStatuses] = useState<string[]>([]);

      // Step 1 "Exclude Employees": excluded employees are left out of Step 2 onwards
      const [excludedEmpIds, setExcludedEmpIds] = useState<string[]>([]);
      const [isExcludeMode, setIsExcludeMode] = useState(false);
      const [excludeSelection, setExcludeSelection] = useState<string[]>([]);
      useEffect(() => {
         if (hydratingRef.current) return;
         // A different payroll scope loads a different employee list, so start fresh
         setExcludedEmpIds([]);
         setIsExcludeMode(false);
         setExcludeSelection([]);
      }, [payrollType, selectedPayrollMonth, processingMode, selectedBUs, employmentStatuses]);
      const isEmpExcluded = (e: { id: any }) => excludedEmpIds.includes(String(e.id));
      const matchesEmploymentStatus = (e: { employment_status?: string }) =>
         payrollType !== 'Regular Monthly Payroll' || employmentStatuses.length === 0 || employmentStatuses.includes(e.employment_status || '');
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

      // Step 1/2/3/4 Staging UI states
      const [showPeriodModal, setShowPeriodModal] = useState(false);
      const [periodYear, setPeriodYear] = useState(2026);
      const [showExcludedDrawer, setShowExcludedDrawer] = useState(false);
      const [excludedSearch, setExcludedSearch] = useState('');
      const [excludedDrawerSelection, setExcludedDrawerSelection] = useState<string[]>([]);
      const [attSearch, setAttSearch] = useState('');
      const [revSearch, setRevSearch] = useState('');
      const [recalculateConfirmTarget, setRecalculateConfirmTarget] = useState<'all' | string | null>(null);
      const [onHoldSearch, setOnHoldSearch] = useState('');

      // Step 1/2 Pagination
      const [empPage, setEmpPage] = useState(1);
      const [empRowsPerPage, setEmpRowsPerPage] = useState(10);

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
      const [attRowsPerPage, setAttRowsPerPage] = useState(25);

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
         const nextOverrides = { ...payableDaysOverrides, [id]: days };
         setPayableDaysOverrides(nextOverrides);
         setEditingAttendanceId(null);
         setEditingPayableDays(0);
         if (currentRunId && isUuid(currentRunId) && realEmployeeIds.has(id)) {
            supabase.from('payroll_adjustments')
               .upsert({ payroll_run_id: currentRunId, employee_id: id, payable_days: days }, { onConflict: 'payroll_run_id,employee_id' })
               .then(({ error }) => { if (error) console.error('Error saving payable days:', error); });
         }
         if (currentRunId) {
            persistRunSnapshot(currentRunId, { payableDaysOverrides: nextOverrides });
         }
      };

      const handleCancelEditPayableDays = () => {
         setEditingAttendanceId(null);
         setEditingPayableDays(0);
      };

      // Recalculating drops HR's payable-days edits so the system value applies again.
      const clearPayableDaysOverrides = (ids: string[] | 'all') => {
         const nextOverrides = ids === 'all' ? {} : { ...payableDaysOverrides };
         if (ids !== 'all') ids.forEach(id => delete nextOverrides[id]);
         setPayableDaysOverrides(nextOverrides);
         if (!currentRunId) return;
         if (isUuid(currentRunId)) {
            let query = supabase.from('payroll_adjustments').update({ payable_days: null }).eq('payroll_run_id', currentRunId);
            if (ids !== 'all') query = query.in('employee_id', ids.filter(id => realEmployeeIds.has(id)));
            query.then(({ error }) => { if (error) console.error('Error resetting payable days:', error); });
         }
         persistRunSnapshot(currentRunId, { payableDaysOverrides: nextOverrides });
      };

      const handleRecalculateAttendance = (id: string) => {
         if (!attendanceData.some(r => r.id === id)) return;
         clearPayableDaysOverrides([id]);
      };

      // Adjustments pagination (step 3)
      const [adjPage, setAdjPage] = useState(1);
      const [adjRowsPerPage, setAdjRowsPerPage] = useState(25);

      // Review pagination (step 4)
      const [revPage, setRevPage] = useState(1);
      const [revRowsPerPage, setRevRowsPerPage] = useState(25);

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
      // F&F checklist (TDS, Gratuity, Leave Encashment, Loan & Advance, Claims): HR's edits per employee, saved in Supabase
      const isFnfRun = payrollType === 'F&F Settlement';
      const { overrides: fnfOverrides, saveItem: saveFnfChecklistItem, completeAllPending: completeAllFnfPending } = useFnfOverrides(currentRunId, isFnfRun);
      const [fnfDrawerEmpId, setFnfDrawerEmpId] = useState<any>(null);
      const [releasedEmpIds, setReleasedEmpIds] = useState<string[]>([]);

      const handleCustomComponentChange = (rowId: any, compName: string, val: string) => {
         const num = parseFloat(val) || 0;
         const nextList = adjustments.map(row => {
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
         });
         setAdjustments(nextList);
         if (currentRunId) persistRunSnapshot(currentRunId, { adjustments: nextList });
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

      const persistRunSnapshot = async (runId: string | null, overrides?: Record<string, any>) => {
         if (!runId) return;
         try {
            const payload = {
               id: runId,
               selectedPayrollMonth,
               payrollType,
               uiPayrollType: payrollType === 'F&F Settlement' ? 'F&F Settlement' : payrollType === 'On-hold Payroll' ? 'On-hold' : 'Regular Monthly',
               processingMode,
               selectedBUs,
               excludedEmpIds,
               payableDaysOverrides,
               adjustments: allAdjustments,
               currentStep,
               isConfirmed,
               payslipsGenerated,
               releaseSlips,
               releaseEmpIds,
               updatedAt: new Date().toISOString(),
               ...(overrides || {}),
            };
            await supabase
               .from('operational_config')
               .upsert({
                  config_key: `payroll_run_state:${runId}`,
                  config_value: payload,
                  updated_at: new Date().toISOString(),
               }, { onConflict: 'config_key' });
         } catch (err) {
            console.warn('Error persisting run snapshot:', err);
         }
      };

      useEffect(() => {
         if (!initialRunId) return;
         let cancelled = false;
         (async () => {
            try {
               const { data } = await supabase
                  .from('operational_config')
                  .select('config_value')
                  .eq('config_key', `payroll_run_state:${initialRunId}`)
                  .maybeSingle();
               if (cancelled || !data?.config_value) return;
               const saved = data.config_value as any;
               hydratingRef.current = true;
               if (saved.payrollType) setPayrollType(saved.payrollType);
               if (saved.selectedPayrollMonth) setSelectedPayrollMonth(saved.selectedPayrollMonth);
               if (Array.isArray(saved.selectedBUs) && saved.selectedBUs.length > 0) setSelectedBUs(saved.selectedBUs);
               if (saved.processingMode) setProcessingMode(saved.processingMode);
               if (Array.isArray(saved.excludedEmpIds)) setExcludedEmpIds(saved.excludedEmpIds);
               if (saved.payableDaysOverrides && typeof saved.payableDaysOverrides === 'object') setPayableDaysOverrides(saved.payableDaysOverrides);
               if (Array.isArray(saved.adjustments) && saved.adjustments.length > 0) setAdjustments(saved.adjustments);
               if (typeof saved.isConfirmed === 'boolean') setIsConfirmed(saved.isConfirmed);
               if (typeof saved.payslipsGenerated === 'boolean') setPayslipsGenerated(saved.payslipsGenerated);
               if (typeof saved.releaseSlips === 'boolean') setReleaseSlips(saved.releaseSlips);
               if (Array.isArray(saved.releaseEmpIds)) setReleaseEmpIds(saved.releaseEmpIds);
               setTimeout(() => { hydratingRef.current = false; }, 100);
            } catch (err) {
               console.warn('Could not load saved run snapshot:', err);
            }
         })();
         return () => { cancelled = true; };
      }, [initialRunId]);

      const fetchAdjustments = async () => {
         if (!currentRunId || !isUuid(currentRunId)) return;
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

      const saveAdjustmentToDb = async (adjustment: any, updatedList?: any[]) => {
         if (!currentRunId) return;
         try {
            if (isUuid(currentRunId) && realEmployeeIds.has(adjustment.id)) {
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
            }
            if (updatedList) {
               persistRunSnapshot(currentRunId, { adjustments: updatedList });
            }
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
         if (currentRunId && isUuid(currentRunId)) {
            fetchAdjustments();
         } else if (!currentRunId) {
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
            // F&F: every checklist item must be completed before moving to Review (Next is disabled too)
            if (isFnfRun && fnfPendingCount > 0) return;
            setShowStep4NextConfirmDialog(true);
            return;
         }
         if (currentStep === 5) {
            onStatusChange?.('Locked');
            if (currentRunId) {
               if (isUuid(currentRunId)) {
                  await supabase.from('payroll_runs').update({ status: 'Processing' }).eq('id', currentRunId);
               }
               await persistRunSnapshot(currentRunId, { status: 'Locked', currentStep: 6, isConfirmed: true });
               onRunSaved?.();
            }
         } else if (currentRunId && currentStep >= 2) {
            persistRunSnapshot(currentRunId, { currentStep: Math.min(currentStep + 1, 6) });
         }
         setCurrentStep(prev => Math.min(prev + 1, 6));
      };

      const initiatePayrollRun = async () => {
         setIsLoading(true);
         try {
            const effectiveMonthStr = payrollType === 'On-hold Payroll' ? (selectedPayrollMonth || 'July 2026') : selectedPayrollMonth;
            const [month = 'July', year = '2026'] = effectiveMonthStr.split(' ');
            const parsedYear = parseInt(year, 10) || 2026;
            const uiTypeLabel = payrollType === 'F&F Settlement' ? 'F&F Settlement' : payrollType === 'On-hold Payroll' ? 'On-hold' : 'Regular Monthly';

            let resolvedRunId: string | null = currentRunId;

            if (!resolvedRunId || isUuid(resolvedRunId)) {
               const { data: existingRun } = await supabase
                  .from('payroll_runs')
                  .select('id, status')
                  .eq('month', month)
                  .eq('year', parsedYear)
                  .eq('company_id', company.id)
                  .maybeSingle();

               let existingRunType = 'Regular Monthly';
               if (existingRun?.id) {
                  const { data: existingState } = await supabase
                     .from('operational_config')
                     .select('config_value')
                     .eq('config_key', `payroll_run_state:${existingRun.id}`)
                     .maybeSingle();
                  existingRunType = (existingState?.config_value as any)?.uiPayrollType || 'Regular Monthly';
               }

               if (!existingRun || existingRun.id === resolvedRunId || existingRunType === uiTypeLabel) {
                  const { data: runData, error: runError } = await supabase
                     .from('payroll_runs')
                     .upsert({
                        month,
                        year: parsedYear,
                        company_id: company.id,
                        status: existingRun?.status || 'Draft',
                        business_units: selectedBUs
                     }, { onConflict: 'month,year,company_id' })
                     .select()
                     .single();

                  if (runError) throw runError;
                  resolvedRunId = runData.id;
               } else {
                  // Different payroll type in same month/year (e.g. F&F Settlement or On-hold alongside Regular Monthly)
                  resolvedRunId = `custom-${uiTypeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${month.toLowerCase()}-${parsedYear}`;
                  const { data: customCfg } = await supabase
                     .from('operational_config')
                     .select('config_value')
                     .eq('config_key', 'payroll_runs_custom')
                     .maybeSingle();
                  const existingCustoms: any[] = Array.isArray(customCfg?.config_value) ? customCfg.config_value : [];
                  const filteredCustoms = existingCustoms.filter(r => r.id !== resolvedRunId);
                  filteredCustoms.unshift({
                     id: resolvedRunId,
                     month: effectiveMonthStr,
                     businessUnit: selectedBUs.join(', ') || 'Mindinventory',
                     payrollType: uiTypeLabel,
                     status: 'Draft',
                     createdAt: new Date().toISOString(),
                     createdBy: 'HR Manager',
                  });
                  await supabase.from('operational_config').upsert({
                     config_key: 'payroll_runs_custom',
                     config_value: filteredCustoms,
                     updated_at: new Date().toISOString(),
                  }, { onConflict: 'config_key' });
               }
            }

            if (resolvedRunId) {
               setCurrentRunId(resolvedRunId);
            }

            // 2. Build Step 3 rows immediately from the active run employees in Step 1.
            const targetEmployees = selectedEmpIds.length > 0
               ? payrollEmployees.filter(e => selectedEmpIds.includes(e.id))
               : runEmployees;
            const builtRows = targetEmployees.length > 0 ? buildMockAdjustments(targetEmployees) : [];
            if (builtRows.length > 0) {
               setAdjustments(builtRows);

               // 3. Persist to payroll_adjustments for real DB employees when run is a DB UUID
               if (resolvedRunId && isUuid(resolvedRunId)) {
                  const realTargets = targetEmployees.filter(e => realEmployeeIds.has(e.id));
                  if (realTargets.length > 0) {
                     const realRows = buildMockAdjustments(realTargets);
                     const adjustmentsToCreate = realRows.map(row => ({
                        payroll_run_id: resolvedRunId,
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
                  }
               }
            }

            if (resolvedRunId) {
               await persistRunSnapshot(resolvedRunId, {
                  selectedPayrollMonth: effectiveMonthStr,
                  payrollType,
                  uiPayrollType: uiTypeLabel,
                  excludedEmpIds,
                  adjustments: builtRows,
                  currentStep: 2,
                  status: 'Draft',
               });
               onRunSaved?.();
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
         try {
            // 1. Update Payroll Run Status in payroll_runs (when UUID) and operational_config snapshot
            if (currentRunId && isUuid(currentRunId)) {
               const { error: runError } = await supabase
                  .from('payroll_runs')
                  .update({ status: 'Completed' })
                  .eq('id', currentRunId);
               if (runError) throw runError;
            }
            if (currentRunId) {
               await persistRunSnapshot(currentRunId, {
                  status: 'Paid',
                  currentStep: 6,
                  payslipsGenerated: true,
                  releaseSlips: releaseIds.length > 0,
                  releaseEmpIds: releaseIds,
               });
            }
            onStatusChange?.('Paid');
            onRunSaved?.();

            // 2. Generate and Insert Payslips — only for employees selected for release
            const payslipRecords = adjustments.filter(adj => releaseIds.includes(adj.id)).map(adj => {
               const netPay = (adj.gross || 0) + (adj.bonus || 0) + (adj.arrears || 0) + (adj.expenseReimbursement || 0) - (adj.lop || 0) - (adj.loanRecovery || 0) - (adj.salaryAdvanceRecovery || 0) - (adj.actualTds || 0) + (adj.other || 0);

               return {
                  employee_id: adj.employee_id,
                  payroll_run_id: isUuid(currentRunId) ? currentRunId : null,
                  month: (selectedPayrollMonth || 'July 2026').split(' ')[0],
                  year: (selectedPayrollMonth || 'July 2026').split(' ')[1] || '2026',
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
                     { name: 'Income Tax', amount: adj.actualTds || 0 },
                     { name: 'Loan Recovery', amount: adj.loanRecovery || 0 },
                     { name: 'Salary Advance Recovery', amount: adj.salaryAdvanceRecovery || 0 },
                     { name: 'LOP', amount: adj.lop || 0 }
                  ],
                  reimbursements: [
                     { name: 'Expense Reimbursement', amount: adj.expenseReimbursement || 0 }
                  ],
                  tax_donut: [
                     { name: 'Income Tax', value: adj.actualTds || 0, color: '#EF4444' },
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
         const nextList = adjustments.map(row => {
            if (row.id === id || row.employee_id === id) {
               const updatedRow = { ...row, [field]: num };
               saveAdjustmentToDb(updatedRow);
               return updatedRow;
            }
            return row;
         });
         setAdjustments(nextList);
         if (currentRunId) persistRunSnapshot(currentRunId, { adjustments: nextList });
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
         const nextList = adjustments.map(row => row.id === id ? { ...row, isEditing: !row.isEditing } : row);
         setAdjustments(nextList);
         const target = nextList.find(r => r.id === id);
         if (target && !target.isEditing) {
            saveAdjustmentToDb(target, nextList);
         }
      };

      const handleAddCustomComponent = () => {
         const amount = parseFloat(addCompAmount);
         if (!addCompName.trim() || !amount || !addCompTargetId) return;
         const nextList = adjustments.map(row => {
            if (row.id === addCompTargetId || row.employee_id === addCompTargetId) {
               const updatedRow = {
                  ...row,
                  customComponents: [...(row.customComponents || []), {
                     name: addCompName.trim(),
                     amount,
                     type: addCompType,
                  }]
               };
               saveAdjustmentToDb(updatedRow);
               return updatedRow;
            }
            return row;
         });
         setAdjustments(nextList);
         if (currentRunId) persistRunSnapshot(currentRunId, { adjustments: nextList });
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
                 const matchesType = payrollType === 'F&F Settlement'
                    ? (empStatus === 'Relieved' || e.employment_status === 'Relieved')
                    : payrollType === 'On-hold Payroll'
                       ? e.payrollStatus === 'On Hold'
                       : true;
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
      const baseAdjustments = runEmployees.map(e => adjustmentsById.get(String(e.id)) || missingAdjustmentRows.get(String(e.id)));
      // F&F runs: TDS, Gratuity, Leave Encashment, Loan & Advance and Claims come from the F&F checklist (completed items only)
      const adjustments = isFnfRun
         ? baseAdjustments.map(row => applyFnfChecklistToRow(row, getFnfChecklist(row, selectedPayrollMonth, fnfOverrides[String(row.id)])))
         : baseAdjustments;
      const fnfEmployees: FnfEmployeeRow[] = isFnfRun
         ? adjustments.map(row => {
            const emp = runEmployees.find(e => String(e.id) === String(row.id));
            return { id: row.id, employee_id: row.employee_id, name: row.name, department: emp?.department, designation: emp?.designation, items: row.fnfChecklist };
         })
         : [];
      const fnfPendingCount = fnfEmployees.reduce((s, e) => s + getPendingItems(e.items).length, 0);
      const fnfNextBlocked = isFnfRun && currentStep === 3 && !readOnly && fnfPendingCount > 0;
      const fnfDrawerEmployee = fnfDrawerEmpId !== null ? fnfEmployees.find(e => String(e.id) === String(fnfDrawerEmpId)) : undefined;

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
               employment_status: e.employment_status || 'Relieved',
               days: 20, leaves: 0, lop: 0, pendingLeaves: 0,
               absent: 2, paidLeaves: 1, unpaidLeaves: 1,
               lwd: (e as any).last_working_date || '19-Dec-2026',
               holdMonth: (e as any).holdMonth
            }))
            : runEmployees.map((e, index) => {
               const mock = defaultAttendanceData[index % defaultAttendanceData.length] || { days: 22, leaves: 0, lop: 0, pendingLeaves: 0, absent: 0, paidLeaves: 0, unpaidLeaves: 0 };
               return {
                  id: e.id,
                  name: `${e.first_name} ${e.last_name}`,
                  employee_id: e.employee_id,
                  employment_status: e.employment_status || 'Confirmed',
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
               const isTableLoaded = Boolean(
                  payrollType &&
                  (payrollType === 'On-hold Payroll' || selectedPayrollMonth) &&
                  selectedBUs.length > 0 &&
                  (payrollType !== 'Regular Monthly Payroll' || employmentStatuses.length > 0 || processingMode === 'manual')
               );
               const showExcludeButton = payrollType !== 'On-hold Payroll' && !readOnly;
               const canExclude = showExcludeButton && isTableLoaded && !(processingMode === 'manual' && !manualImportDone) && filteredEmployees.length > 0;
               const toggleExcludeSelection = (id: string) =>
                  setExcludeSelection(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
               const closeExcludeMode = () => {
                  setIsExcludeMode(false);
                  setExcludeSelection([]);
               };
               const applyExclusion = () => {
                  setExcludedEmpIds(excludeSelection);
                  if (currentRunId) persistRunSnapshot(currentRunId, { excludedEmpIds: excludeSelection });
                  closeExcludeMode();
               };
               const visibleIds = filteredEmployees.map(e => String(e.id));
               const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => excludeSelection.includes(id));
               const tableColCount = 5
                  + (payrollType === 'F&F Settlement' ? 1 : 0)
                  + (payrollType === 'On-hold Payroll' ? 1 : 0)
                  + (isExcludeMode ? 1 : 0);
               const MONTH_GRID = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
               const empStart = isTableLoaded && filteredEmployees.length > 0 ? ((empPage - 1) * empRowsPerPage) + 1 : 0;
               const empEnd = isTableLoaded ? Math.min(empPage * empRowsPerPage, filteredEmployees.length) : 0;

               return (
                  <div className="w-full space-y-5">
                     {/* Staging Top 4-Field Grid */}
                     <div className={`grid grid-cols-1 md:grid-cols-2 ${payrollType === 'On-hold Payroll' ? 'xl:grid-cols-2' : 'xl:grid-cols-4'} gap-4`}>
                        {/* 1. Payroll Type */}
                        <div className="flex flex-col gap-1.5 text-left">
                           <label className="text-[12px] font-medium text-[#344054]">Payroll Type <span className="text-[#F04438]">*</span></label>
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
                                 className="w-full px-3.5 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[#101828] font-medium focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7] disabled:bg-[#F9FAFB] appearance-none cursor-pointer pr-9 text-[13px]"
                              >
                                 <option value="Regular Monthly Payroll">Regular Monthly Payroll</option>
                                 <option value="F&F Settlement">F&F Settlement</option>
                                 <option value="On-hold Payroll">On-hold Payroll</option>
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" size={15} />
                           </div>
                        </div>

                        {/* 2. Payroll Period (Choose Date Modal) */}
                        {payrollType !== 'On-hold Payroll' && (
                           <div className="flex flex-col gap-1.5 text-left relative">
                              <label className="text-[12px] font-medium text-[#344054]">Payroll Period <span className="text-[#F04438]">*</span></label>
                              <button
                                 type="button"
                                 disabled={readOnly}
                                 onClick={() => setShowPeriodModal(o => !o)}
                                 className={`w-full px-3.5 py-2 bg-white border rounded-lg text-left flex items-center justify-between text-[13px] transition-colors cursor-pointer disabled:bg-[#F9FAFB] ${showPeriodModal ? 'border-[#444CE7] ring-2 ring-[#444CE7]/15' : 'border-[#D0D5DD] hover:border-[#444CE7]'}`}
                              >
                                 <span className={selectedPayrollMonth ? 'text-[#101828] font-medium' : 'text-[#98A2B3]'}>
                                    {selectedPayrollMonth || 'Select period'}
                                 </span>
                                 <Calendar size={15} className="text-[#667085] shrink-0" />
                              </button>
                              {showPeriodModal && !readOnly && (
                                 <div className="absolute top-full left-0 mt-1.5 w-[270px] bg-white border border-[#EAECF0] rounded-xl shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-100">
                                    <div className="flex items-center justify-between mb-3">
                                       <button type="button" onClick={() => setPeriodYear(y => y - 1)} className="p-1 text-[#667085] hover:text-[#101828] rounded hover:bg-[#F9FAFB]">
                                          <ChevronLeft size={16} />
                                       </button>
                                       <span className="text-[14px] font-semibold text-[#101828]">{periodYear}</span>
                                       <button type="button" onClick={() => setPeriodYear(y => y + 1)} className="p-1 text-[#667085] hover:text-[#101828] rounded hover:bg-[#F9FAFB]">
                                          <ChevronRight size={16} />
                                       </button>
                                    </div>
                                    <div className="grid grid-cols-3 gap-1.5">
                                       {MONTH_GRID.map(m => {
                                          const label = `${m} ${periodYear}`;
                                          const active = selectedPayrollMonth === label;
                                          return (
                                             <button
                                                key={m}
                                                type="button"
                                                onClick={() => { setSelectedPayrollMonth(label); setShowPeriodModal(false); }}
                                                className={`py-2 px-1 rounded-lg text-[12px] transition-colors cursor-pointer ${active ? 'bg-[#EEF4FF] text-[#444CE7] font-semibold' : 'text-[#344054] hover:bg-[#F9FAFB]'}`}
                                             >
                                                {m}
                                             </button>
                                          );
                                       })}
                                    </div>
                                 </div>
                              )}
                           </div>
                        )}

                        {/* 3. Business Unit */}
                        <div className="flex flex-col gap-1.5 text-left">
                           <label className="text-[12px] font-medium text-[#344054]">Business Unit <span className="text-[#F04438]">*</span></label>
                           <MultiSelect
                              label="Select business unit"
                              options={availableBUs}
                              selected={selectedBUs}
                              onChange={setSelectedBUs}
                              disabled={readOnly}
                              searchable={true}
                           />
                        </div>

                        {/* 4. Payroll Method */}
                        {payrollType !== 'On-hold Payroll' && (
                           <div className="flex flex-col gap-1.5 text-left">
                              <label className="text-[12px] font-medium text-[#344054] flex items-center gap-1">
                                 Payroll Method <span className="text-[#F04438]">*</span>
                                 <span className="group relative flex items-center">
                                    <Info size={13} className="text-[#98A2B3] cursor-help" />
                                    <span className="invisible group-hover:visible absolute bottom-full right-0 mb-2 w-64 p-2.5 bg-[#101828] text-white text-[11px] font-normal leading-relaxed rounded-lg shadow-xl z-50">
                                       Choose Auto Process to calculate directly from attendance and structures, or Manual Import to upload an Excel sheet.
                                    </span>
                                 </span>
                              </label>
                              <div className="relative">
                                 <select
                                    disabled={readOnly}
                                    value={processingMode}
                                    onChange={(e) => {
                                       const mode = e.target.value as 'automatic' | 'manual';
                                       setProcessingMode(mode);
                                       if (mode === 'manual') {
                                          setManualImportStep(1);
                                          setManualImportDone(false);
                                       }
                                    }}
                                    className="w-full px-3.5 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[#101828] font-medium focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7] disabled:bg-[#F9FAFB] appearance-none cursor-pointer pr-9 text-[13px]"
                                 >
                                    <option value="automatic">Auto Process</option>
                                    <option value="manual">Manual Import</option>
                                 </select>
                                 <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" size={15} />
                              </div>
                           </div>
                        )}
                     </div>

                     {/* Staging Employees Card */}
                     <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden flex flex-col min-h-[540px]">
                        <div className="px-5 py-3.5 border-b border-[#EAECF0] bg-white flex flex-wrap justify-between items-center gap-3">
                           <div className="flex items-center gap-3">
                              <h3 className="text-[16px] font-semibold text-[#101828]">Employees</h3>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[12px] font-medium text-[#3538CD]">
                                 {empStart} - {empEnd} of {isTableLoaded ? filteredEmployees.length : 0} Employees
                              </span>
                              {excludedEmpIds.length > 0 && !readOnly && (
                                 <button
                                    type="button"
                                    onClick={() => { setExcludedDrawerSelection([]); setShowExcludedDrawer(true); }}
                                    className="px-3 py-1 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] text-[#D92D20] hover:bg-[#FEE4E2] text-[12px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                                 >
                                    <UserMinus size={14} className="text-[#D92D20]" />
                                    <span>View Excluded</span>
                                    <span className="w-5 h-5 rounded-full bg-[#D92D20] text-white text-[11px] font-semibold inline-flex items-center justify-center">
                                       {excludedEmpIds.length}
                                    </span>
                                 </button>
                              )}
                           </div>
                           <div className="flex items-center gap-2.5">
                              {payrollType === 'Regular Monthly Payroll' && (
                                 <div className="flex items-center gap-1.5">
                                    <span className="group relative flex items-center">
                                       <Info size={14} className="text-[#98A2B3] cursor-help" />
                                       <span className="invisible group-hover:visible absolute top-full left-1/2 -translate-x-1/2 mt-2 w-60 p-2 bg-[#101828] text-white text-[11px] rounded-lg shadow-xl z-50">
                                          Select one or more employee statuses (Probation, Confirmed, Notice Period, Intern) to load employees.
                                       </span>
                                    </span>
                                    <div className="w-[190px]">
                                       <MultiSelect
                                          label="Select employee status"
                                          options={EMPLOYMENT_STATUSES}
                                          selected={employmentStatuses}
                                          onChange={setEmploymentStatuses}
                                          disabled={readOnly}
                                          searchable={true}
                                       />
                                    </div>
                                 </div>
                              )}
                              {showExcludeButton && (
                                 <div className="flex items-center gap-1.5">
                                    <span className="group relative flex items-center">
                                       <Info size={14} className="text-[#98A2B3] cursor-help" />
                                       <span className="invisible group-hover:visible absolute top-full left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap px-2.5 py-1.5 bg-[#101828] text-white text-[11px] rounded-lg shadow-xl z-50">
                                          Selected employees will be excluded from this payroll run.
                                       </span>
                                    </span>
                                    <button
                                       type="button"
                                       disabled={!canExclude}
                                       onClick={() => {
                                          if (isExcludeMode) closeExcludeMode();
                                          else { setExcludeSelection(excludedEmpIds); setIsExcludeMode(true); }
                                       }}
                                       className={`px-3.5 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${isExcludeMode ? 'bg-[#EEF4FF] text-[#444CE7] border border-[#444CE7]' : 'bg-white text-[#444CE7] border border-[#444CE7] hover:bg-[#EEF4FF]'}`}
                                    >
                                       Exclude Employees
                                    </button>
                                 </div>
                              )}
                              <button type="button" className="w-9 h-9 border border-[#D0D5DD] rounded-lg hover:bg-[#F9FAFB] text-[#475467] flex items-center justify-center transition-colors">
                                 <Maximize2 size={15} />
                              </button>
                           </div>
                        </div>

                        <div className="px-4 py-2.5 border-b border-[#EAECF0] bg-[#F9FAFB]">
                           <div className="relative">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" size={15} />
                              <input
                                 type="text"
                                 value={empSearch}
                                 onChange={(e) => setEmpSearch(e.target.value)}
                                 placeholder="Search employees by name or code..."
                                 disabled={(processingMode === 'manual' && !manualImportDone) || !isTableLoaded}
                                 className="w-full pl-9 pr-4 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] placeholder-[#98A2B3] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7] disabled:bg-[#F9FAFB]"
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
                              {/* Staging Inline Exclude Selection Bar */}
                              {isExcludeMode && (
                                 <div className="px-5 py-2.5 bg-white border-b border-[#EAECF0] flex items-center justify-between gap-4 animate-in fade-in duration-150">
                                    <div className="text-[13px] font-semibold text-[#101828]">
                                       {String(excludeSelection.length).padStart(2, '0')} Employee{excludeSelection.length === 1 ? '' : 's'} Selected
                                    </div>
                                    <div className="flex items-center gap-2">
                                       <button
                                          type="button"
                                          disabled={excludeSelection.length === 0 && excludedEmpIds.length === 0}
                                          onClick={applyExclusion}
                                          className="px-4 py-1.5 bg-[#12B76A] hover:bg-[#039855] text-white font-medium text-[13px] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                                       >
                                          Exclude
                                       </button>
                                       <button
                                          type="button"
                                          onClick={closeExcludeMode}
                                          className="px-4 py-1.5 bg-[#F04438] hover:bg-[#D92D20] text-white font-medium text-[13px] rounded-lg transition-colors cursor-pointer"
                                       >
                                          Cancel
                                       </button>
                                    </div>
                                 </div>
                              )}

                              <div className="flex-1 overflow-y-auto">
                                 <table className="w-full text-left text-[13px] border-collapse">
                                    <thead className="bg-white text-[12px] font-medium text-[#475467] sticky top-0 z-10 border-b border-[#EAECF0]">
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
                                                   className="w-4 h-4 rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                                   title="Select all employees"
                                                />
                                             </th>
                                          )}
                                          <th className="px-4 py-3 w-12">No.</th>
                                          <th className="px-4 py-3">Employee Name</th>
                                          <th className="px-4 py-3">Status</th>
                                          {payrollType === 'F&F Settlement' && (
                                             <th className="px-4 py-3">Last Working Date</th>
                                          )}
                                          {payrollType === 'On-hold Payroll' && (
                                             <th className="px-4 py-3">Hold Month</th>
                                          )}
                                          <th className="px-4 py-3">Designation</th>
                                          <th className="px-4 py-3">Department</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#EAECF0]">
                                       {filteredEmployees.slice((empPage - 1) * empRowsPerPage, empPage * empRowsPerPage).map((emp, empIdx) => (
                                          <tr
                                             key={emp.id}
                                             onClick={isExcludeMode ? () => toggleExcludeSelection(String(emp.id)) : undefined}
                                             className={`hover:bg-[#F9FAFB] transition-colors group ${isExcludeMode ? 'cursor-pointer' : ''} ${isExcludeMode && excludeSelection.includes(String(emp.id))
                                                ? 'bg-[#EEF4FF]/40 hover:bg-[#EEF4FF]/60'
                                                : ''}`}
                                          >
                                             {isExcludeMode && (
                                                <td className="px-4 py-3 w-10" onClick={(e) => e.stopPropagation()}>
                                                   <input
                                                      type="checkbox"
                                                      checked={excludeSelection.includes(String(emp.id))}
                                                      onChange={() => toggleExcludeSelection(String(emp.id))}
                                                      className="w-4 h-4 rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] cursor-pointer"
                                                      title="Select employee to exclude"
                                                   />
                                                </td>
                                             )}
                                             <td className="px-4 py-3 text-[#475467]">{((empPage - 1) * empRowsPerPage) + empIdx + 1}</td>
                                             <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                   <div className="w-8 h-8 rounded-full bg-[#EEF4FF] flex items-center justify-center text-xs font-semibold text-[#444CE7] overflow-hidden shrink-0">
                                                      <img src={emp.avatar_url} alt="" className="w-full h-full object-cover" />
                                                   </div>
                                                   <div>
                                                      <div className="flex items-center gap-2">
                                                         <span className="font-medium text-[#101828]">{emp.first_name} {emp.last_name}</span>
                                                         {!isExcludeMode && isEmpExcluded(emp) && (
                                                            <span title="Excluded from payroll run" className="inline-flex items-center">
                                                               <UserMinus size={14} className="text-[#D92D20]" />
                                                            </span>
                                                         )}
                                                         {emp.payrollStatus === 'On Hold' && (
                                                            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">On-hold</span>
                                                         )}
                                                      </div>
                                                      <div className="text-[11px] text-[#667085]">{emp.employee_id}</div>
                                                   </div>
                                                </div>
                                             </td>
                                             <td className="px-4 py-3">
                                                {emp.employment_status ? (
                                                   <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${EMPLOYMENT_STATUS_BADGE[emp.employment_status] || 'bg-[#F9FAFB] text-[#475467] border-[#EAECF0]'}`}>
                                                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                                      {emp.employment_status}
                                                   </span>
                                                ) : (
                                                   <span className="text-[#98A2B3]">—</span>
                                                )}
                                             </td>
                                             {payrollType === 'F&F Settlement' && (
                                                <td className="px-4 py-3 text-[#475467] whitespace-nowrap">{(emp as any).last_working_date || '19-Dec-2026'}</td>
                                             )}
                                             {payrollType === 'On-hold Payroll' && (
                                                <td className="px-4 py-3 text-[#475467] whitespace-nowrap">{(emp as any).holdMonth || '-'}</td>
                                             )}
                                             <td className="px-4 py-3 text-[#344054]">{emp.designation}</td>
                                             <td className="px-4 py-3">
                                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[11.5px] font-medium">{emp.department || '-'}</span>
                                             </td>
                                          </tr>
                                       ))}
                                       {filteredEmployees.length === 0 && (
                                          <tr>
                                             <td colSpan={tableColCount} className="px-6 py-16 text-center">
                                                <div className="flex flex-col items-center justify-center">
                                                   <div className="w-14 h-14 bg-[#F2F4F7] rounded-full flex items-center justify-center mb-3 text-[#667085]">
                                                      <Users size={24} />
                                                   </div>
                                                   <p className="text-[13.5px] font-semibold text-[#101828]">
                                                      {empSearch ? `No employees found matching "${empSearch}"` : 'No employees found.'}
                                                   </p>
                                                </div>
                                             </td>
                                          </tr>
                                       )}
                                    </tbody>
                                 </table>
                              </div>

                              {/* Staging Pagination Controls */}
                              {filteredEmployees.length > 0 && (
                                 <div className="px-5 py-3 bg-white border-t border-[#EAECF0] flex items-center justify-between text-[13px] text-[#475467]">
                                    <div className="flex items-center gap-2">
                                       <span>Records Per Page</span>
                                       <select
                                          value={empRowsPerPage}
                                          onChange={e => { setEmpRowsPerPage(Number(e.target.value)); setEmpPage(1); }}
                                          className="px-2.5 py-1 border border-[#D0D5DD] rounded-lg bg-white text-[#101828]"
                                       >
                                          {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                                       </select>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                       <button
                                          onClick={() => setEmpPage(p => Math.max(1, p - 1))}
                                          disabled={empPage === 1}
                                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] hover:bg-[#F9FAFB] disabled:opacity-40"
                                       >
                                          <ChevronLeft size={14} /> Previous
                                       </button>
                                       {Array.from({ length: Math.max(1, Math.ceil(filteredEmployees.length / empRowsPerPage)) }, (_, i) => i + 1).map(n => (
                                          <button
                                             key={n}
                                             onClick={() => setEmpPage(n)}
                                             className={`min-w-[32px] h-8 rounded-lg font-medium ${n === empPage ? 'bg-[#444CE7] text-white' : 'hover:bg-[#F9FAFB]'}`}
                                          >
                                             {n}
                                          </button>
                                       ))}
                                       <button
                                          onClick={() => setEmpPage(p => Math.min(Math.max(1, Math.ceil(filteredEmployees.length / empRowsPerPage)), p + 1))}
                                          disabled={empPage >= Math.max(1, Math.ceil(filteredEmployees.length / empRowsPerPage))}
                                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] hover:bg-[#F9FAFB] disabled:opacity-40"
                                       >
                                          Next <ChevronRight size={14} />
                                       </button>
                                    </div>
                                 </div>
                              )}
                           </>
                        ) : (
                           /* Empty state matching Staging */
                           <div className="flex-grow flex flex-col items-center justify-center p-10 bg-white select-none animate-in fade-in duration-200">
                              <div className="w-16 h-16 bg-[#F2F4F7] rounded-full flex items-center justify-center mb-4">
                                 <Users size={26} className="text-[#667085]" />
                              </div>
                              <p className="text-[13.5px] font-semibold text-[#101828]">
                                 {payrollType === 'Regular Monthly Payroll' && employmentStatuses.length === 0
                                    ? 'Select Employee Status to load employees'
                                    : payrollType === 'On-hold Payroll'
                                    ? 'Select Business Unit to load employees'
                                    : `Select Payroll Type, ${isPayrollPeriodType ? 'Payroll Period' : 'Month'} and Business Unit to load employees`}
                              </p>
                           </div>
                        )}
                     </div>
                  </div>
               );
            }

            case 2: { // ATTENDANCE
               const attFiltered = attendanceData.filter(r =>
                  !attSearch.trim() ||
                  String(r.name || '').toLowerCase().includes(attSearch.toLowerCase()) ||
                  String((r as any).employee_id || '').toLowerCase().includes(attSearch.toLowerCase())
               );
               const attTotalPages = Math.max(1, Math.ceil(attFiltered.length / attRowsPerPage));
               const safeAttPage = Math.min(attPage, attTotalPages);
               const attPageRows = attFiltered.slice((safeAttPage - 1) * attRowsPerPage, safeAttPage * attRowsPerPage);
               const attStart = attFiltered.length === 0 ? 0 : (safeAttPage - 1) * attRowsPerPage + 1;
               const attEnd = Math.min(safeAttPage * attRowsPerPage, attFiltered.length);
               const pendingLeavesCount = attendanceData.filter(row => row.pendingLeaves > 0).length;

               return (
                  <div className="w-full space-y-5">
                     {/* Staging 4 KPI Cards */}
                     <div className="flex flex-wrap gap-4">
                        <div className="bg-white border border-[#EAECF0] rounded-xl px-5 py-4 flex items-center justify-between gap-4 shadow-2xs w-full sm:w-[220px]">
                           <div>
                              <p className="text-[12.5px] font-medium text-[#475467]">Pending Leaves</p>
                              <p className="text-[22px] font-bold text-[#101828] mt-1">{pendingLeavesCount}</p>
                           </div>
                           <button
                              type="button"
                              className="w-8 h-8 rounded-lg bg-[#F2F4F7] border border-[#EAECF0] text-[#667085] hover:text-[#101828] flex items-center justify-center shrink-0"
                              title="Pending Leaves"
                           >
                              <ArrowRight size={14} className="-rotate-45" />
                           </button>
                        </div>

                        <div className="bg-white border border-[#EAECF0] rounded-xl px-5 py-4 flex items-center justify-between gap-4 shadow-2xs w-full sm:w-[220px]">
                           <div>
                              <p className="text-[12.5px] font-medium text-[#475467]">Pending AR Review</p>
                              <p className="text-[22px] font-bold text-[#101828] mt-1">1</p>
                           </div>
                           <button
                              type="button"
                              className="w-8 h-8 rounded-lg bg-[#F2F4F7] border border-[#EAECF0] text-[#667085] hover:text-[#101828] flex items-center justify-center shrink-0"
                              title="Pending Attendance Regularization"
                           >
                              <ArrowRight size={14} className="-rotate-45" />
                           </button>
                        </div>

                        <div className="bg-white border border-[#EAECF0] rounded-xl px-5 py-4 flex items-center justify-between gap-4 shadow-2xs w-full sm:w-[220px]">
                           <div>
                              <p className="text-[12.5px] font-medium text-[#475467]">Excluded Employees</p>
                              <p className="text-[22px] font-bold text-[#101828] mt-1">{excludedEmpIds.length}</p>
                           </div>
                           <button
                              type="button"
                              onClick={() => setShowExcludedDrawer(true)}
                              className="w-8 h-8 rounded-lg bg-[#F2F4F7] border border-[#EAECF0] text-[#667085] hover:text-[#101828] flex items-center justify-center shrink-0 cursor-pointer"
                              title="View Excluded Employees"
                           >
                              <Eye size={15} />
                           </button>
                        </div>

                        <div className="bg-white border border-[#FECDCA] rounded-xl px-5 py-4 flex items-center justify-between gap-4 shadow-2xs w-full sm:w-[220px]">
                           <div>
                              <p className="text-[12.5px] font-medium text-[#D92D20]">Critical Payroll Issues</p>
                              <p className="text-[22px] font-bold text-[#101828] mt-1">2</p>
                           </div>
                           <button
                              type="button"
                              onClick={() => setShowCriticalIssuesPanel(true)}
                              className="w-8 h-8 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] text-[#D92D20] hover:bg-[#FEE4E2] flex items-center justify-center shrink-0 cursor-pointer"
                              title="View Critical Payroll Issues"
                           >
                              <Eye size={15} />
                           </button>
                        </div>
                     </div>

                     {/* Staging Attendance & Payable Days Card */}
                     <div className="bg-white border border-[#EAECF0] rounded-xl overflow-hidden shadow-2xs">
                        <div className="px-5 py-3.5 border-b border-[#EAECF0] flex flex-wrap justify-between items-center gap-3">
                           <div className="flex items-center gap-3">
                              <h3 className="text-[16px] font-semibold text-[#101828]">Attendance &amp; Payable Days</h3>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[12px] font-medium text-[#3538CD]">
                                 {attStart} - {attEnd} of {attFiltered.length} Employees
                              </span>
                           </div>
                           <div className="flex items-center gap-2">
                              {!readOnly && payrollType !== 'On-hold Payroll' && !isImportedPayroll && (
                                 <button
                                    onClick={() => setRecalculateConfirmTarget('all')}
                                    className="flex items-center gap-1.5 px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium transition-colors cursor-pointer"
                                 >
                                    <RefreshCw size={14} /> Recalculate
                                 </button>
                              )}
                              <button type="button" className="w-9 h-9 border border-[#D0D5DD] rounded-lg hover:bg-[#F9FAFB] text-[#475467] flex items-center justify-center">
                                 <Maximize2 size={15} />
                              </button>
                           </div>
                        </div>

                        <div className="px-4 py-2.5 border-b border-[#EAECF0] bg-[#F9FAFB]">
                           <div className="relative">
                              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
                              <input
                                 type="text"
                                 value={attSearch}
                                 onChange={e => { setAttSearch(e.target.value); setAttPage(1); }}
                                 placeholder="Search employees by name or code..."
                                 className="w-full pl-9 pr-4 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] placeholder-[#98A2B3] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7]"
                              />
                           </div>
                        </div>

                        <div className="overflow-x-auto">
                           <table className="w-full text-[13px] text-left">
                              <thead className="bg-white text-[12px] font-medium text-[#475467] border-b border-[#EAECF0]">
                                 <tr>
                                    <th className="px-4 py-3 w-12">No.</th>
                                    <th className="px-4 py-3 min-w-[230px]">Employee Name</th>
                                    {payrollType === 'On-hold Payroll' && <th className="px-4 py-3 whitespace-nowrap">Hold Month</th>}
                                    <th className="px-3 py-3 text-center whitespace-nowrap"><span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#12B76A] text-white">Present Days</span></th>
                                    <th className="px-3 py-3 text-center whitespace-nowrap"><span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#12B76A] text-white">Paid Leaves</span></th>
                                    <th className="px-3 py-3 text-center whitespace-nowrap"><span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#6172F3] text-white">Week Offs</span></th>
                                    <th className="px-3 py-3 text-center whitespace-nowrap"><span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#6172F3] text-white">Holidays</span></th>
                                    <th className="px-3 py-3 text-center whitespace-nowrap"><span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F04438] text-white">Unpaid Leaves</span></th>
                                    <th className="px-3 py-3 text-center whitespace-nowrap"><span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F04438] text-white">Absent</span></th>
                                    <th className="px-3 py-3 text-center whitespace-nowrap"><span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#12B76A] text-white">Payable Days</span></th>
                                    <th className="px-4 py-3 text-center whitespace-nowrap">Actions</th>
                                 </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EAECF0]">
                                 {attPageRows.map((row, idx) => {
                                    const payableDays = payableDaysOverrides[row.id] ?? (row.days + (row.leaves || 0));
                                    const isEditing = editingAttendanceId === row.id;
                                    const empCode = (row as any).employee_id || `YO-${100 + Number(row.id)}`;
                                    const empStatusLabel = (row as any).employment_status || 'Confirmed';
                                    const initials = String(row.name || 'U').split(/\s+/).map((p: string) => p[0]).join('').slice(0, 2).toUpperCase();
                                    return (
                                       <tr key={row.id} className="hover:bg-[#F9FAFB] transition-colors">
                                          <td className="px-4 py-3.5 text-[#475467]">{attStart + idx}</td>
                                          <td className="px-4 py-3.5">
                                             <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-[#6172F3] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                                                   {initials}
                                                </div>
                                                <div>
                                                   <div className="font-medium text-[#101828]">{row.name} ({empCode})</div>
                                                   <span className={`inline-block mt-0.5 px-2 py-px rounded-full text-[10px] font-medium border ${EMPLOYMENT_STATUS_BADGE[empStatusLabel] || EMPLOYMENT_STATUS_BADGE.Confirmed}`}>
                                                      {empStatusLabel}
                                                   </span>
                                                </div>
                                             </div>
                                          </td>
                                          {payrollType === 'On-hold Payroll' && (
                                             <td className="px-4 py-3.5 text-[#475467] whitespace-nowrap">{(row as any).holdMonth || '-'}</td>
                                          )}
                                          <td className="px-3 py-3.5 text-center text-[#344054]">{Number(row.days || 0).toFixed(1)}</td>
                                          <td className="px-3 py-3.5 text-center text-[#344054]">{Number((row as any).paidLeaves ?? 0).toFixed(1)}</td>
                                          <td className="px-3 py-3.5 text-center text-[#344054]">{(row as any).weekOffs ?? 4}</td>
                                          <td className="px-3 py-3.5 text-center text-[#344054]">{(row as any).holidays ?? 2}</td>
                                          <td className="px-3 py-3.5 text-center text-[#344054]">{Number((row as any).unpaidLeaves ?? 0).toFixed(1)}</td>
                                          <td className="px-3 py-3.5 text-center text-[#344054] font-medium">{Number((row as any).absent ?? 0).toFixed(1)}</td>
                                          <td className="px-3 py-3.5 text-center font-semibold text-[#101828]">
                                             {isEditing ? (
                                                <input
                                                   type="number"
                                                   value={editingPayableDays}
                                                   onChange={(e) => setEditingPayableDays(parseFloat(e.target.value) || 0)}
                                                   onKeyDown={(e) => e.key === 'Enter' && handleSavePayableDays(row.id)}
                                                   className="w-20 px-2 py-1 text-center border border-[#444CE7] rounded-lg text-[13px] font-semibold text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20"
                                                   autoFocus
                                                />
                                             ) : (
                                                <span className="inline-flex items-center gap-1">
                                                   <span className={payableDaysOverrides[row.id] !== undefined ? 'text-[#F79009]' : 'text-[#101828]'}>
                                                      {Number(payableDays).toFixed(1)}
                                                   </span>
                                                   {payableDaysOverrides[row.id] !== undefined && (
                                                      <span className="text-[11.5px] font-normal text-[#667085]">
                                                         (system: {Number(row.days + (row.leaves || 0)).toFixed(1)})
                                                      </span>
                                                   )}
                                                </span>
                                             )}
                                          </td>
                                          <td className="px-4 py-3.5 text-center">
                                             {isEditing ? (
                                                <div className="flex items-center justify-center gap-1.5">
                                                   <button onClick={() => handleSavePayableDays(row.id)} className="p-1 text-[#12B76A] hover:bg-[#ECFDF3] rounded-md" title="Save">
                                                      <CheckCircle size={16} />
                                                   </button>
                                                   <button onClick={handleCancelEditPayableDays} className="p-1 text-[#475467] hover:bg-[#F2F4F7] rounded-md" title="Cancel">
                                                      <X size={16} />
                                                   </button>
                                                   <button onClick={() => setRecalculateConfirmTarget(row.id)} className="p-1 text-[#475467] hover:bg-[#F2F4F7] rounded-md" title="Recalculate">
                                                      <RefreshCw size={15} />
                                                   </button>
                                                </div>
                                             ) : (
                                                <div className="flex items-center justify-center gap-1.5">
                                                   <button onClick={() => handleEditPayableDays(row.id, payableDays)} className="p-1.5 text-[#475467] hover:text-[#444CE7] hover:bg-[#F2F4F7] rounded-md" title="Edit payable days">
                                                      <Edit2 size={15} />
                                                   </button>
                                                   <button onClick={() => setRecalculateConfirmTarget(row.id)} className="p-1.5 text-[#475467] hover:text-[#444CE7] hover:bg-[#F2F4F7] rounded-md" title="Recalculate attendance">
                                                      <RefreshCw size={15} />
                                                   </button>
                                                </div>
                                             )}
                                          </td>
                                       </tr>
                                    );
                                 })}
                              </tbody>
                           </table>
                        </div>

                        {/* Staging Pagination */}
                        <div className="px-5 py-3 border-t border-[#EAECF0] bg-white flex items-center justify-between text-[13px] text-[#475467]">
                           <div className="flex items-center gap-2">
                              <span>Records Per Page</span>
                              <select value={attRowsPerPage} onChange={e => { setAttRowsPerPage(Number(e.target.value)); setAttPage(1); }} className="px-2.5 py-1 border border-[#D0D5DD] rounded-lg bg-white text-[#101828]">
                                 {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                              </select>
                           </div>
                           <div className="flex items-center gap-1.5">
                              <button onClick={() => setAttPage(p => Math.max(1, p - 1))} disabled={safeAttPage === 1} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] hover:bg-[#F9FAFB] disabled:opacity-40">
                                 <ChevronLeft size={14} /> Previous
                              </button>
                              {Array.from({ length: attTotalPages }, (_, i) => i + 1).map(n => (
                                 <button key={n} onClick={() => setAttPage(n)} className={`min-w-[32px] h-8 rounded-lg font-medium ${n === safeAttPage ? 'bg-[#444CE7] text-white' : 'hover:bg-[#F9FAFB]'}`}>{n}</button>
                              ))}
                              <button onClick={() => setAttPage(p => Math.min(attTotalPages, p + 1))} disabled={safeAttPage === attTotalPages} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] hover:bg-[#F9FAFB] disabled:opacity-40">
                                 Next <ChevronRight size={14} />
                              </button>
                           </div>
                        </div>
                     </div>
                  </div>
               );
            }

            case 3: // ADJUSTMENTS
               return (
                  <div className="flex flex-col h-full space-y-5">
                     {isFnfRun && (
                        <div className="flex items-start gap-2 rounded-xl border border-[#D1E0FF] bg-[#EFF4FF] px-4 py-3 text-[12.5px] text-[#344054]">
                           <Info size={16} className="text-[#444CE7] shrink-0 mt-0.5" />
                           <span className="flex-1">
                              TDS, Gratuity, Leave Encashment, Loan &amp; Advance and Expense Reimbursement come from the F&amp;F checklist. Use the checklist button in the Actions column to edit them.
                              {fnfPendingCount > 0 && <> <span className="font-medium text-[#B54708]">{fnfPendingCount} checklist item{fnfPendingCount > 1 ? 's are' : ' is'} pending.</span> Complete all checklist items to continue to Review.</>}
                           </span>
                           {fnfPendingCount > 0 && !readOnly && (
                              <button
                                 type="button"
                                 onClick={() => completeAllFnfPending(fnfEmployees)}
                                 title="Demo only: marks every pending checklist item as complete at its current amount"
                                 className="shrink-0 -my-1 px-3 py-1.5 text-[12px] font-semibold text-[#3538CD] bg-white border border-[#C7D7FE] rounded-md hover:bg-[#EEF4FF] transition-colors cursor-pointer"
                              >
                                 Demo Fill
                              </button>
                           )}
                        </div>
                     )}
                     {/* Staging Top 2 KPI Cards */}
                     <div className="flex flex-wrap gap-4">
                        {payrollType !== 'On-hold Payroll' && (
                           <div className="bg-white px-5 py-4 rounded-xl border border-[#EAECF0] shadow-2xs flex items-center justify-between gap-4 w-full sm:w-[220px]">
                              <div>
                                 <p className="text-[12.5px] font-medium text-[#475467]">On-Hold Employees</p>
                                 <p className="text-[22px] font-bold text-[#101828] mt-1">{totalOnHoldCount}</p>
                              </div>
                              <button
                                 onClick={openOnHoldPanel}
                                 className="w-8 h-8 rounded-lg bg-[#F2F4F7] border border-[#EAECF0] text-[#667085] hover:text-[#101828] flex items-center justify-center shrink-0 cursor-pointer"
                                 title="View On-hold Details"
                              >
                                 <Eye size={15} />
                              </button>
                           </div>
                        )}
                        <div className="bg-white px-5 py-4 rounded-xl border border-[#EAECF0] shadow-2xs flex items-center justify-between gap-4 w-full sm:w-[230px]">
                           <div>
                              <p className="text-[12.5px] font-medium text-[#475467]">Employees on Notice Period</p>
                              <p className="text-[22px] font-bold text-[#101828] mt-1">{exitEmployees.length}</p>
                           </div>
                           <button
                              onClick={() => setShowWizardExitPanel(true)}
                              className="w-8 h-8 rounded-lg bg-[#F2F4F7] border border-[#EAECF0] text-[#667085] hover:text-[#101828] flex items-center justify-center shrink-0 cursor-pointer"
                              title="View Notice Period Employees"
                           >
                              <Eye size={15} />
                           </button>
                        </div>
                     </div>

                     {selectedStep3RowIds.length > 0 && (
                        <div className="flex items-center gap-3 bg-[#EEF4FF] border border-[#C7D7FE] px-4 py-2.5 rounded-xl text-[#3538CD] font-medium text-[13px] animate-in fade-in duration-150">
                           <span>{selectedStep3RowIds.length} employees selected</span>
                           <button
                              onClick={() => {
                                 setAdjustments(prev => prev.map(row => selectedStep3RowIds.includes(row.id) ? { ...row, isEditing: true } : row));
                              }}
                              className="px-3 py-1 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-xs font-medium flex items-center gap-1"
                           >
                              <Edit size={12} /> Edit Selected
                           </button>
                           <button
                              onClick={() => {
                                 setAdjustments(prev => prev.map(row => selectedStep3RowIds.includes(row.id) ? { ...row, isEditing: false } : row));
                                 setSelectedStep3RowIds([]);
                              }}
                              className="px-3 py-1 bg-white border border-[#C7D7FE] text-[#3538CD] rounded-lg text-xs font-medium flex items-center gap-1"
                           >
                              <CheckCircle size={12} /> Save Selected
                           </button>
                           <button
                              onClick={() => bulkSetHold(selectedStep3RowIds, true)}
                              className="px-3 py-1 bg-[#F79009] text-white rounded-lg text-xs font-medium flex items-center gap-1"
                           >
                              <PauseCircle size={12} /> Hold Selected
                           </button>
                           <button
                              onClick={() => bulkSetHold(selectedStep3RowIds, false)}
                              className="px-3 py-1 bg-white border border-[#D0D5DD] text-[#344054] rounded-lg text-xs font-medium flex items-center gap-1"
                           >
                              <PlayCircle size={12} /> Unhold Selected
                           </button>
                        </div>
                     )}

                     <div className="bg-white border border-[#EAECF0] rounded-xl overflow-hidden shadow-2xs flex-1 flex flex-col">
                        {/* Staging Salary Adjustments Header */}
                        <div className="px-5 py-3.5 border-b border-[#EAECF0] flex flex-wrap justify-between items-center gap-3 bg-white">
                           <div className="flex items-center gap-3">
                              <h3 className="text-[16px] font-semibold text-[#101828]">Salary Adjustments</h3>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[12px] font-medium text-[#3538CD]">
                                 {filteredAdjustments.length === 0 ? 0 : ((adjPage - 1) * adjRowsPerPage) + 1} - {Math.min(adjPage * adjRowsPerPage, filteredAdjustments.length)} of {filteredAdjustments.length} Employees
                              </span>
                           </div>
                           <div className="flex items-center gap-2">
                              {payrollType !== 'On-hold Payroll' && !isImportedPayroll && (
                                 <button
                                    onClick={() => setShowImportEmployeesModal(true)}
                                    className="flex items-center gap-1.5 px-3.5 py-2 border border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F9FAFB] rounded-lg text-[13px] font-medium transition-colors cursor-pointer"
                                 >
                                    Import Variables
                                 </button>
                              )}
                              <button type="button" className="w-9 h-9 border border-[#D0D5DD] rounded-lg hover:bg-[#F9FAFB] text-[#475467] flex items-center justify-center">
                                 <Maximize2 size={15} />
                              </button>
                           </div>
                        </div>

                        <div className="px-4 py-2.5 border-b border-[#EAECF0] bg-[#F9FAFB]">
                           <div className="relative">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" size={15} />
                              <input
                                 type="text"
                                 placeholder="Search employees by name or code..."
                                 value={adjustmentSearch}
                                 onChange={(e) => { setAdjustmentSearch(e.target.value); setAdjPage(1); }}
                                 className="w-full pl-9 pr-4 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] placeholder-[#98A2B3] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7]"
                              />
                           </div>
                        </div>

                        <div className="flex-1 overflow-auto">
                        <table className="w-full text-[13px] text-left whitespace-nowrap">
                           <thead className="bg-white text-[12px] font-medium text-[#475467] border-b border-[#EAECF0] sticky top-0 z-20">
                              <tr>
                                 <th className="px-4 py-3.5 w-[56px] min-w-[56px] max-w-[56px] sticky left-0 z-30 bg-white border-b border-[#EAECF0]">No.</th>
                                 <th className="px-4 py-3.5 min-w-[220px] sticky left-[56px] z-30 bg-white border-b border-[#EAECF0] border-r border-r-[#EAECF0] shadow-[4px_0_8px_-4px_rgba(16,24,40,0.08)]">Employee Name</th>
                                 <th className="px-4 py-3.5">Employee Status</th>
                                 {payrollType === 'On-hold Payroll' && <th className="px-4 py-3.5 whitespace-nowrap">Hold Month</th>}
                                 <th className="px-3 py-3.5 text-center"><span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#12B76A] text-white">Payable Days</span></th>
                                 <th className="px-3 py-3.5 text-right text-[#067647]">Basic (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#067647]">HRA (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#067647]">Special Allow. (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#067647]">Transport (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#067647] font-semibold">Gross Total (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#067647]">LOP Reversal (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#067647]">Leave Encashment (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#067647]">Variable Bonus (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#067647]">Expense Reimb. (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#067647]">Arrears (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#B42318]">Loan Recovery (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#B42318]">Advance Recov. (₹)</th>
                                 <th className="px-3 py-3.5 text-right text-[#B42318]">TDS (₹)</th>
                                 {uniqueCustomComponentNames.map(name => (
                                    <th key={name} className="px-3 py-3.5 text-right text-[#3538CD]" title={name}>
                                       {name} (₹)
                                    </th>
                                 ))}
                                 <th className="px-4 py-3.5 text-right font-semibold text-[#067647]">Total gross (₹)</th>
                                 <th className="px-4 py-3.5 text-right font-semibold text-[#B42318]">Total Employee Deductions (₹)</th>
                                 <th className="px-4 py-3.5 text-right font-semibold text-[#3538CD]">Total Employer Contributions (₹)</th>
                                 <th className="px-4 py-3.5 text-right font-semibold text-[#101828]">Net pay (₹)</th>
                                 <th className="px-4 py-3.5 text-right font-semibold text-[#101828]">Total CTC (₹)</th>
                                 <th className="px-4 py-3.5 text-center sticky right-0 z-30 bg-white border-b border-[#EAECF0] border-l border-l-[#EAECF0] shadow-[-4px_0_8px_-4px_rgba(16,24,40,0.08)]">Actions</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-[#EAECF0]">
                              {filteredAdjustments.length > 0 ? filteredAdjustments.slice((adjPage - 1) * adjRowsPerPage, adjPage * adjRowsPerPage).map((row, rowIdx) => {
                                 const customEarnings = (row.customComponents || []).filter((c: any) => c.type === 'Earning').reduce((s: number, c: any) => s + c.amount, 0);
                                 const customDeductions = (row.customComponents || []).filter((c: any) => c.type === 'Deduction').reduce((s: number, c: any) => s + c.amount, 0);
                                 const finalGrossVal = row.gross + row.bonus + row.arrears + row.expenseReimbursement + row.lopReversal + (row.leaveEncashment || 0) + row.other + customEarnings;
                                 const totalDedVal = (row.employeePF || 0) + (row.profTax || 200) + row.loanRecovery + row.salaryAdvanceRecovery + row.actualTds + row.lop + customDeductions;
                                 const emprContribVal = Math.round((row.gross || 0) * 0.06);
                                 const total = Math.max(0, finalGrossVal - totalDedVal);
                                 const totalCtcVal = Math.round(finalGrossVal + emprContribVal);
                                 const empObj = payrollEmployees.find(e => e.id === row.id);
                                 const isOnHold = empObj?.payrollStatus === 'On Hold';
                                 const isOnHoldLocked = isOnHold && payrollType !== 'On-hold Payroll';
                                 const empStatusLabel = empObj?.employment_status || (empObj?.status === 'Relieved' || isFnfRun ? 'Relieved' : 'Confirmed');
                                 const payDays = payableDaysOverrides[row.id] ?? (attendanceData.find(a => a.id === row.id)?.days || 22);
                                 const initials = String(row.name || 'U').split(/\s+/).map((p: string) => p[0]).join('').slice(0, 2).toUpperCase();
                                 return (
                                    <React.Fragment key={row.id}>
                                       <tr className={`group transition-colors ${row.isEditing ? 'bg-[#F5F8FF]' : 'bg-white hover:bg-[#F9FAFB]'}`}>
                                          <td className={`px-4 py-3.5 w-[56px] min-w-[56px] max-w-[56px] text-[#475467] sticky left-0 z-10 ${row.isEditing ? 'bg-[#F5F8FF]' : 'bg-white group-hover:bg-[#F9FAFB]'}`}>{((adjPage - 1) * adjRowsPerPage) + rowIdx + 1}</td>
                                          <td className={`px-4 py-3.5 min-w-[220px] sticky left-[56px] z-10 border-r border-[#EAECF0] shadow-[4px_0_8px_-4px_rgba(16,24,40,0.08)] ${row.isEditing ? 'bg-[#F5F8FF]' : 'bg-white group-hover:bg-[#F9FAFB]'}`}>
                                             <div className="flex items-center gap-2.5">
                                                {empObj?.avatar_url ? (
                                                   <img src={empObj.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover shrink-0 bg-[#EEF4FF]" />
                                                ) : (
                                                   <div className="w-8 h-8 rounded-full bg-[#6172F3] text-white text-xs font-semibold flex items-center justify-center shrink-0">{initials}</div>
                                                )}
                                                <div>
                                                   <div className="font-medium text-[#101828]">{row.name}</div>
                                                   <div className="text-[11px] text-[#667085]">{row.employee_id}</div>
                                                </div>
                                             </div>
                                          </td>
                                          <td className="px-4 py-3.5">
                                             <div className="flex items-center gap-1.5">
                                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${EMPLOYMENT_STATUS_BADGE[empStatusLabel] || EMPLOYMENT_STATUS_BADGE.Confirmed}`}>
                                                   {empStatusLabel}
                                                </span>
                                                {isOnHold && (
                                                   <span className="inline-block px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">On-hold</span>
                                                )}
                                             </div>
                                          </td>
                                          {payrollType === 'On-hold Payroll' && (
                                             <td className="px-4 py-3.5 text-[#475467] whitespace-nowrap">{(empObj as any)?.holdMonth || '-'}</td>
                                          )}
                                          <td className="px-3 py-3.5 text-center font-medium text-[#444CE7]">{payDays}</td>
                                          {(row.salaryComponents || []).map((comp: any, idx: number) => (
                                             <td key={idx} className="px-3 py-3.5 text-right text-[#067647] font-medium">{Number(comp.amount || 0).toLocaleString('en-IN')}</td>
                                          ))}
                                          <td className="px-3 py-3.5 text-right text-[#067647] font-semibold">{Number(row.gross || 0).toLocaleString('en-IN')}</td>
                                          <td className="px-3 py-3.5 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.lopReversal || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'lopReversal', e.target.value)}
                                                   className="w-24 text-right px-2 py-1 border border-[#444CE7] rounded-lg text-[#067647] font-medium focus:outline-none bg-white"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-[#067647]">{row.lopReversal > 0 ? row.lopReversal.toLocaleString('en-IN') : '-'}</span>
                                             )}
                                          </td>
                                          <td className="px-3 py-3.5 text-right">
                                             {row.isEditing && !isFnfRun ? (
                                                <input
                                                   type="number"
                                                   value={row.leaveEncashment || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'leaveEncashment', e.target.value)}
                                                   className="w-24 text-right px-2 py-1 border border-[#444CE7] rounded-lg text-[#067647] font-medium focus:outline-none bg-white"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-[#067647]">{row.leaveEncashment > 0 ? row.leaveEncashment.toLocaleString('en-IN') : '-'}</span>
                                             )}
                                             {isFnfRun && <FnfCellNote row={row} itemKey="leave" />}
                                          </td>
                                          <td className="px-3 py-3.5 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.bonus || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'bonus', e.target.value)}
                                                   className="w-24 text-right px-2 py-1 border border-[#444CE7] rounded-lg text-[#101828] font-medium focus:outline-none bg-white"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-[#067647]">{row.bonus > 0 ? row.bonus.toLocaleString('en-IN') : '0'}</span>
                                             )}
                                          </td>
                                          <td className="px-3 py-3.5 text-right">
                                             {row.isEditing && !isFnfRun ? (
                                                <input
                                                   type="number"
                                                   value={row.expenseReimbursement || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'expenseReimbursement', e.target.value)}
                                                   className="w-24 text-right px-2 py-1 border border-[#444CE7] rounded-lg text-[#067647] font-medium focus:outline-none bg-white"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-[#067647]">{row.expenseReimbursement > 0 ? row.expenseReimbursement.toLocaleString('en-IN') : '-'}</span>
                                             )}
                                             {isFnfRun && <FnfCellNote row={row} itemKey="claims" />}
                                          </td>
                                          <td className="px-3 py-3.5 text-right">
                                             {row.isEditing ? (
                                                <input
                                                   type="number"
                                                   value={row.arrears || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'arrears', e.target.value)}
                                                   className="w-24 text-right px-2 py-1 border border-[#444CE7] rounded-lg text-[#067647] font-medium focus:outline-none bg-white"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-[#067647]">{row.arrears > 0 ? row.arrears.toLocaleString('en-IN') : '-'}</span>
                                             )}
                                          </td>
                                          <td className="px-3 py-3.5 text-right">
                                             {row.isEditing && !isFnfRun ? (
                                                <input
                                                   type="number"
                                                   value={row.loanRecovery || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'loanRecovery', e.target.value)}
                                                   className="w-24 text-right px-2 py-1 border border-[#444CE7] rounded-lg text-[#B42318] font-medium focus:outline-none bg-white"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-[#B42318]">{row.loanRecovery > 0 ? row.loanRecovery.toLocaleString('en-IN') : '-'}</span>
                                             )}
                                             {isFnfRun && <FnfCellNote row={row} itemKey="loans" />}
                                          </td>
                                          <td className="px-3 py-3.5 text-right">
                                             {row.isEditing && !isFnfRun ? (
                                                <input
                                                   type="number"
                                                   value={row.salaryAdvanceRecovery || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'salaryAdvanceRecovery', e.target.value)}
                                                   className="w-24 text-right px-2 py-1 border border-[#444CE7] rounded-lg text-[#B42318] font-medium focus:outline-none bg-white"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-[#B42318]">{row.salaryAdvanceRecovery > 0 ? row.salaryAdvanceRecovery.toLocaleString('en-IN') : '-'}</span>
                                             )}
                                          </td>
                                          <td className="px-3 py-3.5 text-right">
                                             {row.isEditing && !isFnfRun ? (
                                                <input
                                                   type="number"
                                                   value={row.actualTds || ''}
                                                   onChange={(e) => handleAdjustmentChange(row.id, 'actualTds', e.target.value)}
                                                   className="w-24 text-right px-2 py-1 border border-[#444CE7] rounded-lg text-[#B42318] font-medium focus:outline-none bg-white"
                                                   placeholder="0"
                                                />
                                             ) : (
                                                <span className="text-[#B42318]">{Number(row.actualTds || 0).toLocaleString('en-IN')}</span>
                                             )}
                                             {isFnfRun && <FnfCellNote row={row} itemKey="tds" />}
                                          </td>
                                          {uniqueCustomComponentNames.map(name => {
                                             const comp = (row.customComponents || []).find((c: any) => c.name === name);
                                             return (
                                                <td key={name} className="px-3 py-3.5 text-right font-medium">
                                                   {row.isEditing && !(isFnfRun && name === FNF_GRATUITY_COMPONENT) ? (
                                                      <input
                                                         type="number"
                                                         value={comp ? comp.amount : ''}
                                                         onChange={(e) => handleCustomComponentChange(row.id, name, e.target.value)}
                                                         className={`w-24 text-right px-2 py-1 border border-[#444CE7] rounded-lg font-medium focus:outline-none bg-white ${comp?.type === 'Deduction' ? 'text-[#B42318]' : 'text-[#067647]'}`}
                                                         placeholder="0"
                                                      />
                                                   ) : comp ? (
                                                      <span className={comp.type === 'Earning' ? 'text-[#067647]' : 'text-[#B42318]'}>
                                                         {comp.amount.toLocaleString('en-IN')}
                                                      </span>
                                                   ) : (
                                                      <span className="text-[#98A2B3]">-</span>
                                                   )}
                                                </td>
                                             );
                                          })}
                                          <td className="px-4 py-3.5 text-right font-semibold text-[#067647]">
                                             {Math.round(finalGrossVal).toLocaleString('en-IN')}
                                          </td>
                                          <td className="px-4 py-3.5 text-right font-semibold text-[#B42318]">
                                             {Math.round(totalDedVal).toLocaleString('en-IN')}
                                          </td>
                                          <td className="px-4 py-3.5 text-right font-medium text-[#3538CD]">
                                             {emprContribVal.toLocaleString('en-IN')}
                                          </td>
                                          <td className="px-4 py-3.5 text-right font-semibold text-[#101828]">
                                             {Math.round(total).toLocaleString('en-IN')}
                                          </td>
                                          <td className="px-4 py-3.5 text-right font-semibold text-[#101828]">
                                             {totalCtcVal.toLocaleString('en-IN')}
                                          </td>
                                          <td className={`px-4 py-3.5 text-center sticky right-0 z-10 border-l border-[#EAECF0] shadow-[-4px_0_8px_-4px_rgba(16,24,40,0.08)] ${row.isEditing ? 'bg-[#F5F8FF]' : 'bg-white group-hover:bg-[#F9FAFB]'}`}>
                                             <div className="flex items-center justify-center gap-1.5">
                                                {payrollType !== 'F&F Settlement' && payrollType !== 'On-hold Payroll' && (() => {
                                                   const empStatus = empObj?.payrollStatus;
                                                   return empStatus === 'On Hold' ? (
                                                      <button
                                                         onClick={() => !readOnly && toggleHold(row.id)}
                                                         disabled={readOnly}
                                                         className="p-1.5 rounded-md text-[#B54708] hover:bg-[#FFFAEB] transition-colors disabled:opacity-40 cursor-pointer"
                                                         title="Release Hold"
                                                      >
                                                         <PlayCircle size={15} />
                                                      </button>
                                                   ) : (
                                                      <button
                                                         onClick={() => !readOnly && toggleHold(row.id)}
                                                         disabled={readOnly}
                                                         className="p-1.5 rounded-md text-[#475467] hover:text-[#101828] hover:bg-[#F2F4F7] transition-colors disabled:opacity-40 cursor-pointer"
                                                         title="Put on Hold"
                                                      >
                                                         <PauseCircle size={15} />
                                                      </button>
                                                   );
                                                })()}
                                                {isFnfRun && <FnfChecklistButton items={row.fnfChecklist || []} onClick={() => setFnfDrawerEmpId(row.id)} />}
                                                {row.isEditing ? (
                                                   <>
                                                      <button
                                                         onClick={() => !isOnHoldLocked && toggleEdit(row.id)}
                                                         disabled={isOnHoldLocked}
                                                         className="p-1.5 rounded-md text-[#12B76A] hover:bg-[#ECFDF3] transition-colors cursor-pointer"
                                                         title="Save Changes"
                                                      >
                                                         <CheckCircle size={15} />
                                                      </button>
                                                      <button
                                                         onClick={() => !isOnHoldLocked && toggleEdit(row.id)}
                                                         className="p-1.5 rounded-md text-[#475467] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
                                                         title="Cancel Edit"
                                                      >
                                                         <X size={15} />
                                                      </button>
                                                   </>
                                                ) : (
                                                   <button
                                                      onClick={() => !isOnHoldLocked && toggleEdit(row.id)}
                                                      disabled={isOnHoldLocked}
                                                      className="p-1.5 rounded-md text-[#475467] hover:text-[#444CE7] hover:bg-[#F2F4F7] transition-colors disabled:opacity-40 cursor-pointer"
                                                      title="Edit Row"
                                                   >
                                                      <Edit2 size={15} />
                                                   </button>
                                                )}
                                                <button
                                                   onClick={() => { if (!isOnHoldLocked) { setAddCompTargetId(row.id); setShowAddCompModal(true); } }}
                                                   disabled={isOnHoldLocked}
                                                   className="p-1.5 rounded-md text-[#475467] hover:text-[#444CE7] hover:bg-[#F2F4F7] transition-colors disabled:opacity-40 cursor-pointer"
                                                   title="Add one-time component"
                                                >
                                                   <Plus size={15} />
                                                </button>
                                                <button
                                                   onClick={() => !readOnly && handleRecalculateAttendance(row.id)}
                                                   disabled={readOnly}
                                                   className="p-1.5 rounded-md text-[#475467] hover:text-[#444CE7] hover:bg-[#F2F4F7] transition-colors disabled:opacity-40 cursor-pointer"
                                                   title="Recalculate"
                                                >
                                                   <RefreshCw size={14} />
                                                </button>
                                             </div>
                                          </td>
                                       </tr>
                                    </React.Fragment>
                                 );
                              }) : (
                                 <tr>
                                    <td colSpan={22 + uniqueCustomComponentNames.length} className="px-6 py-12 text-center text-[#667085]">
                                       No employees found matching your search.
                                    </td>
                                 </tr>
                              )}
                           </tbody>
                        </table>
                        </div>
                        {/* Staging Pagination Controls */}
                        <div className="px-5 py-3 bg-white border-t border-[#EAECF0] flex items-center justify-between text-[13px] text-[#475467]">
                           <div className="flex items-center gap-2">
                              <span>Records Per Page</span>
                              <select value={adjRowsPerPage} onChange={e => { setAdjRowsPerPage(Number(e.target.value)); setAdjPage(1); }} className="px-2.5 py-1 border border-[#D0D5DD] rounded-lg bg-white text-[#101828]">
                                 {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                              </select>
                           </div>
                           <div className="flex items-center gap-1.5">
                              <button onClick={() => setAdjPage(p => Math.max(1, p - 1))} disabled={adjPage === 1} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] hover:bg-[#F9FAFB] disabled:opacity-40">
                                 <ChevronLeft size={14} /> Previous
                              </button>
                              {Array.from({ length: Math.max(1, Math.ceil(filteredAdjustments.length / adjRowsPerPage)) }, (_, i) => i + 1).map(n => (
                                 <button key={n} onClick={() => setAdjPage(n)} className={`min-w-[32px] h-8 rounded-lg font-medium ${n === adjPage ? 'bg-[#444CE7] text-white' : 'hover:bg-[#F9FAFB]'}`}>{n}</button>
                              ))}
                              <button onClick={() => setAdjPage(p => Math.min(Math.max(1, Math.ceil(filteredAdjustments.length / adjRowsPerPage)), p + 1))} disabled={adjPage >= Math.ceil(filteredAdjustments.length / adjRowsPerPage)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] hover:bg-[#F9FAFB] disabled:opacity-40">
                                 Next <ChevronRight size={14} />
                              </button>
                           </div>
                        </div>
                     </div>

                     {/* Wizard On-hold Employees Detail Panel (Staging Drawer UI) */}
                     {showWizardOnHoldPanel && (() => {
                        const filteredHoldRows = onHoldPanelRows.filter(emp =>
                           !onHoldSearch.trim() ||
                           `${emp.first_name} ${emp.last_name} ${emp.employee_id} ${emp.department}`.toLowerCase().includes(onHoldSearch.toLowerCase())
                        );
                        return (
                        <div className="fixed inset-0 z-[150] flex justify-end">
                           <div className="absolute inset-0 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150" onClick={() => setShowWizardOnHoldPanel(false)} />
                           <div className="relative w-full max-w-5xl bg-white h-full shadow-2xl border-l border-[#EAECF0] flex flex-col animate-in slide-in-from-right duration-300">
                              {/* Staging Clean Header */}
                              <div className="px-6 py-4 border-b border-[#EAECF0] bg-white flex flex-col gap-2.5 shrink-0">
                                 <div className="flex items-start justify-between gap-4">
                                    <div>
                                       <div className="flex items-center gap-2.5">
                                          <h2 className="text-[18px] font-semibold text-[#101828]">On-hold Employees</h2>
                                          <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[12px] font-medium text-[#3538CD]">
                                             {onHoldPanelRows.length}
                                          </span>
                                       </div>
                                       <p className="text-[12.5px] text-[#667085] mt-0.5">
                                          Holds from previous payrolls and from this payroll ({selectedPayrollMonth})
                                       </p>
                                    </div>
                                    <button
                                       onClick={() => setShowWizardOnHoldPanel(false)}
                                       className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F9FAFB] rounded-lg transition-colors cursor-pointer"
                                    >
                                       <X size={18} />
                                    </button>
                                 </div>
                                 <div className="flex items-center gap-4 text-[12px] text-[#475467]">
                                    <span className="inline-flex items-center gap-1.5">
                                       <span className="w-2 h-2 rounded-full bg-[#0BA5EC]" /> Current payroll
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                       <span className="w-2 h-2 rounded-full bg-[#F79009]" /> Previous payroll
                                    </span>
                                 </div>
                              </div>

                              {/* Staging Search Bar */}
                              <div className="px-6 py-3 border-b border-[#EAECF0] bg-white shrink-0">
                                 <div className="relative">
                                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
                                    <input
                                       type="text"
                                       value={onHoldSearch}
                                       onChange={e => setOnHoldSearch(e.target.value)}
                                       placeholder="Search employees by name or code..."
                                       className="w-full pl-9 pr-4 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] placeholder-[#98A2B3] focus:outline-none focus:border-[#444CE7]"
                                    />
                                 </div>
                              </div>

                              <div className="flex-1 overflow-auto">
                                 <table className="w-full text-left text-[13px] border-collapse whitespace-nowrap">
                                    <thead className="bg-[#F9FAFB] text-[12px] font-medium text-[#475467] sticky top-0 z-10 border-b border-[#EAECF0]">
                                       <tr>
                                          <th className="px-4 py-3 w-10">
                                             <input
                                                type="checkbox"
                                                checked={filteredHoldRows.length > 0 && filteredHoldRows.every(r => selectedOnHoldIds.includes(r.id))}
                                                onChange={(e) => {
                                                   if (e.target.checked) setSelectedOnHoldIds(filteredHoldRows.map(r => r.id));
                                                   else setSelectedOnHoldIds([]);
                                                }}
                                                className="rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] w-4 h-4 cursor-pointer"
                                             />
                                          </th>
                                          <th className="px-4 py-3 w-12">No.</th>
                                          <th className="px-4 py-3">Employee Name</th>
                                          <th className="px-4 py-3">Department</th>
                                          <th className="px-4 py-3">Designation</th>
                                          <th className="px-4 py-3">Hold Reason</th>
                                          <th className="px-4 py-3">Hold Month</th>
                                          <th className="px-4 py-3 text-right">Hold Amount (₹)</th>
                                          <th className="px-4 py-3">Status</th>
                                          <th className="px-4 py-3 text-center">Actions</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#EAECF0]">
                                       {filteredHoldRows.map((emp, idx) => {
                                          const row = adjustments.find(r => r.id === emp.id);
                                          const holdAmt = (() => {
                                             if (!row) return emp.ctc ? Math.round(Number(emp.ctc) / 12) : 0;
                                             const customEarnings = (row.customComponents || []).filter((c: any) => c.type === 'Earning').reduce((s: number, c: any) => s + c.amount, 0);
                                             const customDeductions = (row.customComponents || []).filter((c: any) => c.type === 'Deduction').reduce((s: number, c: any) => s + c.amount, 0);
                                             return Math.max(0, row.gross + row.bonus + row.arrears + row.expenseReimbursement - row.loanRecovery - row.salaryAdvanceRecovery - row.actualTds - row.lop + row.lopReversal + (row.leaveEncashment || 0) + row.other + customEarnings - customDeductions);
                                          })();
                                          const shortHoldMonth = (() => {
                                             const hm = String((emp as any).holdMonth || '-').trim();
                                             const parts = hm.split(' ');
                                             return parts.length >= 2 ? `${parts[0].slice(0, 3)} ${parts[1]}` : hm;
                                          })();
                                          return (
                                             <tr key={emp.id} className={`hover:bg-[#F9FAFB] transition-colors ${selectedOnHoldIds.includes(emp.id) ? 'bg-[#EEF4FF]/40' : ''}`}>
                                                <td className="px-4 py-3.5">
                                                   <input
                                                      type="checkbox"
                                                      checked={selectedOnHoldIds.includes(emp.id)}
                                                      onChange={(e) => {
                                                         if (e.target.checked) setSelectedOnHoldIds(prev => [...prev, emp.id]);
                                                         else setSelectedOnHoldIds(prev => prev.filter(id => id !== emp.id));
                                                      }}
                                                      className="rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] w-4 h-4 cursor-pointer"
                                                   />
                                                </td>
                                                <td className="px-4 py-3.5 text-[#475467]">{idx + 1}</td>
                                                <td className="px-4 py-3.5">
                                                   <div className="flex items-center gap-2.5">
                                                      <img src={emp.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover shrink-0 bg-[#EEF4FF]" />
                                                      <div>
                                                         <div className="font-medium text-[#101828]">{emp.first_name} {emp.last_name}</div>
                                                         <div className="text-[11px] text-[#667085]">{emp.employee_id}</div>
                                                      </div>
                                                   </div>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                   <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[11.5px] font-medium">{emp.department || '-'}</span>
                                                </td>
                                                <td className="px-4 py-3.5 text-[#475467]">{emp.designation || '-'}</td>
                                                <td className="px-4 py-3.5 text-[#344054] max-w-[200px] truncate" title={emp.holdReason}>
                                                   {emp.holdReason || 'No reason provided'}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                   <div className="inline-flex items-center gap-1.5" title={isCurrentMonthHold(emp) ? 'Held in current payroll' : 'Held in a previous payroll'}>
                                                      <span className={`w-2 h-2 rounded-full shrink-0 ${isCurrentMonthHold(emp) ? 'bg-[#0BA5EC]' : 'bg-[#F79009]'}`} />
                                                      <span className="text-[#475467]">{shortHoldMonth}</span>
                                                   </div>
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-medium text-[#101828]">
                                                   {holdAmt > 0 ? Math.round(holdAmt).toLocaleString('en-IN') : '-'}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                   {emp.payrollStatus === 'On Hold' ? (
                                                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89] text-[11.5px] font-medium">
                                                         On-hold
                                                      </span>
                                                   ) : (
                                                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6] text-[11.5px] font-medium">
                                                         Released
                                                      </span>
                                                   )}
                                                </td>
                                                <td className="px-4 py-3.5 text-center">
                                                   {emp.payrollStatus === 'On Hold' ? (
                                                      <button
                                                         onClick={() => releaseFromPanel(emp.id)}
                                                         disabled={readOnly}
                                                         title="Release hold"
                                                         className="p-1.5 bg-[#ECFDF3] text-[#067647] rounded-lg hover:bg-[#D1FADF] border border-[#ABEFC6] transition-colors inline-flex items-center justify-center disabled:opacity-50 cursor-pointer"
                                                      >
                                                         <PlayCircle size={15} />
                                                      </button>
                                                   ) : (
                                                      <button
                                                         onClick={() => isCurrentMonthHold(emp) ? toggleHold(emp.id) : handleHoldAgain(emp.id)}
                                                         disabled={readOnly}
                                                         title="Hold again"
                                                         className="p-1.5 bg-[#FFFAEB] text-[#B54708] rounded-lg hover:bg-[#FEF0C7] border border-[#FEDF89] transition-colors inline-flex items-center justify-center disabled:opacity-50 cursor-pointer"
                                                      >
                                                         <PauseCircle size={15} />
                                                      </button>
                                                   )}
                                                </td>
                                             </tr>
                                          );
                                       })}
                                       {filteredHoldRows.length === 0 && (
                                          <tr>
                                             <td colSpan={10} className="px-6 py-12 text-center text-[#667085]">
                                                No employees currently on hold for this cycle.
                                             </td>
                                          </tr>
                                       )}
                                    </tbody>
                                 </table>
                              </div>

                              <div className="px-6 py-3.5 bg-white border-t border-[#EAECF0] flex justify-between items-center shrink-0">
                                 <div className="flex items-center gap-2.5">
                                    <button
                                       onClick={() => setShowWizardOnHoldPanel(false)}
                                       className="px-4 py-2 bg-white border border-[#D0D5DD] text-[#344054] rounded-lg text-[13px] font-medium hover:bg-[#F9FAFB] cursor-pointer"
                                    >
                                       Close
                                    </button>
                                    {selectedOnHoldIds.length > 0 && (
                                       <button
                                          onClick={async () => {
                                             for (const id of selectedOnHoldIds) {
                                                await releaseFromPanel(id);
                                             }
                                             setSelectedOnHoldIds([]);
                                          }}
                                          className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                       >
                                          <PlayCircle size={14} /> Release ({selectedOnHoldIds.length})
                                       </button>
                                    )}
                                 </div>
                                 <span className="text-[12px] text-[#667085]">{filteredHoldRows.length} total</span>
                              </div>
                           </div>
                        </div>
                        );
                     })()}

                     {/* Wizard Employee Exits Detail Panel (Staging Drawer UI) */}
                     {showWizardExitPanel && (
                        <div className="fixed inset-0 z-[150] flex justify-end">
                           <div className="absolute inset-0 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150" onClick={() => setShowWizardExitPanel(false)} />
                           <div className="relative w-full max-w-3xl bg-white h-full shadow-2xl border-l border-[#EAECF0] flex flex-col animate-in slide-in-from-right duration-300">
                              <div className="px-6 py-4 border-b border-[#EAECF0] bg-white flex justify-between items-center shrink-0">
                                 <div className="flex items-center gap-2.5">
                                    <h2 className="text-[18px] font-semibold text-[#101828]">Employees on Notice Period</h2>
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[12px] font-medium text-[#3538CD]">{exitEmployees.length}</span>
                                 </div>
                                 <button
                                    onClick={() => setShowWizardExitPanel(false)}
                                    className="p-1.5 hover:bg-[#F9FAFB] rounded-lg text-[#667085] hover:text-[#101828] cursor-pointer"
                                 >
                                    <X size={18} />
                                 </button>
                              </div>

                              <div className="flex-1 overflow-y-auto">
                                 <table className="w-full text-left text-[13px] border-collapse">
                                    <thead className="bg-[#F9FAFB] text-[12px] font-medium text-[#475467] sticky top-0 z-10 border-b border-[#EAECF0]">
                                       <tr>
                                          <th className="px-4 py-3 w-12">No.</th>
                                          <th className="px-4 py-3">Employee Name</th>
                                          <th className="px-4 py-3">Department</th>
                                          <th className="px-4 py-3">Designation</th>
                                          <th className="px-4 py-3">Last Working Date</th>
                                          {payrollType !== 'Regular Monthly Payroll' && <th className="px-4 py-3 text-center">Actions</th>}
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#EAECF0]">
                                       {exitEmployees.map((emp, idx) => (
                                          <tr key={emp.id} className="hover:bg-[#F9FAFB] transition-colors">
                                             <td className="px-4 py-3.5 text-[#475467]">{idx + 1}</td>
                                             <td className="px-4 py-3.5">
                                                <div className="font-medium text-[#101828]">{emp.name}</div>
                                                <div className="text-[11px] text-[#667085]">{emp.id}</div>
                                             </td>
                                             <td className="px-4 py-3.5">
                                                <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[11.5px] font-medium">{emp.department}</span>
                                             </td>
                                             <td className="px-4 py-3.5 text-[#475467]">{emp.designation}</td>
                                             <td className="px-4 py-3.5 text-[#B42318] font-medium">{emp.lwd}</td>
                                             {payrollType !== 'Regular Monthly Payroll' && (
                                                <td className="px-4 py-3.5 text-center">
                                                   {emp.isOnHold ? (
                                                      <button
                                                         onClick={() => {
                                                            setExitEmployees(prev => prev.map(e => e.id === emp.id ? { ...e, isOnHold: false } : e));
                                                            setPayrollEmployees(prev => prev.map(e => String(e.id) === String(emp.id) ? { ...e, payrollStatus: 'Eligible', holdReason: '' } : e));
                                                         }}
                                                         className="px-3 py-1 bg-[#ECFDF3] text-[#067647] rounded-lg text-[12px] font-medium hover:bg-[#D1FADF] border border-[#ABEFC6]"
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
                                                         className="px-3 py-1 bg-white text-[#344054] rounded-lg text-[12px] font-medium hover:bg-[#F9FAFB] border border-[#D0D5DD]"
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

            case 4: { // REVIEW (Salary Register — Staging)
               const revFiltered = previewEmployees.filter(emp =>
                  !revSearch.trim() ||
                  String(emp.name || '').toLowerCase().includes(revSearch.toLowerCase()) ||
                  String((emp as any).employee_id || '').toLowerCase().includes(revSearch.toLowerCase())
               );
               const revTotalPages = Math.max(1, Math.ceil(revFiltered.length / revRowsPerPage));
               const safeRevPage = Math.min(revPage, revTotalPages);
               const paginatedPreviewEmployees = revFiltered.slice(
                  (safeRevPage - 1) * revRowsPerPage,
                  safeRevPage * revRowsPerPage
               );
               const revStart = revFiltered.length === 0 ? 0 : (safeRevPage - 1) * revRowsPerPage + 1;
               const revEnd = Math.min(safeRevPage * revRowsPerPage, revFiltered.length);

               const registerTotals = revFiltered.reduce((acc, emp) => {
                  const customImpact = (emp.customComponents || []).reduce((a: number, c: any) => a + (c.type === 'Earning' ? c.amount : -c.amount), 0);
                  const finalGross = (emp.gross || 0) + (emp.bonus || 0) + (emp.arrears || 0) + (emp.expenseReimbursement || 0) + (emp.lopReversal || 0) + (emp.leaveEncashment || 0) + customImpact;
                  const empDed = (emp.employeePF || 0) + (emp.profTax || 200) + (emp.loanRecovery || 0) + (emp.salaryAdvanceRecovery || 0) + (emp.actualTds || 0);
                  const netPay = Math.max(0, finalGross - empDed);
                  return {
                     gross: acc.gross + finalGross,
                     deductions: acc.deductions + empDed,
                     net: acc.net + netPay,
                     pf: acc.pf + (emp.employeePF || 0),
                     pt: acc.pt + (emp.profTax || 200),
                  };
               }, { gross: 0, deductions: 0, net: 0, pf: 0, pt: 0 });

               const exportSalaryRegisterXlsx = () => {
                  const rowsData = revFiltered.map((emp, idx) => ({
                     'No.': idx + 1,
                     'Employee Code': (emp as any).employee_id || '',
                     'Employee Name': emp.name,
                     'Total Gross': emp.gross,
                     'Bonus': emp.bonus || 0,
                     'Leave Encashment': emp.leaveEncashment || 0,
                     'TDS': emp.actualTds || 0,
                     'Net Pay': emp.gross + (emp.bonus || 0) + (emp.arrears || 0) + (emp.expenseReimbursement || 0) + (emp.lopReversal || 0) - (emp.loanRecovery || 0) - (emp.salaryAdvanceRecovery || 0) - (emp.actualTds || 0),
                  }));
                  const ws = XLSX.utils.json_to_sheet(rowsData);
                  const wb = XLSX.utils.book_new();
                  XLSX.utils.book_append_sheet(wb, ws, 'Salary Register');
                  XLSX.writeFile(wb, `Salary_Register_${selectedPayrollMonth.replace(/\s+/g, '_')}.xlsx`);
               };

               return (
                  <div className="w-full flex-1 flex flex-col min-h-0 space-y-5">
                     {/* Staging 6 KPI Cards (matches Staging F&F & Regular Review steps/1432) */}
                     <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 shrink-0">
                        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-2xs">
                           <p className="text-[12.5px] font-medium text-[#475467]">Total Gross</p>
                           <p className="text-[22px] font-bold text-[#101828] mt-1.5">₹ {Math.round(registerTotals.gross).toLocaleString('en-IN')}</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-2xs">
                           <p className="text-[12.5px] font-medium text-[#475467]">Total Employee Deductions</p>
                           <p className="text-[22px] font-bold text-[#101828] mt-1.5">₹ {Math.round(registerTotals.deductions).toLocaleString('en-IN')}</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-2xs">
                           <p className="text-[12.5px] font-medium text-[#475467]">Net Pay</p>
                           <p className="text-[22px] font-bold text-[#101828] mt-1.5">₹ {Math.round(registerTotals.net).toLocaleString('en-IN')}</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-2xs">
                           <p className="text-[12.5px] font-medium text-[#475467]">On Hold</p>
                           <p className="text-[22px] font-bold text-[#101828] mt-1.5">{totalOnHoldCount}</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-2xs">
                           <p className="text-[12.5px] font-medium text-[#475467]">PF (Employee)</p>
                           <p className="text-[22px] font-bold text-[#101828] mt-1.5">₹ {Math.round(registerTotals.pf).toLocaleString('en-IN')}</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-2xs">
                           <p className="text-[12.5px] font-medium text-[#475467]">Professional Tax</p>
                           <p className="text-[22px] font-bold text-[#101828] mt-1.5">₹ {Math.round(registerTotals.pt).toLocaleString('en-IN')}</p>
                        </div>
                     </div>

                     <div className="bg-white border border-[#EAECF0] rounded-xl overflow-hidden shadow-2xs flex-1 flex flex-col min-h-0">
                        <div className="px-5 py-3.5 border-b border-[#EAECF0] flex flex-wrap justify-between items-center gap-3 bg-white shrink-0">
                           <div className="flex items-center gap-3">
                              <h3 className="font-semibold text-[#101828] text-[16px]">Salary Register</h3>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[12px] font-medium text-[#3538CD]">
                                 {revStart} - {revEnd} of {revFiltered.length} Employee{revFiltered.length === 1 ? '' : 's'}
                              </span>
                           </div>
                           <div className="flex items-center gap-2">
                              <button
                                 type="button"
                                 onClick={exportSalaryRegisterXlsx}
                                 className="flex items-center gap-1.5 px-3.5 py-2 border border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F9FAFB] rounded-lg text-[13px] font-medium cursor-pointer"
                              >
                                 <FileText size={14} /> Export Salary Register
                              </button>
                              <button type="button" className="w-9 h-9 border border-[#D0D5DD] rounded-lg hover:bg-[#F9FAFB] text-[#475467] flex items-center justify-center">
                                 <Maximize2 size={15} />
                              </button>
                           </div>
                        </div>

                        <div className="px-4 py-2.5 border-b border-[#EAECF0] bg-[#F9FAFB] shrink-0">
                           <div className="relative">
                              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
                              <input
                                 type="text"
                                 value={revSearch}
                                 onChange={e => { setRevSearch(e.target.value); setRevPage(1); }}
                                 placeholder="Search employees by name or code..."
                                 className="w-full pl-9 pr-4 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] placeholder-[#98A2B3] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7]"
                              />
                           </div>
                        </div>

                        <div className="overflow-auto flex-1 min-h-0">
                           <table className="w-full text-[13px] text-left min-w-[2000px]">
                              <thead className="bg-white text-[12px] font-medium text-[#475467] border-b border-[#EAECF0] sticky top-0 z-20">
                                 <tr>
                                    <th className="px-4 py-3.5 w-[56px] min-w-[56px] max-w-[56px] sticky left-0 z-30 bg-white border-b border-[#EAECF0]">No.</th>
                                    <th className="px-4 py-3.5 min-w-[220px] sticky left-[56px] z-30 bg-white border-b border-[#EAECF0] border-r border-r-[#EAECF0] shadow-[4px_0_8px_-4px_rgba(16,24,40,0.08)]">Employee Name</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap">Employee Status</th>
                                    <th className="px-3 py-3.5 whitespace-nowrap"><span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#12B76A] text-white">Payable Days</span></th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#067647]">Basic Salary (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#067647]">House Rent Allowance (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#067647]">Special Allowance (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#067647]">Transport (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#067647]">Leave Encashment (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#067647]">Variable Bonus (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#B42318]">Professional Tax (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#B42318]">TDS (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#B42318]">Loan Recovery (₹)</th>
                                    {uniqueCustomComponentNames.map(name => (
                                       <th key={name} className="px-4 py-3.5 whitespace-nowrap text-[#3538CD]">{name} (₹)</th>
                                    ))}
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#067647] font-semibold">Total gross (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#B42318] font-semibold">Total Employee Deductions (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap text-[#3538CD] font-semibold">Total Employer Contributions (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap font-semibold text-[#101828]">Net pay (₹)</th>
                                    <th className="px-4 py-3.5 whitespace-nowrap font-semibold text-[#101828]">Total CTC (₹)</th>
                                 </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EAECF0] bg-white">
                                 {paginatedPreviewEmployees.map((emp, idx) => {
                                    const customImpact = (emp.customComponents || []).reduce((acc: number, c: any) =>
                                       acc + (c.type === 'Earning' ? c.amount : -c.amount), 0
                                    );
                                    const ptVal = emp.profTax || 200;
                                    const pfVal = emp.employeePF || 0;
                                    const empDed = pfVal + ptVal + (emp.loanRecovery || 0) + (emp.salaryAdvanceRecovery || 0) + (emp.actualTds || 0);
                                    const finalGross = emp.gross + (emp.bonus || 0) + (emp.arrears || 0) + (emp.expenseReimbursement || 0) + (emp.lopReversal || 0) + (emp.leaveEncashment || 0) + customImpact;
                                    const emprContrib = Math.round((emp.gross || 0) * 0.06);
                                    const netPay = Math.max(0, finalGross - empDed);
                                    const totalCtc = Math.round(finalGross + emprContrib);
                                    const initials = String(emp.name || 'U').split(/\s+/).map((p: string) => p[0]).join('').slice(0, 2).toUpperCase();
                                    const attRow = attendanceData.find(a => String(a.id) === String(emp.id));
                                    const payDays = payableDaysOverrides[emp.id] ?? (attRow ? (attRow.days + (attRow.leaves || 0)) : 22);
                                    const empObj = payrollEmployees.find(e => String(e.id) === String(emp.id));
                                    const empStatusLabel = empObj?.employment_status || (empObj?.status === 'Relieved' || isFnfRun ? 'Relieved' : 'Confirmed');

                                    return (
                                       <tr key={emp.id} className="group bg-white hover:bg-[#F9FAFB] transition-colors">
                                          <td className="px-4 py-3.5 w-[56px] min-w-[56px] max-w-[56px] text-[#475467] sticky left-0 z-10 bg-white group-hover:bg-[#F9FAFB]">{revStart + idx}</td>
                                          <td className="px-4 py-3.5 min-w-[220px] sticky left-[56px] z-10 bg-white group-hover:bg-[#F9FAFB] border-r border-[#EAECF0] shadow-[4px_0_8px_-4px_rgba(16,24,40,0.08)]">
                                             <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-[#6172F3] text-white text-xs font-semibold flex items-center justify-center shrink-0">{initials}</div>
                                                <div>
                                                   <div className="font-medium text-[#101828]">{emp.name}</div>
                                                   <div className="text-[11px] text-[#667085]">{(emp as any).employee_id || '-'}</div>
                                                </div>
                                             </div>
                                          </td>
                                          <td className="px-4 py-3.5">
                                             <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium border ${EMPLOYMENT_STATUS_BADGE[empStatusLabel] || EMPLOYMENT_STATUS_BADGE.Confirmed}`}>
                                                {empStatusLabel}
                                             </span>
                                          </td>
                                          <td className="px-3 py-3.5 text-[#3538CD] font-medium">{payDays}</td>
                                          {((emp as any).salaryComponents || []).map((comp: any, cIdx: number) => (
                                             <td key={cIdx} className="px-4 py-3.5 text-[#067647] font-medium">{Number(comp.amount || 0).toLocaleString('en-IN')}</td>
                                          ))}
                                          <td className="px-4 py-3.5 text-[#067647]">{emp.leaveEncashment ? Number(emp.leaveEncashment).toLocaleString('en-IN') : '-'}</td>
                                          <td className="px-4 py-3.5 text-[#067647]">{emp.bonus ? Number(emp.bonus).toLocaleString('en-IN') : '-'}</td>
                                          <td className="px-4 py-3.5 text-[#B42318]">{ptVal}</td>
                                          <td className="px-4 py-3.5 text-[#B42318]">{Number(emp.actualTds || 0).toLocaleString('en-IN')}</td>
                                          <td className="px-4 py-3.5 text-[#B42318]">{emp.loanRecovery ? Number(emp.loanRecovery).toLocaleString('en-IN') : '-'}</td>
                                          {uniqueCustomComponentNames.map(name => {
                                             const comp = (emp.customComponents || []).find((c: any) => c.name === name);
                                             return (
                                                <td key={name} className="px-4 py-3.5 font-medium">
                                                   {comp ? (
                                                      <span className={comp.type === 'Earning' ? 'text-[#067647]' : 'text-[#B42318]'}>
                                                         {comp.amount.toLocaleString('en-IN')}
                                                      </span>
                                                   ) : '-'}
                                                </td>
                                             );
                                          })}
                                          <td className="px-4 py-3.5 text-[#067647] font-semibold">{Math.round(finalGross).toLocaleString('en-IN')}</td>
                                          <td className="px-4 py-3.5 text-[#B42318] font-semibold">{Math.round(empDed).toLocaleString('en-IN')}</td>
                                          <td className="px-4 py-3.5 text-[#3538CD] font-semibold">{emprContrib.toLocaleString('en-IN')}</td>
                                          <td className="px-4 py-3.5 text-[#101828] font-semibold">{Math.round(netPay).toLocaleString('en-IN')}</td>
                                          <td className="px-4 py-3.5 text-[#101828] font-semibold">{totalCtc.toLocaleString('en-IN')}</td>
                                       </tr>
                                    );
                                 })}
                              </tbody>
                           </table>
                        </div>

                        {/* Staging Pagination Controls */}
                        <div className="px-5 py-3 bg-white border-t border-[#EAECF0] flex items-center justify-between text-[13px] text-[#475467] shrink-0">
                           <div className="flex items-center gap-2">
                              <span>Records Per Page</span>
                              <select value={revRowsPerPage} onChange={e => { setRevRowsPerPage(Number(e.target.value)); setRevPage(1); }} className="px-2.5 py-1 border border-[#D0D5DD] rounded-lg bg-white text-[#101828]">
                                 {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                              </select>
                           </div>
                           <div className="flex items-center gap-1.5">
                              <button onClick={() => setRevPage(p => Math.max(1, p - 1))} disabled={safeRevPage === 1} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] hover:bg-[#F9FAFB] disabled:opacity-40">
                                 <ChevronLeft size={14} /> Previous
                              </button>
                              {Array.from({ length: revTotalPages }, (_, i) => i + 1).map(n => (
                                 <button key={n} onClick={() => setRevPage(n)} className={`min-w-[32px] h-8 rounded-lg font-medium ${n === safeRevPage ? 'bg-[#444CE7] text-white' : 'hover:bg-[#F9FAFB]'}`}>{n}</button>
                              ))}
                              <button onClick={() => setRevPage(p => Math.min(revTotalPages, p + 1))} disabled={safeRevPage === revTotalPages} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] hover:bg-[#F9FAFB] disabled:opacity-40">
                                 Next <ChevronRight size={14} />
                              </button>
                           </div>
                        </div>
                     </div>
                  </div>
               );
            }

            case 5: { // FINALIZE (Staging UI + dynamic totals)
               const finalizeTotals = previewEmployees.reduce((acc, emp) => {
                  const customImpact = (emp.customComponents || []).reduce((a: number, c: any) => a + (c.type === 'Earning' ? c.amount : -c.amount), 0);
                  const extras = (emp.bonus || 0) + (emp.arrears || 0);
                  const reimb = (emp.expenseReimbursement || 0) + (emp.lopReversal || 0) + (emp.leaveEncashment || 0);
                  const ptVal = emp.profTax || 200;
                  const pfVal = emp.employeePF || 0;
                  const loanRec = (emp.loanRecovery || 0) + (emp.salaryAdvanceRecovery || 0);
                  const tdsVal = emp.actualTds || 0;
                  const grossVal = (emp.gross || 0) + extras + reimb + customImpact;
                  const dedVal = pfVal + ptVal + loanRec + tdsVal + (emp.lop || 0);
                  return {
                     base: acc.base + (emp.gross || 0),
                     bonusesArrears: acc.bonusesArrears + extras,
                     reimb: acc.reimb + reimb,
                     gross: acc.gross + grossVal,
                     tds: acc.tds + tdsVal,
                     pfPt: acc.pfPt + pfVal + ptVal,
                     loanRec: acc.loanRec + loanRec,
                     lop: acc.lop + (emp.lop || 0),
                     deductions: acc.deductions + dedVal,
                     net: acc.net + Math.max(0, grossVal - dedVal),
                  };
               }, { base: 0, bonusesArrears: 0, reimb: 0, gross: 0, tds: 0, pfPt: 0, loanRec: 0, lop: 0, deductions: 0, net: 0 });
               const avgNet = previewEmployees.length > 0 ? Math.round(finalizeTotals.net / previewEmployees.length) : 0;

               return (
                  <div className="w-full space-y-5">
                     {/* 3 Clean Staging Totals Cards */}
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white p-5 rounded-xl border border-[#EAECF0] shadow-2xs space-y-4">
                           <div>
                              <p className="text-[12.5px] font-medium text-[#475467]">Total Gross</p>
                              <p className="text-[26px] font-bold text-[#101828] mt-1">₹ {Math.round(finalizeTotals.gross).toLocaleString('en-IN')}</p>
                           </div>
                           <div className="pt-3.5 border-t border-[#EAECF0] space-y-2 text-[12px]">
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">Base salaries</span>
                                 <span className="text-[#101828] font-medium">₹ {Math.round(finalizeTotals.base).toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">Bonuses &amp; arrears</span>
                                 <span className="text-[#101828] font-medium">₹ {Math.round(finalizeTotals.bonusesArrears).toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">Reimbursements &amp; encashment</span>
                                 <span className="text-[#101828] font-medium">₹ {Math.round(finalizeTotals.reimb).toLocaleString('en-IN')}</span>
                              </div>
                           </div>
                        </div>

                        <div className="bg-white p-5 rounded-xl border border-[#EAECF0] shadow-2xs space-y-4">
                           <div>
                              <p className="text-[12.5px] font-medium text-[#475467]">Total Employee Deductions</p>
                              <p className="text-[26px] font-bold text-[#B42318] mt-1">₹ {Math.round(finalizeTotals.deductions).toLocaleString('en-IN')}</p>
                           </div>
                           <div className="pt-3.5 border-t border-[#EAECF0] space-y-2 text-[12px]">
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">TDS</span>
                                 <span className="text-[#101828] font-medium">₹ {Math.round(finalizeTotals.tds).toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">Professional Tax &amp; statutory</span>
                                 <span className="text-[#101828] font-medium">₹ {Math.round(finalizeTotals.pfPt).toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">Loan &amp; advance recovery</span>
                                 <span className="text-[#101828] font-medium">₹ {Math.round(finalizeTotals.loanRec).toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">LOP deductions</span>
                                 <span className="text-[#101828] font-medium">₹ {Math.round(finalizeTotals.lop).toLocaleString('en-IN')}</span>
                              </div>
                           </div>
                        </div>

                        <div className="bg-white p-5 rounded-xl border border-[#EAECF0] shadow-2xs space-y-4">
                           <div>
                              <p className="text-[12.5px] font-medium text-[#475467]">Net Payable</p>
                              <p className="text-[26px] font-bold text-[#067647] mt-1">₹ {Math.round(finalizeTotals.net).toLocaleString('en-IN')}</p>
                           </div>
                           <div className="pt-3.5 border-t border-[#EAECF0] space-y-2 text-[12px]">
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">Employees included</span>
                                 <span className="text-[#101828] font-medium">{previewEmployees.length}</span>
                              </div>
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">Avg. net per employee</span>
                                 <span className="text-[#101828] font-medium">₹ {avgNet.toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex justify-between">
                                 <span className="text-[#667085]">Pay period</span>
                                 <span className="text-[#101828] font-medium">{payrollType === 'On-hold Payroll' ? 'On-hold Release' : selectedPayrollMonth}</span>
                              </div>
                           </div>
                        </div>
                     </div>

                     {/* Staging Approval Status Card (matches View Payroll Approval Hierarchy) */}
                     <div className="bg-white p-5 rounded-xl border border-[#EAECF0] shadow-2xs">
                        <div className="flex items-center justify-between mb-4">
                           <h4 className="text-[14px] font-semibold text-[#101828] flex items-center gap-2">
                              <UserCheck size={16} className="text-[#444CE7]" /> Approval Status
                           </h4>
                           <span className="text-[12px] text-[#667085]"><span className="font-semibold text-[#101828]">1 of 2</span> approved</span>
                        </div>
                        <div className="flex flex-wrap gap-3">
                           <div className="flex items-center justify-between gap-4 px-4 py-3 bg-white border border-[#EAECF0] rounded-xl min-w-[290px]">
                              <div className="flex items-center gap-3">
                                 <div className="w-9 h-9 rounded-full bg-[#6172F3] text-white text-xs font-semibold flex items-center justify-center">KS</div>
                                 <div>
                                    <p className="text-[13px] font-semibold text-[#101828]">Kavita Sharma</p>
                                    <p className="text-[11.5px] text-[#667085]">HR Manager</p>
                                 </div>
                              </div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#ECFDF3] border border-[#ABEFC6] rounded-full text-[11px] font-medium text-[#067647]">
                                 <CheckCircle size={11} /> Approved
                              </span>
                           </div>

                           <div className="flex items-center justify-between gap-4 px-4 py-3 bg-white border border-[#EAECF0] rounded-xl min-w-[290px]">
                              <div className="flex items-center gap-3">
                                 <div className="w-9 h-9 rounded-full bg-[#F79009] text-white text-xs font-semibold flex items-center justify-center">RK</div>
                                 <div>
                                    <p className="text-[13px] font-semibold text-[#101828]">Rajesh Kumar</p>
                                    <p className="text-[11.5px] text-[#667085]">Finance Head</p>
                                 </div>
                              </div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFFAEB] border border-[#FEDF89] rounded-full text-[11px] font-medium text-[#B54708]">
                                 <Clock size={11} /> Pending approval
                              </span>
                           </div>
                        </div>
                     </div>

                     {/* Confirm & lock payroll card */}
                     <div className="bg-white border border-[#EAECF0] rounded-xl p-5 shadow-2xs space-y-4">
                        <div className="flex items-start gap-3">
                           <div className="w-9 h-9 bg-[#F2F4F7] border border-[#EAECF0] text-[#475467] rounded-lg flex items-center justify-center shrink-0">
                              <Lock size={17} />
                           </div>
                           <div>
                              <h4 className="text-[14px] font-semibold text-[#101828]">Confirm &amp; lock payroll</h4>
                              <p className="text-[12.5px] text-[#667085] mt-0.5 leading-relaxed">
                                 Once locked, payroll cannot be edited. Payslips and bank disbursal files will be prepared for disbursement.
                              </p>
                           </div>
                        </div>

                        <div className="pt-3.5 border-t border-[#EAECF0]">
                           <label className="flex items-center gap-2.5 cursor-pointer select-none">
                              <input
                                 type="checkbox"
                                 checked={isConfirmed}
                                 onChange={e => setIsConfirmed(e.target.checked)}
                                 disabled={readOnly}
                                 className="rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] w-4 h-4 cursor-pointer disabled:opacity-50"
                              />
                              <span className="text-[13px] font-medium text-[#344054]">
                                 I confirm that all figures are accurate and authorise locking this payroll
                              </span>
                           </label>
                        </div>
                     </div>
                  </div>
               );
            }

            case 6: // DISBURSE (Staging Disbursement Actions + preserved custom Mark Payroll as Paid checkbox & employee table)
               return (
                  <div className="space-y-5">
                     {/* Staging Green Alert Banner */}
                     <div className="bg-[#ECFDF3] border border-[#ABEFC6] rounded-xl px-4 py-3 flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#D1FADF] text-[#067647] flex items-center justify-center shrink-0 mt-0.5">
                           <ShieldCheck size={18} />
                        </div>
                        <div>
                           <p className="text-[13.5px] font-semibold text-[#067647]">Payroll successfully locked</p>
                           <p className="text-[12.5px] text-[#067647]/90 mt-0.5">Complete the steps below to finish processing this payroll run.</p>
                        </div>
                     </div>

                     <div>
                        <h3 className="text-[15px] font-semibold text-[#101828] mb-3">Disbursement Actions</h3>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                           {/* Card 1: Bank disbursal sheet */}
                           <div className="bg-white p-5 rounded-xl border border-[#EAECF0] shadow-2xs flex flex-col gap-4">
                              <div className="flex items-start gap-3">
                                 <div className="w-9 h-9 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] text-[#F79009] flex items-center justify-center shrink-0">
                                    <FileSpreadsheet size={18} />
                                 </div>
                                 <div className="flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                       <h4 className="text-[15px] font-semibold text-[#101828]">Bank disbursal sheet</h4>
                                       {bankFileDownloaded && (
                                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF3] border border-[#ABEFC6] text-[11px] font-medium text-[#067647] flex items-center gap-1">
                                             <Check size={11} /> Done
                                          </span>
                                       )}
                                    </div>
                                    <p className="text-[12.5px] text-[#475467] mt-1 leading-relaxed">
                                       Export the structured file for bank transfers. Share with your finance team to process salary disbursements.
                                    </p>
                                 </div>
                              </div>

                              <div className="px-3.5 py-2.5 rounded-lg bg-[#FFFAEB] border border-[#FEDF89] flex items-start gap-2.5 text-[12px] text-[#B54708]">
                                 <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                                 <div>
                                    <p className="font-semibold">Company&apos;s bank account is missing for {selectedBUs.length > 0 ? selectedBUs.join(', ') : 'selected units'}</p>
                                    <p className="mt-0.5">Company account fields in the sheet are blank. <span className="underline font-medium">Set up bank details</span></p>
                                 </div>
                              </div>

                              <div>
                                 <button
                                    onClick={handleDownloadBankFile}
                                    disabled={readOnly}
                                    className={`px-4 py-2 rounded-lg text-[13px] font-medium transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 ${bankFileDownloaded ? 'bg-[#F9FAFB] text-[#667085] border border-[#D0D5DD]' : 'bg-[#444CE7] hover:bg-[#3538CD] text-white'}`}
                                 >
                                    <Download size={14} /> {bankFileDownloaded ? 'File Downloaded' : 'Download'}
                                 </button>
                              </div>
                           </div>

                           {/* Card 2: Mark Payroll as Paid (Staging look + preserved checkbox & multi-select employee table) */}
                           <div className="bg-white p-5 rounded-xl border border-[#EAECF0] shadow-2xs flex flex-col gap-4">
                              <div className="flex items-start gap-3">
                                 <div className="w-9 h-9 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] text-[#444CE7] flex items-center justify-center shrink-0">
                                    <FileText size={18} />
                                 </div>
                                 <div className="flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                       <h4 className="text-[15px] font-semibold text-[#101828]">Mark Payroll as Paid</h4>
                                       {payslipsGenerated && (
                                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF3] border border-[#ABEFC6] text-[11px] font-medium text-[#067647] flex items-center gap-1">
                                             <Check size={11} /> Paid
                                          </span>
                                       )}
                                    </div>
                                    <p className="text-[12.5px] text-[#475467] mt-1 leading-relaxed">
                                       Update the payroll status to paid and choose whether to release payslips &amp; taxslips to employees.
                                    </p>
                                 </div>
                              </div>

                              {/* Preserved Checkbox with exact user-requested label */}
                              <label className={`flex items-center gap-2.5 select-none ${readOnly || isGenerating || payslipsGenerated ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}>
                                 <input
                                    type="checkbox"
                                    checked={releaseSlips}
                                    onChange={(e) => toggleReleaseSlips(e.target.checked)}
                                    disabled={readOnly || isGenerating || payslipsGenerated}
                                    className="rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] w-4 h-4 cursor-pointer"
                                 />
                                 <span className="text-[13px] font-medium text-[#101828]">Release payslips &amp; taxslips to employees</span>
                              </label>

                              {!releaseSlips && (
                                 <div className="px-3.5 py-2.5 rounded-lg bg-[#EEF4FF] border border-[#C7D7FE] flex items-center gap-2 text-[12px] text-[#3538CD]">
                                    <Info size={14} className="shrink-0" />
                                    <span>Payslips &amp; taxslips will not be sent. You can release them later from the payroll history.</span>
                                 </div>
                              )}

                              {/* Preserved Employee Multi-select Table when checkbox is checked */}
                              {releaseSlips && (
                                 <div className="border border-[#EAECF0] rounded-lg overflow-hidden">
                                    <div className="max-h-56 overflow-y-auto">
                                       <table className="w-full text-left text-[12.5px] border-collapse">
                                          <thead className="bg-[#F9FAFB] text-[#475467] font-medium border-b border-[#EAECF0] sticky top-0">
                                             <tr>
                                                <th className="px-3 py-2 w-9">
                                                   <input
                                                      type="checkbox"
                                                      checked={adjustments.length > 0 && releaseEmpIds.length === adjustments.length}
                                                      onChange={toggleReleaseAll}
                                                      disabled={readOnly || isGenerating || payslipsGenerated}
                                                      className="rounded border-[#D0D5DD] text-[#444CE7] w-3.5 h-3.5 cursor-pointer"
                                                   />
                                                </th>
                                                <th className="px-3 py-2">Employee Name</th>
                                                <th className="px-3 py-2">Department</th>
                                                <th className="px-3 py-2 text-right">Net Pay</th>
                                             </tr>
                                          </thead>
                                          <tbody className="divide-y divide-[#EAECF0]">
                                             {adjustments.map(emp => {
                                                const empObj = payrollEmployees.find(e => e.id === emp.id || e.employee_id === emp.employee_id);
                                                const dept = empObj?.department || 'Engineering';
                                                const net = Math.round(getRowNetPay(emp));
                                                const isChecked = releaseEmpIds.includes(emp.id);
                                                return (
                                                   <tr key={emp.id} className={`hover:bg-[#F9FAFB] ${isChecked ? 'bg-[#EEF4FF]/30' : ''}`}>
                                                      <td className="px-3 py-2">
                                                         <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={() => toggleReleaseEmp(emp.id)}
                                                            disabled={readOnly || isGenerating || payslipsGenerated}
                                                            className="rounded border-[#D0D5DD] text-[#444CE7] w-3.5 h-3.5 cursor-pointer"
                                                         />
                                                      </td>
                                                      <td className="px-3 py-2 font-medium text-[#101828]">{emp.name}</td>
                                                      <td className="px-3 py-2 text-[#475467]">{dept}</td>
                                                      <td className="px-3 py-2 text-right font-medium text-[#101828]">₹ {net.toLocaleString('en-IN')}</td>
                                                   </tr>
                                                );
                                             })}
                                          </tbody>
                                       </table>
                                    </div>
                                    <div className="px-3 py-2 bg-[#F9FAFB] border-t border-[#EAECF0] text-[11.5px] text-[#475467] flex justify-between">
                                       <span>{releaseEmpIds.length} of {adjustments.length} employee(s) selected</span>
                                    </div>
                                 </div>
                              )}

                              <div>
                                 {!payslipsGenerated ? (
                                    !isGenerating ? (
                                       <button
                                          onClick={handleMarkAsPaid}
                                          disabled={readOnly || (releaseSlips && releaseEmpIds.length === 0)}
                                          className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                       >
                                          Mark as Paid
                                       </button>
                                    ) : (
                                       <div className="space-y-2">
                                          <div className="flex justify-between text-xs font-medium text-[#475467]">
                                             <span>{releaseSlips ? 'Marking as paid & releasing payslips...' : 'Marking as paid...'}</span>
                                             <span>{generationProgress}%</span>
                                          </div>
                                          <div className="w-full bg-[#EAECF0] rounded-full h-2 overflow-hidden">
                                             <div className="bg-[#444CE7] h-full transition-all duration-200" style={{ width: `${generationProgress}%` }}></div>
                                          </div>
                                       </div>
                                    )
                                 ) : (
                                    <button disabled className="px-5 py-2 rounded-lg text-[13px] font-medium bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6] cursor-not-allowed inline-flex items-center gap-2">
                                       <CheckCircle size={15} /> Marked as Paid
                                    </button>
                                 )}
                              </div>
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
            <div className="flex w-full h-full bg-[#F7F8FA] relative flex-col overflow-hidden">
               {/* Staging Breadcrumb Top Header */}
               <div className="bg-[#F7F8FA] border-b border-[#EAECF0] px-6 py-3 flex items-center justify-between shrink-0 sticky top-0 z-20">
                  <div className="flex items-center gap-2 text-[13px]">
                     <button onClick={onClose} className="text-[#667085] hover:text-[#101828] p-0.5 cursor-pointer" title="Back to Payroll Runs">
                        <Home size={15} />
                     </button>
                     <ChevronRight size={14} className="text-[#98A2B3]" />
                     <button onClick={onClose} className="font-medium text-[#475467] hover:text-[#444CE7] cursor-pointer">Payroll Runs</button>
                     <ChevronRight size={14} className="text-[#98A2B3]" />
                     <span className="font-medium text-[#444CE7]">{currentStep === 1 && !readOnly ? 'Initiate Payroll' : 'Edit Payroll'}</span>
                     {readOnly && <span className="text-[11px] font-medium text-[#475467] bg-[#F2F4F7] px-2 py-0.5 rounded-full ml-1">Read Only</span>}
                  </div>
                  <button onClick={onClose} className="p-1.5 rounded-lg text-[#667085] hover:text-[#101828] hover:bg-white transition-colors cursor-pointer" title="Close">
                     <X size={18} />
                  </button>
               </div>

               <div className="flex flex-1 overflow-hidden">
                  {/* Left Sidebar (Staging Payroll Steps) */}
                  <div className="w-[225px] bg-white border-r border-[#EAECF0] flex flex-col overflow-y-auto shrink-0">
                     <div className="px-5 py-3.5 border-b border-[#EAECF0]">
                        <p className="text-[12.5px] font-medium text-[#475467]">Payroll Steps</p>
                     </div>
                     <div className="relative p-5 space-y-6">
                        <div className="absolute left-[34px] top-9 bottom-9 w-px bg-[#EAECF0]" />

                        {[
                           { id: 1, label: 'Period & Employees' },
                           { id: 2, label: 'Attendance' },
                           { id: 3, label: 'Adjustments' },
                           { id: 4, label: 'Review' },
                           { id: 5, label: 'Finalize' },
                           { id: 6, label: 'Disburse' }
                        ].map((step) => {
                           const isActive = step.id === currentStep;
                           const isCompleted = step.id < currentStep;
                           return (
                              <div
                                 key={step.id}
                                 onClick={() => (isCompleted || !readOnly || readOnly) && setCurrentStep(step.id)}
                                 className="relative flex items-start gap-3 cursor-pointer group"
                              >
                                 <div className={`relative z-10 w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-[12px] font-semibold transition-all ring-4 ring-white ${
                                    isActive || isCompleted
                                       ? 'bg-[#444CE7] text-white'
                                       : 'bg-[#F2F4F7] text-[#98A2B3]'
                                 }`}>
                                    {isCompleted ? <Check size={14} strokeWidth={2.5} /> : step.id}
                                 </div>
                                 <div className="pt-0.5">
                                    <div className={`text-[13px] font-semibold leading-tight ${isActive || isCompleted ? 'text-[#101828]' : 'text-[#98A2B3] group-hover:text-[#475467]'}`}>
                                       {step.label}
                                    </div>
                                    <div className={`text-[11px] mt-0.5 leading-snug ${isActive || isCompleted ? 'text-[#667085]' : 'text-[#98A2B3]'}`}>
                                       {stepDescriptions[step.id]}
                                    </div>
                                 </div>
                              </div>
                           );
                        })}
                     </div>
                  </div>

                  {/* Right Content Area */}
                  <div className="flex-1 flex flex-col min-w-0 bg-[#F7F8FA] overflow-hidden relative">
                     <div className={`flex-1 p-5 ${currentStep === 4 ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'}`}>
                        <div className={`w-full ${currentStep === 4 ? 'flex-1 flex flex-col min-h-0' : ''}`}>
                           {/* Staging Top Banner for Steps 2-6 */}
                           {currentStep >= 2 && currentStep <= 6 && (
                              <div className="mb-4 bg-white border border-[#EAECF0] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-2xs">
                                 <div className="flex items-center gap-2 text-[13px] text-[#344054]">
                                    <PlayCircle size={15} className="text-[#444CE7] shrink-0" />
                                    <span>
                                       Running <span className="text-[#444CE7] font-medium">{payrollType}</span>
                                       {payrollType !== 'On-hold Payroll' && (
                                          <> for <span className="text-[#444CE7] font-medium">{selectedPayrollMonth}</span></>
                                       )}{' '}
                                       · Business units:{' '}
                                       <span className="text-[#444CE7] font-medium">{selectedBUs.length > 0 ? selectedBUs.join(', ') : 'All Business Units'}</span>
                                    </span>
                                 </div>
                                 <div className="flex items-center gap-2 text-[12px]">
                                    <span className="text-[#667085]">Status:</span>
                                    <span className={`px-2.5 py-0.5 rounded-full border font-medium ${currentStep === 6 ? 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]' : 'bg-[#F9FAFB] text-[#344054] border-[#EAECF0]'}`}>
                                       {currentStep === 6 ? 'Locked' : 'Draft'}
                                    </span>
                                 </div>
                              </div>
                           )}

                           {renderStepContent()}
                        </div>
                     </div>

                     {/* Staging Sticky Footer */}
                     <div className="bg-white border-t border-[#EAECF0] px-6 py-3 flex justify-end items-center gap-2.5 shrink-0 sticky bottom-0 z-20">
                        {currentStep > 1 && currentStep < 6 && (
                           <button
                              onClick={handleBack}
                              className="px-4 py-2 text-[#344054] bg-white hover:bg-[#F9FAFB] border border-[#D0D5DD] rounded-lg font-medium text-[13px] transition-colors flex items-center gap-1.5 cursor-pointer"
                           >
                              <ChevronLeft size={15} /> Back
                           </button>
                        )}

                        {currentStep === 5 ? (
                           <div className="flex gap-2.5">
                              {readOnly ? (
                                 <button
                                    onClick={handleNext}
                                    className="px-5 py-2 bg-[#444CE7] text-white rounded-lg font-medium text-[13px] hover:bg-[#3538CD] flex items-center gap-1.5 cursor-pointer"
                                 >
                                    Next <ArrowRight size={15} />
                                 </button>
                              ) : (
                                 <>
                                    {isConfirmed && !readOnly && (
                                       <button
                                          onClick={handleNext}
                                          className="px-4 py-2 bg-[#D92D20] text-white rounded-lg font-medium text-[13px] hover:bg-[#B42318] flex items-center gap-1.5 cursor-pointer"
                                       >
                                          <AlertTriangle size={15} /> Approve &amp; Force Lock
                                       </button>
                                    )}
                                    <button
                                       onClick={handleNext}
                                       disabled={(!isConfirmed && !readOnly) || readOnly}
                                       className="px-5 py-2 bg-[#444CE7] text-white rounded-lg font-medium text-[13px] hover:bg-[#3538CD] flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                       <Lock size={15} /> Approve &amp; Lock Payroll
                                    </button>
                                 </>
                              )}
                           </div>
                        ) : currentStep === 6 ? (
                           <button
                              onClick={onClose}
                              className="px-4 py-2 bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] rounded-lg text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
                           >
                              <Lock size={14} /> Unlock
                           </button>
                        ) : (
                           <div className="relative group">
                              <button
                                 onClick={currentStep === 2 ? () => setShowStep3ConfirmDialog(true) : handleNext}
                                 disabled={(currentStep === 1 && (selectedBUs.length === 0 || (processingMode === 'manual' && !manualImportDone) || isExcludeMode || runEmployees.length === 0)) || fnfNextBlocked}
                                 title={currentStep === 1 && isExcludeMode ? 'Click Exclude or Cancel to finish selecting employees' : undefined}
                                 className="px-5 py-2 bg-[#444CE7] text-white rounded-lg font-medium text-[13px] hover:bg-[#3538CD] flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:bg-[#EAECF0] disabled:text-[#98A2B3] disabled:cursor-not-allowed cursor-pointer"
                              >
                                 {currentStep === 4 ? 'Submit' : 'Next'} <ArrowRight size={15} />
                              </button>
                              {fnfNextBlocked && (
                                 <div className="pointer-events-none absolute bottom-full right-0 mb-2 w-64 rounded-lg bg-[#101828] px-3 py-2 text-[11.5px] font-medium leading-snug text-white shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-50">
                                    {fnfPendingCount} F&amp;F checklist item{fnfPendingCount > 1 ? 's are' : ' is'} pending. Complete all checklist items to continue to Review.
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  </div>
               </div>

            </div>

            {/* Alerts Modal */}
            <PayrollAlertsModal isOpen={isAlertsOpen} onClose={() => setIsAlertsOpen(false)} />

            {/* Mandatory Hold Reason Modal (Staging steps/1186) */}
            {showHoldModal && (
               <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-[#EAECF0]">
                     <div className="px-6 py-4 border-b border-[#EAECF0] flex items-center justify-between">
                        <h3 className="font-semibold text-[#101828] text-[16px]">Reason for Payroll Hold</h3>
                        <button onClick={() => { setShowHoldModal(false); setHoldType(''); setHoldCategory(''); setIsHoldLocked(false); }} className="p-1 text-[#667085] hover:text-[#101828]">
                           <X size={18} />
                        </button>
                     </div>
                     <div className="p-6 space-y-4">
                        <div>
                           <label className="block text-[12.5px] font-medium text-[#344054] mb-1.5">
                              Hold Reason <span className="text-[#F04438]">*</span>
                           </label>
                           <div className="relative">
                              <select
                                 value={holdCategory}
                                 onChange={(e) => setHoldCategory(e.target.value)}
                                 disabled={isHoldLocked}
                                 className="w-full px-3.5 py-2 bg-white border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7] appearance-none pr-9 disabled:bg-[#F9FAFB]"
                              >
                                 <option value="">Select reason...</option>
                                 <option value="Absconding">Absconding</option>
                                 <option value="Disciplinary Action">Disciplinary Action</option>
                                 <option value="Pending Documentation">Pending Documentation</option>
                                 <option value="Exit Process">Exit Process</option>
                                 <option value="Investigation">Investigation</option>
                                 <option value="Legal Dispute">Legal Dispute</option>
                                 <option value="Other">Other</option>
                              </select>
                              <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" />
                           </div>
                        </div>

                        <div>
                           <label className="block text-[12.5px] font-medium text-[#344054] mb-1.5">Remarks</label>
                           <textarea
                              placeholder="Enter any additional details or remarks..."
                              value={holdReason}
                              onChange={(e) => setHoldReason(e.target.value)}
                              className="w-full px-3.5 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7] min-h-[84px] resize-none"
                           />
                        </div>

                        <div className="flex gap-3 pt-1">
                           <button
                              onClick={() => { setShowHoldModal(false); setHoldType(''); setHoldCategory(''); setIsHoldLocked(false); }}
                              className="flex-1 py-2.5 text-[#344054] font-medium text-[13px] hover:bg-[#F9FAFB] rounded-lg transition-colors border border-[#D0D5DD]"
                           >
                              Cancel
                           </button>
                           <button
                              onClick={confirmHold}
                              disabled={!holdCategory}
                              className="flex-1 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg font-medium text-[13px] transition-colors disabled:bg-[#EAECF0] disabled:text-[#98A2B3]"
                           >
                              Confirm
                           </button>
                        </div>
                     </div>
                  </div>
               </div>
            )}

            {/* Excluded Employees Right Drawer (Staging steps/141 & 1061) */}
            {showExcludedDrawer && (() => {
               const excludedRows = payrollEmployees
                  .filter(e => excludedEmpIds.includes(String(e.id)))
                  .filter(e => !excludedSearch.trim() || `${e.first_name} ${e.last_name} ${e.employee_id}`.toLowerCase().includes(excludedSearch.toLowerCase()));
               const allExcludedChecked = excludedRows.length > 0 && excludedRows.every(e => excludedDrawerSelection.includes(String(e.id)));
               return (
               <div className="fixed inset-0 z-[150] flex justify-end">
                  <div className="absolute inset-0 bg-[#101828]/45 backdrop-blur-[1px]" onClick={() => setShowExcludedDrawer(false)} />
                  <div className="relative w-full max-w-3xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                     <div className="px-6 py-4 border-b border-[#EAECF0] flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                           <h2 className="text-[18px] font-semibold text-[#101828]">Excluded Employees</h2>
                           <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[12px] font-medium text-[#3538CD]">{excludedEmpIds.length}</span>
                        </div>
                        <button onClick={() => setShowExcludedDrawer(false)} className="p-1.5 text-[#667085] hover:text-[#101828] rounded-lg hover:bg-[#F9FAFB]">
                           <X size={18} />
                        </button>
                     </div>
                     <div className="px-6 py-3 border-b border-[#EAECF0]">
                        <div className="relative">
                           <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
                           <input
                              type="text"
                              value={excludedSearch}
                              onChange={e => setExcludedSearch(e.target.value)}
                              placeholder="Search employees by name or code..."
                              className="w-full pl-9 pr-4 py-2 border border-[#D0D5DD] rounded-lg text-[13px] focus:outline-none focus:border-[#444CE7]"
                           />
                        </div>
                     </div>
                     <div className="flex-1 overflow-y-auto">
                        <table className="w-full text-left text-[13px]">
                           <thead className="bg-[#F9FAFB] border-b border-[#EAECF0] text-[12px] font-medium text-[#475467] sticky top-0 z-10">
                              <tr>
                                 {currentStep === 1 && !readOnly && (
                                    <th className="px-4 py-3 w-10">
                                       <input
                                          type="checkbox"
                                          checked={allExcludedChecked}
                                          disabled={excludedRows.length === 0}
                                          onChange={e => {
                                             const ids = excludedRows.map(r => String(r.id));
                                             setExcludedDrawerSelection(e.target.checked ? ids : []);
                                          }}
                                          className="w-4 h-4 rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] cursor-pointer"
                                       />
                                    </th>
                                 )}
                                 <th className="px-4 py-3 w-12">No.</th>
                                 <th className="px-4 py-3">Employee Name</th>
                                 <th className="px-4 py-3">Status</th>
                                 <th className="px-4 py-3">Designation</th>
                                 <th className="px-4 py-3">Department</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-[#EAECF0]">
                              {excludedRows.map((e, idx) => {
                                 const empIdStr = String(e.id);
                                 const isChecked = excludedDrawerSelection.includes(empIdStr);
                                 const empStatus = e.employment_status || 'Confirmed';
                                 return (
                                    <tr key={e.id} className="hover:bg-[#F9FAFB]">
                                       {currentStep === 1 && !readOnly && (
                                          <td className="px-4 py-3 w-10">
                                             <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => setExcludedDrawerSelection(prev => prev.includes(empIdStr) ? prev.filter(x => x !== empIdStr) : [...prev, empIdStr])}
                                                className="w-4 h-4 rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7] cursor-pointer"
                                             />
                                          </td>
                                       )}
                                       <td className="px-4 py-3 text-[#475467]">{idx + 1}</td>
                                       <td className="px-4 py-3 font-medium text-[#101828]">
                                          <div className="flex items-center gap-2.5">
                                             <img src={e.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover shrink-0 bg-[#EEF4FF]" />
                                             <div>
                                                <div>{e.first_name} {e.last_name}</div>
                                                <div className="text-[11px] text-[#667085]">{e.employee_id}</div>
                                             </div>
                                          </div>
                                       </td>
                                       <td className="px-4 py-3">
                                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${EMPLOYMENT_STATUS_BADGE[empStatus] || EMPLOYMENT_STATUS_BADGE.Confirmed}`}>
                                             <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                             {empStatus}
                                          </span>
                                       </td>
                                       <td className="px-4 py-3 text-[#475467]">{e.designation || '-'}</td>
                                       <td className="px-4 py-3">
                                          <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3538CD] text-[11px] font-medium">{e.department || '-'}</span>
                                       </td>
                                    </tr>
                                 );
                              })}
                              {excludedRows.length === 0 && (
                                 <tr><td colSpan={6} className="px-6 py-12 text-center text-[#667085]">No excluded employees found.</td></tr>
                              )}
                           </tbody>
                        </table>
                     </div>
                     {currentStep === 1 && !readOnly && (
                        <div className="px-6 py-3.5 border-t border-[#EAECF0] bg-white flex items-center gap-2.5">
                           <button
                              type="button"
                              onClick={() => { setExcludedDrawerSelection([]); setShowExcludedDrawer(false); }}
                              className="px-4 py-2 border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
                           >
                              Cancel
                           </button>
                           <button
                              type="button"
                              disabled={excludedDrawerSelection.length === 0}
                              onClick={() => {
                                 const nextExcluded = excludedEmpIds.filter(id => !excludedDrawerSelection.includes(id));
                                 setExcludedEmpIds(nextExcluded);
                                 if (currentRunId) persistRunSnapshot(currentRunId, { excludedEmpIds: nextExcluded });
                                 setExcludedDrawerSelection([]);
                                 setShowExcludedDrawer(false);
                              }}
                              className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium disabled:bg-[#C7D7FE] disabled:cursor-not-allowed transition-colors cursor-pointer"
                           >
                              Include
                           </button>
                        </div>
                     )}
                  </div>
               </div>
               );
            })()}

            {/* Staging Recalculate Attendance Confirmation Modal (steps/229 & steps/243) */}
            {recalculateConfirmTarget && (
               <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-[#EAECF0]">
                     <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-full bg-[#FFFAEB] text-[#F79009] flex items-center justify-center">
                           <RefreshCw size={18} />
                        </div>
                        <button onClick={() => setRecalculateConfirmTarget(null)} className="text-[#667085] hover:text-[#101828] p-1 cursor-pointer">
                           <X size={18} />
                        </button>
                     </div>
                     <h3 className="text-[16px] font-semibold text-[#101828]">Recalculate Attendance</h3>
                     <p className="text-[13px] text-[#475467] mt-1.5 leading-relaxed">
                        {recalculateConfirmTarget === 'all'
                           ? 'Recalculating will replace current attendance and payable days. Do you want to continue?'
                           : 'Payable days will be replaced with the system-calculated values. Do you want to continue?'}
                     </p>
                     <div className="flex gap-3 mt-6">
                        <button
                           type="button"
                           onClick={() => setRecalculateConfirmTarget(null)}
                           className="flex-1 py-2 border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
                        >
                           Cancel
                        </button>
                        <button
                           type="button"
                           onClick={() => {
                              if (recalculateConfirmTarget === 'all') {
                                 clearPayableDaysOverrides('all');
                              } else {
                                 handleRecalculateAttendance(recalculateConfirmTarget);
                              }
                              setRecalculateConfirmTarget(null);
                           }}
                           className="flex-1 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium cursor-pointer"
                        >
                           Confirm
                        </button>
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
            
            {/* Critical Payroll Issues Panel (Staging steps/1044) */}
            {showCriticalIssuesPanel && (
               <div className="fixed inset-0 z-[150] flex justify-end">
                  <div className="absolute inset-0 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-200" onClick={() => setShowCriticalIssuesPanel(false)}></div>
                  <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                     <div className="px-6 py-4 border-b border-[#EAECF0] flex justify-between items-center bg-white">
                        <h2 className="text-[17px] font-semibold text-[#101828]">Critical Payroll Issues</h2>
                        <button onClick={() => setShowCriticalIssuesPanel(false)} className="p-1.5 hover:bg-[#F9FAFB] rounded-lg text-[#667085] hover:text-[#101828]">
                           <X size={18} />
                        </button>
                     </div>

                     <div className="px-6 py-3 flex items-center justify-between gap-3 border-b border-[#EAECF0]">
                        <p className="text-[12.5px] text-[#475467]">Review and resolve alerts before processing.</p>
                        <button
                           onClick={() => setShowCriticalIssuesPanel(false)}
                           className="px-3 py-1.5 border border-[#D0D5DD] rounded-lg text-[12px] font-medium text-[#344054] hover:bg-[#F9FAFB] inline-flex items-center gap-1.5 shrink-0"
                        >
                           <FileText size={13} /> Export Issues
                        </button>
                     </div>

                     <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F9FAFB]">
                        {[
                           { initials: 'RS', color: 'bg-[#6172F3]', name: 'Rahul Sharma (EMP001)', msg: 'No salary structure assigned to employee.' },
                           { initials: 'PP', color: 'bg-[#F04438]', name: 'Priya Patel (EMP045)', msg: 'Bank account details missing.' },
                        ].map((issue, idx) => (
                           <div key={idx} className="bg-white border border-[#EAECF0] rounded-xl p-4 space-y-3">
                              <div className="flex items-start gap-3">
                                 <div className={`w-8 h-8 rounded-full ${issue.color} text-white text-xs font-semibold flex items-center justify-center shrink-0`}>{issue.initials}</div>
                                 <div>
                                    <p className="text-[13px] font-semibold text-[#101828]">{issue.name}</p>
                                    <p className="text-[12.5px] text-[#475467] mt-0.5">{issue.msg}</p>
                                 </div>
                              </div>
                              <div className="flex justify-end">
                                 <button
                                    onClick={() => setShowCriticalIssuesPanel(false)}
                                    className="px-3.5 py-1.5 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                 >
                                    Update <ExternalLink size={12} />
                                 </button>
                              </div>
                           </div>
                        ))}
                     </div>

                     <div className="px-5 py-3 bg-white border-t border-[#EAECF0] text-[12px] text-[#D92D20] font-medium">
                        2 critical issues must be resolved before proceeding.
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

            {/* Add One Time Variable Component Modal (Staging steps/1218) */}
            {showAddCompModal && addCompTargetId && !readOnly && (
               <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-[#EAECF0]">
                     <div className="px-6 py-4 border-b border-[#EAECF0] flex justify-between items-center bg-white">
                        <h3 className="font-semibold text-[#101828] text-[16px]">Add One Time Variable Component</h3>
                        <button onClick={() => { setShowAddCompModal(false); setAddCompName(''); setAddCompAmount(''); setAddCompType('Earning'); }} className="p-1 text-[#667085] hover:text-[#101828]">
                           <X size={18} />
                        </button>
                     </div>
                     <div className="p-6 space-y-4">
                        <div>
                           <label className="block text-[12.5px] font-medium text-[#344054] mb-2">Component type</label>
                           <div className="flex gap-6">
                              <label className="flex items-center gap-2 cursor-pointer">
                                 <input
                                    type="radio"
                                    name="compType"
                                    checked={addCompType === 'Earning'}
                                    onChange={() => { setAddCompType('Earning'); setAddCompName(''); }}
                                    className="text-[#444CE7] focus:ring-[#444CE7] w-4 h-4 cursor-pointer"
                                 />
                                 <span className="text-[13px] font-medium text-[#101828]">Earning</span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer">
                                 <input
                                    type="radio"
                                    name="compType"
                                    checked={addCompType === 'Deduction'}
                                    onChange={() => { setAddCompType('Deduction'); setAddCompName(''); }}
                                    className="text-[#444CE7] focus:ring-[#444CE7] w-4 h-4 cursor-pointer"
                                 />
                                 <span className="text-[13px] font-medium text-[#101828]">Deduction</span>
                              </label>
                           </div>
                        </div>
                        <div>
                           <label className="block text-[12.5px] font-medium text-[#344054] mb-1.5">Component name <span className="text-[#F04438]">*</span></label>
                           <div className="relative">
                              <select
                                 value={addCompName}
                                 onChange={(e) => setAddCompName(e.target.value)}
                                 className="w-full px-3.5 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7] bg-white appearance-none pr-9"
                              >
                                 <option value="">Select component</option>
                                 {(addCompType === 'Earning' ? EARNING_COMPONENTS : DEDUCTION_COMPONENTS).map(comp => (
                                    <option key={comp} value={comp}>{comp}</option>
                                 ))}
                              </select>
                              <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" />
                           </div>
                        </div>
                        <div>
                           <label className="block text-[12.5px] font-medium text-[#344054] mb-1.5">Amount <span className="text-[#F04438]">*</span></label>
                           <input
                              type="number"
                              value={addCompAmount}
                              onChange={(e) => setAddCompAmount(e.target.value)}
                              className="w-full px-3.5 py-2 border border-[#D0D5DD] rounded-lg text-[13px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/15 focus:border-[#444CE7]"
                              placeholder="Enter amount"
                           />
                        </div>
                        <div className="flex gap-3 pt-1">
                           <button
                              onClick={() => { setShowAddCompModal(false); setAddCompName(''); setAddCompAmount(''); setAddCompType('Earning'); }}
                              className="flex-1 py-2.5 bg-white border border-[#D0D5DD] text-[#344054] rounded-lg text-[13px] font-medium hover:bg-[#F9FAFB]"
                           >
                              Cancel
                           </button>
                           <button
                              onClick={handleAddCustomComponent}
                              disabled={!addCompName.trim() || !addCompAmount}
                              className="flex-1 py-2.5 bg-[#444CE7] text-white rounded-lg text-[13px] font-medium hover:bg-[#3538CD] disabled:bg-[#EAECF0] disabled:text-[#98A2B3]"
                           >
                              Confirm
                           </button>
                        </div>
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
               <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-[#EAECF0]">
                     <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-full bg-[#EEF4FF] text-[#444CE7] flex items-center justify-center">
                           <Info size={20} />
                        </div>
                        <button onClick={() => setShowStep3ConfirmDialog(false)} className="text-[#667085] hover:text-[#101828] p-1">
                           <X size={18} />
                        </button>
                     </div>
                     <h3 className="text-[16px] font-semibold text-[#101828]">Confirm Completion</h3>
                     <p className="text-[13px] text-[#475467] mt-1.5 leading-relaxed">
                        Are you sure you want to continue to next step and mark this step as complete?
                     </p>
                     <div className="flex gap-3 mt-6">
                        <button
                           onClick={() => setShowStep3ConfirmDialog(false)}
                           className="flex-1 py-2 border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB]"
                        >
                           No
                        </button>
                        <button
                           onClick={() => {
                              setCurrentStep(3);
                              if (currentRunId) persistRunSnapshot(currentRunId, { currentStep: 3 });
                              setShowStep3ConfirmDialog(false);
                           }}
                           className="flex-1 py-2 bg-[#444CE7] text-white rounded-lg text-[13px] font-medium hover:bg-[#3538CD]"
                        >
                           Yes
                        </button>
                     </div>
                  </div>
               </div>
            )}
            {showStep4BackConfirmDialog && (
               <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-[#EAECF0]">
                     <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-full bg-[#FEF3F2] text-[#D92D20] flex items-center justify-center">
                           <AlertTriangle size={20} />
                        </div>
                        <button onClick={() => setShowStep4BackConfirmDialog(false)} className="text-[#667085] hover:text-[#101828] p-1">
                           <X size={18} />
                        </button>
                     </div>
                     <h3 className="text-[16px] font-semibold text-[#101828]">Confirm Go Back</h3>
                     <p className="text-[13px] text-[#475467] mt-1.5 leading-relaxed">
                        Going back will require recalculating the payroll, and any adjustments made so far will be removed. Are you sure you want to continue?
                     </p>
                     <div className="flex gap-3 mt-6">
                        <button onClick={() => setShowStep4BackConfirmDialog(false)} className="flex-1 py-2 border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB]">No</button>
                        <button onClick={() => { setCurrentStep(2); setShowStep4BackConfirmDialog(false); }} className="flex-1 py-2 bg-[#D92D20] text-white rounded-lg text-[13px] font-medium hover:bg-[#B42318]">Yes</button>
                     </div>
                  </div>
               </div>
            )}
            {showStep4NextConfirmDialog && (
               <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-[#EAECF0]">
                     <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-full bg-[#EEF4FF] text-[#444CE7] flex items-center justify-center">
                           <Info size={20} />
                        </div>
                        <button onClick={() => setShowStep4NextConfirmDialog(false)} className="text-[#667085] hover:text-[#101828] p-1">
                           <X size={18} />
                        </button>
                     </div>
                     <h3 className="text-[16px] font-semibold text-[#101828]">Confirm Completion</h3>
                     <p className="text-[13px] text-[#475467] mt-1.5 leading-relaxed">
                        Are you sure you want to continue to next step and mark this step as complete?
                     </p>
                     <div className="flex gap-3 mt-6">
                        <button
                           onClick={() => setShowStep4NextConfirmDialog(false)}
                           className="flex-1 py-2 border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB]"
                        >
                           No
                        </button>
                        <button
                           onClick={() => {
                              setCurrentStep(4);
                              if (currentRunId) persistRunSnapshot(currentRunId, { currentStep: 4 });
                              setShowStep4NextConfirmDialog(false);
                           }}
                           className="flex-1 py-2 bg-[#444CE7] text-white rounded-lg text-[13px] font-medium hover:bg-[#3538CD]"
                        >
                           Yes
                        </button>
                     </div>
                  </div>
               </div>
            )}
            {fnfDrawerEmployee && (
               <FnfChecklistDrawer
                  employee={fnfDrawerEmployee}
                  readOnly={readOnly || currentStep >= 4}
                  onSaveItem={(item) => saveFnfChecklistItem(fnfDrawerEmployee, item)}
                  onClose={() => setFnfDrawerEmpId(null)}
               />
            )}
            {showStep5BackConfirmDialog && (
               <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-[#EAECF0]">
                     <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-full bg-[#FEF3F2] text-[#D92D20] flex items-center justify-center">
                           <AlertTriangle size={20} />
                        </div>
                        <button onClick={() => setShowStep5BackConfirmDialog(false)} className="text-[#667085] hover:text-[#101828] p-1">
                           <X size={18} />
                        </button>
                     </div>
                     <h3 className="text-[16px] font-semibold text-[#101828]">Confirm Go Back</h3>
                     <p className="text-[13px] text-[#475467] mt-1.5 leading-relaxed">
                        Going back will require recalculating the payroll, and any adjustments made so far will be removed. Are you sure you want to continue?
                     </p>
                     <div className="flex gap-3 mt-6">
                        <button onClick={() => setShowStep5BackConfirmDialog(false)} className="flex-1 py-2 border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB]">No</button>
                        <button onClick={() => { setCurrentStep(3); setShowStep5BackConfirmDialog(false); }} className="flex-1 py-2 bg-[#D92D20] text-white rounded-lg text-[13px] font-medium hover:bg-[#B42318]">Yes</button>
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
         if (!file) return;
         setStep(2);
         setIsUploading(true);
         setUploadProgress(0);
         parseExcelFile(file);

         let progress = 0;
         const interval = setInterval(() => {
            progress += 20;
            if (progress >= 100) {
               setUploadProgress(100);
               setIsUploading(false);
               clearInterval(interval);
            } else {
               setUploadProgress(progress);
            }
         }, 100);
      }
   };

   const handleBack = () => {
      if (step > 1) {
         setStep(prev => prev - 1);
      }
   };

   return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px] animate-in fade-in duration-150">
         <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[92vh] border border-[#EAECF0] animate-in zoom-in-95 duration-200">
            {/* Header (Staging Import Variable Components - steps/1177) */}
            <div className="px-6 py-4 border-b border-[#EAECF0] flex justify-between items-center bg-white">
               <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#444CE7] text-white flex items-center justify-center shrink-0">
                     <FileText size={16} />
                  </div>
                  <div>
                     <div className="flex items-center gap-2.5">
                        <h3 className="font-semibold text-[#101828] text-[15px]">Import <span className="text-[#444CE7]">Variable Components</span></h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] text-[11px] font-medium text-[#3538CD]">Step {Math.min(step, 2)} of 2</span>
                     </div>
                     <p className="text-[12px] text-[#667085] mt-0.5">Select your import method and upload a spreadsheet to get started.</p>
                  </div>
               </div>
               <button onClick={onClose} className="w-8 h-8 border border-[#D0D5DD] hover:bg-[#F9FAFB] rounded-lg text-[#667085] hover:text-[#101828] flex items-center justify-center transition-colors">
                  <X size={16} />
               </button>
            </div>

            {/* 2-Step Stepper (Staging steps/1177) */}
            <div className="px-16 py-5 bg-white border-b border-[#EAECF0]">
               <div className="flex items-center justify-between max-w-4xl mx-auto relative">
                  <div className="absolute top-3.5 left-12 right-12 h-px bg-[#EAECF0] -z-0"></div>
                  {[
                     { id: 1, label: 'Upload File' },
                     { id: 2, label: 'Import Results' }
                  ].map((s) => {
                     const isActive = step === s.id;
                     const isCompleted = step > s.id;
                     return (
                        <div key={s.id} className="flex flex-col items-center gap-1.5 relative bg-white px-4 z-10">
                           <div className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                              isCompleted ? 'border-[#444CE7] bg-[#444CE7] text-white' :
                              isActive ? 'border-[#444CE7] bg-white ring-2 ring-[#EEF4FF]' :
                              'border-[#D0D5DD] bg-white'
                           }`}>
                              {isCompleted ? (
                                 <Check size={13} strokeWidth={2.5} />
                              ) : isActive ? (
                                 <div className="w-2.5 h-2.5 bg-[#444CE7] rounded-full" />
                              ) : (
                                 <div className="w-2 h-2 bg-[#EAECF0] rounded-full" />
                              )}
                           </div>
                           <span className={`text-[12px] font-medium ${
                              isActive || isCompleted ? 'text-[#3538CD]' : 'text-[#667085]'
                           }`}>
                              {s.label}
                           </span>
                        </div>
                     );
                  })}
               </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col bg-white">
               {step === 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start max-w-4xl mx-auto w-full py-2">
                     {/* Left side: Drag & drop zone */}
                     <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                           e.preventDefault();
                           if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                              setFile(e.dataTransfer.files[0]);
                           }
                        }}
                        className="border border-[#EAECF0] rounded-xl bg-[#F9FAFB]/70 p-8 flex flex-col items-center justify-center text-center min-h-[260px]"
                     >
                        <div className="w-10 h-10 rounded-lg bg-[#EEF4FF] text-[#444CE7] flex items-center justify-center mb-3">
                           <FileText size={18} />
                        </div>
                        <p className="text-[13px] font-semibold text-[#101828]">Drag &amp; drop your file here</p>
                        <p className="text-[12px] text-[#667085] mt-1 mb-4">or click the button below to browse from your computer</p>
                        <button
                           type="button"
                           onClick={handleUploadClick}
                           className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[12.5px] font-medium transition-colors"
                        >
                           Browse Files
                        </button>
                        <input
                           type="file"
                           ref={fileInputRef}
                           onChange={handleFileChange}
                           className="hidden"
                           accept=".xlsx,.xls,.csv"
                        />
                        <p className="text-[11px] font-medium text-[#B42318] mt-3">
                           Max file size: 10 MB. Accepted formats: .xlsx and .xls.
                        </p>
                        {file && (
                           <div className="mt-3 px-3 py-1.5 rounded-lg bg-white border border-[#D0D5DD] text-[12px] text-[#344054] inline-flex items-center gap-1.5">
                              <Check className="text-[#067647]" size={13} strokeWidth={2.5} />
                              <span className="font-medium truncate max-w-[220px]">{file.name}</span>
                           </div>
                        )}
                     </div>

                     {/* Right side: Sample Template + Instructions + Override checkbox */}
                     <div className="space-y-4">
                        <div className="border border-[#EAECF0] rounded-xl p-4 space-y-3 bg-white">
                           <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-[#444CE7] text-white flex items-center justify-center shrink-0">
                                 <FileText size={15} />
                              </div>
                              <div>
                                 <p className="text-[13px] font-semibold text-[#101828]">Sample Template</p>
                                 <p className="text-[11.5px] text-[#667085]">Pre-formatted Excel file</p>
                              </div>
                           </div>
                           <button
                              type="button"
                              onClick={handleDownloadSample}
                              className="w-full py-2 border border-[#D0D5DD] hover:bg-[#F9FAFB] rounded-lg text-[12.5px] font-medium text-[#3538CD] inline-flex items-center justify-center gap-1.5 transition-colors"
                           >
                              <Download size={14} /> Download Template
                           </button>
                        </div>

                        <div className="border border-[#EAECF0] rounded-xl p-4 space-y-2.5 bg-white">
                           <h4 className="font-semibold text-[#101828] text-[13px]">Instructions</h4>
                           <ul className="space-y-2">
                              {[
                                 <>The sample file lists only the employees included in this payroll. Rows for any other employee will be ignored.</>,
                                 <>It has a column for each active earning and deduction variable component effective on or before this payroll month.</>,
                                 <>You can delete the component columns you do not need. Do not rename the remaining column headers.</>,
                                 <>Columns indicated in <span className="text-[#D92D20] font-medium">red color</span> are mandatory fields.</>,
                                 <>If a component already exists for an employee, it will not be imported unless &quot;Override the existing data&quot; is checked.</>
                              ].map((text, i) => (
                                 <li key={i} className="flex gap-2.5 text-[11.5px] text-[#475467] leading-relaxed">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#C7D7FE] mt-1.5 shrink-0" />
                                    <span>{text}</span>
                                 </li>
                              ))}
                           </ul>
                        </div>

                        <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#344054] cursor-pointer select-none pt-1">
                           <input
                              type="checkbox"
                              checked={sendOnboardingEmails}
                              onChange={(e) => setSendOnboardingEmails(e.target.checked)}
                              className="w-4 h-4 rounded border-[#D0D5DD] text-[#444CE7] focus:ring-[#444CE7]"
                           />
                           Override the existing data.
                        </label>
                     </div>
                  </div>
               )}

               {step === 2 && isUploading && (
                  <div className="flex-1 flex flex-col items-center justify-center min-h-[280px]">
                     <div className="w-full max-w-xl space-y-6 animate-in fade-in duration-300">
                        <div className="bg-[#EEF4FF] border border-[#C7D7FE] rounded-xl p-4 flex items-start gap-3.5">
                           <div className="p-1 bg-white rounded-full text-[#444CE7] shrink-0 mt-0.5">
                              <Info size={16} />
                           </div>
                           <div className="text-[13px] text-[#3538CD] leading-relaxed font-medium">
                              Uploading &amp; processing <span className="font-semibold font-mono">{file?.name || 'variable_pay_adjustments.xlsx'}</span>...
                           </div>
                        </div>

                        <div className="space-y-2">
                           <div className="flex justify-between text-xs font-semibold text-[#475467]">
                              <span>Processing spreadsheet</span>
                              <span>{uploadProgress}%</span>
                           </div>
                           <div className="w-full h-2 bg-[#F2F4F7] rounded-full overflow-hidden">
                              <div
                                 className="h-full bg-[#444CE7] rounded-full transition-all duration-150"
                                 style={{ width: `${uploadProgress}%` }}
                              />
                           </div>
                        </div>
                     </div>
                  </div>
               )}

               {step === 2 && !isUploading && (
                  <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full space-y-5 min-h-[280px] animate-in fade-in duration-300">
                     <div className="w-full bg-[#ECFDF3] border border-[#ABEFC6] rounded-xl p-3.5 flex items-center gap-3">
                        <div className="p-1 bg-white rounded-full text-[#067647] shrink-0">
                           <CheckCircle size={16} />
                        </div>
                        <div className="text-[13px] font-semibold text-[#067647]">
                           All records imported successfully!
                        </div>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="border border-[#EAECF0] bg-white rounded-xl p-5 flex items-center gap-4">
                           <div className="w-11 h-11 bg-[#ECFDF3] rounded-full flex items-center justify-center text-[#067647] shrink-0">
                              <Check size={20} strokeWidth={2.5} />
                           </div>
                           <div className="text-[13px] font-semibold text-[#101828]">
                              {parsedData.length > 0 ? parsedData.length : 5} record(s) imported successfully.
                           </div>
                        </div>

                        <div className="border border-[#EAECF0] bg-white rounded-xl p-5 flex items-center gap-4">
                           <div className="w-11 h-11 bg-[#FEF3F2] rounded-full flex items-center justify-center text-[#D92D20] shrink-0">
                              <X size={20} strokeWidth={2.5} />
                           </div>
                           <div className="text-[13px] font-semibold text-[#101828]">
                              0 record(s) failed to import.
                           </div>
                        </div>
                     </div>

                     {parsedData.length > 0 && (
                        <div className="flex-1 flex flex-col space-y-2.5">
                           <h4 className="text-[13px] font-semibold text-[#101828]">Imported Employee Data</h4>
                           <div className="border border-[#EAECF0] bg-white rounded-xl overflow-hidden">
                              <div className="overflow-x-auto overflow-y-auto max-h-[260px]">
                                 <table className="w-full text-left text-xs border-collapse table-auto">
                                    <thead className="bg-[#F9FAFB] text-[11px] font-semibold text-[#475467] sticky top-0 z-10 border-b border-[#EAECF0]">
                                       <tr>
                                          {parsedHeaders.map((header, i) => (
                                             <th key={i} className="px-4 py-2.5 whitespace-nowrap">{header}</th>
                                          ))}
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#EAECF0]">
                                       {parsedData.map((row, i) => (
                                          <tr key={i} className="hover:bg-[#F9FAFB] transition-colors">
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
                                                   <td key={j} className="px-4 py-2.5 text-[#344054] font-medium whitespace-nowrap">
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
               <div className="px-6 py-4 border-t border-[#EAECF0] bg-white flex justify-end gap-3">
                  {step === 1 && (
                     <button
                        onClick={handleNext}
                        disabled={!file}
                        className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] disabled:bg-[#C7D7FE] disabled:cursor-not-allowed text-white rounded-lg font-medium text-[13px] transition-colors"
                     >
                        Import Variable Components
                     </button>
                  )}

                  {step === 2 && (
                     <>
                        <button
                           onClick={handleBack}
                           className="px-4 py-2 border border-[#D0D5DD] bg-white text-[#344054] rounded-lg font-medium text-[13px] hover:bg-[#F9FAFB] transition-colors"
                        >
                           Back
                        </button>
                        <button
                           onClick={() => {
                              if (onImport) {
                                 onImport(parsedData, parsedHeaders);
                              }
                              onClose();
                           }}
                           className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg font-medium text-[13px] transition-colors"
                        >
                           Done
                        </button>
                     </>
                  )}
               </div>
            )}
         </div>
      </div>
   );
};
