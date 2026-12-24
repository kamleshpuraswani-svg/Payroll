import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  UploadCloud,
  Upload,
  Download,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Eye,
  FileText,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  FileArchive,
  Calendar,
  Building,
  Loader2,
  Users,
  CheckSquare,
  Info,
  FileUp,
  ArrowLeft,
  RotateCcw,
  Send
} from 'lucide-react';
import {
  downloadForm16PartA,
  downloadForm16PartB,
  downloadForm16BothZip
} from './form16PdfGenerator';
import { supabase } from '../services/supabaseClient';

interface Form16Record {
  id: string;
  empId: string;
  empName: string;
  department: string;
  pan: string;
  financialYear: string;
  assessmentYear: string;
  status: 'Ready to Publish' | 'Pending' | 'Published' | 'Failed';
  failureReason?: string;
  partAFileName?: string;
  partBFileName?: string;
  grossSalary: number;
  tdsDeducted: number;
  uploadedAt: string;
  uploadedBy: string;
  businessUnit?: string;
}

const BUSINESS_UNITS_LIST = ['CollabCRM', '300 Minds', 'MindInventory', 'BlueWhale Tech'];

// ---------------------------------------------------------------------------
// Persistence (form16_records): DB rows replace the demo row with the same id
// ---------------------------------------------------------------------------

