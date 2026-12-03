import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
   Plus,
   Trash2,
   Edit2,
   Check,
   X,
   CloudUpload,
   FileText,
   Upload,
   Paperclip,
   Save,
   Send,
   Clock,
   Info,
   ArrowRight,
   ChevronDown,
   ChevronUp,
   Layers,
   CheckCircle,
   ArrowLeft,
   Briefcase,
   Lock,
   AlertTriangle,
   Loader2,
   Zap,
   TrendingDown,
   PiggyBank,
   Shield,
   Calendar,
   Calculator,
   ArrowDown,
   RefreshCcw,
   Loader,
   Eye,
   Search
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface DeclarationRow {
   id: number;
   section: string;
   title: string;
   amount: number;
   isExpanded: boolean;
   proofs: number;
   files: string[];
   approvedAmount?: number;
}

interface HouseRentDetails {
   id: number;
   from: string;
   to: string;
   amount: number;
   address: string;
   landlord: string;
   cityType: string;
   pan: string;
}

interface HomeLoanDetails {
   principal: number;
   interest: number;
   lender: string;
   lenderPan: string;
   sanctionDate: string;
   sanctionedAmount: number;
}

interface LetOutProperty {
   id: number;
   annualRent: number;
   municipalTaxes: number;
   hasHomeLoan: boolean;
   principal: number;
   interest: number;
   lender: string;
   lenderPan: string;
}

interface OtherIncomeDetails {
   otherSourceIncome: number;
   savingsInterest: number;
   fdInterest: number;
   nscInterest: number;
}

interface PreviousEmploymentDetails {
   employerName: string;
   employerPAN: string;
   employerAddress: string;
   employmentFrom: string;
   employmentTo: string;
   lastWorkingDay: string;
   totalTaxableSalary: number;
   professionalTax: number;
   providentFund: number;
   totalTDSDeducted: number;
   form12B: string;
}

interface TaxPlanningData {
   declarations: DeclarationRow[];
   hraEnabled: boolean;
   rentedHouses: HouseRentDetails[];
   homeLoanEnabled: boolean;
   homeLoanDetails: HomeLoanDetails;
   letOutEnabled: boolean;
   letOutProperties: LetOutProperty[];
   otherIncomeEnabled: boolean;
   otherIncomeDetails: OtherIncomeDetails;
   prevEmploymentEnabled: boolean;
   prevEmploymentDetails: PreviousEmploymentDetails;
   // Saved flags
   isHraSaved: boolean;
   isHomeLoanSaved: boolean;
   isLetOutSaved: boolean;
   isOtherIncomeSaved: boolean;
   isPrevEmploymentSaved: boolean;
}

// Mock data for "Use last approved request" — Proposed Investment
const LAST_APPROVED_PROPOSED_DATA: Partial<TaxPlanningData> = {
   declarations: [
      { id: 9001, section: '80C', title: 'Life Insurance Premium (LIC)', amount: 25000, isExpanded: false, proofs: 0, files: [], approvedAmount: 25000 },
      { id: 9002, section: '80C', title: 'Public Provident Fund (PPF)', amount: 20000, isExpanded: false, proofs: 0, files: [], approvedAmount: 20000 },
   ],
   hraEnabled: true,
   rentedHouses: [{ id: 1, from: '2025-04-01', to: '2026-03-31', amount: 15000, address: 'Sector 44, Gurgaon', landlord: 'Vikram Singh', cityType: 'Metro', pan: 'ABCDE1234F' }],
   isHraSaved: true
};

// Mock data for "Use last approved request" — Confirmed Investment
const LAST_APPROVED_CONFIRMED_DATA: Partial<TaxPlanningData> = {
   declarations: [
      { id: 9101, section: '80C', title: 'Life Insurance Premium (LIC)', amount: 80000, isExpanded: false, proofs: 0, files: [], approvedAmount: 80000 },
      { id: 9102, section: '80C', title: 'Equity Linked Saving Scheme (ELSS)', amount: 25000, isExpanded: false, proofs: 0, files: [], approvedAmount: 15000 },
      { id: 9103, section: '80D', title: 'Self, Spouse, Children (below 60 years)', amount: 15000, isExpanded: false, proofs: 0, files: [], approvedAmount: 0 },
   ],
   hraEnabled: true,
   rentedHouses: [{ id: 1, from: '2025-04-01', to: '2026-03-31', amount: 15000, address: 'Sector 44, Gurgaon', landlord: 'Vikram Singh', cityType: 'Metro', pan: 'ABCDE1234F' }],
   isHraSaved: true,
   homeLoanEnabled: true,
   homeLoanDetails: { principal: 50000, interest: 120000, lender: 'HDFC Bank', lenderPan: 'AAAAA0000A', sanctionDate: '2020-01-01', sanctionedAmount: 5000000 },
   isHomeLoanSaved: true
};

const DEFAULT_PLANNING_DATA: TaxPlanningData = {
   declarations: [
      { id: 1001, section: '80C', title: 'Life Insurance Premium (LIC)', amount: 25000, isExpanded: false, proofs: 0, files: [], approvedAmount: 25000 },
      { id: 1002, section: '80C', title: 'Public Provident Fund (PPF)', amount: 20000, isExpanded: false, proofs: 0, files: [], approvedAmount: 20000 },
      { id: 1003, section: '80D', title: 'Self, Spouse, Children (below 60 years)', amount: 15000, isExpanded: false, proofs: 0, files: [], approvedAmount: 15000 },
      { id: 1004, section: '80CCD', title: 'Section 80CCD(1B) - Additional Exemption on voluntary NPS', amount: 9998, isExpanded: false, proofs: 0, files: [], approvedAmount: 9998 },
      { id: 1005, section: '80CCD', title: 'Section 80CCD(2) - Employer NPS Contribution', amount: 50000, isExpanded: false, proofs: 0, files: [], approvedAmount: 50000 }
   ],
   hraEnabled: false,
   rentedHouses: [],
   homeLoanEnabled: false,
   homeLoanDetails: { principal: 0, interest: 0, lender: '', lenderPan: '', sanctionDate: '', sanctionedAmount: 0 },
   letOutEnabled: false,
   letOutProperties: [],
   otherIncomeEnabled: false,
   otherIncomeDetails: { otherSourceIncome: 0, savingsInterest: 0, fdInterest: 0, nscInterest: 0 },
   prevEmploymentEnabled: false,
   prevEmploymentDetails: {
      employerName: '',
      employerPAN: '',
      employerAddress: '',
      employmentFrom: '',
      employmentTo: '',
      lastWorkingDay: '',
      totalTaxableSalary: 0,
      professionalTax: 0,
      providentFund: 0,
      totalTDSDeducted: 0,
      form12B: ''
   },
   isHraSaved: false,
   isHomeLoanSaved: false,
   isLetOutSaved: false,
   isOtherIncomeSaved: false,
   isPrevEmploymentSaved: false
};

// Limits for Other Investments
const OTHER_SECTION_LIMITS: Record<string, number> = {
   "Section 80CCD(1B) - Additional Exemption on voluntary NPS": 50000,
   "Section 80CCD(2) - Employer NPS Contribution": 750000, // 10% of salary or 7.5L cap
   "Section 80CCG - Rajiv Gandhi Equity Saving Scheme (RGESS)": 25000,
   "Section 80DD - Treatment of dependent with disability": 75000,
   "Section 80DD - Treatment of dependent with severe disability": 125000,
   "Section 80DDB - Medical Treatment of Specified Diseases (Below 60 years)": 40000,
   "Section 80DDB - Medical Treatment of Specified Diseases (Above 60 years)": 100000,
   "Section 80TTA - Interest from Savings Account (Below 60 years)": 10000,
   "Section 80TTB - Interest from Deposits (Above 60 years)": 50000,
   "Section 80EEA - Additional Interest on Home Loan": 150000,
   "Section 80U - Self disability (Normal)": 75000,
   "Section 80U - Self disability (Severe)": 125000,
};

const SECTION_80C_OPTIONS = [
   "Employee Provident Fund (EPF) - Employee Contribution",
   "Previous Employer's PF - Employee Contribution",
   "Life Insurance Premium (LIC)",
   "Public Provident Fund (PPF)",
   "Unit-Linked Insurance Plan (ULIP)",
   "National Savings Certificate (NSC)",
   "Interest on National Saving Certificate",
   "Mutual Fund (MF)",
   "Children's Tuition Fees",
   "NABARD Bonds",
   "Voluntary Provident Fund (VPF)",
   "Tax-saving Fixed Deposit / Post Office Time Deposit (POTD) scheme",
   "Equity Linked Saving Scheme (ELSS)",
   "Senior Citizens Savings Scheme (SCSS)",
   "Sukanya Samriddhi Yojana",
   "Principal repayment of home loan",
   "NPS (National Pension System) and APY (Atal Pension Yojana) contributions - 80CCD1(B)",
   "Stamp Duty paid for Purchase of House property",
   "Infrastructure bonds",
   "Contributions to pension funds (Section 80CCC)"
];

const SECTION_80D_OPTIONS = [
   "Self, Spouse, Children (below 60 years)",
   "Self, Spouse, Children, & Parents (below 60 years)",
   "Self, Spouse, Children (below 60 years) & Parents (Above 60 years)",
   "Self, Spouse, Children & Parents (Above 60 years)",
   "Members of HUF (below 60 years)",
   "Members of HUF (above 60 years)",
   "Preventive Health checkup for Self, Spouse, Children",
   "Preventive Health checkup for Self, Spouse, Children, & Parents (below 60 years)",
   "Preventive Health checkup for Self, Spouse, Children (below 60 years) & Parents (Above 60 years)",
   "Preventive Health checkup for Self, Spouse, Children & Parents (Above 60 years)",
   "Preventive Health checkup for Members of HUF (below 60 years)",
   "Preventive Health checkup for Members of HUF (above 60 years)"
];

const SECTION_80CCD_OPTIONS = [
   "Section 80CCD(1B) - Additional Exemption on voluntary NPS",
   "Section 80CCD(2) - Employer NPS Contribution"
];

const SECTION_80E_OPTIONS = [
   "Section 80E - Interest paid on Education Loan"
];

const SECTION_80G_OPTIONS = [
   "Section 80G - Donations (100% Tax Exempt)",
   "Section 80G - Donations (50% Tax Exempt)"
];

const SECTION_80DDB_OPTIONS = [
   "Section 80DDB - Medical Treatment of Specified Diseases (Below 60 years)",
   "Section 80DDB - Medical Treatment of Specified Diseases (Above 60 years)"
];

const SECTION_OTHERS_OPTIONS = [
   "Interest on Education Loan - Section 80E",
   "Interest on Home Loan - Section 80EE",
   "Medical treatment for handicapped dependent - Section 80DD",
   "Medical Expenditure as per rule 11DD - Section 80DDB",
   "Deduction for Disabled Individuals - Section 80U",
   "Deductions on Income by way of Royalty of a Patent - Section 80RRB",
   "Contribution by individuals to political parties - Section 80GGC",
   "Deduction in respect of donations to certain funds, charitable institutions, etc - Section 80GGA",
   "Deduction for Interest Paid on Home Loan for Affordable Housing - Section 80EEA",
   "Deduction for Electric Vehicle Loan - Section 80EEB",
   "Deduction for donations towards social causes - Section 80G",
   "Section 80TTA - Interest from Savings Account (Below 60 years)",
   "Section 80TTB - Interest from Deposits (Above 60 years)",
   "Section 10(5) - Leave Travel Allowance (LTA)"
];

const SECTION_OTHER_INCOME_OPTIONS = [
   "Income from house property",
   "Income from other sources",
   "Interest earned through saving bank account",
   "Interest paid on housing loan 1",
   "Interest paid on housing loan 2",
   "Loss from house property",
   "Pre-acquisition interest",
   "Fixed Deposit (FD) & Recurring Deposit (RD) Interest",
   "Income from Dividends",
   "Interest on Income Tax Refund"
];

// Mock Annual Income for calculation
const ANNUAL_GROSS_SALARY = 1800000;
const DEADLINE_DATE = new Date('2027-03-31');

const INDIAN_CITIES = [
   "Mumbai", "Delhi", "Bengaluru", "Ahmedabad", "Hyderabad", "Chennai", "Kolkata", "Pune", "Jaipur", "Surat", "Lucknow", "Kanpur", "Nagpur", "Patna", "Indore", "Thane", "Bhopal", "Visakhapatnam", "Vadodara", "Firozabad", "Ludhiana", "Rajkot", "Agra", "Nashik", "Ranchi", "Faridabad", "Meerut", "Kalyan-Dombivli", "Vasai-Virar", "Varanasi", "Srinagar", "Aurangabad", "Dhanbad", "Amritsar", "Navi Mumbai", "Allahabad", "Howrah", "Gwalior", "Jabalpur", "Coimbatore", "Vijayawada", "Jodhpur", "Madurai", "Raipur", "Kota", "Chandigarh", "Guwahati", "Solapur", "Hubli-Dharwad", "Mysore", "Tiruchirappalli", "Bareilly", "Aligarh", "Tiruppur", "Gurgaon", "Moradabad", "Jalandhar", "Bhubaneswar", "Salem", "Warangal", "Guntur", "Bhiwandi", "Saharanpur", "Gorakhpur", "Bikaner", "Amravati", "Noida", "Jamshedpur", "Bhilai", "Cuttack", "Kochi", "Nellore", "Bhavnagar", "Dehradun", "Durgapur", "Asansol", "Rourkela", "Nanded", "Kolhapur", "Ajmer", "Gulbarga", "Jamnagar", "Ujjain", "Loni", "Siliguri", "Jhansi", "Ulhasnagar", "Jammu", "Mangalore", "Erode", "Belgaum", "Ambattur", "Tirunelveli", "Malegaon", "Gaya", "Jalgaon", "Udaipur"
].sort();

interface RentedHouse {
   fromDate: string;
   toDate: string;
   monthlyRent: string;
   address: string;
   landlordName: string;
   landlordPan: string;
   city: string;
}

