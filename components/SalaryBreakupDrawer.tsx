import React, { useState, useEffect } from 'react';
import { X, Info } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

export interface SalaryBreakupComponentRow {
  name: string;
  monthly: number;
  annual: number;
}

export interface SalaryVersionRecord {
  id: string;
  effectiveLabel: string; // e.g., "01 Aug 2026"
  effectiveDate?: string;
  isCurrent?: boolean;
  structureName?: string;
  totalCtc: number;
  earnings: SalaryBreakupComponentRow[];
  employeeDeductions: SalaryBreakupComponentRow[];
  employerContributions: SalaryBreakupComponentRow[];
}

interface SalaryBreakupDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  employee: {
    id: string;
    name?: string;
    first_name?: string;
    last_name?: string;
    eid?: string;
    employee_id?: string;
    ctc?: number | string;
    annual_ctc?: number;
    salary_structure_id?: string | null;
    effective_date?: string | null;
  } | null;
  liveBreakdown?: {
    ctc: number;
    effectiveDate?: string;
    structureName?: string;
    earnings: SalaryBreakupComponentRow[];
    employeeDeductions: SalaryBreakupComponentRow[];
    employerContributions: SalaryBreakupComponentRow[];
  };
}

const formatEffectiveCardDate = (raw?: string | null): string => {
  if (!raw) {
    const now = new Date();
    const mon = now.toLocaleString('en-GB', { month: 'short' });
    return `01 ${mon} ${now.getFullYear()}`;
  }
  const str = String(raw).trim();
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const dd = String(parsed.getDate()).padStart(2, '0');
    const mon = parsed.toLocaleString('en-GB', { month: 'short' });
    return `${dd} ${mon} ${parsed.getFullYear()}`;
  }
  // Handle "August 2026" -> "01 Aug 2026"
  const parts = str.split(/\s+/);
  if (parts.length === 2) {
    return `01 ${parts[0].slice(0, 3)} ${parts[1]}`;
  }
  return str;
};

const formatINR = (val: number) => `₹ ${Math.round(val || 0).toLocaleString('en-IN')}`;

const computeDefaultBreakup = (
  annualCtc: number,
  structureEarnings: any[] = [],
  statutoryFlags: any = {}
): {
  earnings: SalaryBreakupComponentRow[];
  employeeDeductions: SalaryBreakupComponentRow[];
  employerContributions: SalaryBreakupComponentRow[];
} => {
  const earnings: SalaryBreakupComponentRow[] = [];
  const employeeDeductions: SalaryBreakupComponentRow[] = [];
  const employerContributions: SalaryBreakupComponentRow[] = [];

  if (!annualCtc || annualCtc <= 0) {
    return { earnings, employeeDeductions, employerContributions };
  }

  const calcComp = (calc: string, basicVal: number) => {
    if (!calc) return 0;
    if (calc.includes('Balancing Figure')) return 0;
    if (calc.includes('% of CTC')) return Math.round(annualCtc * (parseFloat(calc) / 100));
    if (calc.includes('% of Basic')) return Math.round(basicVal * (parseFloat(calc) / 100));
    if (calc.includes('Fixed ₹') || calc.includes('Flat ₹')) {
      return Math.round(parseFloat(calc.replace(/[^\d.-]/g, '')) * 12);
    }
    return 0;
  };

  let basicAnnual = 0;
  const basicComp = structureEarnings.find((c) => c.name?.toLowerCase().includes('basic'));
  if (basicComp) {
    basicAnnual = calcComp(basicComp.calculation || '', 0);
  } else {
    basicAnnual = Math.round(annualCtc * 0.5);
  }

  if (structureEarnings.length > 0) {
    structureEarnings.forEach((comp) => {
      if (comp.name?.toLowerCase().includes('basic')) {
        earnings.push({ name: comp.name, monthly: Math.round(basicAnnual / 12), annual: basicAnnual });
      } else if (!(comp.calculation || '').includes('Balancing Figure')) {
        const ann = calcComp(comp.calculation || '', basicAnnual);
        earnings.push({ name: comp.name, monthly: Math.round(ann / 12), annual: ann });
      }
    });
  } else {
    const hraAnnual = Math.round(basicAnnual * 0.4);
    earnings.push({ name: 'Basic', monthly: Math.round(basicAnnual / 12), annual: basicAnnual });
    earnings.push({ name: 'HRA', monthly: Math.round(hraAnnual / 12), annual: hraAnnual });
  }

  let totalEmployerContrib = 0;
  if (statutoryFlags?.providentFund) {
    const pfEmpr = Math.min(Math.round(basicAnnual * 0.12), 1800 * 12);
    employerContributions.push({ name: 'Provident Fund', monthly: Math.round(pfEmpr / 12), annual: pfEmpr });
    totalEmployerContrib += pfEmpr;
  }
  if (statutoryFlags?.esi) {
    const monthlyEst = annualCtc / 12;
    const esiEmpr = monthlyEst <= 21000 ? Math.round(annualCtc * 0.0325) : 0;
    employerContributions.push({ name: 'ESI', monthly: Math.round(esiEmpr / 12), annual: esiEmpr });
    totalEmployerContrib += esiEmpr;
  }
  if (statutoryFlags?.gratuity) {
    const grat = Math.round(basicAnnual * 0.0481);
    employerContributions.push({ name: 'Gratuity', monthly: Math.round(grat / 12), annual: grat });
    totalEmployerContrib += grat;
  }

  const assignedEarnings = earnings.reduce((s, e) => s + e.annual, 0);
  const balancing = structureEarnings.find((c) => (c.calculation || '').includes('Balancing Figure'));
  const balAmount = Math.max(0, annualCtc - assignedEarnings - totalEmployerContrib);
  earnings.push({
    name: balancing?.name || 'Special Allowance',
    monthly: Math.round(balAmount / 12),
    annual: balAmount,
  });

  const grossAnnual = earnings.reduce((s, e) => s + e.annual, 0);
  const grossMonthly = grossAnnual / 12;

  if (statutoryFlags?.providentFund) {
    const pfEmp = Math.min(Math.round(basicAnnual * 0.12), 1800 * 12);
    employeeDeductions.push({ name: 'Provident Fund', monthly: Math.round(pfEmp / 12), annual: pfEmp });
  }
  if (statutoryFlags?.esi) {
    const esiEmp = grossMonthly <= 21000 ? Math.round(grossAnnual * 0.0075) : 0;
    employeeDeductions.push({ name: 'ESI', monthly: Math.round(esiEmp / 12), annual: esiEmp });
  }
  if (statutoryFlags?.professionalTax !== false && grossMonthly > 15000) {
    employeeDeductions.push({ name: 'Professional Tax', monthly: 200, annual: 2400 });
  }

  return { earnings, employeeDeductions, employerContributions };
};