/** Same label format as the demo data, e.g. "23 Dec 2026, 04:30 PM". */
const nowLabel = () => {
  const d = new Date();
  const date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${date}, ${time}`;
};

const toForm16Row = (r: Form16Record) => ({
  id: r.id,
  emp_id: r.empId,
  emp_name: r.empName,
  department: r.department,
  pan: r.pan,
  financial_year: r.financialYear,
  assessment_year: r.assessmentYear,
  status: r.status,
  failure_reason: r.failureReason ?? null,
  part_a_file_name: r.partAFileName ?? null,
  part_b_file_name: r.partBFileName ?? null,
  gross_salary: r.grossSalary,
  tds_deducted: r.tdsDeducted,
  uploaded_at: r.uploadedAt,
  uploaded_by: r.uploadedBy,
  business_unit: r.businessUnit ?? null,
  updated_at: new Date().toISOString(),
});

const fromForm16Row = (row: any): Form16Record => ({
  id: row.id,
  empId: row.emp_id,
  empName: row.emp_name || '',
  department: row.department || '',
  pan: row.pan || '',
  financialYear: row.financial_year,
  assessmentYear: row.assessment_year || '',
  status: row.status,
  failureReason: row.failure_reason || undefined,
  partAFileName: row.part_a_file_name || undefined,
  partBFileName: row.part_b_file_name || undefined,
  grossSalary: Number(row.gross_salary) || 0,
  tdsDeducted: Number(row.tds_deducted) || 0,
  uploadedAt: row.uploaded_at || '',
  uploadedBy: row.uploaded_by || '',
  businessUnit: row.business_unit || undefined,
});

const INITIAL_RECORDS: Form16Record[] = [
  // FY 2024-25 Records (Top 6 rows contain Ready to Publish, Pending, Published, and all 3 Failed reasons)
  {
    id: 'F16-001',
    empId: 'TF00912',
    empName: 'Priya Sharma',
    department: 'Engineering',
    pan: 'ABCPS1234F',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_ABCPS1234F_2024-25.pdf',
    partBFileName: 'Form16_PartB_ABCPS1234F_2024-25.pdf',
    grossSalary: 1850000,
    tdsDeducted: 145000,
    uploadedAt: '12 Jun 2025, 11:30 AM',
    uploadedBy: 'HR Admin'
  },
  {
    id: 'F16-002',
    empId: 'SU00234',
    empName: 'Neha Kapoor',
    department: 'Design',
    pan: 'CDENK9012H',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Pending',
    partAFileName: 'Form16_PartA_CDENK9012H_2024-25.pdf',
    grossSalary: 1200000,
    tdsDeducted: 68000,
    uploadedAt: '14 Jun 2025, 03:15 PM',
    uploadedBy: 'System'
  },
  {
    id: 'F16-003',
    empId: 'GL87890',
    empName: 'Rohan Desai',
    department: 'Marketing',
    pan: 'DERD3456J',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Published',
    partAFileName: 'Form16_PartA_DERD3456J_2024-25.pdf',
    partBFileName: 'Form16_PartB_DERD3456J_2024-25.pdf',
    grossSalary: 1550000,
    tdsDeducted: 102000,
    uploadedAt: '12 Jun 2025, 11:40 AM',
    uploadedBy: 'HR Admin'
  },
  {
    id: 'F16-004',
    empId: 'TF00145',
    empName: 'Ananya Patel',
    department: 'Finance',
    pan: 'EFAP7890K',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Pending',
    failureReason: 'Part B missing for this PAN number',
    partAFileName: 'Form16_PartA_EFAP7890K_2024-25.pdf',
    grossSalary: 950000,
    tdsDeducted: 32000,
    uploadedAt: '15 Jun 2025, 10:20 AM',
    uploadedBy: 'System'
  },
  {
    id: 'F16-005',
    empId: 'TF00882',
    empName: 'Kavita Iyer',
    department: 'Human Resources',
    pan: 'GHKI6789M',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Failed',
    failureReason: 'PAN missing in profile',
    grossSalary: 1100000,
    tdsDeducted: 54000,
    uploadedAt: '14 Jun 2025, 11:00 AM',
    uploadedBy: 'System'
  },
  {
    id: 'F16-006',
    empId: 'TF00319',
    empName: 'Rajesh Gupta',
    department: 'Operations',
    pan: 'GUPR4567P',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Failed',
    failureReason: 'No file found for this PAN number.',
    grossSalary: 1350000,
    tdsDeducted: 82000,
    uploadedAt: '15 Jun 2025, 11:30 AM',
    uploadedBy: 'System'
  },
  {
    id: 'F16-007',
    empId: 'AC94567',
    empName: 'Arjun Mehta',
    department: 'Product',
    pan: 'BCDAM5678G',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_BCDAM5678G_2024-25.pdf',
    partBFileName: 'Form16_PartB_BCDAM5678G_2024-25.pdf',
    grossSalary: 2400000,
    tdsDeducted: 275000,
    uploadedAt: '12 Jun 2025, 11:32 AM',
    uploadedBy: 'HR Admin'
  },
  {
    id: 'F16-008',
    empId: 'AC99367',
    empName: 'Vikram Singh',
    department: 'Sales',
    pan: 'FGVS2345L',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Published',
    partAFileName: 'Form16_PartA_FGVS2345L_2024-25.pdf',
    partBFileName: 'Form16_PartB_FGVS2345L_2024-25.pdf',
    grossSalary: 2100000,
    tdsDeducted: 215000,
    uploadedAt: '12 Jun 2025, 11:45 AM',
    uploadedBy: 'HR Admin'
  },
  {
    id: 'F16-009',
    empId: 'TF00561',
    empName: 'Siddharth Rao',
    department: 'Engineering',
    pan: 'HJSR0123N',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_HJSR0123N_2024-25.pdf',
    partBFileName: 'Form16_PartB_HJSR0123N_2024-25.pdf',
    grossSalary: 2800000,
    tdsDeducted: 360000,
    uploadedAt: '16 Jun 2025, 02:10 PM',
    uploadedBy: 'HR Admin'
  },

  // FY 2023-24 Records
  {
    id: 'F16-010',
    empId: 'TF00912',
    empName: 'Priya Sharma',
    department: 'Engineering',
    pan: 'ABCPS1234F',
    financialYear: '2023-24',
    assessmentYear: '2024-25',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_ABCPS1234F_2023-24.pdf',
    partBFileName: 'Form16_PartB_ABCPS1234F_2023-24.pdf',
    grossSalary: 1600000,
    tdsDeducted: 120000,
    uploadedAt: '10 Jun 2024, 02:15 PM',
    uploadedBy: 'HR Admin'
  },
  {
    id: 'F16-011',
    empId: 'SU00234',
    empName: 'Neha Kapoor',
    department: 'Design',
    pan: 'CDENK9012H',
    financialYear: '2023-24',
    assessmentYear: '2024-25',
    status: 'Pending',
    grossSalary: 1050000,
    tdsDeducted: 52000,
    uploadedAt: '-',
    uploadedBy: '-'
  },
  {
    id: 'F16-012',
    empId: 'GL87890',
    empName: 'Rohan Desai',
    department: 'Marketing',
    pan: 'DERD3456J',
    financialYear: '2023-24',
    assessmentYear: '2024-25',
    status: 'Published',
    partAFileName: 'Form16_PartA_DERD3456J_2023-24.pdf',
    partBFileName: 'Form16_PartB_DERD3456J_2023-24.pdf',
    grossSalary: 1400000,
    tdsDeducted: 88000,
    uploadedAt: '10 Jun 2024, 02:30 PM',
    uploadedBy: 'HR Admin'
  },
  {
    id: 'F16-013',
    empId: 'TF00145',
    empName: 'Ananya Patel',
    department: 'Finance',
    pan: 'EFAP7890K',
    financialYear: '2023-24',
    assessmentYear: '2024-25',
    status: 'Failed',
    failureReason: 'PAN not matching with the profile.',
    grossSalary: 850000,
    tdsDeducted: 24000,
    uploadedAt: '10 Jun 2024, 02:35 PM',
    uploadedBy: 'System'
  },
  {
    id: 'F16-014',
    empId: 'AC94567',
    empName: 'Arjun Mehta',
    department: 'Product',
    pan: 'BCDAM5678G',
    financialYear: '2023-24',
    assessmentYear: '2024-25',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_BCDAM5678G_2023-24.pdf',
    partBFileName: 'Form16_PartB_BCDAM5678G_2023-24.pdf',
    grossSalary: 2100000,
    tdsDeducted: 230000,
    uploadedAt: '10 Jun 2024, 02:20 PM',
    uploadedBy: 'HR Admin'
  },

  // FY 2022-23 Records
  {
    id: 'F16-015',
    empId: 'TF00912',
    empName: 'Priya Sharma',
    department: 'Engineering',
    pan: 'ABCPS1234F',
    financialYear: '2022-23',
    assessmentYear: '2023-24',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_ABCPS1234F_2022-23.pdf',
    partBFileName: 'Form16_PartB_ABCPS1234F_2022-23.pdf',
    grossSalary: 1350000,
    tdsDeducted: 95000,
    uploadedAt: '08 Jun 2023, 10:00 AM',
    uploadedBy: 'HR Admin'
  },
  {
    id: 'F16-016',
    empId: 'SU00234',
    empName: 'Neha Kapoor',
    department: 'Design',
    pan: 'CDENK9012H',
    financialYear: '2022-23',
    assessmentYear: '2023-24',
    status: 'Pending',
    grossSalary: 950000,
    tdsDeducted: 42000,
    uploadedAt: '-',
    uploadedBy: '-'
  },
  {
    id: 'F16-017',
    empId: 'GL87890',
    empName: 'Rohan Desai',
    department: 'Marketing',
    pan: 'DERD3456J',
    financialYear: '2022-23',
    assessmentYear: '2023-24',
    status: 'Published',
    partAFileName: 'Form16_PartA_DERD3456J_2022-23.pdf',
    partBFileName: 'Form16_PartB_DERD3456J_2022-23.pdf',
    grossSalary: 1250000,
    tdsDeducted: 75000,
    uploadedAt: '08 Jun 2023, 11:20 AM',
    uploadedBy: 'HR Admin'
  },
  {
    id: 'F16-018',
    empId: 'AC94567',
    empName: 'Arjun Mehta',
    department: 'Product',
    pan: 'BCDAM5678G',
    financialYear: '2022-23',
    assessmentYear: '2023-24',
    status: 'Failed',
    failureReason: 'PAN missing in profile',
    grossSalary: 1800000,
    tdsDeducted: 185000,
    uploadedAt: '08 Jun 2023, 10:15 AM',
    uploadedBy: 'System'
  },
  {
    id: 'F16-019',
    empId: 'TF00561',
    empName: 'Siddharth Rao',
    department: 'Engineering',
    pan: 'HJSR0123N',
    financialYear: '2022-23',
    assessmentYear: '2023-24',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_HJSR0123N_2022-23.pdf',
    partBFileName: 'Form16_PartB_HJSR0123N_2022-23.pdf',
    grossSalary: 2300000,
    tdsDeducted: 290000,
    uploadedAt: '09 Jun 2023, 03:45 PM',
    uploadedBy: 'HR Admin',
    businessUnit: 'CollabCRM'
  },

  // 300 Minds Records
  {
    id: 'F16-020',
    empId: 'TM00101',
    empName: 'Karan Mehra',
    department: 'Engineering',
    pan: 'KRME1234A',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_KRME1234A_2024-25.pdf',
    partBFileName: 'Form16_PartB_KRME1234A_2024-25.pdf',
    grossSalary: 2200000,
    tdsDeducted: 240000,
    uploadedAt: '12 Jun 2025, 12:15 PM',
    uploadedBy: 'HR Admin',
    businessUnit: '300 Minds'
  },
  {
    id: 'F16-021',
    empId: 'TM00102',
    empName: 'Shruti Sen',
    department: 'Operations',
    pan: 'SRSN5678B',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Pending',
    grossSalary: 1350000,
    tdsDeducted: 78000,
    uploadedAt: '-',
    uploadedBy: '-',
    businessUnit: '300 Minds'
  },
  {
    id: 'F16-022',
    empId: 'TM00103',
    empName: 'Amit Shah',
    department: 'Finance',
    pan: 'AMSH9012C',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Published',
    partAFileName: 'Form16_PartA_AMSH9012C_2024-25.pdf',
    partBFileName: 'Form16_PartB_AMSH9012C_2024-25.pdf',
    grossSalary: 1750000,
    tdsDeducted: 135000,
    uploadedAt: '12 Jun 2025, 12:30 PM',
    uploadedBy: 'HR Admin',
    businessUnit: '300 Minds'
  },
  {
    id: 'F16-023',
    empId: 'TM00104',
    empName: 'Deepa Nair',
    department: 'Marketing',
    pan: 'DPNR3456D',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Failed',
    failureReason: 'PAN not matching with the profile.',
    grossSalary: 1450000,
    tdsDeducted: 92000,
    uploadedAt: '14 Jun 2025, 04:10 PM',
    uploadedBy: 'System',
    businessUnit: '300 Minds'
  },

  // MindInventory Records
  {
    id: 'F16-024',
    empId: 'MI00201',
    empName: 'Aditya Roy',
    department: 'Design',
    pan: 'ADRY9012C',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_ADRY9012C_2024-25.pdf',
    partBFileName: 'Form16_PartB_ADRY9012C_2024-25.pdf',
    grossSalary: 1950000,
    tdsDeducted: 165000,
    uploadedAt: '13 Jun 2025, 10:45 AM',
    uploadedBy: 'HR Admin',
    businessUnit: 'MindInventory'
  },
  {
    id: 'F16-025',
    empId: 'MI00202',
    empName: 'Pooja Verma',
    department: 'Human Resources',
    pan: 'PJVR5678E',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Pending',
    grossSalary: 1250000,
    tdsDeducted: 72000,
    uploadedAt: '-',
    uploadedBy: '-',
    businessUnit: 'MindInventory'
  },
  {
    id: 'F16-026',
    empId: 'MI00203',
    empName: 'Manish Joshi',
    department: 'Engineering',
    pan: 'MNJS1234F',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Published',
    partAFileName: 'Form16_PartA_MNJS1234F_2024-25.pdf',
    partBFileName: 'Form16_PartB_MNJS1234F_2024-25.pdf',
    grossSalary: 2350000,
    tdsDeducted: 260000,
    uploadedAt: '13 Jun 2025, 11:15 AM',
    uploadedBy: 'HR Admin',
    businessUnit: 'MindInventory'
  },
  {
    id: 'F16-027',
    empId: 'MI00204',
    empName: 'Sneha Patil',
    department: 'Operations',
    pan: 'SNPT7890G',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Failed',
    failureReason: 'PAN missing in profile',
    grossSalary: 1150000,
    tdsDeducted: 58000,
    uploadedAt: '14 Jun 2025, 02:40 PM',
    uploadedBy: 'System',
    businessUnit: 'MindInventory'
  },

  // BlueWhale Tech Records
  {
    id: 'F16-028',
    empId: 'BW00301',
    empName: 'Tanvi Nair',
    department: 'Quality Assurance',
    pan: 'TVNR3456D',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Ready to Publish',
    partAFileName: 'Form16_PartA_TVNR3456D_2024-25.pdf',
    partBFileName: 'Form16_PartB_TVNR3456D_2024-25.pdf',
    grossSalary: 1650000,
    tdsDeducted: 110000,
    uploadedAt: '13 Jun 2025, 03:20 PM',
    uploadedBy: 'HR Admin',
    businessUnit: 'BlueWhale Tech'
  },
  {
    id: 'F16-029',
    empId: 'BW00302',
    empName: 'Vivek Sharma',
    department: 'Engineering',
    pan: 'VKSH7890H',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Pending',
    grossSalary: 1400000,
    tdsDeducted: 88000,
    uploadedAt: '-',
    uploadedBy: '-',
    businessUnit: 'BlueWhale Tech'
  },
  {
    id: 'F16-030',
    empId: 'BW00303',
    empName: 'Ritu Sen',
    department: 'Sales',
    pan: 'RTSN1234J',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Published',
    partAFileName: 'Form16_PartA_RTSN1234J_2024-25.pdf',
    partBFileName: 'Form16_PartB_RTSN1234J_2024-25.pdf',
    grossSalary: 1850000,
    tdsDeducted: 155000,
    uploadedAt: '13 Jun 2025, 03:45 PM',
    uploadedBy: 'HR Admin',
    businessUnit: 'BlueWhale Tech'
  },
  {
    id: 'F16-031',
    empId: 'BW00304',
    empName: 'Deepak Rao',
    department: 'Finance',
    pan: 'DPKR5678K',
    financialYear: '2024-25',
    assessmentYear: '2025-26',
    status: 'Failed',
    failureReason: 'No file found for this PAN number.',
    grossSalary: 1300000,
    tdsDeducted: 74000,
    uploadedAt: '14 Jun 2025, 05:00 PM',
    uploadedBy: 'System',
    businessUnit: 'BlueWhale Tech'
  }
];

interface Form16MappingItem {
  id: string;
  empCode: string;
  empName: string;
  panProfile: string;
  panForm16: string;
  matchedFiles: string[];
  status: 'MATCHED' | 'PAN_MISSING_PROFILE' | 'PAN_MISSING_FILE' | 'UNMATCHED';
}

const MOCK_MAPPING_DATA: Form16MappingItem[] = [
  {
    id: 'M-01',
    empCode: 'TF00912',
    empName: 'Priya Sharma',
    panProfile: 'ABCPS1234F',
    panForm16: 'ABCPS1234F',
    matchedFiles: ['ABCPS1234F_PartA.pdf', 'ABCPS1234F_PartB.pdf'],
    status: 'MATCHED'
  },
  {
    id: 'M-02',
    empCode: 'AC94567',
    empName: 'Arjun Mehta',
    panProfile: 'BCDAM5678G',
    panForm16: 'BCDAM5678G',
    matchedFiles: ['BCDAM5678G_PartA.pdf', 'BCDAM5678G_PartB.pdf'],
    status: 'MATCHED'
  },
  {
    id: 'M-03',
    empCode: 'GL87890',
    empName: 'Rohan Desai',
    panProfile: 'DERD3456J',
    panForm16: 'DERD3456J',
    matchedFiles: ['DERD3456J_PartA.pdf', 'DERD3456J_PartB.pdf'],
    status: 'MATCHED'
  },
  {
    id: 'M-04',
    empCode: 'TF00145',
    empName: 'Ananya Patel',
    panProfile: 'EFAP7890K',
    panForm16: 'EFAP7890K',
    matchedFiles: ['EFAP7890K_PartA.pdf', 'EFAP7890K_PartB.pdf'],
    status: 'MATCHED'
  },
  {
    id: 'M-05',
    empCode: 'TF00882',
    empName: 'Kavita Iyer',
    panProfile: '', // Missing in Profile
    panForm16: '',
    matchedFiles: [],
    status: 'PAN_MISSING_PROFILE'
  },
  {
    id: 'M-06',
    empCode: 'SU00234',
    empName: 'Neha Kapoor',
    panProfile: 'CDENK9012H',
    panForm16: '', // Missing in File
    matchedFiles: [],
    status: 'PAN_MISSING_FILE'
  },
  {
    id: 'M-07',
    empCode: 'AC99367',
    empName: 'Vikram Singh',
    panProfile: 'FGVS2345L',
    panForm16: '',
    matchedFiles: [],
    status: 'UNMATCHED'
  }
];

const FY_OPTIONS = ['2024-25', '2023-24', '2022-23', '2021-22'];

export const UploadForm16: React.FC = () => {
  const [records, setRecords] = useState<Form16Record[]>(INITIAL_RECORDS);
  const [searchTerm, setSearchTerm] = useState('');

  // Financial Year Filter Dropdown State (Single Select)
  const [selectedFY, setSelectedFY] = useState<string>('2024-25');
  const [fyDropdownOpen, setFyDropdownOpen] = useState(false);
  const [fySearchQuery, setFySearchQuery] = useState('');
  const fyDropdownRef = useRef<HTMLDivElement>(null);

  // Business Unit Filter Dropdown State (Multi Select)
  const [selectedBUs, setSelectedBUs] = useState<string[]>(['CollabCRM']);
  const [buDropdownOpen, setBuDropdownOpen] = useState(false);
  const [buSearchQuery, setBuSearchQuery] = useState('');
  const buDropdownRef = useRef<HTMLDivElement>(null);

  // Modals & Toast State
  const [isBulkUploadModalOpen, setIsBulkUploadModalOpen] = useState(false);
  const [isSingleUploadModalOpen, setIsSingleUploadModalOpen] = useState(false);
  const [previewRecord, setPreviewRecord] = useState<Form16Record | null>(null);
  const [downloadRecord, setDownloadRecord] = useState<Form16Record | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Top Summary Card Status Filter
  const [cardStatusFilter, setCardStatusFilter] = useState<'Ready to Publish' | 'Published' | 'Pending' | 'Failed' | null>(null);

  // Multi-Select Mode & Row Selection
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);

  // Confirmation Dialog Box Target (for Single & Bulk Publish)
  const [publishConfirmTarget, setPublishConfirmTarget] = useState<
    | { type: 'single'; record: Form16Record }
    | { type: 'bulk'; count: number; ids: string[] }
    | null
  >(null);

  // Publish Form-16 Modal State
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [selectedForPublish, setSelectedForPublish] = useState<string[]>([]);
  const [publishSearchTerm, setPublishSearchTerm] = useState('');

  // Bulk Upload State
  const [bulkModalStep, setBulkModalStep] = useState<1 | 2>(1);
  const [bulkUploadType, setBulkUploadType] = useState<'ZIP' | 'TRACES_MERGED'>('ZIP');
  const [bulkFY, setBulkFY] = useState('2024-25');
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const bulkFileInputRef = useRef<HTMLInputElement>(null);
  const processingTimersRef = useRef<NodeJS.Timeout[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [autoSign, setAutoSign] = useState(true);
  const [autoPublish, setAutoPublish] = useState(true);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [overrideExisting, setOverrideExisting] = useState(false);
  const [bulkTargetScope, setBulkTargetScope] = useState<'ALL' | 'PENDING'>('ALL');

  useEffect(() => {
    // Ensure any existing memory state with 'Uploaded' is migrated to 'Ready to Publish', and update Ananya Patel
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id === 'F16-004' || r.empName === 'Ananya Patel') {
          return {
            ...r,
            status: 'Pending' as const,
            failureReason: 'Part B missing for this PAN number'
          };
        }
        if ((r.status as string) === 'Uploaded') {
          return { ...r, status: 'Ready to Publish' as const };
        }
        return r;
      })
    );
    return () => {
      processingTimersRef.current.forEach(clearTimeout);
      singleProcessingTimersRef.current.forEach(clearTimeout);
    };
  }, []);

  // Saved uploads / publishes from the database override the demo rows.
  useEffect(() => {
    let cancelled = false;
    supabase.from('form16_records').select('*').then(({ data, error }) => {
      if (cancelled) return;
      if (error) { console.error('Error loading Form-16 records:', error); return; }
      if (!data || data.length === 0) return;
      const saved = new Map(data.map((row: any) => [row.id, fromForm16Row(row)]));
      setRecords(prev => {
        const merged = prev.map(r => saved.get(r.id) || r);
        const known = new Set(prev.map(r => r.id));
        return [...merged, ...Array.from(saved.values()).filter(r => !known.has(r.id))];
      });
    });
    return () => { cancelled = true; };
  }, []);

  const recordsRef = useRef(records);
  recordsRef.current = records;

  /** Apply a change to the records and save the rows it changed. */
  const commitRecords = (mapper: (r: Form16Record) => Form16Record) => {
    const changed: Form16Record[] = [];
    const next = recordsRef.current.map(r => {
      const n = mapper(r);
      if (n !== r) changed.push(n);
      return n;
    });
    recordsRef.current = next;
    setRecords(next);
    if (changed.length === 0) return;
    supabase.from('form16_records').upsert(changed.map(toForm16Row), { onConflict: 'id' })
      .then(({ error }) => {
        if (error) {
          console.error('Error saving Form-16 records:', error);
          showToast('Could not save the change. Please try again.');
        }
      });
  };

  // Mapping Preview State (Step 2)
  const [mappingRecords, setMappingRecords] = useState<Form16MappingItem[]>(MOCK_MAPPING_DATA);
  const [mappingFilter, setMappingFilter] = useState<'ALL' | 'MATCHED' | 'ERRORS'>('ALL');
  const [mappingSearch, setMappingSearch] = useState('');
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [simulateAllFail, setSimulateAllFail] = useState(false);

  // Single Upload State
  const [singleEmpId, setSingleEmpId] = useState('');
  // Row (employee + FY) the single upload was opened from
  const [singleRecordId, setSingleRecordId] = useState('');
  const [singlePartAFile, setSinglePartAFile] = useState<File | null>(null);
  const [singlePartBFile, setSinglePartBFile] = useState<File | null>(null);
  const [singleZipFile, setSingleZipFile] = useState<File | null>(null);
  const [singleUploadStep, setSingleUploadStep] = useState<1 | 2>(1);
  const [isSingleProcessing, setIsSingleProcessing] = useState(false);
  const [singleUploadStatus, setSingleUploadStatus] = useState<'SUCCESS' | 'FAILED'>('SUCCESS');
  const [singleSimulateFail, setSingleSimulateFail] = useState(false);
  const singleProcessingTimersRef = useRef<NodeJS.Timeout[]>([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // --- Dynamic Lookup Filter States (Same as Employees Compensation) ---
  const FIELDS = [
    { name: 'Status', icon: CheckSquare },
    { name: 'Department', icon: Building },
    { name: 'Employee', icon: Users }
  ];

  const [completedFilters, setCompletedFilters] = useState<any[]>([]);
  const [currentField, setCurrentField] = useState<string | null>(null);
  const [currentOperator, setCurrentOperator] = useState<string | null>(null);
  const [tempValues, setTempValues] = useState<string[]>([]);
  const [tempContainsText, setTempContainsText] = useState('');
  const [valSearchQuery, setValSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Click outside hook for filter dropdown & FY/BU dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
      if (fyDropdownRef.current && !fyDropdownRef.current.contains(event.target as Node)) {
        setFyDropdownOpen(false);
      }
      if (buDropdownRef.current && !buDropdownRef.current.contains(event.target as Node)) {
        setBuDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredFyOptions = useMemo(() => {
    return FY_OPTIONS.filter((fy) =>
      fy.toLowerCase().includes(fySearchQuery.toLowerCase())
    );
  }, [fySearchQuery]);

  const filteredBuOptions = useMemo(() => {
    return BUSINESS_UNITS_LIST.filter((bu) =>
      bu.toLowerCase().includes(buSearchQuery.toLowerCase())
    );
  }, [buSearchQuery]);

  const getOptionsForField = (field: string) => {
    if (field === 'Status') {
      return ['Ready to Publish', 'Pending', 'Published', 'Failed'];
    }
    if (field === 'Financial Year') {
      return ['2024-25', '2023-24', '2022-23', '2021-22'];
    }
    if (field === 'Assessment Year') {
      return ['2025-26', '2024-25', '2023-24', '2022-23'];
    }

    const uniqueValues = new Set<string>();
    records.forEach((r) => {
      if (field === 'Department' && r.department) uniqueValues.add(r.department);
      if (field === 'Employee') uniqueValues.add(r.empName);
    });

    return Array.from(uniqueValues).filter(Boolean).sort();
  };

  const selectField = (field: string) => {
    setCurrentField(field);
    setCurrentOperator(null);
    setTempValues([]);
    setValSearchQuery('');
  };

  const selectOperator = (operator: string) => {
    setCurrentOperator(operator);
    setTempValues([]);
    setValSearchQuery('');
  };

  const toggleTempValue = (val: string) => {
    setTempValues((prev) =>
      prev.includes(val) ? prev.filter((v) => v !== val) : [...prev, val]
    );
  };

  const applyCurrentFilter = () => {
    if (currentField && currentOperator) {
      const vals = currentOperator === 'Contains' ? [tempContainsText] : tempValues;
      if (vals.length > 0 && (currentOperator !== 'Contains' || vals[0].trim() !== '')) {
        setCompletedFilters((prev) => [
          ...prev,
          {
            id: Math.random().toString(),
            field: currentField,
            operator: currentOperator,
            values: vals
          }
        ]);
        setCurrentField(null);
        setCurrentOperator(null);
        setTempValues([]);
        setTempContainsText('');
        setValSearchQuery('');
        setDropdownOpen(false);
      }
    }
  };

  const cancelCurrentFilter = () => {
    setCurrentField(null);
    setCurrentOperator(null);
    setTempValues([]);
    setTempContainsText('');
    setValSearchQuery('');
    setDropdownOpen(false);
  };

  const removeFilter = (id: string) => {
    setCompletedFilters((prev) => prev.filter((f) => f.id !== id));
  };

  const clearAllFilters = () => {
    setCompletedFilters([]);
    setCardStatusFilter(null);
    cancelCurrentFilter();
    setSearchTerm('');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filtered Records based on BU + FY Dropdowns + text search + dynamic filter chips
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      // 1. Business Unit selection filter (Multi select)
      const matchesBU =
        selectedBUs.length === 0 ||
        selectedBUs.includes(r.businessUnit || 'CollabCRM');
      if (!matchesBU) return false;

      // 2. Financial Year selection filter (Single select)
      const matchesFY = !selectedFY || r.financialYear === selectedFY;
      if (!matchesFY) return false;

      // Top Summary Card Status Filter
      if (cardStatusFilter) {
        const isReadyMatch =
          cardStatusFilter === 'Ready to Publish' &&
          (r.status === 'Ready to Publish' || (r.status as string) === 'Uploaded');
        if (!isReadyMatch && r.status !== cardStatusFilter) return false;
      }

      // 3. Text search
      const matchesSearch = searchTerm
        ? r.empName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.empId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.pan.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.financialYear.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.assessmentYear.toLowerCase().includes(searchTerm.toLowerCase())
        : true;

      if (!matchesSearch) return false;

      // 4. Dynamic lookup filter pills
      for (const filter of completedFilters) {
        let recValue = '';
        if (filter.field === 'Status') recValue = r.status || '';
        else if (filter.field === 'Financial Year') recValue = r.financialYear || '';
        else if (filter.field === 'Assessment Year') recValue = r.assessmentYear || '';
        else if (filter.field === 'Department') recValue = r.department || '';
        else if (filter.field === 'Employee') recValue = r.empName || '';

        const isMatch =
          filter.operator === 'Contains'
            ? recValue.toLowerCase().includes(filter.values[0].toLowerCase())
            : filter.values.some((val: string) => val.toLowerCase() === recValue.toLowerCase());

        if (filter.operator === 'Is' || filter.operator === 'Contains') {
          if (!isMatch) return false;
        } else {
          // 'Is not'
          if (isMatch) return false;
        }
      }

      return true;
    });
  }, [records, selectedBUs, selectedFY, searchTerm, completedFilters, cardStatusFilter]);

  const totalPages = Math.ceil(filteredRecords.length / itemsPerPage) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRecords.slice(start, start + itemsPerPage);
  }, [filteredRecords, currentPage]);

  // Statistics Calculations (5 Cards: Total Employees, Ready to Publish, Published, Pending, Failed)
  const stats = useMemo(() => {
    const buCounts: Record<
      string,
      {
        totalEmployees: number;
        readyToPublishCount: number;
        publishedCount: number;
        pendingCount: number;
        failedCount: number;
      }
    > = {
      'CollabCRM': {
        totalEmployees: 1842,
        readyToPublishCount: 418,
        publishedCount: 1215,
        pendingCount: 197,
        failedCount: 12
      },
      '300 Minds': {
        totalEmployees: 480,
        readyToPublishCount: 85,
        publishedCount: 340,
        pendingCount: 50,
        failedCount: 5
      },
      'MindInventory': {
        totalEmployees: 430,
        readyToPublishCount: 71,
        publishedCount: 310,
        pendingCount: 45,
        failedCount: 4
      },
      'BlueWhale Tech': {
        totalEmployees: 290,
        readyToPublishCount: 48,
        publishedCount: 210,
        pendingCount: 29,
        failedCount: 3
      },
    };

    if (selectedBUs.length > 0) {
      let totalEmployees = 0;
      let readyToPublishCount = 0;
      let publishedCount = 0;
      let pendingCount = 0;
      let failedCount = 0;

      selectedBUs.forEach((bu) => {
        if (buCounts[bu]) {
          totalEmployees += buCounts[bu].totalEmployees;
          readyToPublishCount += buCounts[bu].readyToPublishCount;
          publishedCount += buCounts[bu].publishedCount;
          pendingCount += buCounts[bu].pendingCount;
          failedCount += buCounts[bu].failedCount;
        }
      });

      return {
        totalEmployees,
        readyToPublishCount,
        publishedCount,
        pendingCount,
        failedCount
      };
    }

    return {
      totalEmployees: 1842,
      readyToPublishCount: 418,
      publishedCount: 1215,
      pendingCount: 197,
      failedCount: 12
    };
  }, [selectedBUs]);

  const filteredMappingRecords = useMemo(() => {
    if (!mappingSearch.trim()) return mappingRecords;
    const q = mappingSearch.toLowerCase();
    return mappingRecords.filter((item) => {
      const matchesName = item.empName.toLowerCase().includes(q);
      const matchesCode = item.empCode.toLowerCase().includes(q);
      const matchesPanProfile = item.panProfile.toLowerCase().includes(q);
      const matchesPanForm16 = item.panForm16.toLowerCase().includes(q);
      const matchesFiles = item.matchedFiles.some((f) => f.toLowerCase().includes(q));
      return matchesName || matchesCode || matchesPanProfile || matchesPanForm16 || matchesFiles;
    });
  }, [mappingRecords, mappingSearch]);

  const mappingStats = useMemo(() => {
    const total = mappingRecords.length;
    const matched = mappingRecords.filter((m) => m.status === 'MATCHED').length;
    const missingProfile = mappingRecords.filter((m) => m.status === 'PAN_MISSING_PROFILE').length;
    const missingFile = mappingRecords.filter((m) => m.status === 'PAN_MISSING_FILE').length;
    const unmatched = mappingRecords.filter((m) => m.status === 'UNMATCHED').length;
    return {
      total,
      matched,
      missingProfile,
      missingFile,
      unmatched,
      errorsTotal: missingProfile + missingFile + unmatched
    };
  }, [mappingRecords]);

  const currentBulkFY = selectedFY || bulkFY || '2024-25';

  const formattedBulkFY = useMemo(() => {
    const fy = currentBulkFY;
    const startYear = parseInt(fy.split('-')[0], 10);
    const ay = `${startYear + 1}-${(startYear + 2).toString().slice(-2)}`;
    return `FY ${fy} (AY ${ay})`;
  }, [currentBulkFY]);

  const existingUploadedEmpCodes = useMemo(() => {
    return new Set(
      records
        .filter((r) => r.financialYear === currentBulkFY && r.status === 'Ready to Publish')
        .map((r) => r.empId)
    );
  }, [records, currentBulkFY]);

  const handleBulkUploadSubmit = () => {
    setIsProcessing(true);
    setUploadProgress(15);
    
    // Clear any previous running timers
    processingTimersRef.current.forEach(clearTimeout);
    processingTimersRef.current = [];

    const timer1 = setTimeout(() => setUploadProgress(45), 600);
    const timer2 = setTimeout(() => setUploadProgress(85), 1300);
    const timer3 = setTimeout(() => {
      setUploadProgress(100);
      setIsProcessing(false);
      setBulkModalStep(2);
      setUploadProgress(0);
    }, 2200);

    processingTimersRef.current.push(timer1, timer2, timer3);
  };

  const importSummary = useMemo(() => {
    const failedList = mappingRecords.filter((m) => m.status !== 'MATCHED');
    const matchedList = mappingRecords.filter((m) => m.status === 'MATCHED');

    const newlyImported = matchedList.filter((m) => !existingUploadedEmpCodes.has(m.empCode));
    const successCount = overrideExisting
      ? matchedList.length
      : newlyImported.length > 0
      ? newlyImported.length
      : matchedList.length > 0
      ? 1
      : 0;

    const failureCount = failedList.length;

    return {
      successCount: matchedList.length === 0 ? 0 : successCount,
      failureCount,
      failedList,
      matchedList
    };
  }, [mappingRecords, existingUploadedEmpCodes, overrideExisting]);


  const handleDownloadFailedRecords = () => {
    const failedList = mappingRecords.filter((m) => m.status !== 'MATCHED');
    if (failedList.length === 0) return;
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['Employee Code,Employee Name,PAN (Profile),PAN (Form-16),Error Reason']
        .concat(
          failedList.map(
            (m) =>
              `"${m.empCode}","${m.empName}","${m.panProfile}","${m.panForm16}","${
                m.status === 'PAN_MISSING_PROFILE'
                  ? 'Error: PAN missing in profile'
                  : m.status === 'PAN_MISSING_FILE'
                  ? 'Error: No file found for this PAN number'
                  : 'Error: PAN not matching with the profile'
              }"`
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `failed_form16_records_${currentBulkFY}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Downloaded failed records CSV');
  };

  const handleConfirmMappingUpload = () => {
    setIsBulkUploadModalOpen(false);
    setBulkModalStep(1);
    setBulkFile(null);

    commitRecords((r) => {
        if (r.financialYear !== currentBulkFY) return r;

        const mappedItem = mappingRecords.find((m) => m.empCode === r.empId);
        if (mappedItem) {
          const alreadyHasForm16 = r.status === 'Ready to Publish';

          if (mappedItem.status === 'MATCHED') {
            if (alreadyHasForm16 && !overrideExisting) {
              // Form-16 already exists and override is NOT enabled -> keep existing record unchanged!
              return r;
            } else {
              return {
                ...r,
                status: 'Published' as const,
                uploadedAt: nowLabel(),
                uploadedBy: 'HR Admin (Published)'
              };
            }
          } else {
            // Error in mapping
            const reason =
              mappedItem.status === 'PAN_MISSING_PROFILE'
                ? 'PAN missing in profile'
                : mappedItem.status === 'PAN_MISSING_FILE'
                ? 'No file found for this PAN number.'
                : 'PAN not matching with the profile.';

            return {
              ...r,
              status: 'Failed' as const,
              failureReason: reason,
              uploadedAt: nowLabel(),
              uploadedBy: 'System'
            };
          }
        }
        return r;
      });

    const successCount = mappingRecords.filter((m) => m.status === 'MATCHED').length;
    showToast(`Form-16 successfully published to ${successCount} employees' accounts!`);
  };

  // Single Upload Helpers & Handlers
  const singleCurrentEmp = useMemo(() => {
    return records.find((r) => r.id === singleRecordId);
  }, [records, singleRecordId]);

  const handleSingleUploadSubmit = () => {
    if (!singleEmpId) return;

    setIsSingleProcessing(true);
    singleProcessingTimersRef.current.forEach(clearTimeout);
    singleProcessingTimersRef.current = [];

    const timer = setTimeout(() => {
      setIsSingleProcessing(false);
      setSingleUploadStep(2);

      if (singleSimulateFail) {
        setSingleUploadStatus('FAILED');
        commitRecords((r) =>
            r.id === singleRecordId
              ? {
                  ...r,
                  status: 'Failed' as const,
                  failureReason: 'Part B missing for this PAN number',
                  uploadedAt: nowLabel(),
                  uploadedBy: 'System'
                }
              : r);
      } else {
        setSingleUploadStatus('SUCCESS');
        commitRecords((r) =>
            r.id === singleRecordId
              ? {
                  ...r,
                  status: 'Ready to Publish' as const,
                  uploadedAt: nowLabel(),
                  uploadedBy: 'HR Admin',
                  failureReason: undefined,
                  partAFileName: singlePartAFile?.name || singleZipFile?.name || r.partAFileName,
                  partBFileName: singlePartBFile?.name || singleZipFile?.name || r.partBFileName
                }
              : r);
      }
    }, 2000);

    singleProcessingTimersRef.current.push(timer);
  };

  const handleSinglePublishSubmit = () => {
    if (!singleEmpId) return;
    const emp = records.find((r) => r.id === singleRecordId);
    commitRecords((r) =>
        r.id === singleRecordId
          ? {
              ...r,
              status: 'Published' as const,
              uploadedAt: nowLabel(),
              uploadedBy: 'HR Admin (Published)',
              failureReason: undefined
            }
          : r);
    setIsSingleUploadModalOpen(false);
    setSingleUploadStep(1);
    setSinglePartAFile(null);
    setSinglePartBFile(null);
    showToast(`Form-16 successfully published to ${emp?.empName || 'employee'}'s account!`);
  };

  // Publish Form-16 Helpers & Handlers
  const publishActiveFY = useMemo(() => {
    return selectedFY || '2024-25';
  }, [selectedFY]);

  const publishModalRecords = useMemo(() => {
    return records.filter((r) => r.financialYear === publishActiveFY);
  }, [records, publishActiveFY]);

  const filteredPublishModalRecords = useMemo(() => {
    if (!publishSearchTerm.trim()) return publishModalRecords;
    const q = publishSearchTerm.toLowerCase();
    return publishModalRecords.filter(
      (r) =>
        r.empName.toLowerCase().includes(q) ||
        r.empId.toLowerCase().includes(q) ||
        r.pan.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q)
    );
  }, [publishModalRecords, publishSearchTerm]);

  const eligiblePublishRecords = useMemo(() => {
    return publishModalRecords.filter(
      (r) => r.status === 'Ready to Publish' || (r.status as string) === 'Uploaded'
    );
  }, [publishModalRecords]);

  const isAllEligibleSelected =
    eligiblePublishRecords.length > 0 &&
    eligiblePublishRecords.every((r) => selectedForPublish.includes(r.id));

  const toggleSelectAllEligible = () => {
    if (isAllEligibleSelected) {
      setSelectedForPublish([]);
    } else {
      setSelectedForPublish(eligiblePublishRecords.map((r) => r.id));
    }
  };

  const toggleEmployeePublish = (id: string) => {
    setSelectedForPublish((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleOpenPublishModal = () => {
    const eligibleRecords = publishModalRecords.filter(
      (r) => r.status === 'Ready to Publish' || (r.status as string) === 'Uploaded'
    );
    setSelectedForPublish(eligibleRecords.map((r) => r.id));
    setPublishSearchTerm('');
    setIsPublishModalOpen(true);
  };

  const handlePublishSubmit = () => {
    if (selectedForPublish.length === 0) return;
    const count = selectedForPublish.length;

    commitRecords((r) =>
        selectedForPublish.includes(r.id)
          ? {
              ...r,
              status: 'Published' as const,
              uploadedAt: nowLabel(),
              uploadedBy: 'HR Admin (Published)'
            }
          : r);

    setIsPublishModalOpen(false);
    showToast(`Form-16 published successfully for ${count} employee${count > 1 ? 's' : ''}!`);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f8fafc] overflow-y-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-8 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-top-3">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
          <span className="text-xs font-bold">{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-white">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="bg-white border-b border-slate-200 px-8 py-6 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 bg-gradient-to-tr from-sky-500 via-indigo-600 to-purple-600 rounded-xl text-white shadow-md shadow-indigo-100">
              <UploadCloud size={26} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Upload Form-16</h1>
            </div>
          </div>

          {/* Top Right Corner Dropdowns: Business Unit & Financial Year (Single Select) */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Business Unit Dropdown (Multi Select) */}
            <div className="relative" ref={buDropdownRef}>
              <button
                type="button"
                onClick={() => setBuDropdownOpen((prev) => !prev)}
                className={`px-3.5 py-2 min-w-[170px] bg-white border text-left text-xs font-semibold rounded-lg flex items-center justify-between gap-2 shadow-sm transition-all cursor-pointer ${
                  buDropdownOpen
                    ? 'border-indigo-400 ring-2 ring-indigo-100 text-slate-800'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Building size={14} className="text-indigo-600 shrink-0" />
                  <span className="truncate">
                    {selectedBUs.length === 0
                      ? 'Select Business Unit'
                      : selectedBUs.length === 1
                      ? selectedBUs[0]
                      : `${selectedBUs[0]} (+${selectedBUs.length - 1})`}
                  </span>
                </div>
                {buDropdownOpen ? (
                  <ChevronUp size={14} className="text-indigo-600 shrink-0" />
                ) : (
                  <ChevronDown size={14} className="text-slate-400 shrink-0" />
                )}
              </button>

              {/* Dropdown Panel */}
              {buDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 z-50 p-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
                  {/* Search Input */}
                  <div className="relative mb-2">
                    <input
                      type="text"
                      placeholder="Search business unit..."
                      value={buSearchQuery}
                      onChange={(e) => setBuSearchQuery(e.target.value)}
                      className="w-full pl-3 pr-8 py-1.5 bg-white border border-indigo-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      autoFocus
                    />
                    <Search size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>

                  {/* Options List (Multi Select) */}
                  <div className="max-h-52 overflow-y-auto space-y-1">
                    {filteredBuOptions.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-slate-400 italic">No business units found</div>
                    ) : (
                      filteredBuOptions.map((bu) => {
                        const isSelected = selectedBUs.includes(bu);
                        return (
                          <div
                            key={bu}
                            onClick={() => {
                              setSelectedBUs((prev) => {
                                if (prev.includes(bu)) {
                                  return prev.filter((item) => item !== bu);
                                } else {
                                  return [...prev, bu];
                                }
                              });
                              setCurrentPage(1);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-lg transition-colors cursor-pointer select-none ${
                              isSelected
                                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                                : 'text-slate-700 hover:bg-slate-50 font-medium'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}}
                                className="w-3.5 h-3.5 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer pointer-events-none"
                              />
                              <span className="truncate">{bu}</span>
                            </div>
                            {isSelected && <Check size={14} className="text-indigo-600 shrink-0" />}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Financial Year Dropdown */}
            <div className="relative" ref={fyDropdownRef}>
              <button
                type="button"
                onClick={() => setFyDropdownOpen((prev) => !prev)}
                className={`px-3.5 py-2 min-w-[170px] bg-white border text-left text-xs font-semibold rounded-lg flex items-center justify-between gap-2 shadow-sm transition-all cursor-pointer ${
                  fyDropdownOpen
                    ? 'border-purple-400 ring-2 ring-purple-100 text-slate-800'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Calendar size={14} className="text-purple-600 shrink-0" />
                  <span className="truncate">{selectedFY}</span>
                </div>
                {fyDropdownOpen ? (
                  <ChevronUp size={14} className="text-purple-600 shrink-0" />
                ) : (
                  <ChevronDown size={14} className="text-slate-400 shrink-0" />
                )}
              </button>

              {/* Dropdown Panel with Search (Single Select) */}
              {fyDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 z-50 p-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
                  {/* Search Input */}
                  <div className="relative mb-2">
                    <input
                      type="text"
                      placeholder="Search financial year..."
                      value={fySearchQuery}
                      onChange={(e) => setFySearchQuery(e.target.value)}
                      className="w-full pl-3 pr-8 py-1.5 bg-white border border-purple-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                      autoFocus
                    />
                    <Search size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>

                  {/* Options List (Single Select) */}
                  <div className="max-h-52 overflow-y-auto space-y-1">
                    {filteredFyOptions.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-slate-400 italic">No years found</div>
                    ) : (
                      filteredFyOptions.map((fy) => {
                        const isSelected = selectedFY === fy;
                        return (
                          <button
                            key={fy}
                            type="button"
                            onClick={() => {
                              setSelectedFY(fy);
                              setFyDropdownOpen(false);
                              setCurrentPage(1);
                              setFySearchQuery('');
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-lg transition-colors cursor-pointer text-left ${
                              isSelected
                                ? 'bg-purple-50 text-purple-700 font-semibold'
                                : 'text-slate-700 hover:bg-slate-50 font-medium'
                            }`}
                          >
                            <span className="truncate">{fy}</span>
                            {isSelected && <Check size={14} className="text-purple-600 shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5 Statistics Cards (Total Employees, Ready to Publish, Published, Pending, Failed) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-6">
          {/* Card 1: Total Employees */}
          <div className="bg-gradient-to-br from-blue-50/70 to-indigo-50/40 p-4 rounded-2xl border border-blue-100/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700/80">Total Employees</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{(stats.totalEmployees ?? 1842).toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-100/80 text-blue-700 flex items-center justify-center font-bold">
              <Users size={22} />
            </div>
          </div>

          {/* Card 2: Ready to Publish */}
          <div
            onClick={() => {
              setCardStatusFilter((prev) => (prev === 'Ready to Publish' ? null : 'Ready to Publish'));
              setCurrentPage(1);
            }}
            className={`p-4 rounded-2xl border shadow-sm flex items-center justify-between cursor-pointer transition-all ${
              cardStatusFilter === 'Ready to Publish'
                ? 'bg-gradient-to-br from-sky-100 to-blue-100/70 border-sky-400 ring-2 ring-sky-500 shadow-md scale-[1.02]'
                : 'bg-gradient-to-br from-sky-50/70 to-blue-50/40 border-sky-100/80 hover:border-sky-300 hover:shadow-md'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700/80">Ready to Publish</p>
                {cardStatusFilter === 'Ready to Publish' && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-sky-200 text-sky-800 font-extrabold">Active</span>
                )}
              </div>
              <p className="text-2xl font-black text-slate-900 mt-1">{(stats.readyToPublishCount ?? 418).toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-sky-100/80 text-sky-700 flex items-center justify-center font-bold">
              <FileText size={22} />
            </div>
          </div>

          {/* Card 3: Published */}
          <div
            onClick={() => {
              setCardStatusFilter((prev) => (prev === 'Published' ? null : 'Published'));
              setCurrentPage(1);
            }}
            className={`p-4 rounded-2xl border shadow-sm flex items-center justify-between cursor-pointer transition-all ${
              cardStatusFilter === 'Published'
                ? 'bg-gradient-to-br from-emerald-100 to-teal-100/70 border-emerald-400 ring-2 ring-emerald-500 shadow-md scale-[1.02]'
                : 'bg-gradient-to-br from-emerald-50/70 to-teal-50/40 border-emerald-100/80 hover:border-emerald-300 hover:shadow-md'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700/80">Published</p>
                {cardStatusFilter === 'Published' && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-200 text-emerald-800 font-extrabold">Active</span>
                )}
              </div>
              <p className="text-2xl font-black text-slate-900 mt-1">{(stats.publishedCount ?? 1215).toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-100/80 text-emerald-700 flex items-center justify-center font-bold">
              <CheckCircle2 size={22} />
            </div>
          </div>

          {/* Card 4: Pending */}
          <div
            onClick={() => {
              setCardStatusFilter((prev) => (prev === 'Pending' ? null : 'Pending'));
              setCurrentPage(1);
            }}
            className={`p-4 rounded-2xl border shadow-sm flex items-center justify-between cursor-pointer transition-all ${
              cardStatusFilter === 'Pending'
                ? 'bg-gradient-to-br from-amber-100 to-orange-100/70 border-amber-400 ring-2 ring-amber-500 shadow-md scale-[1.02]'
                : 'bg-gradient-to-br from-amber-50/70 to-orange-50/40 border-amber-100/80 hover:border-amber-300 hover:shadow-md'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700/80">Pending</p>
                {cardStatusFilter === 'Pending' && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-200 text-amber-800 font-extrabold">Active</span>
                )}
              </div>
              <p className="text-2xl font-black text-slate-900 mt-1">{(stats.pendingCount ?? 197).toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-100/80 text-amber-700 flex items-center justify-center font-bold">
              <AlertCircle size={22} />
            </div>
          </div>

          {/* Card 5: Failed */}
          <div
            onClick={() => {
              setCardStatusFilter((prev) => (prev === 'Failed' ? null : 'Failed'));
              setCurrentPage(1);
            }}
            className={`p-4 rounded-2xl border shadow-sm flex items-center justify-between cursor-pointer transition-all ${
              cardStatusFilter === 'Failed'
                ? 'bg-gradient-to-br from-rose-100 to-red-100/70 border-rose-400 ring-2 ring-rose-500 shadow-md scale-[1.02]'
                : 'bg-gradient-to-br from-rose-50/70 to-red-50/40 border-rose-100/80 hover:border-rose-300 hover:shadow-md'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700/80">Failed</p>
                {cardStatusFilter === 'Failed' && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-rose-200 text-rose-800 font-extrabold">Active</span>
                )}
              </div>
              <p className="text-2xl font-black text-slate-900 mt-1">{(stats.failedCount ?? 12).toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-rose-100/80 text-rose-700 flex items-center justify-center font-bold">
              <AlertTriangle size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-8 flex-1 flex flex-col space-y-4">
        {/* Table Container */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
          {/* Table Header / Title and Action Button */}
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
            <div>
              <h2 className="text-base font-bold text-slate-800">Employees Form-16 Records</h2>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              {/* Bulk Upload Form-16 */}
              <button
                onClick={() => {
                  if (selectedFY) {
                    setBulkFY(selectedFY);
                  }
                  setIsBulkUploadModalOpen(true);
                }}
                className="px-5 py-2 bg-indigo-600 text-white font-bold text-sm rounded-lg hover:bg-indigo-700 shadow-md shadow-indigo-100 transition-all flex items-center gap-2 cursor-pointer"
              >
                <FileArchive size={17} />
                Upload Form-16
              </button>

              {/* Publish Form-16 */}
              <button
                onClick={() => {
                  setIsSelectionMode((prev) => {
                    const next = !prev;
                    if (!next) setSelectedRowIds([]);
                    return next;
                  });
                }}
                className={`px-5 py-2 font-bold text-sm rounded-lg shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                  isSelectionMode
                    ? 'bg-emerald-700 text-white ring-2 ring-emerald-400 shadow-emerald-200'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-100'
                }`}
              >
                <Send size={16} />
                Publish Form-16
              </button>
            </div>
          </div>

          {/* Dynamic Filter Bar (Matching Employees Compensation) */}
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row gap-4 justify-between items-center relative">
            <div className="flex items-center gap-2 w-full flex-1">
              <div className="relative flex-1" ref={dropdownRef}>
                {/* Input-like container */}
                <div
                  onClick={() => {
                    setDropdownOpen(true);
                    inputRef.current?.focus();
                  }}
                  className="w-full flex flex-wrap items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-sm min-h-[40px] focus-within:ring-2 focus-within:ring-purple-500/20 focus-within:border-purple-500 transition-all cursor-text pr-10"
                >
                  {/* Search icon */}
                  {completedFilters.length === 0 && !currentField && (
                    <Search className="h-4 w-4 text-slate-400 shrink-0" />
                  )}

                  {/* 1. Completed Filters Chips */}
                  {completedFilters.map((filter) => {
                    const fObj = FIELDS.find((f) => f.name === filter.field);
                    const FIcon = fObj?.icon;
                    return (
                      <div
                        key={filter.id}
                        className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-0.5 text-xs font-semibold text-slate-700"
                      >
                        {FIcon && <FIcon size={12} className="text-slate-500" />}
                        <span>{filter.field}</span>
                        <span className="text-slate-400 font-bold lowercase text-[10px]">{filter.operator}</span>
                        <span className="bg-slate-200/60 px-1 rounded text-slate-800 max-w-[120px] truncate">
                          {filter.values.join(', ')}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFilter(filter.id);
                          }}
                          className="ml-1 text-slate-400 hover:text-slate-600 transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    );
                  })}

                  {/* 2. In-Progress Filter Pills */}
                  {currentField && (
                    <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-2 py-0.5 text-xs font-bold text-slate-700">
                      {(() => {
                        const fObj = FIELDS.find((f) => f.name === currentField);
                        const FIcon = fObj?.icon;
                        return FIcon ? <FIcon size={12} className="text-slate-500" /> : null;
                      })()}
                      <span>{currentField}</span>
                    </div>
                  )}

                  {currentOperator && (
                    <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-1.5 py-0.5 text-xs font-bold text-slate-600">
                      <span>{currentOperator}</span>
                    </div>
                  )}

                  {/* 3. Text Input / Placeholder */}
                  <input
                    ref={inputRef}
                    type="text"
                    value={currentField && currentOperator ? valSearchQuery : searchTerm}
                    onChange={(e) => {
                      if (currentField && currentOperator) {
                        setValSearchQuery(e.target.value);
                      } else {
                        setSearchTerm(e.target.value);
                        setDropdownOpen(false);
                      }
                    }}
                    placeholder={
                      completedFilters.length === 0 && !currentField
                        ? 'Filter Results...'
                        : currentField && currentOperator
                        ? 'Select...'
                        : ''
                    }
                    className="flex-1 min-w-[60px] bg-transparent border-none outline-none text-slate-800 text-sm py-0.5 placeholder-slate-400 focus:ring-0 p-0"
                  />

                  {/* 4. Clear/Reset Button */}
                  {(completedFilters.length > 0 || currentField || searchTerm) && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        clearAllFilters();
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Dropdown Menu */}
                {dropdownOpen && (
                  <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 z-50 py-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                    {!currentField && (
                      <div className="py-1">
                        <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Select Field
                        </div>
                        {FIELDS.map((f) => (
                          <button
                            key={f.name}
                            onClick={() => selectField(f.name)}
                            className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
                          >
                            <f.icon size={14} className="text-slate-400" />
                            <span>{f.name}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {currentField && !currentOperator && (
                      <div className="py-1">
                        <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Select Condition
                        </div>
                        {(() => {
                          let ops = ['Is', 'Is not'];
                          if (currentField === 'Employee') {
                            ops = ['Is', 'Contains'];
                          }
                          return ops;
                        })().map((op) => (
                          <button
                            key={op}
                            onClick={() => selectOperator(op)}
                            className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
                          >
                            <div className="w-4 h-4 flex items-center justify-center font-mono text-xs font-bold text-slate-400">
                              {op === 'Is' ? '=' : op === 'Contains' ? '⊃' : '!='}
                            </div>
                            <span>{op}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {currentField && currentOperator && (
                      <div className="flex flex-col max-h-[300px]">
                        <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">
                          Select values for {currentField}
                        </div>
                        {currentOperator === 'Contains' ? (
                          <div className="p-3">
                            <input
                              type="text"
                              placeholder="Type employee name..."
                              value={tempContainsText}
                              onChange={(e) => setTempContainsText(e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-purple-500"
                              autoFocus
                            />
                          </div>
                        ) : (
                          <>
                            <div className="p-2 border-b border-slate-100">
                              <input
                                type="text"
                                placeholder="Search values..."
                                value={valSearchQuery}
                                onChange={(e) => setValSearchQuery(e.target.value)}
                                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-purple-500"
                              />
                            </div>
                            <div className="overflow-y-auto flex-1 py-1 max-h-[160px]">
                              {(() => {
                                const opts = getOptionsForField(currentField);
                                const filteredOpts = opts.filter((opt) =>
                                  opt.toLowerCase().includes(valSearchQuery.toLowerCase())
                                );
                                if (filteredOpts.length === 0) {
                                  return (
                                    <div className="px-3 py-2 text-xs text-slate-400 italic">No values found</div>
                                  );
                                }
                                return filteredOpts.map((opt) => {
                                  const isChecked = tempValues.includes(opt);
                                  return (
                                    <label
                                      key={opt}
                                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => toggleTempValue(opt)}
                                        className="rounded text-purple-600 focus:ring-purple-500 cursor-pointer w-3.5 h-3.5"
                                      />
                                      <span>{opt}</span>
                                    </label>
                                  );
                                });
                              })()}
                            </div>
                          </>
                        )}
                        <div className="p-2 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                          <button
                            onClick={cancelCurrentFilter}
                            className="px-2.5 py-1 text-[10px] text-slate-500 font-bold hover:text-slate-700 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={applyCurrentFilter}
                            disabled={
                              currentOperator === 'Contains'
                                ? tempContainsText.trim() === ''
                                : tempValues.length === 0
                            }
                            className="px-3 py-1 bg-purple-600 text-white text-[10px] font-bold rounded hover:bg-purple-700 transition-colors disabled:opacity-50"
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setDropdownOpen((prev) => !prev);
                  if (!dropdownOpen) inputRef.current?.focus();
                }}
                className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-all shadow-sm"
              >
                <Filter size={14} className="text-slate-500" />
                <span>Filter</span>
              </button>
            </div>
          </div>

          {/* Multi-Select Action Banner (matching reference UI) */}
          {isSelectionMode && (
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-1">
              <div className="text-xs font-bold text-slate-800">
                {selectedRowIds.length < 10 ? `0${selectedRowIds.length}` : selectedRowIds.length}{' '}
                Employee{selectedRowIds.length === 1 ? '' : 's'} Selected
              </div>

              <div className="flex items-center gap-2">
                {selectedRowIds.length > 0 && (
                  <button
                    onClick={() =>
                      setPublishConfirmTarget({
                        type: 'bulk',
                        count: selectedRowIds.length,
                        ids: [...selectedRowIds]
                      })
                    }
                    className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send size={13} />
                    Publish
                  </button>
                )}
                <button
                  onClick={() => {
                    setIsSelectionMode(false);
                    setSelectedRowIds([]);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg shadow-sm transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {isSelectionMode && (() => {
                    const selectableRecords = filteredRecords.filter(
                      (r) => r.status !== 'Pending' && r.status !== 'Failed'
                    );
                    const isAllSelectableSelected =
                      selectableRecords.length > 0 &&
                      selectableRecords.every((r) => selectedRowIds.includes(r.id));

                    return (
                      <th className="py-4 px-4 w-12 text-center">
                        <input
                          type="checkbox"
                          disabled={selectableRecords.length === 0}
                          checked={isAllSelectableSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedRowIds(selectableRecords.map((r) => r.id));
                            } else {
                              setSelectedRowIds([]);
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title={
                            selectableRecords.length === 0
                              ? 'No eligible employees to select'
                              : 'Select All Eligible Employees'
                          }
                        />
                      </th>
                    );
                  })()}
                  <th className="py-4 px-6">Employee</th>
                  <th className="py-4 px-4">PAN Number</th>
                  <th className="py-4 px-4">Financial Year</th>
                  <th className="py-4 px-4">Assessment Year</th>
                  <th className="py-4 px-4 text-center">Status</th>
                  <th className="py-4 px-4">Last Modified by</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={isSelectionMode ? 8 : 7} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText size={36} className="text-slate-300" />
                        <p className="font-bold text-sm text-slate-600">No Form-16 records found</p>
                        <p className="text-xs text-slate-400">Try adjusting your filters or selected financial years</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedRecords.map((row) => {
                    const isSelectable = row.status !== 'Pending' && row.status !== 'Failed';
                    return (
                    <tr
                      key={row.id}
                      onClick={() => {
                        if (isSelectionMode && isSelectable) {
                          setSelectedRowIds((prev) =>
                            prev.includes(row.id)
                              ? prev.filter((id) => id !== row.id)
                              : [...prev, row.id]
                          );
                        }
                      }}
                      className={`transition-colors group ${
                        isSelectionMode
                          ? isSelectable
                            ? 'cursor-pointer'
                            : 'cursor-not-allowed'
                          : ''
                      } ${
                        isSelectionMode && selectedRowIds.includes(row.id)
                          ? 'bg-indigo-50/40 hover:bg-indigo-50/60'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      {/* Row Checkbox in Selection Mode */}
                      {isSelectionMode && (
                        <td
                          className="py-4 px-4 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            disabled={!isSelectable}
                            checked={selectedRowIds.includes(row.id)}
                            onChange={() => {
                              if (!isSelectable) return;
                              setSelectedRowIds((prev) =>
                                prev.includes(row.id)
                                  ? prev.filter((id) => id !== row.id)
                                  : [...prev, row.id]
                              );
                            }}
                            className={`w-4 h-4 rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7] ${
                              isSelectable
                                ? 'cursor-pointer'
                                : 'cursor-not-allowed opacity-35 bg-slate-100'
                            }`}
                            title={
                              !isSelectable
                                ? `Cannot select employee with ${row.status} status`
                                : 'Select employee'
                            }
                          />
                        </td>
                      )}

                      {/* Employee Info (Name & ID only) */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                            {row.empName
                              .split(' ')
                              .map((n) => n[0])
                              .join('')}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-xs">{row.empName}</p>
                            <p className="text-[11px] text-slate-400 font-medium">{row.empId}</p>
                          </div>
                        </div>
                      </td>

                      {/* PAN Number */}
                      <td className="py-4 px-4">
                        <span className="font-semibold text-slate-700 text-xs font-mono">{row.pan}</span>
                      </td>

                      {/* Financial Year */}
                      <td className="py-4 px-4">
                        <span className="font-bold text-slate-800 text-xs">{row.financialYear}</span>
                      </td>

                      {/* Assessment Year */}
                      <td className="py-4 px-4">
                        <span className="font-bold text-slate-700 text-xs">{row.assessmentYear}</span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 text-center">
                        {row.status === 'Published' ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-bold text-[11px] cursor-help"
                            title="Employee ke account mein dikh raha hai"
                          >
                            <CheckCircle2 size={13} className="text-emerald-600" />
                            Published
                          </span>
                        ) : row.status === 'Ready to Publish' || (row.status as string) === 'Uploaded' ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full font-bold text-[11px] cursor-help"
                            title="Upload ho gaya, par employee ko abhi dikhta nahi"
                          >
                            <CheckCircle2 size={13} className="text-blue-600" />
                            Ready to Publish
                          </span>
                        ) : row.status === 'Failed' ? (
                          <div className="flex flex-col items-center gap-1.5 py-0.5">
                            <span
                              className="inline-flex items-center gap-1.5 px-3 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-full font-bold text-[11px]"
                              title={row.failureReason ? `Upload failed: ${row.failureReason}` : 'Upload failed'}
                            >
                              <AlertTriangle size={12} className="text-rose-600 shrink-0" />
                              Failed
                            </span>
                            {row.failureReason && (
                              <span
                                className="text-[10px] font-semibold text-rose-600 bg-rose-50/80 border border-rose-100 rounded-md px-2 py-0.5 text-center leading-snug max-w-[210px]"
                                title={`Reason: ${row.failureReason}`}
                              >
                                {row.failureReason}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 py-0.5">
                            <span
                              className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full font-bold text-[11px] cursor-help"
                              title={row.failureReason ? `Pending: ${row.failureReason}` : 'Form-16 abhi upload nahi hua'}
                            >
                              <AlertCircle size={13} className="text-amber-600" />
                              Pending
                            </span>
                            {row.failureReason && (
                              <span
                                className="text-[10px] font-semibold text-amber-700 bg-amber-50/80 border border-amber-200 rounded-md px-2 py-0.5 text-center leading-snug max-w-[210px]"
                                title={`Reason: ${row.failureReason}`}
                              >
                                {row.failureReason}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Last Updated */}
                      <td className="py-4 px-4">
                        <p className="font-semibold text-slate-700 text-[11px]">{row.uploadedAt}</p>
                        <p className="text-[10px] text-slate-400 font-medium">By {row.uploadedBy}</p>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setDownloadRecord(row)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Download Form-16 (Part A / Part B)"
                          >
                            <Download size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setSingleEmpId(row.empId);
                              setSingleRecordId(row.id);
                              setSinglePartAFile(null);
                              setSinglePartBFile(null);
                              setSingleUploadStep(1);
                              setIsSingleProcessing(false);
                              setSingleUploadStatus('SUCCESS');
                              setSingleSimulateFail(false);
                              setIsSingleUploadModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50 transition-colors cursor-pointer"
                            title="Upload / Replace Form-16"
                          >
                            <Upload size={16} />
                          </button>
                          {/* Publish Icon (Right side of Upload icon) */}
                          <button
                            onClick={() =>
                              setPublishConfirmTarget({
                                type: 'single',
                                record: row
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Publish"
                          >
                            <Send size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer with Pagination */}
          <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-500">
            <p>
              Showing <span className="text-slate-800 font-bold">{paginatedRecords.length}</span> of{' '}
              <span className="text-slate-800 font-bold">{filteredRecords.length}</span> employees
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-3 py-1 font-bold text-slate-800">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal 1: Bulk Upload Form-16 (Step 1: Upload & Step 2: Mapping Preview) */}
      {isBulkUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div
            className={`bg-white rounded-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all duration-200 ${
              bulkModalStep === 2 || isProcessing ? 'w-full sm:w-[92vw] lg:w-[1024px] max-w-5xl' : 'max-w-3xl'
            }`}
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-100 shrink-0">
                  <FileArchive size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-800">
                      Bulk Upload Form-16
                    </h3>
                    <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-extrabold rounded-full uppercase tracking-wider">
                      {isProcessing || bulkModalStep === 2
                        ? 'Step 2 of 2'
                        : 'Step 1 of 2'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {isProcessing || bulkModalStep === 2
                      ? 'Review the results of your import and download any failed records.'
                      : 'Upload multiple Form-16 PDFs (Part A & Part B) in bulk'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  if (!isProcessing) {
                    processingTimersRef.current.forEach(clearTimeout);
                    processingTimersRef.current = [];
                    setIsProcessing(false);
                    setIsBulkUploadModalOpen(false);
                    setBulkModalStep(1);
                    setBulkFile(null);
                  }
                }}
                disabled={isProcessing}
                className={`text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${
                  isProcessing ? 'opacity-30 cursor-not-allowed pointer-events-none' : ''
                }`}
              >
                <X size={18} />
              </button>
            </div>

            {bulkModalStep === 1 ? (
              isProcessing ? (
                // ================= STEP 1: PROCESSING / LOADING SCREEN (MATCHING SCREENSHOT 2) =================
                <>
                  {/* Stepper matching Screenshot 2 */}
                  <div className="border-b border-slate-100 py-5 bg-white select-none">
                    <div className="flex items-center justify-between max-w-2xl mx-auto px-6 relative">
                      {/* Connecting Line */}
                      <div className="absolute left-8 right-8 top-3 h-[2px] bg-slate-100 -translate-y-1/2 -z-0">
                        <div className="h-full bg-[#444CE7] w-full transition-all duration-300" />
                      </div>

                      {/* Step 1: Upload File (Completed) */}
                      <div className="flex flex-col items-center relative z-10">
                        <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                          <Check size={12} strokeWidth={3} className="text-[#444CE7]" />
                        </div>
                        <span className="text-[11px] mt-2 font-bold text-slate-400">
                          Upload File
                        </span>
                      </div>

                      {/* Step 2: Import Results (Active) */}
                      <div className="flex flex-col items-center relative z-10">
                        <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                          <div className="w-2.5 h-2.5 bg-[#444CE7] rounded-full" />
                        </div>
                        <span className="text-[11px] mt-2 font-bold text-[#444CE7]">
                          Import Results
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Body: Centered Loader & Status Message */}
                  <div className="p-8 flex-grow overflow-y-auto min-h-[350px] bg-white flex flex-col justify-center items-center">
                    <div className="flex flex-col items-center justify-center h-full min-h-[250px] animate-in fade-in duration-200 space-y-4">
                      {/* Circular loader with document icon */}
                      <div className="relative w-16 h-16 flex items-center justify-center">
                        {/* Outer circle */}
                        <div className="absolute inset-0 rounded-full border-[3px] border-slate-100" />
                        {/* Spinning arc */}
                        <div className="absolute inset-0 rounded-full border-[3px] border-t-[#444CE7] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                        {/* Document icon */}
                        <FileUp size={20} className="text-[#444CE7]" />
                      </div>

                      {/* Status message */}
                      <div className="text-center space-y-1.5">
                        <h4 className="text-sm font-bold text-slate-800">Processing your import...</h4>
                        <p className="text-xs text-slate-400 font-semibold">This may take a moment. Please do not close this window.</p>
                      </div>

                      {/* Bouncing dots loading indicator */}
                      <div className="flex gap-1.5 justify-center pt-2">
                        <div className="w-2 h-2 bg-[#444CE7] rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <div className="w-2 h-2 bg-[#444CE7] rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="w-2 h-2 bg-[#444CE7] rounded-full animate-bounce" />
                      </div>
                    </div>
                  </div>

                  {/* Footer matching screenshot 2: Disabled Done button */}
                  <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
                    <button
                      type="button"
                      disabled
                      className="px-6 py-2 bg-indigo-200 text-white font-bold text-xs rounded-lg cursor-not-allowed select-none opacity-80"
                    >
                      Done
                    </button>
                  </div>
                </>
              ) : (
                // ================= STEP 1: UPLOAD SCREEN =================
                <>
                  <div className="p-6 space-y-5 overflow-y-auto">
                  {/* Meta Info: Financial Year & Business Unit */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Financial Year */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Financial Year
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          readOnly
                          disabled
                          value={formattedBulkFY}
                          className="w-full bg-slate-100/80 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg p-2.5 pr-8 cursor-not-allowed focus:outline-none select-none"
                        />
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      </div>
                    </div>

                    {/* Business Unit */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Business Unit
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          readOnly
                          disabled
                          value={selectedBUs.length > 0 ? selectedBUs.join(', ') : 'CollabCRM'}
                          className="w-full bg-slate-100/80 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg p-2.5 pr-8 cursor-not-allowed focus:outline-none select-none"
                        />
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Helper Notice Box (Yellow/Amber Border & Background) */}
                  <div className="border border-amber-300 bg-amber-50/60 rounded-lg p-3.5 flex items-start gap-3">
                    <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-900 leading-relaxed font-medium">
                      Upload a ZIP with separate Part A and Part B PDFs per employee, named using their PAN.
                    </p>
                  </div>

                  {/* Two-Column Layout: Dropzone (Left) & Instructions (Right) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                    {/* Left: Redesigned File Selection Block */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                          setBulkFile(e.dataTransfer.files[0]);
                        }
                      }}
                      className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-all min-h-[220px] ${
                        isDragging
                          ? 'border-indigo-500 bg-indigo-50/50'
                          : 'border-blue-200 hover:border-blue-400 bg-blue-50/10 hover:bg-blue-50/20'
                      }`}
                    >
                      <input
                        type="file"
                        ref={bulkFileInputRef}
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setBulkFile(e.target.files[0]);
                          }
                        }}
                        accept=".zip"
                        className="hidden"
                      />

                      {bulkFile ? (
                        <div className="w-full flex flex-col items-center">
                          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-2.5 border border-emerald-100">
                            <CheckCircle2 size={24} />
                          </div>
                          <p className="text-xs font-bold text-slate-800 truncate max-w-[200px]" title={bulkFile.name}>
                            {bulkFile.name}
                          </p>
                          <p className="text-[11px] text-slate-400 mb-3">
                            {(bulkFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => bulkFileInputRef.current?.click()}
                              className="px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-semibold text-xs rounded-lg transition-all"
                            >
                              Change File
                            </button>
                            <button
                              type="button"
                              onClick={() => setBulkFile(null)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                              title="Remove file"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-3 border border-blue-100/60 shadow-xs">
                            <FileUp size={22} className="text-indigo-600" />
                          </div>
                          <p className="text-xs md:text-sm font-bold text-slate-800 mb-1">
                            Drag & drop your file here
                          </p>
                          <p className="text-[11px] text-slate-400 mb-4">
                            or click the button below to browse from your computer
                          </p>
                          <button
                            type="button"
                            onClick={() => bulkFileInputRef.current?.click()}
                            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-all inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            Browse Files
                          </button>
                          <p className="text-[10.5px] text-amber-900/80 font-medium mt-4">
                            Max file size: 50 MB. Accepted formats: .zip.
                          </p>
                        </>
                      )}
                    </div>

                    {/* Right: Instructions Block & Override Checkbox */}
                    <div className="flex flex-col gap-3">
                      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-start flex-1">
                        <h4 className="text-sm font-bold text-slate-900 mb-4">Instructions</h4>
                        <div className="space-y-4">
                          <div className="flex items-start gap-3">
                            <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              Do not change the file naming format provided for Part A and Part B PDFs.
                            </p>
                          </div>

                          <div className="flex items-start gap-3">
                            <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              PDF files must be named using the employee's valid <span className="text-red-500 font-semibold">PAN number</span>.
                            </p>
                          </div>

                          <div className="flex items-start gap-3">
                            <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              Once the import is complete, verify that the data has been accurately imported. Cross-check a few records to ensure consistency.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Override Checkbox */}
                      <label className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-100/70 transition-all select-none">
                        <input
                          type="checkbox"
                          checked={overrideExisting}
                          onChange={(e) => setOverrideExisting(e.target.checked)}
                          className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-xs font-semibold text-slate-700">
                          Override existing file if any.
                        </span>
                      </label>
                    </div>
                  </div>

                </div>

                <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      processingTimersRef.current.forEach(clearTimeout);
                      processingTimersRef.current = [];
                      setIsProcessing(false);
                      setIsBulkUploadModalOpen(false);
                      setBulkFile(null);
                    }}
                    className="px-4 py-2 border border-slate-200 text-slate-600 font-bold text-xs rounded-lg hover:bg-white transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkUploadSubmit}
                    className="px-6 py-2 bg-indigo-600 text-white font-bold text-xs rounded-lg hover:bg-indigo-700 shadow-md shadow-indigo-100 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Upload size={14} /> Upload
                  </button>
                </div>
              </>
            )
            ) : (
              // ================= STEP 2: IMPORT RESULTS SCREEN (MATCHING SCREENSHOT 2 & 3) =================
              <>
                {/* Stepper Bar across top matching Screenshot 2 & 3 */}
                <div className="border-b border-slate-100 py-5 bg-white select-none">
                  <div className="flex items-center justify-between max-w-2xl mx-auto px-6 relative">
                    {/* Connecting Line */}
                    <div className="absolute left-8 right-8 top-3 h-[2px] bg-slate-100 -translate-y-1/2 -z-0">
                      <div className="h-full bg-[#444CE7] w-full transition-all duration-300" />
                    </div>

                    {/* Step 1: Upload File (Completed) */}
                    <div className="flex flex-col items-center relative z-10">
                      <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                        <Check size={12} strokeWidth={3} className="text-[#444CE7]" />
                      </div>
                      <span className="text-[11px] mt-2 font-bold text-slate-400">
                        Upload File
                      </span>
                    </div>

                    {/* Step 2: Import Results (Active) */}
                    <div className="flex flex-col items-center relative z-10">
                      <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                        <div className="w-2.5 h-2.5 bg-[#444CE7] rounded-full" />
                      </div>
                      <span className="text-[11px] mt-2 font-bold text-[#444CE7]">
                        Import Results
                      </span>
                    </div>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-8 space-y-6 overflow-y-auto flex-grow flex flex-col justify-center min-h-[380px] bg-slate-50/20">
                  {importSummary.failureCount > 0 && importSummary.successCount === 0 ? (
                    // ---------------- CASE 2: ALL RECORDS FAILED (SCREENSHOT 3) ----------------
                    <div className="w-full max-w-2xl mx-auto space-y-6 animate-in fade-in duration-200">
                      {/* Red Alert Banner */}
                      <div className="w-full bg-rose-50/70 border border-rose-200/80 rounded-md p-3.5 flex items-center gap-3 shadow-xs">
                        <div className="p-1 bg-rose-100 rounded-full text-rose-600 shrink-0">
                          <AlertCircle size={16} />
                        </div>
                        <span className="text-xs font-semibold text-rose-900">
                          All records failed to import. Please review your file, correct the errors, and re-upload.
                        </span>
                      </div>

                      {/* Single Centered Failure Card */}
                      <div className="max-w-lg mx-auto w-full">
                        <div className="border border-rose-100 bg-white rounded-xl p-6 shadow-xs flex flex-col justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-rose-50 rounded-full flex items-center justify-center text-rose-500 border border-rose-100 shrink-0">
                              <X size={18} strokeWidth={2.5} />
                            </div>
                            <div>
                              <div className="text-3xl font-black text-slate-800 leading-none">
                                {importSummary.failureCount}
                              </div>
                              <div className="text-xs text-slate-500 font-semibold mt-1">
                                Record(s) failed to import
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 mt-6">
                            <button
                              type="button"
                              onClick={() => {
                                setIsBulkUploadModalOpen(false);
                                setBulkModalStep(1);
                                setBulkFile(null);
                                setCompletedFilters([
                                  {
                                    id: 'status-failed-filter',
                                    field: 'Status',
                                    operator: 'Is',
                                    values: ['Failed']
                                  }
                                ]);
                                setCurrentPage(1);
                                setSearchTerm('');
                                showToast('Filtered records by Status: Failed');
                              }}
                              className="w-full py-2.5 px-4 bg-indigo-50/70 hover:bg-indigo-100 text-[#444CE7] border border-indigo-100 text-xs font-bold rounded-lg transition-all cursor-pointer text-center whitespace-nowrap"
                            >
                              View Error Messages
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : importSummary.failureCount > 0 ? (
                    // ---------------- CASE 1: PARTIAL FAILED & PARTIAL SUCCESS (SCREENSHOT 2) ----------------
                    <div className="w-full max-w-2xl mx-auto space-y-6 animate-in fade-in duration-200">
                      {/* Amber Alert Banner */}
                      <div className="w-full bg-amber-50/60 border border-amber-200/80 rounded-md p-3.5 flex items-center gap-3 shadow-xs">
                        <div className="p-1 bg-amber-100 rounded-full text-amber-600 shrink-0">
                          <AlertTriangle size={16} />
                        </div>
                        <span className="text-xs font-semibold text-amber-900">
                          Some records failed to import. Please review and correct them, then re-upload.
                        </span>
                      </div>

                      {/* 2 Summary Cards Side by Side */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                        {/* Success Card */}
                        <div className="border border-slate-200 bg-white rounded-xl p-6 flex items-center gap-5 shadow-xs">
                          <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100/60 shrink-0">
                            <Check size={24} strokeWidth={2.5} />
                          </div>
                          <div>
                            <div className="text-3xl font-black text-slate-800 leading-none">
                              {importSummary.successCount}
                            </div>
                            <div className="text-xs text-slate-500 font-semibold mt-1">
                              Record(s) imported successfully
                            </div>
                          </div>
                        </div>

                        {/* Failure Card */}
                        <div className="border border-rose-100 bg-white rounded-xl p-6 shadow-xs flex flex-col justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-rose-50 rounded-full flex items-center justify-center text-rose-500 border border-rose-100 shrink-0">
                              <X size={18} strokeWidth={2.5} />
                            </div>
                            <div>
                              <div className="text-2xl font-black text-slate-800 leading-none">
                                {importSummary.failureCount}
                              </div>
                              <div className="text-xs text-slate-500 font-semibold mt-1">
                                Record(s) failed to import
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col gap-2 mt-4">
                            <button
                              type="button"
                              onClick={() => {
                                setIsBulkUploadModalOpen(false);
                                setBulkModalStep(1);
                                setBulkFile(null);
                                setCompletedFilters([
                                  {
                                    id: 'status-failed-filter',
                                    field: 'Status',
                                    operator: 'Is',
                                    values: ['Failed']
                                  }
                                ]);
                                setCurrentPage(1);
                                setSearchTerm('');
                                showToast('Filtered records by Status: Failed');
                              }}
                              className="w-full py-2 px-3 bg-indigo-50/70 hover:bg-indigo-100 text-[#444CE7] border border-indigo-100 text-xs font-bold rounded-lg transition-all cursor-pointer text-center"
                            >
                              View Error Messages
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // ---------------- CASE 3: ALL RECORDS SUCCESSFUL ----------------
                    <div className="w-full max-w-2xl mx-auto space-y-6 animate-in fade-in duration-200">
                      {/* Green Alert Banner */}
                      <div className="w-full bg-emerald-50/70 border border-emerald-200/80 rounded-md p-3.5 flex items-center gap-3 shadow-xs">
                        <div className="p-1 bg-emerald-100 rounded-full text-emerald-600 shrink-0">
                          <CheckCircle2 size={16} />
                        </div>
                        <span className="text-xs font-semibold text-emerald-900">
                          All records imported successfully!
                        </span>
                      </div>

                      {/* Centered Success Card */}
                      <div className="max-w-md mx-auto w-full pt-2">
                        <div className="border border-slate-200 bg-white rounded-xl p-6 flex items-center gap-5 shadow-xs">
                          <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100/60 shrink-0">
                            <Check size={26} strokeWidth={3} />
                          </div>
                          <div>
                            <div className="text-3xl font-black text-slate-800 leading-none">
                              {importSummary.successCount}
                            </div>
                            <div className="text-xs text-slate-500 font-semibold mt-1.5">
                              Record(s) imported successfully
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 2 Footer: Start Again & Conditional Push to Employee's account */}
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsBulkUploadModalOpen(false);
                        setBulkModalStep(1);
                        setBulkFile(null);
                        setSimulateAllFail(false);
                        setMappingRecords(MOCK_MAPPING_DATA);
                      }}
                      className="px-5 py-2.5 border border-slate-200 text-slate-600 font-bold text-sm rounded-lg hover:bg-white transition-all cursor-pointer shadow-xs"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBulkModalStep(1);
                        setBulkFile(null);
                        setSimulateAllFail(false);
                        setMappingRecords(MOCK_MAPPING_DATA);
                      }}
                      className="px-5 py-2.5 border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold text-sm rounded-lg hover:bg-indigo-100 transition-all flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                      <RotateCcw size={15} /> Start Again
                    </button>
                    {importSummary.successCount > 0 && (
                      <button
                        type="button"
                        onClick={handleConfirmMappingUpload}
                        className="px-6 py-2.5 bg-indigo-600 text-white font-bold text-sm rounded-lg hover:bg-indigo-700 shadow-md shadow-indigo-100 transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <Send size={15} /> Publish to Employee's account
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Error Messages Modal from "View Error Messages" */}
      {showErrorModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-lg border border-rose-100">
                  <AlertCircle size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Import Error Messages</h4>
                  <p className="text-[11px] text-slate-500">Details of Form-16 records that failed to import</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowErrorModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 overflow-y-auto max-h-[60vh]">
              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3">Emp Code</th>
                      <th className="py-2.5 px-3">Employee Name</th>
                      <th className="py-2.5 px-3">Error Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {importSummary.failedList.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{item.empCode}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-800">{item.empName}</td>
                        <td className="py-2.5 px-3">
                          <span className="inline-flex items-center gap-1.5 text-rose-600 font-semibold text-[11px] bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100">
                            <AlertCircle size={12} className="shrink-0" />
                            {item.status === 'PAN_MISSING_PROFILE'
                              ? 'PAN missing in profile'
                              : item.status === 'PAN_MISSING_FILE'
                              ? 'No file found for this PAN number'
                              : 'PAN not matching with profile'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-3 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowErrorModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Download Form-16 Selection (Part A / Part B) */}
      {downloadRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                  <Download size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Download Form-16</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {downloadRecord.empName} ({downloadRecord.empId}) • FY {downloadRecord.financialYear}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDownloadRecord(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-3.5">
              <p className="text-xs text-slate-600 font-medium mb-1">
                Please select which Form-16 part you want to download:
              </p>

              {/* Option 1: Part A */}
              <div className="border border-slate-200 hover:border-indigo-300 bg-slate-50/50 hover:bg-indigo-50/30 rounded-xl p-4 transition-all flex items-center justify-between group">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-indigo-100/80 text-indigo-700 rounded-lg shrink-0 mt-0.5 border border-indigo-200">
                    <FileText size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 group-hover:text-indigo-900">
                      Form-16 (Part A)
                    </h4>
                    <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                      TRACES TDS Certificate & Tax Deduction Details
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const emp = downloadRecord.empName;
                    downloadForm16PartA(downloadRecord);
                    setDownloadRecord(null);
                    showToast(`Downloaded Form-16 Part A PDF for ${emp}`);
                  }}
                  style={{ backgroundColor: '#444CE7' }}
                  className="px-3.5 py-1.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold text-xs rounded-lg shadow-sm hover:shadow transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Download size={13} /> Part A
                </button>
              </div>

              {/* Option 2: Part B */}
              <div className="border border-slate-200 hover:border-purple-300 bg-slate-50/50 hover:bg-purple-50/30 rounded-xl p-4 transition-all flex items-center justify-between group">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-purple-100/80 text-purple-700 rounded-lg shrink-0 mt-0.5 border border-purple-200">
                    <FileText size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 group-hover:text-purple-900">
                      Form-16 (Part B)
                    </h4>
                    <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                      Salary Breakdown, Exemptions & Tax Computations
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const emp = downloadRecord.empName;
                    downloadForm16PartB(downloadRecord);
                    setDownloadRecord(null);
                    showToast(`Downloaded Form-16 Part B PDF for ${emp}`);
                  }}
                  style={{ backgroundColor: '#444CE7' }}
                  className="px-3.5 py-1.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold text-xs rounded-lg shadow-sm hover:shadow transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Download size={13} /> Part B
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setDownloadRecord(null)}
                className="px-5 py-2 border border-slate-200 text-slate-600 font-bold text-xs rounded-lg hover:bg-white transition-all cursor-pointer shadow-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Single Employee Form-16 Upload */}
      {isSingleUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div
            className={`bg-white rounded-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all duration-200 ${
              singleUploadStep === 2 || isSingleProcessing ? 'max-w-2xl' : 'max-w-lg'
            }`}
          >
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-50 text-purple-600 rounded-xl border border-purple-100 shrink-0">
                  <Upload size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-800">
                      Upload Form-16 - {singleCurrentEmp?.empName || 'Employee'}
                    </h3>
                    {(isSingleProcessing || singleUploadStep === 2) && (
                      <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-extrabold rounded-full uppercase tracking-wider">
                        Step 2 of 2
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {isSingleProcessing
                      ? 'Processing your import...'
                      : singleUploadStep === 2
                      ? 'Review the results of your import.'
                      : 'Upload Part A (TRACES) and Part B (Salary breakdown)'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  if (!isSingleProcessing) {
                    singleProcessingTimersRef.current.forEach(clearTimeout);
                    singleProcessingTimersRef.current = [];
                    setIsSingleProcessing(false);
                    setIsSingleUploadModalOpen(false);
                    setSingleUploadStep(1);
                    setSinglePartAFile(null);
                    setSinglePartBFile(null);
                  }
                }}
                disabled={isSingleProcessing}
                className={`text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${
                  isSingleProcessing ? 'opacity-30 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                }`}
              >
                <X size={18} />
              </button>
            </div>

            {singleUploadStep === 1 ? (
              isSingleProcessing ? (
                // ================= STEP 1: PROCESSING / LOADING SCREEN =================
                <>
                  {/* Stepper matching Bulk Upload */}
                  <div className="border-b border-slate-100 py-5 bg-white select-none">
                    <div className="flex items-center justify-between max-w-xl mx-auto px-6 relative">
                      {/* Connecting Line */}
                      <div className="absolute left-8 right-8 top-3 h-[2px] bg-slate-100 -translate-y-1/2 -z-0">
                        <div className="h-full bg-[#444CE7] w-full transition-all duration-300" />
                      </div>

                      {/* Step 1: Upload File (Completed) */}
                      <div className="flex flex-col items-center relative z-10">
                        <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                          <Check size={12} strokeWidth={3} className="text-[#444CE7]" />
                        </div>
                        <span className="text-[11px] mt-2 font-bold text-slate-400">
                          Upload File
                        </span>
                      </div>

                      {/* Step 2: Import Results (Active) */}
                      <div className="flex flex-col items-center relative z-10">
                        <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                          <div className="w-2.5 h-2.5 bg-[#444CE7] rounded-full" />
                        </div>
                        <span className="text-[11px] mt-2 font-bold text-[#444CE7]">
                          Import Results
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Body: Centered Loader & Status Message */}
                  <div className="p-8 flex-grow overflow-y-auto min-h-[350px] bg-white flex flex-col justify-center items-center">
                    <div className="flex flex-col items-center justify-center h-full min-h-[250px] animate-in fade-in duration-200 space-y-4">
                      {/* Circular loader with document icon */}
                      <div className="relative w-16 h-16 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border-[3px] border-slate-100" />
                        <div className="absolute inset-0 rounded-full border-[3px] border-t-[#444CE7] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                        <FileUp size={20} className="text-[#444CE7]" />
                      </div>

                      {/* Status message */}
                      <div className="text-center space-y-1.5">
                        <h4 className="text-sm font-bold text-slate-800">Processing your import...</h4>
                        <p className="text-xs text-slate-400 font-semibold">This may take a moment. Please do not close this window.</p>
                      </div>

                      {/* Bouncing dots loading indicator */}
                      <div className="flex gap-1.5 justify-center pt-2">
                        <div className="w-2 h-2 bg-[#444CE7] rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <div className="w-2 h-2 bg-[#444CE7] rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="w-2 h-2 bg-[#444CE7] rounded-full animate-bounce" />
                      </div>
                    </div>
                  </div>

                  {/* Footer: Disabled Done button */}
                  <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
                    <button
                      type="button"
                      disabled
                      className="px-6 py-2 bg-indigo-200 text-white font-bold text-xs rounded-lg cursor-not-allowed select-none opacity-80"
                    >
                      Done
                    </button>
                  </div>
                </>
              ) : (
                // ================= STEP 1: INITIAL UPLOAD FORM =================
                <>
                  <div className="p-6 space-y-4 overflow-y-auto">
                    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-800">Part A (TRACES Certificate)</span>
                      </div>
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setSinglePartAFile(e.target.files?.[0] || null)}
                        className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                      />
                      <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                        Supported format: .PDF • Max file size: 2MB
                      </p>
                    </div>

                    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-800">Part B (Annexure & Computations)</span>
                      </div>
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setSinglePartBFile(e.target.files?.[0] || null)}
                        className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                      />
                      <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                        Supported format: .PDF • Max file size: 2MB
                      </p>
                    </div>

                    {/* Simulation Toggle for testing fail scenario */}
                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={singleSimulateFail}
                          onChange={(e) => setSingleSimulateFail(e.target.checked)}
                          className="w-3.5 h-3.5 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-[11px] font-medium text-slate-500 hover:text-slate-700">
                          Simulate import failure (for testing error view)
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setIsSingleUploadModalOpen(false)}
                      className="px-4 py-2 border border-slate-200 text-slate-600 font-bold text-xs rounded-md hover:bg-white transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSingleUploadSubmit}
                      style={{ backgroundColor: '#444CE7' }}
                      className="px-6 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold text-xs rounded-md shadow-md shadow-indigo-100 transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Upload size={14} /> Upload
                    </button>
                  </div>
                </>
              )
            ) : (
              // ================= STEP 2: IMPORT RESULTS SCREEN =================
              <>
                {/* Stepper Bar across top */}
                <div className="border-b border-slate-100 py-5 bg-white select-none">
                  <div className="flex items-center justify-between max-w-xl mx-auto px-6 relative">
                    {/* Connecting Line */}
                    <div className="absolute left-8 right-8 top-3 h-[2px] bg-slate-100 -translate-y-1/2 -z-0">
                      <div className="h-full bg-[#444CE7] w-full transition-all duration-300" />
                    </div>

                    {/* Step 1: Upload File (Completed) */}
                    <div className="flex flex-col items-center relative z-10">
                      <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                        <Check size={12} strokeWidth={3} className="text-[#444CE7]" />
                      </div>
                      <span className="text-[11px] mt-2 font-bold text-slate-400">
                        Upload File
                      </span>
                    </div>

                    {/* Step 2: Import Results (Active) */}
                    <div className="flex flex-col items-center relative z-10">
                      <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                        <div className="w-2.5 h-2.5 bg-[#444CE7] rounded-full" />
                      </div>
                      <span className="text-[11px] mt-2 font-bold text-[#444CE7]">
                        Import Results
                      </span>
                    </div>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-8 space-y-6 overflow-y-auto flex-grow flex flex-col justify-center min-h-[350px] bg-slate-50/20">
                  {singleUploadStatus === 'FAILED' ? (
                    // ---------------- FAILED VIEW ----------------
                    <div className="w-full max-w-xl mx-auto space-y-5 animate-in fade-in duration-200">
                      {/* Red Alert Banner */}
                      <div className="w-full bg-rose-50/70 border border-rose-200/80 rounded-md p-3.5 flex items-center gap-3 shadow-xs">
                        <div className="p-1 bg-rose-100 rounded-full text-rose-600 shrink-0">
                          <AlertCircle size={16} />
                        </div>
                        <span className="text-xs font-semibold text-rose-900">
                          Record failed to import. Please review your file, correct the errors, and re-upload.
                        </span>
                      </div>

                      {/* Centered Failure Card */}
                      <div className="max-w-md mx-auto w-full pt-1">
                        <div className="border border-rose-100 bg-white rounded-xl p-6 shadow-xs flex items-center gap-5">
                          <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-500 border border-rose-100 shrink-0">
                            <X size={26} strokeWidth={2.5} />
                          </div>
                          <div>
                            <div className="text-3xl font-black text-slate-800 leading-none">
                              1
                            </div>
                            <div className="text-xs text-slate-500 font-semibold mt-1.5">
                              Record(s) failed to import
                            </div>
                            <div className="text-[11px] text-rose-600 font-medium mt-1">
                              Part B missing for this PAN number
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // ---------------- SUCCESS VIEW ----------------
                    <div className="w-full max-w-xl mx-auto space-y-5 animate-in fade-in duration-200">
                      {/* Green Alert Banner */}
                      <div className="w-full bg-emerald-50/70 border border-emerald-200/80 rounded-md p-3.5 flex items-center gap-3 shadow-xs">
                        <div className="p-1 bg-emerald-100 rounded-full text-emerald-600 shrink-0">
                          <CheckCircle2 size={16} />
                        </div>
                        <span className="text-xs font-semibold text-emerald-900">
                          Form-16 imported successfully for {singleCurrentEmp?.empName}!
                        </span>
                      </div>

                      {/* Centered Success Card */}
                      <div className="max-w-md mx-auto w-full pt-1">
                        <div className="border border-slate-200 bg-white rounded-xl p-6 flex items-center gap-5 shadow-xs">
                          <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100/60 shrink-0">
                            <Check size={26} strokeWidth={3} />
                          </div>
                          <div>
                            <div className="text-3xl font-black text-slate-800 leading-none">
                              1
                            </div>
                            <div className="text-xs text-slate-500 font-semibold mt-1.5">
                              Record(s) imported successfully
                            </div>
                            <div className="text-[11px] text-slate-400 font-medium mt-1">
                              {singleCurrentEmp?.empName} ({singleCurrentEmp?.empId}) • PAN: {singleCurrentEmp?.pan}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 2 Footer */}
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSingleUploadModalOpen(false);
                        setSingleUploadStep(1);
                        setSinglePartAFile(null);
                        setSinglePartBFile(null);
                        if (singleUploadStatus === 'SUCCESS') {
                          showToast(`Form-16 uploaded successfully for ${singleCurrentEmp?.empName}!`);
                        }
                      }}
                      className="px-5 py-2.5 border border-slate-200 text-slate-600 font-bold text-sm rounded-lg hover:bg-white transition-all cursor-pointer shadow-xs"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSingleUploadStep(1);
                        setSinglePartAFile(null);
                        setSinglePartBFile(null);
                        setSingleUploadStatus('SUCCESS');
                      }}
                      className="px-5 py-2.5 border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold text-sm rounded-lg hover:bg-indigo-100 transition-all flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                      <RotateCcw size={15} /> Start Again
                    </button>
                    {singleUploadStatus === 'SUCCESS' && (
                      <button
                        type="button"
                        onClick={handleSinglePublishSubmit}
                        style={{ backgroundColor: '#444CE7' }}
                        className="px-6 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold text-sm rounded-lg shadow-md shadow-indigo-100 transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <Send size={15} /> Publish to Employee's account
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal 3: Preview Form-16 Summary */}
      {previewRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
                  <FileText size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    Form-16 Details • {previewRecord.empName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {previewRecord.empId} • FY {previewRecord.financialYear} • AY {previewRecord.assessmentYear}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewRecord(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Assessment Year</span>
                  <p className="text-sm font-black text-slate-800">{previewRecord.assessmentYear}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Gross Salary</span>
                  <p className="text-sm font-black text-indigo-700">₹{previewRecord.grossSalary.toLocaleString('en-IN')}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Total TDS Deposited</span>
                  <p className="text-sm font-black text-emerald-600">₹{previewRecord.tdsDeducted.toLocaleString('en-IN')}</p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Document Status</h4>
                <div className="border border-slate-200 rounded-xl p-4 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText size={20} className="text-indigo-600" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">Employee Profile Form-16 Document</p>
                      <p className="text-[11px] text-slate-400">Available on Employee Portal</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        previewRecord.status === 'Published'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : previewRecord.status === 'Ready to Publish'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : previewRecord.status === 'Failed'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {previewRecord.status}
                    </span>
                    {previewRecord.failureReason && (
                      <span
                        className={`text-[10.5px] font-semibold border rounded-md px-2 py-0.5 max-w-[240px] text-right ${
                          previewRecord.status === 'Failed'
                            ? 'text-rose-600 bg-rose-50 border-rose-100'
                            : 'text-amber-700 bg-amber-50 border-amber-200'
                        }`}
                      >
                        {previewRecord.failureReason}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-semibold">
                Uploaded: {previewRecord.uploadedAt} by {previewRecord.uploadedBy}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewRecord(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 font-bold text-xs rounded-xl hover:bg-white"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    showToast(`Downloading Form-16 for ${previewRecord.empName}`);
                  }}
                  className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 flex items-center gap-2 shadow-sm"
                >
                  <Download size={14} /> Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Publish Form-16 Dialog */}
      {isPublishModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100 shadow-xs">
                  <Send size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    Publish Form-16 for FY {publishActiveFY}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Select employees to publish Form-16. Only employees with successfully uploaded Form-16 can be selected.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPublishModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Filter / Search Bar */}
            <div className="px-6 py-3.5 bg-slate-50/40 border-b border-slate-100 flex items-center justify-end">
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Search employee or PAN..."
                  value={publishSearchTerm}
                  onChange={(e) => setPublishSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-y-auto max-h-[50vh] p-6">
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4 w-12 text-center">
                        <input
                          type="checkbox"
                          checked={isAllEligibleSelected}
                          onChange={toggleSelectAllEligible}
                          disabled={eligiblePublishRecords.length === 0}
                          className="w-4 h-4 rounded text-emerald-600 border-slate-300 focus:ring-emerald-500 cursor-pointer disabled:opacity-40"
                          title="Select / Unselect all eligible employees"
                        />
                      </th>
                      <th className="py-3 px-4">Employee</th>
                      <th className="py-3 px-4">PAN Number</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPublishModalRecords.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          No employees found for FY {publishActiveFY}
                        </td>
                      </tr>
                    ) : (
                      filteredPublishModalRecords.map((row) => {
                        const isEligible = row.status === 'Ready to Publish' || (row.status as string) === 'Uploaded';
                        const isPublished = row.status === 'Published';
                        const isChecked = selectedForPublish.includes(row.id);

                        return (
                          <tr
                            key={row.id}
                            className={`transition-colors ${
                              isEligible
                                ? 'hover:bg-slate-50/80 cursor-pointer'
                                : 'bg-slate-50/30'
                            }`}
                            onClick={() => {
                              if (isEligible) {
                                toggleEmployeePublish(row.id);
                              }
                            }}
                          >
                            <td
                              className="py-3.5 px-4 text-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {isEligible ? (
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleEmployeePublish(row.id)}
                                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                  title="Select to publish Form-16"
                                />
                              ) : (
                                <div className="relative inline-flex items-center justify-center group/tip cursor-not-allowed">
                                  <input
                                    type="checkbox"
                                    checked={false}
                                    disabled
                                    className="w-4 h-4 rounded border-slate-300 opacity-30 cursor-not-allowed bg-slate-100 pointer-events-none"
                                  />
                                  {/* Custom Tooltip on hover: positioned to the right of the checkbox with arrow pointing left */}
                                  <div className="absolute left-full ml-2.5 top-1/2 -translate-y-1/2 hidden group-hover/tip:flex items-center pointer-events-none z-[60] animate-in fade-in zoom-in-95 duration-150">
                                    <div
                                      className="w-1.5 h-2.5 bg-slate-900 -mr-[1px] shrink-0"
                                      style={{ clipPath: 'polygon(100% 0, 0 50%, 100% 100%)' }}
                                    />
                                    <div className="bg-slate-900 text-white text-[11px] font-semibold py-1 px-2.5 rounded-md shadow-2xl whitespace-nowrap">
                                      {row.status === 'Pending'
                                        ? 'Form-16 not available for this employee.'
                                        : row.status === 'Published'
                                        ? 'Form-16 already published for this employee.'
                                        : row.failureReason
                                        ? `Upload failed: ${row.failureReason}`
                                        : 'Form-16 not available for this employee.'}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className={`w-7 h-7 rounded-full text-white flex items-center justify-center font-bold text-[10px] ${
                                    isPublished
                                      ? 'bg-emerald-500'
                                      : isEligible
                                      ? 'bg-blue-500'
                                      : row.status === 'Failed'
                                      ? 'bg-rose-400'
                                      : 'bg-slate-400'
                                  }`}
                                >
                                  {row.empName
                                    .split(' ')
                                    .map((n) => n[0])
                                    .join('')}
                                </div>
                                <div>
                                  <p className={`font-bold text-xs ${isEligible ? 'text-slate-900' : 'text-slate-600'}`}>
                                    {row.empName}
                                  </p>
                                  <p className="text-[10px] text-slate-400 font-medium">{row.empId}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono font-semibold text-slate-700 text-xs">
                              {row.pan}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {isPublished ? (
                                <span
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-bold text-[10px]"
                                  title="Employee ke account mein dikh raha hai"
                                >
                                  <CheckCircle2 size={11} className="text-emerald-600" />
                                  Published
                                </span>
                              ) : isEligible ? (
                                <span
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full font-bold text-[10px]"
                                  title="Upload ho gaya, par employee ko abhi dikhta nahi"
                                >
                                  <CheckCircle2 size={11} className="text-blue-600" />
                                  Ready to Publish
                                </span>
                              ) : row.status === 'Failed' ? (
                                <span
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-full font-bold text-[10px]"
                                  title={row.failureReason ? `Upload error: ${row.failureReason}` : 'Upload mein error aaya'}
                                >
                                  <AlertTriangle size={11} className="text-rose-600" />
                                  Failed
                                </span>
                              ) : (
                                <span
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full font-bold text-[10px]"
                                  title="Form-16 not available for this employee."
                                >
                                  <AlertCircle size={11} className="text-amber-600" />
                                  Pending
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsPublishModalOpen(false)}
                className="px-5 py-2.5 border border-slate-200 text-slate-600 font-bold text-sm rounded-lg hover:bg-white transition-all cursor-pointer shadow-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedForPublish.length === 0}
                onClick={handlePublishSubmit}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm rounded-lg shadow-md shadow-emerald-100 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Send size={15} /> Publish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog Box for Publish Form-16 (Single & Bulk) */}
      {publishConfirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-50 text-[#444CE7] rounded-xl border border-indigo-100 shadow-xs">
                  <Send size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Publish Form-16 Confirmation</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPublishConfirmTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <p className="text-sm text-slate-700 leading-relaxed font-medium">
                {publishConfirmTarget.type === 'bulk'
                  ? `Are you sure you want to publish Form-16 (Part A and B) to employee (${publishConfirmTarget.count} employee${publishConfirmTarget.count > 1 ? 's' : ''})?`
                  : `Are you sure you want to publish Form-16 (Part A and B) to employee (${publishConfirmTarget.record.empName})?`}
              </p>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPublishConfirmTarget(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 font-bold text-xs rounded-lg hover:bg-white transition-all cursor-pointer shadow-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (publishConfirmTarget.type === 'bulk') {
                    const idsToPublish = publishConfirmTarget.ids;
                    const count = publishConfirmTarget.count;
                    commitRecords((r) =>
                        idsToPublish.includes(r.id)
                          ? {
                              ...r,
                              status: 'Published' as const,
                              uploadedAt: nowLabel(),
                              uploadedBy: 'HR Admin (Published)'
                            }
                          : r);
                    showToast(
                      `Form-16 published successfully for ${count} employee${count > 1 ? 's' : ''}!`
                    );
                    setSelectedRowIds([]);
                    setIsSelectionMode(false);
                  } else {
                    const rec = publishConfirmTarget.record;
                    commitRecords((r) =>
                        r.id === rec.id
                          ? {
                              ...r,
                              status: 'Published' as const,
                              uploadedAt: nowLabel(),
                              uploadedBy: 'HR Admin (Published)'
                            }
                          : r);
                    showToast(`Form-16 published successfully to employee (${rec.empName})!`);
                  }
                  setPublishConfirmTarget(null);
                }}
                className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-bold text-xs rounded-lg shadow-md shadow-indigo-100 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Send size={13} />
                Publish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadForm16;
