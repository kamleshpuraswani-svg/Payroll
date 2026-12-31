import React, { useEffect, useState } from 'react';
import {
   AlertTriangle, CheckCircle2, ClipboardCheck, Clock, Lock, RotateCcw, X,
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';

// ---------------------------------------------------------------------------
// F&F Settlement checklist
// Every employee in an F&F run gets the same 5 items. The system works out an amount for each
// (₹0 when the item doesn't apply); HR can edit it and mark each item as complete.
// Only completed items flow into the employee's F&F pay — pending items are skipped.
// ---------------------------------------------------------------------------

export type FnfItemKey = 'tds' | 'gratuity' | 'leave' | 'loans' | 'claims';
export type FnfItemStatus = 'Pending' | 'Completed';

export interface FnfBreakdownLine {
   label: string;
   sub?: string;
   amount: number;
}

export interface FnfChecklistItem {
   key: FnfItemKey;
   label: string;
   /** earning = paid to the employee, deduction = recovered from the employee */
   nature: 'earning' | 'deduction';
   systemAmount: number;
   finalAmount: number;
   /** Leave encashment only */
   systemDays?: number;
   finalDays?: number;
   perDayRate?: number;
   status: FnfItemStatus;
   /** ₹0 items are completed by the system */
   autoCompleted: boolean;
   remarks: string;
   warningAcknowledged: boolean;
   completedAt?: string;
   completedBy?: string;
   breakdown: FnfBreakdownLine[];
   meta: { label: string; value: string }[];
}

/** What HR has changed for one item (stored in Supabase) */
export interface FnfItemOverride {
   finalAmount?: number;
   finalDays?: number;
   status?: FnfItemStatus;
   remarks?: string;
   warningAcknowledged?: boolean;
   completedAt?: string;
   completedBy?: string;
}

export type FnfOverrides = Record<string, Partial<Record<FnfItemKey, FnfItemOverride>>>;

export const FNF_ITEM_ORDER: FnfItemKey[] = ['tds', 'gratuity', 'leave', 'loans', 'claims'];

export const FNF_ITEM_LABELS: Record<FnfItemKey, string> = {
   tds: 'TDS',
   gratuity: 'Gratuity',
   leave: 'Leave Encashment',
   loans: 'Loan & Salary Advance',
   claims: 'Expense & Reimbursement Claims',
};

/** Name of the one-time component Gratuity is added as in the Adjustments / Review steps */
export const FNF_GRATUITY_COMPONENT = 'Gratuity';
const FNF_GRATUITY_SOURCE = 'fnf-gratuity';
const FNF_AUDIT_USER = 'Gurpreetsingh Dhillon (BL-001)';
const GRATUITY_CAP = 2000000;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const formatINR = (n: number) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;

const hashString = (s: string) => {
   let h = 0;
   for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
   return h;
};

const fmtDate = (d: Date) =>
   `${String(d.getDate()).padStart(2, '0')}-${d.toLocaleString('en-US', { month: 'short' })}-${d.getFullYear()}`;

const roundTo = (n: number, step: number) => Math.round(n / step) * step;

const nowLabel = () => {
   const d = new Date();
   return `${fmtDate(d)}, ${d.toLocaleString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}`;
};

/**
 * System-calculated checklist for one employee. Prototype data: values are derived deterministically
 * from the employee id and monthly gross, so they stay the same every time the run is opened.
 */
export const buildSystemChecklist = (row: { id: any; gross: number }, payrollMonth: string): FnfChecklistItem[] => {
   const h = hashString(String(row.id));
   const gross = Number(row.gross) || 0;
   const basic = Math.round(gross * 0.4); // same split as the Adjustments step (Basic = 40% of gross)

   // Last working day falls in the payroll month; joining date is 1–9 years before it
   const [mName, yStr] = (payrollMonth || '').split(' ');
   const mIdx = Math.max(0, MONTHS.indexOf(mName));
   const year = parseInt(yStr, 10) || new Date().getFullYear();
   const lwd = new Date(year, mIdx, 5 + (h % 20));
   const serviceYears = 1 + (h % 9);
   const serviceMonths = (h >> 4) % 12;
   const doj = new Date(lwd.getFullYear() - serviceYears, lwd.getMonth() - serviceMonths, lwd.getDate());
   const totalMonths = serviceYears * 12 + serviceMonths;
   const eligible = totalMonths >= 60;
   const countedYears = serviceYears + (serviceMonths >= 6 ? 1 : 0);
   const gratuityRaw = eligible ? Math.round((15 * basic * countedYears) / 26) : 0;
   const gratuity = Math.min(gratuityRaw, GRATUITY_CAP);

   // Leave encashment
   const leaveDays = [0, 4, 7.5, 12, 18, 9, 0, 15, 6, 21][h % 10];
   const perDayRate = Math.round(basic / 26);
   const leaveAmount = Math.round(leaveDays * perDayRate);

   // Loans & salary advance
   const loanLines: FnfBreakdownLine[] = [];
   if (h % 3 !== 0) {
      const principal = roundTo(gross * 0.6, 1000);
      const interest = Math.round(principal * 0.085 * (((h >> 2) % 6) + 1) / 12);
      loanLines.push({ label: 'Personal Loan', sub: `Principal ${formatINR(principal)} + Interest ${formatINR(interest)} @ 8.5% p.a.`, amount: principal + interest });
   }
   if (h % 4 === 1) {
      const advance = roundTo(gross * 0.25, 500);
      loanLines.push({ label: 'Salary Advance', sub: 'Interest-free', amount: advance });
   }
   const loanTotal = loanLines.reduce((s, l) => s + l.amount, 0);

   // Approved but unsettled claims
   const claimPool = [
      { label: 'Travel - Client Visit', amount: 6850 },
      { label: 'Internet Reimbursement', amount: 1200 },
      { label: 'Client Meeting - Meals', amount: 2340 },
      { label: 'Certification Fee', amount: 9500 },
   ];
   const claimCount = h % 2 === 0 ? 1 + ((h >> 3) % 3) : 0;
   const claimLines: FnfBreakdownLine[] = claimPool.slice(0, claimCount).map((c, i) => ({
      label: c.label,
      sub: `CLM-${String(2400 + (h % 500) + i).padStart(5, '0')} · Approved`,
      amount: c.amount,
   }));
   const claimsTotal = claimLines.reduce((s, l) => s + l.amount, 0);

   // TDS on the final settlement (gross + leave encashment; gratuity is exempt up to the limit)
   const taxableFnf = gross + leaveAmount;
   const tds = gross >= 120000 ? roundTo(taxableFnf * 0.1, 10) : 0;

   const make = (
      key: FnfItemKey, nature: 'earning' | 'deduction', amount: number,
      breakdown: FnfBreakdownLine[], meta: { label: string; value: string }[], extra: Partial<FnfChecklistItem> = {},
   ): FnfChecklistItem => ({
      key,
      label: FNF_ITEM_LABELS[key],
      nature,
      systemAmount: amount,
      finalAmount: amount,
      status: amount === 0 ? 'Completed' : 'Pending',
      autoCompleted: amount === 0,
      remarks: '',
      warningAcknowledged: false,
      breakdown,
      meta,
      ...extra,
   });

   return [
      make('tds', 'deduction', tds, [], [
         { label: 'Taxable F&F income', value: formatINR(taxableFnf) },
         { label: 'Tax regime', value: h % 2 === 0 ? 'New Regime' : 'Old Regime' },
      ]),
      make('gratuity', 'earning', gratuity, [], [
         { label: 'Date of joining', value: fmtDate(doj) },
         { label: 'Last working day', value: fmtDate(lwd) },
         { label: 'Service', value: `${serviceYears} yr ${serviceMonths} mo` },
         { label: 'Last drawn Basic', value: formatINR(basic) },
         { label: 'Eligibility', value: eligible ? `Eligible (${countedYears} years counted)` : 'Not eligible (less than 5 years)' },
         { label: 'Formula', value: '15 / 26 × Basic × years of service' },
      ]),
      make('leave', 'earning', leaveAmount, [], [
         { label: 'Leave balance', value: `${leaveDays} days` },
         { label: 'Per-day rate', value: `${formatINR(perDayRate)} (Basic ÷ 26)` },
      ], { systemDays: leaveDays, finalDays: leaveDays, perDayRate }),
      make('loans', 'deduction', loanTotal, loanLines, []),
      make('claims', 'earning', claimsTotal, claimLines, []),
   ];
};

/** System checklist with HR's saved changes applied */
export const getFnfChecklist = (
   row: { id: any; gross: number }, payrollMonth: string, overrides?: Partial<Record<FnfItemKey, FnfItemOverride>>,
): FnfChecklistItem[] =>
   buildSystemChecklist(row, payrollMonth).map(item => {
      const ov = overrides?.[item.key];
      if (!ov) return item;
      return {
         ...item,
         finalAmount: ov.finalAmount ?? item.finalAmount,
         finalDays: ov.finalDays ?? item.finalDays,
         status: ov.status ?? item.status,
         autoCompleted: ov.status ? false : item.autoCompleted,
         remarks: ov.remarks ?? '',
         warningAcknowledged: !!ov.warningAcknowledged,
         completedAt: ov.completedAt,
         completedBy: ov.completedBy,
      };
   });

export const getPendingItems = (items: FnfChecklistItem[]) => items.filter(i => i.status === 'Pending');

/** Amount that actually goes into F&F pay: completed items only, pending ones are skipped */
export const effectiveAmount = (item?: FnfChecklistItem) => (item && item.status === 'Completed' ? item.finalAmount : 0);

/** Put the checklist amounts into an Adjustments-step row (read-only there for F&F runs) */
export const applyFnfChecklistToRow = (row: any, items: FnfChecklistItem[]) => {
   const byKey = Object.fromEntries(items.map(i => [i.key, i])) as Record<FnfItemKey, FnfChecklistItem>;
   const gratuity = effectiveAmount(byKey.gratuity);
   const otherComponents = (row.customComponents || []).filter((c: any) => c.source !== FNF_GRATUITY_SOURCE);
   return {
      ...row,
      actualTds: effectiveAmount(byKey.tds),
      leaveEncashment: effectiveAmount(byKey.leave),
      loanRecovery: effectiveAmount(byKey.loans),
      salaryAdvanceRecovery: 0, // included in the Loan & Salary Advance item
      expenseReimbursement: effectiveAmount(byKey.claims),
      customComponents: gratuity > 0
         ? [...otherComponents, { name: FNF_GRATUITY_COMPONENT, type: 'Earning', amount: gratuity, source: FNF_GRATUITY_SOURCE }]
         : otherComponents,
      fnfChecklist: items,
   };
};

// ---------------------------------------------------------------------------
// Supabase persistence — table public.fnf_checklist_items
// ---------------------------------------------------------------------------

export const loadFnfOverrides = async (runId: string): Promise<FnfOverrides> => {
   const { data, error } = await supabase.from('fnf_checklist_items').select('*').eq('payroll_run_id', runId);
   if (error) {
      console.error('Error loading F&F checklist:', error);
      return {};
   }
   const out: FnfOverrides = {};
   (data || []).forEach((r: any) => {
      const emp = String(r.employee_id);
      out[emp] = out[emp] || {};
      out[emp][r.item_key as FnfItemKey] = {
         finalAmount: r.final_amount !== null ? Number(r.final_amount) : undefined,
         finalDays: r.final_days !== null ? Number(r.final_days) : undefined,
         status: r.status,
         remarks: r.remarks || '',
         warningAcknowledged: !!r.warning_acknowledged,
         completedAt: r.completed_at || undefined,
         completedBy: r.completed_by || undefined,
      };
   });
   return out;
};

export const saveFnfItem = async (runId: string, employee: { id: any; employee_id?: string; name?: string }, item: FnfChecklistItem) => {
   const { error } = await supabase.from('fnf_checklist_items').upsert({
      payroll_run_id: runId,
      employee_id: String(employee.id),
      employee_code: employee.employee_id || null,
      employee_name: employee.name || null,
      item_key: item.key,
      system_amount: item.systemAmount,
      final_amount: item.finalAmount,
      system_days: item.systemDays ?? null,
      final_days: item.finalDays ?? null,
      per_day_rate: item.perDayRate ?? null,
      status: item.status,
      remarks: item.remarks || null,
      warning_acknowledged: item.warningAcknowledged,
      completed_by: item.completedBy || null,
      completed_at: item.completedAt || null,
      updated_at: new Date().toISOString(),
   }, { onConflict: 'payroll_run_id,employee_id,item_key' });
   if (error) console.error('Error saving F&F checklist item:', error);
};

/** HR's checklist edits for one payroll run, loaded from and saved to Supabase */
export const useFnfOverrides = (runId: string | null, enabled: boolean) => {
   const [overrides, setOverrides] = useState<FnfOverrides>({});
   useEffect(() => {
      if (!enabled || !runId) return;
      let cancelled = false;
      loadFnfOverrides(runId).then(o => { if (!cancelled) setOverrides(o); });
      return () => { cancelled = true; };
   }, [runId, enabled]);

   const saveItem = (employee: { id: any; employee_id?: string; name?: string }, item: FnfChecklistItem) => {
      const empKey = String(employee.id);
      setOverrides(prev => ({
         ...prev,
         [empKey]: {
            ...(prev[empKey] || {}),
            [item.key]: {
               finalAmount: item.finalAmount,
               finalDays: item.finalDays,
               status: item.status,
               remarks: item.remarks,
               warningAcknowledged: item.warningAcknowledged,
               completedAt: item.completedAt,
               completedBy: item.completedBy,
            },
         },
      }));
      if (runId) saveFnfItem(runId, employee, item);
   };

   return { overrides, saveItem };
};

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

const REDUCTION_WARNINGS: Partial<Record<FnfItemKey, { title: string; body: (from: string, to: string) => string; confirm: string }>> = {
   tds: {
      title: 'Reducing TDS amount',
      body: (from, to) => `You're reducing the TDS amount from ${from} to ${to}. As per compliance, the full TDS amount must be recovered in the F&F settlement. Do you still want to continue?`,
      confirm: 'Yes, Continue',
   },
   gratuity: {
      title: 'Reducing gratuity amount',
      body: (from, to) => `You're reducing the gratuity amount from ${from} to ${to}. As per compliance, gratuity shouldn't be overridden. Are you sure you want to continue?`,
      confirm: 'Yes, Override',
   },
   loans: {
      title: 'Overriding outstanding amount',
      body: (from, to) => `You're overriding the outstanding loan & salary advance amount from ${from} to ${to}. It's recommended to recover the full outstanding amount in the F&F settlement. Are you sure you want to override it?`,
      confirm: 'Yes, Override',
   },
   claims: {
      title: 'Overriding outstanding amount',
      body: (from, to) => `You're overriding the outstanding claims amount from ${from} to ${to}. It's recommended to settle the full amount in the F&F settlement. Are you sure you want to override it?`,
      confirm: 'Yes, Override',
   },
};

export const FnfStatusChip: React.FC<{ status: FnfItemStatus; auto?: boolean }> = ({ status, auto }) =>
   status === 'Completed' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6]">
         <CheckCircle2 size={12} /> {auto ? 'No dues' : 'Completed'}
      </span>
   ) : (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">
         <Clock size={12} /> Pending
      </span>
   );

