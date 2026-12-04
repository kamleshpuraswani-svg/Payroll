import React, { useState } from 'react';
import { Edit2, Save, Activity, Shield, Briefcase, ChevronDown, Info, AlertCircle, Check, Calendar, X, Award, Trash2, Calculator, Building2 } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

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
            const { data, error } = await supabase
                .from('operational_config')
                .select('config_value')
                .eq('config_key', `statutory_settings:${selectedTarget}`)
                .single();

            if (error && error.code !== 'PGRST116') throw error;
            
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
            gratuityEffectiveFrom,
            nominationMandatory, nominationChangeRule, nomineeCountType, maxNominees, noNominationRule,
            enableLwf, lwfState, lwfEstablishmentId, lwfRegistrationDate,
            lwfProcessBasis, lwfProcessBasisType, lwfProcessArrear, lwfProcessSettlement, lwfProvisionEmployerCtc, lwfProvisionCtc,
            lwfEmployeeContribution, lwfEmployerContribution,
            lwfEffectiveFrom,
            ptState, ptNumber,
            ptEffectiveFrom,
            ptProcessArrear, ptExemptionDisabled, ptExemptionSenior, ptExemptionLimit, ptMonthlyContribution,
            enableNps, npsRegistrationId, cboRegistrationNumber, npsIncludeInEarnings, npsDeductionCycle, npsContributionBase: [...npsContributionBase], npsEmpRate, npsEmprRate, npsWageCeiling, npsIncludeInCtc, npsIncludeEmployerInPayslip,
            npsEffectiveFrom
        });
        // isEditing is now derived from editingSection
    };

    const handleSave = async () => {
        try {
            const configValue = {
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
                gratuityEffectiveFrom,
                enableLwf, lwfState, lwfEstablishmentId, lwfRegistrationDate,
                lwfProcessBasis, lwfProcessBasisType, lwfProcessArrear, lwfProcessSettlement, lwfProvisionEmployerCtc, lwfProvisionCtc,
                lwfEmployeeContribution, lwfEmployerContribution,
                lwfEffectiveFrom,
                ptState, ptNumber,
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
                    updated_at: new Date().toISOString()
                }, { onConflict: 'config_key' });

            if (error) throw error;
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

    return (
        <div className="h-full overflow-y-auto">
            <div className="p-4 lg:p-8 w-full space-y-6 animate-in fade-in duration-300 pb-20">
                <div className="flex justify-between items-start">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800">Statutory Settings</h2>
                        <p className="text-slate-500 mt-1">Configure ESI, LWF, and Professional Tax compliance rules.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <select
                                value={selectedTarget}
                                onChange={(e) => setSelectedTarget(e.target.value)}
                                className="pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none cursor-pointer focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all appearance-none shadow-sm"
                            >
                                <optgroup label="Business Units">
                                    {BUSINESS_UNITS.map(bu => (
                                        <option key={bu} value={`bu:${bu}`}>{bu}</option>
                                    ))}
                                </optgroup>
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                        </div>

                    </div>
                </div>

                <div className="w-full space-y-6">
                    {/* 1. ESI Settings */}
                    <div className={`bg-white p-8 rounded-xl border shadow-sm ${editingSection === 'esi' ? 'border-sky-300 ring-1 ring-sky-100' : 'border-slate-200'}`}>
                        <div className="flex justify-between items-center mb-8">
                            <div className="flex items-center gap-3">
                                <Activity size={20} className="text-sky-600" />
                                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">EMPLOYEE STATE INSURANCE (ESI)</h3>
                            </div>
                            <div className="flex items-center gap-3">
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={enableEsi} onChange={() => editingSection === 'esi' && setEnableEsi(!enableEsi)} disabled={editingSection !== 'esi'} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                                </label>
                                {editingSection === 'esi' ? (
                                    <div className="flex items-center gap-2">
                                        <button onClick={handleCancel} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50">Cancel</button>
                                        <button onClick={() => handleSave()} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-emerald-600 text-white hover:bg-emerald-700"><Save size={14} /> Save</button>
                                    </div>
                                ) : (
                                    <button onClick={() => { handleEdit(); setEditingSection('esi'); }} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50" disabled={isEditing && editingSection !== 'esi'}><Edit2 size={14} /> Edit</button>
                                )}
                            </div>
                        </div>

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
                    </div>

                       {/* 2. Gratuity Settings */}
                    <div className={`bg-white p-8 rounded-xl border shadow-sm ${editingSection === 'gratuity' ? 'border-sky-300 ring-1 ring-sky-100' : 'border-slate-200'}`}>
                        <div className="flex justify-between items-center mb-8">
                            <div className="flex items-center gap-3">
                                <Award size={20} className="text-sky-600" />
                                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">GRATUITY</h3>
                            </div>
                            <div className="flex items-center gap-3">
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={enableGratuity} onChange={() => editingSection === 'gratuity' && setEnableGratuity(!enableGratuity)} disabled={editingSection !== 'gratuity'} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                                </label>
                                {editingSection === 'gratuity' ? (
                                    <div className="flex items-center gap-2">
                                        <button onClick={handleCancel} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50">Cancel</button>
                                        <button onClick={() => handleSave()} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-emerald-600 text-white hover:bg-emerald-700"><Save size={14} /> Save</button>
                                    </div>
                                ) : (
                                    <button onClick={() => { handleEdit(); setEditingSection('gratuity'); }} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50" disabled={isEditing && editingSection !== 'gratuity'}><Edit2 size={14} /> Edit</button>
                                )}
                            </div>
                        </div>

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
 
                                 {/* Nomination Configuration */}

                            </div>
                        )}
                    </div>

                    {/* 3. LWF Settings */}
                    <div className={`bg-white p-8 rounded-xl border shadow-sm ${editingSection === 'lwf' ? 'border-sky-300 ring-1 ring-sky-100' : 'border-slate-200'}`}>
                        <div className="flex justify-between items-center mb-8">
                            <div className="flex items-center gap-3">
                                <Shield size={20} className="text-sky-600" />
                                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">LABOUR WELFARE FUND (LWF)</h3>
                            </div>
                            <div className="flex items-center gap-3">
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={enableLwf} onChange={() => editingSection === 'lwf' && setEnableLwf(!enableLwf)} disabled={editingSection !== 'lwf'} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                                </label>
                                {editingSection === 'lwf' ? (
                                    <div className="flex items-center gap-2">
                                        <button onClick={handleCancel} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50">Cancel</button>
                                        <button onClick={() => handleSave()} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-emerald-600 text-white hover:bg-emerald-700"><Save size={14} /> Save</button>
                                    </div>
                                ) : (
                                    <button onClick={() => { handleEdit(); setEditingSection('lwf'); }} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50" disabled={isEditing && editingSection !== 'lwf'}><Edit2 size={14} /> Edit</button>
                                )}
                            </div>
                        </div>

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
                    </div>

                    {/* 4. Professional Tax */}
                    <div className={`bg-white p-8 rounded-xl border shadow-sm ${editingSection === 'pt' ? 'border-sky-300 ring-1 ring-sky-100' : 'border-slate-200'}`}>
                        <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-4">
                            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">PROFESSIONAL TAX</h3>
                            {editingSection === 'pt' ? (
                                <div className="flex items-center gap-2">
                                    <button onClick={handleCancel} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50">Cancel</button>
                                    <button onClick={() => handleSave()} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-emerald-600 text-white hover:bg-emerald-700"><Save size={14} /> Save</button>
                                </div>
                            ) : (
                                <button onClick={() => { handleEdit(); setEditingSection('pt'); }} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50" disabled={isEditing && editingSection !== 'pt'}><Edit2 size={14} /> Edit</button>
                            )}
                        </div>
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
                                            <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-72 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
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
                                                <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-80 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                    Employees with physical disabilities are exempt from Professional Tax in many Indian states
                                                    <div className="absolute top-full left-4 border-4 border-transparent border-t-slate-800"></div>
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
                                                <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-80 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                    Senior citizen employees (usually 60+ years) are exempt from PT in certain states
                                                    <div className="absolute top-full left-4 border-4 border-transparent border-t-slate-800"></div>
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
                                            <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-72 p-3 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal normal-case whitespace-normal border border-slate-700">
                                                Below this limit employees contribution towards PT would be 0 (Zero).
                                                <div className="absolute top-full left-4 border-4 border-transparent border-t-slate-800"></div>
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
                    </div>

                    {/* 5. NPS Settings */}
                    <div className={`bg-white p-8 rounded-xl border shadow-sm ${editingSection === 'nps' ? 'border-sky-300 ring-1 ring-sky-100' : 'border-slate-200'}`}>
                        <div className="flex justify-between items-center mb-6">
                            <div className="flex items-center gap-3">
                                <Briefcase size={20} className="text-sky-600" />
                                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">NATIONAL PENSION SYSTEM (NPS)</h3>
                            </div>
                            <div className="flex items-center gap-3">
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={enableNps} onChange={() => editingSection === 'nps' && setEnableNps(!enableNps)} disabled={editingSection !== 'nps'} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                                </label>
                                {editingSection === 'nps' ? (
                                    <div className="flex items-center gap-2">
                                        <button onClick={handleCancel} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50">Cancel</button>
                                        <button onClick={() => handleSave()} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-emerald-600 text-white hover:bg-emerald-700"><Save size={14} /> Save</button>
                                    </div>
                                ) : (
                                    <button onClick={() => { handleEdit(); setEditingSection('nps'); }} className="px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors bg-white border border-slate-200 text-slate-600 hover:bg-slate-50" disabled={isEditing && editingSection !== 'nps'}><Edit2 size={14} /> Edit</button>
                                )}
                            </div>
                        </div>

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
                                     <div className="max-w-xs w-full">
                                         <label className="block text-sm font-bold text-slate-700 mb-2">Effective From <span className="text-rose-500">*</span></label>
                                         <input
                                             type="date"
                                             value={npsEffectiveFrom}
                                             onChange={(e) => setNpsEffectiveFrom(e.target.value)}
                                             disabled={!isEditing}
                                             className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-sky-500 disabled:bg-slate-50 disabled:cursor-not-allowed"
                                         />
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
                    </div>
                </div>
            </div>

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