const SalaryBreakupDrawer: React.FC<SalaryBreakupDrawerProps> = ({
  isOpen,
  onClose,
  employee,
  liveBreakdown,
}) => {
  const [versions, setVersions] = useState<SalaryVersionRecord[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !employee?.id) return;

    const loadHistory = async () => {
      setIsLoading(true);
      try {
        // 1. Fetch saved version history if available
        const [{ data: historyCfg }, { data: statCfg }, { data: structData }] = await Promise.all([
          supabase
            .from('operational_config')
            .select('config_value')
            .eq('config_key', `emp_salary_history:${employee.id}`)
            .maybeSingle(),
          supabase
            .from('operational_config')
            .select('config_value')
            .eq('config_key', `emp_statutory:${employee.id}`)
            .maybeSingle(),
          employee.salary_structure_id
            ? supabase
                .from('salary_structures')
                .select('name, earnings')
                .eq('id', employee.salary_structure_id)
                .maybeSingle()
            : Promise.resolve({ data: null }),
        ]);

        const currentCtc = liveBreakdown?.ctc ?? Number(employee.ctc || employee.annual_ctc || 0);
        const currentEff = liveBreakdown?.effectiveDate ?? employee.effective_date;
        const calculatedCurrent = liveBreakdown
          ? {
              earnings: liveBreakdown.earnings,
              employeeDeductions: liveBreakdown.employeeDeductions,
              employerContributions: liveBreakdown.employerContributions,
            }
          : computeDefaultBreakup(currentCtc, structData?.earnings || [], statCfg?.config_value || {});

        const currentVersion: SalaryVersionRecord = {
          id: 'current',
          effectiveLabel: formatEffectiveCardDate(currentEff),
          effectiveDate: currentEff || undefined,
          isCurrent: true,
          structureName: liveBreakdown?.structureName || structData?.name || 'Standard Salary Structure',
          totalCtc: currentCtc,
          earnings: calculatedCurrent.earnings,
          employeeDeductions: calculatedCurrent.employeeDeductions,
          employerContributions: calculatedCurrent.employerContributions,
        };

        const storedList: SalaryVersionRecord[] = Array.isArray(historyCfg?.config_value?.versions)
          ? historyCfg.config_value.versions.map((v: any, idx: number) => ({
              id: v.id || `hist-${idx}`,
              effectiveLabel: formatEffectiveCardDate(v.effectiveDate || v.effectiveLabel),
              effectiveDate: v.effectiveDate,
              isCurrent: false,
              structureName: v.structureName,
              totalCtc: Number(v.totalCtc || v.ctc || 0),
              earnings: v.earnings || [],
              employeeDeductions: v.employeeDeductions || [],
              employerContributions: v.employerContributions || [],
            }))
          : [];

        // Deduplicate if first historical entry matches current
        const filteredHist = storedList.filter(
          (v) => !(v.effectiveLabel === currentVersion.effectiveLabel && v.totalCtc === currentVersion.totalCtc)
        );

        const allVersions = [currentVersion, ...filteredHist];
        setVersions(allVersions);
        setSelectedVersionId(currentVersion.id);
      } catch (err) {
        console.error('Error loading salary history versions:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadHistory();
  }, [isOpen, employee?.id]);

  if (!isOpen || !employee) return null;

  const activeVersion = versions.find((v) => v.id === selectedVersionId) || versions[0];

  const totalGrossMonthly = activeVersion
    ? activeVersion.earnings.reduce((s, r) => s + (r.monthly || 0), 0)
    : 0;
  const totalGrossAnnual = activeVersion
    ? activeVersion.earnings.reduce((s, r) => s + (r.annual || 0), 0)
    : 0;

  const totalEmpDedMonthly = activeVersion
    ? activeVersion.employeeDeductions.reduce((s, r) => s + (r.monthly || 0), 0)
    : 0;
  const totalEmpDedAnnual = activeVersion
    ? activeVersion.employeeDeductions.reduce((s, r) => s + (r.annual || 0), 0)
    : 0;

  const totalEmprMonthly = activeVersion
    ? activeVersion.employerContributions.reduce((s, r) => s + (r.monthly || 0), 0)
    : 0;
  const totalEmprAnnual = activeVersion
    ? activeVersion.employerContributions.reduce((s, r) => s + (r.annual || 0), 0)
    : 0;

  const totalCtcAnnual = activeVersion?.totalCtc || totalGrossAnnual + totalEmprAnnual;
  const totalCtcMonthly = Math.round(totalCtcAnnual / 12);

  const netMonthly = Math.max(0, totalGrossMonthly - totalEmpDedMonthly);
  const netAnnual = Math.max(0, totalGrossAnnual - totalEmpDedAnnual);

  return (
    <div
      className="fixed inset-0 z-[110] flex justify-end bg-[#101828]/40 backdrop-blur-[1px] animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[780px] h-full bg-white shadow-2xl border-l border-[#EAECF0] flex flex-col animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAECF0] flex items-center justify-between shrink-0 bg-white">
          <h2 className="text-[18px] font-semibold text-[#101828]">Salary Breakup</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F9FAFB] rounded-lg transition-colors cursor-pointer"
            aria-label="Close Salary Breakup"
          >
            <X size={20} />
          </button>
        </div>

        {/* Split Body */}
        <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden bg-white">
          {/* Left Pane: Breakup Table */}
          <div className="flex-1 overflow-y-auto px-6 py-5 sm:border-r border-[#EAECF0]">
            {isLoading ? (
              <div className="py-20 text-center text-sm text-[#667085]">Loading salary breakup...</div>
            ) : !activeVersion || activeVersion.earnings.length === 0 ? (
              <div className="py-20 text-center text-sm text-[#667085]">
                No salary breakup available for this employee.
              </div>
            ) : (
              <div className="space-y-5">
                {/* Earnings */}
                <table className="w-full text-[13px] border-collapse">
                  <thead>
                    <tr className="border-b border-[#EAECF0] text-[#475467]">
                      <th className="py-2.5 text-left font-medium italic text-[#101828]">Earnings</th>
                      <th className="py-2.5 text-right font-medium w-28">Monthly</th>
                      <th className="py-2.5 text-right font-medium w-32">Annual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {activeVersion.earnings.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 text-[#344054]">{row.name}</td>
                        <td className="py-2.5 text-right text-[#101828] tabular-nums">{formatINR(row.monthly)}</td>
                        <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">{formatINR(row.annual)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-[#EAECF0]">
                      <td className="py-3 font-semibold text-[#101828]">Total Gross</td>
                      <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">{formatINR(totalGrossMonthly)}</td>
                      <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">{formatINR(totalGrossAnnual)}</td>
                    </tr>
                  </tbody>
                </table>

                {/* Deductions (Employee Share) */}
                {activeVersion.employeeDeductions.length > 0 && (
                  <table className="w-full text-[13px] border-collapse">
                    <thead>
                      <tr className="border-t border-b border-[#EAECF0] text-[#475467]">
                        <th className="py-2.5 text-left font-medium italic text-[#101828]">Deductions (Employee Share)</th>
                        <th className="py-2.5 text-right font-medium w-28">Monthly</th>
                        <th className="py-2.5 text-right font-medium w-32">Annual</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F4F7]">
                      {activeVersion.employeeDeductions.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 text-[#344054]">{row.name}</td>
                          <td className="py-2.5 text-right text-[#101828] tabular-nums">{formatINR(row.monthly)}</td>
                          <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">{formatINR(row.annual)}</td>
                        </tr>
                      ))}
                      <tr className="border-t border-[#EAECF0]">
                        <td className="py-3 font-semibold text-[#F04438]">Total Employee Deductions</td>
                        <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">{formatINR(totalEmpDedMonthly)}</td>
                        <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">{formatINR(totalEmpDedAnnual)}</td>
                      </tr>
                    </tbody>
                  </table>
                )}

                {/* Employer Contributions */}
                {activeVersion.employerContributions.length > 0 && (
                  <table className="w-full text-[13px] border-collapse">
                    <thead>
                      <tr className="border-t border-b border-[#EAECF0] text-[#475467]">
                        <th className="py-2.5 text-left font-medium italic text-[#101828]">Employer Contributions</th>
                        <th className="py-2.5 text-right font-medium w-28">Monthly</th>
                        <th className="py-2.5 text-right font-medium w-32">Annual</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F4F7]">
                      {activeVersion.employerContributions.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 text-[#344054]">{row.name}</td>
                          <td className="py-2.5 text-right text-[#101828] tabular-nums">{formatINR(row.monthly)}</td>
                          <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">{formatINR(row.annual)}</td>
                        </tr>
                      ))}
                      <tr className="border-t border-[#EAECF0]">
                        <td className="py-3 font-semibold text-[#F04438]">Total Employer Deductions</td>
                        <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">{formatINR(totalEmprMonthly)}</td>
                        <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">{formatINR(totalEmprAnnual)}</td>
                      </tr>
                    </tbody>
                  </table>
                )}

                {/* Summary Rows */}
                <div className="border-t border-[#EAECF0] pt-1">
                  <table className="w-full text-[13px] border-collapse">
                    <tbody>
                      <tr className="border-b border-[#EAECF0]">
                        <td className="py-3 font-semibold text-[#101828]">Total CTC</td>
                        <td className="py-3 text-right font-semibold text-[#101828] w-28 tabular-nums">{formatINR(totalCtcMonthly)}</td>
                        <td className="py-3 text-right font-semibold text-[#101828] w-32 tabular-nums">{formatINR(totalCtcAnnual)}</td>
                      </tr>
                      <tr>
                        <td className="py-3 font-semibold text-[#17B26A]">Net Pay (Before Tax)</td>
                        <td className="py-3 text-right font-semibold text-[#17B26A] w-28 tabular-nums">{formatINR(netMonthly)}</td>
                        <td className="py-3 text-right font-semibold text-[#17B26A] w-32 tabular-nums">{formatINR(netAnnual)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Info Notice */}
                <div className="rounded-lg border border-[#C7D7FE] bg-[#F5F8FF] px-3.5 py-2.5 flex items-center gap-2 text-[12.5px] font-medium text-[#3538CD]">
                  <Info size={15} className="shrink-0" />
                  <span>Net Pay above does not include taxes or other deductions (if any)</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Pane: Version History */}
          <div className="w-full sm:w-[225px] shrink-0 p-5 overflow-y-auto bg-white">
            <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#101828]">
              <span>Version History</span>
              <span title="Select a version to view its salary breakup">
                <Info size={14} className="text-[#98A2B3]" />
              </span>
            </div>
            <p className="text-[12px] text-[#667085] mt-1 mb-4 leading-snug">
              View previous versions of salary structures
            </p>

            <div className="space-y-2.5">
              {versions.map((ver) => {
                const isSelected = activeVersion?.id === ver.id;
                return (
                  <button
                    key={ver.id}
                    type="button"
                    onClick={() => setSelectedVersionId(ver.id)}
                    className={`w-full text-left px-3.5 py-3 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#8098F9] bg-[#F5F8FF]'
                        : 'border-[#EAECF0] bg-white hover:border-[#D0D5DD]'
                    }`}
                  >
                    <div className="text-[13.5px] font-semibold text-[#101828]">
                      {ver.effectiveLabel}
                    </div>
                    {ver.isCurrent && (
                      <span className="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6]">
                        Current
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalaryBreakupDrawer;