/** Progress pill: "3/5" with a bar */
export const FnfProgress: React.FC<{ items: FnfChecklistItem[]; compact?: boolean }> = ({ items, compact }) => {
   const done = items.filter(i => i.status === 'Completed').length;
   const pct = Math.round((done / Math.max(items.length, 1)) * 100);
   return (
      <div className={`flex items-center gap-2 ${compact ? '' : 'min-w-[120px]'}`}>
         {!compact && (
            <div className="flex-1 h-1.5 rounded-full bg-[#F2F4F7] overflow-hidden">
               <div className={`h-full rounded-full ${done === items.length ? 'bg-[#17B26A]' : 'bg-[#444CE7]'}`} style={{ width: `${pct}%` }} />
            </div>
         )}
         <span className="text-[12px] font-medium text-[#344054] tabular-nums whitespace-nowrap">{done}/{items.length}</span>
      </div>
   );
};

// ---- Option B: checklist button on each Adjustments row ----

export const FnfChecklistButton: React.FC<{ items: FnfChecklistItem[]; onClick: () => void }> = ({ items, onClick }) => {
   const pending = getPendingItems(items).length;
   return (
      <button
         type="button"
         onClick={onClick}
         className={`relative p-1.5 rounded-lg transition-all ${pending > 0 ? 'text-[#B54708] bg-[#FFFAEB] hover:bg-[#FEF0C7]' : 'text-[#067647] bg-[#ECFDF3] hover:bg-[#DCFAE6]'}`}
         title={pending > 0 ? `F&F Checklist: ${pending} item${pending > 1 ? 's' : ''} pending` : 'F&F Checklist: all items completed'}
      >
         <ClipboardCheck size={18} />
         {pending > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#F79009] text-white text-[10px] font-semibold flex items-center justify-center">
               {pending}
            </span>
         )}
      </button>
   );
};

