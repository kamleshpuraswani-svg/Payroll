
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../services/supabaseClient';
import {
   User,
   Camera,
   RefreshCw,
   CheckCircle,
   AlertCircle,
   Save,
   X,
   Building,
   CreditCard,
   FileText,
   Calculator,
   ArrowLeft,
   Briefcase,
   ShieldCheck,
   Search,
   Upload,
   ChevronDown,
   Calendar,
   Clock,
   Info,
   Plus,
   Pencil,
   Home
} from 'lucide-react';
import SalaryBreakupDrawer from './SalaryBreakupDrawer';

const EFFECTIVE_MONTHS = (() => {
   const months: string[] = [];
   const start = new Date(2024, 3, 1); // April 2024
   for (let i = 0; i < 60; i++) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      months.push(d.toLocaleString('en-IN', { month: 'long', year: 'numeric' }));
   }
   return months;
})();

const formatMonthLabel = (val?: string | null): string => {
   if (!val) return '';
   const str = String(val).trim();
   if (!str) return '';
   const parsed = new Date(str);
   if (!isNaN(parsed.getTime()) && /^\d{4}-\d{2}/.test(str)) {
      return parsed.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
   }
   return str;
};

const toIsoMonthStart = (labelOrIso: string): string => {
   if (!labelOrIso) return '';
   if (/^\d{4}-\d{2}-\d{2}$/.test(labelOrIso)) return labelOrIso;
   const parsed = new Date(`01 ${labelOrIso}`);
   if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      return `${y}-${m}-01`;
   }
   return labelOrIso;
};

interface EditEmployeeProfileProps {
   employeeId?: string;
   onBack?: () => void;
   onBackToList?: () => void;
   onViewHistory?: () => void;
   isReadOnly?: boolean;
   userRole?: string;
}

