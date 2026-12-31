import React, { useState } from 'react';
import { Edit2, Save, Activity, Shield, Briefcase, ChevronDown, Info, AlertCircle, Check, Calendar, X, Award, Trash2, Calculator, Building2, Landmark } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import PfTdsSettings from './PfTdsSettings';
import {
    StatutorySectionKey,
    AuditHistoryMap,
    AuditVersionEntry,
    DEFAULT_EFFECTIVE_FROM,
    formatDisplayDate,
    buildSectionFields,
    recordStatutoryAuditVersion,
} from '../utils/statutoryAuditHistory';

const AuditHistoryIcon: React.FC<{ size?: number; className?: string }> = ({ size = 16, className = '' }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <path d="M12 7.5V12l3 2" />
        <path d="M16.5 19.2A8.5 8.5 0 1 1 20.5 12" />
        <path d="M18 10.2L20.5 12.7L22.8 10" />
    </svg>
);

const DEFAULT_UPDATED_BY = 'Gurpreetsingh Dhillon (BL-001)';
const DEFAULT_UPDATED_ON = '04-Dec-2026, 05:09 PM';

const STATUTORY_ROWS = [
    { key: 'pt', label: 'Professional Tax' },
    { key: 'esi', label: 'Employee State Insurance (ESI)' },
    { key: 'gratuity', label: 'Gratuity' },
    { key: 'lwf', label: 'Labour Welfare Fund (LWF)' },
    { key: 'nps', label: 'National Pension System (NPS)' },
    { key: 'pf', label: 'Provident Fund (PF)' },
    { key: 'tds', label: 'TDS' },
] as const;

const formatAuditTimestamp = (iso?: string | null) => {
    if (!iso) return DEFAULT_UPDATED_ON;
    try {
        const d = new Date(iso);
        const day = String(d.getDate()).padStart(2, '0');
        const month = d.toLocaleString('en-US', { month: 'short' });
        const year = d.getFullYear();
        const time = d.toLocaleString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        return `${day}-${month}-${year}, ${time}`;
    } catch {
        return DEFAULT_UPDATED_ON;
    }
};

const BUSINESS_UNITS = [
    "MindInventory",
    "300 Minds",
    "CollabCRM"
];

const INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
];

const ESI_COMPONENTS = [
    "Basic Salary",
    "Dearness Allowance (DA)",
    "HRA",
    "Conveyance Allowance"
];

const GRATUITY_COMPONENTS = [
    "Basic Salary",
    "Dearness Allowance (DA)",
    "House Rent Allowance (HRA)",
    "Conveyance Allowance",
    "Special Allowance"
];

const DEPARTMENTS = [
    "Engineering",
    "Sales",
    "Marketing",
    "HR",
    "Finance",
    "Operations",
    "Product",
    "QA",
    "Administration",
    "Legal"
];

interface StatutorySettingsProps {
    userRole?: string;
}