export const TaxPlanning: React.FC = () => {
   const [view, setView] = useState<'DASHBOARD' | 'PLANNING' | 'CALCULATOR'>('DASHBOARD');
   const [previousView, setPreviousView] = useState<'DASHBOARD' | 'PLANNING'>('DASHBOARD');
   const [selectedHistoryYear, setSelectedHistoryYear] = useState<any>(null);
   const [isEditMode, setIsEditMode] = useState(false);
   const [showPastDeclarations, setShowPastDeclarations] = useState(false);
   const [historyFilterYear, setHistoryFilterYear] = useState('All');
   const [recentSearchQuery, setRecentSearchQuery] = useState('');
   const [showTaxProjection, setShowTaxProjection] = useState(false);
   const [activeRspTab, setActiveRspTab] = useState<'OLD' | 'NEW'>('OLD');
   const [isChapterVIAOthersExpanded, setIsChapterVIAOthersExpanded] = useState(false);
    const [isChapterVIA80CExpanded, setIsChapterVIA80CExpanded] = useState(false);
    const [isChapterVIAOthersOldExpanded, setIsChapterVIAOthersOldExpanded] = useState(false);
     const [manualDeductionAmounts, setManualDeductionAmounts] = useState<Record<string, number>>({});
    const [appliedManualAmounts, setAppliedManualAmounts] = useState<Record<string, number>>({});
    const [isTaxCalculatorMode, setIsTaxCalculatorMode] = useState(false);

    const setManualDeduction = (key: string, value: number) => {
       setManualDeductionAmounts(prev => ({ ...prev, [key]: value }));
    };

    const handleCalculate = () => {
       setAppliedManualAmounts({ ...manualDeductionAmounts });
    };

    const handleReset = () => {
       setManualDeductionAmounts({});
       setAppliedManualAmounts({});
    };

    const setManual80CTotal = (value: number) => {
       setManualDeductionAmounts(prev => ({ ...prev, ['80C_TOTAL']: value }));
       // Zero out sub-sections when parent total is edited
       const declared80C = declarations.filter(d => d.section === '80C');
       const items80C = declared80C.length > 0 ? declared80C : [
          { id: 'dummy_lic', title: 'Life Insurance Premium (LIC)', amount: 25000 },
          { id: 'dummy_ppf', title: 'Public Provident Fund (PPF)', amount: 20000 }
       ];
       const newAmounts: Record<string, number> = { ...manualDeductionAmounts, ['80C_TOTAL']: value };
       items80C.forEach((item: any) => {
          newAmounts[`80C_${item.id}`] = 0;
       });
       newAmounts['80C_EPF'] = 0;
       newAmounts['80C_HOMELOAN'] = 0;
       setManualDeductionAmounts(newAmounts);
    };

     const setManualOthersTotal = (value: number) => {
        setManualDeductionAmounts(prev => ({ ...prev, ['OTHERS_TOTAL']: value }));
        // Zero out sub-sections when parent total is edited
        const newAmounts: Record<string, number> = { ...manualDeductionAmounts, ['OTHERS_TOTAL']: value };
        newAmounts['80D'] = 0;
        newAmounts['80CCD1B'] = 0;
        newAmounts['80CCD2'] = 0;
        newAmounts['80E'] = 0;
        newAmounts['80G'] = 0;
        newAmounts['80TTA'] = 0;
        setManualDeductionAmounts(newAmounts);
     };

     const setManualNewOthersTotal = (value: number) => {
        setManualDeductionAmounts(prev => ({ ...prev, ['NEW_OTHERS_TOTAL']: value }));
        // Zero out sub-sections when parent total is edited
        const newAmounts: Record<string, number> = { ...manualDeductionAmounts, ['NEW_OTHERS_TOTAL']: value };
        newAmounts['NEW_EMPLOYER_NPS'] = 0;
        newAmounts['NEW_AGNIVEER'] = 0;
        newAmounts['NEW_JJAA'] = 0;
        setManualDeductionAmounts(newAmounts);
     };

   // Persisted States
   const [declarationStatus, setDeclarationStatus] = useState<'NEW' | 'DRAFT' | 'SUBMITTED'>('NEW'); // Fetched from DB

   // Regime State
   const [planningRegime, setPlanningRegime] = useState<'OLD' | 'NEW'>('OLD');
   const [isChangingRegime, setIsChangingRegime] = useState(false);
   const [isLoading, setIsLoading] = useState(true);

   // State Management (Initialized with Defaults)
   const [declarations, setDeclarations] = useState<DeclarationRow[]>(DEFAULT_PLANNING_DATA.declarations);

   // HRA
   const [hraEnabled, setHraEnabled] = useState<boolean>(DEFAULT_PLANNING_DATA.hraEnabled);
   const [isHraSaved, setIsHraSaved] = useState<boolean>(DEFAULT_PLANNING_DATA.isHraSaved);
   const [rentedHouses, setRentedHouses] = useState<RentedHouse[]>([{
      fromDate: '',
      toDate: '',
      monthlyRent: '0',
      address: '',
      landlordName: '',
      landlordPan: '',
      city: ''
   }]);

   // Home Loan
   const [homeLoanEnabled, setHomeLoanEnabled] = useState<boolean>(DEFAULT_PLANNING_DATA.homeLoanEnabled);
   const [isHomeLoanSaved, setIsHomeLoanSaved] = useState<boolean>(DEFAULT_PLANNING_DATA.isHomeLoanSaved);
   const [homeLoanDetails, setHomeLoanDetails] = useState<HomeLoanDetails>(DEFAULT_PLANNING_DATA.homeLoanDetails);

   // Let Out Property
   const [letOutEnabled, setLetOutEnabled] = useState<boolean>(DEFAULT_PLANNING_DATA.letOutEnabled);
   const [isLetOutSaved, setIsLetOutSaved] = useState<boolean>(DEFAULT_PLANNING_DATA.isLetOutSaved);
   const [letOutProperties, setLetOutProperties] = useState<LetOutProperty[]>(DEFAULT_PLANNING_DATA.letOutProperties);

   // Other Income
   const [otherIncomeEnabled, setOtherIncomeEnabled] = useState<boolean>(DEFAULT_PLANNING_DATA.otherIncomeEnabled);
   const [isOtherIncomeSaved, setIsOtherIncomeSaved] = useState<boolean>(DEFAULT_PLANNING_DATA.isOtherIncomeSaved);
   const [otherIncomeDetails, setOtherIncomeDetails] = useState<OtherIncomeDetails>(DEFAULT_PLANNING_DATA.otherIncomeDetails);

   // Previous Employment
   const [prevEmploymentEnabled, setPrevEmploymentEnabled] = useState<boolean>(DEFAULT_PLANNING_DATA.prevEmploymentEnabled);
   const [isPrevEmploymentSaved, setIsPrevEmploymentSaved] = useState<boolean>(DEFAULT_PLANNING_DATA.isPrevEmploymentSaved);
   const [prevEmploymentDetails, setPrevEmploymentDetails] = useState<PreviousEmploymentDetails>(DEFAULT_PLANNING_DATA.prevEmploymentDetails);

   // UI States
   const [showConfirmModal, setShowConfirmModal] = useState(false);
   const [isSubmitting, setIsSubmitting] = useState(false);
   const [showStartPlanningDialog, setShowStartPlanningDialog] = useState(false);
   const [startPlanningOption, setStartPlanningOption] = useState<'use_last' | 'new'>('use_last');
   const [confirmedInvestmentMode, setConfirmedInvestmentMode] = useState(false);
   const [hraType, setHraType] = useState<'HRA' | '80GG' | null>('HRA');

   // Calculator State
   const [calcSalary, setCalcSalary] = useState(ANNUAL_GROSS_SALARY);
   const [calc80C, setCalc80C] = useState(0);
   const [calc80D, setCalc80D] = useState(0);
   const [calc80G, setCalc80G] = useState(0);
   const [calc80TTA, setCalc80TTA] = useState(0);
   const [calc80EEA, setCalc80EEA] = useState(0);
   const [calc80CCD, setCalc80CCD] = useState(0);
   const [calc80CCD2, setCalc80CCD2] = useState(0);
   const [calc80DDB, setCalc80DDB] = useState(0);
   const [calcProfessionalTax, setCalcProfessionalTax] = useState(0);

   const [calcOtherDeductions, setCalcOtherDeductions] = useState(0);
   const [calcHRA, setCalcHRA] = useState(0);
   const [calcHomeLoanInterestSelf, setCalcHomeLoanInterestSelf] = useState(0);
   const [calcHomeLoanInterestLetOut, setCalcHomeLoanInterestLetOut] = useState(0);
   const [calcExemptAllowances, setCalcExemptAllowances] = useState(0);
   const [calcRentalIncome, setCalcRentalIncome] = useState(0);
   const [calcInterestIncome, setCalcInterestIncome] = useState(0);

   const onHouseDetailChange = (index: number, field: keyof RentedHouse, value: string) => {
      const updated = [...rentedHouses];
      updated[index] = { ...updated[index], [field]: value };
      setRentedHouses(updated);
   };

   const onAddHouse = () => {
      setRentedHouses([...rentedHouses, {
         fromDate: '',
         toDate: '',
         monthlyRent: '0',
         address: '',
         landlordName: '',
         landlordPan: '',
         city: ''
      }]);
   };

   const onRemoveHouse = (index: number) => {
      if (rentedHouses.length > 1) {
         setRentedHouses(rentedHouses.filter((_, i) => i !== index));
      } else {
         setRentedHouses([{
            fromDate: '',
            toDate: '',
            monthlyRent: '0',
            address: '',
            landlordName: '',
            landlordPan: '',
            city: ''
         }]);
      }
   };

   const totalAnnualRent = rentedHouses.reduce((acc, house) => {
      if (!house.fromDate || !house.toDate || !house.monthlyRent) return acc;
      const start = new Date(house.fromDate);
      const end = new Date(house.toDate);
      const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;
      return acc + (parseFloat(house.monthlyRent) * Math.max(0, months));
   }, 0);

   const isLandlordMandatory = totalAnnualRent > 100000;
   
   const [calcDigitalAssetsIncome, setCalcDigitalAssetsIncome] = useState(0);
   const [calcOtherIncome, setCalcOtherIncome] = useState(0);
   const [calcStep, setCalcStep] = useState<'BASIC' | 'INCOME' | 'DEDUCTION' | 'SUMMARY'>('BASIC');
   const [calcSummaryRegime, setCalcSummaryRegime] = useState<'OLD' | 'NEW'>('NEW');
   const [calcAgeGroup, setCalcAgeGroup] = useState<'0-60' | '60-80' | '80+'>('0-60');
   const [calcFY, setCalcFY] = useState('FY 2026-27');
   const [calculatedTaxes, setCalculatedTaxes] = useState<{oldTax: number, newTax: number} | null>(null);

   useEffect(() => {
      if (view !== 'CALCULATOR') {
         setCalculatedTaxes(null);
      }
   }, [view]);

   // --- Supabase Integration ---
   const EMPLOYEE_ID = '1'; // Hardcoded for prototype (Priya Sharma)
   const FINANCIAL_YEAR = '2025-2026';

   // Fetch Data
   useEffect(() => {
      const fetchData = async () => {
         setIsLoading(true);
         try {
            const { data, error } = await supabase
               .from('tax_declarations')
               .select('*')
               .eq('employee_id', EMPLOYEE_ID)
               .eq('financial_year', FINANCIAL_YEAR)
               .maybeSingle();

            if (error) throw error;

            if (data) {
               setPlanningRegime(data.regime as 'OLD' | 'NEW' || 'OLD');
               setDeclarationStatus(data.status === 'Submitted' ? 'SUBMITTED' : data.status === 'Draft' ? 'DRAFT' : 'NEW');

               if (data.declaration_data) {
                  const savedData = data.declaration_data as TaxPlanningData;
                  const existingDecs = savedData.declarations || [];
                  const mergedDeclarations = existingDecs.length > 0 ? existingDecs : DEFAULT_PLANNING_DATA.declarations;
                  const has80CCD2 = mergedDeclarations.some(d => d.section === '80CCD' && (d.title || '').includes('80CCD(2)'));
                  if (!has80CCD2) {
                     mergedDeclarations.push({ id: 1005, section: '80CCD', title: 'Section 80CCD(2) - Employer NPS Contribution', amount: 50000, isExpanded: false, proofs: 0, files: [], approvedAmount: 50000 });
                  }
                  setDeclarations(mergedDeclarations);

                  setHraEnabled(savedData.hraEnabled);
                  setIsHraSaved(savedData.isHraSaved);
                  setRentedHouses(savedData.rentedHouses || []);

                  setHomeLoanEnabled(savedData.homeLoanEnabled);
                  setIsHomeLoanSaved(savedData.isHomeLoanSaved);
                  setHomeLoanDetails(savedData.homeLoanDetails || DEFAULT_PLANNING_DATA.homeLoanDetails);

                  setLetOutEnabled(savedData.letOutEnabled);
                  setIsLetOutSaved(savedData.isLetOutSaved);
                  setLetOutProperties(savedData.letOutProperties || []);

                  setOtherIncomeEnabled(savedData.otherIncomeEnabled);
                  setIsOtherIncomeSaved(savedData.isOtherIncomeSaved);
                  setOtherIncomeDetails(savedData.otherIncomeDetails || DEFAULT_PLANNING_DATA.otherIncomeDetails);

                  setPrevEmploymentEnabled(savedData.prevEmploymentEnabled);
                  setIsPrevEmploymentSaved(savedData.isPrevEmploymentSaved);
                  setPrevEmploymentDetails(savedData.prevEmploymentDetails || DEFAULT_PLANNING_DATA.prevEmploymentDetails);
               }
            }
         } catch (error) {
            console.error('Error fetching tax declaration:', error);
         } finally {
            setIsLoading(false);
         }
      };

      fetchData();
   }, []);

   // Save Data
   const saveData = async (statusOverride?: 'NEW' | 'DRAFT' | 'SUBMITTED') => {
      // Prepare JSONB blob
      const currentData: TaxPlanningData = {
         declarations,
         hraEnabled,
         rentedHouses,
         homeLoanEnabled,
         homeLoanDetails,
         letOutEnabled,
         letOutProperties,
         otherIncomeEnabled,
         otherIncomeDetails,
         prevEmploymentEnabled,
         prevEmploymentDetails,
         isHraSaved,
         isHomeLoanSaved,
         isLetOutSaved,
         isOtherIncomeSaved,
         isPrevEmploymentSaved
      };

      const finalStatus = statusOverride || declarationStatus;

      try {
         const { error } = await supabase
            .from('tax_declarations')
            .upsert({
               id: `TD-${EMPLOYEE_ID}-${FINANCIAL_YEAR}`,
               employee_id: EMPLOYEE_ID,
               financial_year: FINANCIAL_YEAR,
               regime: planningRegime,
               status: finalStatus === 'SUBMITTED' ? 'Submitted' : finalStatus === 'DRAFT' ? 'Draft' : 'New',
               declaration_data: currentData,
               last_updated_at: new Date().toISOString()
            }, { onConflict: 'id' });

         if (error) throw error;
      } catch (err) {
         console.error("Error saving to Supabase:", err);
      }
   };

   // Auto-save on any change
   useEffect(() => {
      if (!isLoading) {
         const timer = setTimeout(() => {
            saveData();
         }, 1000); // 1s debounce
         return () => clearTimeout(timer);
      }
   }, [
      declarations, hraEnabled, rentedHouses, homeLoanEnabled, homeLoanDetails,
      letOutEnabled, letOutProperties, otherIncomeEnabled, otherIncomeDetails,
      prevEmploymentEnabled, prevEmploymentDetails, planningRegime,
      isHraSaved, isHomeLoanSaved, isLetOutSaved, isOtherIncomeSaved, isPrevEmploymentSaved,
      isLoading
   ]);

   // Read Only Logic
   const isDeadlinePassed = new Date() > DEADLINE_DATE;
   const isReadOnly = !isEditMode || isDeadlinePassed;

   const getSectionLimit = (sectionCode: string): number => {
      switch (sectionCode) {
         case '80C': return 150000;
         case '80D': return 100000;
         case '80CCD': return 50000;
         case '80EEA': return 150000;
         case '80DDB': return 100000;
         case '80U': return 125000;
         default: return Infinity;
      }
   };

   const isSectionLimitReached = (sectionCode: string): boolean => {
      const limit = getSectionLimit(sectionCode);
      if (limit === Infinity) return false;
      const totalApproved = declarations
         .filter(d => d.section === sectionCode)
         .reduce((sum, d) => sum + (d.approvedAmount || 0), 0);
      return totalApproved >= limit;
   };

   const isRowLocked = (row: DeclarationRow): boolean => {
      if (!confirmedInvestmentMode) return false;
      const approvedAmount = row.approvedAmount ?? 0;
      
      // Fully approved
      if (approvedAmount > 0 && approvedAmount >= row.amount) return true;
      
      // Partially approved
      if (approvedAmount > 0 && approvedAmount < row.amount) {
         // Locked if section limit reached
         return isSectionLimitReached(row.section);
      }
      
      // Rejected (approvedAmount === 0)
      return false;
   };

   const fileInputRef = useRef<HTMLInputElement>(null);
   const [activeUploadId, setActiveUploadId] = useState<number | null>(null);
   const [showHraFields, setShowHraFields] = useState(false);
   const [isConfirmed, setIsConfirmed] = useState(false);
   const [showPrevEmpFields, setShowPrevEmpFields] = useState(false);

   // --- Real-time Tax Calculation Logic ---

   const taxCalc = useMemo(() => {
      // 0. Total Income (Salary + Other Sources + Prev Employment)
      const totalOtherIncomeManual = declarations.filter(d => d.section === 'OTHER_INCOME').reduce((sum, d) => sum + (d.amount || 0), 0);
      const prevEmpIncome = prevEmploymentEnabled ? prevEmploymentDetails.totalTaxableSalary : 0;
      const grossTotalIncome = ANNUAL_GROSS_SALARY + totalOtherIncomeManual + prevEmpIncome;

      // 1. Calculate Total 80C
      const investments80C = declarations.filter((d: DeclarationRow) => d.section === '80C').reduce((sum: number, d: DeclarationRow) => sum + d.amount, 0);
      const hlPrincipal = homeLoanEnabled ? (homeLoanDetails.principal || 0) : 0;
      // Let out principal is also part of 80C usually, but let's keep it simple or sum it
      const letOutPrincipal = letOutEnabled ? letOutProperties.reduce((sum: number, p: LetOutProperty) => sum + (p.hasHomeLoan ? p.principal : 0), 0) : 0;
      const prevEmpPF = prevEmploymentEnabled ? prevEmploymentDetails.providentFund : 0;

      const total80C = Math.min(investments80C + hlPrincipal + letOutPrincipal + prevEmpPF, 150000);

      // 2. Calculate 80D
      const investments80D = declarations.filter((d: DeclarationRow) => d.section === '80D').reduce((sum: number, d: DeclarationRow) => sum + d.amount, 0);
      const total80D = Math.min(investments80D, 100000); // Simplified cap for Self+Parents

      // 3. HRA / 80GG Exemption
      const basicSalary = ANNUAL_GROSS_SALARY * 0.5;
      const hraReceived = basicSalary * 0.4; // 40% of basic usually
      
      const totalRentPaid = (hraType === 'HRA' || hraType === '80GG') ? rentedHouses.reduce((sum: number, h: RentedHouse) => {
         if (!h.fromDate || !h.toDate || !h.monthlyRent) return sum;
         const start = new Date(h.fromDate);
         const end = new Date(h.toDate);
         const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;
         const rent = parseFloat(h.monthlyRent || '0');
         if (isNaN(rent)) return sum;
         return sum + (rent * Math.max(0, months));
      }, 0) : 0;

      let rentDeduction = 0;
      if (hraType === 'HRA') {
         const rentMinus10Basic = Math.max(0, totalRentPaid - (basicSalary * 0.1));
         rentDeduction = Math.min(hraReceived, rentMinus10Basic);
      } else if (hraType === '80GG') {
         const adjIncome = Math.max(0, (grossTotalIncome || 0) - (total80C || 0) - (total80D || 0)); 
         const rentMinus10Adj = Math.max(0, totalRentPaid - (adjIncome * 0.1));
         const limit25Pct = adjIncome * 0.25;
         const limit5000 = 5000 * 12;
         rentDeduction = Math.min(rentMinus10Adj, limit25Pct, limit5000);
      }
      
      if (isNaN(rentDeduction)) rentDeduction = 0;

      // 4. Section 24 (Home Loan Interest)
      const selfOccupiedInterest = homeLoanEnabled ? Math.min(homeLoanDetails.interest, 200000) : 0;
      const letOutLoss = letOutEnabled ? letOutProperties.reduce((sum: number, p: LetOutProperty) => {
         const nav = Math.max(0, p.annualRent - p.municipalTaxes);
         const stdDed = nav * 0.3;
         const interest = p.hasHomeLoan ? p.interest : 0;
         return (nav - stdDed - interest); // Negative value is loss
      }, 0) : 0;

      // Loss from house property can be set off against salary up to 2L
      const totalHousePropertyLoss = Math.min(Math.abs(Math.min(0, letOutLoss - selfOccupiedInterest)), 200000);

      // 5. New Individual Sections
      const total80CCD = declarations.filter((d: DeclarationRow) => d.section === '80CCD').reduce((sum: number, d: DeclarationRow) => {
         const limit = OTHER_SECTION_LIMITS[d.title];
         return sum + (limit ? Math.min(d.amount, limit) : d.amount);
      }, 0);

      const total80E = declarations.filter((d: DeclarationRow) => d.section === '80E').reduce((sum: number, d: DeclarationRow) => sum + d.amount, 0);
      const total80G = declarations.filter((d: DeclarationRow) => d.section === '80G').reduce((sum: number, d: DeclarationRow) => sum + d.amount, 0);
      const total80DDB = declarations.filter((d: DeclarationRow) => d.section === '80DDB').reduce((sum: number, d: DeclarationRow) => {
         const limit = OTHER_SECTION_LIMITS[d.title];
         return sum + (limit ? Math.min(d.amount, limit) : d.amount);
      }, 0);

      // 6. Generic Other Deductions (Remaining items in OTHERS)
      const otherDeductions = declarations.filter((d: DeclarationRow) => d.section === 'OTHERS').reduce((sum: number, d: DeclarationRow) => {
         const limit = OTHER_SECTION_LIMITS[d.title];
         return sum + (limit ? Math.min(d.amount, limit) : d.amount);
      }, 0);

      // 7. Section 80TTA (Savings Interest Deduction for Old Regime, max 10k)
      // Also look into OTHERS for 80TTA/TTB
      const manual80TTA = declarations.filter(d => d.section === 'OTHERS' && (d.title.includes('80TTA') || d.title.includes('80TTB'))).reduce((sum, d) => {
         const limit = OTHER_SECTION_LIMITS[d.title];
         return sum + (limit ? Math.min(d.amount, limit) : d.amount);
      }, 0);
      const auto80TTA = otherIncomeEnabled ? Math.min(otherIncomeDetails.savingsInterest, 10000) : 0;
      const final80TTA = Math.max(auto80TTA, manual80TTA);

      // Previous Employment PT
      const prevEmpPT = prevEmploymentEnabled ? prevEmploymentDetails.professionalTax : 0;

      const totalDeductionsOld = (total80C || 0) + (total80D || 0) + (total80CCD || 0) + (total80E || 0) + (total80G || 0) + (total80DDB || 0) + (rentDeduction || 0) + (totalHousePropertyLoss || 0) + (otherDeductions || 0) + (final80TTA || 0) + (prevEmpPT || 0) + 50000; // + Std Deduction

      // Tax Calculations
      const calculateTaxLiability = (regime: 'OLD' | 'NEW') => {
         let taxableIncome = 0;
         let tax = 0;

         if (regime === 'OLD') {
            taxableIncome = Math.max(0, grossTotalIncome - totalDeductionsOld);
            // Old Slab (FY 25-26 Assumed same)
            if (taxableIncome > 1000000) { tax += (taxableIncome - 1000000) * 0.3; taxableIncome = 1000000; }
            if (taxableIncome > 500000) { tax += (taxableIncome - 500000) * 0.2; taxableIncome = 500000; }
            if (taxableIncome > 250000) { tax += (taxableIncome - 250000) * 0.05; }
         } else {
            // New Regime (FY 25-26 Budget) - Std Ded 75k
            // Specific deductions allowed in New Regime: 80CCD(2) - Employer NPS
            const employerNPS = declarations.filter(d => d.section === '80CCD' && d.title.includes('80CCD(2)')).reduce((sum, d) => sum + d.amount, 0);
            taxableIncome = Math.max(0, grossTotalIncome - 75000 - employerNPS);

            // New Slabs
            if (taxableIncome > 2400000) { tax += (taxableIncome - 2400000) * 0.3; taxableIncome = 2400000; }
            if (taxableIncome > 2000000) { tax += (taxableIncome - 2000000) * 0.25; taxableIncome = 2000000; }
            if (taxableIncome > 1600000) { tax += (taxableIncome - 1600000) * 0.20; taxableIncome = 1600000; }
            if (taxableIncome > 1200000) { tax += (taxableIncome - 1200000) * 0.15; taxableIncome = 1200000; }
            if (taxableIncome > 800000) { tax += (taxableIncome - 800000) * 0.10; taxableIncome = 800000; }
            if (taxableIncome > 400000) { tax += (taxableIncome - 400000) * 0.05; }
         }
         return Math.round(tax * 1.04); // 4% Cess
      };

      const totalApprovedAmount = declarations.reduce((sum, d) => sum + (d.approvedAmount || 0), 0);

      return {
         oldRegimeTax: calculateTaxLiability('OLD'),
         newRegimeTax: calculateTaxLiability('NEW'),
         totalDeductionsOld,
         grossTotalIncome,
         totalApprovedAmount,
         totalRentPaid,
         rentDeduction,
       total80C
       };
    }, [declarations, hraEnabled, rentedHouses, homeLoanEnabled, homeLoanDetails, letOutEnabled, letOutProperties, otherIncomeEnabled, otherIncomeDetails, prevEmploymentEnabled, prevEmploymentDetails]);

   // Old Regime Tax Breakdown (for Tax Estimator display only when Old Regime selected)
   // Manual Old Regime Breakdown - recalculates tax when user edits deduction amounts in expanded sections
    const manualOldRegimeBreakdown = useMemo(() => {
      // Use parent total override for 80C if set, otherwise compute from items
      const manual80CTotal = appliedManualAmounts['80C_TOTAL'] !== undefined 
         ? Math.min(appliedManualAmounts['80C_TOTAL'], 150000) 
         : (() => {
            let total = 0;
            const declared80C = declarations.filter(d => d.section === '80C');
            const items80C = declared80C.length > 0 ? declared80C : [
               { id: 'dummy_lic', title: 'Life Insurance Premium (LIC)', amount: 25000 },
               { id: 'dummy_ppf', title: 'Public Provident Fund (PPF)', amount: 20000 }
            ];
            items80C.forEach((item: any) => {
               total += item.amount || 0;
            });
            const manualEPF = appliedManualAmounts['80C_EPF'] !== undefined ? appliedManualAmounts['80C_EPF'] : 0;
            const manualHomeLoan = appliedManualAmounts['80C_HOMELOAN'] !== undefined ? appliedManualAmounts['80C_HOMELOAN'] : 0;
            return Math.min(total + manualEPF + manualHomeLoan, 150000);
         })();

      // Use parent total override for Others if set, otherwise compute from sub-items
      const declared80D = declarations.filter(d => d.section === '80D').reduce((sum, d) => sum + d.amount, 0);
      const declared80CCD1B = declarations.filter(d => d.section === '80CCD' && (d.title || '').includes('80CCD(1B)')).reduce((sum, d) => sum + d.amount, 0);
      const declared80CCD2 = declarations.filter(d => d.section === '80CCD' && (d.title || '').includes('80CCD(2)')).reduce((sum, d) => sum + d.amount, 0);
      const declared80E = declarations.filter(d => d.section === '80E').reduce((sum, d) => sum + d.amount, 0);
      const declared80G = declarations.filter(d => d.section === '80G').reduce((sum, d) => sum + d.amount, 0);
      const declared80TTA = declarations.filter(d => (d.title || '').includes('80TTA')).reduce((sum, d) => sum + d.amount, 0);

      const manualOthersTotal = appliedManualAmounts['OTHERS_TOTAL'] !== undefined
         ? appliedManualAmounts['OTHERS_TOTAL']
         : (appliedManualAmounts['80D'] ?? declared80D) + (appliedManualAmounts['80CCD1B'] ?? declared80CCD1B) + (appliedManualAmounts['80CCD2'] ?? declared80CCD2) + (appliedManualAmounts['80E'] ?? declared80E) + (appliedManualAmounts['80G'] ?? declared80G) + (appliedManualAmounts['80TTA'] ?? declared80TTA);

      const manualTotalDeductionsOld = manual80CTotal + manualOthersTotal + taxCalc.rentDeduction + 50000;

      // Calculate tax with manual deductions
      let taxableIncome = Math.max(0, taxCalc.grossTotalIncome - manualTotalDeductionsOld);
      let slabTax = 0;
      if (taxableIncome > 1000000) { slabTax += (taxableIncome - 1000000) * 0.3; taxableIncome = 1000000; }
      if (taxableIncome > 500000) { slabTax += (taxableIncome - 500000) * 0.2; taxableIncome = 500000; }
      if (taxableIncome > 250000) { slabTax += (taxableIncome - 250000) * 0.05; }
      const rebate = (taxCalc.grossTotalIncome - manualTotalDeductionsOld) <= 500000 ? Math.min(slabTax, 12500) : 0;
      const taxAfterRebate = Math.max(0, slabTax - rebate);
      const cess = Math.round(taxAfterRebate * 0.04);

      return { slabTax, rebate, cess, total: Math.round(taxAfterRebate * 1.04), taxableIncome };
    }, [taxCalc, appliedManualAmounts, declarations]);

    // New Regime Tax Breakdown (for Tax Estimator display only when New Regime selected)
   const newRegimeBreakdown = useMemo(() => {
      const rawNPS = declarations.filter(d => d.section === '80CCD' && (d.title || '').includes('80CCD(2)')).reduce((sum, d) => sum + d.amount, 0);
      const employerNPS = appliedManualAmounts['NEW_OTHERS_TOTAL'] !== undefined 
         ? appliedManualAmounts['NEW_OTHERS_TOTAL']
         : (rawNPS > 0 ? rawNPS : 50000);
      let taxableIncome = Math.max(0, taxCalc.grossTotalIncome - 75000 - employerNPS);
      const originalTaxableIncome = taxableIncome;
      let slabTax = 0;
      if (taxableIncome > 2400000) { slabTax += (taxableIncome - 2400000) * 0.3; taxableIncome = 2400000; }
      if (taxableIncome > 2000000) { slabTax += (taxableIncome - 2000000) * 0.25; taxableIncome = 2000000; }
      if (taxableIncome > 1600000) { slabTax += (taxableIncome - 1600000) * 0.20; taxableIncome = 1600000; }
      if (taxableIncome > 1200000) { slabTax += (taxableIncome - 1200000) * 0.15; taxableIncome = 1200000; }
      if (taxableIncome > 800000) { slabTax += (taxableIncome - 800000) * 0.10; taxableIncome = 800000; }
      if (taxableIncome > 400000) { slabTax += (taxableIncome - 400000) * 0.05; }
      const rebate = originalTaxableIncome <= 700000 ? Math.min(slabTax, 25000) : 0;
      const taxAfterRebate = Math.max(0, slabTax - rebate);
      const cess = Math.round(taxAfterRebate * 0.04);
      return { slabTax, rebate, cess, total: Math.round(taxAfterRebate * 1.04), taxableIncome };
   }, [taxCalc, declarations, appliedManualAmounts]);



   // Helper for limit checking
   const getLimitWarning = (title: string, amount: number) => {
      const limit = OTHER_SECTION_LIMITS[title];
      if (limit && amount > limit) {
         return `Max limit is ₹${limit.toLocaleString()}`;
      }
      return null;
   };

   // Generic Handlers
   const addNewRow = (section: string) => {
      setDeclarations([...declarations, {
         id: Date.now(),
         section,
         title: '',
         amount: 0,
         isExpanded: true,
         proofs: 0,
         files: []
      }]);
   };

   const handleDeleteRow = (id: number) => {
      setDeclarations(declarations.filter((d) => d.id !== id));
   };

   const handleAmountChange = (id: number, value: string) => {
      setDeclarations(declarations.map(d => d.id === id ? { ...d, amount: parseFloat(value) || 0 } : d));
   };

   const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (activeUploadId && e.target.files && e.target.files.length > 0) {
         const fileNames = Array.from(e.target.files).map((f: File) => f.name);
         setDeclarations(declarations.map((d: DeclarationRow) => {
            if (d.id === activeUploadId) {
               return {
                  ...d,
                  files: [...d.files, ...fileNames],
                  proofs: d.proofs + fileNames.length
               };
            }
            return d;
         }));
      }
      setActiveUploadId(null);
   };

   const deleteFile = (rowId: number, fileName: string) => {
      setDeclarations(declarations.map((d: DeclarationRow) => {
         if (d.id === rowId) {
            const newFiles = d.files.filter((f: string) => f !== fileName);
            return { ...d, files: newFiles, proofs: newFiles.length };
         }
         return d;
      }));
   };

   // HRA Handlers
   const updateHouse = (id: number, field: string, value: any) => {
      setRentedHouses(rentedHouses.map((h: HouseRentDetails) => h.id === id ? { ...h, [field]: value } : h));
   };

   const removeHouse = (id: number) => {
      setRentedHouses(rentedHouses.filter((h: HouseRentDetails) => h.id !== id));
   };

   // Let Out Handlers
   const updateLetOutProperty = (id: number, field: string, value: any) => {
      setLetOutProperties(letOutProperties.map((p: LetOutProperty) => p.id === id ? { ...p, [field]: value } : p));
   };

   const removeLetOutProperty = (id: number) => {
      setLetOutProperties(letOutProperties.filter((p: LetOutProperty) => p.id !== id));
   };

   const onDraft = () => {
      setDeclarationStatus('DRAFT');
      setView('DASHBOARD');
   };

   const onSaveAsDraftClick = async () => {
      setIsSubmitting(true);
      try {
         await saveData('DRAFT');
         setDeclarationStatus('DRAFT');
         setIsEditMode(false);
         setView('DASHBOARD');
      } catch (error) {
         console.error("Failed to save draft:", error);
      } finally {
         setIsSubmitting(false);
      }
   };

   const onSubmitClick = () => {
      setShowConfirmModal(true);
   };

   const onConfirmSubmit = async () => {
      setIsSubmitting(true);
      try {
         // Immediate persistence with SUBMITTED status
         await saveData('SUBMITTED');
         setDeclarationStatus('SUBMITTED');
         setIsEditMode(false);
         setShowConfirmModal(false);
         setView('DASHBOARD');
      } catch (error) {
         console.error("Failed to submit declaration:", error);
      } finally {
         setIsSubmitting(false);
      }
   };

   const sections = [
      { code: 'PREV_EMPLOYMENT', name: 'Previous Employment Income', description: 'Declare income and tax details from your previous workplace within this FY.', limit: 'Gross Total Income', availableInNew: true },
      { code: 'HRA', name: 'House Rent Allowance (HRA)', description: 'Rent paid for accommodation (Section 10(13A))', limit: 'Exemption based on Rent Paid', availableInNew: false },
      { code: 'HOME_LOAN', name: 'Home Loan Interest (Section 24B)', description: 'Interest deduction on self-occupied home loan.', limit: '₹ 2,00,000', availableInNew: false },
      { code: 'LET_OUT', name: 'Income from Let Out Property', description: 'Rental Income & Interest Deduction for rented properties.', limit: 'Loss setoff up to ₹ 2,00,000', availableInNew: false },
      { code: 'OTHER_INCOME', name: 'Other Sources of Income', description: 'Declare income from other sources including savings interest.', limit: 'Taxable Income', availableInNew: true },
      { code: '80C', name: 'Section 80C', description: 'Declare investments such as LIC premium, mutual funds and PPF under this section. The maximum tax saving limit is ₹ 1,50,000.', limit: '₹ 1,50,000', availableInNew: false },
      { code: '80D', name: 'Section 80D', description: 'Declare the mediclaim insurance policies for yourself, spouse, children and parents. The maximum tax saving limit is up to ₹ 1,00,000.', limit: 'Up to ₹ 1,00,000', availableInNew: false },
      { code: '80CCD', name: 'Section 80CCD - NPS Contribution', description: 'Declare additional NPS contribution under 80CCD(1B) and Employer NPS contribution.', limit: '₹ 50,000 extra', availableInNew: true },
      { code: '80E', name: 'Section 80E - Education Loan', description: 'Deduction for interest paid on Higher Education Loan.', limit: 'No Max Limit', availableInNew: false },
      { code: '80G', name: 'Section 80G - Donations', description: 'Deduction for donations made to specific charitable funds or institutions.', limit: '50% / 100% of donation', availableInNew: false },
      { code: '80DDB', name: 'Section 80DDB - Medical Treatment', description: 'Medical expenses incurred for treatment of specified diseases.', limit: '₹ 40,000 / ₹ 1,00,000', availableInNew: false },
      { code: 'OTHERS', name: 'Other Investments & Exemptions', description: 'Declare other investments & exemptions such as Section 80U, 80EEA, and LTA.', limit: '', availableInNew: false },
   ];