const EditEmployeeProfile: React.FC<EditEmployeeProfileProps> = ({ employeeId, onBack, onBackToList, onViewHistory, isReadOnly = false, userRole }) => {
   const [firstName, setFirstName] = useState('Loading...');
   const [lastName, setLastName] = useState('');
   const fullName = `${firstName} ${lastName}`.trim();
   const [employeeCode, setEmployeeCode] = useState('Loading...');
   const [designation, setDesignation] = useState('');
   const [department, setDepartment] = useState('Engineering');
   const [joiningDate, setJoiningDate] = useState('');
   const [location, setLocation] = useState('Bangalore');
   const [businessUnit, setBusinessUnit] = useState('');

   const [accountNumber, setAccountNumber] = useState('');
   const [ifscCode, setIfscCode] = useState('');
   const [bankName, setBankName] = useState('');
   const [branchName, setBranchName] = useState('');
   const [bankPayMode, setBankPayMode] = useState<'Online Transfer' | 'Cash' | 'Cheque'>('Online Transfer');

   const [panNumber, setPanNumber] = useState('');
   const [aadhaarNumber, setAadhaarNumber] = useState('');
   const [uanNumber, setUanNumber] = useState('');
   const [pfNumber, setPfNumber] = useState('');
   const [esiNumber, setEsiNumber] = useState('');
   const [pranNumber, setPranNumber] = useState('');

   const [ctc, setCtc] = useState<number>(0);
   const [annualGross, setAnnualGross] = useState<number>(0);
   const [manualAnnualGross, setManualAnnualGross] = useState<number | null>(null);
   const [regime, setRegime] = useState('New Regime (2025)');
   const [bankVerified, setBankVerified] = useState(true);
   const [isSaving, setIsSaving] = useState(false);
   const [selectedStructureId, setSelectedStructureId] = useState('');
   const [effectiveFrom, setEffectiveFrom] = useState('');
   const [salaryPayMode, setSalaryPayMode] = useState('Bank Transfer');
   const [errors, setErrors] = useState<{ effectiveFrom?: string; pranNumber?: string; vpfAmount?: string; vpfPercentage?: string; vpfEffectiveFrom?: string; npsAmount?: string; npsPercentage?: string }>({});
   const [arrearsPayoutDate, setArrearsPayoutDate] = useState('');
   const [appraisalMonth, setAppraisalMonth] = useState('');
   const [statutoryDeductions, setStatutoryDeductions] = useState({
      providentFund: false,
      esi: false,
      professionalTax: true,
      gratuity: false,
      lwf: false,
      tds: false,
      nps: false,
      vpf: false
   });

    const [vpfAmount, setVpfAmount] = useState('');
    const [vpfPercentage, setVpfPercentage] = useState('');
    const [vpfType, setVpfType] = useState<'amount' | 'percentage'>('amount');
    const [vpfEffectiveFrom, setVpfEffectiveFrom] = useState('');

    const [npsAmount, setNpsAmount] = useState('');
    const [npsPercentage, setNpsPercentage] = useState('');
    const [npsType, setNpsType] = useState<'amount' | 'percentage'>('amount');

   const [structureComponents, setStructureComponents] = useState<{ earnings: any[], deductions: any[] }>({ earnings: [], deductions: [] });
    const [statutorySettings, setStatutorySettings] = useState<any>(null);
    const [globalRoundOff, setGlobalRoundOff] = useState<'floor' | 'ceiling' | 'nearest_full' | 'nearest_half'>('floor');
    const [salaryInputBasis, setSalaryInputBasis] = useState<'CTC' | 'Gross'>('CTC');

   const [salaryStructures, setSalaryStructures] = useState<{ id: string, name: string, departments?: string[], designations?: string[], employees?: string[] }[]>([]);
   const [isLoading, setIsLoading] = useState(true);
   const [employeeRawData, setEmployeeRawData] = useState<any>(null);

   const [componentOverrides, setComponentOverrides] = useState<Record<string, number>>({});
   const [isSalaryStructureEditable, setIsSalaryStructureEditable] = useState(false);
   const [salaryStructure, setSalaryStructure] = useState<any>(null);
   const [hasInitializedSalaryStructure, setHasInitializedSalaryStructure] = useState(false);
   const [additionalComponents, setAdditionalComponents] = useState<{ id: string; name: string; type: 'Earning' | 'Deduction'; calculation: string; amount: number; effectiveFrom: string; }[]>([]);
   const [showAddExtraCompModal, setShowAddExtraCompModal] = useState(false);
   const [masterSalaryComps, setMasterSalaryComps] = useState<any[]>([]);
   const [selectedMasterCompId, setSelectedMasterCompId] = useState('');
   const [extraCompEffectiveFrom, setExtraCompEffectiveFrom] = useState('');
   const [selectedCompType, setSelectedCompType] = useState<'Earnings' | 'Deductions'>('Earnings');
   const [flatAmountInput, setFlatAmountInput] = useState('');
   const [showSalaryAlert, setShowSalaryAlert] = useState(true);
   const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);

   // Refs to track initial values for change detection
   const initialValues = useRef({
      ctc: 0,
      annualGross: 0,
      structureId: ''
   });

   useEffect(() => {
      fetchSalaryStructures();
      if (employeeId) {
         fetchEmployeeData();
      }
      fetchStatutorySettings();
   }, [employeeId]);

   useEffect(() => {
      if (selectedStructureId) {
         fetchStructureDetails(selectedStructureId);
      } else {
         setStructureComponents({ earnings: [], deductions: [] });
      }
   }, [selectedStructureId]);

   useEffect(() => {
      if (structureComponents.earnings.length > 0 && !hasInitializedSalaryStructure && ctc > 0) {
         const initialSalary = calculateSalary(ctc);
         setSalaryStructure(initialSalary);
         setHasInitializedSalaryStructure(true);
      }
   }, [structureComponents, ctc, hasInitializedSalaryStructure]);

   const fetchStatutorySettings = async () => {
      try {
         // Defaulting to MindInventory for now, ideally this would come from employee company info
         const target = 'MindInventory';
         const { data, error } = await supabase
            .from('operational_config')
            .select('config_key, config_value')
            .like('config_key', `%settings:bu:${target}`);

         if (!error && data) {
            const settings: any = {};
            data.forEach(item => {
               const key = item.config_key.split(':')[0];
               settings[key] = item.config_value;
            });
            setStatutorySettings(settings);
         }

         const { data: roundOffData } = await supabase
            .from('operational_config')
            .select('config_value')
            .eq('config_key', 'round_off_settings')
            .maybeSingle();
         if (roundOffData && roundOffData.config_value) {
            setGlobalRoundOff((roundOffData.config_value as any).round_off_rule || 'floor');
         }
      } catch (err) {
         console.error('Error fetching statutory settings:', err);
      }
   };

   const fetchStructureDetails = async (id: string) => {
      try {
         const { data, error } = await supabase
            .from('salary_structures')
            .select('earnings, deductions')
            .eq('id', id)
            .single();

         if (!error && data) {
            setStructureComponents({
               earnings: data.earnings || [],
               deductions: data.deductions || []
            });
         }
      } catch (err) {
         console.error('Error fetching structure details:', err);
      }
   };

   const fetchSalaryStructures = async () => {
      try {
         const { data, error } = await supabase
            .from('salary_structures')
            .select('id, name, departments, designations, status')
            .eq('status', 'Active');

         if (error) throw error;
         if (data) setSalaryStructures(data);
      } catch (error) {
         console.error('Error fetching structures:', error);
      }
   };

   const fetchMasterComponents = async () => {
      try {
         const { data } = await supabase
            .from('salary_components')
            .select('id, name, category, calculation');
         if (data) setMasterSalaryComps(data);
      } catch (err) {
         console.error('Error fetching master components:', err);
      }
   };

   const getFilteredStructures = () => {
      if (!salaryStructures.length) return [];
      
      const filtered = salaryStructures.filter(struct => {
         // Filter by Active status
         if (struct.status !== 'Active') return false;

         // Check if it has any restriction rules
         const hasRules = (struct.departments?.length ?? 0) > 0 || 
                         (struct.designations?.length ?? 0) > 0 || 
                         (struct.employees?.length ?? 0) > 0;
         
         // If No rules (unrestricted), it's global
         if (!hasRules) return true;

         // Check Department match
         if (department && struct.departments?.includes(department)) return true;

         // Check Designation match
         if (designation && struct.designations?.includes(designation)) return true;

         // Check Employee specific match
         const empId = employeeRawData?.eid || employeeId; 
         if (struct.employees?.some(e => 
            e.includes(fullName || '') || 
            (empId && e.includes(empId))
         )) return true;

         return false;
      });

      // Ensure currently selected structure is always visible if it exists
      if (selectedStructureId && !filtered.find(s => s.id === selectedStructureId)) {
        const current = salaryStructures.find(s => s.id === selectedStructureId);
        if (current) filtered.push(current);
      }

      return filtered;
   };

    const fetchEmployeeData = async () => {
       setIsLoading(true);
       try {
          // 1. Fetch main employee record
          const { data, error } = await supabase
             .from('employees')
             .select('*')
             .eq('id', employeeId)
             .single();
 
          if (error) throw error;
          if (data) {
             const nameParts = (data.name || '').trim().split(/\s+/);
             setFirstName(nameParts[0] || '');
             setLastName(nameParts.slice(1).join(' ') || '');
             setEmployeeCode(data.eid || '');
             setDesignation(data.designation || '');
             setDepartment(data.department || 'Engineering');
             setJoiningDate(data.join_date || '');
             setLocation(data.location || 'Bangalore');
             setBusinessUnit(data.business_unit || 'CollabCRM');
 
             setAccountNumber(data.bank_account_no || '');
             setIfscCode(data.bank_ifsc || '');
             setBankName(data.bank_name || '');
             setBranchName(data.bank_branch || '');
 
             setPanNumber(data.pan_no || '');
             setAadhaarNumber(data.aadhaar_no || '');
             setUanNumber(data.uan_no || '');
 
             const fetchedCtc = Number(data.ctc) || 0;
             const fetchedAnnualGross = Number(data.annual_gross) || 0;
             setCtc(fetchedCtc);
             setAnnualGross(fetchedAnnualGross);
             if (fetchedAnnualGross > 0) setManualAnnualGross(fetchedAnnualGross);
             setRegime(data.tax_regime || 'New Regime (2025)');
             setSelectedStructureId(data.salary_structure_id || '');
             setEffectiveFrom(data.effective_date || '');
             const loadedPayMode = data.salary_pay_mode || 'Online Transfer';
             setSalaryPayMode(loadedPayMode);
             if (loadedPayMode === 'Cash' || loadedPayMode === 'Cheque') setBankPayMode(loadedPayMode);
             else setBankPayMode('Online Transfer');
 
             // 2. Fetch statutory deductions from operational_config (Workaround for missing column)
             try {
                const { data: configData, error: configError } = await supabase
                   .from('operational_config')
                   .select('config_value')
                   .eq('config_key', `emp_statutory:${employeeId}`)
                   .maybeSingle();
 
                if (!configError && configData?.config_value) {
                   setStatutoryDeductions(prev => ({ ...prev, ...configData.config_value, lwf: false }));
                   if (Array.isArray(configData.config_value.additionalComponents)) {
                      setAdditionalComponents(configData.config_value.additionalComponents);
                   }
                   if (configData.config_value.componentOverrides) {
                      setComponentOverrides(configData.config_value.componentOverrides);
                   }
                   if (configData.config_value.arrears_payout_month) {
                      setArrearsPayoutDate(configData.config_value.arrears_payout_month);
                   }
                   if (configData.config_value.appraisal_month) {
                      setAppraisalMonth(configData.config_value.appraisal_month);
                   }
                    if (configData.config_value.pf_no) {
                       setPfNumber(configData.config_value.pf_no);
                    }
                    if (configData.config_value.esi_no) {
                       setEsiNumber(configData.config_value.esi_no);
                    }
                    if (configData.config_value.pran_no) {
                       setPranNumber(configData.config_value.pran_no);
                    }
                    if (configData.config_value.salary_input_basis) {
                       setSalaryInputBasis(configData.config_value.salary_input_basis);
                    }
                      if (configData.config_value.vpfAmount) {
                         setVpfAmount(configData.config_value.vpfAmount);
                         setVpfType('amount');
                      }
                      if (configData.config_value.vpfPercentage) {
                         setVpfPercentage(configData.config_value.vpfPercentage);
                         setVpfType('percentage');
                      }
                     if (configData.config_value.vpfEffectiveFrom) {
                        setVpfEffectiveFrom(configData.config_value.vpfEffectiveFrom);
                     }
                     if (configData.config_value.npsType) {
                        setNpsType(configData.config_value.npsType);
                     } else {
                        if (configData.config_value.npsAmount) {
                           setNpsType('amount');
                        } else if (configData.config_value.npsPercentage) {
                           setNpsType('percentage');
                        }
                     }
                     if (configData.config_value.npsAmount) {
                        setNpsAmount(configData.config_value.npsAmount);
                     }
                     if (configData.config_value.npsPercentage) {
                        setNpsPercentage(configData.config_value.npsPercentage);
                     }
                } else if (!data.statutory_deductions) {
                   // Fallback to default state if no config and no legacy column data
                }
             } catch (ce) {
                console.error('Error fetching employee statutory config:', ce);
             }

             // 3. Backward compatibility: If legacy column exists but config doesn't
             if (data.statutory_deductions) {
                try {
                   const savedDeductions = typeof data.statutory_deductions === 'string' 
                      ? JSON.parse(data.statutory_deductions) 
                      : data.statutory_deductions;
                   setStatutoryDeductions(prev => ({ ...prev, ...savedDeductions, lwf: false }));
                } catch (e) {
                   console.error('Error parsing statutory deductions:', e);
                }
             }
 
             initialValues.current = {
                ctc: fetchedCtc,
                annualGross: fetchedAnnualGross,
                structureId: data.salary_structure_id || ''
             };
             setEmployeeRawData(data);
          }
       } catch (error) {
          console.error('Error fetching employee:', error);
       } finally {
          setIsLoading(false);
       }
    };

   // Helper to calculate estimated TDS for demo purposes
   const calculateEstTax = (amount: number, regimeType: 'OLD' | 'NEW') => {
      if (!amount) return 0;

      let taxable = amount;
      let tax = 0;

      if (regimeType === 'OLD') {
         // Estimate: Std Ded 50k + 80C 1.5L deduction assumption for quick calc
         taxable = Math.max(0, amount - 200000);

         // Old Slab: 2.5-5 (5%), 5-10 (20%), >10 (30%)
         if (taxable > 1000000) {
            tax += (taxable - 1000000) * 0.3;
            taxable = 1000000;
         }
         if (taxable > 500000) {
            tax += (taxable - 500000) * 0.2;
            taxable = 500000;
         }
         if (taxable > 250000) {
            tax += (taxable - 250000) * 0.05;
         }
      } else {
         // New Regime (FY 25-26): Std Ded 75k
         taxable = Math.max(0, amount - 75000);

         // New Slab: 0-4 (0), 4-8 (5), 8-12 (10), 12-16 (15), 16-20 (20), 20-24 (25), >24 (30)
         if (taxable > 2400000) { tax += (taxable - 2400000) * 0.3; taxable = 2400000; }
         if (taxable > 2000000) { tax += (taxable - 2000000) * 0.25; taxable = 2000000; }
         if (taxable > 1600000) { tax += (taxable - 1600000) * 0.20; taxable = 1600000; }
         if (taxable > 1200000) { tax += (taxable - 1200000) * 0.15; taxable = 1200000; }
         if (taxable > 800000) { tax += (taxable - 800000) * 0.10; taxable = 800000; }
         if (taxable > 400000) { tax += (taxable - 400000) * 0.05; }
      }

      // Add 4% Cess
      return Math.round(tax * 1.04);
   };

   // Dynamic Salary Calculation
    function calculateSalary(annualCtc: number) {
      const earnings: any[] = [];
      const employeeDeductions: any[] = [];
      const employerContributions: any[] = [];
      let totalEmployerContrib = 0;

      const applyRoundOff = (value: number): number => {
         if (globalRoundOff === 'ceiling') {
            return Math.ceil(value);
         } else if (globalRoundOff === 'nearest_full') {
            return Math.round(value);
         } else if (globalRoundOff === 'nearest_half') {
            return Math.round(value * 2) / 2;
         } else {
            return Math.floor(value);
         }
      };

      // Helper for component calculation
      const calcComp = (comp: any, baseValues: any) => {
         const calc = comp.calculation || '';
         let val = 0;
         if (calc.includes('Balancing Figure')) val = 0;
         else if (calc.includes('% of CTC')) val = annualCtc * (parseFloat(calc) / 100);
         else if (calc.includes('% of Basic')) val = baseValues.basic * (parseFloat(calc) / 100);
         else if (calc.includes('Fixed ₹')) val = parseFloat(calc.replace(/[^\d.-]/g, '')) * 12;
         return applyRoundOff(val);
      };

      // 1. Determine Basic Salary
      let basic = 0;
      const basicComp = structureComponents.earnings.find(c => c.name.toLowerCase().includes('basic'));
      if (basicComp) {
         basic = calcComp(basicComp, {});
      } else {
         basic = applyRoundOff(annualCtc * 0.5); // Default 50% of CTC
      }

      // 2. Pre-calculate fixed and formula-based Earnings
      if (structureComponents.earnings.length > 0) {
         structureComponents.earnings.forEach(comp => {
            if (comp.name.toLowerCase().includes('basic')) {
               earnings.push({ name: comp.name, annual: basic, monthly: basic / 12 });
            } else if (!comp.calculation.includes('Balancing Figure')) {
               const val = calcComp(comp, { basic });
               earnings.push({ name: comp.name, annual: val, monthly: val / 12 });
            }
         });
      } else {
         const hra = applyRoundOff(basic * 0.5); // Default 50% of Basic
         earnings.push({ name: 'Basic', annual: basic, monthly: basic / 12 });
         earnings.push({ name: 'House Rent Allowance', annual: hra, monthly: hra / 12 });
      }

      // 3. Calculate Employer Contributions (Part of CTC)
      
      // PF Employer
      if (statutoryDeductions.providentFund && statutorySettings?.pf_settings) {
         const pfSet = statutorySettings.pf_settings;
         const rate = parseFloat(pfSet.emprRate || '12') / 100;
         const wageLimit = parseFloat(pfSet.pfWageCeiling || '15000');
         const pfBasis = Math.min(basic, wageLimit * 12);
         const pfContrib = Math.min(pfBasis * rate, (parseFloat(pfSet.emprLimit || '1800') * 12));
         employerContributions.push({ name: 'PF (Employer)', annual: pfContrib, monthly: pfContrib / 12 });
         totalEmployerContrib += pfContrib;
      } else if (statutoryDeductions.providentFund) {
         // Default logic if settings not fetched
         const pfContrib = Math.min(basic * 0.12, 1800 * 12);
         employerContributions.push({ name: 'PF (Employer)', annual: pfContrib, monthly: pfContrib / 12 });
         totalEmployerContrib += pfContrib;
      }

      // ESI Employer
      if (statutoryDeductions.esi && statutorySettings?.statutory_settings?.esi) {
         const esiSet = statutorySettings.statutory_settings.esi;
         const threshold = parseFloat(esiSet.threshold || '21000');
         const rate = parseFloat(esiSet.employer_rate || '3.25') / 100;
         const currentEarningsTotal = earnings.reduce((sum, e) => sum + e.annual, 0);
         if ((currentEarningsTotal / 12) <= threshold) {
            const esiContrib = applyRoundOff(currentEarningsTotal * rate);
            employerContributions.push({ name: 'ESI (Employer)', annual: esiContrib, monthly: esiContrib / 12 });
            totalEmployerContrib += esiContrib;
         }
      }

      // Gratuity Employer
      if (statutoryDeductions.gratuity) {
         const gratRate = parseFloat(statutorySettings?.config_value?.gratuityProvisionRate || '4.81') / 100;
         const gratContrib = applyRoundOff(basic * gratRate);
         employerContributions.push({ name: 'Gratuity', annual: gratContrib, monthly: gratContrib / 12 });
         totalEmployerContrib += gratContrib;
      }

      // LWF Employer
      if (statutoryDeductions.lwf) {
         const lwfEmpr = 40 * 12; // Static estimate
         employerContributions.push({ name: 'LWF (Employer)', annual: lwfEmpr, monthly: lwfEmpr / 12 });
         totalEmployerContrib += lwfEmpr;
      }

      // NPS Employer
      if (statutoryDeductions.nps) {
         const npsRate = parseFloat(statutorySettings?.config_value?.npsEmprRate || '10') / 100;
         const npsContrib = basic * npsRate;
         employerContributions.push({ name: 'NPS (Employer)', annual: npsContrib, monthly: npsContrib / 12 });
         totalEmployerContrib += npsContrib;
      }

      // 4. Calculate Balancing Figure (Special Allowance)
      const currentEarningsTotal = earnings.reduce((sum, e) => sum + e.annual, 0);
      const balancingComp = structureComponents.earnings.find(c => c.calculation.includes('Balancing Figure'));
      const specialVal = Math.max(0, annualCtc - currentEarningsTotal - totalEmployerContrib);
      
      if (balancingComp) {
         earnings.push({ name: balancingComp.name, annual: specialVal, monthly: specialVal / 12 });
      } else {
         earnings.push({ name: 'Special Allowance', annual: specialVal, monthly: specialVal / 12 });
      }

      const annualGross = earnings.reduce((sum, e) => sum + e.annual, 0);
      const monthlyGross = annualGross / 12;

      // 5. Calculate Employee Deductions
      
      // PF Employee
      if (statutoryDeductions.providentFund) {
         const rate = 0.12;
         const pfEmp = Math.min(basic * rate, 1800 * 12);
         employeeDeductions.push({ name: 'PF (Employee)', annual: pfEmp, monthly: pfEmp / 12 });
      }

      // ESI Employee
      if (statutoryDeductions.esi && monthlyGross <= 21000) {
         const rate = 0.0075;
         const esiEmp = applyRoundOff(annualGross * rate);
         employeeDeductions.push({ name: 'ESI (Employee)', annual: esiEmp, monthly: esiEmp / 12 });
      }

      // Professional Tax
      if (statutoryDeductions.professionalTax && monthlyGross > 15000) {
         const ptVal = 200 * 12;
         employeeDeductions.push({ name: 'Professional Tax', annual: ptVal, monthly: ptVal / 12 });
      }

      // LWF Employee
      if (statutoryDeductions.lwf) {
         const lwfEmp = 20 * 12;
         employeeDeductions.push({ name: 'LWF', annual: lwfEmp, monthly: lwfEmp / 12 });
      }

      // NPS Employee
      if (statutoryDeductions.nps) {
         let npsEmpVal = 0;
         if (npsType === 'amount') {
            const amt = parseFloat(npsAmount) || 0;
            npsEmpVal = amt * 12;
         } else if (npsType === 'percentage') {
            const pct = parseFloat(npsPercentage) || 0;
            npsEmpVal = basic * (pct / 100);
         } else {
            npsEmpVal = basic * 0.10;
         }
         employeeDeductions.push({ name: 'NPS (Employee)', annual: npsEmpVal, monthly: npsEmpVal / 12 });
      }

      // VPF Employee
      if (statutoryDeductions.vpf) {
         let vpfEmpAnnual = 0;
         if (vpfAmount) {
            const amt = parseFloat(vpfAmount) || 0;
            vpfEmpAnnual = amt * 12;
         } else if (vpfPercentage) {
            const pct = parseFloat(vpfPercentage) || 0;
            vpfEmpAnnual = basic * (pct / 100);
         }
         if (vpfEmpAnnual > 0) {
            employeeDeductions.push({ name: 'Voluntary Provident Fund (VPF)', annual: vpfEmpAnnual, monthly: vpfEmpAnnual / 12 });
         }
      }

      // TDS / Income Tax
      const taxAnnual = regime.includes('Old') ? calculateEstTax(annualCtc, 'OLD') : calculateEstTax(annualCtc, 'NEW');
      if (statutoryDeductions.tds && taxAnnual > 0) {
         employeeDeductions.push({ name: 'Income Tax (TDS)', annual: taxAnnual, monthly: taxAnnual / 12 });
      }

      const taxOld = calculateEstTax(annualCtc, 'OLD');
      const taxNew = calculateEstTax(annualCtc, 'NEW');

      return {
         earnings,
         employeeDeductions,
         employerContributions,
         annualGross,
         monthlyGross,
         taxOld,
         taxNew,
         basic,
         special: specialVal
      };
   }
   const salary = calculateSalary(ctc);
   const activeSalary = salaryStructure || salary;

   const findCtcForGross = (targetGross: number): number => {
      if (!targetGross || targetGross <= 0) return 0;
      let low = targetGross;
      let high = targetGross * 2;
      let tolerance = 0.5;
      let iterations = 0;
      
      while (low < high && iterations < 100) {
         let mid = (low + high) / 2;
         let computed = calculateSalary(mid);
         if (Math.abs(computed.annualGross - targetGross) < tolerance) {
            return Math.round(mid);
         }
         if (computed.annualGross > targetGross) {
            high = mid;
         } else {
            low = mid;
         }
         iterations++;
      }
      return Math.round((low + high) / 2);
   };

   const calcExtraCompAmount = (calculation: string): number => {
      const calc = calculation || '';
      if (calc.includes('% of CTC')) return ctc * (parseFloat(calc) / 100);
      if (calc.includes('% of Basic')) return activeSalary.basic * (parseFloat(calc) / 100);
      if (calc.includes('% of Gross')) return activeSalary.annualGross * (parseFloat(calc) / 100);
      if (calc.includes('Fixed ₹') || calc.includes('Flat ₹')) return parseFloat(calc.replace(/[^\d.]/g, '')) * 12;
      return 0;
   };

   const totalDeductionsAnnual = activeSalary.employeeDeductions.reduce((sum, d) => sum + d.annual, 0);
   const totalDeductionsMonthly = activeSalary.employeeDeductions.reduce((sum, d) => sum + d.monthly, 0);
   const additionalEarningsMonthly = additionalComponents.filter(c => c.type === 'Earning').reduce((sum, c) => sum + c.amount / 12, 0);
   const additionalDeductionsMonthly = additionalComponents.filter(c => c.type === 'Deduction').reduce((sum, c) => sum + c.amount / 12, 0);
   const monthlyTakeHome = activeSalary.monthlyGross + additionalEarningsMonthly - totalDeductionsMonthly - additionalDeductionsMonthly;

   const handleSave = async () => {
       const hasChanged = ctc !== initialValues.current.ctc || selectedStructureId !== initialValues.current.structureId;
       const validationErrors: any = {};

       if (hasChanged && !effectiveFrom) {
          validationErrors.effectiveFrom = 'Effective From is mandatory when salary details are changed';
       }

       if (userRole === 'HR_MANAGER' && statutoryDeductions.nps) {
          if (!pranNumber || pranNumber.length !== 12 || !/^\d{12}$/.test(pranNumber)) {
             validationErrors.pranNumber = 'PRAN Number must be exactly 12 digits.';
          }
       }

        if (statutoryDeductions.vpf) {
           if (vpfType === 'amount') {
              if (!vpfAmount) {
                 validationErrors.vpfAmount = 'Fixed Amount is required.';
              } else {
                 const amt = parseInt(vpfAmount, 10);
                 if (isNaN(amt) || amt < 1 || amt > 999999) {
                    validationErrors.vpfAmount = 'Fixed Amount must be between 1 and 999999.';
                 }
              }
           } else {
              if (!vpfPercentage) {
                 validationErrors.vpfPercentage = 'Percentage is required.';
              } else {
                 const pct = parseInt(vpfPercentage, 10);
                 if (isNaN(pct) || pct < 1 || pct > 99) {
                    validationErrors.vpfPercentage = 'Percentage must be between 1 and 99.';
                 }
              }
           }
        }

        if (statutoryDeductions.nps) {
           if (npsType === 'amount') {
              if (!npsAmount) {
                 validationErrors.npsAmount = 'Fixed Amount is required.';
              } else {
                 const amt = parseInt(npsAmount, 10);
                 if (isNaN(amt) || amt < 1 || amt > 999999) {
                    validationErrors.npsAmount = 'Fixed Amount must be between 1 and 999999.';
                 }
              }
           } else {
              if (!npsPercentage) {
                 validationErrors.npsPercentage = 'Percentage is required.';
              } else {
                 const pct = parseInt(npsPercentage, 10);
                 if (isNaN(pct) || pct < 1 || pct > 99) {
                    validationErrors.npsPercentage = 'Percentage must be between 1 and 99.';
                 }
              }
           }
        }

       if (Object.keys(validationErrors).length > 0) {
          setErrors(validationErrors);
          
          if (validationErrors.effectiveFrom) {
             document.getElementById('effective-from-field-main')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else if (validationErrors.pranNumber) {
             document.getElementById('pran-number-field')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else if (validationErrors.vpfAmount || validationErrors.vpfPercentage) {
             document.getElementById('vpf-config-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else if (validationErrors.npsAmount || validationErrors.npsPercentage) {
             document.getElementById('nps-config-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          return;
       }

       setErrors({});

      setIsSaving(true);
      try {
         // 1. Fetch current EID/Company if needed
         const { data: currentEmp } = await supabase.from('employees').select('eid, company_id').eq('id', employeeId).single();

         // 2. Prepare employee updates
         const updates = {
            id: employeeId,
            eid: currentEmp?.eid,
            company_id: currentEmp?.company_id,
            name: fullName,
            designation,
            department,
            business_unit: businessUnit,
            join_date: joiningDate || null,
            location,
            bank_account_no: accountNumber,
            bank_ifsc: ifscCode,
            bank_name: bankName,
            bank_branch: branchName,
            pan_no: panNumber,
            aadhaar_no: aadhaarNumber,
            uan_no: uanNumber,
            ctc: ctc.toString(),
            annual_gross: (manualAnnualGross !== null ? manualAnnualGross : activeSalary.annualGross).toString(),
            tax_regime: regime,
            salary_structure_id: selectedStructureId || null,
            effective_date: effectiveFrom || null,
            salary_pay_mode: bankPayMode,
            last_updated_by: 'HR Manager'
         };

         // 3. Save main employee data
         const { error: empError } = await supabase
            .from('employees')
            .upsert(updates);

         if (empError) throw empError;

         // 4. Save statutory deductions to operational_config
         const { error: configError } = await supabase
            .from('operational_config')
            .upsert({
               config_key: `emp_statutory:${employeeId}`,
               config_value: { 
                  ...statutoryDeductions, 
                  lwf: false,
                  arrears_payout_month: arrearsPayoutDate,
                  appraisal_month: appraisalMonth,
                  pf_no: pfNumber,
                  esi_no: esiNumber,
                  pran_no: pranNumber,
                  salary_input_basis: salaryInputBasis,
                  vpfAmount,
                  vpfPercentage,
                  vpfEffectiveFrom,
                  npsType,
                  npsAmount,
                  npsPercentage,
                  componentOverrides,
                  additionalComponents
               },
               updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });

         if (configError) throw configError;

         // 5. Append snapshot to emp_salary_history if salary/structure/effectiveFrom exists
         if (employeeId && ctc > 0) {
            try {
               const { data: existingHist } = await supabase
                  .from('operational_config')
                  .select('config_value')
                  .eq('config_key', `emp_salary_history:${employeeId}`)
                  .maybeSingle();

               const prevVersions: any[] = Array.isArray(existingHist?.config_value?.versions)
                  ? existingHist.config_value.versions
                  : [];

               const newSnapshot = {
                  id: `ver-${Date.now()}`,
                  effectiveDate: effectiveFrom || new Date().toISOString().slice(0, 10),
                  structureName: salaryStructures.find(s => s.id === selectedStructureId)?.name || 'Standard Salary Structure',
                  totalCtc: ctc,
                  earnings: activeSalary.earnings.map((e: any) => ({
                     name: e.name,
                     monthly: Math.round(e.monthly),
                     annual: Math.round(e.annual)
                  })),
                  employeeDeductions: activeSalary.employeeDeductions.map((d: any) => ({
                     name: d.name,
                     monthly: Math.round(d.monthly),
                     annual: Math.round(d.annual)
                  })),
                  employerContributions: activeSalary.employerContributions.map((c: any) => ({
                     name: c.name,
                     monthly: Math.round(c.monthly),
                     annual: Math.round(c.annual)
                  })),
                  updatedAt: new Date().toISOString()
               };

               const deduped = prevVersions.filter(
                  (v: any) => !(v.effectiveDate === newSnapshot.effectiveDate && Number(v.totalCtc) === Number(newSnapshot.totalCtc))
               );

               await supabase
                  .from('operational_config')
                  .upsert({
                     config_key: `emp_salary_history:${employeeId}`,
                     config_value: { versions: [newSnapshot, ...deduped].slice(0, 20) },
                     updated_at: new Date().toISOString()
                  }, { onConflict: 'config_key' });
            } catch (histErr) {
               console.warn('Could not save salary history snapshot:', histErr);
            }
         }

         if (onBack) onBack();
      } catch (error: any) {
         console.error('Detailed Save Error:', error);
         alert(`Failed to save changes: ${error.message || 'Unknown error'}. Please check console.`);
      } finally {
         setIsSaving(false);
      }
   };

   const formatStagingDate = (dateStr: string) => {
      if (!dateStr) return '-';
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      const day = String(date.getDate()).padStart(2, '0');
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const month = monthNames[date.getMonth()];
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
   };

   const formatCurrency = (amount: number) => {
      return Math.round(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
   };

   const totalEmprMonthly = activeSalary.employerContributions.reduce((sum: number, c: any) => sum + Math.round(c.monthly || 0), 0);
   const totalEmprAnnual = activeSalary.employerContributions.reduce((sum: number, c: any) => sum + Math.round(c.annual || 0), 0);

   return (
      <>
      <div className="min-h-full bg-[#F2F4F7] flex flex-col animate-in fade-in duration-200">
         {/* Staging Breadcrumb Strip */}
         <div className="bg-white border-b border-[#EAECF0] px-6 py-3 flex items-center gap-2 text-[13px] text-[#667085]">
            <button
               type="button"
               onClick={onBackToList || onBack}
               className="hover:text-[#3538CD] transition-colors cursor-pointer flex items-center"
               title="Employees Compensation"
            >
               <Home size={15} />
            </button>
            <span className="text-[#D0D5DD]">&gt;</span>
            <button
               type="button"
               onClick={onBackToList || onBack}
               className="hover:text-[#3538CD] transition-colors cursor-pointer font-medium"
            >
               Employees Compensation
            </button>
            <span className="text-[#D0D5DD]">&gt;</span>
            <span className="text-[#444CE7] font-medium">
               {isReadOnly ? 'View Payroll Profile' : 'Edit Payroll Profile'}
            </span>
         </div>

         {/* Main Body */}
         <div className="p-6 space-y-5 max-w-[1600px] w-full mx-auto">
            {/* Page Header Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
               <h1 className="text-[19px] font-semibold text-[#101828]">
                  {isReadOnly ? 'Payroll Profile - ' : 'Edit Payroll Profile - '}
                  <span className="text-[#444CE7]">
                     {isLoading ? 'Loading...' : `${fullName} (${employeeCode || '---'})`}
                  </span>
               </h1>

               <div className="flex items-center gap-2.5">
                  {!isReadOnly ? (
                     <>
                        <button
                           type="button"
                           onClick={onBack}
                           className="px-4 py-2 bg-white border border-[#D0D5DD] text-[#344054] rounded-lg hover:bg-[#F9FAFB] font-medium text-[13.5px] transition-colors cursor-pointer shadow-2xs"
                        >
                           Cancel
                        </button>
                        <button
                           type="button"
                           onClick={handleSave}
                           disabled={isSaving}
                           className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg font-medium text-[13.5px] shadow-2xs transition-colors disabled:opacity-60 cursor-pointer"
                        >
                           {isSaving ? 'Saving...' : 'Save Changes'}
                        </button>
                     </>
                  ) : (
                     <button
                        type="button"
                        onClick={onBack}
                        className="px-4 py-2 bg-white border border-[#D0D5DD] text-[#344054] rounded-lg hover:bg-[#F9FAFB] font-medium text-[13.5px] transition-colors cursor-pointer"
                     >
                        Close View
                     </button>
                  )}
               </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
               {/* LEFT COLUMN */}
               <div className="xl:col-span-7 space-y-5">
                  {/* Card 1: Compact Employee Summary Strip */}
                  <div className="bg-white rounded-xl border border-[#EAECF0] px-5 py-4 shadow-2xs">
                     <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-full bg-[#8098F9] text-white flex items-center justify-center font-semibold text-sm shrink-0">
                           {`${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase() || 'E'}
                        </div>
                        <div className="flex-1 min-w-0">
                           <div className="flex flex-wrap items-center gap-2 mb-2">
                              <span className="text-[14px] font-semibold text-[#101828]">
                                 {fullName} <span className="text-[#667085] font-normal">({employeeCode || '---'})</span>
                              </span>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6] text-[11px] font-medium">
                                 <span className="w-1.5 h-1.5 rounded-full bg-[#17B26A]"></span>
                                 Confirmed
                              </span>
                           </div>
                           <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-[12.5px]">
                              <div>
                                 <div className="text-[#667085] text-[11.5px]">Department</div>
                                 <div className="font-medium text-[#101828] mt-0.5">{department || '-'}</div>
                              </div>
                              <div>
                                 <div className="text-[#667085] text-[11.5px]">Designation</div>
                                 <div className="font-medium text-[#101828] mt-0.5">{designation || '-'}</div>
                              </div>
                              <div>
                                 <div className="text-[#667085] text-[11.5px]">Business Unit</div>
                                 <div className="font-medium text-[#101828] mt-0.5">{businessUnit || 'CollabCRM'}</div>
                              </div>
                              <div>
                                 <div className="text-[#667085] text-[11.5px]">Date of Joining</div>
                                 <div className="font-medium text-[#101828] mt-0.5">{formatStagingDate(joiningDate)}</div>
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Card 2: Salary Information */}
                  <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden">
                     <div className="px-5 py-3.5 border-b border-[#EAECF0] flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2.5">
                           <h3 className="text-[15px] font-semibold text-[#101828]">Salary Information</h3>
                           <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6] text-[11px] font-medium">
                              Current
                           </span>
                        </div>
                        <div className="flex items-center gap-3 text-[12px]">
                           <span className="text-[#667085] italic">
                              (Last updated by {employeeRawData?.last_updated_by || 'Super User'} on 25/Dec/2026, 03:53 PM)
                           </span>
                           <button
                              type="button"
                              onClick={() => setIsHistoryDrawerOpen(true)}
                              className="text-[#444CE7] hover:text-[#3538CD] font-medium underline underline-offset-2 cursor-pointer"
                           >
                              View History
                           </button>
                        </div>
                     </div>

                     <div className="p-5 space-y-5">
                        {showSalaryAlert && !selectedStructureId && (
                           <div className="px-3.5 py-2.5 bg-[#FFFAEB] border border-[#FEDF89] rounded-lg flex items-center justify-between gap-3 text-[#B54708]">
                              <div className="flex items-center gap-2 text-[12.5px] font-medium">
                                 <Info size={15} className="shrink-0" />
                                 <span>Select a Salary Structure and enter Annual CTC to calculate salary breakup.</span>
                              </div>
                              <button
                                 type="button"
                                 onClick={() => setShowSalaryAlert(false)}
                                 className="text-[#B54708] hover:bg-[#FEF0C7] p-1 rounded cursor-pointer"
                              >
                                 <X size={14} />
                              </button>
                           </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           {/* Salary Structure * */}
                           <div>
                              <label className="block text-[12.5px] font-medium text-[#667085] mb-1.5">
                                 Salary Structure {!isReadOnly && <span className="text-[#F04438]">*</span>}
                              </label>
                              {isReadOnly ? (
                                 <div className="w-full px-3 py-2 border border-[#EAECF0] rounded-lg text-[13.5px] text-[#101828] bg-[#F9FAFB]">
                                    {salaryStructures.find(s => s.id === selectedStructureId)?.name || 'Not Assigned'}
                                 </div>
                              ) : (
                                 <div className="relative">
                                    <select
                                       value={selectedStructureId}
                                       onChange={(e) => setSelectedStructureId(e.target.value)}
                                       className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] bg-white focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] appearance-none pr-8"
                                    >
                                       <option value="">Select Structure</option>
                                       {getFilteredStructures().map(s => (
                                          <option key={s.id} value={s.id}>{s.name}</option>
                                       ))}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" size={16} />
                                 </div>
                              )}
                           </div>

                           {/* Annual CTC (₹) * */}
                           <div>
                              <label className="block text-[12.5px] font-medium text-[#667085] mb-1.5">
                                 Annual CTC (₹) {!isReadOnly && <span className="text-[#F04438]">*</span>}
                              </label>
                              <input
                                 type="text"
                                 value={ctc ? ctc.toLocaleString('en-IN') : ''}
                                 disabled={isReadOnly || salaryInputBasis === 'Gross'}
                                 onChange={(e) => {
                                    const rawDigits = e.target.value.replace(/[^0-9]/g, '');
                                    const val = parseInt(rawDigits, 10) || 0;
                                    setCtc(val);
                                    setManualAnnualGross(null);
                                    setSalaryStructure(null);
                                    setComponentOverrides({});
                                 }}
                                 placeholder="Enter Annual CTC"
                                 className={`w-full px-3 py-2 text-[13.5px] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] ${
                                    isReadOnly || salaryInputBasis === 'Gross'
                                       ? 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0] cursor-not-allowed'
                                       : 'text-[#101828] bg-white border-[#D0D5DD]'
                                 }`}
                              />
                           </div>

                           {/* Effective From * */}
                           <div id="effective-from-field-main">
                              <label className="block text-[12.5px] font-medium text-[#667085] mb-1.5">
                                 Effective From {!isReadOnly && <span className="text-[#F04438]">*</span>}
                              </label>
                              <div className="relative">
                                 <select
                                    value={formatMonthLabel(effectiveFrom)}
                                    disabled={isReadOnly}
                                    onChange={(e) => {
                                       const chosen = e.target.value;
                                       setEffectiveFrom(toIsoMonthStart(chosen));
                                       if (chosen && !arrearsPayoutDate) {
                                          setArrearsPayoutDate(chosen);
                                       }
                                       if (errors.effectiveFrom) setErrors({});
                                    }}
                                    className={`w-full px-3 py-2 pr-10 text-[13.5px] bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 appearance-none transition-all ${
                                       isReadOnly
                                          ? 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]'
                                          : errors.effectiveFrom
                                          ? 'border-[#F04438] text-[#101828]'
                                          : 'border-[#D0D5DD] text-[#101828] focus:border-[#444CE7]'
                                    }`}
                                 >
                                    <option value="">Select Month</option>
                                    {EFFECTIVE_MONTHS.map(month => (
                                       <option key={month} value={month}>{month}</option>
                                    ))}
                                 </select>
                                 {!isReadOnly && effectiveFrom ? (
                                    <button
                                       type="button"
                                       onClick={() => setEffectiveFrom('')}
                                       className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828] p-0.5 cursor-pointer"
                                       title="Clear Effective From"
                                    >
                                       <X size={14} />
                                    </button>
                                 ) : (
                                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" />
                                 )}
                              </div>
                              {errors.effectiveFrom && <p className="text-[11px] text-[#F04438] font-medium mt-1">{errors.effectiveFrom}</p>}
                           </div>

                           {/* Arrears Payout Month * */}
                           <div>
                              <label className="block text-[12.5px] font-medium text-[#667085] mb-1.5">
                                 Arrears Payout Month {!isReadOnly && <span className="text-[#F04438]">*</span>}
                              </label>
                              <div className="relative">
                                 <select
                                    value={arrearsPayoutDate || formatMonthLabel(effectiveFrom)}
                                    onChange={(e) => setArrearsPayoutDate(e.target.value)}
                                    disabled={isReadOnly}
                                    className="w-full px-3 py-2 text-[13.5px] text-[#475467] bg-[#F2F4F7] border border-[#EAECF0] rounded-lg focus:outline-none appearance-none"
                                 >
                                    <option value="">Select Payout Month</option>
                                    {EFFECTIVE_MONTHS.map(month => (
                                       <option key={month} value={month}>{month}</option>
                                    ))}
                                 </select>
                              </div>
                           </div>
                        </div>

                        {/* Applicable Statutory Deductions */}
                        <div className="pt-2">
                           <label className="block text-[12.5px] font-medium text-[#667085] mb-3">
                              Applicable Statutory Deductions
                           </label>
                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
                              {[
                                 { id: 'providentFund', label: 'Provident Fund', sub: '(12% each of Basic Salary, House Rent Allowance)' },
                                 { id: 'esi', label: 'ESI', sub: '(Employee 0.75%, Employer 3.25% of Basic Salary)' },
                                 { id: 'gratuity', label: 'Gratuity', sub: '(4.81% of Basic Salary, House Rent Allowance)' },
                                 { id: 'nps', label: 'NPS', sub: '(Applicable on: Basic Salary)' },
                                 { id: 'vpf', label: 'Voluntary Provident Fund (VPF)', sub: '(Employee contribution above statutory PF)' }
                              ].filter(comp => {
                                  if (comp.id === 'vpf') {
                                     const pfSettings = statutorySettings?.pf_settings;
                                     return (pfSettings?.enablePf ?? true) && !!pfSettings?.isVpfApplicable;
                                  }
                                  return true;
                               }).map((comp) => {
                                   const isDisabled = isReadOnly || (comp.id === 'vpf' && !statutoryDeductions.providentFund);
                                   const isChecked = !!statutoryDeductions[comp.id as keyof typeof statutoryDeductions];
                                   return (
                                     <label key={comp.id} className={`flex items-start gap-2.5 group ${isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
                                        <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 border transition-colors ${
                                           isChecked
                                              ? 'bg-[#444CE7] border-[#444CE7] text-white'
                                              : 'bg-white border-[#D0D5DD] group-hover:border-[#8098F9]'
                                        }`}>
                                           {isChecked && (
                                              <svg viewBox="0 0 12 12" className="w-2.5 h-2.5" fill="none">
                                                 <path d="M2.5 6L5 8.5L9.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                              </svg>
                                           )}
                                        </div>
                                        <input
                                           type="checkbox"
                                           className="hidden"
                                           checked={isChecked}
                                           disabled={isDisabled}
                                           onChange={() => {
                                              if (!isDisabled) {
                                                 setStatutoryDeductions(prev => {
                                                    const nextVal = !prev[comp.id as keyof typeof statutoryDeductions];
                                                    if (comp.id === 'providentFund' && !nextVal) {
                                                        setVpfAmount('');
                                                        setVpfPercentage('');
                                                        setVpfEffectiveFrom('');
                                                        setVpfType('amount');
                                                        return { ...prev, providentFund: false, vpf: false };
                                                    }
                                                    if (comp.id === 'vpf' && !nextVal) {
                                                        setVpfAmount('');
                                                        setVpfPercentage('');
                                                        setVpfEffectiveFrom('');
                                                        setVpfType('amount');
                                                    }
                                                    if (comp.id === 'nps' && !nextVal) {
                                                        setNpsAmount('');
                                                        setNpsPercentage('');
                                                        setNpsType('amount');
                                                    }
                                                    return { ...prev, [comp.id]: nextVal };
                                                 });
                                              }
                                           }}
                                        />
                                        <div className="leading-snug">
                                           <div className="text-[13.5px] font-medium text-[#101828]">{comp.label}</div>
                                           <div className="text-[11.5px] text-[#667085] mt-0.5">{comp.sub}</div>
                                        </div>
                                     </label>
                                   );
                                })}
                           </div>

                           {/* VPF Extra Config */}
                           {((statutorySettings?.pf_settings?.enablePf ?? true) && !!statutorySettings?.pf_settings?.isVpfApplicable) && statutoryDeductions.vpf && (
                              <div id="vpf-config-container" className="mt-5 pt-4 border-t border-[#EAECF0] space-y-3">
                                 <h4 className="text-[12.5px] font-semibold text-[#344054]">Voluntary Provident Fund (VPF) Configuration <span className="text-[#F04438]">*</span></h4>
                                 <div className="flex gap-6">
                                    <label className="flex items-center gap-2 cursor-pointer text-[13px] text-[#344054]">
                                       <input type="radio" name="vpfType" checked={vpfType === 'amount'} onChange={() => { setVpfType('amount'); setVpfPercentage(''); }} disabled={isReadOnly} className="accent-[#444CE7]" />
                                       Fixed amount (monthly)
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer text-[13px] text-[#344054]">
                                       <input type="radio" name="vpfType" checked={vpfType === 'percentage'} onChange={() => { setVpfType('percentage'); setVpfAmount(''); }} disabled={isReadOnly} className="accent-[#444CE7]" />
                                       Percentage (%)
                                    </label>
                                 </div>
                                 <div className="max-w-xs">
                                    {vpfType === 'amount' ? (
                                       <input type="text" value={vpfAmount} onChange={e => setVpfAmount(e.target.value.replace(/[^0-9]/g, ''))} disabled={isReadOnly} placeholder="Enter fixed monthly amount" className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px]" />
                                    ) : (
                                       <input type="text" value={vpfPercentage} onChange={e => setVpfPercentage(e.target.value.replace(/[^0-9]/g, ''))} disabled={isReadOnly} placeholder="Enter percentage (%)" className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px]" />
                                    )}
                                    {(errors.vpfAmount || errors.vpfPercentage) && <p className="text-[11px] text-[#F04438] mt-1">{errors.vpfAmount || errors.vpfPercentage}</p>}
                                 </div>
                              </div>
                           )}

                           {/* NPS Extra Config */}
                           {statutoryDeductions.nps && (
                              <div id="nps-config-container" className="mt-5 pt-4 border-t border-[#EAECF0] space-y-3">
                                 <h4 className="text-[12.5px] font-semibold text-[#344054]">National Pension System (NPS) Configuration <span className="text-[#F04438]">*</span></h4>
                                 <div className="flex gap-6">
                                    <label className="flex items-center gap-2 cursor-pointer text-[13px] text-[#344054]">
                                       <input type="radio" name="npsType" checked={npsType === 'amount'} onChange={() => { setNpsType('amount'); setNpsPercentage(''); }} disabled={isReadOnly} className="accent-[#444CE7]" />
                                       Fixed amount (monthly)
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer text-[13px] text-[#344054]">
                                       <input type="radio" name="npsType" checked={npsType === 'percentage'} onChange={() => { setNpsType('percentage'); setNpsAmount(''); }} disabled={isReadOnly} className="accent-[#444CE7]" />
                                       Percentage (%)
                                    </label>
                                 </div>
                                 <div className="max-w-xs">
                                    {npsType === 'amount' ? (
                                       <input type="text" value={npsAmount} onChange={e => setNpsAmount(e.target.value.replace(/[^0-9]/g, ''))} disabled={isReadOnly} placeholder="Enter fixed monthly amount" className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px]" />
                                    ) : (
                                       <input type="text" value={npsPercentage} onChange={e => setNpsPercentage(e.target.value.replace(/[^0-9]/g, ''))} disabled={isReadOnly} placeholder="Enter percentage (%)" className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px]" />
                                    )}
                                    {(errors.npsAmount || errors.npsPercentage) && <p className="text-[11px] text-[#F04438] mt-1">{errors.npsAmount || errors.npsPercentage}</p>}
                                 </div>
                              </div>
                           )}
                        </div>
                     </div>
                  </div>

                  {/* Card 3: Profile Details (with 3 nested bordered sections) */}
                  <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden">
                     <div className="px-5 py-3.5 border-b border-[#EAECF0] flex items-center justify-between gap-3 flex-wrap">
                        <h3 className="text-[15px] font-semibold text-[#101828]">Profile Details</h3>
                        <span className="text-[12px] text-[#667085] italic">
                           (Last updated by {employeeRawData?.last_updated_by || 'Super User'} on 24/Dec/2026, 03:11 PM)
                        </span>
                     </div>

                     <div className="p-5 space-y-5">
                        {/* Nested 1: Bank Information */}
                        <div className="border border-[#EAECF0] rounded-xl overflow-hidden">
                           <div className="px-4 py-3 border-b border-[#EAECF0] bg-white">
                              <h4 className="text-[13.5px] font-semibold text-[#101828]">Bank Information</h4>
                           </div>
                           <div className="p-4 space-y-4">
                              <div>
                                 <label className="block text-[12px] font-medium text-[#667085] mb-2">
                                    Salary Pay Mode {!isReadOnly && <span className="text-[#F04438]">*</span>}
                                 </label>
                                 <div className="flex flex-wrap gap-6">
                                    {(['Online Transfer', 'Cash', 'Cheque'] as const).map((mode) => (
                                       <label key={mode} className="flex items-center gap-2 cursor-pointer">
                                          <div
                                             onClick={() => !isReadOnly && setBankPayMode(mode)}
                                             className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                                                bankPayMode === mode ? 'border-[#444CE7]' : 'border-[#D0D5DD]'
                                             }`}
                                          >
                                             {bankPayMode === mode && <div className="w-2 h-2 rounded-full bg-[#444CE7]" />}
                                          </div>
                                          <input type="radio" className="hidden" checked={bankPayMode === mode} onChange={() => !isReadOnly && setBankPayMode(mode)} />
                                          <span className="text-[13px] text-[#101828]">{mode}</span>
                                       </label>
                                    ))}
                                 </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                 <div>
                                    <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                       Account Number {!isReadOnly && bankPayMode === 'Online Transfer' && <span className="text-[#F04438]">*</span>}
                                    </label>
                                    <input
                                       type="text"
                                       value={accountNumber}
                                       onChange={(e) => setAccountNumber(e.target.value)}
                                       disabled={isReadOnly}
                                       className={`w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] ${isReadOnly ? 'bg-[#F9FAFB]' : 'bg-white'}`}
                                    />
                                 </div>
                                 <div>
                                    <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                       IFSC Code {!isReadOnly && bankPayMode === 'Online Transfer' && <span className="text-[#F04438]">*</span>}
                                    </label>
                                    <input
                                       type="text"
                                       value={ifscCode}
                                       onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                                       disabled={isReadOnly}
                                       className={`w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] uppercase focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] ${isReadOnly ? 'bg-[#F9FAFB]' : 'bg-white'}`}
                                    />
                                 </div>
                                 <div>
                                    <label className="block text-[12px] font-medium text-[#667085] mb-1.5">Bank Name</label>
                                    <input
                                       type="text"
                                       value={bankName}
                                       onChange={(e) => setBankName(e.target.value)}
                                       disabled={isReadOnly}
                                       className="w-full px-3 py-2 border border-[#EAECF0] bg-[#F2F4F7] rounded-lg text-[13.5px] text-[#344054] focus:outline-none"
                                    />
                                 </div>
                                 <div>
                                    <label className="block text-[12px] font-medium text-[#667085] mb-1.5">Branch</label>
                                    <input
                                       type="text"
                                       value={branchName}
                                       onChange={(e) => setBranchName(e.target.value)}
                                       disabled={isReadOnly}
                                       className="w-full px-3 py-2 border border-[#EAECF0] bg-[#F2F4F7] rounded-lg text-[13.5px] text-[#344054] focus:outline-none"
                                    />
                                 </div>
                              </div>
                           </div>
                        </div>

                        {/* Nested 2: Statutory & Tax Compliance */}
                        <div className="border border-[#EAECF0] rounded-xl overflow-hidden">
                           <div className="px-4 py-3 border-b border-[#EAECF0] bg-white">
                              <h4 className="text-[13.5px] font-semibold text-[#101828]">Statutory & Tax Compliance</h4>
                           </div>
                           <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                 <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                    PAN Number {!isReadOnly && <span className="text-[#F04438]">*</span>}
                                 </label>
                                 <input
                                    type="text"
                                    value={panNumber}
                                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                                    disabled={isReadOnly}
                                    className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] uppercase focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7]"
                                 />
                              </div>
                              <div>
                                 <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                    Aadhaar Number {!isReadOnly && <span className="text-[#F04438]">*</span>}
                                 </label>
                                 <input
                                    type="text"
                                    value={aadhaarNumber}
                                    onChange={(e) => setAadhaarNumber(e.target.value)}
                                    disabled={isReadOnly}
                                    className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7]"
                                 />
                              </div>
                              <div>
                                 <label className="block text-[12px] font-medium text-[#667085] mb-1.5">PF Number</label>
                                 <input
                                    type="text"
                                    value={pfNumber}
                                    onChange={(e) => setPfNumber(e.target.value.toUpperCase())}
                                    disabled={isReadOnly}
                                    className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] uppercase focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7]"
                                 />
                              </div>
                              <div>
                                 <label className="block text-[12px] font-medium text-[#667085] mb-1.5">UAN Number</label>
                                 <input
                                    type="text"
                                    value={uanNumber}
                                    onChange={(e) => setUanNumber(e.target.value)}
                                    disabled={isReadOnly}
                                    className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7]"
                                 />
                              </div>
                              <div>
                                 <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                    ESI Number {!isReadOnly && <span className="text-[#F04438]">*</span>}
                                 </label>
                                 <input
                                    type="text"
                                    value={esiNumber}
                                    onChange={(e) => {
                                       const cleanVal = e.target.value.replace(/\D/g, '');
                                       if (cleanVal.length <= 10) setEsiNumber(cleanVal);
                                    }}
                                    disabled={isReadOnly}
                                    className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7]"
                                 />
                              </div>
                              <div>
                                 <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                    Tax Regime {!isReadOnly && <span className="text-[#F04438]">*</span>}
                                 </label>
                                 <div className="relative">
                                    <select
                                       value={regime}
                                       onChange={(e) => setRegime(e.target.value)}
                                       disabled={isReadOnly}
                                       className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] bg-white focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] appearance-none pr-8"
                                    >
                                       <option value="New Regime">New Regime</option>
                                       <option value="New Regime (2025)">New Regime (2025)</option>
                                       <option value="Old Regime">Old Regime</option>
                                    </select>
                                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" />
                                 </div>
                              </div>
                              <div id="pran-number-field" className="sm:col-span-2 max-w-[calc(50%-8px)]">
                                 <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                    PRAN Number {!isReadOnly && userRole === 'HR_MANAGER' && statutoryDeductions.nps && <span className="text-[#F04438]">*</span>}
                                 </label>
                                 <input
                                    type="text"
                                    value={pranNumber}
                                    onChange={(e) => {
                                       const cleanVal = e.target.value.replace(/\D/g, '');
                                       if (cleanVal.length <= 12) {
                                          setPranNumber(cleanVal);
                                          if (errors.pranNumber) {
                                             setErrors(prev => { const { pranNumber: _p, ...rest } = prev; return rest; });
                                          }
                                       }
                                    }}
                                    disabled={isReadOnly}
                                    className={`w-full px-3 py-2 border rounded-lg text-[13.5px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] ${errors.pranNumber ? 'border-[#F04438]' : 'border-[#D0D5DD]'}`}
                                 />
                                 {errors.pranNumber && <p className="text-[11px] text-[#F04438] mt-1">{errors.pranNumber}</p>}
                              </div>
                           </div>
                        </div>

                        {/* Nested 3: General Information */}
                        <div className="border border-[#EAECF0] rounded-xl overflow-hidden">
                           <div className="px-4 py-3 border-b border-[#EAECF0] bg-white">
                              <h4 className="text-[13.5px] font-semibold text-[#101828]">General Information</h4>
                           </div>
                           <div className="p-4">
                              <div className="max-w-[calc(50%-8px)]">
                                 <label className="block text-[12px] font-medium text-[#667085] mb-1.5">
                                    Appraisal Month {!isReadOnly && <span className="text-[#F04438]">*</span>}
                                 </label>
                                 <div className="relative">
                                    <select
                                       value={appraisalMonth}
                                       onChange={(e) => setAppraisalMonth(e.target.value)}
                                       disabled={isReadOnly}
                                       className="w-full px-3 py-2 border border-[#D0D5DD] rounded-lg text-[13.5px] text-[#101828] bg-white focus:outline-none focus:ring-2 focus:ring-[#444CE7]/20 focus:border-[#444CE7] appearance-none pr-8"
                                    >
                                       <option value="">Select Month</option>
                                       {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map(m => (
                                          <option key={m} value={m}>{m}</option>
                                       ))}
                                    </select>
                                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] pointer-events-none" />
                                 </div>
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>
               </div>

               {/* RIGHT COLUMN: Sticky Salary Structure Breakup */}
               <div className="xl:col-span-5">
                  <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs overflow-hidden xl:sticky xl:top-4">
                     <div className="px-5 py-3.5 border-b border-[#EAECF0] flex items-center justify-between bg-white">
                        <h3 className="text-[15px] font-semibold text-[#101828]">Salary Structure</h3>
                        {!isReadOnly && (
                           <div className="flex items-center gap-3">
                              <div className="flex items-center gap-2">
                                 <button
                                    type="button"
                                    onClick={() => setIsSalaryStructureEditable(!isSalaryStructureEditable)}
                                    className={`w-9 h-5 rounded-full p-0.5 transition-all flex items-center cursor-pointer ${
                                       isSalaryStructureEditable ? 'bg-[#444CE7] justify-end' : 'bg-[#D0D5DD] justify-start'
                                    }`}
                                    title={isSalaryStructureEditable ? 'Disable Editing' : 'Enable Editing'}
                                 >
                                    <div className="w-4 h-4 rounded-full bg-white shadow-xs" />
                                 </button>
                                 <span className="text-[13px] font-medium text-[#344054]">Edit Mode</span>
                              </div>
                              <button
                                 type="button"
                                 onClick={() => {
                                    const result = calculateSalary(ctc);
                                    setSalaryStructure(result);
                                    setComponentOverrides({});
                                 }}
                                 className="px-4 py-1.5 bg-[#444CE7] hover:bg-[#3538CD] text-white rounded-lg text-[13px] font-medium shadow-2xs transition-colors cursor-pointer"
                              >
                                 Calculate
                              </button>
                           </div>
                        )}
                     </div>

                     <div className="px-5 py-3 overflow-x-auto">
                        <table className="w-full text-[13px] border-collapse">
                           <thead>
                              <tr className="border-b border-[#EAECF0] text-[#667085]">
                                 <th className="py-2.5 text-left font-medium">Components</th>
                                 <th className="py-2.5 text-right font-medium w-28">Monthly</th>
                                 <th className="py-2.5 text-right font-medium w-32">Annual</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-[#F2F4F7]">
                              {/* Earnings */}
                              <tr>
                                 <td colSpan={3} className="pt-3 pb-1.5 text-[12.5px] font-medium italic text-[#101828]">
                                    Earnings
                                 </td>
                              </tr>
                              {activeSalary.earnings.map((comp: any, idx: number) => {
                                 const overrideAnnual = componentOverrides[comp.name];
                                 const displayAnnual = overrideAnnual !== undefined ? overrideAnnual : Math.round(comp.annual);
                                 const displayMonthly = Math.round(displayAnnual / 12);
                                 return (
                                    <tr key={idx}>
                                       <td className="py-2.5 text-[#344054]">{comp.name}</td>
                                       <td className="py-2.5 text-right text-[#101828] tabular-nums">₹ {formatCurrency(displayMonthly)}</td>
                                       <td className="py-2.5 text-right text-[#101828] font-medium tabular-nums">
                                          {!isReadOnly && isSalaryStructureEditable && comp.name.toLowerCase() !== 'special allowance' ? (
                                             <input
                                                type="number"
                                                value={displayAnnual}
                                                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                                   setComponentOverrides(prev => ({ ...prev, [comp.name]: parseInt(e.target.value, 10) || 0 }))
                                                }
                                                className="w-28 text-right px-2 py-1 border border-[#D0D5DD] rounded text-[12.5px] focus:outline-none focus:border-[#444CE7]"
                                             />
                                          ) : (
                                             <>₹ {formatCurrency(displayAnnual)}</>
                                          )}
                                       </td>
                                    </tr>
                                 );
                              })}
                              {additionalComponents.filter(c => c.type === 'Earning').map((comp) => (
                                 <tr key={`extra-earn-${comp.id}`} className="bg-[#F5F8FF]/50">
                                    <td className="py-2.5 text-[#344054] flex items-center gap-1.5">
                                       {comp.name}
                                       {!isReadOnly && (
                                          <button type="button" onClick={() => setAdditionalComponents(prev => prev.filter(c => c.id !== comp.id))} className="text-[#F04438] cursor-pointer">
                                             <X size={12} />
                                          </button>
                                       )}
                                    </td>
                                    <td className="py-2.5 text-right text-[#101828] tabular-nums">₹ {formatCurrency(comp.amount / 12)}</td>
                                    <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">₹ {formatCurrency(comp.amount)}</td>
                                 </tr>
                              ))}
                              <tr className="border-t border-[#EAECF0]">
                                 <td className="py-3 font-semibold text-[#101828]">Total Gross</td>
                                 <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">
                                    ₹ {formatCurrency(activeSalary.monthlyGross + additionalEarningsMonthly)}
                                 </td>
                                 <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">
                                    ₹ {formatCurrency(activeSalary.annualGross + additionalEarningsMonthly * 12)}
                                 </td>
                              </tr>

                              {/* Deductions (Employee Share) */}
                              {(activeSalary.employeeDeductions.length > 0 || additionalComponents.some(c => c.type === 'Deduction')) && (
                                 <>
                                    <tr className="border-t border-[#EAECF0]">
                                       <td colSpan={3} className="pt-3 pb-1.5 text-[12.5px] font-medium italic text-[#101828]">
                                          Deductions (Employee Share)
                                       </td>
                                    </tr>
                                    {activeSalary.employeeDeductions.map((comp: any, idx: number) => {
                                       const overrideAnnual = componentOverrides[comp.name];
                                       const displayAnnual = overrideAnnual !== undefined ? overrideAnnual : Math.round(comp.annual);
                                       const displayMonthly = Math.round(displayAnnual / 12);
                                       return (
                                          <tr key={`emp-ded-${idx}`}>
                                             <td className="py-2.5 text-[#344054]">{comp.name}</td>
                                             <td className="py-2.5 text-right text-[#101828] tabular-nums">₹ {formatCurrency(displayMonthly)}</td>
                                             <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">
                                                {!isReadOnly && isSalaryStructureEditable ? (
                                                   <input
                                                      type="number"
                                                      value={displayAnnual}
                                                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                                         setComponentOverrides(prev => ({ ...prev, [comp.name]: parseInt(e.target.value, 10) || 0 }))
                                                      }
                                                      className="w-28 text-right px-2 py-1 border border-[#D0D5DD] rounded text-[12.5px] focus:outline-none focus:border-[#444CE7]"
                                                   />
                                                ) : (
                                                   <>₹ {formatCurrency(displayAnnual)}</>
                                                )}
                                             </td>
                                          </tr>
                                       );
                                    })}
                                    {additionalComponents.filter(c => c.type === 'Deduction').map((comp) => (
                                       <tr key={`extra-ded-${comp.id}`} className="bg-[#F5F8FF]/50">
                                          <td className="py-2.5 text-[#344054] flex items-center gap-1.5">
                                             {comp.name}
                                             {!isReadOnly && (
                                                <button type="button" onClick={() => setAdditionalComponents(prev => prev.filter(c => c.id !== comp.id))} className="text-[#F04438] cursor-pointer">
                                                   <X size={12} />
                                                </button>
                                             )}
                                          </td>
                                          <td className="py-2.5 text-right text-[#101828] tabular-nums">₹ {formatCurrency(comp.amount / 12)}</td>
                                          <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">₹ {formatCurrency(comp.amount)}</td>
                                       </tr>
                                    ))}
                                    <tr className="border-t border-[#EAECF0]">
                                       <td className="py-3 font-semibold text-[#F04438]">Total Employee Deductions</td>
                                       <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">
                                          ₹ {formatCurrency(totalDeductionsMonthly + additionalDeductionsMonthly)}
                                       </td>
                                       <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">
                                          ₹ {formatCurrency(totalDeductionsAnnual + additionalDeductionsMonthly * 12)}
                                       </td>
                                    </tr>
                                 </>
                              )}

                              {/* Employer Contributions */}
                              {activeSalary.employerContributions.length > 0 && (
                                 <>
                                    <tr className="border-t border-[#EAECF0]">
                                       <td colSpan={3} className="pt-3 pb-1.5 text-[12.5px] font-medium italic text-[#101828]">
                                          Employer Contributions
                                       </td>
                                    </tr>
                                    {activeSalary.employerContributions.map((comp: any, idx: number) => (
                                       <tr key={`empr-cont-${idx}`}>
                                          <td className="py-2.5 text-[#344054]">{comp.name}</td>
                                          <td className="py-2.5 text-right text-[#101828] tabular-nums">₹ {formatCurrency(comp.monthly)}</td>
                                          <td className="py-2.5 text-right font-medium text-[#101828] tabular-nums">₹ {formatCurrency(comp.annual)}</td>
                                       </tr>
                                    ))}
                                    <tr className="border-t border-[#EAECF0]">
                                       <td className="py-3 font-semibold text-[#F04438]">Total Employer Deductions</td>
                                       <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">₹ {formatCurrency(totalEmprMonthly)}</td>
                                       <td className="py-3 text-right font-semibold text-[#F04438] tabular-nums">₹ {formatCurrency(totalEmprAnnual)}</td>
                                    </tr>
                                 </>
                              )}

                              {/* Bottom Totals */}
                              <tr className="border-t border-[#EAECF0]">
                                 <td className="py-3 font-semibold text-[#101828]">Total CTC</td>
                                 <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">₹ {formatCurrency(ctc / 12)}</td>
                                 <td className="py-3 text-right font-semibold text-[#101828] tabular-nums">₹ {formatCurrency(ctc)}</td>
                              </tr>
                              <tr className="border-t border-[#EAECF0]">
                                 <td className="py-3 font-semibold text-[#17B26A]">Net Pay (Before Tax)</td>
                                 <td className="py-3 text-right font-semibold text-[#17B26A] tabular-nums">₹ {formatCurrency(monthlyTakeHome)}</td>
                                 <td className="py-3 text-right font-semibold text-[#17B26A] tabular-nums">₹ {formatCurrency(monthlyTakeHome * 12)}</td>
                              </tr>
                           </tbody>
                        </table>
                     </div>
                  </div>
               </div>
            </div>
         </div>
      </div>

      {/* Salary Breakup History Slide-over Drawer */}
      <SalaryBreakupDrawer
         isOpen={isHistoryDrawerOpen}
         onClose={() => setIsHistoryDrawerOpen(false)}
         employee={{
            id: employeeId || '',
            name: fullName,
            eid: employeeCode,
            ctc,
            salary_structure_id: selectedStructureId || null,
            effective_date: effectiveFrom || null
         }}
         liveBreakdown={{
            ctc,
            effectiveDate: effectiveFrom,
            structureName: salaryStructures.find(s => s.id === selectedStructureId)?.name,
            earnings: activeSalary.earnings.map((e: any) => ({ name: e.name, monthly: Math.round(e.monthly || 0), annual: Math.round(e.annual || 0) })),
            employeeDeductions: activeSalary.employeeDeductions.map((d: any) => ({ name: d.name, monthly: Math.round(d.monthly || 0), annual: Math.round(d.annual || 0) })),
            employerContributions: activeSalary.employerContributions.map((c: any) => ({ name: c.name, monthly: Math.round(c.monthly || 0), annual: Math.round(c.annual || 0) }))
         }}
      />

      {/* Add Extra Salary Component Modal */}
      {showAddExtraCompModal && (
         <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
               <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-800">Add Extra Salary Component</h2>
                  <button
                     onClick={() => { setShowAddExtraCompModal(false); setSelectedMasterCompId(''); setExtraCompEffectiveFrom(''); setSelectedCompType('Earnings'); setFlatAmountInput(''); }}
                     className="p-2 hover:bg-slate-100 rounded-full"
                  >
                     <X size={18} className="text-slate-500" />
                  </button>
               </div>
               <div className="p-6 space-y-5">
                  <div>
                     <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Component Type</label>
                     <div className="flex rounded-lg border border-slate-200 overflow-hidden">
                        <button
                           onClick={() => { setSelectedCompType('Earnings'); setSelectedMasterCompId(''); }}
                           className={`flex-1 py-2 text-sm font-semibold transition-colors ${selectedCompType === 'Earnings' ? 'bg-emerald-500 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
                        >
                           Earning
                        </button>
                        <button
                           onClick={() => { setSelectedCompType('Deductions'); setSelectedMasterCompId(''); }}
                           className={`flex-1 py-2 text-sm font-semibold transition-colors border-l border-slate-200 ${selectedCompType === 'Deductions' ? 'bg-rose-500 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
                        >
                           Deduction
                        </button>
                     </div>
                  </div>

                  <div>
                     <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Select Component</label>
                     <select
                        value={selectedMasterCompId}
                        onChange={(e) => { setSelectedMasterCompId(e.target.value); setFlatAmountInput(''); }}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 bg-white"
                     >
                        <option value="">-- Select a component --</option>
                        {masterSalaryComps
                           .filter(mc => mc.category === selectedCompType && !additionalComponents.some(ac => ac.id === mc.id))
                           .map(mc => (
                              <option key={mc.id} value={mc.id}>{mc.name}</option>
                           ))
                        }
                     </select>
                  </div>

                  {selectedMasterCompId && (() => {
                     const mc = masterSalaryComps.find(c => c.id === selectedMasterCompId);
                     if (!mc) return null;
                     const isFlat = !mc.calculation || (!mc.calculation.includes('% of') && !mc.calculation.includes('Balancing'));
                     const annual = isFlat
                        ? (parseFloat(flatAmountInput || '0') * 12)
                        : calcExtraCompAmount(mc.calculation || '');
                     return (
                        <div className="space-y-3">
                           <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Formula</label>
                              <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-600">{mc.calculation || 'Flat Amount'}</div>
                           </div>
                           {isFlat ? (
                              <div>
                                 <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                                    Amount (Monthly) <span className="text-rose-500">*</span>
                                 </label>
                                 <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-medium">₹</span>
                                    <input
                                       type="number"
                                       value={flatAmountInput}
                                       onChange={(e) => setFlatAmountInput(e.target.value)}
                                       placeholder="Enter monthly amount"
                                       className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                                    />
                                 </div>
                                 {flatAmountInput && parseFloat(flatAmountInput) > 0 && (
                                    <p className="text-xs text-slate-500 mt-1.5">Annual: ₹ {formatCurrency(Math.round(parseFloat(flatAmountInput) * 12))}</p>
                                 )}
                              </div>
                           ) : (
                              <div>
                                 <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Calculated Amount</label>
                                 <div className="px-3 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm font-bold text-emerald-800 flex justify-between">
                                    <span>₹ {formatCurrency(Math.round(annual / 12))} / month</span>
                                    <span className="text-emerald-600 font-medium">₹ {formatCurrency(Math.round(annual))} / year</span>
                                 </div>
                              </div>
                           )}
                        </div>
                     );
                  })()}

                  <div className="flex gap-3 justify-end pt-2">
                     <button
                        onClick={() => { setShowAddExtraCompModal(false); setSelectedMasterCompId(''); setExtraCompEffectiveFrom(''); setSelectedCompType('Earnings'); setFlatAmountInput(''); }}
                        className="px-4 py-2 text-sm text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                     >
                        Cancel
                     </button>
                     <button
                        onClick={() => {
                           const mc = masterSalaryComps.find(c => c.id === selectedMasterCompId);
                           if (!mc) return;
                           const isFlat = !mc.calculation || (!mc.calculation.includes('% of') && !mc.calculation.includes('Balancing'));
                           const annual = isFlat
                              ? (parseFloat(flatAmountInput || '0') * 12)
                              : calcExtraCompAmount(mc.calculation || '');
                           setAdditionalComponents(prev => [...prev, {
                              id: mc.id,
                              name: mc.name,
                              type: mc.category === 'Earnings' ? 'Earning' : 'Deduction',
                              calculation: mc.calculation || '',
                              amount: annual,
                              effectiveFrom: ''
                           }]);
                           setShowAddExtraCompModal(false);
                           setSelectedMasterCompId('');
                           setFlatAmountInput('');
                        }}
                        disabled={(() => {
                           if (!selectedMasterCompId) return true;
                           const mc = masterSalaryComps.find(c => c.id === selectedMasterCompId);
                           if (!mc) return true;
                           const isFlat = !mc.calculation || (!mc.calculation.includes('% of') && !mc.calculation.includes('Balancing'));
                           return isFlat && (!flatAmountInput || parseFloat(flatAmountInput) <= 0);
                        })()}
                        className="px-4 py-2 text-sm text-white bg-sky-600 rounded-lg hover:bg-sky-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                        Add
                     </button>
                  </div>
               </div>
            </div>
         </div>
      )}
      </>
   );
};

export default EditEmployeeProfile;
