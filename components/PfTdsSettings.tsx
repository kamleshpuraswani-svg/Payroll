import React, { useState, useEffect, useRef } from 'react';
import { 
    Activity, Shield, Building2, ChevronDown, ChevronUp, ChevronRight, 
    Edit2, Check, X, Info, Calendar, Lightbulb, Eye, Calculator,
    Plus, Search, User, Briefcase, AlertCircle, Mail, Landmark, Save
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { Country, State, ICountry, IState } from 'country-state-city';
import {
    recordStatutoryAuditVersion,
    buildPfFields,
    buildTdsFields,
    AuditFieldItem,
    DEFAULT_EFFECTIVE_FROM
} from '../utils/statutoryAuditHistory';

const BUSINESS_UNITS = [
    "MindInventory",
    "300 Minds",
    "CollabCRM"
];

const FALLBACK_EMPLOYEES = [
    "Amit Verma",
    "Rajesh Kumar",
    "Sunita Gupta",
    "Kavita Sharma",
    "Vikram Singh",
    "Anjali Mehta"
];

const FALLBACK_DESIGNATIONS = [
    "Software Engineer",
    "Senior Software Engineer",
    "Tech Lead",
    "Product Manager",
    "Designer",
    "Senior Designer",
    "Accountant",
    "Finance Manager",
    "HR Associate",
    "HR Manager",
    "Sales Lead",
    "Sales Executive",
    "QA Analyst",
    "Business Analyst",
    "Operations Manager",
    "Director"
];

const FINANCIAL_YEARS = (() => {
    const now = new Date();
    const currentFyStart = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
    const years: string[] = [];
    for (let i = 1; i >= -5; i--) {
        const start = currentFyStart + i;
        years.push(`${start}-${String((start + 1) % 100).padStart(2, '0')}`);
    }
    return years;
})();

const PfFieldLabel: React.FC<{ label: string; required?: boolean; tooltip?: string }> = ({ label, required, tooltip }) => (
    <label className="text-xs font-medium text-slate-500 flex items-center gap-1.5 mb-1.5">
        <span>{label}{required && <span className="text-rose-500 ml-0.5">*</span>}</span>
        {tooltip && (
            <span className="group/tip relative inline-flex items-center">
                <Info size={13} className="text-slate-400 cursor-help" />
                <span className="invisible group-hover/tip:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 bg-slate-900 text-white text-[11px] rounded-lg shadow-xl z-50 text-center leading-relaxed font-normal pointer-events-none">
                    {tooltip}
                </span>
            </span>
        )}
    </label>
);

const PfUnitInput: React.FC<{
    value: string;
    onChange?: (val: string) => void;
    unit: '₹' | '%';
    disabled?: boolean;
    readOnlyStyle?: boolean;
    placeholder?: string;
    allowDecimal?: boolean;
}> = ({ value, onChange, unit, disabled, readOnlyStyle, placeholder, allowDecimal }) => {
    const formatDisplay = (raw: string) => {
        if (disabled && raw !== '' && !isNaN(Number(raw))) {
            return unit === '%' ? Number(raw).toFixed(2) : Number(raw).toLocaleString('en-IN');
        }
        return raw;
    };

    const handleChange = (raw: string) => {
        if (!onChange) return;
        const cleaned = raw.replace(/,/g, '');
        if (allowDecimal) {
            if (/^\d*\.?\d{0,2}$/.test(cleaned)) onChange(cleaned);
        } else {
            onChange(cleaned.replace(/[^0-9]/g, ''));
        }
    };

    return (
        <div className={`flex items-center h-10 rounded-md border overflow-hidden transition-all ${readOnlyStyle ? 'bg-slate-50 border-slate-200' : disabled ? 'bg-slate-50/70 border-slate-200' : 'bg-white border-slate-200 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500'}`}>
            <input
                type="text"
                value={formatDisplay(value)}
                onChange={e => handleChange(e.target.value)}
                disabled={disabled}
                placeholder={placeholder}
                className={`w-full h-full px-3 text-xs font-medium text-slate-700 bg-transparent focus:outline-none ${disabled ? 'cursor-not-allowed text-slate-600' : ''}`}
            />
            <span className="h-full px-3.5 bg-slate-50 border-l border-slate-200 flex items-center justify-center text-xs font-medium text-slate-500 shrink-0 select-none">
                {unit}
            </span>
        </div>
    );
};

const PfRadioOption: React.FC<{
    checked: boolean;
    onSelect: () => void;
    disabled?: boolean;
    label: string;
}> = ({ checked, onSelect, disabled, label }) => (
    <label
        onClick={() => !disabled && onSelect()}
        className={`flex items-center gap-2.5 select-none ${disabled ? 'cursor-not-allowed opacity-85' : 'cursor-pointer group'}`}
    >
        <span className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all shrink-0 ${checked ? 'border-indigo-600 bg-white' : 'border-slate-300 bg-white group-hover:border-indigo-400'}`}>
            {checked && <span className="w-2 h-2 rounded-full bg-indigo-600" />}
        </span>
        <span className="text-xs font-medium text-slate-700">{label}</span>
    </label>
);

const PfCheckboxOption: React.FC<{
    checked: boolean;
    onToggle: () => void;
    disabled?: boolean;
    label: string;
    tooltip?: string;
}> = ({ checked, onToggle, disabled, label, tooltip }) => (
    <label
        onClick={() => !disabled && onToggle()}
        className={`flex items-center gap-2.5 select-none ${disabled ? 'cursor-not-allowed opacity-85' : 'cursor-pointer group'}`}
    >
        <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all ${checked ? 'bg-indigo-100 border-indigo-500 text-indigo-600' : 'bg-white border-slate-300 group-hover:border-indigo-400'}`}>
            {checked && <Check size={11} strokeWidth={3} />}
        </span>
        <span className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
            {label}
            {tooltip && (
                <span className="group/tip relative inline-flex items-center" onClick={e => e.stopPropagation()}>
                    <Info size={13} className="text-slate-400 cursor-help" />
                    <span className="invisible group-hover/tip:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 bg-slate-900 text-white text-[11px] rounded-lg shadow-xl z-50 text-center leading-relaxed font-normal pointer-events-none">
                        {tooltip}
                    </span>
                </span>
            )}
        </span>
    </label>
);

interface PfTdsSettingsProps {
    userRole?: string;
    drawerSection?: 'pf' | 'tds';
    target?: string;
    onClose?: () => void;
    onSaved?: (section: 'pf' | 'tds', updatedAtIso: string) => void;
}

