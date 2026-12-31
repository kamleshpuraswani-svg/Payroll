
import React, { useState, useMemo, useEffect } from 'react';
// auth-verified: 25 Feb 2026
import { Users, MessageSquare, Calendar, Database, AlertTriangle, PieChart } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import HRDashboard from './components/HRDashboard';
import PayrollDashboardNew from './components/PayrollDashboardNew';
import Workforce from './components/Workforce';
import DocumentsManager from './components/DocumentsManager';
import TaxDeclarationsManagement from './components/TaxDeclarationsManagement';
import TaxSummary from './components/TaxSummary';
import Insights from './components/Insights';
import PayrollManager from './components/PayrollManager';
import PayrollApprovalRequests from './components/PayrollApprovalRequests';
import ExpenseManagement from './components/ExpenseManagement';
import { AddExpenseScreen } from './components/AddExpenseScreen';
import LoansAdvances from './components/LoansAdvances';
import AiAssistant from './components/AiAssistant';
import PayrollSettings from './components/PayrollSettings';
import TaxConfiguration from './components/HRTaxConfiguration';
import SalaryComponents from './components/SalaryComponents';
import TemplateSetup from './components/TemplateSetup';
import GlobalSettings from './components/GlobalSettings';
import PayrollCorner from './components/PayrollCorner';
import Overview from './components/Overview';
import OperationalConfig from './components/OperationalConfig';
import ExpenseSettings from './components/ExpenseSettings';
import PayrollReports from './components/PayrollReports';
import RolesPermissions from './components/RolesPermissions';
import ChallanSettings from './components/ChallanSettings';
import UploadForm16 from './components/UploadForm16';

// New Component Imports
import TaxPlanning from './components/TaxPlanning';
import Reimbursements from './components/Reimbursements';
import SalarySlips from './components/SalarySlips';
import SalaryBreakdown from './components/SalaryBreakdown';
import TaxDocuments from './components/TaxDocuments';
import { supabase } from './services/supabaseClient';

import { ViewState, UserRole, Company, AuditLog, Employee } from './types';
import { MOCK_COMPANIES, MOCK_AUDIT_LOGS } from './constants';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

// Basic Error Boundary
class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
    public props: ErrorBoundaryProps;
    public state: ErrorBoundaryState = {
        hasError: false
    };

    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.props = props;
    }

    static getDerivedStateFromError(_: Error): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error('React Error Boundary caught:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-10 flex flex-col items-center justify-center h-full text-slate-400 bg-white">
                    <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mb-4 text-rose-500">
                        <AlertTriangle size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800">Something went wrong</h2>
                    <p className="mt-2">An error occurred while rendering this view. We've used fallback data where possible.</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-6 px-6 py-2 bg-slate-800 text-white rounded-lg font-bold hover:bg-slate-900 transition-all"
                    >
                        Reload Application
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}

