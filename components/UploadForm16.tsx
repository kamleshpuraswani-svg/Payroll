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
  Send,
  Home,
  Maximize2,
  Minimize2,
  MoreVertical,
  ArrowDownCircle,
  Edit2,
  ChevronsUpDown,
  Clock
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

const FY_OPTIONS = ['2026-27', '2025-26', '2024-25', '2023-24', '2022-23'];

const formatFullYearRange = (shortRange: string) => {
  if (!shortRange) return '';
  if (/^\d{4}-\d{4}$/.test(shortRange)) return shortRange;
  const parts = shortRange.split('-');
  if (parts.length !== 2) return shortRange;
  const start = parts[0].trim();
  const end = parts[1].trim();
  return `${start}-${end.length === 2 ? start.slice(0, 2) + end : end}`;
};

const formatFYTitle = (fy: string) => `FY ${formatFullYearRange(fy)}`;

const formatFYAyLabel = (fy: string) => {
  const startYear = parseInt(fy.split('-')[0], 10);
  if (Number.isNaN(startYear)) return fy;
  const ay = `${startYear + 1}-${startYear + 2}`;
  return `FY ${formatFullYearRange(fy)} (AY ${ay})`;
};

// Seed clean FY 2025-26 and FY 2026-27 records alongside existing FY 2024-25 records
const ALL_INITIAL_RECORDS: Form16Record[] = [
  ...INITIAL_RECORDS,
  ...INITIAL_RECORDS.filter(r => r.financialYear === '2024-25').slice(0, 8).map((r, idx) => ({
    ...r,
    id: `${r.id}-2526`,
    financialYear: '2025-26',
    assessmentYear: '2026-27',
    status: (idx === 0 || idx === 2 ? 'Ready to Publish' : idx === 1 ? 'Pending' : idx === 4 ? 'Failed' : r.status) as Form16Record['status'],
    uploadedAt: '04-Nov-2026, 11:46 AM',
    uploadedBy: r.status === 'Pending' || r.status === 'Failed' ? '' : 'Gurpreetsingh Dhillon',
  })),
  ...INITIAL_RECORDS.filter(r => r.financialYear === '2024-25').slice(0, 8).map((r, idx) => ({
    ...r,
    id: `${r.id}-2627`,
    financialYear: '2026-27',
    assessmentYear: '2027-2028',
    status: (idx === 1 || idx === 3 || idx === 5 ? 'Published' : idx === 4 ? 'Failed' : 'Pending') as Form16Record['status'],
    uploadedAt: idx === 1 || idx === 3 || idx === 5 ? '03-Dec-2026, 03:43 PM' : '',
    uploadedBy: idx === 1 || idx === 3 || idx === 5 ? 'Gurpreetsingh Dhillon' : '',
  })),
];