const PfTdsSettings: React.FC<PfTdsSettingsProps> = ({ userRole, drawerSection, target, onClose, onSaved }) => {
    // Selection State
    const [selectedTarget, setSelectedTarget] = useState(target || 'bu:MindInventory');
    const [paygroups, setPaygroups] = useState<any[]>([]);
    const [isPfExpanded, setIsPfExpanded] = useState(true);
    const [pfLastUpdated, setPfLastUpdated] = useState('Last updated by Gurpreetsingh Dhillon (BL-001) on 06-Oct-2026, 11:07 AM');

    // Editing State per section
    const [isEditingPf, setIsEditingPf] = useState(drawerSection === 'pf');
    const [isEditingTds, setIsEditingTds] = useState(drawerSection === 'tds');

    useEffect(() => {
        if (target) setSelectedTarget(target);
    }, [target]);

    useEffect(() => {
        if (drawerSection === 'pf') setIsEditingPf(true);
        if (drawerSection === 'tds') setIsEditingTds(true);
    }, [drawerSection]);

    // PF Data State
    const [enablePf, setEnablePf] = useState(true);
    const [pfNumber, setPfNumber] = useState('AA/AAA/1234567/000');
    const [establishmentName, setEstablishmentName] = useState('TechFlow Systems Pvt Ltd');
    const [epfJoiningDate, setEpfJoiningDate] = useState('2023-01-12');
    const [pfEffectiveFrom, setPfEffectiveFrom] = useState('2023-01-01');
    const [empRate, setEmpRate] = useState('12');
    const [emprRate, setEmprRate] = useState('8.33');
    const [pensionWageLimit, setPensionWageLimit] = useState('15000');
    const [empLimit, setEmpLimit] = useState('1800');
    const [emprLimit, setEmprLimit] = useState('1800');
    const [pfContributionBasis, setPfContributionBasis] = useState<'actual' | 'limit'>('limit');
    const [pfWageCeiling, setPfWageCeiling] = useState('15000');
    const [emprPfContributionBasis, setEmprPfContributionBasis] = useState<'actual' | 'limit'>('limit');
    const [emprPfWageCeiling, setEmprPfWageCeiling] = useState('15000');
    const [pfAdminBasis, setPfAdminBasis] = useState<'pf' | 'pension' | 'edli'>('edli');
    const [pfAdminContributionBasis, setPfAdminContributionBasis] = useState<'employee' | 'employer' | 'higher'>('employee');
    const [pfChallanGrossBasis, setPfChallanGrossBasis] = useState<'rate' | 'earning'>('earning');
    const [includeEmprContri, setIncludeEmprContri] = useState(true);
    const [includeEmprContriInPayslip, setIncludeEmprContriInPayslip] = useState(false);
    const [includeEdli, setIncludeEdli] = useState(false);
    const [includeEdliCtc, setIncludeEdliCtc] = useState(false);
    const [includeEdliPayslip, setIncludeEdliPayslip] = useState(false);
    const [includeEdliAdminCtc, setIncludeEdliAdminCtc] = useState(false);
    const [includeEdliAdminPayslip, setIncludeEdliAdminPayslip] = useState(false);
    const [includeAdminCharges, setIncludeAdminCharges] = useState(false);
    const [employerPensionRate, setEmployerPensionRate] = useState('8.33');
    const [overrideRate, setOverrideRate] = useState(false);
    const [prorateRestricted, setProrateRestricted] = useState(false);
    const [considerComponents, setConsiderComponents] = useState(true);
    const [belowLimitComponents, setBelowLimitComponents] = useState<string[]>(['Basic Salary', 'Dearness Allowances (DA)']);
    const [pfAdminRate, setPfAdminRate] = useState('0.5');
    const [minMonthlyPfAdmin, setMinMonthlyPfAdmin] = useState('500');
    const [edliRate, setEdliRate] = useState('0.5');
    const [edliAdminRate, setEdliAdminRate] = useState('0');
    const [minMonthlyEdliAdmin, setMinMonthlyEdliAdmin] = useState('0');
    const [edliWageLimit, setEdliWageLimit] = useState('15000');
    const [includeNoPfInChallan, setIncludeNoPfInChallan] = useState(false);
    const [includePfAdminChargesInCtc, setIncludePfAdminChargesInCtc] = useState(false);
    const [includePfAdminChargesInPayslip, setIncludePfAdminChargesInPayslip] = useState(false);
    const [isVpfApplicable, setIsVpfApplicable] = useState(false);
    const [vpfCalculationBasis, setVpfCalculationBasis] = useState<'gross' | 'basic'>('basic');
    const [considerPfPerquisite, setConsiderPfPerquisite] = useState(false);
    const [pfPerquisiteRate, setPfPerquisiteRate] = useState('8.25');
    const [pfPerquisiteLimit, setPfPerquisiteLimit] = useState('250000');
    const [initialBelowLimitComponents, setInitialBelowLimitComponents] = useState<string[]>([]);

    // TDS Data State
    const [enableTds, setEnableTds] = useState(true);
    const [tan, setTan] = useState('DELA12345B');
    const [financialYear, setFinancialYear] = useState('');
    const [tdsEffectiveFrom, setTdsEffectiveFrom] = useState('2023-01-01');
    const [defaultRegime, setDefaultRegime] = useState('New Regime');
    const [respName, setRespName] = useState('Rajesh Kumar');
    const [respDesg, setRespDesg] = useState('Finance Manager');
    const [respFatherName, setRespFatherName] = useState('');
    const [respEmail, setRespEmail] = useState('rajesh.k@techflow.com');
    const [respMobile, setRespMobile] = useState('');
    const [respPan, setRespPan] = useState('');
    const [employeesList, setEmployeesList] = useState<string[]>([]);
    const [designationsList, setDesignationsList] = useState<string[]>([]);

    // Address fields (auto-populated from Organization Tax Details, editable)
    const [tdsAddress, setTdsAddress] = useState('');
    const [tdsCountry, setTdsCountry] = useState('');
    const [tdsState, setTdsState] = useState('');
    const [tdsTownCity, setTdsTownCity] = useState('');
    const [tdsZipCode, setTdsZipCode] = useState('');
    // Company name and Deductor Details (Form 24Q deductor block)
    const [tdsCompanyName, setTdsCompanyName] = useState('');
    const [deductorName, setDeductorName] = useState('');
    const [deductorBranch, setDeductorBranch] = useState('');
    const [deductorAddressChange, setDeductorAddressChange] = useState('');
    const [deductorStdCode, setDeductorStdCode] = useState('');
    const [deductorPhone, setDeductorPhone] = useState('');
    const [deductorEmail, setDeductorEmail] = useState('');
    const allCountries: ICountry[] = Country.getAllCountries();
    const tdsStatesForCountry: IState[] = tdsCountry ? State.getStatesOfCountry(tdsCountry) : [];

    // Auto-populated (read-only) from Organization Tax Details
    const [orgPanNumber, setOrgPanNumber] = useState('');
    const [orgGstin, setOrgGstin] = useState('');

    // Backup states
    const [backupPf, setBackupPf] = useState<any>(null);
    const [backupTds, setBackupTds] = useState<any>(null);
    const loadedPfSnapshotRef = useRef<{ effectiveFrom: string; fields: AuditFieldItem[] } | null>(null);
    const loadedTdsSnapshotRef = useRef<{ effectiveFrom: string; fields: AuditFieldItem[] } | null>(null);

    // Modal States
    const [showSplitupModal, setShowSplitupModal] = useState(false);
    const [showBelowLimitModal, setShowBelowLimitModal] = useState(false);
    const [allEarningComponents, setAllEarningComponents] = useState<string[]>(['Basic Salary', 'HRA', 'Dearness Allowances (DA)']);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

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
                setAllEarningComponents(uniqueNames);
            }
        } catch (err) {
            console.error('Error fetching earning components:', err);
        }
    };

    const fetchEmployeesAndDesignations = async () => {
        try {
            const { data, error } = await supabase
                .from('employees')
                .select('name, designation')
                .eq('status', 'Active');
            if (error) throw error;
            if (data) {
                const sortedEmps = data
                    .map((e: any) => e.name)
                    .filter(Boolean)
                    .sort();
                const sortedDesigs = Array.from(new Set(data.map((e: any) => e.designation).filter(Boolean))).sort() as string[];
                setEmployeesList(sortedEmps);
                setDesignationsList(sortedDesigs);
            }
        } catch (err) {
            console.error('Error fetching employees and designations for PF/TDS settings:', err);
        }
    };

    useEffect(() => {
        fetchPaygroups();
        fetchSettings();
        fetchEarningComponents();
        fetchEmployeesAndDesignations();
    }, [selectedTarget]);

    useEffect(() => {
        if (showBelowLimitModal) {
            setInitialBelowLimitComponents([...belowLimitComponents]);
        }
    }, [showBelowLimitModal]);

    const fetchPaygroups = async () => {
        try {
            const { data, error } = await supabase.from('paygroups').select('*').order('name');
            if (error) throw error;
            setPaygroups(data || []);
        } catch (err) { console.error('Error fetching paygroups:', err); }
    };

    const fetchSettings = async () => {
        try {
            const { data: pfData, error: pfError } = await supabase.from('operational_config').select('config_value, updated_at').eq('config_key', `pf_settings:${selectedTarget}`).single();
            if (!pfError && pfData?.config_value) {
                const config = pfData.config_value;
                if (pfData.updated_at) {
                    const formatted = new Date(pfData.updated_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).replace(',', '');
                    setPfLastUpdated(`Last updated by Gurpreetsingh Dhillon (BL-001) on ${formatted}`);
                }
                setEnablePf(config.enablePf ?? true);
                setPfNumber(config.pfNumber ?? 'AA/AAA/1234567/000');
                setEstablishmentName(config.establishmentName ?? 'TechFlow Systems Pvt Ltd');
                setEpfJoiningDate(config.epfJoiningDate ?? '2023-01-12');
                setPfEffectiveFrom(config.pfEffectiveFrom ?? '2023-01-01');
                setEmpRate(config.empRate ?? '12');
                let rawEmprRate = config.emprRate ?? '8.33';
                if (typeof rawEmprRate === 'string' && rawEmprRate.includes('%')) {
                    rawEmprRate = rawEmprRate.split('%')[0].trim();
                }
                setEmprRate(rawEmprRate);
                setPensionWageLimit(config.pensionWageLimit ?? '15000');
                setEmpLimit(config.empLimit ?? '1800');
                setEmprLimit(config.emprLimit ?? '1800');
                setPfContributionBasis(config.pfContributionBasis ?? 'limit');
                setPfWageCeiling(config.pfWageCeiling ?? '15000');
                setEmprPfContributionBasis(config.emprPfContributionBasis ?? 'limit');
                setEmprPfWageCeiling(config.emprPfWageCeiling ?? '15000');
                setPfAdminBasis(config.pfAdminBasis ?? 'edli');
                setPfAdminContributionBasis(config.pfAdminContributionBasis ?? 'employee');
                setPfChallanGrossBasis(config.pfChallanGrossBasis ?? 'earning');
                setIncludeEmprContri(config.includeEmprContri ?? true);
                setIncludeEmprContriInPayslip(config.includeEmprContriInPayslip ?? false);
                setIncludeEdli(config.includeEdli ?? false);
                setIncludeEdliCtc(config.includeEdliCtc ?? false);
                setIncludeEdliPayslip(config.includeEdliPayslip ?? false);
                setIncludeEdliAdminCtc(config.includeEdliAdminCtc ?? false);
                setIncludeEdliAdminPayslip(config.includeEdliAdminPayslip ?? false);
                setIncludeAdminCharges(config.includeAdminCharges ?? false);
                setEmployerPensionRate(config.employerPensionRate ?? '8.33');
                setOverrideRate(config.overrideRate ?? false);
                setProrateRestricted(config.prorateRestricted ?? false);
                setConsiderComponents(config.considerComponents ?? true);
                setBelowLimitComponents(config.belowLimitComponents ?? ['Basic Salary', 'Dearness Allowances (DA)']);
                setPfAdminRate(config.pfAdminRate ?? '0.5');
                setMinMonthlyPfAdmin(config.minMonthlyPfAdmin ?? '500');
                setEdliRate(config.edliRate ?? '0.5');
                setEdliAdminRate(config.edliAdminRate ?? '0');
                setMinMonthlyEdliAdmin(config.minMonthlyEdliAdmin ?? '0');
                setEdliWageLimit(config.edliWageLimit ?? '15000');
                setIncludeNoPfInChallan(config.includeNoPfInChallan ?? false);
                setIncludePfAdminChargesInCtc(config.includePfAdminChargesInCtc ?? false);
                setIncludePfAdminChargesInPayslip(config.includePfAdminChargesInPayslip ?? false);
                setIsVpfApplicable(config.isVpfApplicable ?? false);
                setVpfCalculationBasis(config.vpfCalculationBasis ?? 'basic');
                setConsiderPfPerquisite(config.considerPfPerquisite ?? false);
                setPfPerquisiteRate(config.pfPerquisiteRate ?? '8.25');
                setPfPerquisiteLimit(config.pfPerquisiteLimit ?? '250000');
                loadedPfSnapshotRef.current = {
                    effectiveFrom: config.pfEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM,
                    fields: buildPfFields(config),
                };
            } else {
                setEnablePf(true);
                setPfNumber('AA/AAA/1234567/000');
                setEstablishmentName('TechFlow Systems Pvt Ltd');
                setEpfJoiningDate('2023-01-12');
                setPfEffectiveFrom(DEFAULT_EFFECTIVE_FROM);
                setEmpRate('12');
                setEmprRate('8.33');
                setPensionWageLimit('15000');
                setEmpLimit('1800');
                setEmprLimit('1800');
                setPfContributionBasis('limit');
                setPfWageCeiling('15000');
                setPfAdminBasis('edli');
                setPfAdminContributionBasis('employee');
                setPfChallanGrossBasis('earning');
                setIncludeEmprContri(true);
                setIncludeEmprContriInPayslip(false);
                setIncludeEdliCtc(false);
                setIncludeEdliPayslip(false);
                setIncludeEdliAdminCtc(false);
                setIncludeEdliAdminPayslip(false);
                setIncludeNoPfInChallan(false);
                setIncludePfAdminChargesInCtc(false);
                setIncludePfAdminChargesInPayslip(false);
                setIsVpfApplicable(false);
                setConsiderPfPerquisite(false);
                loadedPfSnapshotRef.current = {
                    effectiveFrom: DEFAULT_EFFECTIVE_FROM,
                    fields: buildPfFields({ pfEffectiveFrom: DEFAULT_EFFECTIVE_FROM }),
                };
            }
            let savedTdsHasAddress = false;
            let loadedTdsCfg: Record<string, any> = { tdsEffectiveFrom: DEFAULT_EFFECTIVE_FROM };
            const { data: tdsData, error: tdsError } = await supabase.from('operational_config').select('config_value').eq('config_key', `tds_settings:${selectedTarget}`).single();
            if (!tdsError && tdsData?.config_value) {
                const config = tdsData.config_value;
                loadedTdsCfg = { ...config, tdsEffectiveFrom: config.tdsEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM };
                setEnableTds(config.enableTds ?? true);
                setFinancialYear(config.financialYear ?? '');
                setTdsEffectiveFrom(config.tdsEffectiveFrom ?? '2023-01-01');
                setDefaultRegime(config.defaultRegime ?? 'New Regime');
                setRespName(config.respName ?? 'Rajesh Kumar');
                setRespDesg(config.respDesg ?? 'Finance Manager');
                setRespFatherName(config.respFatherName ?? '');
                setRespEmail(config.respEmail ?? 'rajesh.k@techflow.com');
                setRespMobile(config.respMobile ?? '');
                setRespPan(config.respPan ?? '');
                setTdsCompanyName(config.companyName ?? selectedTarget.replace('bu:', ''));
                setDeductorName(config.deductorName ?? '');
                setDeductorBranch(config.deductorBranch ?? '');
                setDeductorAddressChange(config.deductorAddressChange ?? '');
                setDeductorStdCode(config.deductorStdCode ?? '');
                setDeductorPhone(config.deductorPhone ?? '');
                setDeductorEmail(config.deductorEmail ?? '');
                if (config.address !== undefined) {
                    savedTdsHasAddress = true;
                    setTdsAddress(config.address ?? '');
                    setTdsCountry(config.country ?? '');
                    setTdsState(config.state ?? '');
                    setTdsTownCity(config.townCity ?? '');
                    setTdsZipCode(config.zipCode ?? '');
                }
            } else {
                setEnableTds(true);
                setFinancialYear('');
                setTdsEffectiveFrom(DEFAULT_EFFECTIVE_FROM);
                setDefaultRegime('New Regime');
                setRespName('Rajesh Kumar');
                setRespDesg('Finance Manager');
                setRespFatherName('');
                setRespEmail('rajesh.k@techflow.com');
                setRespMobile('');
                setRespPan('');
                setTdsCompanyName(selectedTarget.replace('bu:', ''));
                setDeductorName(''); setDeductorBranch(''); setDeductorAddressChange('');
                setDeductorStdCode(''); setDeductorPhone(''); setDeductorEmail('');
            }

            // Auto-populate PAN, TAN, GST & Address from Organization Tax Details
            let resolvedOrgConfig: Record<string, any> | null = null;
            const { data: orgTaxData, error: orgTaxError } = await supabase.from('operational_config').select('config_value').eq('config_key', 'organization_tax_details').single();
            if (!orgTaxError && orgTaxData?.config_value) {
                const buName = selectedTarget.replace('bu:', '');
                const orgConfig = orgTaxData.config_value[buName];
                resolvedOrgConfig = orgConfig || null;
                if (orgConfig) {
                    setTan(orgConfig.tanNumber ?? '');
                    setOrgPanNumber(orgConfig.panNumber ?? '');
                    setOrgGstin(orgConfig.gstin ?? '');
                    if (!savedTdsHasAddress) {
                        setTdsAddress(orgConfig.address ?? '');
                        setTdsCountry(orgConfig.country ?? '');
                        setTdsState(orgConfig.state ?? '');
                        setTdsTownCity(orgConfig.townCity ?? '');
                        setTdsZipCode(orgConfig.zipCode ?? '');
                    }
                } else {
                    setTan(''); setOrgPanNumber(''); setOrgGstin('');
                    if (!savedTdsHasAddress) {
                        setTdsAddress(''); setTdsCountry(''); setTdsState(''); setTdsTownCity(''); setTdsZipCode('');
                    }
                }
            }
            loadedTdsSnapshotRef.current = {
                effectiveFrom: loadedTdsCfg.tdsEffectiveFrom ?? DEFAULT_EFFECTIVE_FROM,
                fields: buildTdsFields(loadedTdsCfg, resolvedOrgConfig),
            };
        } catch (err) { console.error('Error fetching settings:', err); }
    };

    const handleEditPf = () => {
        setBackupPf({
            enablePf, pfNumber, establishmentName, epfJoiningDate, pfEffectiveFrom, empRate, emprRate, empLimit, emprLimit,
            includeEmprContri, includeEmprContriInPayslip, includeEdli, includeEdliCtc, includeEdliPayslip, includeEdliAdminCtc, includeEdliAdminPayslip, includeAdminCharges, employerPensionRate, pensionWageLimit, overrideRate, prorateRestricted,
            considerComponents, belowLimitComponents: [...belowLimitComponents],
            pfContributionBasis, pfWageCeiling,
            emprPfContributionBasis, emprPfWageCeiling,
            pfAdminBasis, pfAdminContributionBasis, pfChallanGrossBasis,
            pfAdminRate, minMonthlyPfAdmin, edliRate, edliAdminRate, minMonthlyEdliAdmin, edliWageLimit,
            includeNoPfInChallan, includePfAdminChargesInCtc, includePfAdminChargesInPayslip,
            isVpfApplicable, vpfCalculationBasis, considerPfPerquisite, pfPerquisiteRate, pfPerquisiteLimit
        });
        setIsEditingPf(true);
    };

    const handleSavePf = async () => {
        try {
            const nowIso = new Date().toISOString();
            const configValue = {
                enablePf, pfNumber, establishmentName, epfJoiningDate, pfEffectiveFrom, empRate, emprRate, empLimit, emprLimit,
                includeEmprContri, includeEmprContriInPayslip, includeEdli, includeEdliCtc, includeEdliPayslip, includeEdliAdminCtc, includeEdliAdminPayslip, includeAdminCharges, employerPensionRate, pensionWageLimit, overrideRate, prorateRestricted,
                considerComponents, belowLimitComponents,
                pfContributionBasis, pfWageCeiling,
                emprPfContributionBasis, emprPfWageCeiling,
                pfAdminBasis, pfAdminContributionBasis, pfChallanGrossBasis,
                pfAdminRate, minMonthlyPfAdmin, edliRate, edliAdminRate, minMonthlyEdliAdmin, edliWageLimit,
                includeNoPfInChallan, includePfAdminChargesInCtc, includePfAdminChargesInPayslip,
                isVpfApplicable, vpfCalculationBasis, considerPfPerquisite, pfPerquisiteRate, pfPerquisiteLimit
            };
            const { error } = await supabase.from('operational_config').upsert({ config_key: `pf_settings:${selectedTarget}`, config_value: configValue, updated_at: nowIso }, { onConflict: 'config_key' });
            if (error) throw error;
            const nextFields = buildPfFields(configValue);
            await recordStatutoryAuditVersion({
                target: selectedTarget,
                section: 'pf',
                previousEffectiveFrom: loadedPfSnapshotRef.current?.effectiveFrom ?? DEFAULT_EFFECTIVE_FROM,
                nextEffectiveFrom: pfEffectiveFrom || DEFAULT_EFFECTIVE_FROM,
                previousFields: loadedPfSnapshotRef.current?.fields,
                nextFields,
                nowIso,
            });
            loadedPfSnapshotRef.current = { effectiveFrom: pfEffectiveFrom || DEFAULT_EFFECTIVE_FROM, fields: nextFields };
            const formatted = new Date(nowIso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).replace(',', '');
            setPfLastUpdated(`Last updated by Gurpreetsingh Dhillon (BL-001) on ${formatted}`);
            setIsEditingPf(false);
            if (drawerSection === 'pf') onSaved?.('pf', nowIso);
        } catch (err) {
            console.error('Error saving PF settings:', err);
            alert('Failed to save PF settings. Please try again.');
        }
    };
    
        const handleCancelPf = () => {
            if (backupPf) {
                setEnablePf(backupPf.enablePf); setPfNumber(backupPf.pfNumber); setEstablishmentName(backupPf.establishmentName); setEpfJoiningDate(backupPf.epfJoiningDate); setPfEffectiveFrom(backupPf.pfEffectiveFrom || '2023-01-01'); setEmpRate(backupPf.empRate); setEmprRate(backupPf.emprRate); setEmpLimit(backupPf.empLimit); setEmprLimit(backupPf.emprLimit);            setIncludeEmprContri(backupPf.includeEmprContri); setIncludeEmprContriInPayslip(backupPf.includeEmprContriInPayslip || false); setIncludeEdli(backupPf.includeEdli); setIncludeEdliCtc(backupPf.includeEdliCtc || false); setIncludeEdliPayslip(backupPf.includeEdliPayslip || false); setIncludeEdliAdminCtc(backupPf.includeEdliAdminCtc || false); setIncludeEdliAdminPayslip(backupPf.includeEdliAdminPayslip || false); setIncludeAdminCharges(backupPf.includeAdminCharges); setEmployerPensionRate(backupPf.employerPensionRate || '8.33'); setPensionWageLimit(backupPf.pensionWageLimit || '15000'); setOverrideRate(backupPf.overrideRate); setProrateRestricted(backupPf.prorateRestricted); setConsiderComponents(backupPf.considerComponents); setBelowLimitComponents(backupPf.belowLimitComponents);
                setPfContributionBasis(backupPf.pfContributionBasis); setPfWageCeiling(backupPf.pfWageCeiling);
                setEmprPfContributionBasis(backupPf.emprPfContributionBasis || 'limit'); setEmprPfWageCeiling(backupPf.emprPfWageCeiling || '15000');
                setPfAdminBasis(backupPf.pfAdminBasis); setPfAdminContributionBasis(backupPf.pfAdminContributionBasis); setPfChallanGrossBasis(backupPf.pfChallanGrossBasis);
                setPfAdminRate(backupPf.pfAdminRate || '0.5'); setMinMonthlyPfAdmin(backupPf.minMonthlyPfAdmin || '500'); setEdliRate(backupPf.edliRate || '0.5'); setEdliAdminRate(backupPf.edliAdminRate || '0'); setMinMonthlyEdliAdmin(backupPf.minMonthlyEdliAdmin || '0'); setEdliWageLimit(backupPf.edliWageLimit || '15000');
                setIncludeNoPfInChallan(backupPf.includeNoPfInChallan || false);
                setIncludePfAdminChargesInCtc(backupPf.includePfAdminChargesInCtc || false);
                setIncludePfAdminChargesInPayslip(backupPf.includePfAdminChargesInPayslip || false);
                setIsVpfApplicable(backupPf.isVpfApplicable || false); setVpfCalculationBasis(backupPf.vpfCalculationBasis || 'basic'); setConsiderPfPerquisite(backupPf.considerPfPerquisite || false); setPfPerquisiteRate(backupPf.pfPerquisiteRate || '8.25'); setPfPerquisiteLimit(backupPf.pfPerquisiteLimit || '250000');
            }
            setIsEditingPf(false);
            if (drawerSection === 'pf') onClose?.();
        };

    const handleEditTds = () => {
        setBackupTds({
            enableTds, financialYear, tdsEffectiveFrom, defaultRegime, respName, respDesg, respFatherName, respEmail, respMobile, respPan, tdsAddress, tdsCountry, tdsState, tdsTownCity, tdsZipCode,
            tdsCompanyName, deductorName, deductorBranch, deductorAddressChange, deductorStdCode, deductorPhone, deductorEmail,
        });
        setIsEditingTds(true);
    };

    // ---- TDS validation: mandatory fields and basic formats ----
    const [tdsErrors, setTdsErrors] = useState<Record<string, string>>({});
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

    const validateTds = (): Record<string, string> => {
        const e: Record<string, string> = {};
        const req = (key: string, val: string, label: string) => { if (!String(val || '').trim()) e[key] = `${label} is required`; };
        req('financialYear', financialYear, 'Financial Year');
        req('companyName', tdsCompanyName, 'Company Name');
        if (!tan) e.tan = 'TAN Number is not set in Organization Tax Details';
        if (!orgPanNumber) e.orgPan = 'PAN Number is not set in Organization Tax Details';
        if (!orgGstin) e.orgGst = 'GST Number is not set in Organization Tax Details';
        req('deductorName', deductorName, 'Name');
        req('address', tdsAddress, 'Address');
        req('country', tdsCountry, 'Country');
        req('state', tdsState, 'State');
        req('townCity', tdsTownCity, 'Town/City');
        req('zipCode', tdsZipCode, 'Zip/Postal Code');
        req('addressChange', deductorAddressChange, 'Address Change');
        req('deductorPhone', deductorPhone, 'Phone Number');
        if (deductorPhone && deductorPhone.length < 6) e.deductorPhone = 'Enter a valid phone number';
        req('deductorEmail', deductorEmail, 'Email Address');
        if (deductorEmail && !EMAIL_RE.test(deductorEmail)) e.deductorEmail = 'Enter a valid email address';
        req('respName', respName, 'Full Name');
        req('respDesg', respDesg, 'Designation');
        req('respFatherName', respFatherName, "Father's Name");
        req('respEmail', respEmail, 'Email');
        if (respEmail && !EMAIL_RE.test(respEmail)) e.respEmail = 'Enter a valid email address';
        req('respMobile', respMobile, 'Mobile Number');
        if (respMobile && respMobile.length !== 10) e.respMobile = 'Mobile Number must be 10 digits';
        req('respPan', respPan, 'PAN Number');
        if (respPan && !PAN_RE.test(respPan)) e.respPan = 'Enter a valid PAN (e.g. ABCDE1234F)';
        return e;
    };

    // Once errors are shown, keep them in step with what the user types.
    useEffect(() => {
        if (Object.keys(tdsErrors).length > 0) setTdsErrors(validateTds());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [financialYear, tdsCompanyName, tan, orgPanNumber, orgGstin, deductorName, tdsAddress, tdsCountry, tdsState, tdsTownCity, tdsZipCode,
        deductorAddressChange, deductorPhone, deductorEmail, respName, respDesg, respFatherName, respEmail, respMobile, respPan]);

    const tdsErrCls = (key: string) => (tdsErrors[key] ? ' !border-rose-400 ring-2 ring-rose-500/10' : '');
    const TdsFieldError: React.FC<{ k: string }> = ({ k }) =>
        tdsErrors[k] ? <p data-tds-error="true" className="text-[11px] font-semibold text-rose-600 mt-1.5">{tdsErrors[k]}</p> : null;

    const handleSaveTds = async () => {
        const errs = validateTds();
        if (Object.keys(errs).length > 0) {
            setTdsErrors(errs);
            setTimeout(() => document.querySelector('[data-tds-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
            return;
        }
        setTdsErrors({});
        try {
            const nowIso = new Date().toISOString();
            const configValue = {
                enableTds, financialYear, tdsEffectiveFrom, defaultRegime, respName, respDesg, respFatherName, respEmail, respMobile, respPan,
                address: tdsAddress, country: tdsCountry, state: tdsState, townCity: tdsTownCity, zipCode: tdsZipCode,
                companyName: tdsCompanyName, deductorName, deductorBranch, deductorAddressChange, deductorStdCode, deductorPhone, deductorEmail,
            };
            const { error } = await supabase.from('operational_config').upsert({ config_key: `tds_settings:${selectedTarget}`, config_value: configValue, updated_at: nowIso }, { onConflict: 'config_key' });
            if (error) throw error;
            const nextFields = buildTdsFields({ ...configValue, tan, orgPanNumber, orgGstin });
            await recordStatutoryAuditVersion({
                target: selectedTarget,
                section: 'tds',
                previousEffectiveFrom: loadedTdsSnapshotRef.current?.effectiveFrom ?? DEFAULT_EFFECTIVE_FROM,
                nextEffectiveFrom: tdsEffectiveFrom || DEFAULT_EFFECTIVE_FROM,
                previousFields: loadedTdsSnapshotRef.current?.fields,
                nextFields,
                nowIso,
                versionOnFieldChange: true,
            });
            loadedTdsSnapshotRef.current = { effectiveFrom: tdsEffectiveFrom || DEFAULT_EFFECTIVE_FROM, fields: nextFields };
            setIsEditingTds(false);
            if (drawerSection === 'tds') onSaved?.('tds', nowIso);
        } catch (err) {
            console.error('Error saving TDS settings:', err);
            alert('Failed to save TDS settings. Please try again.');
        }
    };

    const handleCancelTds = () => {
        if (backupTds) {
            setEnableTds(backupTds.enableTds); setFinancialYear(backupTds.financialYear); setTdsEffectiveFrom(backupTds.tdsEffectiveFrom || '2023-01-01'); setDefaultRegime(backupTds.defaultRegime); setRespName(backupTds.respName); setRespDesg(backupTds.respDesg); setRespFatherName(backupTds.respFatherName); setRespEmail(backupTds.respEmail);
            setRespMobile(backupTds.respMobile); setRespPan(backupTds.respPan);
            setTdsAddress(backupTds.tdsAddress); setTdsCountry(backupTds.tdsCountry); setTdsState(backupTds.tdsState); setTdsTownCity(backupTds.tdsTownCity); setTdsZipCode(backupTds.tdsZipCode);
            setTdsCompanyName(backupTds.tdsCompanyName); setDeductorName(backupTds.deductorName); setDeductorBranch(backupTds.deductorBranch);
            setDeductorAddressChange(backupTds.deductorAddressChange); setDeductorStdCode(backupTds.deductorStdCode); setDeductorPhone(backupTds.deductorPhone); setDeductorEmail(backupTds.deductorEmail);
        }
        setTdsErrors({});
        setIsEditingTds(false);
        if (drawerSection === 'tds') onClose?.();
    };

    const toggleBelowLimitComponent = (item: string) => {
        setBelowLimitComponents(prev => prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]);
    };

    // Sample EPF Calculation logic
    const samplePfWage = pfContributionBasis === 'limit' 
        ? (parseFloat(pfWageCeiling) || 15000) 
        : 20000;
        
    const sampleEmployeeSharePct = parseFloat(empRate) || 12;
    const sampleEmployeeShareAmount = Math.round((samplePfWage * sampleEmployeeSharePct) / 100);

    // Employer PF Wage tracks unified PF Wage Ceiling / Actual Earnings selection
    const sampleEmprPfWage = samplePfWage;

    const sampleEpsRate = parseFloat(emprRate) || 8.33;
    const sampleEmployerRatePct = sampleEmployeeSharePct;
    
    const sampleEpsWageLimit = parseFloat(pensionWageLimit) || 15000;
    const sampleEpsWage = Math.min(sampleEmprPfWage, sampleEpsWageLimit);
    const sampleEpsShareAmount = Math.round((sampleEpsWage * sampleEpsRate) / 100);
    
    const sampleTotalEmployerAmount = Math.round((sampleEmprPfWage * sampleEmployerRatePct) / 100);
    const sampleEpfShareAmount = Math.max(0, sampleTotalEmployerAmount - sampleEpsShareAmount);
    
    const sampleEpfRatePct = Math.max(0, sampleEmployerRatePct - sampleEpsRate);
    
    const sampleEdliWageLimit = parseFloat(edliWageLimit) || 15000;
    const sampleEdliWage = Math.min(sampleEmprPfWage, sampleEdliWageLimit);
    const sampleEdliRateVal = parseFloat(edliRate) || 0.5;
    const sampleEdliAmount = Math.round((sampleEdliWage * sampleEdliRateVal) / 100);
    
    let sampleAdminWage = sampleEmprPfWage;
    if (pfAdminBasis === 'pension') {
        sampleAdminWage = Math.min(sampleEmprPfWage, sampleEpsWageLimit);
    } else if (pfAdminBasis === 'edli') {
        sampleAdminWage = Math.min(sampleEmprPfWage, sampleEdliWageLimit);
    }
    const sampleAdminChargesAmount = Math.round((sampleAdminWage * (parseFloat(pfAdminRate) || 0.5)) / 100);
    const showEdliAndAdminInSample = includeEdliCtc || includePfAdminChargesInCtc;
    
    const sampleTotalRemittance = sampleEmployeeShareAmount + sampleEpsShareAmount + sampleEpfShareAmount + 
        (showEdliAndAdminInSample ? sampleEdliAmount : 0) + (includePfAdminChargesInCtc ? sampleAdminChargesAmount : 0);

    return (
        <div className={drawerSection ? "flex flex-col h-full bg-white" : "h-full overflow-y-auto bg-[#F8FAFC]"}>
            {drawerSection && (
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
                    <div className="flex items-center gap-3">
                        {drawerSection === 'pf' ? <Shield size={18} className="text-indigo-600" /> : <Calculator size={18} className="text-indigo-600" />}
                        <h3 className="text-base font-bold text-slate-800">
                            {drawerSection === 'pf' ? 'Provident Fund (PF)' : 'TDS Configuration'}
                        </h3>
                    </div>
                    <div className="flex items-center gap-4">
                        {drawerSection === 'pf' && (
                            <label className="flex items-center gap-2.5 cursor-pointer">
                                <span className="text-xs font-medium text-slate-600">Enable PF</span>
                                <input type="checkbox" checked={enablePf} onChange={() => setEnablePf(!enablePf)} className="sr-only peer" />
                                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-4 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] relative after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                            </label>
                        )}
                        <button
                            type="button"
                            onClick={() => (drawerSection === 'pf' ? handleCancelPf() : handleCancelTds())}
                            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            aria-label="Close drawer"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>
            )}
            <div className={drawerSection ? "flex-1 overflow-y-auto overflow-x-hidden p-6 space-y-6" : "p-4 lg:p-8 w-full space-y-8 animate-in fade-in duration-300 pb-20"}>
                {/* Top Header Bar */}
                {!drawerSection && (
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white px-5 py-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5">
                            <h2 className="text-base font-bold text-slate-800 tracking-tight">PF &amp; TDS Settings</h2>
                            <span className="group/hdrtip relative inline-flex items-center">
                                <Info size={14} className="text-slate-400 cursor-help" />
                                <span className="invisible group-hover/hdrtip:visible absolute top-full left-1/2 -translate-x-1/2 mt-2 w-64 p-2.5 bg-slate-900 text-white text-[11px] rounded-lg shadow-xl z-50 text-center leading-relaxed font-normal pointer-events-none">
                                    Manage PF and TDS configurations for your organization.
                                </span>
                            </span>
                        </div>
                        <div className="relative group/select">
                            <select
                                value={selectedTarget}
                                onChange={(e) => setSelectedTarget(e.target.value)}
                                className="pl-3.5 pr-9 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 transition-all appearance-none min-w-[180px]"
                            >
                                <optgroup label="Business Units" className="font-semibold text-slate-900 bg-white">
                                    {BUSINESS_UNITS.map(bu => (
                                        <option key={bu} value={`bu:${bu}`} className="font-medium">{bu}</option>
                                    ))}
                                </optgroup>
                            </select>
                            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-hover/select:text-indigo-500 transition-colors" size={14} />
                        </div>
                        <span className="text-[11px] text-slate-400 italic">({pfLastUpdated})</span>
                    </div>
                </div>
                )}

                <div className="space-y-8">
                    {(!drawerSection || drawerSection === 'pf') && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {/* PF Section */}
                        <div className={drawerSection ? "bg-white space-y-4" : "bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"}>
                            {/* PF Card Header */}
                            {!drawerSection && (
                            <div className="px-6 py-3.5 border-b border-slate-200/80 flex items-center justify-between">
                                <h3 className="text-sm font-semibold text-slate-800">Provident Fund (PF)</h3>
                                <div className="flex items-center gap-3">
                                    {isEditingPf ? (
                                        <div className="flex items-center gap-2">
                                            <button onClick={handleCancelPf} className="px-3.5 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium text-xs transition-colors">Cancel</button>
                                            <button onClick={handleSavePf} className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-xs flex items-center gap-1.5 shadow-sm transition-all"><Save size={14} /> Save</button>
                                        </div>
                                    ) : (
                                        <button onClick={handleEditPf} className="px-3.5 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium text-xs flex items-center gap-1.5 transition-all">
                                            <Edit2 size={13} /> Edit Settings
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setIsPfExpanded(prev => !prev)}
                                        className="p-1 text-slate-400 hover:text-slate-600 rounded transition-colors"
                                        aria-label={isPfExpanded ? 'Collapse PF section' : 'Expand PF section'}
                                    >
                                        {isPfExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </button>
                                </div>
                            </div>
                            )}

                            {(drawerSection === 'pf' || isPfExpanded) && (
                                <div className="divide-y divide-slate-100">
                                    {/* Enable PF Toggle Row */}
                                    {!drawerSection && (
                                    <div className="px-6 py-3.5 flex items-center justify-between">
                                        <span className="text-xs font-medium text-slate-700">Enable Provident Fund (PF)</span>
                                        <label className={`relative inline-flex items-center ${isEditingPf ? 'cursor-pointer' : 'cursor-default opacity-80'}`}>
                                            <input type="checkbox" checked={enablePf} onChange={() => isEditingPf && setEnablePf(!enablePf)} className="sr-only peer" />
                                            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-4 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                                        </label>
                                    </div>
                                    )}

                                    {!enablePf && drawerSection === 'pf' && (
                                        <div className="p-6 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                                            Provident Fund (PF) is currently disabled. Toggle &quot;Enable PF&quot; above to configure settings.
                                        </div>
                                    )}

                                    {enablePf && (
                                        <div className={`${drawerSection ? 'pt-2' : 'p-6'} animate-in fade-in slide-in-from-top-2 duration-300`}>
                                            <div className={drawerSection ? "space-y-6" : "grid grid-cols-1 xl:grid-cols-12 gap-8 items-start"}>
                                                {/* Form Fields */}
                                                <div className={drawerSection ? "space-y-6" : "xl:col-span-8 space-y-6"}>
                                                    {/* General PF Details */}
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                                        <div>
                                                            <PfFieldLabel
                                                                label="EPF Code (Registration Number)"
                                                                required
                                                                tooltip="Your organization's EPFO establishment registration code (e.g. GJ/AHD/2321111/001)."
                                                            />
                                                            <input
                                                                type="text"
                                                                value={pfNumber}
                                                                onChange={e => setPfNumber(e.target.value)}
                                                                disabled={!isEditingPf}
                                                                placeholder="AA/AAA/1234567/000"
                                                                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-300 disabled:bg-slate-50/70 disabled:text-slate-600 disabled:cursor-not-allowed"
                                                            />
                                                        </div>

                                                        <div>
                                                            <PfFieldLabel label="Establishment Name" required />
                                                            <input
                                                                type="text"
                                                                value={establishmentName}
                                                                onChange={e => setEstablishmentName(e.target.value)}
                                                                disabled={!isEditingPf}
                                                                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all disabled:bg-slate-50/70 disabled:text-slate-600 disabled:cursor-not-allowed"
                                                            />
                                                        </div>

                                                        <div>
                                                            <PfFieldLabel label="EPF Registration Date" required />
                                                            <div className="relative">
                                                                <input
                                                                    type="date"
                                                                    value={epfJoiningDate}
                                                                    onChange={e => setEpfJoiningDate(e.target.value)}
                                                                    disabled={!isEditingPf}
                                                                    className={`w-full h-10 px-3 ${isEditingPf && epfJoiningDate ? 'pr-8' : ''} bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all disabled:bg-slate-50/70 disabled:text-slate-600 disabled:cursor-not-allowed`}
                                                                />
                                                                {isEditingPf && epfJoiningDate && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setEpfJoiningDate('')}
                                                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                                                        title="Clear date"
                                                                    >
                                                                        <X size={13} />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <PfFieldLabel label="Deduction Cycle" />
                                                            <input
                                                                type="text"
                                                                value="Monthly"
                                                                disabled
                                                                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-600 cursor-not-allowed"
                                                            />
                                                        </div>

                                                        <div>
                                                            <PfFieldLabel
                                                                label="Calculate PF contribution based on"
                                                                tooltip="Choose whether PF is computed on actual eligible earnings or capped at a statutory wage ceiling."
                                                            />
                                                            <div className="space-y-2 pt-1">
                                                                <PfRadioOption
                                                                    checked={pfContributionBasis === 'actual'}
                                                                    onSelect={() => {
                                                                        setPfContributionBasis('actual');
                                                                        setEmprPfContributionBasis('actual');
                                                                    }}
                                                                    disabled={!isEditingPf}
                                                                    label="Actual Earnings (All Employees)"
                                                                />
                                                                <PfRadioOption
                                                                    checked={pfContributionBasis === 'limit'}
                                                                    onSelect={() => {
                                                                        setPfContributionBasis('limit');
                                                                        setEmprPfContributionBasis('limit');
                                                                        if (pfWageCeiling && empRate) {
                                                                            const ceiling = parseFloat(pfWageCeiling) || 0;
                                                                            const rate = parseFloat(empRate) || 0;
                                                                            setEmpLimit(Math.round((ceiling * rate) / 100).toString());
                                                                            setEmprPfWageCeiling(pfWageCeiling);
                                                                        }
                                                                    }}
                                                                    disabled={!isEditingPf}
                                                                    label="Specific Contribution Limit (Employee level)"
                                                                />
                                                            </div>
                                                        </div>

                                                        {pfContributionBasis === 'limit' && (
                                                            <div>
                                                                <PfFieldLabel
                                                                    label="PF Wage Ceiling Limit"
                                                                    required
                                                                    tooltip="Maximum monthly PF wage considered for contribution calculation."
                                                                />
                                                                <PfUnitInput
                                                                    value={pfWageCeiling}
                                                                    onChange={val => {
                                                                        setPfWageCeiling(val);
                                                                        setEmprPfWageCeiling(val);
                                                                        const ceiling = parseFloat(val) || 0;
                                                                        const rate = parseFloat(empRate) || 0;
                                                                        setEmpLimit(Math.round((ceiling * rate) / 100).toString());
                                                                        const eps = parseFloat(emprRate) || 0;
                                                                        setEmprLimit(Math.round((ceiling * eps) / 100).toString());
                                                                    }}
                                                                    unit="₹"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="15000"
                                                                />
                                                            </div>
                                                        )}

                                                        {pfContributionBasis === 'limit' && (
                                                            <div>
                                                                <PfFieldLabel
                                                                    label="PF Monthly Contribution Cap"
                                                                    tooltip="If no capping set, then actual contribution will be deducted as Employee Contribution. If Zero, then actual deduction will be considered."
                                                                />
                                                                <PfUnitInput
                                                                    value={empLimit}
                                                                    unit="₹"
                                                                    disabled={true}
                                                                    readOnlyStyle={true}
                                                                />
                                                            </div>
                                                        )}

                                                        <div>
                                                            <PfFieldLabel label="Effective From" required />
                                                            <input
                                                                type="date"
                                                                value={pfEffectiveFrom}
                                                                onChange={e => setPfEffectiveFrom(e.target.value)}
                                                                disabled={!isEditingPf}
                                                                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all disabled:bg-slate-50/70 disabled:text-slate-600 disabled:cursor-not-allowed"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Employee Contribution Settings */}
                                                    <div className="space-y-4 pt-2 border-t border-slate-100">
                                                        <div className="bg-slate-50 border-l-[3px] border-indigo-600 px-3 py-2 rounded-r">
                                                            <span className="text-xs font-semibold text-slate-700">Employee Contribution Settings</span>
                                                        </div>

                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                                            <div>
                                                                <PfFieldLabel
                                                                    label="Employee Contribution Rate (%) (Account 1)"
                                                                    required
                                                                    tooltip="PF will be calculated on Basic Salary + Dearness Allowance (DA)."
                                                                />
                                                                <PfUnitInput
                                                                    value={empRate}
                                                                    onChange={val => {
                                                                        setEmpRate(val);
                                                                        if (pfContributionBasis === 'limit' && pfWageCeiling) {
                                                                            const ceiling = parseFloat(pfWageCeiling) || 0;
                                                                            const rate = parseFloat(val) || 0;
                                                                            setEmpLimit(Math.round((ceiling * rate) / 100).toString());
                                                                        }
                                                                    }}
                                                                    unit="%"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="12.00"
                                                                    allowDecimal
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Employer Contribution Settings */}
                                                    <div className="space-y-4 pt-2 border-t border-slate-100">
                                                        <div className="bg-slate-50 border-l-[3px] border-indigo-600 px-3 py-2 rounded-r">
                                                            <span className="text-xs font-semibold text-slate-700">Employer Contribution Settings</span>
                                                        </div>

                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                                            <div>
                                                                <PfFieldLabel
                                                                    label="Employees' Pension Scheme (EPS) (Account 10)"
                                                                    required
                                                                    tooltip="Portion of employer contribution allocated to Employees' Pension Scheme (standard 8.33%)."
                                                                />
                                                                <PfUnitInput
                                                                    value={emprRate}
                                                                    onChange={val => {
                                                                        setEmprRate(val);
                                                                        if (pfWageCeiling) {
                                                                            const ceiling = parseFloat(pfWageCeiling) || 0;
                                                                            const rate = parseFloat(val) || 0;
                                                                            setEmprLimit(Math.round((ceiling * rate) / 100).toString());
                                                                        }
                                                                    }}
                                                                    unit="%"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="8.33"
                                                                    allowDecimal
                                                                />
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="Employees' Provident Fund (EPF) (Account 1)"
                                                                    tooltip="Balancing employer share: Employee Contribution Rate minus EPS rate."
                                                                />
                                                                <PfUnitInput
                                                                    value={(() => {
                                                                        const emp = parseFloat(empRate) || 0;
                                                                        const empr = parseFloat(emprRate) || 0;
                                                                        return Math.max(0, Math.round((emp - empr) * 100) / 100).toFixed(2);
                                                                    })()}
                                                                    unit="%"
                                                                    disabled={true}
                                                                    readOnlyStyle={true}
                                                                />
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="EDLI Wage Limit"
                                                                    required
                                                                    tooltip="Maximum monthly wage ceiling for Employees' Deposit Linked Insurance (EDLI) calculation."
                                                                />
                                                                <PfUnitInput
                                                                    value={edliWageLimit}
                                                                    onChange={val => setEdliWageLimit(val)}
                                                                    unit="₹"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="15000"
                                                                />
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="Pension Wage Limit"
                                                                    required
                                                                    tooltip="Statutory Pension Wage Limit is ₹15,000 under standard EPFO mandates."
                                                                />
                                                                <PfUnitInput
                                                                    value={pensionWageLimit}
                                                                    onChange={val => setPensionWageLimit(val)}
                                                                    unit="₹"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="15000"
                                                                />
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="PF Admin Charges (Account 2)"
                                                                    required
                                                                    tooltip="EPFO administrative charges percentage (standard 0.50%)."
                                                                />
                                                                <PfUnitInput
                                                                    value={pfAdminRate}
                                                                    onChange={val => setPfAdminRate(val)}
                                                                    unit="%"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="0.50"
                                                                    allowDecimal
                                                                />
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="Minimum Monthly PF Admin Charges"
                                                                    required
                                                                    tooltip="Minimum total monthly PF admin charge payable by establishment."
                                                                />
                                                                <PfUnitInput
                                                                    value={minMonthlyPfAdmin}
                                                                    onChange={val => setMinMonthlyPfAdmin(val)}
                                                                    unit="₹"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="500"
                                                                />
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="EDLI Contribution (Account 21)"
                                                                    required
                                                                    tooltip="Employer contribution rate towards EDLI scheme (standard 0.50%)."
                                                                />
                                                                <PfUnitInput
                                                                    value={edliRate}
                                                                    onChange={val => setEdliRate(val)}
                                                                    unit="%"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="0.50"
                                                                    allowDecimal
                                                                />
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="EDLI Admin Charges (Account 22)"
                                                                    required
                                                                    tooltip="EDLI Admin charges are waived under current statutory mandates and normally remain 0."
                                                                />
                                                                <PfUnitInput
                                                                    value={edliAdminRate}
                                                                    onChange={val => setEdliAdminRate(val)}
                                                                    unit="%"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="0.00"
                                                                    allowDecimal
                                                                />
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="Minimum Monthly EDLI Admin Charges"
                                                                    required
                                                                    tooltip="Monthly EDLI Admin charges are waived under current statutory mandates and normally remain 0."
                                                                />
                                                                <PfUnitInput
                                                                    value={minMonthlyEdliAdmin}
                                                                    onChange={val => setMinMonthlyEdliAdmin(val)}
                                                                    unit="₹"
                                                                    disabled={!isEditingPf}
                                                                    placeholder="0"
                                                                />
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="Select the contribution basis for PF admin charges"
                                                                    tooltip="Choose which wage base is used when computing PF administrative charges."
                                                                />
                                                                <div className="relative">
                                                                    <select
                                                                        value={pfAdminContributionBasis}
                                                                        onChange={e => setPfAdminContributionBasis(e.target.value as any)}
                                                                        disabled={!isEditingPf}
                                                                        className="w-full h-10 pl-3 pr-9 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none disabled:bg-slate-50/70 disabled:text-slate-600 disabled:cursor-not-allowed cursor-pointer"
                                                                    >
                                                                        <option value="employee">Employee&apos;s PF Wages</option>
                                                                        <option value="employer">Employer&apos;s PF Wages</option>
                                                                        <option value="higher">Higher of the two</option>
                                                                    </select>
                                                                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                                                </div>
                                                            </div>

                                                            <div>
                                                                <PfFieldLabel
                                                                    label="Calculate PF admin charges based on"
                                                                    tooltip="PF admin charges are calculated on PF wages as per current EPFO guidelines."
                                                                />
                                                                <div className="relative">
                                                                    <select
                                                                        value={pfAdminBasis}
                                                                        onChange={e => {
                                                                            const next = e.target.value as any;
                                                                            if (pfAdminBasis !== next) {
                                                                                window.alert("⚠ Changing this setting may affect PF compliance. Consult your CA or PF consultant before making changes.");
                                                                            }
                                                                            setPfAdminBasis(next);
                                                                        }}
                                                                        disabled={!isEditingPf}
                                                                        className="w-full h-10 pl-3 pr-9 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none disabled:bg-slate-50/70 disabled:text-slate-600 disabled:cursor-not-allowed cursor-pointer"
                                                                    >
                                                                        <option value="pf">PF Wages</option>
                                                                        <option value="pension">Pension Wages</option>
                                                                        <option value="edli">EDLI Wages</option>
                                                                    </select>
                                                                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="pt-2">
                                                            <PfFieldLabel
                                                                label="When generating the PF challan, what would you like to include in the Gross Wages?"
                                                                tooltip="'Gross Earnings' is the standard for statutory ECR filing."
                                                            />
                                                            <div className="space-y-2 pt-1">
                                                                <PfRadioOption
                                                                    checked={pfChallanGrossBasis === 'rate'}
                                                                    onSelect={() => setPfChallanGrossBasis('rate')}
                                                                    disabled={!isEditingPf}
                                                                    label="Gross Rate"
                                                                />
                                                                <PfRadioOption
                                                                    checked={pfChallanGrossBasis === 'earning'}
                                                                    onSelect={() => setPfChallanGrossBasis('earning')}
                                                                    disabled={!isEditingPf}
                                                                    label="Gross Earning"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* CTC & Payslip Inclusion */}
                                                    <div className="space-y-3 pt-2 border-t border-slate-100">
                                                        <h4 className="text-xs font-semibold text-slate-700 pb-2 border-b border-slate-100">CTC &amp; Payslip Inclusion</h4>
                                                        <div className="space-y-2.5 pt-1">
                                                            <PfCheckboxOption
                                                                checked={includeEmprContri}
                                                                onToggle={() => setIncludeEmprContri(!includeEmprContri)}
                                                                disabled={!isEditingPf}
                                                                label="Include employer's contribution in employee's CTC"
                                                            />
                                                            <PfCheckboxOption
                                                                checked={includePfAdminChargesInCtc}
                                                                onToggle={() => {
                                                                    const nextVal = !includePfAdminChargesInCtc;
                                                                    setIncludePfAdminChargesInCtc(nextVal);
                                                                    setIncludeEdliCtc(nextVal);
                                                                    setIncludeEdliAdminCtc(nextVal);
                                                                }}
                                                                disabled={!isEditingPf}
                                                                label="Include PF & Admin charges in employee's CTC"
                                                            />
                                                            <PfCheckboxOption
                                                                checked={includeEmprContriInPayslip}
                                                                onToggle={() => setIncludeEmprContriInPayslip(!includeEmprContriInPayslip)}
                                                                disabled={!isEditingPf}
                                                                label="Include employer's contribution in payslip"
                                                            />
                                                            <PfCheckboxOption
                                                                checked={includeEdliPayslip}
                                                                onToggle={() => setIncludeEdliPayslip(!includeEdliPayslip)}
                                                                disabled={!isEditingPf}
                                                                label="Include employer's EDLI contribution in payslip"
                                                            />
                                                            <PfCheckboxOption
                                                                checked={includeEdliAdminPayslip}
                                                                onToggle={() => setIncludeEdliAdminPayslip(!includeEdliAdminPayslip)}
                                                                disabled={!isEditingPf}
                                                                label="Include EDLI Admin charges in payslip"
                                                            />
                                                            <PfCheckboxOption
                                                                checked={includePfAdminChargesInPayslip}
                                                                onToggle={() => setIncludePfAdminChargesInPayslip(!includePfAdminChargesInPayslip)}
                                                                disabled={!isEditingPf}
                                                                label="Include PF Admin charges in payslip"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Additional Settings */}
                                                    <div className="space-y-3 pt-2 border-t border-slate-100">
                                                        <h4 className="text-xs font-semibold text-slate-700 pb-2 border-b border-slate-100">Additional Settings</h4>
                                                        <div className="space-y-2.5 pt-1">
                                                            <PfCheckboxOption
                                                                checked={includeNoPfInChallan}
                                                                onToggle={() => setIncludeNoPfInChallan(!includeNoPfInChallan)}
                                                                disabled={!isEditingPf}
                                                                label="Include employees with no PF contribution in challan"
                                                            />
                                                            <PfCheckboxOption
                                                                checked={isVpfApplicable}
                                                                onToggle={() => setIsVpfApplicable(!isVpfApplicable)}
                                                                disabled={!isEditingPf}
                                                                label="Is Voluntary Provident Fund (VPF) applicable?"
                                                                tooltip="Allow employees to contribute voluntarily above the statutory PF rate."
                                                            />
                                                            <PfCheckboxOption
                                                                checked={considerPfPerquisite}
                                                                onToggle={() => setConsiderPfPerquisite(!considerPfPerquisite)}
                                                                disabled={!isEditingPf}
                                                                label="Consider PF Perquisite?"
                                                                tooltip="Compute taxable perquisite when employer PF/VPF contributions exceed statutory limits."
                                                            />

                                                            {considerPfPerquisite && (
                                                                <div className="pl-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 pt-2 animate-in slide-in-from-top-2 duration-200">
                                                                    <div>
                                                                        <PfFieldLabel label="PF Perquisite Rate (%)" required />
                                                                        <PfUnitInput
                                                                            value={pfPerquisiteRate}
                                                                            onChange={val => setPfPerquisiteRate(val)}
                                                                            unit="%"
                                                                            disabled={!isEditingPf}
                                                                            placeholder="8.25"
                                                                            allowDecimal
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <PfFieldLabel label="PF Perquisite Exemption Limit" required />
                                                                        <PfUnitInput
                                                                            value={pfPerquisiteLimit}
                                                                            onChange={val => setPfPerquisiteLimit(val)}
                                                                            unit="₹"
                                                                            disabled={!isEditingPf}
                                                                            placeholder="250000"
                                                                        />
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Right Column: Sample EPF Calculation (hidden in side panel) */}
                                                {!drawerSection && (
                                                <div className="xl:col-span-4">
                                                    <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-5 sticky top-6">
                                                        <h4 className="text-xs font-semibold text-slate-800 pb-3 border-b border-slate-100">Sample EPF Calculation</h4>

                                                        <div className="py-3.5 border-b border-slate-100 flex justify-between items-center">
                                                            <span className="text-xs font-medium text-slate-700">Employee Share ({sampleEmployeeSharePct}%)</span>
                                                            <span className="text-xs font-semibold text-slate-800 tabular-nums">₹ {sampleEmployeeShareAmount.toLocaleString('en-IN')}</span>
                                                        </div>

                                                        <div className="py-3.5 space-y-2.5 border-b border-slate-100">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-xs font-medium text-slate-700">EPS Share ({sampleEpsRate}%)</span>
                                                                <span className="text-xs font-semibold text-slate-800 tabular-nums">₹ {sampleEpsShareAmount.toLocaleString('en-IN')}</span>
                                                            </div>
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-xs font-medium text-slate-700">EPF Share ({sampleEpfRatePct.toFixed(2).replace(/\.00$/, '')}%)</span>
                                                                <span className="text-xs font-semibold text-slate-800 tabular-nums">₹ {sampleEpfShareAmount.toLocaleString('en-IN')}</span>
                                                            </div>
                                                            {showEdliAndAdminInSample && (
                                                                <div className="flex justify-between items-center text-indigo-600">
                                                                    <span className="text-xs font-medium">EDLI ({sampleEdliRateVal}%)</span>
                                                                    <span className="text-xs font-semibold tabular-nums">₹ {sampleEdliAmount.toLocaleString('en-IN')}</span>
                                                                </div>
                                                            )}
                                                            {includePfAdminChargesInCtc && (
                                                                <div className="flex justify-between items-center text-indigo-600">
                                                                    <span className="text-xs font-medium">PF Admin Charges ({parseFloat(pfAdminRate) || 0.5}%)</span>
                                                                    <span className="text-xs font-semibold tabular-nums">₹ {sampleAdminChargesAmount.toLocaleString('en-IN')}</span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="pt-3.5 flex justify-between items-center">
                                                            <span className="text-xs font-medium text-slate-600">Total Remittance</span>
                                                            <span className="text-sm font-semibold text-indigo-600 tabular-nums">₹ {sampleTotalRemittance.toLocaleString('en-IN')}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    )}

                    {(!drawerSection || drawerSection === 'tds') && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150">
                            {/* TDS Section */}
                            <div className={drawerSection ? "bg-white space-y-6" : "bg-white rounded-xl border border-slate-200 shadow-sm space-y-8 p-8"}>
                                {!drawerSection && (
                                <div className="flex justify-between items-center pb-6 border-b border-slate-300">
                                    <div className="flex items-center gap-3">
                                        <Calculator size={20} className="text-indigo-600" />
                                        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">TDS CONFIGURATION</h3>
                                    </div>
                                    <div className="flex items-center gap-6">
                                        <div className="flex items-center gap-4">
                                            {isEditingTds ? (
                                                <div className="flex gap-2">
                                                    <button onClick={handleCancelTds} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium text-sm transition-colors">Cancel</button>
                                                    <button onClick={handleSaveTds} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-sm flex items-center gap-2 shadow-sm transition-all"><Save size={16} /> Save Settings</button>
                                                </div>
                                            ) : (
                                                <button onClick={handleEditTds} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium text-sm flex items-center gap-2 transition-all">
                                                    <Edit2 size={16} /> Edit Settings
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                )}

                                <div className="space-y-10">

                                    {enableTds && (
                                        <div className="space-y-10 animate-in fade-in slide-in-from-top-2 duration-300">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                <div>
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Financial Year <span className="text-rose-500">*</span></label>
                                                    <div className="relative group">
                                                        <select
                                                            value={financialYear}
                                                            onChange={e => setFinancialYear(e.target.value)}
                                                            disabled={!isEditingTds}
                                                            className={`w-full pl-5 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70 appearance-none cursor-pointer${tdsErrCls('financialYear')}`}
                                                        >
                                                            <option value="">Select Financial Year...</option>
                                                            {FINANCIAL_YEARS.map(fy => (
                                                                <option key={fy} value={fy}>{fy}</option>
                                                            ))}
                                                        </select>
                                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                                    </div>
                                                        <TdsFieldError k="financialYear" />
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Company Name <span className="text-rose-500">*</span></label>
                                                    <input
                                                        type="text"
                                                        value={tdsCompanyName}
                                                        onChange={e => setTdsCompanyName(e.target.value.slice(0, 150))}
                                                        disabled={!isEditingTds}
                                                        maxLength={150}
                                                        placeholder="Enter company name"
                                                        className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('companyName')}`}
                                                    />
                                                    <TdsFieldError k="companyName" />
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">TAN Number <span className="text-rose-500">*</span></label>
                                                    <input type="text" value={tan} disabled className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono font-bold text-slate-800 uppercase transition-all placeholder:normal-case opacity-70 cursor-not-allowed${tdsErrCls('tan')}`} placeholder="Not set in Organization Tax Details" />
                                                    <TdsFieldError k="tan" />
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">PAN Number <span className="text-rose-500">*</span></label>
                                                    <input type="text" value={orgPanNumber} disabled className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono font-bold text-slate-800 uppercase transition-all placeholder:normal-case opacity-70 cursor-not-allowed${tdsErrCls('orgPan')}`} placeholder="Not set in Organization Tax Details" />
                                                    <TdsFieldError k="orgPan" />
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">GST Number <span className="text-rose-500">*</span></label>
                                                    <input type="text" value={orgGstin} disabled className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono font-bold text-slate-800 uppercase transition-all placeholder:normal-case opacity-70 cursor-not-allowed${tdsErrCls('orgGst')}`} placeholder="Not set in Organization Tax Details" />
                                                    <TdsFieldError k="orgGst" />
                                                </div>
                                            </div>

                                            <div className="pt-8 border-t border-slate-300 space-y-8">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                                                        <Building2 size={18} strokeWidth={2.5} />
                                                    </div>
                                                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">Deductor Details <span className="text-rose-500">*</span></h4>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Name <span className="text-rose-500">*</span></label>
                                                        <input
                                                            type="text"
                                                            value={deductorName}
                                                            onChange={e => setDeductorName(e.target.value.slice(0, 150))}
                                                            disabled={!isEditingTds}
                                                            maxLength={150}
                                                            placeholder="Enter deductor name"
                                                            className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('deductorName')}`}
                                                        />
                                                        <TdsFieldError k="deductorName" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Branch</label>
                                                        <input
                                                            type="text"
                                                            value={deductorBranch}
                                                            onChange={e => setDeductorBranch(e.target.value.slice(0, 100))}
                                                            disabled={!isEditingTds}
                                                            maxLength={100}
                                                            placeholder="Enter branch"
                                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70"
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Address <span className="text-rose-500">*</span></label>
                                                    <input
                                                        type="text"
                                                        value={tdsAddress}
                                                        onChange={e => setTdsAddress(e.target.value.slice(0, 255))}
                                                        disabled={!isEditingTds}
                                                        maxLength={255}
                                                        placeholder="Enter address"
                                                        className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('address')}`}
                                                    />
                                                    <TdsFieldError k="address" />
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Country <span className="text-rose-500">*</span></label>
                                                        <div className="relative group">
                                                            <select
                                                                value={tdsCountry}
                                                                onChange={e => { setTdsCountry(e.target.value); setTdsState(''); }}
                                                                disabled={!isEditingTds}
                                                                className={`w-full pl-5 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70 appearance-none cursor-pointer${tdsErrCls('country')}`}
                                                            >
                                                                <option value="">Select Country</option>
                                                                {allCountries.map(c => (
                                                                    <option key={c.isoCode} value={c.isoCode}>{c.name}</option>
                                                                ))}
                                                            </select>
                                                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                                        </div>
                                                            <TdsFieldError k="country" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">State <span className="text-rose-500">*</span></label>
                                                        <div className="relative group">
                                                            <select
                                                                value={tdsState}
                                                                onChange={e => setTdsState(e.target.value)}
                                                                disabled={!isEditingTds || !tdsCountry}
                                                                className={`w-full pl-5 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70 appearance-none cursor-pointer${tdsErrCls('state')}`}
                                                            >
                                                                <option value="">Select State</option>
                                                                {tdsStatesForCountry.map(s => (
                                                                    <option key={s.isoCode} value={s.isoCode}>{s.name}</option>
                                                                ))}
                                                            </select>
                                                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                                        </div>
                                                            <TdsFieldError k="state" />
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Town/City <span className="text-rose-500">*</span></label>
                                                        <input
                                                            type="text"
                                                            value={tdsTownCity}
                                                            onChange={e => setTdsTownCity(e.target.value)}
                                                            disabled={!isEditingTds}
                                                            placeholder="Enter town/city"
                                                            className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('townCity')}`}
                                                        />
                                                        <TdsFieldError k="townCity" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Zip/Postal Code <span className="text-rose-500">*</span></label>
                                                        <input
                                                            type="text"
                                                            inputMode="numeric"
                                                            value={tdsZipCode}
                                                            onChange={e => setTdsZipCode(e.target.value.replace(/\D/g, ''))}
                                                            disabled={!isEditingTds}
                                                            placeholder="Enter zip/postal code"
                                                            className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('zipCode')}`}
                                                        />
                                                        <TdsFieldError k="zipCode" />
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Address Change <span className="text-rose-500">*</span></label>
                                                        <div className="relative group">
                                                            <select
                                                                value={deductorAddressChange}
                                                                onChange={e => setDeductorAddressChange(e.target.value)}
                                                                disabled={!isEditingTds}
                                                                className={`w-full pl-5 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70 appearance-none cursor-pointer${tdsErrCls('addressChange')}`}
                                                            >
                                                                <option value="">Select</option>
                                                                <option value="Yes">Yes</option>
                                                                <option value="No">No</option>
                                                            </select>
                                                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                                        </div>
                                                            <TdsFieldError k="addressChange" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">STD Code</label>
                                                        <input
                                                            type="text"
                                                            inputMode="numeric"
                                                            value={deductorStdCode}
                                                            onChange={e => setDeductorStdCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                                                            disabled={!isEditingTds}
                                                            maxLength={5}
                                                            placeholder="e.g. 079"
                                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Phone Number <span className="text-rose-500">*</span></label>
                                                        <input
                                                            type="text"
                                                            inputMode="numeric"
                                                            value={deductorPhone}
                                                            onChange={e => setDeductorPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                                            disabled={!isEditingTds}
                                                            maxLength={10}
                                                            placeholder="Enter phone number"
                                                            className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('deductorPhone')}`}
                                                        />
                                                        <TdsFieldError k="deductorPhone" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Email Address <span className="text-rose-500">*</span></label>
                                                        <div className="relative group">
                                                            <input
                                                                type="email"
                                                                value={deductorEmail}
                                                                onChange={e => setDeductorEmail(e.target.value.trim())}
                                                                disabled={!isEditingTds}
                                                                placeholder="name@company.com"
                                                                className={`w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('deductorEmail')}`}
                                                            />
                                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-400 transition-colors" size={16} />
                                                        </div>
                                                            <TdsFieldError k="deductorEmail" />
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="pt-8 border-t border-slate-300 space-y-12">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                                                        <User size={18} strokeWidth={2.5} />
                                                    </div>
                                                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">Responsible Person Details <span className="text-rose-500">*</span></h4>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    <div className="space-y-4">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Full Name <span className="text-rose-500">*</span></label>
                                                        <div className="relative group">
                                                            <select
                                                                value={respName}
                                                                onChange={e => setRespName(e.target.value)}
                                                                disabled={!isEditingTds}
                                                                className={`w-full pl-12 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70 appearance-none cursor-pointer${tdsErrCls('respName')}`}
                                                            >
                                                                <option value="">Select Employee...</option>
                                                                {(employeesList.length > 0 ? employeesList : FALLBACK_EMPLOYEES).map(emp => (
                                                                    <option key={emp} value={emp}>{emp}</option>
                                                                ))}
                                                            </select>
                                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-400 transition-colors" size={16} />
                                                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                                        </div>
                                                            <TdsFieldError k="respName" />
                                                    </div>
                                                    <div className="space-y-4">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Designation <span className="text-rose-500">*</span></label>
                                                        <div className="relative group">
                                                            <select
                                                                value={respDesg}
                                                                onChange={e => setRespDesg(e.target.value)}
                                                                disabled={!isEditingTds}
                                                                className={`w-full pl-12 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70 appearance-none cursor-pointer${tdsErrCls('respDesg')}`}
                                                            >
                                                                <option value="">Select Designation...</option>
                                                                {(designationsList.length > 0 ? designationsList : FALLBACK_DESIGNATIONS).map(desg => (
                                                                    <option key={desg} value={desg}>{desg}</option>
                                                                ))}
                                                            </select>
                                                            <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-400 transition-colors" size={16} />
                                                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                                        </div>
                                                            <TdsFieldError k="respDesg" />
                                                    </div>
                                                    <div className="space-y-4">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Father's Name <span className="text-rose-500">*</span></label>
                                                        <input type="text" value={respFatherName} onChange={e => setRespFatherName(e.target.value)} disabled={!isEditingTds} className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('respFatherName')}`} placeholder="Enter father's name" />
                                                        <TdsFieldError k="respFatherName" />
                                                    </div>
                                                    <div className="space-y-4">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Email <span className="text-rose-500">*</span></label>
                                                        <div className="relative group">
                                                            <input type="email" value={respEmail} onChange={e => setRespEmail(e.target.value)} disabled={!isEditingTds} className={`w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('respEmail')}`} placeholder="name@company.com" />
                                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-400 transition-colors" size={16} />
                                                        </div>
                                                            <TdsFieldError k="respEmail" />
                                                    </div>
                                                    <div className="space-y-4">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Mobile Number <span className="text-rose-500">*</span></label>
                                                        <input
                                                            type="text"
                                                            inputMode="numeric"
                                                            value={respMobile}
                                                            onChange={e => setRespMobile(e.target.value.replace(/\D/g, ''))}
                                                            disabled={!isEditingTds}
                                                            placeholder="Enter mobile number"
                                                            className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('respMobile')}`}
                                                        />
                                                        <TdsFieldError k="respMobile" />
                                                    </div>
                                                    <div className="space-y-4">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">PAN Number <span className="text-rose-500">*</span></label>
                                                        <input
                                                            type="text"
                                                            value={respPan}
                                                            onChange={e => setRespPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                                                            disabled={!isEditingTds}
                                                            maxLength={10}
                                                            placeholder="AAAAA1111A"
                                                            className={`w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono font-bold text-slate-800 uppercase focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-70${tdsErrCls('respPan')}`}
                                                        />
                                                        <TdsFieldError k="respPan" />
                                                    </div>
                                                </div>
                                            </div>

                                        </div>
                                    )}
                                </div>
                            </div>
                    </div>
                    )}
                </div>

                {/* PF Splitup Modal */}
                {showSplitupModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg flex flex-col animate-in zoom-in-95 duration-300 border border-slate-200 overflow-hidden">
                            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <div>
                                    <h3 className="text-xl font-black text-slate-800 tracking-tight">Employer Rate Splitup</h3>
                                    {userRole !== 'HR_MANAGER' && (
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Statutory Contribution Distribution</p>
                                    )}
                                </div>
                                <button onClick={() => setShowSplitupModal(false)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-full transition-colors"><X size={20} /></button>
                            </div>
                            <div className="p-0">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50/50">
                                        <tr>
                                            <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Component</th>
                                            <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Distribution</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        <tr className="group hover:bg-slate-50 transition-colors">
                                            <td className="px-8 py-5 text-sm font-bold text-slate-700">
                                                {userRole === 'HR_MANAGER' ? "Employees' Provident Fund (EPF) (Account 1)" : "Employees' Provident Fund (EPF)"}
                                            </td>
                                            <td className="px-8 py-5 text-sm font-black text-sky-600 text-right">
                                                {userRole === 'HR_MANAGER' ? '3.67%' : '3.67% of Wage'}
                                            </td>
                                        </tr>
                                        <tr className="group hover:bg-slate-50 transition-colors">
                                            <td className="px-8 py-5 text-sm font-bold text-slate-700">
                                                {userRole === 'HR_MANAGER' ? "Employees' Pension Scheme (EPS) (Account 10)" : "Employees' Pension Scheme (EPS)"}
                                            </td>
                                            <td className="px-8 py-5 text-sm font-black text-indigo-600 text-right flex items-center justify-end gap-2">
                                                {userRole === 'HR_MANAGER' ? '8.33%' : '8.33% of Wage'}
                                                {userRole !== 'HR_MANAGER' && <Info size={14} className="text-slate-300" />}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end">
                                <button onClick={() => setShowSplitupModal(false)} className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-black text-xs shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all uppercase tracking-widest">Close</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* PF Below Limit Right Side Panel */}
                {showBelowLimitModal && (
                    <>
                        {/* Backdrop */}
                        <div 
                            className="fixed inset-0 z-[99] bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-300"
                            onClick={() => {
                                setBelowLimitComponents([...initialBelowLimitComponents]);
                                setShowBelowLimitModal(false);
                                setIsDropdownOpen(false);
                            }}
                        />
                        {/* Panel */}
                        <div className="fixed inset-y-0 right-0 z-[100] w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 border-l border-slate-100">
                            {/* Header */}
                            <div className="px-6 py-6 border-b border-slate-100 flex justify-between items-center bg-white shrink-0">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-sky-50 text-sky-600 rounded-lg border border-sky-100/50">
                                        <Calculator size={20} strokeWidth={2.5} />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-black text-slate-900 tracking-tight leading-none uppercase">EPF Calculation Model</h3>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Wage below ₹15,000</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => {
                                        setBelowLimitComponents([...initialBelowLimitComponents]);
                                        setShowBelowLimitModal(false);
                                        setIsDropdownOpen(false);
                                    }} 
                                    className="p-2 bg-slate-50 text-slate-400 rounded-lg hover:bg-rose-50 hover:text-rose-500 transition-all border border-slate-100/50"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            {/* Scrollable Content */}
                            <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar flex-1">
                                <div className="space-y-3">
                                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Calculate PF contribution on</h4>
                                    <div className="relative">
                                        <button 
                                            type="button"
                                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                            className="w-full flex justify-between items-center px-5 py-3.5 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all text-left shadow-sm cursor-pointer"
                                        >
                                            <span className="truncate pr-2">
                                                {belowLimitComponents.length === 0 
                                                    ? 'Select components' 
                                                    : belowLimitComponents.join(', ')}
                                            </span>
                                            <ChevronDown size={18} className={`text-slate-400 transition-transform duration-200 shrink-0 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                        </button>
                                        
                                        {isDropdownOpen && (
                                            <>
                                                {/* Click-outside backdrop to close */}
                                                <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)}></div>
                                                <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-lg shadow-xl z-50 py-2 max-h-60 overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-100">
                                                    {allEarningComponents.map(comp => {
                                                        const isSelected = belowLimitComponents.includes(comp);
                                                        return (
                                                            <div 
                                                                key={comp}
                                                                onClick={() => toggleBelowLimitComponent(comp)}
                                                                className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 cursor-pointer transition-colors"
                                                            >
                                                                <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all ${isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-300'}`}>
                                                                    {isSelected && <Check size={10} strokeWidth={4} />}
                                                                </div>
                                                                <span className={`text-xs font-bold ${isSelected ? 'text-blue-900' : 'text-slate-600'}`}>{comp}</span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <div className="bg-amber-50/50 rounded-lg p-4 border border-amber-100 flex gap-3">
                                    <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                                    <p className="text-[11px] text-amber-900 leading-relaxed font-bold">
                                        When actual wage calculation is active, contribution is computed on the combined total of selected components with no statutory cap applied.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest shrink-0">Contribution Breakdown</h4>
                                        <div className="h-px w-full bg-slate-100"></div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Employee Share</h4>
                                                <span className="px-1.5 py-0.5 bg-blue-50 text-blue-500 rounded text-[9px] font-black">12%</span>
                                            </div>
                                            <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 flex justify-between items-center group hover:bg-white hover:shadow-lg transition-all duration-300">
                                                <div>
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">EPF</span>
                                                    <span className="text-[9px] font-bold text-slate-400 italic">12% of PF wages</span>
                                                </div>
                                                <span className="text-lg font-black text-blue-600">₹ 1,440</span>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Employer Share</h4>
                                                <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-500 rounded text-[9px] font-black">12%</span>
                                            </div>
                                            <div className="space-y-2">
                                                <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 flex justify-between items-center group hover:bg-white hover:shadow-md transition-all duration-300">
                                                    <div>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">EPS</span>
                                                        <span className="text-[9px] font-bold text-slate-400 italic">8.33% · capped at ₹15,000</span>
                                                    </div>
                                                    <span className="text-base font-black text-emerald-600">₹ 1,000</span>
                                                </div>
                                                <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 flex justify-between items-center group hover:bg-white hover:shadow-md transition-all duration-300">
                                                    <div>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">EPF</span>
                                                        <span className="text-[9px] font-bold text-slate-400 italic">3.67% (balancing)</span>
                                                    </div>
                                                    <span className="text-base font-black text-emerald-600">₹ 440</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Summary Bar - Fixed at Bottom */}
                            <div className="px-6 pb-4 shrink-0">
                                <div className="bg-slate-900 rounded-lg p-5 text-white flex flex-col justify-between items-center gap-4 shadow-xl">
                                    <div className="flex items-center gap-3">
                                        <Shield size={18} className="text-sky-400" />
                                        <p className="text-xs font-bold text-white">Total monthly PF deposit</p>
                                    </div>
                                    <div className="flex gap-6 text-center w-full justify-around">
                                        <div className="space-y-0.5">
                                            <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Employee</p>
                                            <p className="text-sm font-black text-white">₹1,440</p>
                                        </div>
                                        <div className="w-px h-6 bg-white/10"></div>
                                        <div className="space-y-0.5">
                                            <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Employer</p>
                                            <p className="text-sm font-black text-white">₹1,440</p>
                                        </div>
                                        <div className="w-px h-6 bg-white/10"></div>
                                        <div className="space-y-0.5">
                                            <p className="text-[8px] font-black text-sky-400 uppercase tracking-widest">Total</p>
                                            <p className="text-sm font-black text-white">₹2,880</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Footer Buttons: Close and Submit */}
                            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end shrink-0">
                                <button 
                                    onClick={() => {
                                        setBelowLimitComponents([...initialBelowLimitComponents]);
                                        setShowBelowLimitModal(false);
                                        setIsDropdownOpen(false);
                                    }}
                                    className="px-5 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-semibold text-xs transition-colors"
                                >
                                    Close
                                </button>
                                <button 
                                    onClick={async () => {
                                        const isChanged = JSON.stringify([...belowLimitComponents].sort()) !== JSON.stringify([...initialBelowLimitComponents].sort());
                                        if (isChanged) {
                                            await handleSavePf();
                                        }
                                        setShowBelowLimitModal(false);
                                        setIsDropdownOpen(false);
                                    }} 
                                    className="px-5 py-2 bg-blue-600 text-white rounded-lg font-black text-xs shadow-md hover:bg-blue-700 transition-all active:scale-95 uppercase tracking-widest"
                                >
                                    Submit
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
            {drawerSection && (
                <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={() => (drawerSection === 'pf' ? handleCancelPf() : handleCancelTds())}
                        className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-100 font-medium text-xs transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => (drawerSection === 'pf' ? handleSavePf() : handleSaveTds())}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-xs flex items-center gap-1.5 shadow-sm transition-all"
                    >
                        <Save size={14} /> Save
                    </button>
                </div>
            )}
        </div>
);
};

export default PfTdsSettings;