const App: React.FC = () => {
  // Super Admin role temporarily hidden - defaulting to HR_MANAGER
  const [userRole, setUserRole] = useState<UserRole>('HR_MANAGER');
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.HR_DASHBOARD_NEW);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [configSubModule, setConfigSubModule] = useState<string>('organization');
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingClaimId, setEditingClaimId] = useState<string | undefined>(undefined);
  const [isNewClaimRedirect, setIsNewClaimRedirect] = useState<boolean>(false);

  // Fetch initial data from Supabase
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Fetch companies
        const { data: companiesData, error: companiesError } = await supabase
          .from('companies')
          .select('*')
          .order('name');

        if (companiesError) throw companiesError;
        setCompanies(companiesData || MOCK_COMPANIES);

        // Fetch employees
        const { data: employeesData, error: employeesError } = await supabase
          .from('employees')
          .select('*');

        if (employeesError) throw employeesError;
        setEmployees(employeesData || []);

        // Fetch audit logs
        const { data: logsData, error: logsError } = await supabase
          .from('audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10);

        if (logsError) throw logsError;
        setAuditLogs(logsData || MOCK_AUDIT_LOGS);

      } catch (error) {
        console.error('Error fetching data from Supabase:', error);
        // Fallback to mocks if there's an error
        setCompanies(MOCK_COMPANIES);
        setEmployees([]); // Mocks are used directly in components for employees currently
        setAuditLogs(MOCK_AUDIT_LOGS);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const handleRoleSwitch = (role: UserRole) => {
    setUserRole(role);
    // Reset view to appropriate dashboard when switching roles
    if (role === 'SUPER_ADMIN') setCurrentView(ViewState.DASHBOARD);
    else if (role === 'HR_MANAGER') setCurrentView(ViewState.HR_DASHBOARD_NEW);
    else setCurrentView(ViewState.EMP_OVERVIEW);
  };

  // Serialize current state for AI Context
  const contextData = useMemo(() => {
    try {
      return JSON.stringify({
        userRole,
        activeView: currentView,
        companiesSummary: (companies || []).map(c => `${c?.name || 'Unknown'} (${c?.status || 'N/A'})`),
        employeesCount: (employees || []).length,
        recentLogs: (auditLogs || []).map(l => `${l?.action || 'Unknown Action'} by ${l?.user_name || 'System'}`)
      });
    } catch (e) {
      console.error('Error serializing context for AI:', e);
      return JSON.stringify({ userRole, activeView: currentView });
    }
  }, [currentView, userRole, companies, auditLogs, employees]);

  return (
    <div className="flex flex-col h-screen bg-[#F2F4F7] overflow-hidden">
      <Header
        toggleSidebar={toggleSidebar}
        onAiClick={() => setIsAiModalOpen(true)}
        userRole={userRole}
        onRoleSwitch={handleRoleSwitch}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        <Sidebar
          currentView={currentView}
          onChangeView={setCurrentView}
          isOpen={isSidebarOpen}
          setIsOpen={setIsSidebarOpen}
          userRole={userRole}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
          activeConfigSubModule={configSubModule}
          onSelectConfigSubModule={setConfigSubModule}
        />

        <div className="flex-1 min-w-0 h-full overflow-y-auto scroll-smooth bg-[#F2F4F7]">
          <ErrorBoundary>

            {/* SUPER ADMIN ROUTES */}
            {userRole === 'SUPER_ADMIN' && (
              <>
                {currentView === ViewState.DASHBOARD && <Dashboard companies={companies} auditLogs={auditLogs} />}
                {currentView === ViewState.PAYROLL && <PayrollSettings />}
                {currentView === ViewState.TAX && <TaxConfiguration />}
                {currentView === ViewState.SALARY && <SalaryComponents />}
                {currentView === ViewState.TEMPLATE_SETUP && <TemplateSetup userRole={userRole} />}
                {currentView === ViewState.CUSTOMERS && (
                  <div className="p-10 flex flex-col items-center justify-center h-full text-slate-400">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                      <Users size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-slate-600">Customers Management</h2>
                    <p>This module is under development.</p>
                  </div>
                )}
                {currentView === ViewState.SUPPORT_TICKETS && (
                  <div className="p-10 flex flex-col items-center justify-center h-full text-slate-400">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                      <MessageSquare size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-slate-600">Support Tickets</h2>
                    <p>This module is under development.</p>
                  </div>
                )}
                {currentView === ViewState.SCHEDULERS && (
                  <div className="p-10 flex flex-col items-center justify-center h-full text-slate-400">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                      <Calendar size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-slate-600">Schedulers</h2>
                    <p>This module is under development.</p>
                  </div>
                )}
                {currentView === ViewState.PORTAL_DATA && (
                  <div className="p-10 flex flex-col items-center justify-center h-full text-slate-400">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                      <Database size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-slate-600">Portal Data</h2>
                    <p>This module is under development.</p>
                  </div>
                )}
              </>
            )}

            {/* HR MANAGER ROUTES */}
            {userRole === 'HR_MANAGER' && (
              <>
                {currentView === ViewState.HR_DASHBOARD && <HRDashboard />}
                {currentView === ViewState.HR_DASHBOARD_NEW && <PayrollDashboardNew onNavigateToPayrollRun={() => setCurrentView(ViewState.HR_PAYROLL_RUN)} />}
                {currentView === ViewState.HR_EMPLOYEES && <Workforce userRole={userRole} />}
                {currentView === ViewState.TAX_DECLARATIONS && <TaxDeclarationsManagement />}
                {currentView === ViewState.HR_TAX_SUMMARY && <TaxSummary />}
                {currentView === ViewState.HR_INSIGHTS && <Insights />}
                {currentView === ViewState.HR_PAYROLL_RUN && <PayrollManager userRole={userRole} />}
                {currentView === ViewState.PAYROLL_APPROVAL && <PayrollApprovalRequests />}
                {currentView === ViewState.HR_DOCUMENTS && <DocumentsManager />}
                {currentView === ViewState.HR_EXPENSES && (
                  <ExpenseManagement 
                    userRole={userRole}
                    onChangeView={setCurrentView} 
                    onEditClaim={(id, isRedirect) => {
                      setEditingClaimId(id);
                      setIsNewClaimRedirect(!!isRedirect);
                      setCurrentView(ViewState.HR_ADD_EXPENSE);
                    }}
                  />
                )}
                {currentView === ViewState.HR_ADD_EXPENSE && (
                  <AddExpenseScreen
                    editId={editingClaimId}
                    isNewClaimRedirect={isNewClaimRedirect}
                    hideDateRange={true}
                    onClose={() => {
                      setEditingClaimId(undefined);
                      setIsNewClaimRedirect(false);
                      setCurrentView(ViewState.HR_EXPENSES);
                    }}
                    employees={employees
                      .filter(e => e.status === 'Active')
                      .map(e => ({ 
                        ...e, 
                        name: e.name || `${e.first_name || ''} ${e.last_name || ''}`.trim() || 'No Name', 
                        eid: e.eid || e.employee_id || 'N/A' 
                      }))}
                    categories={[
                      { id: '1', name: 'Travel' },
                      { id: '2', name: 'Meal' },
                      { id: '3', name: 'Mobile' },
                      { id: '4', name: 'Broadband' },
                      { id: '5', name: 'Learning' },
                      { id: '6', name: 'Other' }
                    ]}
                    onSuccess={(msg) => {
                      setEditingClaimId(undefined);
                      setIsNewClaimRedirect(false);
                      setCurrentView(ViewState.HR_EXPENSES);
                    }}
                  />
                )}
                {currentView === ViewState.HR_EXPENSES_CONFIG && <ExpenseSettings />}
                {currentView === ViewState.LOANS_ADVANCES && <LoansAdvances userRole={userRole} />}
                {currentView === ViewState.SETTINGS && <GlobalSettings userRole={userRole} initialModule={configSubModule} />}
                {currentView === ViewState.HR_OPERATIONAL_CONFIG && <OperationalConfig />}
                {currentView === ViewState.CHALLAN && <ChallanSettings />}
                {currentView === ViewState.HR_UPLOAD_FORM16 && <UploadForm16 />}
                {currentView === ViewState.HR_PAYROLL_REPORTS && <PayrollReports />}
                {currentView === ViewState.HR_ROLES_PERMISSIONS && <RolesPermissions />}
              </>
            )}

            {/* EMPLOYEE ROUTES */}
            {userRole === 'EMPLOYEE' && (
              <div className="px-2 py-6 h-full">
                {currentView === ViewState.EMP_OVERVIEW && (
                  <Overview
                    onNavigateToTaxPlanning={() => setCurrentView(ViewState.EMP_TAX_PLANNING)}
                    onNavigateToReimbursements={() => setCurrentView(ViewState.EMP_REIMBURSEMENTS)}
                    onNavigateToSalaryBreakdown={() => setCurrentView(ViewState.EMP_SALARY_BREAKDOWN)}
                    onNavigateToPayslips={() => setCurrentView(ViewState.EMP_SALARY_BREAKDOWN)}
                  />
                )}
                {currentView === ViewState.EMP_PAYROLL_CORNER && (
                  // Default or Fallback view if user lands on parent
                  <Overview
                    onNavigateToTaxPlanning={() => setCurrentView(ViewState.EMP_TAX_PLANNING)}
                    onNavigateToReimbursements={() => setCurrentView(ViewState.EMP_REIMBURSEMENTS)}
                    onNavigateToSalaryBreakdown={() => setCurrentView(ViewState.EMP_SALARY_BREAKDOWN)}
                    onNavigateToPayslips={() => setCurrentView(ViewState.EMP_SALARY_BREAKDOWN)}
                  />
                )}
                {currentView === ViewState.EMP_PAYSLIPS && (
                  <SalaryBreakdown onNavigateToOverview={() => setCurrentView(ViewState.EMP_OVERVIEW)} />
                )}
                {currentView === ViewState.EMP_TAX_PLANNING && <TaxPlanning />}
                {currentView === ViewState.EMP_SALARY_BREAKDOWN && (
                  <SalaryBreakdown onNavigateToOverview={() => setCurrentView(ViewState.EMP_OVERVIEW)} />
                )}
                {currentView === ViewState.EMP_REIMBURSEMENTS && <Reimbursements />}
                {currentView === ViewState.EMP_TAX_DOCUMENTS && <TaxDocuments onNavigateToPlanning={() => setCurrentView(ViewState.EMP_TAX_PLANNING)} />}
                {currentView === ViewState.EMP_LOANS_ADVANCES && <LoansAdvances userRole={userRole} currentEmployeeId="TF00912" />}
              </div>
            )}

            {/* Fallback for Work In Progress Views */}
            {((userRole === 'SUPER_ADMIN' && ![ViewState.DASHBOARD, ViewState.PAYROLL, ViewState.TAX, ViewState.SALARY, ViewState.TEMPLATE_SETUP].includes(currentView)) ||
              (userRole === 'HR_MANAGER' && ![ViewState.HR_DASHBOARD, ViewState.HR_DASHBOARD_NEW, ViewState.HR_EMPLOYEES, ViewState.TAX_DECLARATIONS, ViewState.HR_TAX_SUMMARY, ViewState.HR_INSIGHTS, ViewState.HR_PAYROLL_RUN, ViewState.PAYROLL_APPROVAL, ViewState.HR_DOCUMENTS, ViewState.HR_EXPENSES, ViewState.HR_ADD_EXPENSE, ViewState.LOANS_ADVANCES, ViewState.HR_SALARY_COMPONENTS, ViewState.SETTINGS, ViewState.HR_OPERATIONAL_CONFIG, ViewState.CHALLAN, ViewState.HR_UPLOAD_FORM16, ViewState.HR_PAYROLL_REPORTS, ViewState.HR_ROLES_PERMISSIONS].includes(currentView)) ||
              (userRole === 'EMPLOYEE' && ![ViewState.EMP_OVERVIEW, ViewState.EMP_PAYROLL_CORNER, ViewState.EMP_TAX_PLANNING, ViewState.EMP_REIMBURSEMENTS, ViewState.EMP_PAYSLIPS, ViewState.EMP_SALARY_BREAKDOWN, ViewState.EMP_TAX_DOCUMENTS, ViewState.EMP_LOANS_ADVANCES].includes(currentView))) && (
                <div className="flex flex-col items-center justify-center h-full text-slate-400">
                  <div className="p-6 rounded-full bg-slate-100 mb-4">
                    <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                  </div>
                  <h2 className="text-xl font-semibold text-slate-600">Work in Progress</h2>
                  <p className="mt-2 text-sm">The {currentView.toLowerCase().replace(/_/g, ' ')} module is currently under development.</p>
                </div>
              )}
          </ErrorBoundary>
        </div>
      </div>

      <AiAssistant
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        contextData={contextData}
      />
    </div>
  );
};

export default App;