export const UploadForm16: React.FC = () => {
  const [records, setRecords] = useState<Form16Record[]>(ALL_INITIAL_RECORDS);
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
  const [editingRemarksRecord, setEditingRemarksRecord] = useState<Form16Record | null>(null);
  const [remarksDraft, setRemarksDraft] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // View Options & Fullscreen State
  const [recordsPerPage, setRecordsPerPage] = useState<number>(10);
  const [sortBy, setSortBy] = useState<'none' | 'empName' | 'status' | 'uploadedAt'>('none');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewOptionsOpen, setViewOptionsOpen] = useState(false);
  const [viewOptionsSub, setViewOptionsSub] = useState<'main' | 'columns' | 'sort' | 'perPage'>('main');
  const viewOptionsRef = useRef<HTMLDivElement>(null);
  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>({
    no: true,
    empName: true,
    pan: true,
    fy: true,
    ay: true,
    status: true,
    remarks: true,
    modifiedBy: true,
    actions: true,
  });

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
  const [bulkBUs, setBulkBUs] = useState<string[]>(['CollabCRM']);
  const [bulkBuDropdownOpen, setBulkBuDropdownOpen] = useState(false);
  const [bulkBuSearch, setBulkBuSearch] = useState('');
  const [bulkFyDropdownOpen, setBulkFyDropdownOpen] = useState(false);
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

  // --- Dynamic Lookup Filter States (Same as Employees Compensation) ---
  const FIELDS = [
    { name: 'Employee', icon: Users },
    { name: 'Department', icon: Building },
    { name: 'Status', icon: CheckSquare },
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
      if (viewOptionsRef.current && !viewOptionsRef.current.contains(event.target as Node)) {
        setViewOptionsOpen(false);
        setViewOptionsSub('main');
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

  const filteredRecords = useMemo(() => {
    const base = records.filter((r) => {
      const matchesBU =
        selectedBUs.length === 0 ||
        selectedBUs.includes(r.businessUnit || 'CollabCRM');
      if (!matchesBU) return false;

      const matchesFY = !selectedFY || r.financialYear === selectedFY;
      if (!matchesFY) return false;

      if (cardStatusFilter) {
        const isReadyMatch =
          cardStatusFilter === 'Ready to Publish' &&
          (r.status === 'Ready to Publish' || (r.status as string) === 'Uploaded');
        if (!isReadyMatch && r.status !== cardStatusFilter) return false;
      }

      const matchesSearch = searchTerm
        ? r.empName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.empId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.pan.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.financialYear.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.assessmentYear.toLowerCase().includes(searchTerm.toLowerCase())
        : true;

      if (!matchesSearch) return false;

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
          if (isMatch) return false;
        }
      }

      return true;
    });

    if (sortBy === 'none') return base;
    return [...base].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'empName') cmp = a.empName.localeCompare(b.empName);
      else if (sortBy === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortBy === 'uploadedAt') cmp = (a.uploadedAt || '').localeCompare(b.uploadedAt || '');
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [records, selectedBUs, selectedFY, searchTerm, completedFilters, cardStatusFilter, sortBy, sortDir]);

  const totalPages = Math.ceil(filteredRecords.length / recordsPerPage) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * recordsPerPage;
    return filteredRecords.slice(start, start + recordsPerPage);
  }, [filteredRecords, safePage, recordsPerPage]);

  // Statistics Calculations computed live from BU + FY records
  const stats = useMemo(() => {
    const scope = records.filter((r) => {
      const matchesBU = selectedBUs.length === 0 || selectedBUs.includes(r.businessUnit || 'CollabCRM');
      const matchesFY = !selectedFY || r.financialYear === selectedFY;
      return matchesBU && matchesFY;
    });
    return {
      totalEmployees: scope.length,
      readyToPublishCount: scope.filter((r) => r.status === 'Ready to Publish' || (r.status as string) === 'Uploaded').length,
      publishedCount: scope.filter((r) => r.status === 'Published').length,
      pendingCount: scope.filter((r) => r.status === 'Pending').length,
      failedCount: scope.filter((r) => r.status === 'Failed').length,
    };
  }, [records, selectedBUs, selectedFY]);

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

  const currentBulkFY = bulkFY || selectedFY || '2024-25';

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
        const activeBulkBUs = bulkBUs.length > 0 ? bulkBUs : selectedBUs;
        const matchesBU = activeBulkBUs.length === 0 || activeBulkBUs.includes(r.businessUnit || 'CollabCRM');
        if (!matchesBU || r.financialYear !== currentBulkFY) return r;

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

      {/* Top Breadcrumb + Global Filters + 5 Clean Staging KPI Cards */}
      <div className="px-6 pt-5 pb-4 shrink-0 space-y-4">
        {/* Top Row: Breadcrumb (Left) + Business Unit Pill Multi-Select & Financial Year Dropdown (Right) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs">
            <Home size={14} className="text-slate-400" />
            <ChevronRight size={13} className="text-slate-300" />
            <span className="font-semibold text-slate-800">Form-16 Management</span>
          </div>

          {/* Right: Business Unit (Multi-Select Pills) & Financial Year (Single-Select FY YYYY-YYYY) */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Business Unit Searchable Multi-Select Pill Input */}
            <div className="relative" ref={buDropdownRef}>
              <div
                onClick={() => setBuDropdownOpen((prev) => !prev)}
                className={`min-w-[230px] max-w-[340px] min-h-[36px] px-2.5 py-1 bg-white border rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-all ${
                  buDropdownOpen
                    ? 'border-[#444CE7] ring-2 ring-indigo-100'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-wrap items-center gap-1 min-w-0 flex-1">
                  {selectedBUs.length === 0 ? (
                    <span className="text-xs text-slate-400 px-1">All Business Units</span>
                  ) : (
                    selectedBUs.map((bu) => (
                      <span
                        key={bu}
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-700 rounded text-[11px] font-medium"
                      >
                        <span className="truncate max-w-[120px]">{bu}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBUs((prev) => prev.filter((item) => item !== bu));
                            setCurrentPage(1);
                          }}
                          className="text-slate-400 hover:text-slate-700 cursor-pointer"
                          title={`Remove ${bu}`}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))
                  )}
                </div>
                <ChevronDown size={14} className="text-slate-400 shrink-0" />
              </div>

              {buDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-slate-200 z-50 p-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="relative mb-2">
                    <input
                      type="text"
                      placeholder="Search business unit..."
                      value={buSearchQuery}
                      onChange={(e) => setBuSearchQuery(e.target.value)}
                      className="w-full pl-3 pr-8 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#444CE7]"
                      autoFocus
                    />
                    <Search size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                  <div className="max-h-52 overflow-y-auto space-y-0.5">
                    {filteredBuOptions.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-slate-400 italic">No business units found</div>
                    ) : (
                      filteredBuOptions.map((bu) => {
                        const isSelected = selectedBUs.includes(bu);
                        return (
                          <div
                            key={bu}
                            onClick={() => {
                              setSelectedBUs((prev) =>
                                prev.includes(bu) ? prev.filter((item) => item !== bu) : [...prev, bu]
                              );
                              setCurrentPage(1);
                            }}
                            className={`flex items-center justify-between px-2.5 py-2 text-xs rounded-lg cursor-pointer select-none ${
                              isSelected ? 'bg-indigo-50 text-[#444CE7] font-semibold' : 'text-slate-700 hover:bg-slate-50 font-medium'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}}
                                className="w-3.5 h-3.5 rounded text-[#444CE7] border-slate-300 pointer-events-none"
                              />
                              <span className="truncate">{bu}</span>
                            </div>
                            {isSelected && <Check size={13} className="text-[#444CE7] shrink-0" />}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Financial Year Single Select Dropdown */}
            <div className="relative" ref={fyDropdownRef}>
              <button
                type="button"
                onClick={() => setFyDropdownOpen((prev) => !prev)}
                className={`h-[36px] px-3 min-w-[140px] bg-white border text-left text-xs font-medium rounded-lg flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  fyDropdownOpen
                    ? 'border-[#444CE7] ring-2 ring-indigo-100 text-slate-800'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <span className="truncate">
                  {selectedFY ? `FY ${formatFullYearRange(selectedFY)}` : 'Select FY'}
                </span>
                <ChevronDown size={14} className="text-slate-400 shrink-0" />
              </button>

              {fyDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-56 bg-white rounded-xl shadow-xl border border-slate-200 z-50 p-2 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="relative mb-2">
                    <input
                      type="text"
                      placeholder="Search financial year..."
                      value={fySearchQuery}
                      onChange={(e) => setFySearchQuery(e.target.value)}
                      className="w-full pl-3 pr-8 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#444CE7]"
                      autoFocus
                    />
                    <Search size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                  <div className="max-h-52 overflow-y-auto space-y-0.5">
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
                            className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-lg cursor-pointer text-left ${
                              isSelected ? 'bg-indigo-50 text-[#444CE7] font-semibold' : 'text-slate-700 hover:bg-slate-50 font-medium'
                            }`}
                          >
                            <span>FY {formatFullYearRange(fy)}</span>
                            {isSelected && <Check size={13} className="text-[#444CE7] shrink-0" />}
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

        {/* 5 Clean White KPI Cards (Matching Staging) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Card 1: Total Employees */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Employees</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 leading-none">
                {stats.totalEmployees.toLocaleString()}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-indigo-50 text-[#444CE7] flex items-center justify-center shrink-0">
              <Users size={18} />
            </div>
          </div>

          {/* Clickable Status KPI Cards */}
          {[
            {
              label: 'Ready to Publish',
              filterValue: 'Ready to Publish',
              count: stats.readyToPublishCount,
              iconBg: 'bg-sky-50 text-sky-600',
              Icon: Clock,
            },
            {
              label: 'Published',
              filterValue: 'Published',
              count: stats.publishedCount,
              iconBg: 'bg-emerald-50 text-emerald-600',
              Icon: CheckCircle2,
            },
            {
              label: 'Pending',
              filterValue: 'Pending',
              count: stats.pendingCount,
              iconBg: 'bg-amber-50 text-amber-600',
              Icon: AlertCircle,
            },
            {
              label: 'Failed',
              filterValue: 'Failed',
              count: stats.failedCount,
              iconBg: 'bg-rose-50 text-rose-600',
              Icon: AlertTriangle,
            },
          ].map(({ label, filterValue, count, iconBg, Icon }) => {
            const isCardActive =
              cardStatusFilter === filterValue ||
              completedFilters.some(
                (f) => f.field === 'Status' && f.operator === 'Is' && f.values.includes(filterValue)
              );
            return (
              <div
                key={label}
                onClick={() => {
                  if (count === 0 && !isCardActive) return;
                  if (isCardActive) {
                    setCardStatusFilter(null);
                    setCompletedFilters((prev) =>
                      prev.filter((f) => !(f.field === 'Status' && f.id === 'kpi-status-filter'))
                    );
                  } else {
                    setCardStatusFilter(null);
                    setCompletedFilters((prev) => [
                      ...prev.filter((f) => f.field !== 'Status'),
                      { id: 'kpi-status-filter', field: 'Status', operator: 'Is', values: [filterValue] },
                    ]);
                  }
                  setCurrentPage(1);
                }}
                className={`bg-white rounded-xl p-4 flex items-center justify-between border transition-all ${
                  isCardActive
                    ? 'border-[#444CE7] ring-2 ring-indigo-100 shadow-xs cursor-pointer'
                    : count > 0
                    ? 'border-slate-200 hover:border-slate-300 cursor-pointer'
                    : 'border-slate-200 opacity-90 cursor-default'
                }`}
              >
                <div>
                  <p className="text-xs font-medium text-slate-500">{label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1 leading-none">
                    {count.toLocaleString()}
                  </p>
                </div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
                  <Icon size={18} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="px-6 pb-6 flex-1 flex flex-col">
        {/* Table Container */}
        <div
          className={`bg-white border border-slate-200 shadow-xs flex flex-col ${
            isFullscreen
              ? 'fixed inset-4 z-40 rounded-2xl shadow-2xl overflow-hidden'
              : 'rounded-xl overflow-hidden flex-1 min-h-[500px]'
          }`}
        >
          {/* Table Header Toolbar */}
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-sm font-semibold text-slate-900">Employees Form-16 Records</h2>
              <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 text-[11px] font-medium rounded-full">
                {filteredRecords.length === 0
                  ? '0 Employees'
                  : `${(safePage - 1) * recordsPerPage + 1} - ${Math.min(
                      safePage * recordsPerPage,
                      filteredRecords.length
                    )} of ${filteredRecords.length} Employees`}
              </span>
            </div>

            {/* Action Buttons + Fullscreen + View Options */}
            <div className="flex items-center gap-2.5">
              {/* Bulk Import Form-16 */}
              <button
                type="button"
                onClick={() => {
                  setBulkBUs(selectedBUs.length > 0 ? selectedBUs : ['CollabCRM']);
                  setBulkFY(selectedFY || '2026-27');
                  setIsBulkUploadModalOpen(true);
                }}
                className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-semibold text-xs rounded-lg shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <UploadCloud size={15} />
                Upload Form-16
              </button>

              {/* Publish Form-16 (toggles inline table multi-select; disabled if 0 Ready to Publish) */}
              <button
                type="button"
                disabled={stats.readyToPublishCount === 0 && !isSelectionMode}
                onClick={() => {
                  setIsSelectionMode((prev) => {
                    const next = !prev;
                    if (!next) setSelectedRowIds([]);
                    return next;
                  });
                }}
                className={`px-4 py-2 font-semibold text-xs rounded-lg border transition-all flex items-center gap-1.5 ${
                  stats.readyToPublishCount === 0 && !isSelectionMode
                    ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                    : isSelectionMode
                    ? 'bg-indigo-50 border-[#444CE7] text-[#444CE7] cursor-pointer'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer'
                }`}
              >
                <Send size={14} />
                Publish Form-16
              </button>

              {/* Expand / Collapse */}
              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                className="p-2 border border-slate-200 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                title={isFullscreen ? 'Exit Fullscreen' : 'Expand Table'}
              >
                {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>

              {/* 3-Dots View Options Menu */}
              <div className="relative" ref={viewOptionsRef}>
                <button
                  type="button"
                  onClick={() => {
                    setViewOptionsOpen((prev) => !prev);
                    setViewOptionsSub('menu');
                  }}
                  className="p-2 border border-slate-200 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  title="View Options"
                >
                  <MoreVertical size={15} />
                </button>

                {viewOptionsOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-56 bg-white rounded-xl shadow-xl border border-slate-200 z-50 py-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                    {viewOptionsSub === 'menu' && (
                      <>
                        <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400">View Options</div>
                        <button
                          type="button"
                          onClick={() => setViewOptionsSub('columns')}
                          className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                        >
                          <span>Table Columns</span>
                          <ChevronRight size={13} className="text-slate-400" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewOptionsSub('sort')}
                          className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                        >
                          <span>Sort</span>
                          <ChevronRight size={13} className="text-slate-400" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewOptionsSub('perPage')}
                          className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                        >
                          <span>Records Per Page</span>
                          <ChevronRight size={13} className="text-slate-400" />
                        </button>
                      </>
                    )}

                    {viewOptionsSub === 'columns' && (
                      <div className="px-2 py-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => setViewOptionsSub('menu')}
                          className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-[#444CE7] hover:underline cursor-pointer"
                        >
                          <ChevronLeft size={12} /> Back to View Options
                        </button>
                        {[
                          { key: 'no', label: 'No.' },
                          { key: 'employee', label: 'Employee Name' },
                          { key: 'pan', label: 'PAN Number' },
                          { key: 'fy', label: 'Financial Year' },
                          { key: 'ay', label: 'Assessment Year' },
                          { key: 'status', label: 'Status' },
                          { key: 'remarks', label: 'Remarks' },
                          { key: 'lastModified', label: 'Last Modified By' },
                          { key: 'actions', label: 'Actions' },
                        ].map((col) => (
                          <label
                            key={col.key}
                            className="flex items-center gap-2 px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={visibleCols[col.key] !== false}
                              onChange={() =>
                                setVisibleCols((prev) => ({ ...prev, [col.key]: prev[col.key] === false }))
                              }
                              className="w-3.5 h-3.5 rounded text-[#444CE7] border-slate-300"
                            />
                            <span>{col.label}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {viewOptionsSub === 'sort' && (
                      <div className="px-2 py-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => setViewOptionsSub('menu')}
                          className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-[#444CE7] hover:underline cursor-pointer"
                        >
                          <ChevronLeft size={12} /> Back to View Options
                        </button>
                        {[
                          { key: 'none' as const, dir: 'asc' as const, label: 'Default Order' },
                          { key: 'empName' as const, dir: 'asc' as const, label: 'Employee Name (A-Z)' },
                          { key: 'empName' as const, dir: 'desc' as const, label: 'Employee Name (Z-A)' },
                          { key: 'status' as const, dir: 'asc' as const, label: 'Status (A-Z)' },
                          { key: 'uploadedAt' as const, dir: 'desc' as const, label: 'Last Modified (Newest)' },
                        ].map((opt) => {
                          const active = sortBy === opt.key && (opt.key === 'none' || sortDir === opt.dir);
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => {
                                setSortBy(opt.key);
                                setSortDir(opt.dir);
                                setViewOptionsOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg flex items-center justify-between cursor-pointer ${
                                active ? 'bg-indigo-50 text-[#444CE7] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {active && <Check size={12} />}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {viewOptionsSub === 'perPage' && (
                      <div className="px-2 py-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => setViewOptionsSub('menu')}
                          className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-[#444CE7] hover:underline cursor-pointer"
                        >
                          <ChevronLeft size={12} /> Back to View Options
                        </button>
                        {[10, 25, 50, 100].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => {
                              setRecordsPerPage(num);
                              setCurrentPage(1);
                              setViewOptionsOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg flex items-center justify-between cursor-pointer ${
                              recordsPerPage === num
                                ? 'bg-indigo-50 text-[#444CE7] font-semibold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>{num} per page</span>
                            {recordsPerPage === num && <Check size={12} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Staging Lookup Filter Bar */}
          <div className="px-5 py-3 border-b border-slate-200 bg-white flex flex-col sm:flex-row gap-2.5 justify-between items-center relative">
            <div className="flex items-center gap-2 w-full flex-1">
              <div className="relative flex-1" ref={dropdownRef}>
                <div
                  onClick={() => {
                    setDropdownOpen(true);
                    inputRef.current?.focus();
                  }}
                  className="w-full flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs min-h-[38px] focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-[#444CE7] transition-all cursor-text pr-8"
                >
                  {/* Lookup Prefix Badge (Σ v) */}
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-[11px] font-semibold text-slate-600 select-none shrink-0">
                    Σ <ChevronDown size={11} className="text-slate-400" />
                  </span>

                  {/* Completed Filters Chips */}
                  {completedFilters.map((filter) => {
                    const fObj = FIELDS.find((f) => f.name === filter.field);
                    const FIcon = fObj?.icon;
                    return (
                      <div
                        key={filter.id}
                        className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {FIcon && <FIcon size={11} className="text-slate-500" />}
                        <span>{filter.field}</span>
                        <span className="text-slate-400 font-semibold lowercase text-[10px]">{filter.operator}</span>
                        <span className="font-semibold text-slate-800 max-w-[140px] truncate">
                          {filter.values.join(', ')}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFilter(filter.id);
                          }}
                          className="ml-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    );
                  })}

                  {/* In-Progress Filter Pills */}
                  {currentField && (
                    <div className="flex items-center gap-1 bg-indigo-50 border border-indigo-200 rounded-md px-2 py-0.5 text-[11px] font-semibold text-[#444CE7]">
                      <span>{currentField}</span>
                    </div>
                  )}

                  {currentOperator && (
                    <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      <span>{currentOperator}</span>
                    </div>
                  )}

                  {/* Text Input */}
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
                    className="flex-1 min-w-[90px] bg-transparent border-none outline-none text-slate-800 text-xs py-0.5 placeholder-slate-400 focus:ring-0 p-0"
                  />

                  {/* Clear Button */}
                  {(completedFilters.length > 0 || currentField || searchTerm) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        clearAllFilters();
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {/* Lookup Filter Dropdown Menu */}
                {dropdownOpen && (
                  <div className="absolute top-full left-0 mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-slate-200 z-50 py-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                    {!currentField && (
                      <div className="py-1">
                        <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Select Field
                        </div>
                        {FIELDS.map((f) => (
                          <button
                            key={f.name}
                            type="button"
                            onClick={() => selectField(f.name)}
                            className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <f.icon size={13} className="text-slate-400" />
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
                        {(currentField === 'Employee' ? ['Is', 'Contains'] : ['Is', 'Is not']).map((op) => (
                          <button
                            key={op}
                            type="button"
                            onClick={() => selectOperator(op)}
                            className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <span className="w-4 text-center font-mono text-[11px] font-bold text-slate-400">
                              {op === 'Is' ? '=' : op === 'Contains' ? '⊃' : '!='}
                            </span>
                            <span>{op}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {currentField && currentOperator && (
                      <div className="flex flex-col max-h-[300px]">
                        <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                          Select values for {currentField}
                        </div>
                        {currentOperator === 'Contains' ? (
                          <div className="p-3">
                            <input
                              type="text"
                              placeholder="Type employee name..."
                              value={tempContainsText}
                              onChange={(e) => setTempContainsText(e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-[#444CE7]"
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
                                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-[#444CE7]"
                              />
                            </div>
                            <div className="overflow-y-auto flex-1 py-1 max-h-[160px]">
                              {(() => {
                                const opts = getOptionsForField(currentField);
                                const filteredOpts = opts.filter((opt) =>
                                  opt.toLowerCase().includes(valSearchQuery.toLowerCase())
                                );
                                if (filteredOpts.length === 0) {
                                  return <div className="px-3 py-2 text-xs text-slate-400 italic">No values found</div>;
                                }
                                return filteredOpts.map((opt) => (
                                  <label
                                    key={opt}
                                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={tempValues.includes(opt)}
                                      onChange={() => toggleTempValue(opt)}
                                      className="rounded text-[#444CE7] focus:ring-[#444CE7] cursor-pointer w-3.5 h-3.5"
                                    />
                                    <span>{opt}</span>
                                  </label>
                                ));
                              })()}
                            </div>
                          </>
                        )}
                        <div className="p-2 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={cancelCurrentFilter}
                            className="px-2.5 py-1 text-[11px] text-slate-500 font-medium hover:text-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={applyCurrentFilter}
                            disabled={
                              currentOperator === 'Contains'
                                ? tempContainsText.trim() === ''
                                : tempValues.length === 0
                            }
                            className="px-3 py-1 bg-[#444CE7] text-white text-[11px] font-semibold rounded hover:bg-[#3538CD] disabled:opacity-50 cursor-pointer"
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
                type="button"
                onClick={() => {
                  setDropdownOpen((prev) => !prev);
                  if (!dropdownOpen) inputRef.current?.focus();
                }}
                className="flex items-center gap-1.5 px-3.5 h-[38px] bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 transition-all shrink-0 cursor-pointer"
              >
                <Filter size={13} className="text-slate-500" />
                <span>Filter</span>
              </button>
            </div>
          </div>

          {/* Bulk Publish Selection Action Bar (Staging Match) */}
          {isSelectionMode && (() => {
            const eligibleRecords = filteredRecords.filter(
              (r) => r.status === 'Ready to Publish' || (r.status as string) === 'Uploaded'
            );
            return (
              <div className="px-5 py-2.5 bg-indigo-50/40 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-semibold text-slate-800">
                    {selectedRowIds.length} Employee{selectedRowIds.length === 1 ? '' : 's'} Selected
                  </span>
                  {eligibleRecords.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedRowIds(eligibleRecords.map((r) => r.id))}
                      className="text-[#444CE7] hover:underline font-medium cursor-pointer"
                    >
                      Select all {eligibleRecords.length} employees
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedRowIds.length === 0}
                    onClick={() =>
                      setPublishConfirmTarget({
                        type: 'bulk',
                        count: selectedRowIds.length,
                        ids: [...selectedRowIds]
                      })
                    }
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send size={12} />
                    Publish
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSelectionMode(false);
                      setSelectedRowIds([]);
                    }}
                    className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-lg transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Staging 9-Column Data Table */}
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  {isSelectionMode && (() => {
                    const selectableRecords = filteredRecords.filter(
                      (r) => r.status === 'Ready to Publish' || (r.status as string) === 'Uploaded'
                    );
                    const isAllSelectableSelected =
                      selectableRecords.length > 0 &&
                      selectableRecords.every((r) => selectedRowIds.includes(r.id));

                    return (
                      <th className="py-3 px-4 w-10 text-center">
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
                          className="w-3.5 h-3.5 rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Select All Eligible Employees"
                        />
                      </th>
                    );
                  })()}
                  {visibleCols.no !== false && <th className="py-3 px-4 w-12">No.</th>}
                  {visibleCols.employee !== false && <th className="py-3 px-4">Employee Name</th>}
                  {visibleCols.pan !== false && <th className="py-3 px-4">PAN Number</th>}
                  {visibleCols.fy !== false && (
                    <th className="py-3 px-4">
                      <span className="inline-flex items-center gap-1">
                        Financial Year
                        <span title="Financial Year (April to March)" className="text-slate-400 cursor-help">
                          <Info size={12} />
                        </span>
                      </span>
                    </th>
                  )}
                  {visibleCols.ay !== false && (
                    <th className="py-3 px-4">
                      <span className="inline-flex items-center gap-1">
                        Assessment Year
                        <span title="Assessment Year following the Financial Year" className="text-slate-400 cursor-help">
                          <Info size={12} />
                        </span>
                      </span>
                    </th>
                  )}
                  {visibleCols.status !== false && <th className="py-3 px-4">Status</th>}
                  {visibleCols.remarks !== false && <th className="py-3 px-4">Remarks</th>}
                  {visibleCols.lastModified !== false && <th className="py-3 px-4">Last Modified By</th>}
                  {visibleCols.actions !== false && <th className="py-3 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={Object.values(visibleCols).filter(Boolean).length + (isSelectionMode ? 1 : 0)}
                      className="py-14 text-center text-slate-400"
                    >
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText size={32} className="text-slate-300" />
                        <p className="font-semibold text-sm text-slate-600">No Form-16 records found</p>
                        <p className="text-xs text-slate-400">Try adjusting your filters or selected financial year</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedRecords.map((row, idx) => {
                    const isReadyToPublish = row.status === 'Ready to Publish' || (row.status as string) === 'Uploaded';
                    const isSelectable = isReadyToPublish;
                    const canDownload = row.status === 'Published' || isReadyToPublish;
                    const canEditRemarks = row.status !== 'Failed';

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
                        className={`transition-colors ${
                          isSelectionMode ? (isSelectable ? 'cursor-pointer' : 'cursor-not-allowed') : ''
                        } ${
                          isSelectionMode && selectedRowIds.includes(row.id)
                            ? 'bg-indigo-50/40'
                            : 'hover:bg-slate-50/70'
                        }`}
                      >
                        {isSelectionMode && (
                          <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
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
                              className={`w-3.5 h-3.5 rounded border-slate-300 text-[#444CE7] focus:ring-[#444CE7] ${
                                isSelectable ? 'cursor-pointer' : 'cursor-not-allowed opacity-35'
                              }`}
                            />
                          </td>
                        )}

                        {visibleCols.no !== false && (
                          <td className="py-3.5 px-4 text-slate-500 font-medium">
                            {(safePage - 1) * recordsPerPage + idx + 1}
                          </td>
                        )}

                        {visibleCols.employee !== false && (
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-indigo-100 text-[#444CE7] flex items-center justify-center font-bold text-[11px] shrink-0">
                                {row.empName
                                  .split(' ')
                                  .map((n) => n[0])
                                  .join('')
                                  .slice(0, 2)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-slate-800 text-xs truncate">{row.empName}</p>
                                <p className="text-[11px] text-slate-400">{row.empId}</p>
                              </div>
                            </div>
                          </td>
                        )}

                        {visibleCols.pan !== false && (
                          <td className="py-3.5 px-4 font-mono text-slate-700 text-xs">{row.pan}</td>
                        )}

                        {visibleCols.fy !== false && (
                          <td className="py-3.5 px-4 text-slate-700 text-xs">
                            {formatFullYearRange(row.financialYear)}
                          </td>
                        )}

                        {visibleCols.ay !== false && (
                          <td className="py-3.5 px-4 text-slate-700 text-xs">
                            {formatFullYearRange(row.assessmentYear)}
                          </td>
                        )}

                        {visibleCols.status !== false && (
                          <td className="py-3.5 px-4">
                            {row.status === 'Published' ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Published
                              </span>
                            ) : isReadyToPublish ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-sky-50 text-sky-700 border border-sky-200">
                                Ready To Publish
                              </span>
                            ) : row.status === 'Failed' ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200">
                                Failed
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                Pending
                              </span>
                            )}
                          </td>
                        )}

                        {visibleCols.remarks !== false && (
                          <td className="py-3.5 px-4 max-w-[220px]">
                            <span
                              title={row.failureReason || ''}
                              className={`block truncate text-xs ${
                                row.status === 'Failed' && row.failureReason
                                  ? 'text-rose-600 font-medium'
                                  : row.failureReason
                                  ? 'text-slate-600'
                                  : 'text-slate-400'
                              }`}
                            >
                              {row.failureReason || '-'}
                            </span>
                          </td>
                        )}

                        {visibleCols.lastModified !== false && (
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-slate-700 text-xs">{row.uploadedBy}</p>
                            <p className="text-[11px] text-slate-400">{row.uploadedAt}</p>
                          </td>
                        )}

                        {visibleCols.actions !== false && (
                          <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1">
                              {/* Download */}
                              <button
                                type="button"
                                disabled={!canDownload}
                                onClick={() => setDownloadRecord(row)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  canDownload
                                    ? 'text-slate-500 hover:text-[#444CE7] hover:bg-indigo-50 cursor-pointer'
                                    : 'text-slate-300 cursor-not-allowed'
                                }`}
                                title={canDownload ? 'Download Form-16' : 'Form-16 not uploaded yet'}
                              >
                                <Download size={15} />
                              </button>

                              {/* Upload / Re-upload */}
                              <button
                                type="button"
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
                                className="p-1.5 rounded-lg text-slate-500 hover:text-[#444CE7] hover:bg-indigo-50 transition-colors cursor-pointer"
                                title="Upload / Replace Form-16"
                              >
                                <Upload size={15} />
                              </button>

                              {/* Publish */}
                              <button
                                type="button"
                                disabled={!isReadyToPublish}
                                onClick={() =>
                                  setPublishConfirmTarget({
                                    type: 'single',
                                    record: row
                                  })
                                }
                                className={`p-1.5 rounded-lg transition-colors ${
                                  isReadyToPublish
                                    ? 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 cursor-pointer'
                                    : 'text-slate-300 cursor-not-allowed'
                                }`}
                                title={isReadyToPublish ? 'Publish Form-16' : 'Only Ready To Publish records can be published'}
                              >
                                <Send size={15} />
                              </button>

                              {/* Edit Remarks (Disabled on Failed rows per Staging) */}
                              <button
                                type="button"
                                disabled={!canEditRemarks}
                                onClick={() => {
                                  setEditingRemarksRecord(row);
                                  setRemarksDraft(row.failureReason || '');
                                }}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  canEditRemarks
                                    ? 'text-slate-500 hover:text-[#444CE7] hover:bg-indigo-50 cursor-pointer'
                                    : 'text-slate-300 cursor-not-allowed'
                                }`}
                                title={canEditRemarks ? 'Edit Remarks' : 'Cannot edit remarks on failed rows'}
                              >
                                <Edit2 size={14} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Staging Pagination Footer */}
          <div className="px-5 py-3 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="text-slate-500">Records Per Page</span>
              <select
                value={recordsPerPage}
                onChange={(e) => {
                  setRecordsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:border-[#444CE7] cursor-pointer"
              >
                {[10, 25, 50, 100].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .slice(Math.max(0, safePage - 3), Math.min(totalPages, safePage + 2))
                .map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      pageNum === safePage
                        ? 'bg-[#444CE7] text-white'
                        : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal 1: Bulk Import Form-16 (Step 1: Upload File & Step 2: Import Results) */}
      {isBulkUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div
            className={`bg-white rounded-xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all duration-200 ${
              bulkModalStep === 2 || isProcessing ? 'w-full sm:w-[92vw] lg:w-[960px] max-w-4xl' : 'max-w-3xl'
            }`}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-indigo-50 text-[#444CE7] rounded-lg border border-indigo-100 flex items-center justify-center shrink-0">
                  <FileArchive size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">Import Form-16</h3>
                    <span className="px-2 py-0.5 bg-indigo-50 text-[#444CE7] text-[10px] font-semibold rounded-full border border-indigo-100">
                      {isProcessing || bulkModalStep === 2 ? 'Step 2 of 2' : 'Step 1 of 2'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isProcessing || bulkModalStep === 2
                      ? 'Review the results of your import and download any failed records.'
                      : 'Select the financial year and upload the Form-16 ZIP to get started.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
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
                  isProcessing ? 'opacity-30 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                }`}
              >
                <X size={18} />
              </button>
            </div>

            {/* Persistent 2-Step Stepper */}
            <div className="border-b border-slate-100 py-4 bg-slate-50/40 select-none">
              <div className="flex items-center justify-between max-w-md mx-auto px-6 relative">
                <div className="absolute left-12 right-12 top-3 h-[2px] bg-slate-200 -translate-y-1/2 z-0">
                  <div
                    className={`h-full bg-[#444CE7] transition-all duration-300 ${
                      isProcessing || bulkModalStep === 2 ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>

                {/* Step 1: Upload File */}
                <div className="flex flex-col items-center relative z-10">
                  <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                    {isProcessing || bulkModalStep === 2 ? (
                      <Check size={12} strokeWidth={3} />
                    ) : (
                      <div className="w-2.5 h-2.5 bg-[#444CE7] rounded-full" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] mt-1.5 font-semibold ${
                      isProcessing || bulkModalStep === 2 ? 'text-slate-500' : 'text-[#444CE7]'
                    }`}
                  >
                    Upload File
                  </span>
                </div>

                {/* Step 2: Import Results */}
                <div className="flex flex-col items-center relative z-10">
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white ${
                      isProcessing || bulkModalStep === 2
                        ? 'border-[#444CE7] text-[#444CE7]'
                        : 'border-slate-300 text-slate-300'
                    }`}
                  >
                    <div
                      className={`w-2.5 h-2.5 rounded-full ${
                        isProcessing || bulkModalStep === 2 ? 'bg-[#444CE7]' : 'bg-transparent'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[11px] mt-1.5 font-semibold ${
                      isProcessing || bulkModalStep === 2 ? 'text-[#444CE7]' : 'text-slate-400'
                    }`}
                  >
                    Import Results
                  </span>
                </div>
              </div>
            </div>

            {bulkModalStep === 1 ? (
              isProcessing ? (
                <>
                  <div className="p-8 flex-grow overflow-y-auto min-h-[340px] bg-white flex flex-col justify-center items-center">
                    <div className="flex flex-col items-center justify-center space-y-4 animate-in fade-in duration-200">
                      <div className="relative w-16 h-16 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border-[3px] border-slate-100" />
                        <div className="absolute inset-0 rounded-full border-[3px] border-t-[#444CE7] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                        <FileUp size={20} className="text-[#444CE7]" />
                      </div>
                      <div className="text-center space-y-1">
                        <h4 className="text-sm font-semibold text-slate-800">Processing your import...</h4>
                        <p className="text-xs text-slate-400">
                          This may take a moment. Please do not close this window.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
                    <button
                      type="button"
                      disabled
                      className="px-5 py-2 bg-indigo-200 text-white font-semibold text-xs rounded-lg cursor-not-allowed select-none"
                    >
                      Done
                    </button>
                  </div>
                </>
              ) : (
                // ================= STEP 1: TWO-COLUMN IMPORT FORM =================
                <>
                  <div className="p-6 overflow-y-auto flex-1">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                      {/* Left Column (5 cols): ZIP Dropzone */}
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
                        className={`md:col-span-5 border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-all min-h-[300px] ${
                          isDragging
                            ? 'border-[#444CE7] bg-indigo-50/40'
                            : 'border-slate-200 hover:border-indigo-300 bg-slate-50/40'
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
                            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-3 border border-emerald-100">
                              <CheckCircle2 size={24} />
                            </div>
                            <p className="text-xs font-semibold text-slate-800 truncate max-w-[200px]" title={bulkFile.name}>
                              {bulkFile.name}
                            </p>
                            <p className="text-[11px] text-slate-400 mb-3">
                              {(bulkFile.size / (1024 * 1024)).toFixed(2)} MB
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => bulkFileInputRef.current?.click()}
                                className="px-3 py-1.5 bg-indigo-50 text-[#444CE7] hover:bg-indigo-100 font-semibold text-xs rounded-lg transition-all cursor-pointer"
                              >
                                Change File
                              </button>
                              <button
                                type="button"
                                onClick={() => setBulkFile(null)}
                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                                title="Remove file"
                              >
                                <X size={15} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="w-12 h-12 bg-indigo-50 text-[#444CE7] rounded-full flex items-center justify-center mb-3">
                              <FileUp size={22} />
                            </div>
                            <p className="text-sm font-semibold text-slate-800 mb-1">
                              Drag & drop your file here
                            </p>
                            <p className="text-xs text-slate-400 mb-4">
                              or browse from your computer
                            </p>
                            <button
                              type="button"
                              onClick={() => bulkFileInputRef.current?.click()}
                              className="px-4 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-semibold text-xs rounded-lg shadow-xs transition-all cursor-pointer"
                            >
                              Browse Files
                            </button>
                            <p className="text-[11px] text-slate-400 mt-4">
                              Accepted format: .zip (Max 50 MB)
                            </p>
                          </>
                        )}
                      </div>

                      {/* Right Column (7 cols): Business Unit *, Financial Year *, Instructions, Override Checkbox */}
                      <div className="md:col-span-7 flex flex-col gap-3.5">
                        {/* Business Unit * Editable Multi-Select */}
                        <div className="relative">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Business Unit <span className="text-rose-500">*</span>
                          </label>
                          <div
                            onClick={() => {
                              setBulkBuDropdownOpen((prev) => !prev);
                              setBulkFyDropdownOpen(false);
                            }}
                            className="min-h-[38px] px-2.5 py-1 bg-white border border-slate-200 rounded-lg flex items-center justify-between gap-2 cursor-pointer hover:border-slate-300"
                          >
                            <div className="flex flex-wrap items-center gap-1 flex-1 min-w-0">
                              {bulkBUs.length === 0 ? (
                                <span className="text-xs text-slate-400">Select Business Unit...</span>
                              ) : (
                                bulkBUs.map((bu) => (
                                  <span
                                    key={bu}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[11px] font-medium text-slate-700"
                                  >
                                    {bu}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setBulkBUs((prev) => prev.filter((item) => item !== bu));
                                      }}
                                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                    >
                                      <X size={10} />
                                    </button>
                                  </span>
                                ))
                              )}
                            </div>
                            <ChevronDown size={14} className="text-slate-400 shrink-0" />
                          </div>

                          {bulkBuDropdownOpen && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-50 p-2">
                              <input
                                type="text"
                                placeholder="Search business unit..."
                                value={bulkBuSearch}
                                onChange={(e) => setBulkBuSearch(e.target.value)}
                                className="w-full px-2.5 py-1.5 mb-1.5 bg-white border border-slate-200 rounded-md text-xs focus:outline-none focus:border-[#444CE7]"
                                autoFocus
                              />
                              <div className="max-h-36 overflow-y-auto space-y-0.5">
                                {BUSINESS_UNITS_LIST.filter((b) =>
                                  b.toLowerCase().includes(bulkBuSearch.toLowerCase())
                                ).map((bu) => {
                                  const checked = bulkBUs.includes(bu);
                                  return (
                                    <div
                                      key={bu}
                                      onClick={() =>
                                        setBulkBUs((prev) =>
                                          prev.includes(bu) ? prev.filter((i) => i !== bu) : [...prev, bu]
                                        )
                                      }
                                      className={`flex items-center justify-between px-2.5 py-1.5 text-xs rounded cursor-pointer ${
                                        checked ? 'bg-indigo-50 text-[#444CE7] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => {}}
                                          className="w-3.5 h-3.5 rounded text-[#444CE7] pointer-events-none"
                                        />
                                        <span>{bu}</span>
                                      </div>
                                      {checked && <Check size={12} />}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Financial Year * Dropdown */}
                        <div className="relative">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Financial Year <span className="text-rose-500">*</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setBulkFyDropdownOpen((prev) => !prev);
                              setBulkBuDropdownOpen(false);
                            }}
                            className="w-full h-[38px] px-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 flex items-center justify-between hover:border-slate-300 cursor-pointer"
                          >
                            <span>FY {formatFullYearRange(currentBulkFY)}</span>
                            <ChevronDown size={14} className="text-slate-400" />
                          </button>

                          {bulkFyDropdownOpen && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-50 p-1.5 max-h-44 overflow-y-auto">
                              {FY_OPTIONS.map((fy) => (
                                <button
                                  key={fy}
                                  type="button"
                                  onClick={() => {
                                    setBulkFY(fy);
                                    setBulkFyDropdownOpen(false);
                                  }}
                                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md flex items-center justify-between cursor-pointer ${
                                    currentBulkFY === fy
                                      ? 'bg-indigo-50 text-[#444CE7] font-semibold'
                                      : 'text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  <span>FY {formatFullYearRange(fy)}</span>
                                  {currentBulkFY === fy && <Check size={12} />}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Staging Instructions Block */}
                        <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 flex-1">
                          <h4 className="text-xs font-semibold text-slate-900 mb-2.5">Instructions</h4>
                          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                            <li>
                              Do not change the file naming format provided for Part A and Part B PDFs.
                            </li>
                            <li>
                              PDF files must be named using the employee's valid{' '}
                              <span className="text-rose-600 font-medium">PAN number</span>.
                            </li>
                            <li>
                              Ensure the uploaded ZIP is not password-protected and stays under 50 MB.
                            </li>
                            <li>
                              Once the import is complete, review failed entries (if any) and verify records before publishing.
                            </li>
                          </ul>
                        </div>

                        {/* Override Checkbox */}
                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={overrideExisting}
                            onChange={(e) => setOverrideExisting(e.target.checked)}
                            className="w-4 h-4 rounded text-[#444CE7] border-slate-300 focus:ring-[#444CE7] cursor-pointer"
                          />
                          <span>Override existing file if any.</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        processingTimersRef.current.forEach(clearTimeout);
                        processingTimersRef.current = [];
                        setIsProcessing(false);
                        setIsBulkUploadModalOpen(false);
                        setBulkFile(null);
                      }}
                      className="px-4 py-2 border border-slate-200 bg-white text-slate-700 font-semibold text-xs rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleBulkUploadSubmit}
                      className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-semibold text-xs rounded-lg shadow-xs transition-all cursor-pointer"
                    >
                      Import Form-16
                    </button>
                  </div>
                </>
              )
            ) : (
              // ================= STEP 2: IMPORT RESULTS SCREEN =================
              <>
                <div className="p-8 space-y-6 overflow-y-auto flex-grow flex flex-col justify-center min-h-[340px] bg-slate-50/20">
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
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Download Form-16</h3>
              <button
                type="button"
                onClick={() => setDownloadRecord(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Employee Info Card */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-indigo-100 text-[#444CE7] flex items-center justify-center font-bold text-xs shrink-0">
                    {downloadRecord.empName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{downloadRecord.empName}</p>
                    <p className="text-[11px] text-slate-500">{downloadRecord.empId}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-[11px] font-medium text-slate-700 shrink-0">
                  {formatFYAyLabel(downloadRecord.financialYear)}
                </span>
              </div>

              <p className="text-xs text-slate-600">
                Please select which Form-16 part you want to download:
              </p>

              {/* Part A */}
              <div className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3 hover:border-indigo-200 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-indigo-50 text-[#444CE7] rounded-lg flex items-center justify-center shrink-0">
                    <FileText size={17} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold text-slate-900">Form-16 (Part A)</h4>
                    <p className="text-[11px] text-slate-500 truncate">TRACES Certificate & TDS Summary</p>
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
                  className="px-3.5 py-1.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Download size={13} /> Part A
                </button>
              </div>

              {/* Part B */}
              <div className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3 hover:border-indigo-200 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-indigo-50 text-[#444CE7] rounded-lg flex items-center justify-center shrink-0">
                    <FileText size={17} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold text-slate-900">Form-16 (Part B)</h4>
                    <p className="text-[11px] text-slate-500 truncate">Annexure & Tax Computations</p>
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
                  className="px-3.5 py-1.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Download size={13} /> Part B
                </button>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setDownloadRecord(null)}
                className="px-4 py-2 border border-slate-200 bg-white text-slate-700 font-semibold text-xs rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Single Employee Upload Form-16 */}
      {isSingleUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div
            className={`bg-white rounded-xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all duration-200 ${
              singleUploadStep === 2 || isSingleProcessing ? 'max-w-2xl' : 'max-w-lg'
            }`}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900">Upload Form-16</h3>
                {(isSingleProcessing || singleUploadStep === 2) && (
                  <span className="px-2 py-0.5 bg-indigo-50 text-[#444CE7] text-[10px] font-semibold rounded-full border border-indigo-100">
                    Step 2 of 2
                  </span>
                )}
              </div>
              <button
                type="button"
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
                className={`text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors ${
                  isSingleProcessing ? 'opacity-30 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                }`}
              >
                <X size={18} />
              </button>
            </div>

            {singleUploadStep === 1 ? (
              isSingleProcessing ? (
                <>
                  <div className="border-b border-slate-100 py-4 bg-slate-50/40 select-none">
                    <div className="flex items-center justify-between max-w-md mx-auto px-6 relative">
                      <div className="absolute left-12 right-12 top-3 h-[2px] bg-slate-200 -translate-y-1/2 z-0">
                        <div className="h-full bg-[#444CE7] w-full transition-all duration-300" />
                      </div>
                      <div className="flex flex-col items-center relative z-10">
                        <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                          <Check size={12} strokeWidth={3} />
                        </div>
                        <span className="text-[11px] mt-1.5 font-semibold text-slate-500">Upload File</span>
                      </div>
                      <div className="flex flex-col items-center relative z-10">
                        <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                          <div className="w-2.5 h-2.5 bg-[#444CE7] rounded-full" />
                        </div>
                        <span className="text-[11px] mt-1.5 font-semibold text-[#444CE7]">Import Results</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-8 flex-grow overflow-y-auto min-h-[300px] bg-white flex flex-col justify-center items-center">
                    <div className="flex flex-col items-center justify-center space-y-4">
                      <div className="relative w-16 h-16 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border-[3px] border-slate-100" />
                        <div className="absolute inset-0 rounded-full border-[3px] border-t-[#444CE7] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                        <FileUp size={20} className="text-[#444CE7]" />
                      </div>
                      <div className="text-center space-y-1">
                        <h4 className="text-sm font-semibold text-slate-800">Processing your upload...</h4>
                        <p className="text-xs text-slate-400">This may take a moment. Please do not close this window.</p>
                      </div>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
                    <button type="button" disabled className="px-5 py-2 bg-indigo-200 text-white font-semibold text-xs rounded-lg cursor-not-allowed">
                      Done
                    </button>
                  </div>
                </>
              ) : (
                // ================= SINGLE UPLOAD STEP 1 =================
                <>
                  <div className="p-6 space-y-4 overflow-y-auto">
                    {/* Employee Info Card */}
                    {singleCurrentEmp && (
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-indigo-100 text-[#444CE7] flex items-center justify-center font-bold text-xs shrink-0">
                            {singleCurrentEmp.empName
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .slice(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">{singleCurrentEmp.empName}</p>
                            <p className="text-[11px] text-slate-500">{singleCurrentEmp.empId}</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-[11px] font-medium text-slate-700 shrink-0">
                          {formatFYAyLabel(singleCurrentEmp.financialYear)}
                        </span>
                      </div>
                    )}

                    {/* Part A Dropzone */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Part A (TRACES Certificate)
                      </label>
                      <label className="border-2 border-dashed border-slate-200 hover:border-[#444CE7] rounded-xl p-4 flex flex-col items-center justify-center text-center bg-slate-50/40 cursor-pointer transition-colors">
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={(e) => setSinglePartAFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                        <FileUp size={18} className="text-[#444CE7] mb-1.5" />
                        <p className="text-xs font-medium text-slate-700">
                          {singlePartAFile ? singlePartAFile.name : 'Click to upload Part A PDF or drag & drop'}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Supported format: .PDF • Max 2MB</p>
                      </label>
                    </div>

                    {/* Part B Dropzone */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Part B (Annexure & Computations)
                      </label>
                      <label className="border-2 border-dashed border-slate-200 hover:border-[#444CE7] rounded-xl p-4 flex flex-col items-center justify-center text-center bg-slate-50/40 cursor-pointer transition-colors">
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={(e) => setSinglePartBFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                        <FileUp size={18} className="text-[#444CE7] mb-1.5" />
                        <p className="text-xs font-medium text-slate-700">
                          {singlePartBFile ? singlePartBFile.name : 'Click to upload Part B PDF or drag & drop'}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Supported format: .PDF • Max 2MB</p>
                      </label>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer select-none pt-1">
                      <input
                        type="checkbox"
                        checked={singleSimulateFail}
                        onChange={(e) => setSingleSimulateFail(e.target.checked)}
                        className="w-3.5 h-3.5 rounded text-[#444CE7] border-slate-300 cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-500">
                        Simulate import failure (for testing error view)
                      </span>
                    </label>
                  </div>

                  <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsSingleUploadModalOpen(false)}
                      className="px-4 py-2 border border-slate-200 bg-white text-slate-700 font-semibold text-xs rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSingleUploadSubmit}
                      className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-semibold text-xs rounded-lg shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload size={13} /> Upload
                    </button>
                  </div>
                </>
              )
            ) : (
              // ================= SINGLE UPLOAD STEP 2 RESULTS =================
              <>
                <div className="border-b border-slate-100 py-4 bg-slate-50/40 select-none">
                  <div className="flex items-center justify-between max-w-md mx-auto px-6 relative">
                    <div className="absolute left-12 right-12 top-3 h-[2px] bg-slate-200 -translate-y-1/2 z-0">
                      <div className="h-full bg-[#444CE7] w-full transition-all duration-300" />
                    </div>
                    <div className="flex flex-col items-center relative z-10">
                      <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                        <Check size={12} strokeWidth={3} />
                      </div>
                      <span className="text-[11px] mt-1.5 font-semibold text-slate-500">Upload File</span>
                    </div>
                    <div className="flex flex-col items-center relative z-10">
                      <div className="w-6 h-6 rounded-full border-2 border-[#444CE7] flex items-center justify-center bg-white text-[#444CE7]">
                        <div className="w-2.5 h-2.5 bg-[#444CE7] rounded-full" />
                      </div>
                      <span className="text-[11px] mt-1.5 font-semibold text-[#444CE7]">Import Results</span>
                    </div>
                  </div>
                </div>

                <div className="p-8 space-y-6 overflow-y-auto flex-grow flex flex-col justify-center min-h-[300px] bg-slate-50/20">
                  {singleUploadStatus === 'FAILED' ? (
                    <div className="w-full max-w-xl mx-auto space-y-4">
                      <div className="w-full bg-rose-50 border border-rose-200 rounded-lg p-3.5 flex items-center gap-3">
                        <AlertCircle size={16} className="text-rose-600 shrink-0" />
                        <span className="text-xs font-medium text-rose-900">
                          Record failed to import. Please review your file, correct the errors, and re-upload.
                        </span>
                      </div>
                      <div className="border border-rose-100 bg-white rounded-xl p-5 flex items-center gap-4">
                        <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center text-rose-500 shrink-0">
                          <X size={22} />
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-slate-800">1</div>
                          <div className="text-xs text-slate-500 font-medium">Record failed to import</div>
                          <div className="text-[11px] text-rose-600 mt-0.5">Part B missing for this PAN number</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full max-w-xl mx-auto space-y-4">
                      <div className="w-full bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 flex items-center gap-3">
                        <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                        <span className="text-xs font-medium text-emerald-900">
                          Form-16 imported successfully for {singleCurrentEmp?.empName}!
                        </span>
                      </div>
                      <div className="border border-slate-200 bg-white rounded-xl p-5 flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 shrink-0">
                          <Check size={22} />
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-slate-800">1</div>
                          <div className="text-xs text-slate-500 font-medium">Record imported successfully</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {singleCurrentEmp?.empName} ({singleCurrentEmp?.empId}) • PAN: {singleCurrentEmp?.pan}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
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
                    className="px-4 py-2 border border-slate-200 bg-white text-slate-700 font-semibold text-xs rounded-lg hover:bg-slate-50 cursor-pointer"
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
                    className="px-4 py-2 border border-indigo-200 bg-indigo-50 text-[#444CE7] font-semibold text-xs rounded-lg hover:bg-indigo-100 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={13} /> Start Again
                  </button>
                  {singleUploadStatus === 'SUCCESS' && (
                    <button
                      type="button"
                      onClick={handleSinglePublishSubmit}
                      className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send size={13} /> Publish to Employee's account
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal 3: Edit Remarks Modal (Staging Match, Syncs to Supabase failure_reason) */}
      {editingRemarksRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Edit Remarks</h3>
              <button
                type="button"
                onClick={() => setEditingRemarksRecord(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Employee Info Card */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-indigo-100 text-[#444CE7] flex items-center justify-center font-bold text-xs shrink-0">
                    {editingRemarksRecord.empName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {editingRemarksRecord.empName}
                    </p>
                    <p className="text-[11px] text-slate-500">{editingRemarksRecord.empId}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-[11px] font-medium text-slate-700 shrink-0">
                  {formatFYAyLabel(editingRemarksRecord.financialYear)}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Remarks <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">{remarksDraft.length}/255</span>
                </div>
                <textarea
                  rows={4}
                  maxLength={255}
                  value={remarksDraft}
                  onChange={(e) => setRemarksDraft(e.target.value)}
                  placeholder="Enter remarks..."
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-[#444CE7] resize-none"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditingRemarksRecord(null)}
                className="px-4 py-2 border border-slate-200 bg-white text-slate-700 font-semibold text-xs rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const updated = remarksDraft.trim();
                  const empName = editingRemarksRecord.empName;
                  commitRecords((r) =>
                    r.id === editingRemarksRecord.id
                      ? {
                          ...r,
                          failureReason: updated || undefined,
                          uploadedAt: nowLabel(),
                          uploadedBy: 'HR Admin'
                        }
                      : r
                  );
                  setEditingRemarksRecord(null);
                  showToast(`Updated remarks for ${empName}`);
                }}
                className="px-5 py-2 bg-[#444CE7] hover:bg-[#3538CD] text-white font-semibold text-xs rounded-lg shadow-xs transition-all cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog Box for Publish Form-16 (Single & Bulk) */}
      {publishConfirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-[440px] w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150 p-6">
            <div className="flex items-start justify-between mb-4">
              {/* Double-ring Staging icon */}
              <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center border-4 border-indigo-100/70">
                <Send size={18} className="text-[#444CE7]" />
              </div>
              <button
                type="button"
                onClick={() => setPublishConfirmTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <h3 className="text-base font-semibold text-slate-900 mb-1.5">
              Publish Form-16 Confirmation
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-6">
              {publishConfirmTarget.type === 'bulk'
                ? `Are you sure you want to publish Form-16 (Part A and B) for ${publishConfirmTarget.count} selected employee${
                    publishConfirmTarget.count > 1 ? 's' : ''
                  }?`
                : `Are you sure you want to publish Form-16 (Part A and B) to ${publishConfirmTarget.record.empName}?`}
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPublishConfirmTarget(null)}
                className="flex-1 py-2.5 border border-slate-200 bg-white text-slate-700 font-semibold text-xs rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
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
                        : r
                    );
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
                        : r
                    );
                    showToast(`Form-16 published successfully for ${rec.empName}!`);
                  }
                  setPublishConfirmTarget(null);
                }}
                className="flex-1 py-2.5 bg-[#444CE7] hover:bg-[#3538CD] text-white font-semibold text-xs rounded-lg transition-all cursor-pointer"
              >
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
