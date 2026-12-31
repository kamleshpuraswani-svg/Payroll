import { supabase } from '../services/supabaseClient';

export type StatutorySectionKey = 'pt' | 'esi' | 'gratuity' | 'lwf' | 'nps' | 'pf' | 'tds';

export interface AuditFieldItem {
    label: string;
    value: string;
}

export interface AuditVersionEntry {
    id: string;
    version: number;
    effectiveFrom: string;
    updatedBy: string;
    updatedAt: string;
    updatedAtLabel: string;
    changeSummary: string;
    fields: AuditFieldItem[];
}

export type AuditHistoryMap = Partial<Record<StatutorySectionKey, AuditVersionEntry[]>>;

export const DEFAULT_AUDIT_USER = 'Gurpreetsingh Dhillon (BL-001)';
export const DEFAULT_AUDIT_TIME = '04-Dec-2026, 05:09 PM';
export const DEFAULT_EFFECTIVE_FROM = '2023-01-01';

export const formatAuditTimestamp = (iso?: string | null): string => {
    if (!iso) return DEFAULT_AUDIT_TIME;
    try {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return DEFAULT_AUDIT_TIME;
        const day = String(d.getDate()).padStart(2, '0');
        const month = d.toLocaleString('en-US', { month: 'short' });
        const year = d.getFullYear();
        const time = d.toLocaleString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        return `${day}-${month}-${year}, ${time}`;
    } catch {
        return DEFAULT_AUDIT_TIME;
    }
};