const StatutorySettings: React.FC<StatutorySettingsProps> = ({ userRole }) => {
    const [editingSection, setEditingSection] = useState<string | null>(null);
    const isEditing = editingSection !== null;
    const setIsEditing = (val: boolean) => { if (!val) setEditingSection(null); };
    const [showContributionModal, setShowContributionModal] = useState(false);
    const [showGratuityFormulaModal, setShowGratuityFormulaModal] = useState(false);
    const [paygroups, setPaygroups] = useState<any[]>([]);
    const [selectedTarget, setSelectedTarget] = useState('bu:MindInventory');
    const [sectionMeta, setSectionMeta] = useState<Record<string, { updatedBy: string; updatedOn: string }>>({});
    const [historySection, setHistorySection] = useState<StatutorySectionKey | null>(null);
    const [auditHistory, setAuditHistory] = useState<AuditHistoryMap>({});
    const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
    const [pfConfigSnapshot, setPfConfigSnapshot] = useState<Record<string, any>>({ pfEffectiveFrom: DEFAULT_EFFECTIVE_FROM });
    const [tdsConfigSnapshot, setTdsConfigSnapshot] = useState<Record<string, any>>({ tdsEffectiveFrom: DEFAULT_EFFECTIVE_FROM });
    const [orgTaxSnapshot, setOrgTaxSnapshot] = useState<Record<string, any> | null>(null);

    const fetchPaygroups = async () => {
        try {
            const { data, error } = await supabase
                .from('paygroups')
                .select('*')
                .order('name');
            if (error) throw error;
            setPaygroups(data || []);
        } catch (err) {
            console.error('Error fetching paygroups:', err);
        }
    };

    const fetchEarningComponents = async () => {
        try {
            const { data, error } = await supabase
                .from('salary_components')
                .select('name')
                .eq('category', 'Earnings')
                .eq('status', true);
            if (error) throw error;
            if (data && data.length > 0) {
                const names = data.map((item: any) => item.name);
                const uniqueNames = Array.from(new Set([
                    "Basic Salary",
                    "Dearness Allowance (DA)",
                    ...names
                ]));
                setEarningComponents(uniqueNames);
            }
        } catch (err) {
            console.error('Error fetching earning components:', err);
        }
    };

    const fetchSettings = async () => {
        try {
            const [{ data, error }, { data: pfMeta }, { data: tdsMeta }, { data: historyRow }, { data: orgTaxRow }] = await Promise.all([
                supabase
                    .from('operational_config')
                    .select('config_value, updated_at')
                    .eq('config_key', `statutory_settings:${selectedTarget}`)
                    .single(),
                supabase
                    .from('operational_config')
                    .select('config_value, updated_at')
                    .eq('config_key', `pf_settings:${selectedTarget}`)
                    .single(),
                supabase
                    .from('operational_config')
                    .select('config_value, updated_at')
                    .eq('config_key', `tds_settings:${selectedTarget}`)
                    .single(),
                supabase
                    .from('operational_config')
                    .select('config_value')
                    .eq('config_key', `statutory_audit_history:${selectedTarget}`)
                    .maybeSingle(),
                supabase
                    .from('operational_config')
                    .select('config_value')
                    .eq('config_key', 'organization_tax_details')
                    .maybeSingle(),
            ]);

            if (error && error.code !== 'PGRST116') throw error;

            setAuditHistory(
                historyRow?.config_value && typeof historyRow.config_value === 'object'
                    ? historyRow.config_value
                    : {}
            );
            setPfConfigSnapshot(
                pfMeta?.config_value && typeof pfMeta.config_value === 'object'
                    ? pfMeta.config_value
                    : { pfEffectiveFrom: DEFAULT_EFFECTIVE_FROM }
            );
            setTdsConfigSnapshot(
                tdsMeta?.config_value && typeof tdsMeta.config_value === 'object'
                    ? tdsMeta.config_value
                    : { tdsEffectiveFrom: DEFAULT_EFFECTIVE_FROM }
            );
            const buName = selectedTarget.replace('bu:', '');
            setOrgTaxSnapshot(orgTaxRow?.config_value?.[buName] || null);

            const savedMeta = data?.config_value?.sectionMeta || {};
            const baseStatUpdatedOn = data?.updated_at ? formatAuditTimestamp(data.updated_at) : DEFAULT_UPDATED_ON;
            setSectionMeta({
                pt: savedMeta.pt || { updatedBy: DEFAULT_UPDATED_BY, updatedOn: baseStatUpdatedOn },
                esi: savedMeta.esi || { updatedBy: DEFAULT_UPDATED_BY, updatedOn: baseStatUpdatedOn },
                gratuity: savedMeta.gratuity || { updatedBy: DEFAULT_UPDATED_BY, updatedOn: baseStatUpdatedOn },
                lwf: savedMeta.lwf || { updatedBy: DEFAULT_UPDATED_BY, updatedOn: baseStatUpdatedOn },
                nps: savedMeta.nps || { updatedBy: DEFAULT_UPDATED_BY, updatedOn: baseStatUpdatedOn },
                pf: { updatedBy: DEFAULT_UPDATED_BY, updatedOn: pfMeta?.updated_at ? formatAuditTimestamp(pfMeta.updated_at) : DEFAULT_UPDATED_ON },
                tds: { updatedBy: DEFAULT_UPDATED_BY, updatedOn: tdsMeta?.updated_at ? formatAuditTimestamp(tdsMeta.updated_at) : DEFAULT_UPDATED_ON },
            });

            if (data?.config_value) {
                const config = data.config_value;
                setEnableEsi(config.enableEsi ?? true);
                setEsiNumber(config.esiNumber ?? '00-00-000000-000-0000');
                setEsiEstablishmentName(config.esiEstablishmentName ?? 'TechFlow Systems Pvt Ltd');
                setEsiCoverageDate(config.esiCoverageDate ?? '2023-01-12');
                setEsiEmpRate(config.esiEmpRate ?? '0.75%');
                setEsiEmprRate(config.esiEmprRate ?? '3.25%');
                setIncludeEmprContriEsi(config.includeEmprContriEsi ?? true);
                setEsiMappedComponents(config.esiMappedComponents ?? ESI_COMPONENTS);
                setEsiMaxMonthlySalary(config.esiMaxMonthlySalary ?? '21,000');
                setEsiEffectiveFrom(config.esiEffectiveFrom ?? '2023-01-01');
                setAllowEsiOverride(config.allowEsiOverride ?? false);
                setEsiRoundOff(config.esiRoundOff ?? 'floor');
                setEsiNegativeArrearImpact(config.esiNegativeArrearImpact ?? false);
                setEsiProvisionInCtc(config.esiProvisionInCtc ?? true);
                setEsiProcessOvertime(config.esiProcessOvertime ?? true);
                setEsiProcessArrear(config.esiProcessArrear ?? true);
                setEnableGratuity(config.enableGratuity ?? true);
                setIncludeInCtcGratuity(config.includeInCtcGratuity ?? true);
                setIncludeGratuityInPayslip(config.includeGratuityInPayslip ?? false);
                setGratuityMode(config.gratuityMode ?? 'all');
                setGratuityCriteria(config.gratuityCriteria ?? ['Permanent employees only']);
                setSelectedGratuityDepts(config.selectedGratuityDepts ?? []);
                setGratuityCalculationComponents(config.gratuityCalculationComponents ?? ['Basic Salary', 'Dearness Allowance (DA)']);
                setMinServicePeriod(config.minServicePeriod ?? 'standard');
                setCustomServiceYears(config.customServiceYears ?? '5');
                setGratuityExceptions(config.gratuityExceptions ?? []);
                setOtherExceptionDetails(config.otherExceptionDetails ?? '');
                setDeathDisablementServiceType(config.deathDisablementServiceType ?? 'none');
                setDeathDisablementMinYears(config.deathDisablementMinYears ?? '0');
                setYearsCalculationMode(config.yearsCalculationMode ?? 'completed');
                setIncludedServicePeriods(config.includedServicePeriods ?? [
                    'Actual working days',
                    'Paid leave periods',
                    'Maternity/Paternity leave',
                    'Notice period served',
                    'Probation period'
                ]);
                setLwpLimitDays(config.lwpLimitDays ?? '30');
                setMaxGratuityType(config.maxGratuityType ?? 'statutory');
                setCustomMaxGratuityAmount(config.customMaxGratuityAmount ?? '20,00,000');
                setGratuityEffectiveFrom(config.gratuityEffectiveFrom ?? '2023-01-01');
                setEnableLwf(config.enableLwf ?? true);
                setLwfState(config.lwfState ?? 'Karnataka');
                setLwfEstablishmentId(config.lwfEstablishmentId ?? '');
                setLwfRegistrationDate(config.lwfRegistrationDate ?? '');
                setLwfProcessBasis(config.lwfProcessBasis ?? true);
                setLwfProcessBasisType(config.lwfProcessBasisType ?? 'Earnings');
                setLwfProcessArrear(config.lwfProcessArrear ?? false);
                setLwfProcessSettlement(config.lwfProcessSettlement ?? false);
                setLwfProvisionEmployerCtc(config.lwfProvisionEmployerCtc ?? false);
                setLwfProvisionCtc(config.lwfProvisionCtc ?? false);
                setLwfEmployeeContribution(config.lwfEmployeeContribution ?? '0');
                setLwfEmployerContribution(config.lwfEmployerContribution ?? '0');
                setLwfEffectiveFrom(config.lwfEffectiveFrom ?? '2023-01-01');
                setEnablePt(config.enablePt ?? true);
                setPtState(config.ptState ?? 'Karnataka');
                setPtNumber(config.ptNumber ?? '');
                setPtEffectiveFrom(config.ptEffectiveFrom ?? '2023-01-01');
                setEnableNps(config.enableNps ?? true);
                setNpsRegistrationId(config.npsRegistrationId ?? '');
                setCboRegistrationNumber(config.cboRegistrationNumber ?? '');
                setNpsIncludeInEarnings(config.npsIncludeInEarnings ?? false);
                setNpsDeductionCycle(config.npsDeductionCycle ?? 'Monthly');
                setNpsEffectiveFrom(config.npsEffectiveFrom ?? '2023-01-01');
                if (config.npsContributionBase) {
                    if (typeof config.npsContributionBase === 'string') {
                        if (config.npsContributionBase.includes('+')) {
                            setNpsContributionBase(config.npsContributionBase.split('+').map((s: string) => s.trim()));
                        } else {
                            setNpsContributionBase([config.npsContributionBase]);
                        }
                    } else {
                        setNpsContributionBase(config.npsContributionBase);
                    }
                } else {
                    setNpsContributionBase(['Basic Salary', 'Dearness Allowance (DA)']);
                }
                setNpsEmpRate(config.npsEmpRate ?? '10');
                setNpsEmprRate(config.npsEmprRate ?? '10');
                setNpsWageCeiling(config.npsWageCeiling ?? false);
                setNpsIncludeInCtc(config.npsIncludeInCtc ?? true);
                setNpsIncludeEmployerInPayslip(config.npsIncludeEmployerInPayslip ?? false);

                // Initialize new Gratuity UI fields
                setGratuityProvisionRate(config.gratuityProvisionRate ?? '4.81');
                setGratuityTenureYears(config.gratuityTenureYears ?? (config.minServicePeriod === 'standard' ? '5' : (config.customServiceYears || '5')));
                setGratuityTenureMonths(config.gratuityTenureMonths ?? '0');
                setGratuityTaxFreeLimit(config.gratuityTaxFreeLimit ?? (config.maxGratuityType === 'statutory' ? '20,00,000' : (config.maxGratuityType === 'none' ? '0' : (config.customMaxGratuityAmount || '20,00,000'))));
                setGratuityEmployeeEligibility(config.gratuityEmployeeEligibility ?? ['Probation', 'Confirmed', 'Notice Period']);
                setGratuityRoundOff(config.gratuityRoundOff ?? 'ceiling');
                setGratuityProrationIncompleteYear(config.gratuityProrationIncompleteYear ?? true);
                setGratuityWaiveMinServiceDeathDisablement(config.gratuityWaiveMinServiceDeathDisablement ?? true);
                setGratuityPaymentReminder(config.gratuityPaymentReminder ?? true);
                setGratuityCalculateProRata(config.gratuityCalculateProRata ?? false);
                setIncludeGratuityInProcessedCtc(config.includeGratuityInProcessedCtc ?? false);
                setPtProcessArrear(config.ptProcessArrear ?? false);
                setPtExemptionDisabled(config.ptExemptionDisabled ?? true);
                setPtExemptionSenior(config.ptExemptionSenior ?? false);
                setPtExemptionLimit(config.ptExemptionLimit ?? '0');
                setPtMonthlyContribution(config.ptMonthlyContribution ?? '0');
            } else {
                // Reset to defaults if no config found
                setEnableEsi(true);
                setEsiNumber('00-00-000000-000-0000');
                setEsiEstablishmentName('TechFlow Systems Pvt Ltd');
                setEsiCoverageDate('2023-01-12');
                setEsiEmpRate('0.75%');
                setEsiEmprRate('3.25%');
                setIncludeEmprContriEsi(true);
                setEsiMappedComponents(ESI_COMPONENTS);
                setEsiMaxMonthlySalary('21,000');
                setEsiEffectiveFrom('2023-01-01');
                setAllowEsiOverride(false);
                setEsiRoundOff('floor');
                setEsiNegativeArrearImpact(false);
                setEsiProvisionInCtc(true);
                setEsiProcessOvertime(true);
                setEsiProcessArrear(true);
                
                setEnableGratuity(true);
                setIncludeInCtcGratuity(true);
                setIncludeGratuityInPayslip(false);
                setGratuityMode('all');
                setGratuityCriteria(['Permanent employees only']);
                setSelectedGratuityDepts([]);
                setGratuityCalculationComponents(['Basic Salary', 'Dearness Allowance (DA)']);
                setMinServicePeriod('standard');
                setCustomServiceYears('5');
                setGratuityExceptions([]);
                setOtherExceptionDetails('');
                setDeathDisablementServiceType('none');
                setDeathDisablementMinYears('0');
                setGratuityProvisionRate('4.81');
                setGratuityTenureYears('5');
                setGratuityTenureMonths('0');
                setGratuityTaxFreeLimit('20,00,000');
                setGratuityEmployeeEligibility(['Probation', 'Confirmed', 'Notice Period']);
                setGratuityRoundOff('ceiling');
                setGratuityProrationIncompleteYear(true);
                setGratuityWaiveMinServiceDeathDisablement(true);
                setGratuityPaymentReminder(true);
                setGratuityCalculateProRata(false);
                setIncludeGratuityInProcessedCtc(false);
                setGratuityEffectiveFrom('2023-01-01');
                setPtProcessArrear(false);
                setPtExemptionDisabled(true);
                setPtExemptionSenior(false);
                setPtExemptionLimit('0');
                setPtMonthlyContribution('0');
                setPtEffectiveFrom('2023-01-01');
                
                setEnableLwf(true);
                setLwfState('Karnataka');
                setLwfEstablishmentId('');
                setLwfRegistrationDate('');
                setLwfProcessBasis(true);
                setLwfProcessBasisType('Earnings');
                setLwfProcessArrear(false);
                setLwfProcessSettlement(false);
                setLwfProvisionEmployerCtc(false);
                setLwfProvisionCtc(false);
                setLwfEmployeeContribution('0');
                setLwfEmployerContribution('0');
                setLwfEffectiveFrom('2023-01-01');
                setEnablePt(true);
                setPtState('Karnataka');
                setPtNumber('');
                setEnableNps(true);
                setNpsRegistrationId('');
                setCboRegistrationNumber('');
                setNpsIncludeInEarnings(false);
                setNpsDeductionCycle('Monthly');
                setNpsEffectiveFrom('2023-01-01');
                setNpsContributionBase(['Basic Salary', 'Dearness Allowance (DA)']);
                setNpsEmpRate('10');
                setNpsEmprRate('10');
                setNpsWageCeiling(false);
                setNpsIncludeInCtc(true);
                setNpsIncludeEmployerInPayslip(false);
            }
        } catch (err) {
            console.error('Error fetching statutory settings:', err);
        }
    };

    React.useEffect(() => {
        fetchPaygroups();
        fetchEarningComponents();
        fetchSettings();
    }, [selectedTarget]);

    // ESI State
    const [enableEsi, setEnableEsi] = useState(true);
    const [esiNumber, setEsiNumber] = useState('00-00-000000-000-0000');
    const [esiEstablishmentName, setEsiEstablishmentName] = useState('TechFlow Systems Pvt Ltd');
    const [esiCoverageDate, setEsiCoverageDate] = useState('2023-01-12');
    const [esiEmpRate, setEsiEmpRate] = useState('0.75%');
    const [esiEmprRate, setEsiEmprRate] = useState('3.25%');
    const [includeEmprContriEsi, setIncludeEmprContriEsi] = useState(true);
    const [esiMappedComponents, setEsiMappedComponents] = useState<string[]>(ESI_COMPONENTS);
    const [esiMaxMonthlySalary, setEsiMaxMonthlySalary] = useState('21,000');
    const [esiEffectiveFrom, setEsiEffectiveFrom] = useState('2023-01-01');
    const [allowEsiOverride, setAllowEsiOverride] = useState(false);
    const [esiRoundOff, setEsiRoundOff] = useState<'floor' | 'ceiling'>('floor');
    const [esiNegativeArrearImpact, setEsiNegativeArrearImpact] = useState(false);
    const [esiProvisionInCtc, setEsiProvisionInCtc] = useState(true);
    const [esiProcessOvertime, setEsiProcessOvertime] = useState(true);
    const [esiProcessArrear, setEsiProcessArrear] = useState(true);

    // Gratuity State
    const [enableGratuity, setEnableGratuity] = useState(true);
    const [includeInCtcGratuity, setIncludeInCtcGratuity] = useState(true);
    const [includeGratuityInPayslip, setIncludeGratuityInPayslip] = useState(false);
    const [gratuityMode, setGratuityMode] = useState<'all' | 'selective'>('all');
    const [gratuityCriteria, setGratuityCriteria] = useState<string[]>(['Permanent employees only']);
    const [selectedGratuityDepts, setSelectedGratuityDepts] = useState<string[]>([]);
    const [gratuityCalculationComponents, setGratuityCalculationComponents] = useState<string[]>(['Basic Salary', 'Dearness Allowance (DA)']);
    const [minServicePeriod, setMinServicePeriod] = useState<'standard' | 'custom'>('standard');
    const [customServiceYears, setCustomServiceYears] = useState('5');
    const [gratuityExceptions, setGratuityExceptions] = useState<string[]>([]);
    const [otherExceptionDetails, setOtherExceptionDetails] = useState('');
    const [deathDisablementServiceType, setDeathDisablementServiceType] = useState<'none' | 'minimum'>('none');
    const [deathDisablementMinYears, setDeathDisablementMinYears] = useState('0');

    // New Gratuity UI fields
    const [gratuityProvisionRate, setGratuityProvisionRate] = useState('4.81');
    const [gratuityTenureYears, setGratuityTenureYears] = useState('5');
    const [gratuityTenureMonths, setGratuityTenureMonths] = useState('0');
    const [gratuityTaxFreeLimit, setGratuityTaxFreeLimit] = useState('20,00,000');
    const [gratuityEmployeeEligibility, setGratuityEmployeeEligibility] = useState<string[]>(['Probation', 'Confirmed', 'Notice Period']);
    const [gratuityRoundOff, setGratuityRoundOff] = useState<'floor' | 'ceiling'>('ceiling');
    const [gratuityProrationIncompleteYear, setGratuityProrationIncompleteYear] = useState(true);
    const [gratuityWaiveMinServiceDeathDisablement, setGratuityWaiveMinServiceDeathDisablement] = useState(true);
    const [gratuityPaymentReminder, setGratuityPaymentReminder] = useState(true);
    const [gratuityCalculateProRata, setGratuityCalculateProRata] = useState(false);
    const [includeGratuityInProcessedCtc, setIncludeGratuityInProcessedCtc] = useState(false);
    const [gratuityEffectiveFrom, setGratuityEffectiveFrom] = useState('2023-01-01');

    const [yearsCalculationMode, setYearsCalculationMode] = useState<'completed' | 'nearest' | 'sixMonths'>('completed');
    const [includedServicePeriods, setIncludedServicePeriods] = useState<string[]>([
        'Actual working days',
        'Paid leave periods',
        'Maternity/Paternity leave',
        'Notice period served',
        'Probation period'
    ]);
    const [lwpLimitDays, setLwpLimitDays] = useState('30');

    const [maxGratuityType, setMaxGratuityType] = useState<'statutory' | 'none' | 'custom'>('statutory');
    const [customMaxGratuityAmount, setCustomMaxGratuityAmount] = useState('20,00,000');

    const [nominationMandatory, setNominationMandatory] = useState<'yes' | 'no'>('yes');
    const [nominationChangeRule, setNominationChangeRule] = useState<'anytime' | 'approval' | 'events'>('anytime');
    const [nomineeCountType, setNomineeCountType] = useState<'single' | 'multiple'>('multiple');
    const [maxNominees, setMaxNominees] = useState('3');
    const [noNominationRule, setNoNominationRule] = useState<'legal_heirs' | 'certificate' | 'hold'>('legal_heirs');

    // LWF State
    const [enableLwf, setEnableLwf] = useState(true);
    const [lwfState, setLwfState] = useState('Karnataka');
    const [lwfEstablishmentId, setLwfEstablishmentId] = useState('');
    const [lwfRegistrationDate, setLwfRegistrationDate] = useState('');
    const [lwfProcessBasis, setLwfProcessBasis] = useState(true);
    const [lwfProcessBasisType, setLwfProcessBasisType] = useState<'Rate' | 'Earnings'>('Earnings');
    const [lwfProcessArrear, setLwfProcessArrear] = useState(false);
    const [lwfProcessSettlement, setLwfProcessSettlement] = useState(false);
    const [lwfProvisionEmployerCtc, setLwfProvisionEmployerCtc] = useState(false);
    const [lwfProvisionCtc, setLwfProvisionCtc] = useState(false);
    const [lwfEmployeeContribution, setLwfEmployeeContribution] = useState('0');
    const [lwfEmployerContribution, setLwfEmployerContribution] = useState('0');
    const [lwfEffectiveFrom, setLwfEffectiveFrom] = useState('2023-01-01');

    // PT State
    const [enablePt, setEnablePt] = useState(true);
    const [ptState, setPtState] = useState('Karnataka');
    const [ptNumber, setPtNumber] = useState('');
    const [ptProcessArrear, setPtProcessArrear] = useState(false);
    const [ptExemptionDisabled, setPtExemptionDisabled] = useState(true);
    const [ptExemptionSenior, setPtExemptionSenior] = useState(false);
    const [ptExemptionLimit, setPtExemptionLimit] = useState('0');
    const [ptMonthlyContribution, setPtMonthlyContribution] = useState('0');
    const [ptEffectiveFrom, setPtEffectiveFrom] = useState('2023-01-01');

    // NPS State
    const [enableNps, setEnableNps] = useState(true);
    const [npsRegistrationId, setNpsRegistrationId] = useState('');
    const [cboRegistrationNumber, setCboRegistrationNumber] = useState('');
    const [npsIncludeInEarnings, setNpsIncludeInEarnings] = useState(false);
    const [npsDeductionCycle, setNpsDeductionCycle] = useState('Monthly');
    const [npsContributionBase, setNpsContributionBase] = useState<string[]>(['Basic Salary', 'Dearness Allowance (DA)']);
    const [npsDropdownOpen, setNpsDropdownOpen] = useState(false);
    const [earningComponents, setEarningComponents] = useState<string[]>([
        "Basic Salary",
        "Dearness Allowance (DA)",
        "House Rent Allowance (HRA)",
        "Conveyance Allowance",
        "Special Allowance",
        "LTA",
        "Medical Allowance",
        "Statutory Bonus"
    ]);
    const [npsEmpRate, setNpsEmpRate] = useState('10');
    const [npsEmprRate, setNpsEmprRate] = useState('10');
    const [npsWageCeiling, setNpsWageCeiling] = useState(false);
    const [npsIncludeInCtc, setNpsIncludeInCtc] = useState(true);
    const [npsIncludeEmployerInPayslip, setNpsIncludeEmployerInPayslip] = useState(false);
    const [npsEffectiveFrom, setNpsEffectiveFrom] = useState('2023-01-01');

    // Backup State for Cancel
    const [backupState, setBackupState] = useState<any>(null);

    const toggleEsiComponent = (component: string) => {
        if (!isEditing) return;
        setEsiMappedComponents(prev =>
            prev.includes(component)
                ? prev.filter(c => c !== component)
                : [...prev, component]
        );
    };

    const handleEdit = () => {
        setBackupState({
            enableEsi, esiNumber, esiEstablishmentName, esiCoverageDate, esiEffectiveFrom, esiEmpRate, esiEmprRate, includeEmprContriEsi, esiMappedComponents: [...esiMappedComponents], esiMaxMonthlySalary, allowEsiOverride, esiRoundOff, esiNegativeArrearImpact, esiProvisionInCtc, esiProcessOvertime, esiProcessArrear,
            enableGratuity, includeInCtcGratuity, includeGratuityInPayslip, gratuityMode, gratuityCriteria: [...gratuityCriteria],
            selectedGratuityDepts: [...selectedGratuityDepts], gratuityCalculationComponents: [...gratuityCalculationComponents],
            minServicePeriod, customServiceYears,
            gratuityExceptions: [...gratuityExceptions], otherExceptionDetails,
            deathDisablementServiceType, deathDisablementMinYears,
            yearsCalculationMode, includedServicePeriods: [...includedServicePeriods], lwpLimitDays,
            maxGratuityType, customMaxGratuityAmount,
            gratuityProvisionRate, gratuityTenureYears, gratuityTenureMonths, gratuityTaxFreeLimit, gratuityEmployeeEligibility: [...gratuityEmployeeEligibility], gratuityRoundOff,
            gratuityProrationIncompleteYear, gratuityWaiveMinServiceDeathDisablement, gratuityPaymentReminder,
            gratuityCalculateProRata, includeGratuityInProcessedCtc,
            gratuityEffectiveFrom,
            nominationMandatory, nominationChangeRule, nomineeCountType, maxNominees, noNominationRule,
            enableLwf, lwfState, lwfEstablishmentId, lwfRegistrationDate,
            lwfProcessBasis, lwfProcessBasisType, lwfProcessArrear, lwfProcessSettlement, lwfProvisionEmployerCtc, lwfProvisionCtc,
            lwfEmployeeContribution, lwfEmployerContribution,
            lwfEffectiveFrom,
            enablePt, ptState, ptNumber,
            ptEffectiveFrom,
            ptProcessArrear, ptExemptionDisabled, ptExemptionSenior, ptExemptionLimit, ptMonthlyContribution,
            enableNps, npsRegistrationId, cboRegistrationNumber, npsIncludeInEarnings, npsDeductionCycle, npsContributionBase: [...npsContributionBase], npsEmpRate, npsEmprRate, npsWageCeiling, npsIncludeInCtc, npsIncludeEmployerInPayslip,
            npsEffectiveFrom
        });
        // isEditing is now derived from editingSection
    };

    const handleSave = async () => {
        try {
            const nowIso = new Date().toISOString();
            const nextSectionMeta = editingSection
                ? {
                    ...sectionMeta,
                    [editingSection]: {
                        updatedBy: DEFAULT_UPDATED_BY,
                        updatedOn: formatAuditTimestamp(nowIso),
                    },
                }
                : sectionMeta;
            const configValue = {
                sectionMeta: nextSectionMeta,
                enableEsi, esiNumber, esiEstablishmentName, esiCoverageDate, esiEffectiveFrom, esiEmpRate, esiEmprRate, includeEmprContriEsi, esiMappedComponents, esiMaxMonthlySalary, allowEsiOverride, esiRoundOff, esiNegativeArrearImpact, esiProvisionInCtc, esiProcessOvertime, esiProcessArrear,
                enableGratuity, includeInCtcGratuity, includeGratuityInPayslip, gratuityMode, gratuityCriteria,
                selectedGratuityDepts, gratuityCalculationComponents,
                minServicePeriod, customServiceYears,
                gratuityExceptions, otherExceptionDetails,
                deathDisablementServiceType, deathDisablementMinYears,
                yearsCalculationMode, includedServicePeriods, lwpLimitDays,
                maxGratuityType, customMaxGratuityAmount,
                gratuityProvisionRate, gratuityTenureYears, gratuityTenureMonths, gratuityTaxFreeLimit, gratuityEmployeeEligibility, gratuityRoundOff,
                gratuityProrationIncompleteYear, gratuityWaiveMinServiceDeathDisablement, gratuityPaymentReminder,
                gratuityCalculateProRata, includeGratuityInProcessedCtc,
                gratuityEffectiveFrom,
                enableLwf, lwfState, lwfEstablishmentId, lwfRegistrationDate,
                lwfProcessBasis, lwfProcessBasisType, lwfProcessArrear, lwfProcessSettlement, lwfProvisionEmployerCtc, lwfProvisionCtc,
                lwfEmployeeContribution, lwfEmployerContribution,
                lwfEffectiveFrom,
                enablePt, ptState, ptNumber,
                ptEffectiveFrom,
                ptProcessArrear, ptExemptionDisabled, ptExemptionSenior, ptExemptionLimit, ptMonthlyContribution,
                enableNps, npsRegistrationId, cboRegistrationNumber, npsIncludeInEarnings, npsDeductionCycle, npsContributionBase, npsEmpRate, npsEmprRate, npsWageCeiling, npsIncludeInCtc, npsIncludeEmployerInPayslip,
                npsEffectiveFrom
            };

            const { error } = await supabase
                .from('operational_config')
                .upsert({
                    config_key: `statutory_settings:${selectedTarget}`,
                    config_value: configValue,
                    updated_at: nowIso
                }, { onConflict: 'config_key' });

            if (error) throw error;

            if (editingSection && (editingSection === 'pt' || editingSection === 'esi' || editingSection === 'gratuity' || editingSection === 'lwf' || editingSection === 'nps')) {
                const effKeyMap: Record<'pt' | 'esi' | 'gratuity' | 'lwf' | 'nps', string> = {
                    pt: 'ptEffectiveFrom',
                    esi: 'esiEffectiveFrom',
                    gratuity: 'gratuityEffectiveFrom',
                    lwf: 'lwfEffectiveFrom',
                    nps: 'npsEffectiveFrom',
                };
                const effKey = effKeyMap[editingSection];
                const prevEff = (backupState?.[effKey] as string) || DEFAULT_EFFECTIVE_FROM;
                const nextEff = (configValue as Record<string, any>)[effKey] || DEFAULT_EFFECTIVE_FROM;
                const prevFields = backupState ? buildSectionFields(editingSection, backupState) : undefined;
                const nextFields = buildSectionFields(editingSection, configValue);
                const updatedHistory = await recordStatutoryAuditVersion({
                    target: selectedTarget,
                    section: editingSection,
                    previousEffectiveFrom: prevEff,
                    nextEffectiveFrom: nextEff,
                    previousFields: prevFields,
                    nextFields,
                    updatedBy: DEFAULT_UPDATED_BY,
                    nowIso,
                    // NPS has no Effective From field: record a version whenever any detail changes
                    versionOnFieldChange: editingSection === 'nps',
                });
                if (updatedHistory) {
                    setAuditHistory(updatedHistory);
                }
            }

            setSectionMeta(nextSectionMeta);
            setIsEditing(false);
        } catch (err) {
            console.error('Error saving statutory settings:', err);
            alert('Failed to save settings. Please try again.');
        }
    };

    const handleCancel = () => {
        if (backupState) {
            setEnableEsi(backupState.enableEsi);
            setEsiNumber(backupState.esiNumber);
            setEsiEstablishmentName(backupState.esiEstablishmentName);
            setEsiCoverageDate(backupState.esiCoverageDate);
            setEsiEffectiveFrom(backupState.esiEffectiveFrom);
            setEsiEmpRate(backupState.esiEmpRate);
            setEsiEmprRate(backupState.esiEmprRate);
            setIncludeEmprContriEsi(backupState.includeEmprContriEsi);
            setEsiMappedComponents(backupState.esiMappedComponents);
            setEsiMaxMonthlySalary(backupState.esiMaxMonthlySalary);
            setAllowEsiOverride(backupState.allowEsiOverride);
            setEsiRoundOff(backupState.esiRoundOff);
            setEsiNegativeArrearImpact(backupState.esiNegativeArrearImpact);
            setEsiProvisionInCtc(backupState.esiProvisionInCtc);
            setEsiProcessOvertime(backupState.esiProcessOvertime);
            setEsiProcessArrear(backupState.esiProcessArrear);

            setEnableGratuity(backupState.enableGratuity);
            setIncludeInCtcGratuity(backupState.includeInCtcGratuity);
            setIncludeGratuityInPayslip(backupState.includeGratuityInPayslip);
            setGratuityMode(backupState.gratuityMode);
            setGratuityCriteria(backupState.gratuityCriteria);
            setSelectedGratuityDepts(backupState.selectedGratuityDepts);
            setGratuityCalculationComponents(backupState.gratuityCalculationComponents);
            setMinServicePeriod(backupState.minServicePeriod);
            setCustomServiceYears(backupState.customServiceYears);
            setGratuityExceptions(backupState.gratuityExceptions);
            setOtherExceptionDetails(backupState.otherExceptionDetails);
            setDeathDisablementServiceType(backupState.deathDisablementServiceType);
            setDeathDisablementMinYears(backupState.deathDisablementMinYears);

            setGratuityProvisionRate(backupState.gratuityProvisionRate);
            setGratuityTenureYears(backupState.gratuityTenureYears);
            setGratuityTenureMonths(backupState.gratuityTenureMonths);
            setGratuityTaxFreeLimit(backupState.gratuityTaxFreeLimit);
            setGratuityEmployeeEligibility(backupState.gratuityEmployeeEligibility);
            setGratuityRoundOff(backupState.gratuityRoundOff);
            setGratuityProrationIncompleteYear(backupState.gratuityProrationIncompleteYear);
            setGratuityWaiveMinServiceDeathDisablement(backupState.gratuityWaiveMinServiceDeathDisablement);
            setGratuityPaymentReminder(backupState.gratuityPaymentReminder);
            setGratuityCalculateProRata(backupState.gratuityCalculateProRata ?? false);
            setIncludeGratuityInProcessedCtc(backupState.includeGratuityInProcessedCtc ?? false);
            setGratuityEffectiveFrom(backupState.gratuityEffectiveFrom);

            setYearsCalculationMode(backupState.yearsCalculationMode);
            setIncludedServicePeriods(backupState.includedServicePeriods);
            setLwpLimitDays(backupState.lwpLimitDays);

            setMaxGratuityType(backupState.maxGratuityType);
            setCustomMaxGratuityAmount(backupState.customMaxGratuityAmount);

            setNominationMandatory(backupState.nominationMandatory);
            setNominationChangeRule(backupState.nominationChangeRule);
            setNomineeCountType(backupState.nomineeCountType);
            setMaxNominees(backupState.maxNominees);
            setNoNominationRule(backupState.noNominationRule);

            setEnableLwf(backupState.enableLwf);
            setLwfState(backupState.lwfState);
            setLwfEstablishmentId(backupState.lwfEstablishmentId);
            setLwfRegistrationDate(backupState.lwfRegistrationDate);
            setLwfProcessBasis(backupState.lwfProcessBasis);
            setLwfProcessBasisType(backupState.lwfProcessBasisType);
            setLwfProcessArrear(backupState.lwfProcessArrear);
            setLwfProcessSettlement(backupState.lwfProcessSettlement);
            setLwfProvisionEmployerCtc(backupState.lwfProvisionEmployerCtc);
            setLwfProvisionCtc(backupState.lwfProvisionCtc);
            setLwfEmployeeContribution(backupState.lwfEmployeeContribution ?? '0');
            setLwfEmployerContribution(backupState.lwfEmployerContribution ?? '0');
            setLwfEffectiveFrom(backupState.lwfEffectiveFrom);
            setEnablePt(backupState.enablePt ?? true);
            setPtState(backupState.ptState);
            setPtNumber(backupState.ptNumber);
            setPtEffectiveFrom(backupState.ptEffectiveFrom);
            setPtProcessArrear(backupState.ptProcessArrear);
            setPtExemptionDisabled(backupState.ptExemptionDisabled);
            setPtExemptionSenior(backupState.ptExemptionSenior);
            setPtExemptionLimit(backupState.ptExemptionLimit);
            setPtMonthlyContribution(backupState.ptMonthlyContribution);
            setEnableNps(backupState.enableNps);
            setNpsRegistrationId(backupState.npsRegistrationId);
            setCboRegistrationNumber(backupState.cboRegistrationNumber);
            setNpsIncludeInEarnings(backupState.npsIncludeInEarnings);
            setNpsDeductionCycle(backupState.npsDeductionCycle);
            setNpsContributionBase(backupState.npsContributionBase);
            setNpsEmpRate(backupState.npsEmpRate);
            setNpsEmprRate(backupState.npsEmprRate);
            setNpsWageCeiling(backupState.npsWageCeiling);
            setNpsIncludeInCtc(backupState.npsIncludeInCtc);
            setNpsIncludeEmployerInPayslip(backupState.npsIncludeEmployerInPayslip);
            setNpsEffectiveFrom(backupState.npsEffectiveFrom);
        }
        setIsEditing(false);
    };

    const toggleGratuityCriteria = (item: string) => {
        if (!isEditing) return;
        setGratuityCriteria(prev =>
            prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
        );
    };

    const toggleGratuityDept = (dept: string) => {
        if (!isEditing) return;
        setSelectedGratuityDepts(prev =>
            prev.includes(dept) ? prev.filter(d => d !== dept) : [...prev, dept]
        );
    };

    const toggleGratuityComponent = (component: string) => {
        if (!isEditing) return;
        setGratuityCalculationComponents(prev =>
            prev.includes(component)
                ? prev.filter(c => c !== component)
                : [...prev, component]
        );
    };

    const toggleGratuityException = (exc: string) => {
        if (!isEditing) return;
        setGratuityExceptions(prev =>
            prev.includes(exc) ? prev.filter(e => e !== exc) : [...prev, exc]
        );
    };

    const toggleIncludedServicePeriod = (period: string) => {
        if (!isEditing) return;
        setIncludedServicePeriods(prev =>
            prev.includes(period) ? prev.filter(p => p !== period) : [...prev, period]
        );
    };

    const showDeathDisablementFields = gratuityExceptions.includes('Death of employee') || gratuityExceptions.includes('Permanent disablement due to accident/disease');


    const getDrawerMeta = (sec: string) => {
        switch (sec) {
            case 'pt': return { title: 'Professional Tax', icon: <Landmark size={18} className="text-sky-600" />, hasToggle: true, enabled: enablePt, toggle: () => setEnablePt(!enablePt) };
            case 'esi': return { title: 'Employee State Insurance (ESI)', icon: <Activity size={18} className="text-sky-600" />, hasToggle: true, enabled: enableEsi, toggle: () => setEnableEsi(!enableEsi) };
            case 'gratuity': return { title: 'Gratuity', icon: <Award size={18} className="text-sky-600" />, hasToggle: true, enabled: enableGratuity, toggle: () => setEnableGratuity(!enableGratuity) };
            case 'lwf': return { title: 'Labour Welfare Fund (LWF)', icon: <Shield size={18} className="text-sky-600" />, hasToggle: true, enabled: enableLwf, toggle: () => setEnableLwf(!enableLwf) };
            case 'nps': return { title: 'National Pension System (NPS)', icon: <Briefcase size={18} className="text-sky-600" />, hasToggle: true, enabled: enableNps, toggle: () => setEnableNps(!enableNps) };
            case 'pf': return { title: 'Provident Fund (PF)', icon: <Shield size={18} className="text-sky-600" />, hasToggle: false };
            case 'tds': return { title: 'TDS', icon: <Calculator size={18} className="text-sky-600" />, hasToggle: false };
            default: return { title: '', icon: null, hasToggle: false };
        }
    };

    const getSectionVersions = (sec: StatutorySectionKey): AuditVersionEntry[] => {
        const saved = auditHistory[sec];
        if (Array.isArray(saved) && saved.length > 0) {
            return [...saved].sort((a, b) => (b.version || 0) - (a.version || 0));
        }

        const currentConfig: Record<string, any> = sec === 'pf'
            ? pfConfigSnapshot
            : sec === 'tds'
                ? tdsConfigSnapshot
                : {
                    enableEsi, esiNumber, esiEstablishmentName, esiCoverageDate, esiEffectiveFrom, esiEmpRate, esiEmprRate, includeEmprContriEsi, esiMappedComponents, esiMaxMonthlySalary, allowEsiOverride, esiRoundOff, esiNegativeArrearImpact, esiProvisionInCtc, esiProcessOvertime, esiProcessArrear,
                    enableGratuity, includeInCtcGratuity, includeGratuityInPayslip, gratuityMode, gratuityCriteria, selectedGratuityDepts, gratuityCalculationComponents, minServicePeriod, customServiceYears, gratuityTenureYears, gratuityTenureMonths, gratuityProvisionRate, gratuityTaxFreeLimit, customMaxGratuityAmount, gratuityEmployeeEligibility, gratuityRoundOff, gratuityProrationIncompleteYear, gratuityWaiveMinServiceDeathDisablement, gratuityPaymentReminder, gratuityCalculateProRata, includeGratuityInProcessedCtc, gratuityEffectiveFrom,
                    enableLwf, lwfState, lwfEstablishmentId, lwfRegistrationDate, lwfProcessBasis, lwfProcessBasisType, lwfProcessArrear, lwfProcessSettlement, lwfProvisionEmployerCtc, lwfProvisionCtc, lwfEmployeeContribution, lwfEmployerContribution, lwfEffectiveFrom,
                    enablePt, ptState, ptNumber, ptEffectiveFrom, ptProcessArrear, ptExemptionDisabled, ptExemptionSenior, ptExemptionLimit, ptMonthlyContribution,
                    enableNps, npsRegistrationId, cboRegistrationNumber, npsIncludeInEarnings, npsDeductionCycle, npsContributionBase, npsEmpRate, npsEmprRate, npsWageCeiling, npsIncludeInCtc, npsIncludeEmployerInPayslip, npsEffectiveFrom,
                };

        const effMap: Record<StatutorySectionKey, string> = {
            pt: ptEffectiveFrom,
            esi: esiEffectiveFrom,
            gratuity: gratuityEffectiveFrom,
            lwf: lwfEffectiveFrom,
            nps: npsEffectiveFrom,
            pf: pfConfigSnapshot.pfEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM,
            tds: tdsConfigSnapshot.tdsEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM,
        };
        const meta = sectionMeta[sec];

        return [{
            id: `${sec}-baseline-v1`,
            version: 1,
            effectiveFrom: effMap[sec] || DEFAULT_EFFECTIVE_FROM,
            updatedBy: meta?.updatedBy || DEFAULT_UPDATED_BY,
            updatedAt: '',
            updatedAtLabel: meta?.updatedOn || DEFAULT_UPDATED_ON,
            changeSummary: 'Current Configuration',
            fields: buildSectionFields(sec, currentConfig, orgTaxSnapshot),
        }];
    };

    const openAuditHistory = (sec: StatutorySectionKey) => {
        setEditingSection(null);
        const versions = getSectionVersions(sec);
        setSelectedVersionId(versions[0]?.id || null);
        setHistorySection(sec);
    };

    return (
        <div className="h-full overflow-y-auto bg-[#F8FAFC]">
            <div className="p-4 lg:p-8 w-full space-y-5 animate-in fade-in duration-300 pb-20">
                {/* Header with Title & Business Unit selector */}
                <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-bold text-slate-800 tracking-tight">Statutory Settings</h2>
                    <div className="relative">
                        <select
                            value={selectedTarget}
                            onChange={(e) => {
                                setEditingSection(null);
                                setSelectedTarget(e.target.value);
                            }}
                            className="pl-3.5 pr-9 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none shadow-2xs min-w-[160px]"
                        >
                            <optgroup label="Business Units">
                                {BUSINESS_UNITS.map(bu => (
                                    <option key={bu} value={`bu:${bu}`}>{bu}</option>
                                ))}
                            </optgroup>
                        </select>
                        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                    </div>
                </div>

                {/* Merged Statutory Settings Table */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-medium text-slate-500">
                                    <th className="px-6 py-3.5">Section</th>
                                    <th className="px-6 py-3.5">Last Update By</th>
                                    <th className="px-6 py-3.5 text-right w-28"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {STATUTORY_ROWS.map((row) => {
                                    const meta = sectionMeta[row.key];
                                    return (
                                        <tr key={row.key} className="hover:bg-slate-50/60 transition-colors">
                                            <td className="px-6 py-4 text-sm font-semibold text-slate-800">{row.label}</td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-slate-700">{meta?.updatedBy || DEFAULT_UPDATED_BY}</div>
                                                <div className="text-xs text-slate-400 tabular-nums mt-0.5">{meta?.updatedOn || DEFAULT_UPDATED_ON}</div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="inline-flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => openAuditHistory(row.key)}
                                                        title={`Audit History - ${row.label}`}
                                                        aria-label={`Audit History ${row.label}`}
                                                        className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors inline-flex items-center justify-center"
                                                    >
                                                        <AuditHistoryIcon size={16} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setHistorySection(null);
                                                            if (row.key === 'pf' || row.key === 'tds') {
                                                                setEditingSection(row.key);
                                                            } else {
                                                                handleEdit();
                                                                setEditingSection(row.key);
                                                            }
                                                        }}
                                                        title={`Edit ${row.label}`}
                                                        aria-label={`Edit ${row.label}`}
                                                        className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors inline-flex items-center justify-center"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Right Side Drawer Panel */}
            {editingSection && (
                <div
                    className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[1px] flex justify-end animate-in fade-in duration-200"
                    onClick={() => {
                        if (editingSection === 'pf' || editingSection === 'tds') {
                            setEditingSection(null);
                        } else {
                            handleCancel();
                        }
                    }}
                >
                    <div
                        className="w-full max-w-4xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {(editingSection === 'pf' || editingSection === 'tds') ? (
                            <PfTdsSettings
                                userRole={userRole}
                                drawerSection={editingSection}
                                target={selectedTarget}
                                onClose={() => setEditingSection(null)}
                                onSaved={(sec, iso) => {
                                    setSectionMeta(prev => ({
                                        ...prev,
                                        [sec]: {
                                            updatedBy: DEFAULT_UPDATED_BY,
                                            updatedOn: formatAuditTimestamp(iso),
                                        },
                                    }));
                                    fetchSettings();
                                    setEditingSection(null);
                                }}
                            />
                        ) : (() => {
                            const dm = getDrawerMeta(editingSection);
                            return (
                                <>
                                    {/* Drawer Header */}
                                    <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
                                        <div className="flex items-center gap-3">
                                            {dm.icon}
                                            <h3 className="text-base font-bold text-slate-800">{dm.title}</h3>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            {dm.hasToggle && (
                                                <label className="flex items-center gap-2.5 cursor-pointer">
                                                    <span className="text-xs font-medium text-slate-600">Enable</span>
                                                    <input type="checkbox" checked={dm.enabled} onChange={dm.toggle} className="sr-only peer" />
                                                    <div className="relative w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-600"></div>
                                                </label>
                                            )}
                                            <button
                                                type="button"
                                                onClick={handleCancel}
                                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                                                aria-label="Close drawer"
                                            >
                                                <X size={18} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Drawer Body */}
                                    <div className="flex-1 overflow-y-auto overflow-x-hidden p-6 space-y-6">
                                        {editingSection === 'esi' && (
                                            <div className="space-y-6">
                        <p className="text-sm text-slate-500 -mt-2 mb-6">
                            Organisations having 10 or more employees must register for Employee State Insurance (ESI). This scheme provides cash allowances and medical benefits for employees whose monthly salary is less than ₹{esiMaxMonthlySalary}. If the employee gets a salary revision which increases their monthly salary above ₹{esiMaxMonthlySalary}, they would have to continue making ESI contributions till the end of the contribution period in which the salary was revised (April-September or October-March).
                        </p>

                        {enableEsi && (
                            <div className="space-y-8 animate-in fade-in">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-8">
                                        <div className="max-w-xs w-full">
                                            <label className="block text-sm font-bold text-slate-700 mb-2">ESIC Employer Code/Insurance Number <span className="text-rose-500">*</span></label>
                                            <input
                                                type="text"
                                                value={esiNumber}
                                                onChange={(e) => setEsiNumber(e.target.value)}
                                                disabled={!isEditing}
                                                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed font-mono"
                                            />
                                        </div>
                                        <div className="max-w-xs w-full">
                                            <label className="block text-sm font-bold text-slate-700 mb-2">Date of Coverage / Applicability Date <span className="text-rose-500">*</span></label>
                                            <input
                                                type="date"
                                                value={esiCoverageDate}
                                                onChange={(e) => setEsiCoverageDate(e.target.value)}
                                                disabled={!isEditing}
                                                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                            />
                                        </div>
                                         <div className="max-w-xs w-full">
                                             <label className="block text-sm font-bold text-slate-700 mb-2">Monthly gross salary eligible for ESI <span className="text-rose-500">*</span></label>
                                             <div className="relative">
                                                 <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">₹</div>
                                                 <input
                                                     type="text"
                                                     value={esiMaxMonthlySalary}
                                                     onChange={(e) => setEsiMaxMonthlySalary(e.target.value)}
                                                     disabled={!isEditing}
                                                     className="w-full pl-8 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 font-bold focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                                 />
                                             </div>
                                         </div>
                                         <div className="max-w-xs w-full">
                                             <label className="block text-sm font-bold text-slate-700 mb-2">Effective From <span className="text-rose-500">*</span></label>
                                             <input
                                                 type="date"
                                                 value={esiEffectiveFrom}
                                                 onChange={(e) => setEsiEffectiveFrom(e.target.value)}
                                                 disabled={!isEditing}
                                                 className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                             />
                                         </div>
                                     </div>
                                    <div className="space-y-8">
                                        <div className="max-w-xs w-full">
                                            <label className="block text-sm font-bold text-slate-700 mb-2">Establishment Name <span className="text-rose-500">*</span></label>
                                            <input
                                                type="text"
                                                value={esiEstablishmentName}
                                                onChange={(e) => setEsiEstablishmentName(e.target.value)}
                                                disabled={!isEditing}
                                                placeholder="Enter Establishment Name"
                                                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                            />
                                        </div>
                                        <div className="max-w-xs w-full">
                                            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-1">
                                                Deduction Cycle
                                                <div className="group relative inline-block">
                                                    <Info size={14} className="text-slate-400 cursor-help" />
                                                    <div className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 text-center leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                        Employee State Insurance (ESI) contribution for each month should be deposited to the Employee State Insurance Corporation (ESIC) within the 21st of the following month.
                                                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                                                    </div>
                                                </div>
                                            </label>
                                            <input type="text" value="Monthly" disabled className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-lg text-sm text-slate-500 cursor-not-allowed" />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-6">
                                    <div className="max-w-xs w-full">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Employees' Contribution <span className="text-rose-500">*</span></label>
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="text"
                                                value={esiEmpRate}
                                                onChange={(e) => setEsiEmpRate(e.target.value)}
                                                disabled={!isEditing}
                                                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                            />
                                            <span className="text-sm text-slate-600 whitespace-nowrap">of Gross</span>
                                        </div>
                                        <p className="mt-2 text-xs text-slate-500 leading-relaxed italic">
                                            If daily average wage ≤ ₹176 (approx. monthly ₹5,280–₹5,500 depending on days), employee is exempt from contributing 0.75%, but employer still pays 3.25%.
                                        </p>
                                        <button
                                            onClick={() => setShowContributionModal(true)}
                                            className="mt-4 px-3 py-1.5 bg-sky-50 text-sky-700 border border-sky-100 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-sky-100 transition-all flex items-center gap-2 shadow-sm"
                                        >
                                            <Calendar size={14} />
                                            Contribution Period
                                        </button>
                                    </div>
                                    <div className="max-w-xs w-full">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Employer's Contribution <span className="text-rose-500">*</span></label>
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="text"
                                                value={esiEmprRate}
                                                onChange={(e) => setEsiEmprRate(e.target.value)}
                                                disabled={!isEditing}
                                                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                            />
                                            <span className="text-sm text-slate-600 whitespace-nowrap">of Gross</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6 pt-2">
                                            {/* Hide as per request: Round off settings */}
                                            {false && (
                                            <>
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Round off settings <span className="text-rose-500">*</span></h4>
                                                <div className="group relative inline-block">
                                                    <Info size={14} className="text-slate-400 cursor-help hover:text-purple-500 transition-colors" />
                                                    <div className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-slate-800 text-white text-[11px] rounded-xl shadow-xl z-50 animate-in fade-in zoom-in-95 duration-200 font-normal normal-case whitespace-normal">
                                                        <div className="space-y-1.5 leading-relaxed text-left">
                                                            <p><span className="font-bold text-purple-300">Floor:</span> Rounds decimals down to the nearest whole number (e.g. 3.7 to 3)</p>
                                                            <p><span className="font-bold text-purple-300">Ceiling:</span> Rounds decimals up to the nearest whole number (e.g. 3.2 to 4)</p>
                                                        </div>
                                                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-slate-800" />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-6 pt-2">
                                                <label className="flex items-center gap-2 cursor-pointer group">
                                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${esiRoundOff === 'floor' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white group-hover:border-slate-400'}`}>
                                                        {esiRoundOff === 'floor' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                                    </div>
                                                    <input type="radio" className="hidden" name="esiRoundOff" value="floor" checked={esiRoundOff === 'floor'} onChange={() => isEditing && setEsiRoundOff('floor')} disabled={!isEditing} />
                                                    <span className={`text-sm font-semibold transition-colors ${esiRoundOff === 'floor' ? 'text-slate-900' : 'text-slate-500 group-hover:text-slate-600'}`}>Floor</span>
                                                </label>
                                                <label className="flex items-center gap-2 cursor-pointer group">
                                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${esiRoundOff === 'ceiling' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white group-hover:border-slate-400'}`}>
                                                        {esiRoundOff === 'ceiling' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                                    </div>
                                                    <input type="radio" className="hidden" name="esiRoundOff" value="ceiling" checked={esiRoundOff === 'ceiling'} onChange={() => isEditing && setEsiRoundOff('ceiling')} disabled={!isEditing} />
                                                    <span className={`text-sm font-semibold transition-colors ${esiRoundOff === 'ceiling' ? 'text-slate-900' : 'text-slate-500 group-hover:text-slate-600'}`}>Ceiling</span>
                                                </label>
                                            </div>
                                            </>
                                            )}
                                    

                                    <label className="flex items-start gap-3 cursor-pointer group pt-2">
                                        <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${includeEmprContriEsi ? 'bg-sky-600 border-sky-600' : 'border-slate-300 bg-white'}`}>
                                            {includeEmprContriEsi && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={includeEmprContriEsi} onChange={() => isEditing && setIncludeEmprContriEsi(!includeEmprContriEsi)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Include employer's contribution in employee's CTC</span>
                                    </label>

                                    {includeEmprContriEsi && (
                                        <label className="flex items-start gap-3 cursor-pointer group pt-2 ml-8 animate-in fade-in slide-in-from-top-2">
                                            <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${esiProvisionInCtc ? 'bg-sky-600 border-sky-600' : 'border-slate-300 bg-white'}`}>
                                                {esiProvisionInCtc && <Check size={14} className="text-white stroke-[3]" />}
                                            </div>
                                            <input type="checkbox" className="hidden" checked={esiProvisionInCtc} onChange={() => isEditing && setEsiProvisionInCtc(!esiProvisionInCtc)} disabled={!isEditing} />
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">
                                                        {userRole === 'HR_MANAGER' ? 'Include employer ESI in payslip' : 'Do you want to provision employer ESI in CTC?'}
                                                    </span>
                                                    <div className="group relative inline-block">
                                                        <Info size={14} className="text-slate-400 cursor-help" />
                                                        <div className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-80 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 text-left leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                            When enabled, the employer's ESI contribution (3.25% of gross salary) is included as part of the employee's CTC package. This ensures the total cost-to-company reflects the actual expense borne by the employer.
                                                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </label>
                                    )}

                                    <label className="flex items-start gap-3 cursor-pointer group pt-2">
                                        <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${esiNegativeArrearImpact ? 'bg-sky-600 border-sky-600' : 'border-slate-300 bg-white'}`}>
                                            {esiNegativeArrearImpact && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={esiNegativeArrearImpact} onChange={() => isEditing && setEsiNegativeArrearImpact(!esiNegativeArrearImpact)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Enable the impact of negative arrear on ESI.</span>
                                        <div className="group relative inline-block">
                                            <Info size={14} className="text-slate-400 cursor-help" />
                                            <div className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-80 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 text-left leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                Example:<br/>
                                                Gross Salary (current month) = ₹18,000<br/>
                                                Negative Arrear (recovery) = ₹2,000<br/>
                                                Adjusted Gross = ₹16,000<br/><br/>
                                                If Yes → ESI = ₹16,000 × 0.75% = ₹120<br/>
                                                If No → ESI = ₹18,000 × 0.75% = ₹135
                                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                                            </div>
                                        </div>
                                    </label>

                                    <label className="flex items-start gap-3 cursor-pointer group pt-2">
                                        <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${esiProcessOvertime ? 'bg-sky-600 border-sky-600' : 'border-slate-300 bg-white'}`}>
                                            {esiProcessOvertime && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={esiProcessOvertime} onChange={() => isEditing && setEsiProcessOvertime(!esiProcessOvertime)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Process ESI on overtime</span>
                                    </label>

                                    <label className="flex items-start gap-3 cursor-pointer group pt-2">
                                        <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${esiProcessArrear ? 'bg-sky-600 border-sky-600' : 'border-slate-300 bg-white'}`}>
                                            {esiProcessArrear && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={esiProcessArrear} onChange={() => isEditing && setEsiProcessArrear(!esiProcessArrear)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Process ESI on arrear</span>
                                    </label>

                                    <label className="flex items-start gap-3 cursor-pointer group pt-2">
                                        <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${allowEsiOverride ? 'bg-sky-600 border-sky-600' : 'border-slate-300 bg-white'}`}>
                                            {allowEsiOverride && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={allowEsiOverride} onChange={() => isEditing && setAllowEsiOverride(!allowEsiOverride)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Allow overriding of ESI at salary structure level.</span>
                                    </label>

                                    {userRole !== 'HR_MANAGER' && (
                                        <div className="bg-orange-50/50 border border-orange-100 rounded-xl p-6 mt-4">
                                            <p className="text-sm text-slate-700 leading-relaxed">
                                                <span className="font-bold">Note:</span> ESI deductions will be made only if the employee’s monthly salary is less than or equal to ₹{esiMaxMonthlySalary}. If the employee gets a salary revision which increases their monthly salary above ₹{esiMaxMonthlySalary}, they would have to continue making ESI contributions till the end of the contribution period in which the salary was revised (April-September or October-March).
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                                                {!enableEsi && (
                                                    <div className="p-6 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                                                        Employee State Insurance (ESI) is currently disabled. Toggle Enable above to configure settings.
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {editingSection === 'gratuity' && (
                                            <div className="space-y-6">
                        <p className="text-sm text-slate-500 -mt-2 mb-6">
                            The Payment of Gratuity Act, 1972 is applicable to establishments with 10 or more employees. It is a lump-sum payment made by the employer as a mark of recognition for the service rendered by the employee.
                        </p>

                                {enableGratuity && (
                                    <div className="space-y-10 animate-in fade-in">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                            {/* Gratuity provision rate */}
                                            <div className="space-y-2">
                                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                                    {userRole === 'HR_MANAGER' ? 'Gratuity provision rate (%)' : 'Gratuity provision rate (% per year)'} <span className="text-rose-500">*</span>
                                                </label>
                                                <div className="relative max-w-[240px]">
                                                    <input
                                                        type="text"
                                                        value={gratuityProvisionRate}
                                                        onChange={(e) => {
                                                            const val = e.target.value.replace(/[^\d.]/g, '');
                                                            if (val === '' || !isNaN(Number(val))) {
                                                                setGratuityProvisionRate(val);
                                                            }
                                                        }}
                                                        disabled={!isEditing}
                                                        placeholder="Enter %"
                                                        className="w-full px-4 py-3 border border-slate-200 rounded-xl text-lg font-bold text-slate-700 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 shadow-sm"
                                                    />
                                                    {userRole !== 'HR_MANAGER' && (
                                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">%</div>
                                                    )}
                                                </div>
                                            </div>

                                             {/* Gratuity Effective From */}
                                             <div className="space-y-2">
                                                 <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Effective From <span className="text-rose-500">*</span></label>
                                                 <input
                                                     type="date"
                                                     value={gratuityEffectiveFrom}
                                                     onChange={(e) => setGratuityEffectiveFrom(e.target.value)}
                                                     disabled={!isEditing}
                                                     className="w-full px-4 py-3 border border-slate-200 rounded-xl text-lg font-bold text-slate-700 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 shadow-sm"
                                                 />
                                             </div>

                                             {/* Tenure for gratuity applicability */}
                                            <div className="space-y-4">
                                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">Tenure for gratuity applicability</label>
                                                <div className="grid grid-cols-2 gap-6">
                                                    <div className="space-y-2">
                                                        <label className="block text-[10px] font-bold text-slate-500"><span className="text-rose-500">*</span> Year</label>
                                                        <div className="relative">
                                                            <input
                                                                type="text"
                                                                value={gratuityTenureYears}
                                                                onChange={(e) => {
                                                                    const val = e.target.value.replace(/[^\d]/g, '');
                                                                    setGratuityTenureYears(val);
                                                                }}
                                                                disabled={!isEditing}
                                                                placeholder="Enter years"
                                                                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-lg font-bold text-slate-800 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-sm disabled:bg-slate-50 border-b-2 border-b-slate-300"
                                                            />
                                                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm pointer-events-none">Years</div>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-2">
                                                        <label className="block text-[10px] font-bold text-slate-500"><span className="text-rose-500">*</span> Month</label>
                                                        <div className="relative">
                                                            <input
                                                                type="text"
                                                                value={gratuityTenureMonths}
                                                                onChange={(e) => {
                                                                    const val = e.target.value.replace(/[^\d]/g, '');
                                                                    setGratuityTenureMonths(val);
                                                                }}
                                                                disabled={!isEditing}
                                                                placeholder="Enter months"
                                                                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-lg font-bold text-slate-800 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-sm disabled:bg-slate-50 border-b-2 border-b-slate-300"
                                                            />
                                                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm pointer-events-none">Months</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Gratuity Formula Button */}
                                        <div className="pt-4 flex justify-end">
                                            <button 
                                                type="button"
                                                onClick={() => setShowGratuityFormulaModal(true)}
                                                className="text-sky-600 hover:text-sky-700 text-xs font-bold underline flex items-center gap-1"
                                            >
                                                Gratuity Formula
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-8 border-t border-slate-300">
                                            {/* Tax-free gratuity limit (₹) */}
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-2">
                                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">Tax-free gratuity limit (₹) <span className="text-rose-500">*</span></label>
                                                    <div className="group relative inline-block">
                                                        <Info size={14} className="text-slate-400 cursor-help hover:text-purple-500 transition-colors" />
                                                        <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-72 p-3 bg-slate-800 text-white text-[11px] rounded-xl shadow-xl z-50 animate-in fade-in zoom-in-95 duration-200 font-normal normal-case whitespace-normal border border-slate-700">
                                                            Tax Exemption: Up to ₹20 lakhs of gratuity is tax-free for non-government employees as per the GRATUITY Act.
                                                            <div className="absolute top-full left-4 border-[6px] border-transparent border-t-slate-800" />
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="max-w-xs relative">
                                                    {userRole !== 'HR_MANAGER' && (
                                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">₹</div>
                                                    )}
                                                    <input 
                                                        type="text"
                                                        value={gratuityTaxFreeLimit}
                                                        onChange={(e) => {
                                                            const raw = e.target.value.replace(/[^\d]/g, '');
                                                            const formatted = raw ? parseInt(raw).toLocaleString('en-IN') : '';
                                                            setGratuityTaxFreeLimit(formatted);
                                                        }}
                                                        disabled={!isEditing}
                                                        className={`w-full pr-4 py-3 bg-white border border-slate-200 rounded-xl text-lg font-black text-slate-800 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 shadow-sm transition-all ${
                                                            userRole === 'HR_MANAGER' ? 'pl-4' : 'pl-10'
                                                        }`}
                                                        placeholder="Enter Limit"
                                                    />
                                                </div>
                                            </div>

                                            {/* Employee Eligibility */}
                                            <div className="space-y-4">
                                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">Employee Eligibility <span className="text-rose-500">*</span></label>
                                                <div className="flex flex-wrap gap-x-8 gap-y-4 pt-2">
                                                    {['Probation', 'Confirmed', 'Notice Period', 'Intern'].map((item) => (
                                                        <label key={item} className="flex items-center gap-2.5 cursor-pointer group">
                                                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${gratuityEmployeeEligibility.includes(item) ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                                                {gratuityEmployeeEligibility.includes(item) && <Check size={14} className="text-white stroke-[3]" />}
                                                            </div>
                                                            <input 
                                                                type="checkbox" 
                                                                className="hidden" 
                                                                checked={gratuityEmployeeEligibility.includes(item)}
                                                                onChange={() => {
                                                                    if (!isEditing) return;
                                                                    setGratuityEmployeeEligibility(prev => 
                                                                        prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
                                                                    );
                                                                }}
                                                                disabled={!isEditing}
                                                            />
                                                            <span className={`text-sm font-semibold transition-colors ${gratuityEmployeeEligibility.includes(item) ? 'text-slate-900' : 'text-slate-500 group-hover:text-slate-600'}`}>{item}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Hide as per request: Round Off Setting */}
                                        {false && (
                                        <div className="space-y-4 pt-8 border-t border-slate-300">
                                            <div className="flex items-center gap-2">
                                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">Round Off Setting <span className="text-rose-500">*</span></label>
                                                <div className="group relative inline-block">
                                                    <Info size={14} className="text-slate-400 cursor-help hover:text-purple-500 transition-colors" />
                                                    <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-72 p-3 bg-slate-800 text-white text-[11px] rounded-xl shadow-xl z-50 animate-in fade-in zoom-in-95 duration-200 font-normal normal-case whitespace-normal border border-slate-700">
                                                        <div className="space-y-1.5 leading-relaxed text-left border border-slate-700">
                                                            <p><span className="font-bold text-purple-300">Floor:</span> Rounds decimals down to the nearest whole number (e.g. 3.7 to 3)</p>
                                                            <p><span className="font-bold text-purple-300">Ceiling:</span> Rounds decimals up to the nearest whole number (e.g. 3.2 to 4)</p>
                                                        </div>
                                                        <div className="absolute top-full left-4 border-[6px] border-transparent border-t-slate-800" />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-8 pt-1">
                                                {['Floor', 'Ceiling'].map((option) => (
                                                    <label key={option} className="flex items-center gap-2.5 cursor-pointer group">
                                                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${gratuityRoundOff === option.toLowerCase() ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white group-hover:border-slate-400'}`}>
                                                            {gratuityRoundOff === option.toLowerCase() && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                                        </div>
                                                        <input 
                                                            type="radio" 
                                                            className="hidden" 
                                                            name="gratuityRoundOff"
                                                            value={option.toLowerCase()}
                                                            checked={gratuityRoundOff === option.toLowerCase()}
                                                            onChange={() => isEditing && setGratuityRoundOff(option.toLowerCase() as 'floor' | 'ceiling')}
                                                            disabled={!isEditing}
                                                        />
                                                        <span className={`text-sm font-semibold transition-colors ${gratuityRoundOff === option.toLowerCase() ? 'text-slate-900' : 'text-slate-500 group-hover:text-slate-600'}`}>{option}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                        )}
 
                                 {/* Include Gratuity in CTC */}
                                 <div className="pt-8 border-t border-slate-300">
                                     <label className="flex items-center gap-3 cursor-pointer group w-fit">
                                         <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${includeInCtcGratuity ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                             {includeInCtcGratuity && <Check size={14} className="text-white stroke-[3]" />}
                                         </div>
                                         <input 
                                             type="checkbox" 
                                             className="hidden" 
                                             checked={includeInCtcGratuity} 
                                             onChange={() => isEditing && setIncludeInCtcGratuity(!includeInCtcGratuity)} 
                                             disabled={!isEditing} 
                                         />
                                         <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Include Gratuity in employee's CTC</span>
                                     </label>
                                     {includeInCtcGratuity && userRole === 'HR_MANAGER' && (
                                         <div className="mt-4 ml-8 animate-in fade-in slide-in-from-top-2">
                                             <label className="flex items-center gap-3 cursor-pointer group w-fit">
                                                 <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${includeGratuityInPayslip ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                                     {includeGratuityInPayslip && <Check size={14} className="text-white stroke-[3]" />}
                                                 </div>
                                                 <input 
                                                     type="checkbox" 
                                                     className="hidden" 
                                                     checked={includeGratuityInPayslip} 
                                                     onChange={() => isEditing && setIncludeGratuityInPayslip(!includeGratuityInPayslip)} 
                                                     disabled={!isEditing} 
                                                 />
                                                 <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Include Gratuity's contribution in payslip</span>
                                             </label>
                                         </div>
                                     )}
                                 </div>

                                 {/* Proration for Incomplete Year of Service */}
                                 <div className="mt-8">
                                     <label className="flex items-center gap-3 cursor-pointer group w-fit">
                                         <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${gratuityProrationIncompleteYear ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                             {gratuityProrationIncompleteYear && <Check size={14} className="text-white stroke-[3]" />}
                                         </div>
                                         <input
                                             type="checkbox"
                                             className="hidden"
                                             checked={gratuityProrationIncompleteYear}
                                             onChange={() => isEditing && setGratuityProrationIncompleteYear(!gratuityProrationIncompleteYear)}
                                             disabled={!isEditing}
                                         />
                                         <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors flex items-center gap-2">
                                             Proration for Incomplete Year of Service
                                             <div className="group relative inline-block">
                                                 <Info size={14} className="text-slate-400 cursor-help" />
                                                 <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-80 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                     If an employee has completed more than 6 months in their last year of service, it is treated as a full year for gratuity calculation as per the Payment of Gratuity Act, 1972. Example: Service of 7 Years 8 Months → counted as 8 Years since 8 months exceeds 6 months. Service of 7 Years 4 Months → counted as 7 Years since 4 months is below 6 months. Enable is recommended as this is mandated by the Gratuity Act.
                                                     <div className="absolute top-full left-4 border-4 border-transparent border-t-slate-800"></div>
                                                 </div>
                                             </div>
                                         </span>
                                     </label>
                                 </div>
 
                                 {/* Waive Minimum Service Requirement on Death or Disablement */}
                                 <div className="mt-6">
                                     <label className="flex items-center gap-3 cursor-pointer group w-fit">
                                         <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${gratuityWaiveMinServiceDeathDisablement ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                             {gratuityWaiveMinServiceDeathDisablement && <Check size={14} className="text-white stroke-[3]" />}
                                         </div>
                                         <input
                                             type="checkbox"
                                             className="hidden"
                                             checked={gratuityWaiveMinServiceDeathDisablement}
                                             onChange={() => isEditing && setGratuityWaiveMinServiceDeathDisablement(!gratuityWaiveMinServiceDeathDisablement)}
                                             disabled={!isEditing}
                                         />
                                         <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors flex items-center gap-2">
                                             Waive Minimum Service Requirement on Death or Disablement
                                             <div className="group relative inline-block">
                                                 <Info size={14} className="text-slate-400 cursor-help" />
                                                 <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-80 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                     As per the Payment of Gratuity Act, 1972, the minimum 5-year service requirement is waived in cases of an employee's death or permanent disablement due to accident or illness. If enabled, gratuity is paid to the nominee or legal heir even if the employee has not completed 5 years of service. Non-compliance in death or disablement cases is a serious legal violation under the Act. Enable is strongly recommended.
                                                     <div className="absolute top-full left-4 border-4 border-transparent border-t-slate-800"></div>
                                                 </div>
                                             </div>
                                         </span>
                                     </label>
                                 </div>
 
                                 {/* Gratuity Payment Due Reminder */}
                                 <div className="mt-6">
                                     <label className="flex items-center gap-3 cursor-pointer group w-fit">
                                         <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${gratuityPaymentReminder ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                             {gratuityPaymentReminder && <Check size={14} className="text-white stroke-[3]" />}
                                         </div>
                                         <input
                                             type="checkbox"
                                             className="hidden"
                                             checked={gratuityPaymentReminder}
                                             onChange={() => isEditing && setGratuityPaymentReminder(!gratuityPaymentReminder)}
                                             disabled={!isEditing}
                                         />
                                         <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors flex items-center gap-2">
                                             Gratuity Payment Due Reminder
                                             <div className="group relative inline-block">
                                                 <Info size={14} className="text-slate-400 cursor-help" />
                                                 <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-80 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                     As per the Payment of Gratuity Act, 1972, the employer must pay gratuity within 30 days from the date it becomes payable upon resignation, retirement, death, or disablement. When enabled, the system will trigger an alert to the HR team when gratuity payment is due within 30 days of an employee's exit date.
                                                     <div className="absolute top-full left-4 border-4 border-transparent border-t-slate-800"></div>
                                                 </div>
                                             </div>
                                         </span>
                                     </label>
                                 </div>
 
                                 {/* Calculate on pro-rata basis */}
                                 <div className="mt-6">
                                     <label className="flex items-center gap-3 cursor-pointer group w-fit">
                                         <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${gratuityCalculateProRata ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                             {gratuityCalculateProRata && <Check size={14} className="text-white stroke-[3]" />}
                                         </div>
                                         <input
                                             type="checkbox"
                                             className="hidden"
                                             checked={gratuityCalculateProRata}
                                             onChange={() => isEditing && setGratuityCalculateProRata(!gratuityCalculateProRata)}
                                             disabled={!isEditing}
                                         />
                                         <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">
                                             Calculate on pro-rata basis
                                         </span>
                                     </label>
                                 </div>

                                 {/* Include gratuity in processed CTC */}
                                 <div className="mt-6">
                                     <label className="flex items-center gap-3 cursor-pointer group w-fit">
                                         <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${includeGratuityInProcessedCtc ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                             {includeGratuityInProcessedCtc && <Check size={14} className="text-white stroke-[3]" />}
                                         </div>
                                         <input
                                             type="checkbox"
                                             className="hidden"
                                             checked={includeGratuityInProcessedCtc}
                                             onChange={() => isEditing && setIncludeGratuityInProcessedCtc(!includeGratuityInProcessedCtc)}
                                             disabled={!isEditing}
                                         />
                                         <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors flex items-center gap-2">
                                             Include gratuity in processed CTC
                                             <div className="group relative inline-block">
                                                 <Info size={14} className="text-slate-400 cursor-help" />
                                                 <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-80 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                     When enabled, the gratuity amount calculated during the payroll run is included in the employee's processed CTC.
                                                     <div className="absolute top-full left-4 border-4 border-transparent border-t-slate-800"></div>
                                                 </div>
                                             </div>
                                         </span>
                                     </label>
                                 </div>

                                 {/* Nomination Configuration */}

                            </div>
                        )}
                                                {!enableGratuity && (
                                                    <div className="p-6 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                                                        Gratuity is currently disabled. Toggle Enable above to configure settings.
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {editingSection === 'lwf' && (
                                            <div className="space-y-6">
                        {enableLwf && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in">
                                <div className="max-w-xs">
                                    <label className="block text-sm font-bold text-slate-700 mb-2">State <span className="text-rose-500">*</span></label>
                                    <div className="relative">
                                        <select
                                            value={lwfState}
                                            onChange={(e) => setLwfState(e.target.value)}
                                            disabled={!isEditing}
                                            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 appearance-none focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed bg-white"
                                        >
                                            {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                    </div>
                                </div>
                                <div className="max-w-xs">
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Deduction Cycle</label>
                                    <input type="text" value="Half Yearly" disabled className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-lg text-sm text-slate-500 cursor-not-allowed" />
                                </div>
                                <div className="max-w-xs">
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Establishment ID <span className="text-rose-500">*</span></label>
                                    <input
                                        type="text"
                                        value={lwfEstablishmentId}
                                        onChange={(e) => setLwfEstablishmentId(e.target.value)}
                                        disabled={!isEditing}
                                        placeholder="Enter Establishment ID"
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                    />
                                </div>
                                <div className="max-w-xs">
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Registration Date <span className="text-rose-500">*</span></label>
                                    <input
                                        type="date"
                                        value={lwfRegistrationDate}
                                        onChange={(e) => setLwfRegistrationDate(e.target.value)}
                                        disabled={!isEditing}
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                    />
                                 </div>
                                 <div className="max-w-xs">
                                     <label className="block text-sm font-bold text-slate-700 mb-2">Effective From <span className="text-rose-500">*</span></label>
                                     <input
                                         type="date"
                                         value={lwfEffectiveFrom}
                                         onChange={(e) => setLwfEffectiveFrom(e.target.value)}
                                         disabled={!isEditing}
                                         className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                     />
                                 </div>
                                 <div className="max-w-xs">
                                     <label className="block text-sm font-bold text-slate-700 mb-2">Employee's Contribution</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="1000"
                                        step="0.01"
                                        value={lwfEmployeeContribution}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (val === '') {
                                                setLwfEmployeeContribution('');
                                                return;
                                            }
                                            let num = parseFloat(val);
                                            if (isNaN(num)) return;
                                            if (num < 0) num = 0;
                                            if (num > 1000) num = 1000;
                                            const dotIndex = val.indexOf('.');
                                            if (dotIndex !== -1 && val.length - dotIndex - 1 > 2) {
                                                setLwfEmployeeContribution(num.toFixed(2));
                                            } else {
                                                setLwfEmployeeContribution(val);
                                            }
                                        }}
                                        onBlur={() => {
                                            if (lwfEmployeeContribution === '') {
                                                setLwfEmployeeContribution('0');
                                            } else {
                                                setLwfEmployeeContribution(parseFloat(lwfEmployeeContribution).toString());
                                            }
                                        }}
                                        disabled={!isEditing}
                                        placeholder="Enter contribution"
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                    />
                                </div>
                                <div className="max-w-xs">
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Employer's Contribution</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="1000"
                                        step="0.01"
                                        value={lwfEmployerContribution}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (val === '') {
                                                setLwfEmployerContribution('');
                                                return;
                                            }
                                            let num = parseFloat(val);
                                            if (isNaN(num)) return;
                                            if (num < 0) num = 0;
                                            if (num > 1000) num = 1000;
                                            const dotIndex = val.indexOf('.');
                                            if (dotIndex !== -1 && val.length - dotIndex - 1 > 2) {
                                                setLwfEmployerContribution(num.toFixed(2));
                                            } else {
                                                setLwfEmployerContribution(val);
                                            }
                                        }}
                                        onBlur={() => {
                                            if (lwfEmployerContribution === '') {
                                                setLwfEmployerContribution('0');
                                            } else {
                                                setLwfEmployerContribution(parseFloat(lwfEmployerContribution).toString());
                                            }
                                        }}
                                        disabled={!isEditing}
                                        placeholder="Enter contribution"
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                    />
                                </div>

                                    <div className="space-y-4 pt-4 border-t border-slate-50 mt-2 col-span-full">
                                        <div className="flex flex-col gap-3">
                                            <label className="flex items-center gap-3 cursor-pointer group">
                                                <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${lwfProcessBasis ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                                    {lwfProcessBasis && <Check size={14} className="text-white stroke-[3]" />}
                                                </div>
                                                <input type="checkbox" className="hidden" checked={lwfProcessBasis} onChange={() => editingSection === 'lwf' && setLwfProcessBasis(!lwfProcessBasis)} disabled={editingSection !== 'lwf'} />
                                                <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Process LWF on basis of</span>
                                            </label>

                                            {lwfProcessBasis && (
                                                <div className="flex items-center gap-6 ml-8 animate-in slide-in-from-left-2 duration-200">
                                                    <label className="flex items-center gap-2 cursor-pointer group">
                                                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${lwfProcessBasisType === 'Rate' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white group-hover:border-slate-400'}`}>
                                                            {lwfProcessBasisType === 'Rate' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                                        </div>
                                                        <input type="radio" className="hidden" name="lwfBasis" value="Rate" checked={lwfProcessBasisType === 'Rate'} onChange={() => editingSection === 'lwf' && setLwfProcessBasisType('Rate')} disabled={editingSection !== 'lwf'} />
                                                        <span className={`text-xs font-semibold transition-colors ${lwfProcessBasisType === 'Rate' ? 'text-slate-900' : 'text-slate-500 group-hover:text-slate-600'}`}>Rate</span>
                                                    </label>
                                                    <label className="flex items-center gap-2 cursor-pointer group">
                                                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${lwfProcessBasisType === 'Earnings' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white group-hover:border-slate-400'}`}>
                                                            {lwfProcessBasisType === 'Earnings' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                                        </div>
                                                        <input type="radio" className="hidden" name="lwfBasis" value="Earnings" checked={lwfProcessBasisType === 'Earnings'} onChange={() => editingSection === 'lwf' && setLwfProcessBasisType('Earnings')} disabled={editingSection !== 'lwf'} />
                                                        <span className={`text-xs font-semibold transition-colors ${lwfProcessBasisType === 'Earnings' ? 'text-slate-900' : 'text-slate-500 group-hover:text-slate-600'}`}>Earnings</span>
                                                    </label>
                                                </div>
                                            )}
                                        </div>

                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${lwfProcessArrear ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                            {lwfProcessArrear && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={lwfProcessArrear} onChange={() => isEditing && setLwfProcessArrear(!lwfProcessArrear)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Process LWF on Arrear</span>
                                    </label>

                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${lwfProcessSettlement ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                            {lwfProcessSettlement && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={lwfProcessSettlement} onChange={() => isEditing && setLwfProcessSettlement(!lwfProcessSettlement)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Process LWF on Settlement</span>
                                    </label>

                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${lwfProvisionEmployerCtc ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                            {lwfProvisionEmployerCtc && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={lwfProvisionEmployerCtc} onChange={() => isEditing && setLwfProvisionEmployerCtc(!lwfProvisionEmployerCtc)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Include LWF employer contribution in employee's CTC</span>
                                    </label>

                                    {lwfProvisionEmployerCtc && (
                                        <label className="flex items-center gap-3 cursor-pointer group ml-8 animate-in fade-in slide-in-from-top-2">
                                            <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${lwfProvisionCtc ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                                {lwfProvisionCtc && <Check size={14} className="text-white stroke-[3]" />}
                                            </div>
                                            <input type="checkbox" className="hidden" checked={lwfProvisionCtc} onChange={() => isEditing && setLwfProvisionCtc(!lwfProvisionCtc)} disabled={!isEditing} />
                                            <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">
                                                {userRole === 'HR_MANAGER' ? "Include LWF Employer's contribution in payslip" : 'Include LWF contribution in CTC'}
                                            </span>
                                        </label>
                                    )}
                                </div>
                            </div>
                        )}
                                                {!enableLwf && (
                                                    <div className="p-6 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                                                        Labour Welfare Fund (LWF) is currently disabled. Toggle Enable above to configure settings.
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {editingSection === 'pt' && (
                                            <div className="space-y-6">
                        {enablePt ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div>
                                <div className="max-w-xs">
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Professional Tax State <span className="text-rose-500">*</span></label>
                                    <div className="relative">
                                        <select
                                            value={ptState}
                                            onChange={(e) => setPtState(e.target.value)}
                                            disabled={!isEditing}
                                            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 appearance-none focus:outline-none focus:border-slate-400 disabled:bg-slate-50 disabled:cursor-not-allowed bg-white"
                                        >
                                            {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                    </div>
                                 </div>

                                 <div className="max-w-xs mt-6">
                                     <label className="block text-sm font-bold text-slate-700 mb-2">Effective From <span className="text-rose-500">*</span></label>
                                     <input
                                         type="date"
                                         value={ptEffectiveFrom}
                                         onChange={(e) => setPtEffectiveFrom(e.target.value)}
                                         disabled={!isEditing}
                                         className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                     />
                                 </div>

                                 <div className="max-w-xs mt-6">
                                    <div className="flex items-center gap-2 mb-2">
                                        <label className="block text-sm font-bold text-slate-700">Employee contribution for every month <span className="text-rose-500">*</span></label>
                                        <div className="group relative inline-block">
                                            <Info size={14} className="text-slate-400 cursor-help hover:text-sky-500 transition-colors" />
                                            <div className="hidden group-hover:block absolute bottom-full left-0 mb-2 w-72 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                Employee's monthly contribution towards PT from April to March month of Financial Year.
                                                <div className="absolute top-full left-4 border-4 border-transparent border-t-slate-800"></div>
                                            </div>
                                        </div>
                                    </div>
                                    <input
                                        type="text"
                                        value={ptMonthlyContribution}
                                        onChange={(e) => {
                                            const val = e.target.value.replace(/[^\d]/g, '');
                                            setPtMonthlyContribution(val || '0');
                                        }}
                                        disabled={!isEditing}
                                        placeholder="Enter amount"
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-sky-500 disabled:bg-slate-50"
                                    />
                                </div>

                                <div className="space-y-4 mt-6 pt-6 border-t border-slate-50">
                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${ptProcessArrear ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                            {ptProcessArrear && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={ptProcessArrear} onChange={() => isEditing && setPtProcessArrear(!ptProcessArrear)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Calculate Professional Tax Separately for Arrear</span>
                                    </label>

                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${ptExemptionDisabled ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                            {ptExemptionDisabled && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={ptExemptionDisabled} onChange={() => isEditing && setPtExemptionDisabled(!ptExemptionDisabled)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors flex items-center gap-2">
                                            PT Exemption for Physically Disabled Employees
                                            <div className="group relative inline-block">
                                                <Info size={14} className="text-slate-400 cursor-help" />
                                                <div className="hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                    Employees with physical disabilities are exempt from Professional Tax in many Indian states
                                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                                                </div>
                                            </div>
                                        </span>
                                    </label>

                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${ptExemptionSenior ? 'bg-sky-600 border-sky-600 shadow-sm shadow-sky-200' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                                            {ptExemptionSenior && <Check size={14} className="text-white stroke-[3]" />}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={ptExemptionSenior} onChange={() => isEditing && setPtExemptionSenior(!ptExemptionSenior)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors flex items-center gap-2">
                                            State PT Exemption for Senior Citizens
                                            <div className="group relative inline-block">
                                                <Info size={14} className="text-slate-400 cursor-help" />
                                                <div className="hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                    Senior citizen employees (usually 60+ years) are exempt from PT in certain states
                                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                                                </div>
                                            </div>
                                        </span>
                                    </label>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Professional Tax Number <span className="text-rose-500">*</span></label>
                                <div className="relative mb-6">
                                    <input
                                        type="text"
                                        value={ptNumber}
                                        onChange={(e) => setPtNumber(e.target.value)}
                                        disabled={!isEditing}
                                        placeholder="PT Number"
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-slate-400 disabled:bg-slate-50 disabled:cursor-not-allowed pr-10 placeholder:text-slate-400"
                                    />
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                        <Edit2 size={16} />
                                    </div>
                                </div>

                                <div className="pt-0 border-slate-50 max-w-xs">
                                    <div className="flex items-center gap-2 mb-2">
                                        <label className="block text-sm font-bold text-slate-700">Professional Tax Exemption Limit (Monthly Gross) <span className="text-rose-500">*</span></label>
                                        <div className="group relative inline-block">
                                            <Info size={14} className="text-slate-400 cursor-help hover:text-sky-500 transition-colors" />
                                            <div className="hidden group-hover:block absolute bottom-full right-0 mb-2 w-72 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                Below this limit employees contribution towards PT would be 0 (Zero).
                                                <div className="absolute top-full right-4 border-4 border-transparent border-t-slate-800"></div>
                                            </div>
                                        </div>
                                    </div>
                                    <input
                                        type="text"
                                        value={ptExemptionLimit}
                                        onChange={(e) => {
                                            if (!isEditing) return;
                                            const val = e.target.value.replace(/[^0-9]/g, '');
                                            if (val === '') {
                                                setPtExemptionLimit('0');
                                            } else {
                                                setPtExemptionLimit(parseInt(val).toString());
                                            }
                                        }}
                                        onBlur={() => {
                                            if (parseInt(ptExemptionLimit) < 1) {
                                                setPtExemptionLimit('1');
                                            }
                                        }}
                                        disabled={!isEditing}
                                        placeholder="Enter Amount"
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                    />
                                </div>
                            </div>
                        </div>
                        ) : (
                            <div className="p-6 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                                Professional Tax is currently disabled. Toggle Enable above to configure settings.
                            </div>
                        )}
                                            </div>
                                        )}

                                        {editingSection === 'nps' && (
                                            <div className="space-y-6">
                        {enableNps && (
                            <div className="space-y-8 animate-in fade-in">
                                <p className="text-sm text-slate-500 -mt-4">
                                    NPS is a voluntary retirement scheme for private sector employees. Employer contributions up to 10% of (Basic + DA) are tax-deductible (as of Dec 2025).
                                </p>

                                {/* Registration ID */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="max-w-xs w-full">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">
                                            CHO Registration Number <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={npsRegistrationId}
                                            onChange={(e) => setNpsRegistrationId(e.target.value)}
                                            disabled={!isEditing}
                                            placeholder="Optional – Enter company NPS ID from PFRDA"
                                            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed placeholder:text-slate-300"
                                        />
                                    </div>
                                    <div className="max-w-xs w-full">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">
                                            CBO Registration Number <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={cboRegistrationNumber}
                                            onChange={(e) => setCboRegistrationNumber(e.target.value)}
                                            disabled={!isEditing}
                                            placeholder="Enter CBO Registration Number"
                                            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed placeholder:text-slate-300"
                                        />
                                    </div>
                                </div>

                                 {/* Cycle & Base */}
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                     <div className="max-w-xs w-full">
                                         <label className="block text-sm font-bold text-slate-700 mb-2">Deduction Cycle <span className="text-rose-500">*</span></label>
                                         <div className="relative">
                                             <select
                                                 value={npsDeductionCycle}
                                                 onChange={(e) => setNpsDeductionCycle(e.target.value)}
                                                 disabled={!isEditing}
                                                 className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 bg-white appearance-none focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:text-slate-600"
                                             >
                                                 <option>Monthly</option>
                                                 <option>Quarterly</option>
                                                 {userRole === 'HR_MANAGER' && (
                                                     <>
                                                         <option>Half-Yearly</option>
                                                         <option>Yearly</option>
                                                     </>
                                                 )}
                                             </select>
                                             <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                         </div>
                                     </div>
                                 </div>

                                {/* Toggles */}
                                <div className="space-y-4 pt-2">
                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${npsIncludeInCtc ? 'bg-sky-600 border-sky-600' : 'border-slate-300 bg-white'}`}>
                                            {npsIncludeInCtc && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={npsIncludeInCtc} onChange={() => isEditing && setNpsIncludeInCtc(!npsIncludeInCtc)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Include employer contribution in employee's CTC</span>
                                    </label>
                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${npsIncludeEmployerInPayslip ? 'bg-sky-600 border-sky-600' : 'border-slate-300 bg-white'}`}>
                                            {npsIncludeEmployerInPayslip && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={npsIncludeEmployerInPayslip} onChange={() => isEditing && setNpsIncludeEmployerInPayslip(!npsIncludeEmployerInPayslip)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Include employer contribution in payslip</span>
                                    </label>
                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${npsIncludeInEarnings ? 'bg-sky-600 border-sky-600' : 'border-slate-300 bg-white'}`}>
                                            {npsIncludeInEarnings && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                        </div>
                                        <input type="checkbox" className="hidden" checked={npsIncludeInEarnings} onChange={() => isEditing && setNpsIncludeInEarnings(!npsIncludeInEarnings)} disabled={!isEditing} />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-sky-700 transition-colors">Include in Employee's Earnings</span>
                                        <div className="group/tooltip relative inline-block">
                                            <Info size={14} className="text-slate-400 cursor-help" />
                                            <div className="invisible group-hover/tooltip:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 text-center leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                When enabled, Employer NPS will be included in the employee's earnings and will be a part of payslip.
                                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                                            </div>
                                        </div>
                                    </label>
                                </div>

                            </div>
                        )}
                                                {!enableNps && (
                                                    <div className="p-6 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                                                        National Pension System (NPS) is currently disabled. Toggle Enable above to configure settings.
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Drawer Footer */}
                                    <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3 shrink-0">
                                        <button
                                            type="button"
                                            onClick={handleCancel}
                                            className="px-4 py-2 rounded-lg font-medium text-xs bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleSave()}
                                            className="px-4 py-2 rounded-lg font-medium text-xs flex items-center gap-1.5 bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors"
                                        >
                                            <Save size={14} /> Save
                                        </button>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                </div>
            )}

            {/* Audit History Right Side Drawer Panel */}
            {historySection && (() => {
                const dm = getDrawerMeta(historySection);
                const versions = getSectionVersions(historySection);
                const activeVersion = versions.find(v => v.id === selectedVersionId) || versions[0];
                const isLatestSelected = activeVersion?.id === versions[0]?.id;
                // Sections without an Effective From field: versions are listed by save time
                const isChangeBasedHistory = historySection === 'tds' || historySection === 'nps';
                const displayFields = (activeVersion?.fields || []).filter(f => f.label !== 'Effective From');
                const primaryFields = displayFields.slice(0, 6);
                const otherFields = displayFields.slice(6);

                const renderFieldValue = (label: string, value: string) => {
                    if (value === 'Yes' || value === 'No') {
                        return (
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                                value === 'Yes'
                                    ? 'bg-indigo-50/70 text-indigo-600 border-indigo-200'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}>
                                {value}
                            </span>
                        );
                    }
                    if (label.toLowerCase().includes('round off')) {
                        return (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border bg-rose-50/60 text-rose-600 border-rose-200 capitalize">
                                {value}
                            </span>
                        );
                    }
                    return <div className="text-sm font-medium text-slate-800 break-words leading-relaxed">{value}</div>;
                };

                return (
                    <div
                        className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[1px] flex justify-end animate-in fade-in duration-200"
                        onClick={() => setHistorySection(null)}
                    >
                        <div
                            className="w-full max-w-4xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Drawer Header */}
                            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
                                <div className="flex items-center gap-2 min-w-0">
                                    <h3 className="text-lg font-bold text-slate-900 truncate">
                                        Audit History — <span className="text-indigo-600">{dm.title}</span>
                                    </h3>
                                    <span
                                        className="group relative inline-flex items-center text-slate-400 hover:text-slate-600 cursor-help shrink-0"
                                        title={isChangeBasedHistory
                                            ? `Shows field snapshots recorded whenever ${historySection === 'nps' ? 'NPS' : 'TDS'} details are changed and saved.`
                                            : 'Shows field snapshots recorded whenever Effective From date changes.'}
                                    >
                                        <Info size={16} />
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setHistorySection(null)}
                                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                                    aria-label="Close audit history"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Split Body: Details Left + Version History Right */}
                            <div className="flex flex-1 min-h-0 flex-col md:flex-row">
                                {/* Left Panel: Field Details */}
                                <div className="flex-1 overflow-y-auto px-7 py-6 bg-white md:border-r border-slate-200">
                                    {/* Primary Fields */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-5">
                                        {primaryFields.map((field) => (
                                            <div key={field.label} className="min-w-0">
                                                <div className="text-xs font-medium text-slate-400 mb-1.5">{field.label}</div>
                                                {renderFieldValue(field.label, field.value)}
                                            </div>
                                        ))}
                                    </div>

                                    {/* Other Configurations */}
                                    {otherFields.length > 0 && (
                                        <div className="mt-6 pt-6 border-t border-slate-100">
                                            <h4 className="text-sm font-bold text-slate-900 mb-5">Other Configurations</h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-5">
                                                {otherFields.map((field) => (
                                                    <div key={field.label} className="min-w-0">
                                                        <div className="text-xs font-medium text-slate-400 mb-1.5">{field.label}</div>
                                                        {renderFieldValue(field.label, field.value)}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Audit Metadata Footer Section */}
                                    <div className="mt-6 pt-6 border-t border-slate-100">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-5">
                                            {isChangeBasedHistory ? (
                                                <div>
                                                    <div className="text-xs font-medium text-slate-400 mb-1.5">Changes</div>
                                                    <div className="text-sm font-medium text-slate-800 break-words leading-relaxed">
                                                        {activeVersion?.changeSummary || 'Initial Configuration'}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div>
                                                    <div className="text-xs font-medium text-slate-400 mb-1.5">Effective From</div>
                                                    <div className="text-sm font-medium text-slate-800">
                                                        {formatDisplayDate(activeVersion?.effectiveFrom)}
                                                    </div>
                                                </div>
                                            )}
                                            <div>
                                                <div className="text-xs font-medium text-slate-400 mb-1.5">Status</div>
                                                <div className="text-sm font-medium text-slate-800">
                                                    {isLatestSelected ? 'Active' : 'Previous Version'}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-xs font-medium text-slate-400 mb-1.5">Updated By</div>
                                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-700 shadow-2xs">
                                                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                                                        {(activeVersion?.updatedBy || 'GD').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
                                                    </span>
                                                    <span>{(activeVersion?.updatedBy || DEFAULT_UPDATED_BY).replace(/\s*\([^)]*\)/, '')}</span>
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-xs font-medium text-slate-400 mb-1.5">Updated On</div>
                                                <div className="text-sm font-medium text-slate-800 tabular-nums">
                                                    {activeVersion?.updatedAtLabel || DEFAULT_UPDATED_ON}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Panel: Version History Selector */}
                                <div className="w-full md:w-72 shrink-0 bg-slate-50/40 p-5 overflow-y-auto border-t md:border-t-0 border-slate-200">
                                    <h4 className="text-sm font-bold text-slate-900">Version History</h4>
                                    <p className="text-xs text-slate-400 mt-1 mb-4 leading-relaxed">
                                        View previous versions of this statutory setting.
                                    </p>

                                    <div className="space-y-2.5">
                                        {versions.map((ver, idx) => {
                                            const isLatest = idx === 0;
                                            const isSelected = activeVersion?.id === ver.id;
                                            return (
                                                <button
                                                    key={ver.id}
                                                    type="button"
                                                    onClick={() => setSelectedVersionId(ver.id)}
                                                    className={`w-full px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                                                        isSelected
                                                            ? 'bg-indigo-50/40 border-indigo-400 ring-1 ring-indigo-300/60 shadow-2xs'
                                                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                                                    }`}
                                                >
                                                    {isChangeBasedHistory ? (
                                                        <span className="min-w-0">
                                                            <span className="block text-sm font-medium text-slate-800 tabular-nums">
                                                                {ver.updatedAtLabel || DEFAULT_UPDATED_ON}
                                                            </span>
                                                            <span className="block text-[11px] text-slate-400 mt-0.5">Version {ver.version}</span>
                                                        </span>
                                                    ) : (
                                                        <span className="text-sm font-medium text-slate-800 tabular-nums">
                                                            {formatDisplayDate(ver.effectiveFrom)}
                                                        </span>
                                                    )}
                                                    {isLatest && (
                                                        <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 shrink-0">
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
            })()}

            {/* Contribution Period Modal */}
            {showContributionModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <h3 className="font-bold text-slate-800">ESI Contribution & Benefit Periods</h3>
                            <button onClick={() => setShowContributionModal(false)} className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-200 rounded-full transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-6">
                            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                                <table className="w-full text-left text-sm border-collapse">
                                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                                        <tr>
                                            <th className="px-6 py-4">Contribution Period</th>
                                            <th className="px-6 py-4">Corresponding Benefit Period</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                                        <tr className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-5">1st April to 30th September</td>
                                            <td className="px-6 py-5">1st January to 30th June (of the following year)</td>
                                        </tr>
                                        <tr className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-5">1st October to 31st March</td>
                                            <td className="px-6 py-5">1st July to 31st December</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <ul className="mt-6 space-y-4 px-2">
                                <li className="flex gap-3 text-sm text-slate-600 leading-relaxed">
                                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0"></div>
                                    <span>This lag (e.g., April–Sept contributions enable benefits from Jan–June next year) ensures employees have a qualifying contribution history before claiming benefits.</span>
                                </li>
                                <li className="flex gap-3 text-sm text-slate-600 leading-relaxed">
                                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0"></div>
                                    <span>For <strong>new employees</strong>, the first Contribution Period starts from the date of joining, and the Benefit Period begins after 9 months (to allow accumulation of contributions).</span>
                                </li>
                                {userRole === 'HR_MANAGER' && (
                                    <li className="flex gap-3 text-sm text-slate-600 leading-relaxed">
                                        <div className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0"></div>
                                        <span>If the employee gets a salary revision which increases their monthly salary above ₹21,000, they would have to continue making ESI contributions till the end of the contribution period in which the salary was revised (April-September or October-March).</span>
                                    </li>
                                )}
                            </ul>

                            <div className="mt-6 p-4 bg-blue-50 border border-blue-100 rounded-xl flex gap-3">
                                <Info size={16} className="text-blue-600 shrink-0 mt-0.5" />
                                <p className="text-xs text-blue-800 leading-relaxed">
                                    The contribution made during a specific period determines the eligibility for medical and cash benefits during the corresponding benefit period.
                                </p>
                            </div>
                        </div>
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => setShowContributionModal(false)}
                                className="px-6 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-lg hover:bg-slate-100 transition-colors text-sm shadow-sm"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Gratuity Formula Modal */}
            {showGratuityFormulaModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col border border-slate-200">
                        <div className="p-8 space-y-8">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                                    <Calculator size={24} />
                                </div>
                                <h3 className="font-black text-slate-400 uppercase tracking-[0.2em] text-sm">CALCULATION FORMULA</h3>
                            </div>

                            <div className="space-y-6">
                                <div className="space-y-3">
                                    <p className="text-base font-black text-slate-800">Standard Formula:</p>
                                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner">
                                        <p className="font-mono text-lg text-indigo-700 font-bold text-center tracking-wide">
                                            Gratuity = (Basic + DA) × Years of Service × 15 / 26
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <p className="text-base font-black text-slate-800">Example:</p>
                                    <ul className="space-y-3 px-2">
                                        <li className="flex items-center gap-3 text-slate-500 font-semibold">
                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                                            <span>Basic + DA = ₹50,000/month</span>
                                        </li>
                                        <li className="flex items-center gap-3 text-slate-500 font-semibold">
                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                                            <span>Service = 10 years 6 months (counted as 11 years)</span>
                                        </li>
                                        <li className="flex items-center gap-3 text-slate-500 font-semibold">
                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                                            <span>Gratuity = (50,000 × 11 × 15) / 26 = <span className="text-slate-800 font-black">₹3,17,307.69</span></span>
                                        </li>
                                    </ul>
                                </div>

                                <p className="text-xs text-slate-400 italic font-medium leading-relaxed mt-6">
                                    The divisor '26' represents average working days per month (excluding Sundays).
                                </p>
                            </div>
                        </div>

                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => setShowGratuityFormulaModal(false)}
                                className="px-8 py-3 bg-white border border-slate-200 text-slate-700 font-black rounded-xl hover:bg-slate-100 transition-all text-sm shadow-sm active:scale-95"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StatutorySettings;