/** Small "Pending" note under an Adjustments cell whose checklist item isn't completed yet */
export const FnfCellNote: React.FC<{ row: any; itemKey: FnfItemKey }> = ({ row, itemKey }) => {
   const item: FnfChecklistItem | undefined = (row.fnfChecklist || []).find((i: FnfChecklistItem) => i.key === itemKey);
   if (!item || item.status !== 'Pending') return null;
   return (
      <div
         className="text-[10.5px] font-medium text-[#B54708] mt-0.5 whitespace-nowrap"
         title={`${item.label} is pending in the F&F checklist. ${formatINR(item.finalAmount)} will be skipped unless it's completed.`}
      >
         Pending · {formatINR(item.finalAmount)}
      </div>
   );
};

// ---- Employee row used by the side panel and the pending warning ----

export interface FnfEmployeeRow {
   id: any;
   employee_id: string;
   name: string;
   department?: string;
   designation?: string;
   items: FnfChecklistItem[];
}

// ---- Checklist side panel (opened from the Adjustments step) ----

interface Draft { amount: string; days: string; remarks: string }

const toDraft = (i: FnfChecklistItem): Draft => ({
   amount: String(i.finalAmount),
   days: i.finalDays !== undefined ? String(i.finalDays) : '',
   remarks: i.remarks || '',
});

