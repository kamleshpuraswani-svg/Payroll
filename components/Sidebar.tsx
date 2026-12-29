
import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Settings,
  ChevronDown,
  ChevronRight,
  Circle,
  Users,
  Calendar,
  FileText,
  Briefcase,
  ClipboardList,
  Sliders,
  ShieldAlert,
  Shield,
  Wallet,
  ClipboardCheck,
  Calculator,
  Banknote,
  PieChart,
  FileCheck,
  MessageSquare,
  Database,
  UploadCloud,
  BarChart3,
  X
} from 'lucide-react';
import { ViewState, UserRole } from '../types';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  userRole: UserRole;
}

type MenuItem = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  viewState?: ViewState;
  subItems?: MenuItem[];
  hidden?: boolean;
  flyout?: boolean; // sub-items open in a side panel next to the sidebar instead of inline
};

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, isOpen, setIsOpen, userRole }) => {
  // State to manage expanded groups. Default 'payroll-config' to open for better UX.
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['payroll-config', 'configuration', 'payroll-corner']);
  const [openFlyoutId, setOpenFlyoutId] = useState<string | null>(null);

  useEffect(() => {
    if (!openFlyoutId) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpenFlyoutId(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openFlyoutId]);

  const toggleGroup = (id: string) => {
    setExpandedGroups(prev =>
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    );
  };

  // Define Menus for Super Admin
  const adminMenuItems: MenuItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard size={20} />,
      viewState: ViewState.DASHBOARD
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: <Users size={20} />,
      viewState: ViewState.CUSTOMERS
    },
    {
      id: 'support-tickets',
      label: 'Support Tickets',
      icon: <MessageSquare size={20} />,
      viewState: ViewState.SUPPORT_TICKETS
    },
    {
      id: 'schedulers',
      label: 'Schedulers',
      icon: <Calendar size={20} />,
      viewState: ViewState.SCHEDULERS
    },
    {
      id: 'portal-data',
      label: 'Portal Data',
      icon: <Database size={20} />,
      subItems: []
    },
    {
      id: 'payroll-config',
      label: 'Payroll Config',
      icon: <Settings size={20} />,
      subItems: [
        { id: 'payroll-settings', label: 'Pay Schedule', viewState: ViewState.PAYROLL },
        { id: 'tax-config', label: 'Tax Regime Configuration', viewState: ViewState.TAX },
        { id: 'salary-components', label: 'Salary Components', viewState: ViewState.SALARY },
        { id: 'template-setup', label: 'Template Setup', viewState: ViewState.TEMPLATE_SETUP },
      ]
    },
  ];

  // Define Menus for HR Manager
  const hrMenuItems: MenuItem[] = [
    {
      id: 'hr-dash',
      label: 'Dashboard',
      icon: <LayoutDashboard size={20} />,
      viewState: ViewState.HR_DASHBOARD,
      hidden: true
    },
    {
      id: 'hr-dash-new',
      label: 'Dashboard New',
      icon: <LayoutDashboard size={20} />,
      viewState: ViewState.HR_DASHBOARD_NEW
    },
    {
      id: 'hr-insights',
      label: 'Insights',
      icon: <BarChart3 size={20} />,
      viewState: ViewState.HR_INSIGHTS
    },
    {
      id: 'hr-employees',
      label: 'Employees Compensation',
      icon: <Users size={20} />,
      viewState: ViewState.HR_EMPLOYEES
    },
    {
      id: 'hr-tax',
      label: 'Tax Declarations',
      icon: <ShieldAlert size={20} />,
      flyout: true,
      subItems: [
        { id: 'hr-tax-declarations', label: 'Tax Declarations', viewState: ViewState.TAX_DECLARATIONS },
        { id: 'hr-tax-summary', label: 'Tax Summary', viewState: ViewState.HR_TAX_SUMMARY },
      ]
    },
    {
      id: 'hr-expenses',
      label: 'Expense Management',
      icon: <Wallet size={20} />,
      viewState: ViewState.HR_EXPENSES
    },
    {
      id: 'hr-loans',
      label: 'Loans & Advances',
      icon: <Banknote size={20} />,
      viewState: ViewState.LOANS_ADVANCES
    },
    {
      id: 'hr-payroll',
      label: 'Payroll Runs',
      icon: <FileText size={20} />,
      viewState: ViewState.HR_PAYROLL_RUN
    },
    {
      id: 'hr-approvals',
      label: 'Payroll Approval Requests',
      icon: <ClipboardCheck size={20} />,
      viewState: ViewState.PAYROLL_APPROVAL,
      hidden: true
    },
    // Hidden: Documents menu item (can be restored later)
    // {
    //   id: 'hr-docs',
    //   label: 'Documents',
    //   icon: <Briefcase size={20} />,
    //   viewState: ViewState.HR_DOCUMENTS
    // },
    {
      id: 'configuration',
      label: 'Configuration',
      icon: <Sliders size={20} />,
      subItems: [
        { id: 'hr-statutory', label: 'Statutory Settings', viewState: ViewState.SETTINGS },
        { id: 'hr-operational', label: 'Operational Config', viewState: ViewState.HR_OPERATIONAL_CONFIG },
      ]
    },
    {
      id: 'hr-challan',
      label: 'Challan',
      icon: <FileText size={20} />,
      viewState: ViewState.CHALLAN
    },
    {
      id: 'hr-upload-form16',
      label: 'Upload Form-16',
      icon: <UploadCloud size={20} />,
      viewState: ViewState.HR_UPLOAD_FORM16
    },
    {
      id: 'hr-payroll-reports',
      label: 'Payroll Reports',
      icon: <PieChart size={20} />,
      viewState: ViewState.HR_PAYROLL_REPORTS
    },
    {
      id: 'hr-roles-permissions',
      label: 'Roles & Permissions',
      icon: <Shield size={20} />,
      viewState: ViewState.HR_ROLES_PERMISSIONS
    }
  ];

  // Define Menus for Employee
  const employeeMenuItems: MenuItem[] = [
    {
      id: 'payroll-corner',
      label: 'Payroll Corner',
      icon: <Banknote size={20} />,
      subItems: [
        {
          id: 'emp-overview',
          label: 'Overview',
          viewState: ViewState.EMP_OVERVIEW
        },
        {
          id: 'emp-payslips',
          label: 'Salary Slips',
          viewState: ViewState.EMP_PAYSLIPS,
          hidden: true
        },
        {
          id: 'emp-tax-planning',
          label: 'Tax Planning',
          viewState: ViewState.EMP_TAX_PLANNING
        },
        {
          id: 'emp-salary-breakdown',
          label: 'Payslips',
          viewState: ViewState.EMP_SALARY_BREAKDOWN
        },
        {
          id: 'emp-reimbursements',
          label: 'Reimbursements',
          viewState: ViewState.EMP_REIMBURSEMENTS
        },
        {
          id: 'emp-tax-documents',
          label: 'Tax Documents',
          viewState: ViewState.EMP_TAX_DOCUMENTS,
          hidden: true
        },
        {
          id: 'emp-loans-advances',
          label: 'Loans & Advances',
          viewState: ViewState.EMP_LOANS_ADVANCES
        }
      ]
    }
  ];

  const menuItems = userRole === 'SUPER_ADMIN' ? adminMenuItems : userRole === 'HR_MANAGER' ? hrMenuItems : employeeMenuItems;

  const handleItemClick = (item: MenuItem) => {
    if (item.flyout) {
      setOpenFlyoutId(prev => (prev === item.id ? null : item.id));
    } else if (item.subItems) {
      toggleGroup(item.id);
    } else if (item.viewState) {
      onChangeView(item.viewState);
      if (window.innerWidth < 1024) setIsOpen(false);
    }
  };

  const isGroupActive = (item: MenuItem): boolean => {
    if (item.subItems) {
      return item.subItems.some(sub => sub.viewState === currentView || (sub.viewState === ViewState.SETTINGS && currentView === ViewState.HR_SALARY_COMPONENTS));
    }
    return false;
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-20 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`
          fixed top-0 left-0 z-30 h-full w-64 bg-blue-600 border-r border-blue-700 shadow-lg transition-transform duration-300 ease-in-out
          lg:translate-x-0 lg:static lg:h-screen lg:shrink-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="h-16 flex items-center px-6 border-b border-blue-500/30">
          <span className="text-xs font-bold text-blue-100 tracking-wider uppercase">
            {userRole === 'SUPER_ADMIN' ? 'Super Admin Panel' : userRole === 'HR_MANAGER' ? 'HR Portal' : 'Employee Portal'}
          </span>
        </div>

        <div className="p-4 space-y-6 overflow-y-auto h-[calc(100vh-4rem)] flex flex-col justify-between">
          <div className="space-y-1">
            {menuItems.filter(item => !item.hidden).map((item) => {
              const isActive = item.viewState === currentView || (item.viewState === ViewState.SETTINGS && currentView === ViewState.HR_SALARY_COMPONENTS);
              const isFlyoutOpen = !!item.flyout && openFlyoutId === item.id;
              const isExpanded = !item.flyout && expandedGroups.includes(item.id);
              const groupActive = isGroupActive(item);

              return (
                <div key={item.id}>
                  <button
                    onClick={() => handleItemClick(item)}
                    className={`
                      w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap
                      ${isActive || (groupActive && !isExpanded)
                        ? 'bg-white text-blue-600 font-bold'
                        : isFlyoutOpen
                          ? 'bg-white/15 text-white'
                          : 'text-blue-100 hover:bg-white/10 hover:text-white'}
                    `}
                  >
                    <div className="flex items-center space-x-3">
                      <span className={(isActive || groupActive) ? 'text-blue-600' : isFlyoutOpen ? 'text-white' : 'text-blue-200'}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </div>
                    {item.subItems && (
                      <span className={(isActive || groupActive) ? 'text-blue-500' : isFlyoutOpen ? 'text-white' : 'text-blue-200'}>
                        {item.flyout
                          ? (isFlyoutOpen ? <X size={16} /> : <ChevronRight size={16} />)
                          : (isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />)}
                      </span>
                    )}
                  </button>

                  {/* Sub-menu Items */}
                  {item.subItems && isExpanded && (
                    <div className="mt-1 ml-4 pl-4 border-l-2 border-blue-500/30 space-y-1">
                      {item.subItems.filter(subItem => !subItem.hidden).map((subItem) => {
                        const isSubActive = subItem.viewState === currentView || (subItem.viewState === ViewState.SETTINGS && currentView === ViewState.HR_SALARY_COMPONENTS);
                        const subGroupActive = isGroupActive(subItem);
                        const isSubExpanded = expandedGroups.includes(subItem.id);

                        return (
                          <div key={subItem.id}>
                            <button
                              onClick={() => handleItemClick(subItem)}
                              className={`
                                w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap
                                ${isSubActive || (subGroupActive && !isSubExpanded)
                                  ? 'bg-white text-blue-600 font-bold'
                                  : 'text-blue-100 hover:bg-white/10 hover:text-white'}
                              `}
                            >
                              <div className="flex items-center space-x-3">
                                {isSubActive && <Circle size={6} fill="currentColor" className="text-blue-600" />}
                                <span className={isSubActive ? '' : 'pl-4'}>{subItem.label}</span>
                              </div>
                              {subItem.subItems && (
                                <span className={(isSubActive || subGroupActive) ? 'text-blue-500' : 'text-blue-200'}>
                                  {isSubExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                </span>
                              )}
                            </button>

                            {/* Nested Sub-menu */}
                            {subItem.subItems && isSubExpanded && (
                              <div className="mt-1 ml-4 space-y-1">
                                {subItem.subItems.map((nestedItem) => (
                                  <button
                                    key={nestedItem.id}
                                    onClick={() => handleItemClick(nestedItem)}
                                    className={`
                                      w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                                      ${nestedItem.viewState === currentView
                                        ? 'bg-white text-blue-600 font-bold'
                                        : 'text-blue-100 hover:bg-white/10 hover:text-white'}
                                    `}
                                  >
                                    {nestedItem.viewState === currentView && <Circle size={6} fill="currentColor" className="text-blue-600" />}
                                    <span className={nestedItem.viewState === currentView ? '' : 'pl-8'}>{nestedItem.label}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Flyout panel for menu items with flyout: true */}
      {(() => {
        const flyoutItem = menuItems.find(m => m.flyout && m.id === openFlyoutId);
        if (!flyoutItem) return null;
        return (
          <>
            <div className="fixed inset-0 left-64 z-[35]" onClick={() => setOpenFlyoutId(null)} />
            <div className="fixed top-0 left-64 z-40 h-full w-60 bg-slate-50 border-r border-slate-200 shadow-xl animate-in slide-in-from-left-2 fade-in duration-150">
              <div className="h-16 flex items-center justify-between px-5 border-b border-slate-200">
                <span className="text-base font-bold text-slate-800">{flyoutItem.label}</span>
                <button
                  onClick={() => setOpenFlyoutId(null)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-3 space-y-1">
                {(flyoutItem.subItems || []).filter(s => !s.hidden).map(sub => {
                  const active = sub.viewState === currentView;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => {
                        if (sub.viewState) onChangeView(sub.viewState);
                        setOpenFlyoutId(null);
                        if (window.innerWidth < 1024) setIsOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${active ? 'bg-white text-blue-600 font-bold shadow-sm border border-slate-200' : 'text-slate-600 font-medium hover:bg-white hover:text-slate-900'}`}
                    >
                      {sub.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        );
      })()}
    </>
  );
};

export default Sidebar;