;

   const recentDeclarations = [
      { id: 1, type: 'Proposed Investment', fy: '2025-26', amount: 355000, approvedAmount: 0, status: 'Approved', createdBy: 'Priya Sharma', modifiedBy: 'Priya Sharma', createdDate: '10 Dec 2025, 11:30 AM', modifiedDate: '10 Dec 2025, 11:30 AM' },
      { id: 2, type: 'Proposed Investment', fy: '2025-26', amount: 45000, approvedAmount: 0, status: 'Approved', createdBy: 'Priya Sharma', modifiedBy: 'HR Admin', createdDate: '20 Jan 2026, 09:15 AM', modifiedDate: '20 Jan 2026, 04:30 PM' },
      { id: 3, type: 'Confirmed Investment', fy: '2024-25', amount: 120000, approvedAmount: 120000, status: 'Approved', createdBy: 'Priya Sharma', modifiedBy: 'HR Admin', createdDate: '15 Jan 2025, 02:45 PM', modifiedDate: '16 Jan 2025, 10:20 AM' },
      { id: 4, type: 'Proposed Investment', fy: '2024-25', amount: 35000, approvedAmount: 0, status: 'Rejected', createdBy: 'Priya Sharma', modifiedBy: 'HR Admin', createdDate: '12 Feb 2025, 10:00 AM', modifiedDate: '12 Feb 2025, 03:15 PM' },
      { id: 5, type: 'Confirmed Investment', fy: '2023-24', amount: 250000, approvedAmount: 250000, status: 'Approved', createdBy: 'Priya Sharma', modifiedBy: 'HR Admin', createdDate: '20 Jan 2024, 09:15 AM', modifiedDate: '20 Jan 2024, 04:30 PM' },
      { id: 6, type: 'Confirmed Investment', fy: '2023-24', amount: 15000, approvedAmount: 15000, status: 'Approved', createdBy: 'Priya Sharma', modifiedBy: 'HR Admin', createdDate: '05 Mar 2024, 11:00 AM', modifiedDate: '10 Mar 2024, 02:00 PM' },
      { id: 7, type: 'Confirmed Investment', fy: '2022-23', amount: 210000, approvedAmount: 210000, status: 'Approved', createdBy: 'Priya Sharma', modifiedBy: 'HR Admin', createdDate: '10 Jan 2023, 09:30 AM', modifiedDate: '18 Jan 2023, 11:45 AM' }
   ];

   const parseDeclarationDate = (dateStr: string) => {
      return new Date(dateStr.replace(',', ''));
   };

   const sortedRecentDeclarations = [...recentDeclarations].sort(
      (a, b) => parseDeclarationDate(b.createdDate).getTime() - parseDeclarationDate(a.createdDate).getTime()
   );

   const hasSubmitted = recentDeclarations.some(d => d.status === 'Pending');
   const hasLastApproved = recentDeclarations.some(d => d.status === 'Approved');

   const historyData = [
      {
         year: 'FY 2025-26',
         status: 'Pending',
         totalAmount: 355000,
         approvedAmount: 0,
         createdBy: 'Priya Sharma',
         modifiedBy: 'Priya Sharma',
         createdDate: '10 Dec 2025, 11:30 AM',
         modifiedDate: '10 Dec 2025, 11:30 AM',
         items: []
      },
      {
         year: 'FY 2024-25',
         status: 'Approved',
         totalAmount: 280000,
         approvedAmount: 280000,
         createdBy: 'Priya Sharma',
         modifiedBy: 'HR Admin',
         createdDate: '12 Jan 2025, 10:15 AM',
         modifiedDate: '15 Jan 2025, 04:20 PM',
         items: [
            { type: '80C Investments', amount: 150000, date: '15 Jan 2025', status: 'Approved' },
            { type: 'Medical Insurance (80D)', amount: 25000, date: '10 Feb 2025', status: 'Approved' }
         ]
      },
      {
         year: 'FY 2023-24',
         status: 'Approved',
         totalAmount: 250000,
         approvedAmount: 250000,
         createdBy: 'Priya Sharma',
         modifiedBy: 'HR Admin',
         createdDate: '10 Jan 2024, 09:30 AM',
         modifiedDate: '18 Jan 2024, 11:45 AM',
         items: []
      },
      {
         year: 'FY 2022-23',
         status: 'Approved',
         totalAmount: 210000,
         approvedAmount: 210000,
         createdBy: 'Priya Sharma',
         modifiedBy: 'HR Admin',
         createdDate: '05 Jan 2023, 10:00 AM',
         modifiedDate: '12 Jan 2023, 03:30 PM',
         items: [
            { type: '80C Investments', amount: 145000, date: '22 Jan 2023', status: 'Approved' },
            { type: 'Medical Insurance (80D)', amount: 15000, date: '22 Jan 2023', status: 'Approved' }
         ]
      }
   ];

   const filteredHistoryData = historyFilterYear === 'All' 
      ? historyData 
      : historyData.filter(d => d.year === historyFilterYear);

   const renderDashboard = () => (
      <div className="space-y-8 animate-fade-in-up">
         {/* My Investments Header Card */}
         <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm gap-4 transition-all">
            <div className="flex items-center gap-4">
               <div className="group relative">
                  <div className="w-14 h-14 bg-white border border-slate-100 shadow-sm rounded-xl flex items-center justify-center group-hover:bg-blue-50 transition-colors">
                     <Layers size={28} className="text-blue-600" />
                     <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></div>
                  </div>
               </div>
               <div>
                  <h1 className="text-2xl font-bold text-slate-800">My Investments</h1>
                  <p className="text-slate-500 text-sm">Manage your tax declarations and proofs</p>
               </div>
            </div>

            {/* Investment Declarations Banner - Moved from separate section */}
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-5 py-2.5 flex items-center gap-3 animate-pulse-slow">
               <div className="p-1.5 bg-emerald-100 text-emerald-600 rounded-full shrink-0"><Clock size={16} /></div>
               <p className="text-xs font-bold text-emerald-800">Investment Declarations Open – Submit by 31 Mar 2026</p>
            </div>
         </div>

         {/* Hero Card */}
         <div className="bg-[#1e293b] rounded-2xl py-6 px-10 text-white relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-12 shadow-xl">
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full -translate-y-40 translate-x-40 blur-3xl pointer-events-none"></div>

            <div className="space-y-8 z-10 max-w-xl relative">
               <div>
                  <h2 className="text-4xl font-bold mb-3 tracking-tight flex items-center gap-4">
                     Tax Planning FY 2025-26
                     <span className={`text-[10px] px-2 py-0.5 rounded uppercase tracking-wider font-bold border ${planningRegime === 'OLD' ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'}`}>
                        {planningRegime} Regime Selected
                     </span>
                  </h2>
               </div>

               <div>
                  <div className="flex flex-col sm:flex-row gap-4">
                     <button
                        onClick={() => {
                           if (declarationStatus === 'DRAFT') {
                              setIsEditMode(true);
                              setView('PLANNING');
                           } else if (declarationStatus === 'SUBMITTED' && hasSubmitted) {
                              setIsEditMode(false);
                              setView('PLANNING');
                           } else if (section.code === 'OTHER_INCOME') {
                  return (
                     <div key={section.code} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in-up">
                        {/* Section Header */}
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center group">
                           <div>
                              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">{section.name}</h3>
                              <p className="text-[10px] text-slate-400 font-bold mt-0.5">{section.description}</p>
                           </div>
                           
                           <div className="flex items-center gap-8">
                              <div className="text-right pr-6 border-r border-slate-200">
                                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Declared Amount</p>
                                 <p className="text-sm font-bold text-slate-700">₹ {declarations.filter(d => d.section === 'OTHER_INCOME').reduce((sum, d) => sum + (d.amount || 0), 0).toLocaleString()}</p>
                              </div>
                              <div className="text-right pr-6 border-r border-slate-200">
                                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Approved Amount</p>
                                 <p className="text-sm font-bold text-emerald-600">₹ {declarations.filter(d => d.section === 'OTHER_INCOME').reduce((sum, d) => sum + (d.approvedAmount || 0), 0).toLocaleString()}</p>
                              </div>

                              {!isReadOnly && (
                                 <button 
                                    onClick={() => addNewRow('OTHER_INCOME')}
                                    className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
                                 >
                                    <Plus size={16} />
                                 </button>
                              )}
                           </div>
                        </div>

                        {/* Section Rows */}
                        <div className="divide-y divide-slate-100">
                           {declarations.filter(d => d.section === 'OTHER_INCOME').map((row) => (
                              <div key={row.id} className="p-6 space-y-4 animate-in slide-in-from-left-2">
                                 <div className="flex flex-col md:flex-row gap-6 items-start">
                                    <div className="flex-1">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Investment Description</label>
                                       <input
                                          type="text"
                                          placeholder="Investment Description (e.g. Savings Interest)"
                                          value={row.title}
                                          disabled={isReadOnly || isRowLocked(row)}
                                          onChange={(e) => setDeclarations(declarations.map(d => d.id === row.id ? { ...d, title: e.target.value } : d))}
                                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:bg-white focus:border-blue-500 transition-all disabled:opacity-70"
                                       />
                                    </div>

                                    <div className="w-full md:w-48">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Amount</label>
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                                          <input
                                             type="number"
                                             placeholder="0"
                                             value={row.amount || ''}
                                             disabled={isReadOnly || isRowLocked(row)}
                                             onChange={(e) => handleAmountChange(row.id, e.target.value)}
                                             className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition-all text-right disabled:opacity-70"
                                          />
                                       </div>
                                    </div>

                                    <div className="flex-1 min-w-[200px]">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Proofs</label>
                                       <div className="flex flex-wrap gap-2 items-center min-h-[42px] px-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
                                          {row.files.length > 0 ? (
                                             <div className="flex flex-wrap gap-2">
                                                {row.files.map((file, fIdx) => (
                                                   <div key={fIdx} className="bg-white border border-slate-100 px-2 py-1 rounded-md flex items-center gap-1.5 shadow-sm">
                                                      <Paperclip size={10} className="text-blue-500" />
                                                      <span className="text-[10px] font-medium text-slate-600 truncate max-w-[80px]">{file}</span>
                                                      {!(isReadOnly || isRowLocked(row)) && (
                                                         <button onClick={() => deleteFile(row.id, file)} className="text-slate-300 hover:text-rose-500">
                                                            <X size={10} />
                                                         </button>
                                                      )}
                                                   </div>
                                                ))}
                                                {!(isReadOnly || isRowLocked(row)) && (
                                                   <button
                                                      onClick={() => { setActiveUploadId(row.id); fileInputRef.current?.click(); }}
                                                      className="w-7 h-7 bg-blue-50 text-blue-600 rounded-md flex items-center justify-center hover:bg-blue-100 transition-colors"
                                                      title="Add Proof"
                                                   >
                                                      <Plus size={14} />
                                                   </button>
                                                )}
                                             </div>
                                          ) : (
                                             !(isReadOnly || isRowLocked(row)) && (
                                                <button
                                                   onClick={() => { setActiveUploadId(row.id); fileInputRef.current?.click(); }}
                                                   className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5"
                                                >
                                                   <Upload size={12} /> Upload Proof
                                                </button>
                                             )
                                          )}
                                       </div>
                                    </div>

                                    <div className="pt-7">
                                       {!(isReadOnly || isRowLocked(row)) && (
                                          <button onClick={() => handleDeleteRow(row.id)} className="p-2.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                                             <Trash2 size={18} />
                                          </button>
                                       )}
                                    </div>
                                 </div>
                              </div>
                           ))}

                           {declarations.filter(d => d.section === 'OTHER_INCOME').length === 0 && (
                              <div className="p-12 text-center">
                                 <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                                    <Plus size={20} className="text-slate-300" />
                                 </div>
                                 <p className="text-xs text-slate-400 font-medium tracking-tight">No other sources of income declared yet. Click '+' to add one.</p>
                              </div>
                           )}
                        </div>
                     </div>
                  );
               } else {
                              setStartPlanningOption(hasLastApproved ? 'use_last' : 'new');
                              setShowStartPlanningDialog(true);
                           }
                        }}
                        className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-3 shadow-lg shadow-blue-900/20 group whitespace-nowrap"
                     >
                        {declarationStatus === 'DRAFT' ? 'Continue Planning' : (declarationStatus === 'SUBMITTED' && hasSubmitted) ? 'View Submission' : 'Start Planning'} <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                     </button>
                     <button
                        onClick={() => {
                           setPreviousView(view);
                           setCalcSalary(ANNUAL_GROSS_SALARY);
                           setView('CALCULATOR');
                           setCalcStep('INCOME');
                        }}
                         className="px-8 py-4 bg-[#3B3F8C] hover:bg-[#2D306F] text-white rounded-xl font-bold transition-all flex items-center justify-center gap-3 border border-indigo-400/20 shadow-lg whitespace-nowrap"
                     >
                        Tax Simulator
                     </button>
                     <button
                         onClick={() => { setActiveRspTab('OLD'); setShowTaxProjection(true); }}
                        className="px-8 py-4 bg-[#3B3F8C] hover:bg-[#2D306F] text-white rounded-xl font-bold transition-all flex items-center justify-center gap-3 border border-indigo-400/20 shadow-lg whitespace-nowrap"
                     >
                        Tax Projection
                     </button>
                  </div>
                  <div className="flex items-center gap-6 mt-4 text-sm font-medium text-slate-500">
                     <span className="flex items-center gap-2"><Clock size={16} /> Window closes Mar 31</span>
                     <span className="text-amber-500 font-bold">25 days remaining</span>
                     {declarationStatus === 'DRAFT' && <span className="text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded text-xs">Draft Saved</span>}
                     {declarationStatus === 'SUBMITTED' && <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded text-xs flex items-center gap-1"><CheckCircle size={10} /> Submitted</span>}
                  </div>
               </div>
            </div>

            {/* TDS Projection Box - Dynamic */}
            <div className="bg-[#1e293b]/60 border border-slate-700/50 p-6 rounded-xl w-full lg:w-96 backdrop-blur-md relative z-10">
               <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between mb-1">
                     <p className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-2">
                        YOUR SELECTED TAX REGIME (FY 2025-26) <Calendar size={14} className="text-slate-400" />
                     </p>
                  </div>
                  
                  {!isChangingRegime ? (
                     <div className="flex items-center gap-3 animate-in fade-in zoom-in duration-300">
                        <div className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-xl text-white font-black text-xl tracking-wide shadow-lg ${planningRegime === 'NEW' ? 'bg-[#10b981]' : 'bg-[#3b82f6]'}`}>
                           <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                              <Check size={16} className="text-white stroke-[4]" />
                           </div>
                           {planningRegime === 'NEW' ? 'NEW REGIME' : 'OLD REGIME'}
                        </div>
                        <button 
                           onClick={() => setIsChangingRegime(true)}
                           className="flex items-center gap-2 px-5 py-4 bg-[#3b82f6] text-white font-black text-sm rounded-xl hover:bg-blue-700 transition-all shadow-lg group"
                        >
                           <Edit2 size={16} className="group-hover:rotate-12 transition-transform" />
                           EDIT
                        </button>
                     </div>
                  ) : (
                     <div className="flex items-center gap-3 animate-in slide-in-from-right-4 duration-300">
                        <button 
                           onClick={() => { setPlanningRegime('OLD'); setIsChangingRegime(false); }}
                           className={`flex-1 py-3 rounded-lg font-bold text-xs border-2 transition-all ${planningRegime === 'OLD' ? 'bg-blue-600 border-blue-500 text-white shadow-lg' : 'bg-slate-900/40 border-slate-700 text-slate-400 hover:border-slate-500'}`}
                        >
                           OLD REGIME
                        </button>
                        <button 
                           onClick={() => { setPlanningRegime('NEW'); setIsChangingRegime(false); }}
                           className={`flex-1 py-3 rounded-lg font-bold text-xs border-2 transition-all ${planningRegime === 'NEW' ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg' : 'bg-slate-900/40 border-slate-700 text-slate-400 hover:border-slate-500'}`}
                        >
                           NEW REGIME
                        </button>
                        <button 
                           onClick={() => setIsChangingRegime(false)}
                           className="p-3 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-all"
                        >
                           <X size={16} />
                        </button>
                     </div>
                  )}

                  <div className="flex items-center gap-4 mt-2 text-[11px] font-bold text-slate-400">
                     <span className="flex items-center gap-1.5"><Clock size={14} /> Window closes Mar 31</span>
                     <span className="text-[#f59e0b]">25 days remaining</span>
                  </div>
               </div>
            </div>
         </div>

         {/* Previous Declarations */}
         <div className="space-y-4">
            <div className="flex justify-between items-center pr-1">
               <h3 className="text-lg font-bold text-slate-800 pl-1">Recent Declarations</h3>
            </div>

            {/* Filter Bar */}
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 shadow-sm">
               <div className="flex items-center gap-1 px-3 py-2 bg-white border border-slate-200 rounded-lg shadow-sm cursor-pointer">
                  <span className="text-blue-600 font-bold text-lg">Σ</span>
                  <ChevronDown size={14} className="text-slate-400" />
               </div>
               <div className="flex-1 relative group">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                  <input 
                     type="text" 
                     placeholder="Filter Results..." 
                     value={recentSearchQuery}
                     onChange={(e) => setRecentSearchQuery(e.target.value)}
                     className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  />
               </div>
               <button className="px-6 py-2 bg-slate-100 text-slate-600 rounded-lg text-sm font-bold hover:bg-slate-200 transition-all border border-slate-200">
                  Filter
               </button>
            </div>

            {/* Recent Declarations Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
               <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-100">
                     <tr>
                        <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Sr. No.</th>
                        <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Declaration Type</th>
                        <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Financial Year</th>
                        <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider text-right">Total Declared Amount</th>
                        <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider text-right">Approved Amount</th>
                        <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Created On</th>
                        <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Last Modified By</th>
                        <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider text-center">Actions</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                     {sortedRecentDeclarations.filter(d =>
                        d.type.toLowerCase().includes(recentSearchQuery.toLowerCase()) ||
                        d.fy.toLowerCase().includes(recentSearchQuery.toLowerCase()) ||
                        d.status.toLowerCase().includes(recentSearchQuery.toLowerCase())
                     ).map((data, index) => (
                        <tr key={data.id} className="hover:bg-slate-50/50 transition-colors">
                           <td className="px-6 py-4 text-sm font-bold text-slate-600">{index + 1}</td>
                           <td className="px-6 py-4">
                              <div className="flex flex-col">
                                 <span className="font-bold text-slate-700 text-sm">{data.type}</span>
                              </div>
                           </td>
                           <td className="px-6 py-4">
                              <div className="flex flex-col">
                                 <span className="font-bold text-slate-700 text-sm">{data.fy}</span>
                              </div>
                           </td>
                           <td className="px-6 py-4 text-right">
                              <span className="font-bold text-slate-700">₹ {data.amount.toLocaleString()}</span>
                           </td>
                           <td className="px-6 py-4 text-right">
                              <span className="font-bold text-emerald-600">₹ {(data.approvedAmount || 0).toLocaleString()}</span>
                           </td>
                           <td className="px-6 py-4">
                              <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                                 data.status === 'Approved' 
                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                                    : data.status === 'Pending'
                                    ? 'bg-blue-50 text-blue-600 border-blue-100'
                                    : data.status === 'Rejected'
                                    ? 'bg-rose-50 text-rose-600 border-rose-100'
                                    : data.status === 'Partially Approved'
                                    ? 'bg-amber-50 text-amber-600 border-amber-100'
                                    : 'bg-slate-50 text-slate-500 border-slate-100'
                              }`}>
                                 {data.status}
                              </span>
                           </td>
                           <td className="px-6 py-4">
                              <div className="flex flex-col">
                                 <span className="text-xs text-slate-600 font-bold">{data.createdDate}</span>
                              </div>
                           </td>
                           <td className="px-6 py-4">
                              <div className="flex flex-col">
                                 <span className="text-sm text-slate-600 font-bold">{data.modifiedBy}</span>
                                 <span className="text-[10px] text-slate-400 font-medium">{data.modifiedDate}</span>
                              </div>
                           </td>
                           <td className="px-6 py-4 text-center">
                              <div className="flex items-center justify-center gap-2">
                                 <button 
                                    onClick={() => {
                                       setIsEditMode(false);
                                       setSelectedHistoryYear({
                                          year: 'FY 2025-26',
                                          status: data.status,
                                          items: [],
                                          hideEdit: true
                                       });
                                       setView('PLANNING');
                                    }}
                                    className="p-2 bg-slate-50 text-slate-400 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-all border border-slate-100 shadow-sm"
                                    title="View Details"
                                 >
                                    <Eye size={16} />
                                 </button>
                                 {(data.status !== 'Rejected' && !(data.status === 'Approved' && hasSubmitted)) && (
                                    <button 
                                       onClick={() => {
                                          setIsEditMode(true);
                                          setSelectedHistoryYear(null);
                                          if (declarationStatus === 'SUBMITTED') {
                                             setDeclarationStatus('DRAFT');
                                          }
                                          setView('PLANNING');
                                       }}
                                       className="p-2 bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg transition-all border border-slate-100 shadow-sm"
                                       title="Edit Declaration"
                                    >
                                       <Edit2 size={16} />
                                    </button>
                                 )}
                              </div>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>

         {/* View Past Declarations Panel */}
         {showPastDeclarations && (
            <div className="fixed inset-0 z-[150] flex justify-end">
               <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setShowPastDeclarations(false)}></div>
               <div className="relative w-full max-w-5xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500 ease-out">
                  <div className="bg-slate-50 border-b border-slate-200 p-6 flex justify-between items-center">
                     <div>
                        <h2 className="text-xl font-black text-slate-800 tracking-tight">Past Declarations</h2>
                     </div>
                     <div className="flex items-center gap-4">
                        <div className="relative">
                           <select 
                              value={historyFilterYear}
                              onChange={(e) => setHistoryFilterYear(e.target.value)}
                              className="pl-4 pr-10 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer shadow-sm"
                           >
                              <option value="All">All Years</option>
                              {Array.from(new Set(historyData.map(d => d.year))).map(year => (
                                 <option key={year} value={year}>{year}</option>
                              ))}
                           </select>
                           <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                        </div>
                        <button 
                           onClick={() => setShowPastDeclarations(false)}
                           className="p-2 hover:bg-slate-200 rounded-full transition-colors group"
                        >
                           <X size={20} className="text-slate-400 group-hover:text-slate-600" />
                        </button>
                     </div>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
                     <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                        <table className="w-full text-left border-collapse">
                           <thead className="bg-slate-50 border-b border-slate-100">
                              <tr>
                                 <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Financial Year</th>
                                 <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider text-right">Total Declared Amount</th>
                                 <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider text-right">Approved Amount</th>
                                 <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                                 <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Created By</th>
                                 <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">Last Modified By</th>
                                 <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider text-right">Action</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-slate-100">
                              {filteredHistoryData.map((data) => (
                                 <tr key={data.year} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-6 py-5">
                                       <div className="flex items-center gap-3">
                                          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                                             <FileText size={18} />
                                          </div>
                                          <span className="font-bold text-slate-700">{data.year}</span>
                                       </div>
                                    </td>
                                    <td className="px-6 py-5 text-right">
                                       <span className="font-bold text-slate-700 text-sm">₹ {(data.totalAmount || 0).toLocaleString()}</span>
                                    </td>
                                    <td className="px-6 py-5 text-right">
                                       <span className="font-bold text-emerald-600 text-sm">₹ {(data.approvedAmount || 0).toLocaleString()}</span>
                                    </td>
                                    <td className="px-6 py-5">
                                       <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                                          data.status === 'Approved' 
                                             ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                                             : data.status === 'Pending'
                                             ? 'bg-blue-50 text-blue-600 border-blue-100'
                                             : data.status === 'Rejected'
                                             ? 'bg-rose-50 text-rose-600 border-rose-100'
                                             : data.status === 'Partially Approved'
                                             ? 'bg-amber-50 text-amber-600 border-amber-100'
                                             : 'bg-slate-50 text-slate-500 border-slate-100'
                                       }`}>
                                          {data.status}
                                       </span>
                                    </td>
                                    <td className="px-6 py-5">
                                       <div className="flex flex-col">
                                          <span className="text-xs text-slate-600 font-bold">{data.createdBy}</span>
                                          <span className="text-[9px] text-slate-400 font-medium">{data.createdDate}</span>
                                       </div>
                                    </td>
                                    <td className="px-6 py-5">
                                       <div className="flex flex-col">
                                          <span className="text-xs text-slate-600 font-bold">{data.modifiedBy}</span>
                                          <span className="text-[9px] text-slate-400 font-medium">{data.modifiedDate}</span>
                                       </div>
                                    </td>
                                    <td className="px-6 py-5 text-right">
                                       <button 
                                          onClick={() => {
                                             setSelectedHistoryYear(data);
                                             setIsEditMode(false);
                                             setView('PLANNING');
                                             setShowPastDeclarations(false);
                                          }}
                                          className="inline-flex w-10 h-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-all border border-slate-100 shadow-sm group ml-auto"
                                          title="View Details"
                                       >
                                          <Eye size={18} className="group-hover:scale-110 transition-transform" />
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

         {/* Add Investment / Start Planning Dialog */}
         {showStartPlanningDialog && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center">
               <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setShowStartPlanningDialog(false)}></div>
               <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 animate-in zoom-in-95 fade-in duration-200">
                  <div className="flex items-start justify-between p-6 pb-4">
                     <h2 className="text-xl font-bold text-slate-800">Add Investment</h2>
                     <button
                        onClick={() => setShowStartPlanningDialog(false)}
                        className="p-1 hover:bg-slate-100 rounded-full transition-colors -mt-1"
                     >
                        <X size={20} className="text-slate-500" />
                     </button>
                  </div>
                  <div className="px-6 pb-6 space-y-5">
                     <p className="text-slate-400 text-sm">Please select how you wish to proceed</p>
                     <div className="space-y-4">
                        {hasLastApproved && (
                           <label className="flex items-center gap-3 cursor-pointer group">
                              <div
                                 onClick={() => setStartPlanningOption('use_last')}
                                 className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${startPlanningOption === 'use_last' ? 'border-blue-600 bg-white' : 'border-slate-300'}`}
                              >
                                 {startPlanningOption === 'use_last' && <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>}
                              </div>
                              <span
                                 onClick={() => setStartPlanningOption('use_last')}
                                 className="text-slate-700 font-medium text-sm"
                              >Use last approved request</span>
                           </label>
                        )}
                        <label className="flex items-center gap-3 cursor-pointer group">
                           <div
                              onClick={() => setStartPlanningOption('new')}
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${startPlanningOption === 'new' ? 'border-blue-600 bg-white' : 'border-slate-300'}`}
                           >
                              {startPlanningOption === 'new' && <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>}
                           </div>
                           <span
                              onClick={() => setStartPlanningOption('new')}
                              className="text-slate-700 font-medium text-sm"
                           >Make a new request</span>
                        </label>
                     </div>
                     <button
                        onClick={() => {
                           setShowStartPlanningDialog(false);
                           setIsEditMode(true);
                           setSelectedHistoryYear(null);
                           if (startPlanningOption === 'new') {
                              // Reset to blank form
                              setDeclarations(DEFAULT_PLANNING_DATA.declarations);
                              setHraEnabled(DEFAULT_PLANNING_DATA.hraEnabled);
                              setIsHraSaved(DEFAULT_PLANNING_DATA.isHraSaved);
                              setRentedHouses([{ fromDate: '', toDate: '', monthlyRent: '0', address: '', landlordName: '', landlordPan: '', city: '' }]);
                              setHomeLoanEnabled(DEFAULT_PLANNING_DATA.homeLoanEnabled);
                              setIsHomeLoanSaved(DEFAULT_PLANNING_DATA.isHomeLoanSaved);
                              setHomeLoanDetails(DEFAULT_PLANNING_DATA.homeLoanDetails);
                              setLetOutEnabled(DEFAULT_PLANNING_DATA.letOutEnabled);
                              setIsLetOutSaved(DEFAULT_PLANNING_DATA.isLetOutSaved);
                              setLetOutProperties(DEFAULT_PLANNING_DATA.letOutProperties);
                              setOtherIncomeEnabled(DEFAULT_PLANNING_DATA.otherIncomeEnabled);
                              setIsOtherIncomeSaved(DEFAULT_PLANNING_DATA.isOtherIncomeSaved);
                              setOtherIncomeDetails(DEFAULT_PLANNING_DATA.otherIncomeDetails);
                              setPrevEmploymentEnabled(DEFAULT_PLANNING_DATA.prevEmploymentEnabled);
                              setIsPrevEmploymentSaved(DEFAULT_PLANNING_DATA.isPrevEmploymentSaved);
                              setPrevEmploymentDetails(DEFAULT_PLANNING_DATA.prevEmploymentDetails);
                              setConfirmedInvestmentMode(false);
                           } else {
                              // Use last approved request
                              const lastApproved = sortedRecentDeclarations.find(d => d.status === 'Approved');
                              const isConfirmed = lastApproved?.type === 'Confirmed Investment';
                              const mockData = isConfirmed ? LAST_APPROVED_CONFIRMED_DATA : LAST_APPROVED_PROPOSED_DATA;
                              
                              setDeclarations(mockData.declarations || DEFAULT_PLANNING_DATA.declarations);
                              
                              // Entire data population from mock
                              setHraEnabled(mockData.hraEnabled ?? DEFAULT_PLANNING_DATA.hraEnabled);
                              setIsHraSaved(mockData.isHraSaved ?? DEFAULT_PLANNING_DATA.isHraSaved);
                              if (mockData.rentedHouses) {
                                 setRentedHouses(mockData.rentedHouses.map(h => ({
                                    fromDate: (h as any).from || '',
                                    toDate: (h as any).to || '',
                                    monthlyRent: String((h as any).amount || 0),
                                    address: (h as any).address || '',
                                    landlordName: (h as any).landlord || '',
                                    landlordPan: (h as any).pan || '',
                                    city: (h as any).cityType || ''
                                 })));
                              } else {
                                 setRentedHouses(DEFAULT_PLANNING_DATA.rentedHouses.length > 0 ? DEFAULT_PLANNING_DATA.rentedHouses : [{ fromDate: '', toDate: '', monthlyRent: '0', address: '', landlordName: '', landlordPan: '', city: '' }]);
                               }
                              
                              setHomeLoanEnabled(mockData.homeLoanEnabled ?? DEFAULT_PLANNING_DATA.homeLoanEnabled);
                              setIsHomeLoanSaved(mockData.isHomeLoanSaved ?? DEFAULT_PLANNING_DATA.isHomeLoanSaved);
                              setHomeLoanDetails(mockData.homeLoanDetails ?? DEFAULT_PLANNING_DATA.homeLoanDetails);
                              
                              setLetOutEnabled(mockData.letOutEnabled ?? DEFAULT_PLANNING_DATA.letOutEnabled);
                              setIsLetOutSaved(mockData.isLetOutSaved ?? DEFAULT_PLANNING_DATA.isLetOutSaved);
                              setLetOutProperties(mockData.letOutProperties ?? DEFAULT_PLANNING_DATA.letOutProperties);
                              
                              setOtherIncomeEnabled(mockData.otherIncomeEnabled ?? DEFAULT_PLANNING_DATA.otherIncomeEnabled);
                              setIsOtherIncomeSaved(mockData.isOtherIncomeSaved ?? DEFAULT_PLANNING_DATA.isOtherIncomeSaved);
                              setOtherIncomeDetails(mockData.otherIncomeDetails ?? DEFAULT_PLANNING_DATA.otherIncomeDetails);
                              
                              setPrevEmploymentEnabled(mockData.prevEmploymentEnabled ?? DEFAULT_PLANNING_DATA.prevEmploymentEnabled);
                              setIsPrevEmploymentSaved(mockData.isPrevEmploymentSaved ?? DEFAULT_PLANNING_DATA.isPrevEmploymentSaved);
                              setPrevEmploymentDetails(mockData.prevEmploymentDetails ?? DEFAULT_PLANNING_DATA.prevEmploymentDetails);
                              
                              setConfirmedInvestmentMode(isConfirmed);
                           }
                           setView('PLANNING');
                        }}
                        className="w-auto px-10 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-blue-100 tracking-wide uppercase"
                     >
                        PROCEED
                     </button>
                  </div>
               </div>
            </div>
         )}
      </div>
   );

   const renderCalculator = () => {
      const grossIncome = calcSalary + calcInterestIncome + calcRentalIncome + calcDigitalAssetsIncome + calcOtherIncome - calcExemptAllowances;
      const total80C = Math.min(calc80C, 150000);
      const total80D = Math.min(calc80D, 100000);
      const total80TTA = Math.min(calc80TTA, 10000);
      const total80CCD = Math.min(calc80CCD, 50000);
      const totalDeductionsOld = total80C + total80D + total80TTA + total80CCD + calc80G + calc80EEA + calc80CCD2 + calc80DDB + calcProfessionalTax + calcOtherDeductions + calcHRA + 50000; // Std Ded included

      interface TaxBreakdown {
         totalIncome: number;
         exemptAllowances: number;
         standardDeduction: number;
         chapterVIA: number;
         taxableIncome: number;
         incomeTax: number;
         surcharge: number;
         cess: number;
         totalTax: number;
      }

      const calculate = (income: number, deductions: number, regime: 'OLD' | 'NEW', ageGroup: string): TaxBreakdown => {
         let taxableIncome = 0;
         let tax = 0;
         const stdDed = regime === 'NEW' ? 75000 : 50000;
         const exempt = calcExemptAllowances;
         const chapterVIA = regime === 'NEW' ? 0 : (total80C + total80D + total80TTA + total80CCD + calc80G + calc80EEA + calc80CCD2 + calcOtherDeductions + calcHRA);

         const totalIncBase = calcSalary + calcInterestIncome + calcRentalIncome + calcDigitalAssetsIncome + calcOtherIncome;
         const grossTotal = totalIncBase - exempt;

         // Adjusted Taxable Income
         if (regime === 'OLD') {
            taxableIncome = Math.max(0, grossTotal - deductions);
            let limit1 = 250000;
            if (ageGroup === '60-80') limit1 = 300000;
            if (ageGroup === '80+') limit1 = 500000;

            if (taxableIncome > 1000000) { tax += (taxableIncome - 1000000) * 0.3; taxableIncome = 1000000; }
            if (taxableIncome > 500000) { tax += (taxableIncome - 500000) * 0.2; taxableIncome = 500000; }
            if (taxableIncome > limit1) { tax += (taxableIncome - limit1) * 0.05; }
         } else {
            taxableIncome = Math.max(0, grossTotal - stdDed);
            if (taxableIncome > 2400000) { tax += (taxableIncome - 2400000) * 0.3; taxableIncome = 2400000; }
            if (taxableIncome > 2000000) { tax += (taxableIncome - 2000000) * 0.25; taxableIncome = 2000000; }
            if (taxableIncome > 1600000) { tax += (taxableIncome - 1600000) * 0.20; taxableIncome = 1600000; }
            if (taxableIncome > 1200000) { tax += (taxableIncome - 1200000) * 0.15; taxableIncome = 1200000; }
            if (taxableIncome > 800000) { tax += (taxableIncome - 800000) * 0.10; taxableIncome = 800000; }
            if (taxableIncome > 400000) { tax += (taxableIncome - 400000) * 0.05; }
         }

         const cess = Math.round(tax * 0.04);
         return {
            totalIncome: totalIncBase,
            exemptAllowances: exempt,
            standardDeduction: stdDed,
            chapterVIA: chapterVIA,
            taxableIncome: regime === 'OLD' ? Math.max(0, grossTotal - deductions) : Math.max(0, grossTotal - stdDed),
            incomeTax: tax,
            surcharge: 0, // Placeholder
            cess: cess,
            totalTax: tax + cess
         };
      };

      const oldResult = calculate(grossIncome, totalDeductionsOld, 'OLD', calcAgeGroup);
      const newResult = calculate(grossIncome, 0, 'NEW', calcAgeGroup);
      
      if (view === 'CALCULATOR' && calculatedTaxes === null) {
         setCalculatedTaxes({ oldTax: oldResult.totalTax, newTax: newResult.totalTax });
      }

      const oldTax = calculatedTaxes ? calculatedTaxes.oldTax : oldResult.totalTax;
      const newTax = calculatedTaxes ? calculatedTaxes.newTax : newResult.totalTax;

      const steps = [
         { id: 'INCOME', label: 'Income details' },
         { id: 'DEDUCTION', label: 'Deduction' }
      ] as const;

      return (
         <div className="fixed inset-0 z-[150] flex justify-end">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setView(previousView)}></div>
            <div className="relative w-full md:w-[90%] max-w-5xl bg-slate-50 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500 ease-out overflow-y-auto">
               <div className="p-4 md:p-8 space-y-6 flex-1">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                     <div>
                         <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                            <Calculator className="text-blue-600" /> Tax Simulator
                         </h1>
                        <p className="text-sm text-slate-500 font-medium italic mt-1">Simulate different scenarios to find your optimal tax regime</p>
                     </div>
                     <button onClick={() => setView(previousView)} className="p-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-full text-slate-500 transition-colors shadow-sm">
                        <X size={20} />
                     </button>
                  </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-0">
               <div className="flex flex-col">
                  {/* Top: Tax Liability Summary (Horizontal) */}
                  {calcStep !== 'BASIC' && calcStep !== 'SUMMARY' && (
                     <div className="p-6 md:p-8 bg-slate-50/50 border-b border-slate-200">
                        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 mb-4">
                           <div className="flex items-center justify-between mb-6">
                              <h3 className="text-xl font-bold text-slate-800">Tax Liability Summary</h3>
                              <div className="text-right">
                                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Financial year</p>
                                 <p className="text-sm font-black text-slate-700">FY 2025-2026</p>
                              </div>
                           </div>
                           <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                              <div className="flex-1 text-center md:text-left border-b md:border-b-0 md:border-r border-slate-100 pb-4 md:pb-0 md:pr-6">
                                 <p className="text-sm font-medium text-slate-400 mb-1">Old Regime</p>
                                 <p className="text-2xl font-black text-slate-900">₹ {oldTax.toLocaleString()}</p>
                              </div>
                              <div className="flex-1 text-center md:text-left border-b md:border-b-0 md:border-r border-slate-100 pb-4 md:pb-0 md:px-6">
                                 <p className="text-sm font-medium text-slate-400 mb-1">New Regime</p>
                                 <p className="text-2xl font-black text-slate-900">₹ {newTax.toLocaleString()}</p>
                              </div>
                              <div className={`flex-1 p-4 rounded-xl text-center transition-all ${newTax <= oldTax ? 'bg-emerald-50 border border-emerald-100' : 'bg-blue-50 border border-blue-100'}`}>
                                 <p className={`text-sm font-bold mb-1 ${newTax <= oldTax ? 'text-emerald-600' : 'text-blue-600'}`}>You save</p>
                                 <p className={`text-2xl font-black ${newTax <= oldTax ? 'text-emerald-700' : 'text-blue-700'}`}>₹ {Math.abs(oldTax - newTax).toLocaleString()}</p>
                              </div>
                           </div>
                        </div>

                     </div>
                  )}

                  {/* Main Content */}
                  <div className="w-full">
                     {/* Calculator Tabs & Regime Switch */}
                     {calcStep !== 'SUMMARY' && (
                        <div className="flex border-b border-slate-200 px-8 pt-6 justify-between items-end">
                           <div className="flex">
                              {steps.map((step) => (
                                 <button
                                    key={step.id}
                                    onClick={() => setCalcStep(step.id)}
                                    className={`px-6 py-4 text-sm font-bold transition-all relative ${calcStep === step.id ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                                 >
                                    {step.label}
                                    {calcStep === step.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full animate-in fade-in slide-in-from-bottom-1"></div>}
                                 </button>
                              ))}
                           </div>
                           
                           {/* Regime Switch */}
                           <div className="mb-3 flex items-center bg-slate-100 p-1 rounded-lg">
                              <button
                                 onClick={() => setCalcSummaryRegime('OLD')}
                                 className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${calcSummaryRegime === 'OLD' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                 Old Regime
                              </button>
                              <button
                                 onClick={() => setCalcSummaryRegime('NEW')}
                                 className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${calcSummaryRegime === 'NEW' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                 New Regime
                              </button>
                           </div>
                        </div>
                     )}

                     <div className="p-10">
                        {calcStep === 'BASIC' && (
                           <div className="space-y-10">
                              <div className="grid grid-cols-1 md:grid-cols-1 gap-10">
                                 <div className="space-y-1">
                                    <label className="text-sm font-bold text-slate-600 ml-1">Financial year</label>
                                    <p className="text-sm font-bold text-slate-800 ml-1">FY 2025-2026</p>
                                 </div>
                              </div>

                              <div className="space-y-6">
                                 <h3 className="text-xl font-black text-center text-slate-800">Income Tax Slab Rates (FY 2025-26)</h3>
                                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    {/* New Regime Table */}
                                    <div className="space-y-4">
                                       <p className="text-center font-bold text-slate-600">New Regime Slab Rates</p>
                                       <table className="w-full border-collapse rounded-xl overflow-hidden border border-slate-100 shadow-sm">
                                          <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-500 tracking-wider">
                                             <tr>
                                                <th className="px-6 py-4 text-left border-b border-slate-100">Income Tax Slabs (Rs.)</th>
                                                <th className="px-6 py-4 text-left border-b border-slate-100">Income Tax Rates</th>
                                             </tr>
                                          </thead>
                                          <tbody className="text-sm font-bold text-slate-700">
                                             <tr className="border-b border-slate-50"><td className="px-6 py-3.5">Up to 4 lakh</td><td className="px-6 py-3.5 text-slate-400">Nil</td></tr>
                                             <tr className="border-b border-slate-50"><td className="px-6 py-3.5">4 lakh to 8 lakh</td><td className="px-6 py-3.5">5%</td></tr>
                                             <tr className="border-b border-slate-50"><td className="px-6 py-3.5">8 lakh to 12 lakh</td><td className="px-6 py-3.5">10%</td></tr>
                                             <tr className="border-b border-slate-50"><td className="px-6 py-3.5">12 lakh to 16 lakh</td><td className="px-6 py-3.5">15%</td></tr>
                                             <tr className="border-b border-slate-50"><td className="px-6 py-3.5">16 lakh to 20 lakh</td><td className="px-6 py-3.5">20%</td></tr>
                                             <tr className="border-b border-slate-50"><td className="px-6 py-3.5">20 lakh to 24 lakh</td><td className="px-6 py-3.5">25%</td></tr>
                                             <tr className=""><td className="px-6 py-3.5">Above 24 lakh</td><td className="px-6 py-3.5">30%</td></tr>
                                          </tbody>
                                       </table>
                                    </div>
                                    {/* Old Regime Table */}
                                    <div className="space-y-4">
                                       <p className="text-center font-bold text-slate-600">Old Regime Slab Rates</p>
                                       <table className="w-full border-collapse rounded-xl overflow-hidden border border-slate-100 shadow-sm">
                                          <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-500 tracking-wider">
                                             <tr>
                                                <th className="px-6 py-4 text-left border-b border-slate-100">Income Tax Slabs (Rs.)</th>
                                                <th className="px-6 py-4 text-left border-b border-slate-100">Income Tax Rates</th>
                                             </tr>
                                          </thead>
                                          <tbody className="text-sm font-bold text-slate-700">
                                             <tr className="border-b border-slate-50"><td className="px-6 py-3.5">Up to 2.5 lakh</td><td className="px-6 py-3.5 text-slate-400">Nil</td></tr>
                                             <tr className="border-b border-slate-50"><td className="px-6 py-3.5">2.5 lakh - 5 lakh</td><td className="px-6 py-3.5">5%</td></tr>
                                             <tr className="border-b border-slate-50"><td className="px-6 py-3.5">5 lakh - 10 lakh</td><td className="px-6 py-3.5">20%</td></tr>
                                             <tr className=""><td className="px-6 py-3.5">Above 10 lakh</td><td className="px-6 py-3.5">30%</td></tr>
                                          </tbody>
                                       </table>
                                       <p className="text-[10px] text-slate-400 italic text-right px-2">* Slab rates vary for resident senior and super senior citizens.</p>
                                    </div>
                                 </div>
                              </div>

                              <div className="flex justify-center pt-10">
                                 <button
                                    onClick={() => setCalcStep('INCOME')}
                                    className="px-12 py-4 bg-[#444CE7] hover:bg-indigo-700 text-white rounded-md font-black text-lg shadow-lg shadow-indigo-500/20 transition-all border border-[#444CE7]"
                                 >
                                    Continue
                                 </button>
                              </div>
                           </div>
                        )}

                        {calcStep === 'INCOME' && (
                           <div className="space-y-10 animate-fade-in-up pt-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                                 {/* Column 1 */}
                                 <div className="space-y-8">
                                    <div className="space-y-3">
                                       <div className="flex justify-between items-center pr-1">
                                          <label className="text-sm font-bold text-slate-600">Annual Income from salary</label>
                                          <Info size={16} className="text-slate-400 cursor-help" />
                                       </div>
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                          <input
                                             type="number"
                                             value={calcSalary || ''}
                                             readOnly
                                             className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-500 font-bold outline-none cursor-not-allowed transition-all"
                                          />
                                       </div>
                                    </div>

                                    <div className="space-y-3">
                                       <div className="flex justify-between items-center pr-1">
                                          <label className="text-sm font-bold text-slate-600">Income from interest</label>
                                          <Info size={16} className="text-slate-400 cursor-help" />
                                       </div>
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                          <input
                                             type="number"
                                             value={calcInterestIncome || ''}
                                             onChange={(e) => setCalcInterestIncome(Number(e.target.value))}
                                             className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                          />
                                       </div>
                                    </div>

                                    <div className="space-y-3">
                                       <div className="flex justify-between items-center pr-1">
                                          <label className="text-sm font-bold text-slate-600">Rental income received</label>
                                          <Info size={16} className="text-slate-400 cursor-help" />
                                       </div>
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                          <input
                                             type="number"
                                             value={calcRentalIncome || ''}
                                             onChange={(e) => setCalcRentalIncome(Number(e.target.value))}
                                             className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                          />
                                       </div>
                                    </div>


                                 </div>

                                 {/* Column 2 */}
                                 <div className="space-y-8">

                                    <div className="space-y-3">
                                       <div className="flex justify-between items-center pr-1">
                                          <label className="text-sm font-bold text-slate-600">Interest on home loan - Self occupied</label>
                                          <Info size={16} className="text-slate-400 cursor-help" />
                                       </div>
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                          <input
                                             type="number"
                                             value={calcHomeLoanInterestSelf || ''}
                                             onChange={(e) => setCalcHomeLoanInterestSelf(Number(e.target.value))}
                                             className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                          />
                                       </div>
                                    </div>

                                    <div className="space-y-3">
                                       <div className="flex justify-between items-center pr-1">
                                          <label className="text-sm font-bold text-slate-600">Interest on Home Loan- Let Out</label>
                                          <Info size={16} className="text-slate-400 cursor-help" />
                                       </div>
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                          <input
                                             type="number"
                                             value={calcHomeLoanInterestLetOut || ''}
                                             onChange={(e) => setCalcHomeLoanInterestLetOut(Number(e.target.value))}
                                             className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                          />
                                       </div>
                                    </div>

                                    <div className="space-y-3">
                                       <div className="flex justify-between items-center pr-1">
                                          <label className="text-sm font-bold text-slate-600">Income From Other Sources</label>
                                          <Info size={16} className="text-slate-400 cursor-help" />
                                       </div>
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                          <input
                                             type="number"
                                             value={calcOtherIncome || ''}
                                             onChange={(e) => setCalcOtherIncome(Number(e.target.value))}
                                             className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                          />
                                       </div>
                                    </div>
                                 </div>
                              </div>

                              <div className="flex justify-end gap-6 pt-10">
                                 <button
                                    onClick={() => setView(previousView)}
                                    className="px-10 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-lg font-bold transition-all min-w-[160px]"
                                 >
                                    Cancel
                                 </button>
                                 <button
                                    onClick={() => setCalcStep('DEDUCTION')}
                                    className="px-10 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-lg font-bold shadow-lg shadow-blue-500/20 transition-all min-w-[160px]"
                                 >
                                    Continue
                                 </button>
                              </div>
                           </div>
                        )}

                        {calcStep === 'DEDUCTION' && (
                           <div className="space-y-10 animate-fade-in-up">
                              {calcSummaryRegime === 'OLD' ? (
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                                    {/* Column 1 */}
                                    <div className="space-y-8">
                                       <div className="space-y-3">
                                          <div className="flex justify-between items-center pr-1">
                                             <label className="text-sm font-bold text-slate-600">80C - Investments</label>
                                             <Info size={16} className="text-slate-400 cursor-help" />
                                          </div>
                                          <div className="relative">
                                             <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={calc80C || ''}
                                                onChange={(e) => setCalc80C(Number(e.target.value))}
                                                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                             />
                                          </div>
                                       </div>

                                       <div className="space-y-3">
                                          <div className="flex justify-between items-center pr-1">
                                             <label className="text-sm font-bold text-slate-600">80D - Medical Insurance</label>
                                             <Info size={16} className="text-slate-400 cursor-help" />
                                          </div>
                                          <div className="relative">
                                             <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={calc80D || ''}
                                                onChange={(e) => setCalc80D(Number(e.target.value))}
                                                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                             />
                                          </div>
                                       </div>

                                       <div className="space-y-3">
                                          <div className="flex justify-between items-center pr-1">
                                             <label className="text-sm font-bold text-slate-600">80CCD(1B) – Additional NPS Contribution</label>
                                             <Info size={16} className="text-slate-400 cursor-help" />
                                          </div>
                                          <div className="relative">
                                             <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={calc80CCD || ''}
                                                onChange={(e) => setCalc80CCD(Number(e.target.value))}
                                                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                             />
                                          </div>
                                       </div>

                                       <div className="space-y-3">
                                          <div className="flex justify-between items-center pr-1">
                                             <label className="text-sm font-bold text-slate-600">80CCD(2) – Employer NPS Contribution</label>
                                             <Info size={16} className="text-slate-400 cursor-help" />
                                          </div>
                                          <div className="relative">
                                             <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={calc80CCD2 || ''}
                                                onChange={(e) => setCalc80CCD2(Number(e.target.value))}
                                                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                             />
                                          </div>
                                       </div>
                                    </div>

                                    {/* Column 2 */}
                                    <div className="space-y-8">
                                       <div className="space-y-3">
                                          <div className="flex justify-between items-center pr-1">
                                             <label className="text-sm font-bold text-slate-600">80DDB – Medical Treatment</label>
                                             <Info size={16} className="text-slate-400 cursor-help" />
                                          </div>
                                          <div className="relative">
                                             <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={calc80DDB || ''}
                                                onChange={(e) => setCalc80DDB(Number(e.target.value))}
                                                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                             />
                                          </div>
                                       </div>

                                       <div className="space-y-3">
                                          <div className="flex justify-between items-center pr-1">
                                             <label className="text-sm font-bold text-slate-600">Other Investments & Exemptions</label>
                                             <Info size={16} className="text-slate-400 cursor-help" />
                                          </div>
                                          <div className="relative">
                                             <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={calcOtherDeductions || ''}
                                                onChange={(e) => setCalcOtherDeductions(Number(e.target.value))}
                                                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                             />
                                          </div>
                                       </div>

                                       <div className="space-y-3">
                                          <div className="flex justify-between items-center pr-1">
                                             <label className="text-sm font-bold text-slate-600">Professional Tax</label>
                                             <Info size={16} className="text-slate-400 cursor-help" />
                                          </div>
                                          <div className="relative">
                                             <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={calcProfessionalTax || ''}
                                                onChange={(e) => setCalcProfessionalTax(Number(e.target.value))}
                                                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                             />
                                          </div>
                                       </div>
                                    </div>
                                 </div>
                              ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                                 {/* Column 1 */}
                                 <div className="space-y-8">
                                    <div className="space-y-3">
                                       <div className="flex justify-between items-center pr-1">
                                          <label className="text-sm font-bold text-slate-600">Employer's contribution to NPS - 80CCD(2)</label>
                                          <Info size={16} className="text-slate-400 cursor-help" />
                                       </div>
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                          <input
                                             type="number"
                                             value={calc80CCD2 || ''}
                                             onChange={(e) => setCalc80CCD2(Number(e.target.value))}
                                             className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold outline-none focus:border-blue-500 transition-all"
                                          />
                                       </div>
                                    </div>
                                 </div>
                              </div>
                              )}

                              <div className="flex justify-end gap-6 pt-10">
                                 <button
                                    onClick={() => setCalcStep('INCOME')}
                                    className="px-10 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-lg font-bold transition-all min-w-[170px]"
                                 >
                                    Back
                                 </button>
                                 <button
                                    onClick={() => setCalculatedTaxes({ oldTax: oldResult.totalTax, newTax: newResult.totalTax })}
                                    className="px-10 py-3 border-2 border-blue-600 text-blue-600 hover:bg-blue-50 rounded-lg text-lg font-bold transition-all min-w-[170px]"
                                 >
                                    Calculate
                                 </button>
                              </div>
                           </div>
                        )}

                        {calcStep === 'SUMMARY' && (
                           <div className="space-y-10 animate-fade-in-up transition-all duration-500">
                              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                 <div className="flex items-center gap-4">
                                    <button
                                       onClick={() => setCalcStep('DEDUCTION')}
                                       className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-blue-600 transition-colors"
                                    >
                                       <ArrowLeft size={20} />
                                    </button>
                                    <div className="flex items-center gap-2">
                                       <h2 className="text-2xl font-bold text-slate-800">Summary - {calcFY} (AY 2026-2027)</h2>
                                       <Info size={18} className="text-slate-400" />
                                    </div>
                                 </div>
                                 <div className="flex items-center gap-6">
                                    <button onClick={() => { setCalcFY('FY 2026-27'); setCalcStep('BASIC'); }} className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1">
                                       <ArrowDown size={14} /> Calculate for FY 2026-2027
                                    </button>
                                    <button onClick={() => setCalcStep('BASIC')} className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1">
                                       <RefreshCcw size={14} /> Recalculate
                                    </button>
                                 </div>
                              </div>

                              <div className="flex border-b border-slate-100 gap-8">
                                 <button
                                    onClick={() => setCalcSummaryRegime('NEW')}
                                    className={`px-4 py-3 text-sm font-bold transition-all relative ${calcSummaryRegime === 'NEW' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                                 >
                                    New regime
                                    {calcSummaryRegime === 'NEW' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full"></div>}
                                 </button>
                                 <button
                                    onClick={() => setCalcSummaryRegime('OLD')}
                                    className={`px-4 py-3 text-sm font-bold transition-all relative ${calcSummaryRegime === 'OLD' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                                 >
                                    Old regime
                                    {oldTax <= newTax && <span className="ml-2 text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200 uppercase tracking-tighter">Recommended</span>}
                                    {calcSummaryRegime === 'OLD' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full"></div>}
                                 </button>
                                 {newTax < oldTax && <span className="self-center text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200 uppercase tracking-tighter">Recommended</span>}
                              </div>

                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                                 {/* Visualization Section */}
                                 <div className="lg:col-span-5 space-y-12">
                                    <div className="relative h-64 border-l border-b border-slate-100 flex items-end justify-around pb-2 px-8">
                                       {/* Mock Chart based on actual values */}
                                       <div className="flex flex-col items-center gap-2 w-12 group">
                                          <div className="w-full bg-blue-100 rounded-t-lg transition-all group-hover:bg-blue-200" style={{ height: '95%' }}></div>
                                          <div className="w-3 h-3 bg-blue-100 rounded-full"></div>
                                       </div>
                                       <div className="flex flex-col items-center gap-2 w-12 group">
                                          <div className="w-full bg-blue-900 rounded-t-lg transition-all group-hover:bg-slate-800" style={{ height: `${Math.min(100, (oldResult.exemptAllowances + oldResult.standardDeduction + oldResult.chapterVIA) / oldResult.totalIncome * 100)}%` }}></div>
                                          <div className="w-3 h-3 bg-blue-900 rounded-full"></div>
                                       </div>
                                       <div className="flex flex-col items-center gap-2 w-12 group">
                                          <div className="w-full bg-blue-400 rounded-t-lg transition-all group-hover:bg-blue-500" style={{ height: `${Math.min(100, oldResult.taxableIncome / oldResult.totalIncome * 100)}%` }}></div>
                                          <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                                       </div>
                                       <div className="flex flex-col items-center gap-2 w-12 group">
                                          <div className="w-full bg-emerald-400 rounded-t-lg transition-all group-hover:bg-emerald-500" style={{ height: `${Math.min(100, oldResult.totalTax / oldResult.totalIncome * 100 * 5)}%` }}></div>
                                          <div className="w-3 h-3 bg-emerald-400 rounded-full"></div>
                                       </div>

                                       <div className="absolute left-0 right-0 top-1/4 border-t border-slate-50 opacity-50"></div>
                                       <div className="absolute left-0 right-0 top-2/4 border-t border-slate-50 opacity-50"></div>
                                       <div className="absolute left-0 right-0 top-3/4 border-t border-slate-50 opacity-50"></div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-y-4 text-xs font-bold text-slate-500 pl-4">
                                       <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 bg-blue-100 rounded-sm"></div> Total income
                                       </div>
                                       <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 bg-blue-400 rounded-sm"></div> Taxable income
                                       </div>
                                       <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 bg-blue-900 rounded-sm"></div> Deduction
                                       </div>
                                       <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 bg-emerald-400 rounded-sm"></div> Tax payable
                                       </div>
                                    </div>
                                 </div>

                                 {/* Detailed Cards Section */}
                                 <div className="lg:col-span-7 space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                       {/* Total Income Card */}
                                       <div className="bg-slate-50/50 rounded-xl p-8 border border-slate-100 flex flex-col items-center justify-center text-center space-y-3">
                                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total income</p>
                                          <p className="text-4xl font-black text-slate-800">₹ {(calcSummaryRegime === 'NEW' ? newResult.totalIncome : oldResult.totalIncome).toLocaleString()}</p>
                                       </div>

                                       {/* Taxable Income Card */}
                                       <div className="bg-slate-50/50 rounded-xl p-8 border border-slate-100 flex flex-col items-center justify-center text-center space-y-3">
                                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Taxable income</p>
                                          <p className="text-4xl font-black text-slate-800">₹ {(calcSummaryRegime === 'NEW' ? newResult.taxableIncome : oldResult.taxableIncome).toLocaleString()}</p>
                                       </div>

                                       {/* Exemptions Breakdown Card */}
                                       <div className="bg-slate-50/50 rounded-xl p-8 border border-slate-100 space-y-6">
                                          <div className="text-center">
                                             <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Exemption and deduction</p>
                                             <p className="text-4xl font-black text-slate-800">₹ {(calcSummaryRegime === 'NEW' ? (newResult.exemptAllowances + newResult.standardDeduction) : (oldResult.exemptAllowances + oldResult.standardDeduction + oldResult.chapterVIA)).toLocaleString()}</p>
                                          </div>
                                          <div className="pt-6 border-t border-slate-200/60 space-y-4">
                                             <div className="flex justify-between text-sm font-bold text-slate-500">
                                                <span>Exempt Allowances</span>
                                                <span className="text-slate-800">₹ {(calcSummaryRegime === 'NEW' ? newResult.exemptAllowances : oldResult.exemptAllowances).toLocaleString()}</span>
                                             </div>
                                             <div className="flex justify-between text-sm font-bold text-slate-500">
                                                <span>Standard Deductions</span>
                                                <span className="text-slate-800">₹ {(calcSummaryRegime === 'NEW' ? newResult.standardDeduction : oldResult.standardDeduction).toLocaleString()}</span>
                                             </div>
                                             <div className="flex justify-between text-sm font-bold text-slate-500">
                                                <span>Chapter VI A Deductions</span>
                                                <span className="text-slate-800">₹ {(calcSummaryRegime === 'NEW' ? 0 : oldResult.chapterVIA).toLocaleString()}</span>
                                             </div>
                                          </div>
                                       </div>

                                       {/* Tax Payable Breakdown Card */}
                                       <div className="bg-slate-50/50 rounded-xl p-8 border border-slate-100 space-y-6">
                                          <div className="text-center">
                                             <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Tax payable</p>
                                             <p className="text-4xl font-black text-slate-800">₹ {(calcSummaryRegime === 'NEW' ? newResult.totalTax : oldResult.totalTax).toLocaleString()}</p>
                                          </div>
                                          <div className="pt-6 border-t border-slate-200/60 space-y-4">
                                             <div className="flex justify-between text-sm font-bold text-slate-500">
                                                <span>Income tax</span>
                                                <span className="text-slate-800">₹ {(calcSummaryRegime === 'NEW' ? newResult.incomeTax : oldResult.incomeTax).toLocaleString()}</span>
                                             </div>
                                             <div className="flex justify-between text-sm font-bold text-slate-500">
                                                <span>Surcharge</span>
                                                <span className="text-slate-800">₹ 0</span>
                                             </div>
                                             <div className="flex justify-between text-sm font-bold text-slate-500">
                                                <span>Health and education cess</span>
                                                <span className="text-slate-800">₹ {(calcSummaryRegime === 'NEW' ? newResult.cess : oldResult.cess).toLocaleString()}</span>
                                             </div>
                                          </div>
                                       </div>
                                    </div>
                                 </div>
                              </div>
                           </div>
                        )}
                     </div>
                  </div>

               </div>
            </div>
         </div>
            </div>
         </div>
      );
   };

   const renderPlanning = () => {
      return (
         <div className="space-y-6 animate-fade-in-up">
             {/* Planning Header */}
             <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                <div className="flex items-center gap-4">
                   <button
                      onClick={() => {
                         setView('DASHBOARD');
                         setSelectedHistoryYear(null);
                         setShowPastDeclarations(false);
                      }}
                      className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors"
                   >
                      <ArrowLeft size={20} />
                   </button>
                   <div>
                      <div className="flex items-center gap-3">
                         <h1 className="text-2xl font-bold text-slate-800">
                            {selectedHistoryYear ? `Declaration Details - ${selectedHistoryYear.year}` : 'Tax Planning'}
                         </h1>
                         <div className={`px-3 py-1 rounded-lg text-[10px] uppercase font-bold shadow-sm border flex items-center gap-2 ${planningRegime === 'OLD' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${planningRegime === 'OLD' ? 'bg-blue-500' : 'bg-emerald-500'}`} />
                            {planningRegime === 'OLD' ? 'OLD REGIME' : 'NEW REGIME'}
                         </div>
                         {!isEditMode && (
                            <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                               (selectedHistoryYear?.status === 'Approved' || (declarationStatus === 'SUBMITTED' && !selectedHistoryYear))
                                  ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                                  : 'bg-amber-50 text-amber-600 border-amber-100'
                            }`}>
                               {selectedHistoryYear ? selectedHistoryYear.status : (declarationStatus === 'SUBMITTED' ? 'Submitted' : 'Submitted')}
                            </span>
                         )}
                      </div>
                      <p className="text-sm text-slate-500 font-medium">
                         {selectedHistoryYear ? '' : 'Select your regime and declare investments'}
                      </p>
                   </div>
                </div>

                <div className="flex items-center gap-3">
                   {isReadOnly ? (
                      /* View Mode: Show Edit Button */
                      !isDeadlinePassed && (!selectedHistoryYear || (selectedHistoryYear?.year === 'FY 2025-26' && !selectedHistoryYear?.hideEdit)) && (
                         <button
                            onClick={() => {
                               setIsEditMode(true);
                               if (declarationStatus === 'SUBMITTED' && !selectedHistoryYear) {
                                  setDeclarationStatus('DRAFT');
                               }
                               setSelectedHistoryYear(null);
                            }}
                            className="px-4 py-2 bg-blue-50 border border-blue-200 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 group"
                            title="Edit Declaration"
                         >
                            <Edit2 size={14} className="group-hover:scale-110 transition-transform" /> Edit Declaration
                         </button>
                      )
                   ) : (
                      /* Edit Mode: Show Cancel, Save as Draft, and Submit Buttons */
                      <div className="flex items-center gap-2">
                         <button
                            onClick={() => {
                               setView('DASHBOARD');
                               setSelectedHistoryYear(null);
                               setShowPastDeclarations(false);
                               setIsEditMode(false);
                            }}
                            className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg text-xs font-bold transition-all"
                         >
                            Cancel
                         </button>
                         <button
                            onClick={onSaveAsDraftClick}
                            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                         >
                            Save as Draft
                         </button>
                         <button
                            onClick={onSubmitClick}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all shadow-sm shadow-blue-500/10"
                         >
                            Submit
                         </button>
                      </div>
                   )}
                </div>
             </div>
             
            {/* Sticky Calculation Bar */}
            <div className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg rounded-xl p-4 mb-6 flex flex-col md:flex-row justify-between items-center gap-4 animate-in slide-in-from-top-4">
               <div className="flex items-center gap-6 divide-x divide-slate-200">
                  <div>
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Declared Amount</p>
                     <p className="text-lg font-bold text-emerald-600">₹ {taxCalc.totalDeductionsOld.toLocaleString()}</p>
                  </div>
                  {taxCalc.totalApprovedAmount > 0 && (
                     <div className="pl-6">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Approved Amount</p>
                        <p className="text-lg font-bold text-blue-600">₹ {taxCalc.totalApprovedAmount.toLocaleString()}</p>
                     </div>
                  )}
               </div>

               <div className="flex items-center gap-4">
                  <button 
                     onClick={() => {
                        setPreviousView(view);
                        setCalcSalary(ANNUAL_GROSS_SALARY);
                        setView('CALCULATOR');
                        setCalcStep('INCOME');
                     }}
                     className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold shadow-sm hover:bg-blue-700 transition-all flex items-center gap-2"
                  >
                      <Calculator size={14} />
                      Tax Simulator
                  </button>
               </div>
            </div>

            <input type="file" multiple ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
            {/* Sections Rendering */}
            {planningRegime === 'NEW' && (
               <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex items-start gap-3">
                  <Info size={20} className="text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-blue-800">
                     <strong>New Regime Selected:</strong> Most deductions like 80C, 80D, HRA, and Home Loan interest are not applicable. Standard Deduction of ₹75,000 is automatically applied. You may still declare specific investments under 'Others' if eligible (e.g. Employer NPS).
                  </p>
               </div>
            )}

            {planningRegime === 'OLD' && (
               <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in-up">
                  <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center group">
                     <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">House Rent Allowance (HRA) / Section 80GG</h3>
                     {!isReadOnly && (
                        <button 
                           onClick={() => setShowHraFields(!showHraFields)}
                           className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors shadow-sm"
                        >
                           <Plus size={16} className={`transition-transform duration-300 ${showHraFields ? 'rotate-45' : ''}`} />
                        </button>
                     )}
                  </div>
                  {(showHraFields || rentedHouses.length > 0) && (
                     <div className="p-6">
                     <div className="flex gap-8">
                        <div className="flex flex-col gap-1">
                           <label className="flex items-center gap-3 cursor-pointer group">
                              <input 
                                 type="radio" 
                                 name="hraType" 
                                 value="HRA"
                                 checked={hraType === 'HRA'}
                                 onChange={(e) => setHraType('HRA')}
                                 className="w-4 h-4 text-blue-600 border-slate-300 focus:ring-blue-500"
                              />
                              <span className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors">House Rent Allowance (HRA)</span>
                           </label>
                           {hraType === 'HRA' && (
                              <p className="text-[10px] text-slate-400 font-bold ml-7">Section 10(13A)</p>
                           )}
                        </div>
                        <label className="flex items-center gap-3 cursor-pointer group">
                           <input 
                              type="radio" 
                              name="hraType" 
                              value="80GG"
                              checked={hraType === '80GG'}
                              onChange={(e) => setHraType('80GG')}
                              className="w-4 h-4 text-blue-600 border-slate-300 focus:ring-blue-500"
                           />
                           <span className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors">Section 80GG</span>
                        </label>
                     </div>

                     {/* House Rent Details Form */}
                     {(hraType === 'HRA' || hraType === '80GG') && (
                        <div className="mt-8 pt-8 border-t border-slate-100 space-y-8 animate-in slide-in-from-top-4 duration-300">
                           <h4 className="text-sm font-bold text-slate-800">House Rent Details</h4>
                           
                           {rentedHouses.map((house, index) => (
                              <div key={index} className="relative group/house space-y-6 pb-8 border-b border-slate-100 last:border-0 last:pb-0">
                                 {/* Delete Button */}
                                 <button 
                                    onClick={() => onRemoveHouse(index)}
                                    className="absolute -top-2 -right-2 p-2 bg-white border border-rose-100 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-full shadow-sm transition-all z-10 flex items-center justify-center"
                                    title="Remove House"
                                 >
                                    <Trash2 size={16} />
                                 </button>

                                 <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                    {/* Rental Period */}
                                    <div className="md:col-span-6">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Rental Period</label>
                                       <div className="flex items-center gap-3">
                                          <div className="relative flex-1">
                                             <input 
                                                type="date" 
                                                value={house.fromDate}
                                                onChange={(e) => onHouseDetailChange(index, 'fromDate', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-blue-500 transition-all"
                                             />
                                          </div>
                                          <span className="text-slate-400 text-xs font-medium">To</span>
                                          <div className="relative flex-1">
                                             <input 
                                                type="date" 
                                                value={house.toDate}
                                                onChange={(e) => onHouseDetailChange(index, 'toDate', e.target.value)}
                                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-blue-500 transition-all"
                                             />
                                          </div>
                                       </div>
                                    </div>

                                    {/* Amount / Month */}
                                    <div className="md:col-span-3">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Amount / Month</label>
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">₹</span>
                                          <input 
                                             type="text" 
                                             value={house.monthlyRent}
                                             onChange={(e) => onHouseDetailChange(index, 'monthlyRent', e.target.value.replace(/[^0-9]/g, ''))}
                                             className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 font-bold focus:outline-none focus:border-blue-500 transition-all text-right"
                                          />
                                       </div>
                                    </div>
                                 </div>

                                 {/* Rented House Address & City */}
                                 <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                    <div className="md:col-span-6">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Rented House Address</label>
                                       <textarea 
                                          value={house.address}
                                          onChange={(e) => onHouseDetailChange(index, 'address', e.target.value)}
                                          rows={2}
                                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-blue-500 transition-all resize-none"
                                          placeholder="Enter full address"
                                       />
                                    </div>

                                    {/* City */}
                                    <div className="md:col-span-4">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">City</label>
                                       <div className="relative">
                                          <select 
                                             value={house.city}
                                             onChange={(e) => onHouseDetailChange(index, 'city', e.target.value)}
                                             className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 appearance-none focus:outline-none focus:border-blue-500 transition-all"
                                          >
                                             <option value="">Select City</option>
                                             {INDIAN_CITIES.map(city => (
                                                <option key={city} value={city}>{city}</option>
                                             ))}
                                          </select>
                                          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                                       </div>
                                    </div>
                                 </div>

                                 <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                    {/* Landlord Name */}
                                    <div className="md:col-span-4">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                                          Landlord Name {isLandlordMandatory && <span className="text-rose-500 ml-0.5">*</span>}
                                       </label>
                                       <input 
                                          type="text" 
                                          value={house.landlordName}
                                          onChange={(e) => onHouseDetailChange(index, 'landlordName', e.target.value)}
                                          className={`w-full px-4 py-2.5 bg-slate-50 border ${isLandlordMandatory && !house.landlordName ? 'border-rose-200 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'} rounded-lg text-sm text-slate-700 focus:outline-none transition-all`}
                                          placeholder="Enter landlord's name"
                                          required={isLandlordMandatory}
                                       />
                                    </div>

                                    {/* Landlord's PAN */}
                                    <div className="md:col-span-3">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                                          Landlord's PAN {isLandlordMandatory && <span className="text-rose-500 ml-0.5">*</span>}
                                       </label>
                                       <input 
                                          type="text" 
                                          value={house.landlordPan}
                                          onChange={(e) => onHouseDetailChange(index, 'landlordPan', e.target.value.toUpperCase())}
                                          maxLength={10}
                                          className={`w-full px-4 py-2.5 bg-slate-50 border ${isLandlordMandatory && !house.landlordPan ? 'border-rose-200 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'} rounded-lg text-sm text-slate-700 focus:outline-none transition-all uppercase`}
                                          placeholder="Enter landlord's PAN"
                                          required={isLandlordMandatory}
                                       />
                                    </div>
                                 </div>

                                 {isLandlordMandatory && (
                                    <p className="text-[10px] text-rose-500 font-medium animate-in fade-in slide-in-from-left-2">
                                       * Total annual rent exceeds ₹1,00,000. Landlord details are mandatory for tax compliance.
                                    </p>
                                 )}


                              </div>
                           ))}

                           {/* Add Rented House Button */}
                           <button 
                              onClick={onAddHouse}
                              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm font-bold transition-all mt-4 group"
                           >
                              <Plus size={16} className="transition-transform group-hover:rotate-90" /> Add Rented House
                           </button>
                        </div>
                     )}
                     </div>
                  )}
               </div>
            )}

            {/* Section 80C */}
            {planningRegime === 'OLD' && (
               <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  {/* Section Header */}
                  <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center group">
                     <div>
                        <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">SECTION 80C</h3>
                        <p className="text-[10px] text-slate-400 font-bold mt-0.5">Declare investments such as LIC premium, mutual funds and PPF under this section. The maximum tax saving limit is ₹ 1,50,000.</p>
                     </div>
                     
                     <div className="flex items-center gap-8">
                        <div className="flex items-center gap-6">
                           <div className="text-right">
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Declared Amount</p>
                              <p className="text-sm font-bold text-slate-700">₹ {declarations.filter(d => d.section === '80C').reduce((sum, d) => sum + (d.amount || 0), 0).toLocaleString()}</p>
                            </div>
                            <div className="text-right">
                               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Approved Amount</p>
                               <p className="text-sm font-bold text-emerald-600">₹ {declarations.filter(d => d.section === '80C').reduce((sum, d) => sum + (d.approvedAmount || 0), 0).toLocaleString()}</p>
                           </div>
                           <div className="text-right pr-6 border-r border-slate-200">
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Maximum Limit</p>
                              <p className="text-sm font-bold text-blue-600">₹ 1,50,000</p>
                           </div>
                        </div>

                        {!isReadOnly && (
                           <button 
                              onClick={() => addNewRow('80C')}
                              className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
                           >
                              <Plus size={16} />
                           </button>
                        )}
                     </div>
                  </div>

                  {declarations.filter(d => d.section === '80C').reduce((sum, d) => sum + (d.amount || 0), 0) > 150000 && (
                     <div className="bg-rose-50 px-6 py-2 border-b border-rose-100">
                        <p className="text-[10px] text-rose-600 font-bold uppercase tracking-wide">
                           ⚠️ Maximum tax saving limit for this section is ₹ 1,50,000. Any additional investment will not provide further tax benefit.
                        </p>
                     </div>
                  )}

                  {/* Section Rows */}
                  <div className="divide-y divide-slate-100">
                     {declarations.filter(d => d.section === '80C').map((row) => (
                        <div key={row.id} className="p-6 space-y-4 animate-in slide-in-from-left-2">
                           <div className="flex flex-col md:flex-row gap-6 items-start">
                              <div className="flex-1">
                                 <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Investment Type</label>
                                 <select
                                    value={row.title}
                                    disabled={isReadOnly || isRowLocked(row)}
                                    onChange={(e) => setDeclarations(declarations.map(d => d.id === row.id ? { ...d, title: e.target.value } : d))}
                                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:bg-white focus:border-blue-500 transition-all disabled:opacity-70 appearance-none bg-[url('data:image/svg%2Bxml%3Bcharset%3DUS-ASCII,%3Csvg%2520xmlns%3D%2522http%3A%252F%252Fwww.w3.org%252F2000%252Fsvg%2522%2520width%3D%2522292.4%2522%2520height%3D%2522292.4%2522%3E%253Cpath%2520fill%3D%2522%252364748b%2522%2520d%3D%2522M287%252069.4a17.6%252017.6%25200%25200%25200-13-5.4H18.4c-5%25200-93%25201.8-12.9%25205.4A17.6%252017.6%25200%25200%25200%25200%252082.2c0%25205%25201.8%25209.3%25205.4%252012.9l128%2520127.9c3.6%25203.6%25207.8%25205.4%252012.8%25205.4s9.2-1.8%252012.8-5.4L287%252095c3.5-3.5%25205.4-7.8%25205.4-12.8%25200-5-1.9-9.2-5.5-12.8z%2522%252F%3E%253C%252Fsvg%3E')] bg-[length:12px_12px] bg-[right_1rem_center] bg-no-repeat"
                                 >
                                    <option value="">Select Investment Type</option>
                                    {SECTION_80C_OPTIONS.map(opt => (
                                       <option key={opt} value={opt}>{opt}</option>
                                    ))}
                                 </select>
                              </div>

                              <div className="w-full md:w-48">
                                 <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Amount</label>
                                 <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                                    <input
                                       type="number"
                                       placeholder="0"
                                       value={row.amount || ''}
                                       disabled={isReadOnly || isRowLocked(row)}
                                       onChange={(e) => handleAmountChange(row.id, e.target.value)}
                                       className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition-all text-right disabled:opacity-70"
                                    />
                                 </div>
                              </div>

                              <div className="flex-1 min-w-[200px]">
                                 <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Proofs</label>
                                 <div className="flex flex-wrap gap-2 items-center min-h-[42px] px-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
                                    {row.files.length > 0 ? (
                                       <div className="flex flex-wrap gap-2">
                                          {row.files.map((file, fIdx) => (
                                             <div key={fIdx} className="bg-white border border-slate-100 px-2 py-1 rounded-md flex items-center gap-1.5 shadow-sm">
                                                <Paperclip size={10} className="text-blue-500" />
                                                <span className="text-[10px] font-medium text-slate-600 truncate max-w-[80px]">{file}</span>
                                                {!(isReadOnly || isRowLocked(row)) && (
                                                   <button onClick={() => deleteFile(row.id, file)} className="text-slate-300 hover:text-rose-500">
                                                      <X size={10} />
                                                   </button>
                                                )}
                                             </div>
                                          ))}
                                          {!(isReadOnly || isRowLocked(row)) && (
                                             <button
                                                onClick={() => { setActiveUploadId(row.id); fileInputRef.current?.click(); }}
                                                className="w-7 h-7 bg-blue-50 text-blue-600 rounded-md flex items-center justify-center hover:bg-blue-100 transition-colors"
                                                title="Add Proof"
                                             >
                                                <Plus size={14} />
                                             </button>
                                          )}
                                       </div>
                                    ) : (
                                       !(isReadOnly || isRowLocked(row)) && (
                                          <button
                                             onClick={() => { setActiveUploadId(row.id); fileInputRef.current?.click(); }}
                                             className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5"
                                          >
                                             <Upload size={12} /> Upload Proof
                                          </button>
                                       )
                                    )}
                                 </div>
                              </div>

                              <div className="pt-7">
                                 {!(isReadOnly || isRowLocked(row)) && (
                                    <button onClick={() => handleDeleteRow(row.id)} className="p-2.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                                       <Trash2 size={18} />
                                    </button>
                                 )}
                              </div>
                           </div>
                        </div>
                     ))}
                     
                     {declarations.filter(d => d.section === '80C').length === 0 && (
                        <div className="p-12 text-center">
                           <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                              <Plus size={20} className="text-slate-300" />
                           </div>
                           <p className="text-xs text-slate-400 font-medium tracking-tight">No 80C investments declared yet. Click '+' to add one.</p>
                        </div>
                     )}
                  </div>
               </div>
            )}

            {/* Section 80D */}
            {planningRegime === 'OLD' && (
               <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  {/* Section Header */}
                  <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center group">
                     <div>
                        <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">SECTION 80D</h3>
                        <p className="text-[10px] text-slate-400 font-bold mt-0.5">Declare the mediclaim insurance policies for yourself, spouse, children and parents. The maximum tax saving limit is up to ₹ 1,00,000.</p>
                     </div>
                     
                     <div className="flex items-center gap-8">
                        <div className="flex items-center gap-6">
                           <div className="text-right">
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Declared Amount</p>
                              <p className="text-sm font-bold text-slate-700">₹ {declarations.filter(d => d.section === '80D').reduce((sum, d) => sum + (d.amount || 0), 0).toLocaleString()}</p>
                           </div>
                           <div className="text-right">
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Approved Amount</p>
                              <p className="text-sm font-bold text-emerald-600">₹ {declarations.filter(d => d.section === '80D').reduce((sum, d) => sum + (d.approvedAmount || 0), 0).toLocaleString()}</p>
                           </div>
                           <div className="text-right pr-6 border-r border-slate-200">
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Maximum Limit</p>
                              <p className="text-sm font-bold text-blue-600">₹ 1,00,000</p>
                           </div>
                        </div>

                        {!isReadOnly && (
                           <button 
                              onClick={() => addNewRow('80D')}
                              className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
                           >
                              <Plus size={16} />
                           </button>
                        )}
                     </div>
                  </div>

                  {declarations.filter(d => d.section === '80D').reduce((sum, d) => sum + (d.amount || 0), 0) > 100000 && (
                     <div className="bg-rose-50 px-6 py-2 border-b border-rose-100">
                        <p className="text-[10px] text-rose-600 font-bold uppercase tracking-wide">
                           ⚠️ Maximum tax saving limit for this section is ₹ 1,00,000. Any additional investment will not provide further tax benefit.
                        </p>
                     </div>
                  )}

                  {/* Section Rows */}
                  <div className="divide-y divide-slate-100">
                     {declarations.filter(d => d.section === '80D').map((row) => (
                        <div key={row.id} className="p-6 space-y-4 animate-in slide-in-from-left-2">
                           <div className="flex flex-col md:flex-row gap-6 items-start">
                              <div className="flex-1">
                                 <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Investment Type</label>
                                 <select
                                    value={row.title}
                                    disabled={isReadOnly || isRowLocked(row)}
                                    onChange={(e) => setDeclarations(declarations.map(d => d.id === row.id ? { ...d, title: e.target.value } : d))}
                                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:bg-white focus:border-blue-500 transition-all disabled:opacity-70 appearance-none bg-[url('data:image/svg%2Bxml%3Bcharset%3DUS-ASCII,%3Csvg%2520xmlns%3D%2522http%3A%252F%252Fwww.w3.org%252F2000%252Fsvg%2522%2520width%3D%2522292.4%2522%2520height%3D%2522292.4%2522%3E%253Cpath%2520fill%3D%2522%252364748b%2522%2520d%3D%2522M287%252069.4a17.6%252017.6%25200%25200%25200-13-5.4H18.4c-5%25200-93%25201.8-12.9%25205.4A17.6%252017.6%25200%25200%25200%25200%252082.2c0%25205%25201.8%25209.3%25205.4%252012.9l128%2520127.9c3.6%25203.6%25207.8%25205.4%252012.8%25205.4s9.2-1.8%252012.8-5.4L287%252095c3.5-3.5%25205.4-7.8%25205.4-12.8%25200-5-1.9-9.2-5.5-12.8z%2522%252F%3E%253C%252Fsvg%3E')] bg-[length:12px_12px] bg-[right_1rem_center] bg-no-repeat"
                                 >
                                    <option value="">Select Investment Type</option>
                                    {SECTION_80D_OPTIONS.map(opt => (
                                       <option key={opt} value={opt}>{opt}</option>
                                    ))}
                                 </select>
                              </div>

                              <div className="w-full md:w-48">
                                 <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Amount</label>
                                 <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                                    <input
                                       type="number"
                                       placeholder="0"
                                       value={row.amount || ''}
                                       disabled={isReadOnly || isRowLocked(row)}
                                       onChange={(e) => handleAmountChange(row.id, e.target.value)}
                                       className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition-all text-right disabled:opacity-70"
                                    />
                                 </div>
                              </div>

                              <div className="flex-1 min-w-[200px]">
                                 <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Proofs</label>
                                 <div className="flex flex-wrap gap-2 items-center min-h-[42px] px-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
                                    {row.files.length > 0 ? (
                                       <div className="flex flex-wrap gap-2">
                                          {row.files.map((file, fIdx) => (
                                             <div key={fIdx} className="bg-white border border-slate-100 px-2 py-1 rounded-md flex items-center gap-1.5 shadow-sm">
                                                <Paperclip size={10} className="text-blue-500" />
                                                <span className="text-[10px] font-medium text-slate-600 truncate max-w-[80px]">{file}</span>
                                                {!(isReadOnly || isRowLocked(row)) && (
                                                   <button onClick={() => deleteFile(row.id, file)} className="text-slate-300 hover:text-rose-500">
                                                      <X size={10} />
                                                   </button>
                                                )}
                                             </div>
                                          ))}
                                          {!(isReadOnly || isRowLocked(row)) && (
                                             <button
                                                onClick={() => { setActiveUploadId(row.id); fileInputRef.current?.click(); }}
                                                className="w-7 h-7 bg-blue-50 text-blue-600 rounded-md flex items-center justify-center hover:bg-blue-100 transition-colors"
                                                title="Add Proof"
                                             >
                                                <Plus size={14} />
                                             </button>
                                          )}
                                       </div>
                                    ) : (
                                       !(isReadOnly || isRowLocked(row)) && (
                                          <button
                                             onClick={() => { setActiveUploadId(row.id); fileInputRef.current?.click(); }}
                                             className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5"
                                          >
                                             <Upload size={12} /> Upload Proof
                                          </button>
                                       )
                                    )}
                                 </div>
                              </div>

                              <div className="pt-7">
                                 {!(isReadOnly || isRowLocked(row)) && (
                                    <button onClick={() => handleDeleteRow(row.id)} className="p-2.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                                       <Trash2 size={18} />
                                    </button>
                                 )}
                              </div>
                           </div>
                        </div>
                     ))}
                     
                     {declarations.filter(d => d.section === '80D').length === 0 && (
                        <div className="p-12 text-center">
                           <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                              <Plus size={20} className="text-slate-300" />
                           </div>
                           <p className="text-xs text-slate-400 font-medium tracking-tight">No 80D investments declared yet. Click '+' to add one.</p>
                        </div>
                     )}
                  </div>
               </div>
            )}

            {/* Other Investments & Exemptions */}
            {planningRegime === 'OLD' && (
               <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  {/* Section Header */}
                  <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center group">
                     <div>
                        <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">OTHER INVESTMENTS & EXEMPTIONS</h3>
                        <p className="text-[10px] text-slate-400 font-bold mt-0.5">Declare other investments & exemptions such as Section 80U, 80EEA, and LTA.</p>
                     </div>
                     
                     <div className="flex items-center gap-8">
                        <div className="text-right pr-6 border-r border-slate-200">
                           <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Declared Amount</p>
                           <p className="text-sm font-bold text-slate-700">₹ {declarations.filter(d => d.section === 'OTHERS').reduce((sum, d) => sum + (d.amount || 0), 0).toLocaleString()}</p>
                        </div>
                        <div className="text-right pr-6 border-r border-slate-200">
                           <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Approved Amount</p>
                           <p className="text-sm font-bold text-emerald-600">₹ {declarations.filter(d => d.section === 'OTHERS').reduce((sum, d) => sum + (d.approvedAmount || 0), 0).toLocaleString()}</p>
                        </div>

                        {!isReadOnly && (
                           <button 
                              onClick={() => addNewRow('OTHERS')}
                              className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
                           >
                              <Plus size={16} />
                           </button>
                        )}
                     </div>
                  </div>

                  {/* Section Rows */}
                  <div className="divide-y divide-slate-100">
                     {declarations.filter(d => d.section === 'OTHERS').map((row) => (
                        <div key={row.id} className="p-6 space-y-4 animate-in slide-in-from-left-2">
                           <div className="flex flex-col md:flex-row gap-6 items-start">
                              <div className="flex-1">
                                 <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Investment Type</label>
                                 <select
                                    value={row.title}
                                    disabled={isReadOnly || isRowLocked(row)}
                                    onChange={(e) => setDeclarations(declarations.map(d => d.id === row.id ? { ...d, title: e.target.value } : d))}
                                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:bg-white focus:border-blue-500 transition-all disabled:opacity-70 appearance-none bg-[url('data:image/svg%2Bxml%3Bcharset%3DUS-ASCII,%3Csvg%2520xmlns%3D%2522http%3A%252F%252Fwww.w3.org%252F2000%252Fsvg%2522%2520width%3D%2522292.4%2522%2520height%3D%2522292.4%2522%3E%253Cpath%2520fill%3D%2522%252364748b%2522%2520d%3D%2522M287%252069.4a17.6%252017.6%25200%25200%25200-13-5.4H18.4c-5%25200-93%25201.8-12.9%25205.4A17.6%252017.6%25200%25200%25200%25200%252082.2c0%25205%25201.8%25209.3%25205.4%252012.9l128%2520127.9c3.6%25203.6%25207.8%25205.4%252012.8%25205.4s9.2-1.8%252012.8-5.4L287%252095c3.5-3.5%25205.4-7.8%25205.4-12.8%25200-5-1.9-9.2-5.5-12.8z%2522%252F%3E%253C%252Fsvg%3E')] bg-[length:12px_12px] bg-[right_1rem_center] bg-no-repeat"
                                 >
                                    <option value="">Select Investment Type</option>
                                    {SECTION_OTHERS_OPTIONS.map(opt => (
                                       <option key={opt} value={opt}>{opt}</option>
                                    ))}
                                 </select>
                              </div>

                              <div className="w-full md:w-48">
                                 <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Amount</label>
                                 <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                                    <input
                                       type="number"
                                       placeholder="0"
                                       value={row.amount || ''}
                                       disabled={isReadOnly || isRowLocked(row)}
                                       onChange={(e) => handleAmountChange(row.id, e.target.value)}
                                       className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition-all text-right disabled:opacity-70"
                                    />
                                 </div>
                              </div>

                              <div className="flex-1 min-w-[200px]">
                                 <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Proofs</label>
                                 <div className="flex flex-wrap gap-2 items-center min-h-[42px] px-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
                                    {row.files.length > 0 ? (
                                       <div className="flex flex-wrap gap-2">
                                          {row.files.map((file, fIdx) => (
                                             <div key={fIdx} className="bg-white border border-slate-100 px-2 py-1 rounded-md flex items-center gap-1.5 shadow-sm">
                                                <Paperclip size={10} className="text-blue-500" />
                                                <span className="text-[10px] font-medium text-slate-600 truncate max-w-[80px]">{file}</span>
                                                {!(isReadOnly || isRowLocked(row)) && (
                                                   <button onClick={() => deleteFile(row.id, file)} className="text-slate-300 hover:text-rose-500">
                                                      <X size={10} />
                                                   </button>
                                                )}
                                             </div>
                                          ))}
                                          {!(isReadOnly || isRowLocked(row)) && (
                                             <button
                                                onClick={() => { setActiveUploadId(row.id); fileInputRef.current?.click(); }}
                                                className="w-7 h-7 bg-blue-50 text-blue-600 rounded-md flex items-center justify-center hover:bg-blue-100 transition-colors"
                                                title="Add Proof"
                                             >
                                                <Plus size={14} />
                                             </button>
                                          )}
                                       </div>
                                    ) : (
                                       !(isReadOnly || isRowLocked(row)) && (
                                          <button
                                             onClick={() => { setActiveUploadId(row.id); fileInputRef.current?.click(); }}
                                             className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5"
                                          >
                                             <Upload size={12} /> Upload Proof
                                          </button>
                                       )
                                    )}
                                 </div>
                              </div>

                              <div className="pt-7">
                                 {!(isReadOnly || isRowLocked(row)) && (
                                    <button onClick={() => handleDeleteRow(row.id)} className="p-2.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                                       <Trash2 size={18} />
                                    </button>
                                 )}
                              </div>
                           </div>
                        </div>
                     ))}
                     
                     {declarations.filter(d => d.section === 'OTHERS').length === 0 && (
                        <div className="p-12 text-center">
                           <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                              <Plus size={20} className="text-slate-300" />
                           </div>
                           <p className="text-xs text-slate-400 font-medium tracking-tight">No other investments declared yet. Click '+' to add one.</p>
                        </div>
                     )}
                  </div>
               </div>
            )}



            {sections.map((section) => {
               // Skip incompatible sections if New Regime is selected OR if Old Regime and Editing (as requested)
               if (planningRegime === 'NEW' && !section.availableInNew) return null;
               if (planningRegime === 'OLD' && ['HRA', '80C', '80D', 'OTHERS', '80CCD', '80E', '80G', '80DDB'].includes(section.code)) return null;




               if (section.code === 'HRA') {
                  return (
                     <div key={section.code} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                           <div>
                              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">{section.name}</h3>
                              <p className="text-[10px] text-slate-400 font-bold mt-0.5">{section.description}</p>
                           </div>

                           <div className="flex items-center gap-4">
                              {hraEnabled && (
                                 <button
                                    onClick={() => !isReadOnly && setIsHraSaved(!isHraSaved)}
                                    disabled={isReadOnly}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${isHraSaved ? 'bg-slate-200 text-slate-600 hover:bg-blue-100 hover:text-blue-600' : 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'} ${isReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    title={isHraSaved ? "Edit Details" : "Save Details"}
                                 >
                                    {isHraSaved ? <Edit2 size={14} /> : <Check size={16} />}
                                 </button>
                              )}

                              {/* Toggle Switch */}
                              <div className="flex items-center gap-3">
                                 <span className={`text-xs font-bold ${hraEnabled ? 'text-blue-600' : 'text-slate-400'}`}>{hraEnabled ? 'Yes' : 'No'}</span>
                                 <button
                                    onClick={() => {
                                       if (!isHraSaved && !isReadOnly) {
                                          setHraEnabled(!hraEnabled);
                                          if (hraEnabled) setIsHraSaved(false);
                                       }
                                    }}
                                    disabled={isHraSaved || isReadOnly}
                                    className={`w-12 h-6 rounded-full p-1 transition-all duration-300 flex items-center ${hraEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'} ${(isHraSaved || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                 >
                                    <div className="w-4 h-4 rounded-full bg-white shadow-sm"></div>
                                 </button>
                              </div>
                           </div>
                        </div>

                        {hraEnabled && (
                           <div className="p-6 space-y-6">
                              {rentedHouses.map((house, index) => (
                                 <div key={house.id} className={`relative animate-fade-in-up ${isHraSaved ? 'opacity-70' : ''}`}>
                                    {index > 0 && !isHraSaved && !isReadOnly && <div className="absolute top-0 right-0"><button onClick={() => removeHouse(house.id)} className="text-red-500"><X size={16} /></button></div>}
                                    <h4 className="text-sm font-bold text-slate-800 mb-4">House Rent Details {rentedHouses.length > 1 ? `#${index + 1}` : ''}</h4>

                                    <div className="grid grid-cols-12 gap-6">
                                       {/* Row 1 */}
                                       <div className="col-span-6">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Rental Period</label>
                                          <div className="flex items-center gap-2">
                                             <input
                                                type="date"
                                                value={house.from}
                                                disabled={isHraSaved || isReadOnly}
                                                onChange={(e) => updateHouse(house.id, 'from', e.target.value)}
                                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                             />
                                             <span className="text-slate-400 text-xs">To</span>
                                             <input
                                                type="date"
                                                value={house.to}
                                                disabled={isHraSaved || isReadOnly}
                                                onChange={(e) => updateHouse(house.id, 'to', e.target.value)}
                                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                             />
                                          </div>
                                       </div>
                                       <div className="col-span-6 md:col-span-4 md:col-start-9">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Amount / Month</label>
                                          <div className="relative">
                                             <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={house.amount}
                                                disabled={isHraSaved || isReadOnly}
                                                onChange={(e) => updateHouse(house.id, 'amount', Number(e.target.value))}
                                                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                             />
                                          </div>
                                       </div>

                                       {/* Row 2 */}
                                       <div className="col-span-12">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Address</label>
                                          <input
                                             type="text"
                                             value={house.address}
                                             disabled={isHraSaved || isReadOnly}
                                             onChange={(e) => updateHouse(house.id, 'address', e.target.value)}
                                             className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                          />
                                       </div>

                                       {/* Row 3 */}
                                       <div className="col-span-12">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Landlord Name</label>
                                          <input
                                             type="text"
                                             value={house.landlord}
                                             disabled={isHraSaved || isReadOnly}
                                             onChange={(e) => updateHouse(house.id, 'landlord', e.target.value)}
                                             className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                          />
                                       </div>

                                       {/* Row 4 */}
                                       <div className="col-span-4">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Urbanization Type</label>
                                          <select
                                             value={house.cityType}
                                             disabled={isHraSaved || isReadOnly}
                                             onChange={(e) => updateHouse(house.id, 'cityType', e.target.value)}
                                             className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 bg-white disabled:bg-slate-50"
                                          >
                                             <option>Metro</option>
                                             <option>Non-Metro</option>
                                          </select>
                                       </div>
                                       <div className="col-span-5">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">LANDLORD'S PAN</label>
                                          <input
                                             type="text"
                                             value={house.pan}
                                             disabled={isHraSaved || isReadOnly}
                                             onChange={(e) => updateHouse(house.id, 'pan', e.target.value)}
                                             className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 uppercase disabled:bg-slate-50"
                                          />
                                       </div>
                                    </div>
                                 </div>
                              ))}

                              {!isHraSaved && !isReadOnly && (
                                 <button
                                    onClick={() => setRentedHouses([...rentedHouses, { id: Date.now(), from: '', to: '', amount: 0, address: '', landlord: '', cityType: 'Non-Metro', pan: '' }])}
                                    className="text-blue-600 hover:text-blue-700 text-sm font-bold flex items-center gap-1"
                                 >
                                    <Plus size={16} className="bg-blue-100 rounded-full p-0.5" /> Add Rented House
                                 </button>
                              )}
                           </div>
                        )}
                     </div>
                  );
               } else if (section.code === 'HOME_LOAN') {
                  return (
                     <div key={section.code} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                           <div>
                              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">{section.name}</h3>
                              <p className="text-[10px] text-slate-400 font-bold mt-0.5">{section.description}</p>
                           </div>

                           <div className="flex items-center gap-4">
                              {homeLoanEnabled && (
                                 <button
                                    onClick={() => !isReadOnly && setIsHomeLoanSaved(!isHomeLoanSaved)}
                                    disabled={isReadOnly}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${isHomeLoanSaved ? 'bg-slate-200 text-slate-600 hover:bg-blue-100 hover:text-blue-600' : 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'} ${isReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    title={isHomeLoanSaved ? "Edit Details" : "Save Details"}
                                 >
                                    {isHomeLoanSaved ? <Edit2 size={14} /> : <Check size={16} />}
                                 </button>
                              )}

                              <div className="flex items-center gap-3">
                                 <span className={`text-xs font-bold ${homeLoanEnabled ? 'text-blue-600' : 'text-slate-400'}`}>{homeLoanEnabled ? 'Yes' : 'No'}</span>
                                 <button
                                    onClick={() => {
                                       if (!isHomeLoanSaved && !isReadOnly) {
                                          setHomeLoanEnabled(!homeLoanEnabled);
                                          if (homeLoanEnabled) setIsHomeLoanSaved(false);
                                       }
                                    }}
                                    disabled={isHomeLoanSaved || isReadOnly}
                                    className={`w-12 h-6 rounded-full p-1 transition-all duration-300 flex items-center ${homeLoanEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'} ${(isHomeLoanSaved || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                 >
                                    <div className="w-4 h-4 rounded-full bg-white shadow-sm"></div>
                                 </button>
                              </div>
                           </div>
                        </div>

                        {homeLoanEnabled && (
                           <div className={`p-6 space-y-6 animate-fade-in-up ${isHomeLoanSaved ? 'opacity-70' : ''}`}>
                              <div className="grid grid-cols-12 gap-6">
                                 {/* Loan Sanction Details */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                                       Loan Sanction Date
                                       <div className="group relative">
                                          <Info size={12} className="text-slate-400 cursor-help" />
                                          <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-64 p-2 bg-slate-800 text-white text-[10px] font-normal rounded-lg shadow-xl z-50 normal-case leading-relaxed">
                                             Enter the date when your home loan was officially approved/sanctioned by the lender. This date is mentioned in your loan sanction letter.
                                             <div className="absolute top-full left-2 border-4 border-transparent border-t-slate-800"></div>
                                          </div>
                                       </div>
                                    </label>
                                    <input
                                       type="date"
                                       max={new Date().toISOString().split('T')[0]}
                                       value={homeLoanDetails.sanctionDate}
                                       disabled={isHomeLoanSaved || isReadOnly}
                                       onChange={(e) => setHomeLoanDetails({ ...homeLoanDetails, sanctionDate: e.target.value })}
                                       className={`w-full px-3 py-2 border rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50 ${homeLoanDetails.sanctionDate && new Date(homeLoanDetails.sanctionDate) > new Date() ? 'border-rose-500 bg-rose-50' : 'border-slate-200'
                                          }`}
                                    />
                                    {homeLoanDetails.sanctionDate && new Date(homeLoanDetails.sanctionDate) > new Date() && (
                                       <p className="text-[10px] text-rose-500 font-bold mt-1 flex items-center gap-1">
                                          <AlertTriangle size={10} /> Invalid Loan sanction date
                                       </p>
                                    )}
                                 </div>
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                                       Sanctioned Loan Amount
                                       <div className="group relative">
                                          <Info size={12} className="text-slate-400 cursor-help" />
                                          <div className="invisible group-hover:visible absolute bottom-full left-0 mb-2 w-64 p-2 bg-slate-800 text-white text-[10px] font-normal rounded-lg shadow-xl z-50 normal-case leading-relaxed">
                                             Enter the total home loan amount approved by your lender (as mentioned in your loan sanction letter).
                                             <div className="absolute top-full left-2 border-4 border-transparent border-t-slate-800"></div>
                                          </div>
                                       </div>
                                    </label>
                                    <div className="relative">
                                       <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                       <input
                                          type="number"
                                          value={homeLoanDetails.sanctionedAmount}
                                          disabled={isHomeLoanSaved || isReadOnly}
                                          onChange={(e) => setHomeLoanDetails({ ...homeLoanDetails, sanctionedAmount: Number(e.target.value) })}
                                          className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                       />
                                    </div>
                                 </div>

                                 {/* Principal */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Principal Paid on Home Loan</label>
                                    <div className="relative">
                                       <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                       <input
                                          type="number"
                                          value={homeLoanDetails.principal}
                                          disabled={isHomeLoanSaved || isReadOnly}
                                          onChange={(e) => setHomeLoanDetails({ ...homeLoanDetails, principal: Number(e.target.value) })}
                                          className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                       />
                                    </div>
                                    <p className="text-[10px] text-slate-400 mt-1 italic">This will be automatically included in the 80C section</p>
                                 </div>

                                 {/* Interest */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Interest Paid on Home Loan</label>
                                    <div className="relative">
                                       <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                       <input
                                          type="number"
                                          value={homeLoanDetails.interest}
                                          disabled={isHomeLoanSaved || isReadOnly}
                                          onChange={(e) => setHomeLoanDetails({ ...homeLoanDetails, interest: Number(e.target.value) })}
                                          className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                       />
                                    </div>
                                    <p className="text-[10px] text-slate-400 mt-1 italic">This will be automatically included in the Section 24B</p>
                                 </div>

                                 {/* Lender Name */}
                                 <div className="col-span-12">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Name of the Lender</label>
                                    <input
                                       type="text"
                                       value={homeLoanDetails.lender}
                                       disabled={isHomeLoanSaved || isReadOnly}
                                       onChange={(e) => setHomeLoanDetails({ ...homeLoanDetails, lender: e.target.value })}
                                       className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                    />
                                 </div>

                                 {/* Lender PAN */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Lender PAN</label>
                                    <input
                                       type="text"
                                       value={homeLoanDetails.lenderPan}
                                       disabled={isHomeLoanSaved || isReadOnly}
                                       onChange={(e) => setHomeLoanDetails({ ...homeLoanDetails, lenderPan: e.target.value })}
                                       className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 uppercase disabled:bg-slate-50"
                                    />
                                 </div>
                              </div>
                           </div>
                        )}
                     </div>
                  );
               } else if (section.code === 'LET_OUT') {
                  return (
                     <div key={section.code} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                           <div>
                              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">{section.name}</h3>
                              <p className="text-[10px] text-slate-400 font-bold mt-0.5">{section.description}</p>
                           </div>

                           <div className="flex items-center gap-4">
                              {letOutEnabled && (
                                 <button
                                    onClick={() => !isReadOnly && setIsLetOutSaved(!isLetOutSaved)}
                                    disabled={isReadOnly}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${isLetOutSaved ? 'bg-slate-200 text-slate-600 hover:bg-blue-100 hover:text-blue-600' : 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'} ${isReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    title={isLetOutSaved ? "Edit Details" : "Save Details"}
                                 >
                                    {isLetOutSaved ? <Edit2 size={14} /> : <Check size={16} />}
                                 </button>
                              )}

                              <div className="flex items-center gap-3">
                                 <span className={`text-xs font-bold ${letOutEnabled ? 'text-blue-600' : 'text-slate-400'}`}>{letOutEnabled ? 'Yes' : 'No'}</span>
                                 <button
                                    onClick={() => {
                                       if (!isLetOutSaved && !isReadOnly) {
                                          setLetOutEnabled(!letOutEnabled);
                                          if (letOutEnabled) setIsLetOutSaved(false);
                                       }
                                    }}
                                    disabled={isLetOutSaved || isReadOnly}
                                    className={`w-12 h-6 rounded-full p-1 transition-all duration-300 flex items-center ${letOutEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'} ${(isLetOutSaved || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                 >
                                    <div className="w-4 h-4 rounded-full bg-white shadow-sm"></div>
                                 </button>
                              </div>
                           </div>
                        </div>

                        {letOutEnabled && (
                           <div className="p-6 space-y-8">
                              {letOutProperties.map((prop, index) => (
                                 <div key={prop.id} className={`space-y-6 animate-fade-in-up ${isLetOutSaved ? 'opacity-70' : ''}`}>
                                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                                       <h4 className="text-sm font-bold text-slate-800">Property Details {letOutProperties.length > 1 ? `#${index + 1}` : ''}</h4>
                                       {index > 0 && !isLetOutSaved && !isReadOnly && (
                                          <button onClick={() => removeLetOutProperty(prop.id)} className="text-rose-500 hover:bg-rose-50 p-1 rounded-md transition-colors">
                                             <Trash2 size={16} />
                                          </button>
                                       )}
                                    </div>

                                    <div className="grid grid-cols-12 gap-6">
                                       <div className="col-span-12 md:col-span-6">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Annual Rent Received</label>
                                          <div className="relative">
                                             <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={prop.annualRent}
                                                disabled={isLetOutSaved || isReadOnly}
                                                onChange={(e) => updateLetOutProperty(prop.id, 'annualRent', Number(e.target.value))}
                                                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                             />
                                          </div>
                                       </div>
                                       <div className="col-span-12 md:col-span-6">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Municipal Taxes Paid</label>
                                          <div className="relative">
                                             <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                             <input
                                                type="number"
                                                value={prop.municipalTaxes}
                                                disabled={isLetOutSaved || isReadOnly}
                                                onChange={(e) => updateLetOutProperty(prop.id, 'municipalTaxes', Number(e.target.value))}
                                                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                             />
                                          </div>
                                       </div>

                                       <div className="col-span-12">
                                          <label className="flex items-center gap-3 cursor-pointer group">
                                             <input
                                                type="checkbox"
                                                checked={prop.hasHomeLoan}
                                                disabled={isLetOutSaved || isReadOnly}
                                                onChange={(e) => updateLetOutProperty(prop.id, 'hasHomeLoan', e.target.checked)}
                                                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                                             />
                                             <span className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors">Does this property have a home loan?</span>
                                          </label>
                                       </div>

                                       {prop.hasHomeLoan && (
                                          <div className="col-span-12 grid grid-cols-12 gap-6 pt-2 animate-in slide-in-from-top-2">
                                             <div className="col-span-12 md:col-span-6">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Principal Paid</label>
                                                <div className="relative">
                                                   <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                                   <input
                                                      type="number"
                                                      value={prop.principal}
                                                      disabled={isLetOutSaved || isReadOnly}
                                                      onChange={(e) => updateLetOutProperty(prop.id, 'principal', Number(e.target.value))}
                                                      className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                                   />
                                                </div>
                                             </div>
                                             <div className="col-span-12 md:col-span-6">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Interest Paid</label>
                                                <div className="relative">
                                                   <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                                   <input
                                                      type="number"
                                                      value={prop.interest}
                                                      disabled={isLetOutSaved || isReadOnly}
                                                      onChange={(e) => updateLetOutProperty(prop.id, 'interest', Number(e.target.value))}
                                                      className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                                   />
                                                </div>
                                             </div>
                                             <div className="col-span-12 md:col-span-6">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Lender Name</label>
                                                <input
                                                   type="text"
                                                   value={prop.lender}
                                                   disabled={isLetOutSaved || isReadOnly}
                                                   onChange={(e) => updateLetOutProperty(prop.id, 'lender', e.target.value)}
                                                   className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                                />
                                             </div>
                                             <div className="col-span-12 md:col-span-6">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Lender PAN</label>
                                                <input
                                                   type="text"
                                                   value={prop.lenderPan}
                                                   disabled={isLetOutSaved || isReadOnly}
                                                   onChange={(e) => updateLetOutProperty(prop.id, 'lenderPan', e.target.value)}
                                                   className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 uppercase disabled:bg-slate-50"
                                                />
                                             </div>
                                          </div>
                                       )}
                                    </div>
                                 </div>
                              ))}

                              {!isLetOutSaved && !isReadOnly && (
                                 <button
                                    onClick={() => setLetOutProperties([...letOutProperties, { id: Date.now(), annualRent: 0, municipalTaxes: 0, hasHomeLoan: false, principal: 0, interest: 0, lender: '', lenderPan: '' }])}
                                    className="text-blue-600 hover:text-blue-700 text-sm font-bold flex items-center gap-1"
                                 >
                                    <Plus size={16} className="bg-blue-100 rounded-full p-0.5" /> Add Let Out Property
                                 </button>
                              )}
                           </div>
                        )}
                     </div>
                  );

               } else if (section.code === 'PREV_EMPLOYMENT') {
                  return (
                     <div key={section.code} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        {/* Header */}
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                           <div>
                              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">{section.name}</h3>
                              <p className="text-[10px] text-slate-400 font-bold mt-0.5">{section.description}</p>
                           </div>
                           <div className="flex items-center gap-4">
                              {prevEmploymentEnabled && (
                                 <button
                                    onClick={() => !isReadOnly && setIsPrevEmploymentSaved(!isPrevEmploymentSaved)}
                                    disabled={isReadOnly}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${isPrevEmploymentSaved ? 'bg-slate-200 text-slate-600 hover:bg-blue-100 hover:text-blue-600' : 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'} ${isReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    title={isPrevEmploymentSaved ? 'Edit Details' : 'Save Details'}
                                 >
                                    {isPrevEmploymentSaved ? <Edit2 size={14} /> : <Check size={16} />}
                                 </button>
                              )}
                              <div className="flex items-center gap-3">
                                 <span className={`text-xs font-bold ${prevEmploymentEnabled ? 'text-blue-600' : 'text-slate-400'}`}>{prevEmploymentEnabled ? 'Yes' : 'No'}</span>
                                 <button
                                    onClick={() => {
                                       if (!isPrevEmploymentSaved && !isReadOnly) {
                                          setPrevEmploymentEnabled(!prevEmploymentEnabled);
                                          if (prevEmploymentEnabled) setIsPrevEmploymentSaved(false);
                                       }
                                    }}
                                    disabled={isPrevEmploymentSaved || isReadOnly}
                                    className={`w-12 h-6 rounded-full p-1 transition-all duration-300 flex items-center ${prevEmploymentEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'} ${(isPrevEmploymentSaved || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                 >
                                    <div className="w-4 h-4 rounded-full bg-white shadow-sm"></div>
                                 </button>
                              </div>
                           </div>
                        </div>

                        {prevEmploymentEnabled && (
                           <div className={`p-6 space-y-6 animate-fade-in-up ${isPrevEmploymentSaved ? 'opacity-70' : ''}`}>
                              <div className="grid grid-cols-12 gap-6">
                                 {/* Employer Name */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Employer Name</label>
                                    <input
                                       type="text"
                                       placeholder="e.g. Infosys Ltd."
                                       value={prevEmploymentDetails.employerName}
                                       disabled={isPrevEmploymentSaved || isReadOnly}
                                       onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, employerName: e.target.value })}
                                       className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                    />
                                 </div>
                                 {/* Employer PAN */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Employer PAN</label>
                                    <input
                                       type="text"
                                       placeholder="e.g. AAAAA0000A"
                                       value={prevEmploymentDetails.employerPAN}
                                       disabled={isPrevEmploymentSaved || isReadOnly}
                                       onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, employerPAN: e.target.value.toUpperCase() })}
                                       className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 uppercase disabled:bg-slate-50"
                                    />
                                 </div>
                                 {/* Employer Address */}
                                 <div className="col-span-12">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Employer Address</label>
                                    <input
                                       type="text"
                                       placeholder="Enter previous employer's address"
                                       value={prevEmploymentDetails.employerAddress}
                                       disabled={isPrevEmploymentSaved || isReadOnly}
                                       onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, employerAddress: e.target.value })}
                                       className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                    />
                                 </div>
                                 {/* Employment From */}
                                 <div className="col-span-12 md:col-span-4">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Employment From</label>
                                    <input
                                       type="date"
                                       value={prevEmploymentDetails.employmentFrom}
                                       disabled={isPrevEmploymentSaved || isReadOnly}
                                       onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, employmentFrom: e.target.value })}
                                       className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                    />
                                 </div>
                                 {/* Employment To */}
                                 <div className="col-span-12 md:col-span-4">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Employment To</label>
                                    <input
                                       type="date"
                                       value={prevEmploymentDetails.employmentTo}
                                       disabled={isPrevEmploymentSaved || isReadOnly}
                                       onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, employmentTo: e.target.value })}
                                       className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                    />
                                 </div>
                                 {/* Last Working Day */}
                                 <div className="col-span-12 md:col-span-4">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Last Working Day</label>
                                    <input
                                       type="date"
                                       value={prevEmploymentDetails.lastWorkingDay}
                                       disabled={isPrevEmploymentSaved || isReadOnly}
                                       onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, lastWorkingDay: e.target.value })}
                                       className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-blue-500 disabled:bg-slate-50"
                                    />
                                 </div>
                                 {/* Total Taxable Salary */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Total Taxable Salary</label>
                                    <div className="relative">
                                       <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                       <input
                                          type="number"
                                          placeholder="0"
                                          value={prevEmploymentDetails.totalTaxableSalary || ''}
                                          disabled={isPrevEmploymentSaved || isReadOnly}
                                          onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, totalTaxableSalary: Number(e.target.value) })}
                                          className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                       />
                                    </div>
                                    <p className="text-[10px] text-slate-400 mt-1 italic">This will be added to your gross total income</p>
                                 </div>
                                 {/* Total TDS Deducted */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Total TDS Deducted</label>
                                    <div className="relative">
                                       <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                       <input
                                          type="number"
                                          placeholder="0"
                                          value={prevEmploymentDetails.totalTDSDeducted || ''}
                                          disabled={isPrevEmploymentSaved || isReadOnly}
                                          onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, totalTDSDeducted: Number(e.target.value) })}
                                          className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                       />
                                    </div>
                                 </div>
                                 {/* Provident Fund */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Provident Fund Contributed</label>
                                    <div className="relative">
                                       <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                       <input
                                          type="number"
                                          placeholder="0"
                                          value={prevEmploymentDetails.providentFund || ''}
                                          disabled={isPrevEmploymentSaved || isReadOnly}
                                          onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, providentFund: Number(e.target.value) })}
                                          className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                       />
                                    </div>
                                    <p className="text-[10px] text-slate-400 mt-1 italic">Automatically included in Section 80C limit</p>
                                 </div>
                                 {/* Professional Tax */}
                                 <div className="col-span-12 md:col-span-6">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Professional Tax Paid</label>
                                    <div className="relative">
                                       <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                                       <input
                                          type="number"
                                          placeholder="0"
                                          value={prevEmploymentDetails.professionalTax || ''}
                                          disabled={isPrevEmploymentSaved || isReadOnly}
                                          onChange={(e) => setPrevEmploymentDetails({ ...prevEmploymentDetails, professionalTax: Number(e.target.value) })}
                                          className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-blue-500 text-right disabled:bg-slate-50"
                                       />
                                    </div>
                                    <p className="text-[10px] text-slate-400 mt-1 italic">Allowed as deduction under Section 16(iii)</p>
                                 </div>
                              </div>
                           </div>
                        )}
                     </div>
                  );
               } else {
                  return (
                     <div key={section.code} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in-up">
                        {/* Section Header */}
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center group cursor-pointer" onClick={() => !isReadOnly && addNewRow(section.code)}>
                           <div>
                              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">{section.name}</h3>
                              <p className="text-[10px] text-slate-400 font-bold mt-0.5">{section.description}</p>
                           </div>
                           {!isReadOnly && (
                              <button className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors">
                                 <Plus size={16} />
                              </button>
                           )}
                        </div>

                        {/* Section Rows */}
                        <div className="divide-y divide-slate-100">
                           {declarations.filter(d => d.section === section.code).map((row) => (
                              <div key={row.id} className="p-6 space-y-4 animate-in slide-in-from-left-2">
                                 <div className="flex flex-col md:flex-row gap-4">
                                    <div className="flex-1">
                                       {['80C', '80D', '80CCD', '80E', '80G', '80DDB', 'OTHERS'].includes(section.code) ? (
                                          <select
                                             value={row.title}
                                             disabled={isReadOnly || isRowLocked(row)}
                                             onChange={(e) => setDeclarations(declarations.map(d => d.id === row.id ? { ...d, title: e.target.value } : d))}
                                             className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:bg-white focus:border-blue-500 transition-all disabled:opacity-70 appearance-none bg-[url('data:image/svg%2Bxml%3Bcharset%3DUS-ASCII,%3Csvg%2520xmlns%3D%2522http%3A%252F%252Fwww.w3.org%252F2000%252Fsvg%2522%2520width%3D%2522292.4%2522%2520height%3D%2522292.4%2522%3E%253Cpath%2520fill%3D%2522%252364748b%2522%2520d%3D%2522M287%252069.4a17.6%252017.6%25200%25200%25200-13-5.4H18.4c-5%25200-93%25201.8-12.9%25205.4A17.6%252017.6%25200%25200%25200%25200%252082.2c0%25205%25201.8%25209.3%25205.4%252012.9l128%2520127.9c3.6%25203.6%25207.8%25205.4%252012.8%25205.4s9.2-1.8%252012.8-5.4L287%252095c3.5-3.5%25205.4-7.8%25205.4-12.8%25200-5-1.9-9.2-5.5-12.8z%2522%252F%3E%253C%252Fsvg%3E')] bg-[length:12px_12px] bg-[right_1rem_center] bg-no-repeat"
                                          >
                                             <option value="">Select Investment Type</option>
                                             {(section.code === '80C' ? SECTION_80C_OPTIONS :
                                                section.code === '80D' ? SECTION_80D_OPTIONS :
                                                   section.code === '80CCD' ? SECTION_80CCD_OPTIONS :
                                                      section.code === '80E' ? SECTION_80E_OPTIONS :
                                                         section.code === '80G' ? SECTION_80G_OPTIONS :
                                                            section.code === '80DDB' ? SECTION_80DDB_OPTIONS :
                                                               SECTION_OTHERS_OPTIONS).map(opt => (
                                                                  <option key={opt} value={opt}>{opt}</option>
                                                               ))}
                                          </select>
                                       ) : (
                                          <input
                                             type="text"
                                             placeholder="Investment Description (e.g. LIC Policy #123)"
                                             value={row.title}
                                             disabled={isReadOnly || isRowLocked(row)}
                                             onChange={(e) => setDeclarations(declarations.map(d => d.id === row.id ? { ...d, title: e.target.value } : d))}
                                             className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:bg-white focus:border-blue-500 transition-all disabled:opacity-70"
                                          />
                                       )}
                                    </div>
                                    <div className="w-full md:w-48">
                                       <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                                          <input
                                             type="number"
                                             placeholder="0"
                                             value={row.amount || ''}
                                             disabled={isReadOnly || isRowLocked(row)}
                                             onChange={(e) => handleAmountChange(row.id, e.target.value)}
                                             className="w-full pl-8 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition-all text-right disabled:opacity-70"
                                          />
                                       </div>
                                       {getLimitWarning(row.title, row.amount) && (
                                          <p className="text-[10px] text-rose-500 font-bold mt-1 text-right">{getLimitWarning(row.title, row.amount)}</p>
                                       )}
                                    </div>
                                    {!(isReadOnly || isRowLocked(row)) && (
                                       <button onClick={() => handleDeleteRow(row.id)} className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors group">
                                          <Trash2 size={18} />
                                       </button>
                                    )}
                                 </div>

                                 {/* Proof Uploads Area */}
                                 <div className="bg-slate-50/50 rounded-lg p-4 border border-dashed border-slate-200">
                                    <div className="flex flex-wrap gap-2 items-center">
                                       <span className="text-[10px] font-bold text-slate-400 uppercase mr-2">Proofs:</span>
                                       {row.files.map((file, fIdx) => (
                                          <div key={fIdx} className="bg-white border border-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-2 group shadow-sm animate-in zoom-in-95">
                                             <Paperclip size={12} className="text-blue-500" />
                                             <span className="text-xs font-medium text-slate-600 truncate max-w-[120px]">{file}</span>
                                             {!(isReadOnly || isRowLocked(row)) && (
                                                <button onClick={() => deleteFile(row.id, file)} className="text-slate-300 hover:text-rose-500">
                                                   <X size={12} />
                                                </button>
                                             )}
                                          </div>
                                       ))}

                                       {!(isReadOnly || isRowLocked(row)) && (
                                          <button
                                             onClick={() => {
                                                setActiveUploadId(row.id);
                                                fileInputRef.current?.click();
                                             }}
                                             className="text-[11px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors border border-blue-100"
                                          >
                                             <CloudUpload size={14} /> Upload Proof
                                          </button>
                                       )}

                                       {row.files.length === 0 && isReadOnly && (
                                          <span className="text-xs text-slate-400 italic">No proofs uploaded</span>
                                       )}
                                    </div>
                                 </div>
                              </div>
                           ))}

                           {declarations.filter(d => d.section === section.code).length === 0 && (
                              <div className="px-6 py-10 text-center">
                                 <p className="text-sm text-slate-400 font-medium">No items declared in this section</p>
                                 {!isReadOnly && (
                                       <button
                                       onClick={() => addNewRow(section.code)}
                                       className="mt-3 text-xs font-bold text-blue-600 hover:underline"
                                    >
                                       + Add First Investment
                                    </button>
                                 )}
                              </div>
                           )}
                        </div>
                     </div>
                  );
                }
            })}

            {/* Confirmation Modal */}
            {showConfirmModal && (
               <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
                  <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowConfirmModal(false)}></div>
                  <div className="bg-white w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
                     <div className="p-8">
                        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-6">
                           <Send size={32} />
                        </div>
                        <h3 className="text-2xl font-bold text-slate-900 mb-3">Submit Declarations?</h3>
                        <p className="text-slate-500 leading-relaxed mb-8">
                           You are about to submit your tax declarations for <strong>FY 2025-26</strong> using the <strong>{planningRegime} Regime</strong>.
                           Ensure all details and proofs are accurate. You can edit this until the deadline (31 Mar 2026).
                        </p>

                        <div className="bg-slate-50 rounded-xl p-5 mb-8 border border-slate-100">
                           <div className="flex justify-between items-center mb-3 text-sm">
                              <span className="text-slate-500 font-medium">Selected Regime</span>
                              <span className="font-bold text-slate-900">{planningRegime} Regime</span>
                           </div>
                           <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-500 font-medium">Projected Tax Liability</span>
                              <span className="text-lg font-black text-blue-600">₹ {(planningRegime === 'OLD' ? taxCalc.oldRegimeTax : taxCalc.newRegimeTax).toLocaleString()}</span>
                           </div>
                        </div>

                        <div className="flex gap-4">
                           <button
                              onClick={() => setShowConfirmModal(false)}
                              className="flex-1 px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold transition-colors"
                           >
                              Cancel
                           </button>
                           <button
                              onClick={onConfirmSubmit}
                              disabled={isSubmitting}
                              className="flex-1 px-6 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2"
                           >
                              {isSubmitting ? (
                                 <>
                                    <Loader2 size={20} className="animate-spin" /> Submitting...
                                 </>
                              ) : (
                                 'Submit'
                              )}
                           </button>
                        </div>
                     </div>
                  </div>
               </div>
            )}
         </div>
      );
   };

   return (
      <div className="pb-10 max-w-[1536px] mx-auto xl:max-w-screen-2xl px-4">
         {(view === 'DASHBOARD' || (view === 'CALCULATOR' && previousView === 'DASHBOARD')) && renderDashboard()}
         {(view === 'PLANNING' || (view === 'CALCULATOR' && previousView === 'PLANNING')) && renderPlanning()}
         {view === 'CALCULATOR' && renderCalculator()}

         {/* Tax Projection RSP */}
         {showTaxProjection && (
            <div className="fixed inset-0 z-[9999] flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
               <div className="w-full max-w-4xl bg-white shadow-2xl flex flex-col h-full animate-in slide-in-from-right duration-300">
                  {/* Header */}
                  <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-white">
                     <h2 className="text-xl font-bold text-slate-900">Tax Estimator</h2>
                     <button onClick={() => setShowTaxProjection(false)} className="p-1.5 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
                        <X size={20} />
                     </button>
                  </div>

                   <div className="flex-1 overflow-y-auto">
                       {/* Tax Simulator toggle */}
                       <div className="flex justify-end px-6 pt-4">
                          <button
                             onClick={() => setIsTaxCalculatorMode(v => !v)}
                             className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors bg-[#3B3F8C] hover:bg-[#2D306F] text-white"
                          >
                             <Calculator size={16} /> Tax Simulator
                          </button>
                       </div>
                       {isTaxCalculatorMode && (
                          <div className="px-6 pt-3">
                             <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-medium text-blue-700">
                                <Info size={16} className="mt-0.5 shrink-0" />
                                <span>Changes made here won't affect your payroll or declarations, these are estimates only.</span>
                             </div>
                          </div>
                       )}
                       {/* FY + Regime Tabs */}
                     <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                        <span className="text-sm font-bold text-slate-800">FY 2025-2026</span>
                        <div className="flex bg-slate-100 p-1 rounded-lg">
                           <button
                              onClick={() => setActiveRspTab('OLD')}
                              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${
                                 activeRspTab === 'OLD'
                                    ? 'bg-white text-blue-700 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                              }`}
                           >
                              Old Regime
                           </button>
                           <button
                              onClick={() => setActiveRspTab('NEW')}
                              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${
                                 activeRspTab === 'NEW'
                                    ? 'bg-white text-emerald-700 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                              }`}
                           >
                              New Regime
                           </button>
                        </div>
                     </div>

                     {/* Content */}
                     <div className="divide-y divide-slate-100">

                         {/* Income Summary (Old Regime) / Annual Income (New Regime) */}
                          {activeRspTab === 'OLD' && (
                          <>
                             <div className="px-6 pt-4 pb-1 bg-slate-50">
                                <span className="text-xs font-semibold italic text-slate-500">Income Summary</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3 bg-slate-50">
                                <span className="text-sm text-slate-600">Income from Salary</span>
                                <span className="text-sm text-slate-800">
                                   {isTaxCalculatorMode ? (
                                      <input
                                         type="number"
                                         value={manualDeductionAmounts['INCOME_SALARY'] ?? ANNUAL_GROSS_SALARY}
                                         onChange={(e) => setManualDeduction('INCOME_SALARY', parseInt(e.target.value) || ANNUAL_GROSS_SALARY)}
                                         className="w-32 text-xs text-right border-b border-slate-300 focus:border-indigo-500 outline-none bg-transparent p-0"
                                      />
                                   ) : (
                                      '₹ ' + ANNUAL_GROSS_SALARY.toLocaleString()
                                   )}
                                </span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3 bg-slate-50">
                                <span className="text-sm text-slate-600">Annual Gross Salary</span>
                                <span className="text-sm text-slate-800">₹ {ANNUAL_GROSS_SALARY.toLocaleString()}</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3 bg-slate-50">
                                <span className="text-sm text-slate-600">Gross Taxable Income</span>
                                <span className="text-sm text-slate-800">₹ {taxCalc.grossTotalIncome.toLocaleString()}</span>
                             </div>
                          </>
                          )}
                           {activeRspTab === 'NEW' && (
                           <>
                            <div className="px-6 pt-4 pb-1 bg-slate-50">
                               <span className="text-xs font-semibold italic text-slate-500">Income Summary</span>
                            </div>
                            <div className="flex justify-between items-center px-6 py-3 bg-slate-50">
                               <span className="text-sm text-slate-600">Income from Salary</span>
                               <span className="text-sm text-slate-800">
                                  {isTaxCalculatorMode ? (
                                     <input
                                        type="number"
                                        value={manualDeductionAmounts['INCOME_SALARY'] ?? ANNUAL_GROSS_SALARY}
                                        onChange={(e) => setManualDeduction('INCOME_SALARY', parseInt(e.target.value) || ANNUAL_GROSS_SALARY)}
                                        className="w-32 text-xs text-right border-b border-slate-300 focus:border-indigo-500 outline-none bg-transparent p-0"
                                     />
                                  ) : (
                                     '₹ ' + ANNUAL_GROSS_SALARY.toLocaleString()
                                  )}
                               </span>
                            </div>
                            <div className="flex justify-between items-center px-6 py-3 bg-slate-50">
                               <span className="text-sm text-slate-600">Annual Gross Salary</span>
                               <span className="text-sm text-slate-800">₹ {ANNUAL_GROSS_SALARY.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center px-6 py-3 bg-slate-50">
                               <span className="text-sm text-slate-600">Gross Taxable Income</span>
                               <span className="text-sm text-slate-800">₹ {taxCalc.grossTotalIncome.toLocaleString()}</span>
                            </div>
                           </>
                           )}

                         {/* Section Header: Exemptions & Deductions (Old) / Deductions (New) */}
                         {activeRspTab === 'OLD' && (
                         <div className="px-6 pt-4 pb-1">
                            <span className="text-xs font-semibold italic text-slate-500">Exemptions & Deductions</span>
                         </div>
                         )}
                          {activeRspTab === 'NEW' && (
                          <div className="px-6 pt-4 pb-1">
                             <span className="text-xs font-semibold italic text-slate-500">Exemptions & Deductions</span>
                          </div>
                          )}

                         {/* Exemptions & Deductions Rows (Old Regime) */}
                         {activeRspTab === 'OLD' && (() => {
                            const declared80C = declarations.filter(d => d.section === '80C');
                            const raw80CTotal = taxCalc.total80C || 0;
                            const items80C = declared80C.length > 0 ? declared80C : [
                               { id: 'dummy_lic', title: 'Life Insurance Premium (LIC)', amount: 25000 },
                               { id: 'dummy_ppf', title: 'Public Provident Fund (PPF)', amount: 20000 }
                            ];

                            const rawOthersTotal = Math.max(0, taxCalc.totalDeductionsOld - taxCalc.total80C - taxCalc.rentDeduction - 50000);

                            const declared80D = declarations.filter(d => d.section === '80D').reduce((sum, d) => sum + d.amount, 0);
                            const declared80CCD1B = declarations.filter(d => d.section === '80CCD' && (d.title || '').includes('80CCD(1B)')).reduce((sum, d) => sum + d.amount, 0);
                            const declared80CCD2 = declarations.filter(d => d.section === '80CCD' && (d.title || '').includes('80CCD(2)')).reduce((sum, d) => sum + d.amount, 0);
                            const declared80E = declarations.filter(d => d.section === '80E').reduce((sum, d) => sum + d.amount, 0);
                            const declared80G = declarations.filter(d => d.section === '80G').reduce((sum, d) => sum + d.amount, 0);
                            const declared80TTA = declarations.filter(d => (d.title || '').includes('80TTA')).reduce((sum, d) => sum + d.amount, 0);

                            const amount80D = declared80D > 0 ? declared80D : 15000;
                            const amount80CCD1B = declared80CCD1B > 0 ? declared80CCD1B : 9998;
                            const amount80CCD2 = declared80CCD2 > 0 ? declared80CCD2 : 0;
                            const amount80E = declared80E > 0 ? declared80E : 10000;
                            const amount80G = declared80G > 0 ? declared80G : 5000;
                            const amount80TTA = declared80TTA > 0 ? declared80TTA : 5000;

                            return (
                           <>
                              <div className="flex justify-between items-center px-6 py-3">
                                 <span className="text-sm text-slate-600">HRA Declared</span>
                                 <span className="text-sm text-slate-800">₹ {(taxCalc.totalRentPaid || 0).toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between items-center px-6 py-3">
                                 <span className="text-sm text-slate-600">HRA Exemption</span>
                                 <span className="text-sm text-slate-800">₹ {(taxCalc.rentDeduction || 0).toLocaleString()}</span>
                              </div>

                              {/* Chapter VI A - 80C/80CCD (Clickable / Expandable) */}
                              <div className="flex flex-col">
                                 <div 
                                    onClick={() => setIsChapterVIA80CExpanded(!isChapterVIA80CExpanded)}
                                    className="flex justify-between items-center px-6 py-3 cursor-pointer hover:bg-slate-50/80 transition-colors select-none group"
                                    title="Click to view 80C considered sections"
                                 >
                                     <div className="flex items-center gap-2">
                                        <span className="text-sm text-slate-600 group-hover:text-slate-900 font-medium">Chapter VI-A - 80C/80CCD</span>
                                        {isChapterVIA80CExpanded ? (
                                           <ChevronUp size={15} className="text-slate-400 group-hover:text-slate-600 transition-transform" />
                                        ) : (
                                           <ChevronDown size={15} className="text-slate-400 group-hover:text-slate-600 transition-transform" />
                                        )}
                                     </div>
                                      <span className="text-sm text-slate-800 font-medium">₹ {isTaxCalculatorMode ? <input type="number" value={manualDeductionAmounts['80C_TOTAL'] ?? taxCalc.total80C} onChange={(e) => setManual80CTotal(parseInt(e.target.value) || 0)} onClick={(e) => e.stopPropagation()} className="w-24 text-xs text-right border-b border-slate-300 focus:border-indigo-500 outline-none bg-transparent p-0" /> : (manualDeductionAmounts['80C_TOTAL'] ?? taxCalc.total80C).toLocaleString()}</span>
                                 </div>

                                 {/* 80C Collapsible Details */}
                                 {isChapterVIA80CExpanded && (
                                    <div className="bg-slate-50/80 border-y border-slate-100 px-6 py-3 space-y-2.5 animate-in fade-in duration-200">
                                       <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase mb-1 flex justify-between items-center">
                                          <span>Considered Investments under Section 80C</span>
                                          <span className="text-slate-500 font-normal">Max Limit: ₹ 1,50,000</span>
                                       </div>
                                         {items80C.map((item: any, idx: number) => (
                                            <div key={item.id || idx} className="flex justify-between items-center text-xs pl-2 border-l-2 border-blue-500 py-0.5">
                                               <span className="font-medium text-slate-700">{item.title}</span>
                                               <span className="font-semibold text-slate-800">₹ {(item.amount || 0).toLocaleString()}</span>
                                            </div>
                                         ))}
                                         <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-slate-300 py-0.5">
                                            <span className="text-slate-500 text-[11px]">Employee Provident Fund (EPF) / VPF</span>
                                            <span className="font-medium text-slate-600">Eligible</span>
                                         </div>
                                         <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-slate-300 py-0.5">
                                            <span className="text-slate-500 text-[11px]">Home Loan Principal Repayment</span>
                                            <span className="font-medium text-slate-600">Eligible</span>
                                         </div>
                                        <div className="pt-1 text-[11px] text-slate-400 italic">
                                          Note: Total deduction under Section 80C, 80CCC and 80CCD(1) is capped at ₹ 1,50,000 per financial year.
                                       </div>
                                    </div>
                                 )}
                              </div>

                              {/* Chapter VI A - Others (Clickable / Expandable) */}
                              <div className="flex flex-col">
                                 <div 
                                    onClick={() => setIsChapterVIAOthersOldExpanded(!isChapterVIAOthersOldExpanded)}
                                    className="flex justify-between items-center px-6 py-3 cursor-pointer hover:bg-slate-50/80 transition-colors select-none group"
                                    title="Click to view considered sections"
                                 >
                                     <div className="flex items-center gap-2">
                                        <span className="text-sm text-slate-600 group-hover:text-slate-900 font-medium">Chapter VI-A - Others</span>
                                        {isChapterVIAOthersOldExpanded ? (
                                           <ChevronUp size={15} className="text-slate-400 group-hover:text-slate-600 transition-transform" />
                                        ) : (
                                           <ChevronDown size={15} className="text-slate-400 group-hover:text-slate-600 transition-transform" />
                                        )}
                                     </div>
                                      <span className="text-sm text-slate-800 font-medium">₹ {isTaxCalculatorMode ? <input type="number" value={manualDeductionAmounts['OTHERS_TOTAL'] ?? ((manualDeductionAmounts['80D'] ?? declared80D) + (manualDeductionAmounts['80CCD1B'] ?? declared80CCD1B) + (manualDeductionAmounts['80CCD2'] ?? declared80CCD2) + (manualDeductionAmounts['80E'] ?? declared80E) + (manualDeductionAmounts['80G'] ?? declared80G) + (manualDeductionAmounts['80TTA'] ?? declared80TTA))} onChange={(e) => setManualOthersTotal(parseInt(e.target.value) || 0)} onClick={(e) => e.stopPropagation()} className="w-24 text-xs text-right border-b border-slate-300 focus:border-indigo-500 outline-none bg-transparent p-0" /> : (manualDeductionAmounts['OTHERS_TOTAL'] ?? ((manualDeductionAmounts['80D'] ?? declared80D) + (manualDeductionAmounts['80CCD1B'] ?? declared80CCD1B) + (manualDeductionAmounts['80CCD2'] ?? declared80CCD2) + (manualDeductionAmounts['80E'] ?? declared80E) + (manualDeductionAmounts['80G'] ?? declared80G) + (manualDeductionAmounts['80TTA'] ?? declared80TTA))).toLocaleString()}</span>
                                 </div>

                                 {/* Others Collapsible Details */}
                                 {isChapterVIAOthersOldExpanded && (
                                    <div className="bg-slate-50/80 border-y border-slate-100 px-6 py-3 space-y-2.5 animate-in fade-in duration-200">
                                       <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase mb-1">
                                          Considered Sections under Chapter VI A - Others (Old Regime)
                                       </div>
                                       
                                       <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-purple-500 py-0.5">
                                          <div className="flex flex-col">
                                             <span className="font-semibold text-slate-700">Section 80D</span>
                                             <span className="text-slate-500 text-[11px]">Mediclaim / Health Insurance (Self & Family)</span>
                                          </div>
                                           <span className="font-semibold text-slate-800">₹ {amount80D.toLocaleString()}</span>
                                       </div>

                                       <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-indigo-500 py-0.5">
                                          <div className="flex flex-col">
                                             <span className="font-semibold text-slate-700">Section 80CCD(1B)</span>
                                             <span className="text-slate-500 text-[11px]">Voluntary NPS Additional Exemption</span>
                                          </div>
                                           <span className="font-semibold text-slate-800">₹ {amount80CCD1B.toLocaleString()}</span>
                                       </div>

                                       {amount80CCD2 > 0 && (
                                          <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-emerald-500 py-0.5">
                                             <div className="flex flex-col">
                                                <span className="font-semibold text-slate-700">Section 80CCD(2)</span>
                                                <span className="text-slate-500 text-[11px]">Employer's Contribution to NPS</span>
                                             </div>
                                               <span className="font-semibold text-slate-800">₹ {amount80CCD2.toLocaleString()}</span>
                                          </div>
                                       )}

                                       <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-slate-300 py-0.5">
                                          <div className="flex flex-col">
                                             <span className="font-semibold text-slate-700">Section 80E</span>
                                             <span className="text-slate-500 text-[11px]">Interest on Higher Education Loan</span>
                                          </div>
                                           <span className="font-semibold text-slate-800">₹ {amount80E.toLocaleString()}</span>
                                       </div>

                                       <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-slate-300 py-0.5">
                                          <div className="flex flex-col">
                                             <span className="font-semibold text-slate-700">Section 80G</span>
                                             <span className="text-slate-500 text-[11px]">Donations to Charitable Relief Funds</span>
                                          </div>
                                           <span className="font-semibold text-slate-800">₹ {amount80G.toLocaleString()}</span>
                                       </div>

                                       <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-slate-300 py-0.5">
                                          <div className="flex flex-col">
                                             <span className="font-semibold text-slate-700">Section 80TTA</span>
                                             <span className="text-slate-500 text-[11px]">Savings Bank Account Interest Exemption</span>
                                          </div>
                                           <span className="font-semibold text-slate-800">₹ {amount80TTA.toLocaleString()}</span>
                                       </div>
                                    </div>
                                 )}
                              </div>

                              <div className="flex justify-between items-center px-6 py-3">
                                 <span className="text-sm text-slate-600">Professional Tax</span>
                                 <span className="text-sm text-slate-800">₹ {prevEmploymentEnabled ? prevEmploymentDetails.professionalTax : 0}</span>
                              </div>
                              <div className="flex justify-between items-center px-6 py-3">
                                 <span className="text-sm text-slate-600">Standard Deduction</span>
                                 <span className="text-sm text-slate-800">₹ 50,000</span>
                              </div>
                               <div className="flex justify-between items-center px-6 py-3 font-medium bg-slate-50">
                                  <span className="text-sm text-slate-800">Net Taxable Income</span>
                                  <span className="text-sm text-slate-800">₹ {manualOldRegimeBreakdown.taxableIncome.toLocaleString()}</span>
                               </div>
                           </>
                           );
                         })()}

                         {/* New Regime deduction rows */}
                         {activeRspTab === 'NEW' && (() => {
                            const employerNPSDeclarations = declarations.filter(d => d.section === '80CCD' && (d.title || '').includes('80CCD(2)'));
                            const rawEmployerNPS = employerNPSDeclarations.reduce((sum, d) => sum + (d.amount || 0), 0);
                            const employerNPS = rawEmployerNPS > 0 ? rawEmployerNPS : 50000;
                            const rawAgniveer = declarations.filter(d => (d.title || '').includes('80CCH')).reduce((sum, d) => sum + (d.amount || 0), 0);
                            const agniveerAmount = rawAgniveer > 0 ? rawAgniveer : 15000;
                            const rawJJAA = declarations.filter(d => (d.title || '').includes('80JJAA')).reduce((sum, d) => sum + (d.amount || 0), 0);
                            const jjaaAmount = rawJJAA > 0 ? rawJJAA : 10000;

                            const displayItems = employerNPSDeclarations.length > 0 ? employerNPSDeclarations : [
                               { title: 'Section 80CCD(2) - Employer NPS Contribution', amount: 50000 }
                            ];

                            const rawNPS = declarations.filter(d => d.section === '80CCD' && (d.title || '').includes('80CCD(2)')).reduce((sum, d) => sum + d.amount, 0);
                            const newEmployerNPS = rawNPS > 0 ? rawNPS : 50000;

                            return (
                               <div className="flex flex-col">
                                  <div 
                                     onClick={() => setIsChapterVIAOthersExpanded(!isChapterVIAOthersExpanded)}
                                     className="flex justify-between items-center px-6 py-3 cursor-pointer hover:bg-slate-50/80 transition-colors select-none group"
                                     title="Click to view considered sections"
                                  >
                                     <div className="flex items-center gap-2">
                                        <span className="text-sm text-slate-600 group-hover:text-slate-900 font-medium">Chapter VI A - Others</span>
                                        {isChapterVIAOthersExpanded ? (
                                           <ChevronUp size={15} className="text-slate-400 group-hover:text-slate-600 transition-transform" />
                                        ) : (
                                           <ChevronDown size={15} className="text-slate-400 group-hover:text-slate-600 transition-transform" />
                                        )}
                                     </div>
                                      <span className="text-sm text-slate-800 font-medium">₹ {isTaxCalculatorMode ? <input type="number" value={manualDeductionAmounts['NEW_OTHERS_TOTAL'] ?? employerNPS} onChange={(e) => setManualNewOthersTotal(parseInt(e.target.value) || 0)} onClick={(e) => e.stopPropagation()} className="w-24 text-xs text-right border-b border-slate-300 focus:border-indigo-500 outline-none bg-transparent p-0" /> : (manualDeductionAmounts['NEW_OTHERS_TOTAL'] ?? employerNPS).toLocaleString()}</span>
                                  </div>

                                  {/* Collapsible Details */}
                                  {isChapterVIAOthersExpanded && (
                                     <div className="bg-slate-50/80 border-y border-slate-100 px-6 py-3 space-y-2.5 animate-in fade-in duration-200">
                                        <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase mb-1">
                                           Eligible Sections Considered under New Regime (Sec 115BAC)
                                        </div>
                                        <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-emerald-500 py-0.5">
                                           <div className="flex flex-col">
                                              <span className="font-semibold text-slate-700">Section 80CCD(2)</span>
                                              <span className="text-slate-500 text-[11px]">Employer's Contribution to NPS</span>
                                           </div>
                                           <span className="font-semibold text-slate-800">₹ {employerNPS.toLocaleString()}</span>
                                        </div>
                                        {displayItems.map((item: any, idx: number) => (
                                           <div key={idx} className="flex justify-between items-center text-[11px] pl-6 text-slate-500">
                                              <span>• {item.title || 'NPS Contribution'}</span>
                                              <span>₹ {(item.amount || 0).toLocaleString()}</span>
                                           </div>
                                        ))}
                                        <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-slate-300 py-0.5">
                                           <div className="flex flex-col">
                                              <span className="font-semibold text-slate-700">Section 80CCH(2)</span>
                                              <span className="text-slate-500 text-[11px]">Contribution to Agnipath Scheme (Agniveer Corpus)</span>
                                           </div>
                                           <span className="font-semibold text-slate-800">₹ {agniveerAmount.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs pl-2 border-l-2 border-slate-300 py-0.5">
                                           <div className="flex flex-col">
                                              <span className="font-semibold text-slate-700">Section 80JJAA</span>
                                              <span className="text-slate-500 text-[11px]">Deduction for Employment of New Employees</span>
                                           </div>
                                           <span className="font-semibold text-slate-800">₹ {jjaaAmount.toLocaleString()}</span>
                                        </div>
                                        <div className="pt-1 text-[11px] text-slate-400 italic">
                                           Note: Other Chapter VI-A deductions (80C, 80D, 80E, 80G, etc.) are not eligible under New Tax Regime.
                                        </div>
                                     </div>
                                  )}

                                  <div className="flex justify-between items-center px-6 py-3">
                                     <span className="text-sm text-slate-600">Standard Deduction</span>
                                     <span className="text-sm text-slate-800">₹ 75,000</span>
                                  </div>
                                   <div className="flex justify-between items-center px-6 py-4 font-medium bg-slate-50">
                                      <span className="text-sm text-slate-800">Net Taxable Income</span>
                                      <span className="text-sm text-slate-800">₹ {newRegimeBreakdown.taxableIncome.toLocaleString()}</span>
                                   </div>
                               </div>
                            );
                         })()}


                        {/* Tax Summary Section */}
                         {/* Tax Computation (Old Regime) / Tax Summary (New Regime) */}
                         {activeRspTab === 'OLD' && (
                         <>
                            <div className="px-6 pt-4 pb-1">
                               <span className="text-xs font-semibold italic text-slate-500">Tax Computation</span>
                            </div>
                            <div className="flex justify-between items-center px-6 py-3">
                               <span className="text-sm text-slate-600">Tax on Net Taxable Income</span>
                               <span className="text-sm text-slate-800">₹ {manualOldRegimeBreakdown.slabTax.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center px-6 py-3">
                               <span className="text-sm text-slate-600">Less: Rebate u/s 87A</span>
                               <span className="text-sm text-slate-800">₹ {manualOldRegimeBreakdown.rebate.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center px-6 py-3">
                               <span className="text-sm text-slate-600">Add: Health & Education Cess @4%</span>
                               <span className="text-sm text-slate-800">₹ {manualOldRegimeBreakdown.cess.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center px-6 py-4 font-bold bg-slate-50">
                               <span className="text-sm text-slate-800">Total Projected Tax (Annual)</span>
                               <span className="text-sm text-slate-800">₹ {manualOldRegimeBreakdown.total.toLocaleString()}</span>
                            </div>
                         </>
                         )}
                         {activeRspTab === 'NEW' && (
                          <>
                             <div className="px-6 pt-4 pb-1">
                                <span className="text-xs font-semibold italic text-slate-500">Tax Computation</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm text-slate-600">Tax on Net Taxable Income</span>
                                <span className="text-sm text-slate-800">₹ {newRegimeBreakdown.slabTax.toLocaleString()}</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm text-slate-600">Less: Rebate u/s 87A</span>
                                <span className="text-sm text-slate-800">₹ {newRegimeBreakdown.rebate.toLocaleString()}</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm text-slate-600">Add: Health & Education Cess @4%</span>
                                <span className="text-sm text-slate-800">₹ {newRegimeBreakdown.cess.toLocaleString()}</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-4 font-bold bg-slate-50">
                                <span className="text-sm text-slate-800">Total Projected Tax (Annual)</span>
                                <span className="text-sm text-slate-800">₹ {newRegimeBreakdown.total.toLocaleString()}</span>
                             </div>
                          </>
                          )}

                         {/* TDS Summary (Old Regime) / TDS Details (New Regime) */}
                         {activeRspTab === 'OLD' && (
                         <>
                            <div className="px-6 pt-4 pb-1">
                               <span className="text-xs font-semibold italic text-slate-500">TDS Summary</span>
                            </div>
                            <div className="flex justify-between items-center px-6 py-3">
                               <span className="text-sm text-slate-600">Total Tax Deducted (Till Date)</span>
                               <span className="text-sm text-slate-800">₹ 0</span>
                            </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm font-semibold text-red-600">Remaining Tax To Be Paid</span>
                                <span className="text-sm font-bold text-red-600">₹ {manualOldRegimeBreakdown.total.toLocaleString()}</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm text-slate-600">Monthly TDS</span>
                                <span className="text-sm text-slate-800">₹ {Math.round(manualOldRegimeBreakdown.total / 4).toLocaleString()}</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm text-slate-600">Months Remaining</span>
                                <span className="text-sm text-slate-800">4</span>
                             </div>
                          </>
                         )}
                         {activeRspTab === 'NEW' && (
                          <>
                             <div className="px-6 pt-4 pb-1">
                                <span className="text-xs font-semibold italic text-slate-500">TDS Summary</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm text-slate-600">Total Tax Deducted (Till Date)</span>
                                <span className="text-sm text-slate-800">₹ 26,901</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm font-semibold text-red-600">Remaining Tax To Be Paid</span>
                                <span className="text-sm font-bold text-red-600">₹ {newRegimeBreakdown.total.toLocaleString()}</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm text-slate-600">Monthly TDS</span>
                                <span className="text-sm text-slate-800">₹ {Math.round(newRegimeBreakdown.total / 4).toLocaleString()}</span>
                             </div>
                             <div className="flex justify-between items-center px-6 py-3">
                                <span className="text-sm text-slate-600">Months Remaining</span>
                                <span className="text-sm text-slate-800">4</span>
                             </div>
                           </>
                             )}

                          {/* Action Buttons */}
                          {isTaxCalculatorMode && (
                             <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                                <button
                                   onClick={() => { setIsTaxCalculatorMode(false); handleReset(); }}
                                   className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                                >
                                   Cancel
                                </button>
                                <button
                                   onClick={handleCalculate}
                                   className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center gap-2"
                                >
                                   <Calculator size={16} /> Calculate
                                </button>
                             </div>
                          )}

                       </div>
                   </div>
                </div>
             </div>
          )}

      </div>
   );
};

export default TaxPlanning;