const FnfItemCard: React.FC<{
   item: FnfChecklistItem;
   readOnly: boolean;
   onCommit: (next: FnfChecklistItem) => void;
}> = ({ item, readOnly, onCommit }) => {
   const [draft, setDraft] = useState<Draft>(toDraft(item));
   const [error, setError] = useState('');
   const [warning, setWarning] = useState<{ complete: boolean } | null>(null);

   // keep in sync when the saved item changes (e.g. loaded from Supabase)
   useEffect(() => { setDraft(toDraft(item)); setError(''); }, [item.finalAmount, item.finalDays, item.remarks, item.status]);

   const locked = readOnly || item.status === 'Completed';
   const amountNum = Number(draft.amount);
   const dirty = draft.amount !== String(item.finalAmount) || draft.remarks !== (item.remarks || '') ||
      (item.key === 'leave' && draft.days !== String(item.finalDays ?? ''));
   const belowSystem = draft.amount.trim() !== '' && !Number.isNaN(amountNum) && amountNum < item.systemAmount;
   const edited = !Number.isNaN(amountNum) && amountNum !== item.systemAmount;

   const onDaysChange = (v: string) => {
      if (v !== '' && !/^\d*\.?\d{0,1}$/.test(v)) return;
      const days = Number(v);
      setDraft(d => ({ ...d, days: v, amount: v === '' ? d.amount : String(Math.round(days * (item.perDayRate || 0))) }));
   };
   const onAmountChange = (v: string) => {
      if (v !== '' && !/^\d+$/.test(v)) return;
      setDraft(d => ({ ...d, amount: v })); // days stay as they are
   };

   const commit = (complete: boolean, acknowledged: boolean) => {
      const next: FnfChecklistItem = {
         ...item,
         finalAmount: amountNum,
         finalDays: item.key === 'leave' ? Number(draft.days || 0) : item.finalDays,
         remarks: draft.remarks.trim(),
         warningAcknowledged: belowSystem ? (acknowledged || item.warningAcknowledged) : false,
         status: complete ? 'Completed' : item.status,
         autoCompleted: false,
         completedAt: complete ? nowLabel() : item.completedAt,
         completedBy: complete ? FNF_AUDIT_USER : item.completedBy,
      };
      onCommit(next);
      setWarning(null);
   };

   const attempt = (complete: boolean) => {
      if (draft.amount.trim() === '' || Number.isNaN(amountNum) || amountNum < 0) { setError('Enter a valid amount.'); return; }
      if (item.key === 'leave' && (draft.days.trim() === '' || Number(draft.days) < 0)) { setError('Enter the number of days.'); return; }
      if (belowSystem && !draft.remarks.trim()) { setError('Remarks are required when the amount is less than the system amount.'); return; }
      setError('');
      if (belowSystem && REDUCTION_WARNINGS[item.key]) { setWarning({ complete }); return; }
      commit(complete, false);
   };

   const reopen = () => onCommit({ ...item, status: 'Pending', autoCompleted: false, completedAt: undefined, completedBy: undefined });

   const resetToSystem = () => setDraft(d => ({
      ...d,
      amount: String(item.systemAmount),
      days: item.systemDays !== undefined ? String(item.systemDays) : d.days,
   }));

   const warn = REDUCTION_WARNINGS[item.key];
   const inputCls = 'w-full px-3 py-2 border rounded-lg text-[13px] text-[#101828] focus:outline-none focus:border-[#444CE7] disabled:bg-[#F9FAFB] disabled:text-[#475467]';

   return (
      <div className={`rounded-xl border bg-white ${item.status === 'Completed' ? 'border-[#EAECF0]' : 'border-[#FEDF89]'}`}>
         <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#EAECF0]">
            <div className="flex items-center gap-2 min-w-0">
               <span className="text-[14px] font-semibold text-[#101828]">{item.label}</span>
               <span className={`text-[11px] px-1.5 py-0.5 rounded ${item.nature === 'earning' ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#FEF3F2] text-[#B42318]'}`}>
                  {item.nature === 'earning' ? 'Payable' : 'Recoverable'}
               </span>
               {item.finalAmount !== item.systemAmount && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#F4F3FF] text-[#5925DC] border border-[#D9D6FE]">Edited</span>
               )}
            </div>
            <FnfStatusChip status={item.status} auto={item.autoCompleted} />
         </div>

         <div className="px-4 py-4 space-y-4">
            {item.meta.length > 0 && (
               <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                  {item.meta.map(m => (
                     <div key={m.label} className="min-w-0">
                        <div className="text-[11.5px] text-[#667085]">{m.label}</div>
                        <div className="text-[12.5px] font-medium text-[#344054] break-words">{m.value}</div>
                     </div>
                  ))}
               </div>
            )}

            {item.breakdown.length > 0 && (
               <div className="rounded-lg border border-[#EAECF0] divide-y divide-[#EAECF0]">
                  {item.breakdown.map(b => (
                     <div key={b.label} className="flex items-center justify-between gap-3 px-3 py-2">
                        <div className="min-w-0">
                           <div className="text-[12.5px] font-medium text-[#344054]">{b.label}</div>
                           {b.sub && <div className="text-[11.5px] text-[#667085]">{b.sub}</div>}
                        </div>
                        <div className="text-[12.5px] font-medium text-[#101828] tabular-nums">{formatINR(b.amount)}</div>
                     </div>
                  ))}
               </div>
            )}
            {item.systemAmount === 0 && item.breakdown.length === 0 && item.key !== 'gratuity' && item.key !== 'leave' && item.key !== 'tds' && (
               <p className="text-[12px] text-[#667085]">
                  {item.key === 'loans' ? 'No active loan or salary advance for this employee.' : 'No approved, unsettled claims for this employee.'}
               </p>
            )}

            <div className={`grid gap-3 ${item.key === 'leave' ? 'grid-cols-3' : 'grid-cols-2'}`}>
               <div>
                  <label className="block text-[12px] font-medium text-[#344054] mb-1">System Amount</label>
                  <div className="px-3 py-2 rounded-lg bg-[#F9FAFB] border border-[#EAECF0] text-[13px] text-[#475467] tabular-nums flex items-center gap-1.5">
                     <Lock size={12} className="text-[#98A2B3]" /> {formatINR(item.systemAmount)}
                     {item.key === 'leave' && <span className="text-[#98A2B3]">· {item.systemDays} days</span>}
                  </div>
               </div>
               {item.key === 'leave' && (
                  <div>
                     <label className="block text-[12px] font-medium text-[#344054] mb-1">No. of Days</label>
                     <input
                        value={draft.days}
                        onChange={e => onDaysChange(e.target.value)}
                        disabled={locked}
                        inputMode="decimal"
                        className={`${inputCls} border-[#D0D5DD]`}
                     />
                  </div>
               )}
               <div>
                  <label className="block text-[12px] font-medium text-[#344054] mb-1">Final Amount (₹)</label>
                  <input
                     value={draft.amount}
                     onChange={e => onAmountChange(e.target.value)}
                     disabled={locked}
                     inputMode="numeric"
                     className={`${inputCls} ${belowSystem ? 'border-[#FDB022]' : 'border-[#D0D5DD]'}`}
                  />
               </div>
            </div>
            {item.key === 'leave' && !locked && (
               <p className="text-[11.5px] text-[#667085] -mt-2">Changing the days recalculates the amount. Changing the amount doesn't change the days.</p>
            )}

            {(!locked || item.remarks) && (
               <div>
                  <label className="block text-[12px] font-medium text-[#344054] mb-1">
                     Remarks {belowSystem && <span className="text-[#D92D20]">*</span>}
                  </label>
                  <textarea
                     value={draft.remarks}
                     onChange={e => setDraft(d => ({ ...d, remarks: e.target.value }))}
                     disabled={locked}
                     rows={2}
                     maxLength={300}
                     placeholder={belowSystem ? 'Reason for reducing the amount' : 'Optional'}
                     className={`${inputCls} border-[#D0D5DD] resize-none`}
                  />
               </div>
            )}

            {error && <p className="text-[12px] text-[#D92D20]">{error}</p>}

            {item.status === 'Completed' && item.completedAt && (
               <p className="text-[11.5px] text-[#667085]">Completed by {item.completedBy?.replace(/\s*\([^)]*\)/, '')} on {item.completedAt}</p>
            )}
         </div>

         {!readOnly && (
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-[#EAECF0] bg-[#FCFCFD] rounded-b-xl">
               {item.status === 'Completed' ? (
                  <>
                     <span className="text-[12px] text-[#667085]">Included in F&amp;F: <span className="font-medium text-[#101828]">{formatINR(item.finalAmount)}</span></span>
                     <button type="button" onClick={reopen} className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D0D5DD] rounded-lg text-[12.5px] font-medium text-[#344054] hover:bg-[#F9FAFB]">
                        <RotateCcw size={13} /> Reopen
                     </button>
                  </>
               ) : (
                  <>
                     <button
                        type="button"
                        onClick={resetToSystem}
                        disabled={!edited}
                        className="text-[12.5px] font-medium text-[#444CE7] hover:text-[#3538CD] disabled:text-[#98A2B3] disabled:cursor-not-allowed"
                     >
                        Reset to system value
                     </button>
                     <div className="flex items-center gap-2">
                        <button
                           type="button"
                           onClick={() => attempt(false)}
                           disabled={!dirty}
                           className="px-3 py-1.5 border border-[#D0D5DD] rounded-lg text-[12.5px] font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                           Save
                        </button>
                        <button
                           type="button"
                           onClick={() => attempt(true)}
                           className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#444CE7] text-white rounded-lg text-[12.5px] font-medium hover:bg-[#3538CD]"
                        >
                           <CheckCircle2 size={14} /> Mark as Complete
                        </button>
                     </div>
                  </>
               )}
            </div>
         )}

         {warning && warn && (
            <div className="fixed inset-0 z-[420] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px]">
               <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-[#EAECF0]">
                  <div className="flex items-start justify-between mb-3">
                     <div className="w-10 h-10 rounded-full bg-[#FFFAEB] text-[#DC6803] flex items-center justify-center">
                        <AlertTriangle size={20} />
                     </div>
                     <button type="button" onClick={() => setWarning(null)} className="text-[#667085] hover:text-[#101828] p-1"><X size={18} /></button>
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#101828]">{warn.title}</h3>
                  <p className="text-[13px] text-[#475467] mt-1.5 leading-relaxed">{warn.body(formatINR(item.systemAmount), formatINR(amountNum))}</p>
                  <div className="flex gap-3 mt-6">
                     <button type="button" onClick={() => setWarning(null)} className="flex-1 py-2 border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB]">Cancel</button>
                     <button type="button" onClick={() => commit(warning.complete, true)} className="flex-1 py-2 bg-[#DC6803] text-white rounded-lg text-[13px] font-medium hover:bg-[#B54708]">{warn.confirm}</button>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
};

export const FnfChecklistDrawer: React.FC<{
   employee: FnfEmployeeRow;
   readOnly?: boolean;
   onSaveItem: (item: FnfChecklistItem) => void;
   onClose: () => void;
}> = ({ employee, readOnly = false, onSaveItem, onClose }) => {
   const pending = getPendingItems(employee.items).length;
   const earnings = employee.items.filter(i => i.nature === 'earning').reduce((s, i) => s + effectiveAmount(i), 0);
   const deductions = employee.items.filter(i => i.nature === 'deduction').reduce((s, i) => s + effectiveAmount(i), 0);

   return (
      <div className="fixed inset-0 z-[400] bg-[#101828]/35 backdrop-blur-[1px] flex justify-end" onClick={onClose}>
         <div className="w-full max-w-2xl bg-[#F9FAFB] h-full shadow-2xl border-l border-[#EAECF0] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 bg-white border-b border-[#EAECF0] flex items-start justify-between gap-3 shrink-0">
               <div className="min-w-0">
                  <div className="flex items-center gap-2">
                     <ClipboardCheck size={18} className="text-[#444CE7]" />
                     <h3 className="text-[16px] font-semibold text-[#101828] truncate">F&amp;F Checklist — {employee.name}</h3>
                  </div>
                  <p className="text-[12.5px] text-[#667085] mt-0.5">
                     {employee.employee_id}{employee.designation ? ` · ${employee.designation}` : ''}{employee.department ? ` · ${employee.department}` : ''}
                  </p>
               </div>
               <button type="button" onClick={onClose} className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] rounded-lg" aria-label="Close checklist">
                  <X size={18} />
               </button>
            </div>

            <div className="px-6 py-3 bg-white border-b border-[#EAECF0] grid grid-cols-4 gap-3 shrink-0">
               <div>
                  <div className="text-[11.5px] text-[#667085]">Progress</div>
                  <div className="mt-1"><FnfProgress items={employee.items} /></div>
               </div>
               <div>
                  <div className="text-[11.5px] text-[#667085]">Payable</div>
                  <div className="text-[14px] font-semibold text-[#067647] tabular-nums">{formatINR(earnings)}</div>
               </div>
               <div>
                  <div className="text-[11.5px] text-[#667085]">Recoverable</div>
                  <div className="text-[14px] font-semibold text-[#B42318] tabular-nums">{formatINR(deductions)}</div>
               </div>
               <div>
                  <div className="text-[11.5px] text-[#667085]">Net impact</div>
                  <div className={`text-[14px] font-semibold tabular-nums ${earnings - deductions >= 0 ? 'text-[#067647]' : 'text-[#B42318]'}`}>
                     {earnings - deductions >= 0 ? '+' : '−'}{formatINR(Math.abs(earnings - deductions))}
                  </div>
               </div>
            </div>

            {pending > 0 && (
               <div className="mx-6 mt-4 flex items-start gap-2 rounded-lg border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2 text-[12.5px] text-[#B54708]">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{pending} item{pending > 1 ? 's are' : ' is'} pending. Payable and recoverable totals include completed items only.</span>
               </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
               {employee.items.map(item => (
                  <FnfItemCard key={item.key} item={item} readOnly={readOnly} onCommit={onSaveItem} />
               ))}
            </div>
         </div>
      </div>
   );
};

// ---- Warning when moving on with pending items ----

export const FnfPendingWarningModal: React.FC<{
   employees: FnfEmployeeRow[];
   onCancel: () => void;
   onContinue: () => void;
}> = ({ employees, onCancel, onContinue }) => {
   const withPending = employees
      .map(e => ({ e, pending: getPendingItems(e.items) }))
      .filter(x => x.pending.length > 0);
   const itemCount = withPending.reduce((s, x) => s + x.pending.length, 0);
   const tdsPending = withPending.filter(x => x.pending.some(p => p.key === 'tds')).length;

   return (
      <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-[#101828]/45 backdrop-blur-[1px]">
         <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-[#EAECF0] flex flex-col max-h-[85vh]">
            <div className="p-6 pb-0">
               <div className="flex items-start justify-between mb-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-[#FEF3F2] text-[#D92D20]`}>
                     <AlertTriangle size={20} />
                  </div>
                  <button type="button" onClick={onCancel} className="text-[#667085] hover:text-[#101828] p-1"><X size={18} /></button>
               </div>
               <h3 className="text-[16px] font-semibold text-[#101828]">Pending F&amp;F checklist items</h3>
               <p className="text-[13px] text-[#475467] mt-1.5 leading-relaxed">
                  {itemCount} checklist item{itemCount > 1 ? 's are' : ' is'} pending for {withPending.length} employee{withPending.length > 1 ? 's' : ''}.{' '}
                  If you continue, these pending items will be skipped: their amounts won&apos;t be paid to or recovered from the employee. This can&apos;t be reverted later.
               </p>
               {tdsPending > 0 && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-[12.5px] text-[#B42318]">
                     <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                     <span>TDS is pending for {tdsPending} employee{tdsPending > 1 ? 's' : ''}. Skipping TDS in F&amp;F may lead to non-compliance.</span>
                  </div>
               )}
            </div>
            <div className="px-6 mt-4 overflow-y-auto">
               <div className="rounded-lg border border-[#EAECF0] divide-y divide-[#EAECF0]">
                  {withPending.map(({ e, pending }) => (
                     <div key={e.id} className="px-3 py-2">
                        <div className="text-[12.5px] font-medium text-[#101828]">{e.name} <span className="text-[#98A2B3] font-normal">· {e.employee_id}</span></div>
                        <div className="text-[12px] text-[#667085]">
                           {pending.map(p => `${p.label} (${p.nature === 'earning' ? '+' : '−'}${formatINR(p.finalAmount)})`).join(', ')}
                        </div>
                     </div>
                  ))}
               </div>
            </div>
            <div className="flex gap-3 p-6">
               <button type="button" onClick={onCancel} className="flex-1 py-2 border border-[#D0D5DD] rounded-lg text-[13px] font-medium text-[#344054] hover:bg-[#F9FAFB]">
                  Go Back &amp; Review
               </button>
               <button
                  type="button"
                  onClick={onContinue}
                  className={`flex-1 py-2 text-white rounded-lg text-[13px] font-medium bg-[#D92D20] hover:bg-[#B42318]`}
               >
                  Skip Pending &amp; Continue
               </button>
            </div>
         </div>
      </div>
   );
};