export const formatDisplayDate = (dateStr?: string | null): string => {
    if (!dateStr) return 'Not specified';
    const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return String(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = parseInt(match[2], 10) - 1;
    const monthName = months[mIdx] || match[2];
    return `${match[3]} ${monthName} ${match[1]}`;
};

const yesNo = (val?: boolean): string => (val ? 'Yes' : 'No');
const listText = (val?: any, fallback = 'None'): string => {
    if (Array.isArray(val)) return val.length > 0 ? val.join(', ') : fallback;
    if (typeof val === 'string' && val.trim()) return val;
    return fallback;
};
const strVal = (val?: any, fallback = 'Not configured'): string => {
    if (val === undefined || val === null || String(val).trim() === '') return fallback;
    return String(val);
};

export function buildPtFields(c: Record<string, any>): AuditFieldItem[] {
    return [
        { label: 'PT Enabled', value: yesNo(c.enablePt ?? true) },
        { label: 'Effective From', value: formatDisplayDate(c.ptEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM) },
        { label: 'State', value: strVal(c.ptState, 'Karnataka') },
        { label: 'PT Number / Registration ID', value: strVal(c.ptNumber, 'Not set') },
        { label: 'Monthly Contribution', value: `₹ ${strVal(c.ptMonthlyContribution, '0')}` },
        { label: 'Exemption Limit', value: `₹ ${strVal(c.ptExemptionLimit, '0')}` },
        { label: 'Process PT on Arrear', value: yesNo(c.ptProcessArrear) },
        { label: 'Exemption for Physically Challenged', value: yesNo(c.ptExemptionDisabled ?? true) },
        { label: 'Exemption for Senior Citizen', value: yesNo(c.ptExemptionSenior) },
    ];
}

export function buildEsiFields(c: Record<string, any>): AuditFieldItem[] {
    return [
        { label: 'ESI Enabled', value: yesNo(c.enableEsi ?? true) },
        { label: 'Effective From', value: formatDisplayDate(c.esiEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM) },
        { label: 'ESIC Employer Code / Insurance Number', value: strVal(c.esiNumber, '00-00-000000-000-0000') },
        { label: 'Date of Coverage / Applicability Date', value: formatDisplayDate(c.esiCoverageDate ?? '2023-01-12') },
        { label: 'Monthly Gross Salary Eligible for ESI', value: `₹ ${strVal(c.esiMaxMonthlySalary, '21,000')}` },
        { label: 'Employee Contribution Rate', value: strVal(c.esiEmpRate, '0.75%') },
        { label: 'Employer Contribution Rate', value: strVal(c.esiEmprRate, '3.25%') },
        { label: 'Include Employer Contribution in CTC', value: yesNo(c.includeEmprContriEsi ?? true) },
        { label: 'ESI Wage Components', value: listText(c.esiMappedComponents) },
        { label: 'Allow Employee Level Override', value: yesNo(c.allowEsiOverride) },
        { label: 'Round Off Mode', value: strVal(c.esiRoundOff, 'floor') },
        { label: 'Negative Arrear Impact', value: yesNo(c.esiNegativeArrearImpact) },
        { label: 'Provision Employer ESI in CTC', value: yesNo(c.esiProvisionInCtc ?? true) },
        { label: 'Process ESI on Overtime', value: yesNo(c.esiProcessOvertime ?? true) },
        { label: 'Process ESI on Arrear', value: yesNo(c.esiProcessArrear ?? true) },
    ];
}

export function buildGratuityFields(c: Record<string, any>): AuditFieldItem[] {
    const years = c.gratuityTenureYears ?? (c.minServicePeriod === 'standard' ? '5' : (c.customServiceYears || '5'));
    const months = c.gratuityTenureMonths ?? '0';
    return [
        { label: 'Gratuity Enabled', value: yesNo(c.enableGratuity ?? true) },
        { label: 'Effective From', value: formatDisplayDate(c.gratuityEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM) },
        { label: 'Include in CTC', value: yesNo(c.includeInCtcGratuity ?? true) },
        { label: 'Include Gratuity in Processed CTC', value: yesNo(c.includeGratuityInProcessedCtc) },
        { label: 'Include Gratuity in Payslip', value: yesNo(c.includeGratuityInPayslip) },
        { label: 'Calculate on Pro-Rata Basis', value: yesNo(c.gratuityCalculateProRata) },
        { label: 'Applicability Mode', value: strVal(c.gratuityMode, 'all') },
        { label: 'Provision Rate (%)', value: `${strVal(c.gratuityProvisionRate, '4.81')}%` },
        { label: 'Minimum Service Tenure', value: `${years} Year(s) ${months} Month(s)` },
        { label: 'Tax-Free / Max Limit', value: `₹ ${strVal(c.gratuityTaxFreeLimit ?? c.customMaxGratuityAmount, '20,00,000')}` },
        { label: 'Calculation Components', value: listText(c.gratuityCalculationComponents, 'Basic Salary, Dearness Allowance (DA)') },
        { label: 'Employee Eligibility', value: listText(c.gratuityEmployeeEligibility, 'Probation, Confirmed, Notice Period') },
        { label: 'Round Off Mode', value: strVal(c.gratuityRoundOff, 'ceiling') },
        { label: 'Proration for Incomplete Year', value: yesNo(c.gratuityProrationIncompleteYear ?? true) },
        { label: 'Waive Min Service on Death / Disablement', value: yesNo(c.gratuityWaiveMinServiceDeathDisablement ?? true) },
        { label: 'Payment Reminder', value: yesNo(c.gratuityPaymentReminder ?? true) },
    ];
}

export function buildLwfFields(c: Record<string, any>): AuditFieldItem[] {
    return [
        { label: 'LWF Enabled', value: yesNo(c.enableLwf ?? true) },
        { label: 'Effective From', value: formatDisplayDate(c.lwfEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM) },
        { label: 'State', value: strVal(c.lwfState, 'Karnataka') },
        { label: 'Establishment ID', value: strVal(c.lwfEstablishmentId, 'Not set') },
        { label: 'Registration Date', value: c.lwfRegistrationDate ? formatDisplayDate(c.lwfRegistrationDate) : 'Not set' },
        { label: 'Employee Contribution', value: `₹ ${strVal(c.lwfEmployeeContribution, '0')}` },
        { label: 'Employer Contribution', value: `₹ ${strVal(c.lwfEmployerContribution, '0')}` },
        { label: 'Process LWF Basis', value: c.lwfProcessBasis ? strVal(c.lwfProcessBasisType, 'Earnings') : 'Disabled' },
        { label: 'Process on Arrear', value: yesNo(c.lwfProcessArrear) },
        { label: 'Process on Settlement', value: yesNo(c.lwfProcessSettlement) },
        { label: 'Provision Employer Contribution in CTC', value: yesNo(c.lwfProvisionEmployerCtc) },
        { label: 'Provision Employee Contribution in CTC', value: yesNo(c.lwfProvisionCtc) },
    ];
}

export function buildNpsFields(c: Record<string, any>): AuditFieldItem[] {
    return [
        { label: 'NPS Enabled', value: yesNo(c.enableNps ?? true) },
        { label: 'Effective From', value: formatDisplayDate(c.npsEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM) },
        { label: 'PRAN / Corporate Registration ID', value: strVal(c.npsRegistrationId, 'Not set') },
        { label: 'CBO Registration Number', value: strVal(c.cboRegistrationNumber, 'Not set') },
        { label: 'Include in Earnings', value: yesNo(c.npsIncludeInEarnings) },
        { label: 'Deduction Cycle', value: strVal(c.npsDeductionCycle, 'Monthly') },
        { label: 'Contribution Base', value: listText(c.npsContributionBase, 'Basic Salary, Dearness Allowance (DA)') },
        { label: 'Employee Contribution Rate (%)', value: `${strVal(c.npsEmpRate, '10')}%` },
        { label: 'Employer Contribution Rate (%)', value: `${strVal(c.npsEmprRate, '10')}%` },
        { label: 'Wage Ceiling Applied', value: yesNo(c.npsWageCeiling) },
        { label: 'Include Employer Contribution in CTC', value: yesNo(c.npsIncludeInCtc ?? true) },
        { label: 'Include Employer Contribution in Payslip', value: yesNo(c.npsIncludeEmployerInPayslip) },
    ];
}

export function buildPfFields(c: Record<string, any>): AuditFieldItem[] {
    return [
        { label: 'PF Enabled', value: yesNo(c.enablePf ?? true) },
        { label: 'Effective From', value: formatDisplayDate(c.pfEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM) },
        { label: 'EPF Code (Registration Number)', value: strVal(c.pfNumber, 'AA/AAA/1234567/000') },
        { label: 'Establishment Name', value: strVal(c.establishmentName, 'TechFlow Systems Pvt Ltd') },
        { label: 'EPF Registration Date', value: formatDisplayDate(c.epfJoiningDate ?? '2023-01-12') },
        {
            label: 'Calculate PF Contribution Based On',
            value: c.pfContributionBasis === 'actual' ? 'Actual Earnings (All Employees)' : 'Specific Contribution Limit (Employee level)'
        },
        { label: 'PF Wage Ceiling Limit', value: `₹ ${strVal(c.pfWageCeiling, '15000')}` },
        { label: 'PF Monthly Contribution Cap', value: `₹ ${strVal(c.empLimit, '1800')}` },
        { label: 'Employee Contribution Rate (%)', value: `${strVal(c.empRate, '12')}%` },
        { label: 'Employer EPS Rate (%) (Account 10)', value: `${strVal(String(c.emprRate ?? '8.33').split('%')[0].trim(), '8.33')}%` },
        { label: 'Employer EPF Rate (%) (Account 1)', value: '3.67%' },
        { label: 'Pension Wage Limit', value: `₹ ${strVal(c.pensionWageLimit, '15000')}` },
        { label: 'EDLI Wage Limit', value: `₹ ${strVal(c.edliWageLimit, '15000')}` },
        { label: 'PF Admin Charges (Account 2)', value: `${strVal(c.pfAdminRate, '0.5')}% (Min ₹ ${strVal(c.minMonthlyPfAdmin, '500')})` },
        { label: 'EDLI Contribution (Account 21)', value: `${strVal(c.edliRate, '0.5')}%` },
        { label: 'EDLI Admin Charges (Account 22)', value: `${strVal(c.edliAdminRate, '0')}% (Min ₹ ${strVal(c.minMonthlyEdliAdmin, '0')})` },
        { label: 'Admin Charges Basis', value: strVal(c.pfAdminBasis, 'edli') === 'edli' ? 'EDLI Wages' : 'PF Wages' },
        { label: 'Challan Gross Wages Basis', value: strVal(c.pfChallanGrossBasis, 'earning') === 'earning' ? 'Gross Earning' : 'Gross Rate' },
        { label: 'Include Employer PF in CTC / Payslip', value: `CTC: ${yesNo(c.includeEmprContri ?? true)} | Payslip: ${yesNo(c.includeEmprContriInPayslip)}` },
        { label: 'Include EDLI in CTC / Payslip', value: `CTC: ${yesNo(c.includeEdliCtc)} | Payslip: ${yesNo(c.includeEdliPayslip)}` },
        { label: 'Include PF Admin Charges in CTC / Payslip', value: `CTC: ${yesNo(c.includePfAdminChargesInCtc)} | Payslip: ${yesNo(c.includePfAdminChargesInPayslip)}` },
        { label: 'Include EDLI Admin Charges in CTC / Payslip', value: `CTC: ${yesNo(c.includeEdliAdminCtc)} | Payslip: ${yesNo(c.includeEdliAdminPayslip)}` },
        { label: 'Include Employees With No PF in Challan', value: yesNo(c.includeNoPfInChallan) },
        { label: 'Voluntary Provident Fund (VPF) Applicable', value: yesNo(c.isVpfApplicable) },
        { label: 'Consider PF Perquisite', value: yesNo(c.considerPfPerquisite) },
        { label: 'Components Considered Below Limit', value: listText(c.belowLimitComponents, 'Basic Salary, Dearness Allowances (DA)') },
    ];
}

export function buildTdsFields(c: Record<string, any>, orgConfig?: Record<string, any> | null): AuditFieldItem[] {
    return [
        { label: 'TDS Enabled', value: yesNo(c.enableTds ?? true) },
        { label: 'Effective From', value: formatDisplayDate(c.tdsEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM) },
        { label: 'Financial Year', value: strVal(c.financialYear, 'Not selected') },
        { label: 'Company Name', value: strVal(c.companyName, 'Not set') },
        { label: 'TAN Number', value: strVal(c.tan ?? orgConfig?.tanNumber, 'Not set in Organization Tax Details') },
        { label: 'PAN Number', value: strVal(c.orgPanNumber ?? orgConfig?.panNumber, 'Not set in Organization Tax Details') },
        { label: 'GST Number', value: strVal(c.orgGstin ?? orgConfig?.gstin, 'Not set in Organization Tax Details') },
        { label: 'Deductor Name', value: strVal(c.deductorName, 'Not set') },
        { label: 'Deductor Branch', value: strVal(c.deductorBranch, 'Not set') },
        { label: 'Address', value: strVal(c.address ?? c.tdsAddress ?? orgConfig?.address, 'Not set') },
        { label: 'Country / State', value: `${strVal(c.country ?? c.tdsCountry ?? orgConfig?.country, '-')} / ${strVal(c.state ?? c.tdsState ?? orgConfig?.state, '-')}` },
        { label: 'Town / City', value: strVal(c.townCity ?? c.tdsTownCity ?? orgConfig?.townCity, 'Not set') },
        { label: 'Zip / Postal Code', value: strVal(c.zipCode ?? c.tdsZipCode ?? orgConfig?.zipCode, 'Not set') },
        { label: 'Address Change', value: strVal(c.deductorAddressChange, 'Not set') },
        { label: 'STD Code / Phone Number', value: c.deductorStdCode || c.deductorPhone ? `${strVal(c.deductorStdCode, '-')} / ${strVal(c.deductorPhone, '-')}` : 'Not set' },
        { label: 'Deductor Email Address', value: strVal(c.deductorEmail, 'Not set') },
        { label: 'Responsible Person Name', value: strVal(c.respName, 'Rajesh Kumar') },
        { label: 'Responsible Person Designation', value: strVal(c.respDesg, 'Finance Manager') },
        { label: "Father's Name", value: strVal(c.respFatherName, 'Not set') },
        { label: 'Responsible Person Email', value: strVal(c.respEmail, 'rajesh.k@techflow.com') },
        { label: 'Responsible Person Mobile', value: strVal(c.respMobile, 'Not set') },
        { label: 'Responsible Person PAN', value: strVal(c.respPan, 'Not set') },
    ];
}

export function buildSectionFields(
    section: StatutorySectionKey,
    config: Record<string, any>,
    orgConfig?: Record<string, any> | null
): AuditFieldItem[] {
    switch (section) {
        case 'pt': return buildPtFields(config);
        case 'esi': return buildEsiFields(config);
        case 'gratuity': return buildGratuityFields(config);
        case 'lwf': return buildLwfFields(config);
        case 'nps': return buildNpsFields(config);
        case 'pf': return buildPfFields(config);
        case 'tds': return buildTdsFields(config, orgConfig);
    }
}

export async function recordStatutoryAuditVersion({
    target,
    section,
    previousEffectiveFrom,
    nextEffectiveFrom,
    previousFields,
    nextFields,
    updatedBy = DEFAULT_AUDIT_USER,
    nowIso = new Date().toISOString(),
    versionOnFieldChange = false,
}: {
    target: string;
    section: StatutorySectionKey;
    previousEffectiveFrom: string;
    nextEffectiveFrom: string;
    previousFields?: AuditFieldItem[];
    nextFields: AuditFieldItem[];
    updatedBy?: string;
    nowIso?: string;
    /** Create a new version whenever any field value changes (used by TDS, which has no Effective From). */
    versionOnFieldChange?: boolean;
}): Promise<AuditHistoryMap | null> {
    const configKey = `statutory_audit_history:${target}`;
    const { data, error: fetchError } = await supabase
        .from('operational_config')
        .select('config_value')
        .eq('config_key', configKey)
        .maybeSingle();

    if (fetchError) {
        console.error('Error fetching statutory audit history:', fetchError);
    }

    const historyMap: AuditHistoryMap =
        data?.config_value && typeof data.config_value === 'object' ? { ...data.config_value } : {};

    const existingList: AuditVersionEntry[] = Array.isArray(historyMap[section])
        ? [...(historyMap[section] as AuditVersionEntry[])]
        : [];

    const effChanged = (previousEffectiveFrom || DEFAULT_EFFECTIVE_FROM) !== (nextEffectiveFrom || DEFAULT_EFFECTIVE_FROM);
    const updatedAtLabel = formatAuditTimestamp(nowIso);

    if (versionOnFieldChange) {
        const before = new Map((previousFields || []).map(f => [f.label, f.value]));
        const changed = nextFields
            .filter(f => f.label !== 'Effective From' && before.has(f.label) && before.get(f.label) !== f.value)
            .map(f => f.label);
        const nextVersion = existingList.reduce((max, item) => Math.max(max, item.version || 0), 0) + 1;
        const entry = (version: number, fields: AuditFieldItem[], changeSummary: string, idOffset = 0): AuditVersionEntry => ({
            id: `${section}-v${version}-${Date.now() - idOffset}`,
            version,
            effectiveFrom: nextEffectiveFrom || DEFAULT_EFFECTIVE_FROM,
            updatedBy,
            updatedAt: nowIso,
            updatedAtLabel,
            changeSummary,
            fields,
        });
        if (existingList.length === 0) {
            if (previousFields && changed.length > 0) {
                existingList.push(entry(1, previousFields, 'Initial Configuration', 1));
                existingList.push(entry(2, nextFields, `Updated: ${changed.join(', ')}`));
            } else {
                existingList.push(entry(1, nextFields, 'Initial Configuration'));
            }
        } else if (changed.length > 0) {
            existingList.push(entry(nextVersion, nextFields, `Updated: ${changed.join(', ')}`));
        } else {
            return historyMap; // nothing changed: no new entry
        }
    } else if (existingList.length === 0) {
        if (effChanged && previousFields) {
            existingList.push({
                id: `${section}-v1-${Date.now() - 1}`,
                version: 1,
                effectiveFrom: previousEffectiveFrom || DEFAULT_EFFECTIVE_FROM,
                updatedBy,
                updatedAt: nowIso,
                updatedAtLabel,
                changeSummary: 'Initial Configuration',
                fields: previousFields,
            });
            existingList.push({
                id: `${section}-v2-${Date.now()}`,
                version: 2,
                effectiveFrom: nextEffectiveFrom || DEFAULT_EFFECTIVE_FROM,
                updatedBy,
                updatedAt: nowIso,
                updatedAtLabel,
                changeSummary: `Effective From changed from ${formatDisplayDate(previousEffectiveFrom)} to ${formatDisplayDate(nextEffectiveFrom)}`,
                fields: nextFields,
            });
        } else {
            existingList.push({
                id: `${section}-v1-${Date.now()}`,
                version: 1,
                effectiveFrom: nextEffectiveFrom || DEFAULT_EFFECTIVE_FROM,
                updatedBy,
                updatedAt: nowIso,
                updatedAtLabel,
                changeSummary: 'Initial Configuration',
                fields: nextFields,
            });
        }
    } else if (effChanged) {
        const nextVersion = existingList.reduce((max, item) => Math.max(max, item.version || 0), 0) + 1;
        existingList.push({
            id: `${section}-v${nextVersion}-${Date.now()}`,
            version: nextVersion,
            effectiveFrom: nextEffectiveFrom || DEFAULT_EFFECTIVE_FROM,
            updatedBy,
            updatedAt: nowIso,
            updatedAtLabel,
            changeSummary: `Effective From changed from ${formatDisplayDate(previousEffectiveFrom)} to ${formatDisplayDate(nextEffectiveFrom)}`,
            fields: nextFields,
        });
    } else {
        // Effective From date unchanged: keep latest version's field snapshot synced without creating a new version
        const sortedIdx = existingList.reduce(
            (bestIdx, item, idx, arr) => ((item.version || 0) >= (arr[bestIdx]?.version || 0) ? idx : bestIdx),
            existingList.length - 1
        );
        existingList[sortedIdx] = {
            ...existingList[sortedIdx],
            updatedBy,
            updatedAt: nowIso,
            updatedAtLabel,
            fields: nextFields,
        };
    }

    historyMap[section] = existingList;

    const { error: upsertError } = await supabase
        .from('operational_config')
        .upsert(
            {
                config_key: configKey,
                config_value: historyMap,
                updated_at: nowIso,
            },
            { onConflict: 'config_key' }
        );

    if (upsertError) {
        console.error('Error saving statutory audit history:', upsertError);
        return null;
    }

    return historyMap;
}
