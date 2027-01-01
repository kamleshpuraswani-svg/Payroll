import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Settings,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Users,
  Calendar,
  FileText,
  FileCheck,
  Wallet,
  ClipboardCheck,
  Banknote,
  PieChart,
  MessageSquare,
  Database,
  UploadCloud,
  BarChart3,
  PlayCircle,
  Landmark,
  Shield,
  X
} from 'lucide-react';
import { ViewState, UserRole } from '../types';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  userRole: UserRole;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  activeConfigSubModule?: string;
  onSelectConfigSubModule?: (moduleId: string) => void;
}

type FlyoutLink = {
  id: string;
  label: string;
  viewState: ViewState;
  configModuleId?: string;
  hidden?: boolean;
};

type FlyoutGroup = {
  heading?: string;
  items: FlyoutLink[];
};

type MenuItem = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  viewState?: ViewState;
  subItems?: MenuItem[];
  flyoutGroups?: FlyoutGroup[];
  hidden?: boolean;
  flyout?: boolean;
};

const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onChangeView,
  isOpen,
  setIsOpen,
  userRole,
  isCollapsed,
  onToggleCollapse,
  activeConfigSubModule,
  onSelectConfigSubModule
}) => {
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['payroll-config', 'payroll-corner']);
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

  // Super Admin Menu
  const adminMenuItems: MenuItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard size={19} />,
      viewState: ViewState.DASHBOARD
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: <Users size={19} />,
      viewState: ViewState.CUSTOMERS
    },
    {
      id: 'support-tickets',
      label: 'Support Tickets',
      icon: <MessageSquare size={19} />,
      viewState: ViewState.SUPPORT_TICKETS
    },
    {
      id: 'schedulers',
      label: 'Schedulers',
      icon: <Calendar size={19} />,
      viewState: ViewState.SCHEDULERS
    },
    {
      id: 'portal-data',
      label: 'Portal Data',
      icon: <Database size={19} />,
      subItems: []
    },
    {
      id: 'payroll-config',
      label: 'Payroll Config',
      icon: <Settings size={19} />,
      subItems: [
        { id: 'payroll-settings', label: 'Pay Schedule', viewState: ViewState.PAYROLL },
        { id: 'tax-config', label: 'Tax Regime Configuration', viewState: ViewState.TAX },
        { id: 'salary-components', label: 'Salary Components', viewState: ViewState.SALARY },
        { id: 'template-setup', label: 'Template Setup', viewState: ViewState.TEMPLATE_SETUP },
      ]
    },
  ];

  // HR Manager Menu (Staging order/styling + all custom screens preserved)
  const hrMenuItems: MenuItem[] = [
    {
      id: 'hr-dash',
      label: 'Dashboard',
      icon: <LayoutDashboard size={19} />,
      viewState: ViewState.HR_DASHBOARD,
      hidden: true
    },
    {
      id: 'hr-dash-new',
      label: 'Dashboard New',
      icon: <LayoutDashboard size={19} />,
      viewState: ViewState.HR_DASHBOARD_NEW
    },
    {
      id: 'hr-insights',
      label: 'Insights',
      icon: <BarChart3 size={19} />,
      viewState: ViewState.HR_INSIGHTS
    },
    {
      id: 'hr-employees',
      label: 'Employees Compensation',
      icon: <Users size={19} />,
      viewState: ViewState.HR_EMPLOYEES
    },
    {
      id: 'hr-tax',
      label: 'Tax Declarations',
      icon: <FileText size={19} />,
      flyout: true,
      flyoutGroups: [
        {
          items: [
            { id: 'hr-tax-declarations', label: 'Tax Declarations', viewState: ViewState.TAX_DECLARATIONS },
            { id: 'hr-tax-summary', label: 'Tax Summary', viewState: ViewState.HR_TAX_SUMMARY },
          ]
        }
      ]
    },
    {
      id: 'hr-payroll',
      label: 'Payroll Runs',
      icon: <PlayCircle size={19} />,
      viewState: ViewState.HR_PAYROLL_RUN
    },
    {
      id: 'hr-approvals',
      label: 'Payroll Approval Requests',
      icon: <ClipboardCheck size={19} />,
      viewState: ViewState.PAYROLL_APPROVAL,
      hidden: true
    },
    {
      id: 'hr-challan',
      label: 'Challan',
      icon: <FileCheck size={19} />,
      viewState: ViewState.CHALLAN
    },
    {
      id: 'hr-upload-form16',
      label: 'Form-16 Management',
      icon: <UploadCloud size={19} />,
      viewState: ViewState.HR_UPLOAD_FORM16
    },
    {
      id: 'hr-expenses',
      label: 'Expense Management',
      icon: <Wallet size={19} />,
      viewState: ViewState.HR_EXPENSES
    },
    {
      id: 'hr-loans',
      label: 'Loans & Advances',
      icon: <Landmark size={19} />,
      viewState: ViewState.LOANS_ADVANCES
    },
    {
      id: 'hr-payroll-reports',
      label: 'Payroll Reports',
      icon: <PieChart size={19} />,
      viewState: ViewState.HR_PAYROLL_REPORTS
    },
    {
      id: 'hr-roles-permissions',
      label: 'Roles & Permissions',
      icon: <Shield size={19} />,
      viewState: ViewState.HR_ROLES_PERMISSIONS
    },
    {
      id: 'configuration',
      label: 'Configuration',
      icon: <Settings size={19} />,
      flyout: true,
      flyoutGroups: [
        {
          heading: 'Organization Setup',
          items: [
            { id: 'cfg-org', label: 'Organization Tax Details', viewState: ViewState.SETTINGS, configModuleId: 'organization' },
            { id: 'cfg-statutory', label: 'Statutory Settings', viewState: ViewState.SETTINGS, configModuleId: 'statutory' },
            { id: 'cfg-operational', label: 'Operational Config', viewState: ViewState.HR_OPERATIONAL_CONFIG },
          ]
        },
        {
          heading: 'Salary Configuration',
          items: [
            { id: 'cfg-schedule', label: 'Pay Schedules', viewState: ViewState.SETTINGS, configModuleId: 'schedule' },
            { id: 'cfg-components', label: 'Salary Components', viewState: ViewState.SETTINGS, configModuleId: 'components' },
            { id: 'cfg-structure', label: 'Salary Structures', viewState: ViewState.SETTINGS, configModuleId: 'structure' },
            { id: 'cfg-payslip', label: 'Payslip Templates', viewState: ViewState.SETTINGS, configModuleId: 'payslip' },
            { id: 'cfg-bank', label: 'Bank Disbursal Format', viewState: ViewState.SETTINGS, configModuleId: 'bank' },
          ]
        },
        {
          heading: 'Tax & Compliance',
          items: [
            { id: 'cfg-it-dec', label: 'Income Tax Declaration', viewState: ViewState.SETTINGS, configModuleId: 'it-declaration' },
            { id: 'cfg-tax-overview', label: 'Tax Regime Overview', viewState: ViewState.SETTINGS, configModuleId: 'tax-config' },
            { id: 'cfg-tax-slip', label: 'Tax Slip', viewState: ViewState.SETTINGS, configModuleId: 'tax-slip' },
          ]
        },
        {
          heading: 'Loans & Reimbursements',
          items: [
            { id: 'cfg-loans', label: 'Loan & Advances', viewState: ViewState.SETTINGS, configModuleId: 'loan-types' },
            { id: 'cfg-expenses', label: 'Expense & Reimbursement', viewState: ViewState.SETTINGS, configModuleId: 'expenses-config' },
          ]
        }
      ]
    },
  ];

  // Employee Menu
  const employeeMenuItems: MenuItem[] = [
    {
      id: 'payroll-corner',
      label: 'Payroll Corner',
      icon: <Banknote size={19} />,
      subItems: [
        { id: 'emp-overview', label: 'Overview', viewState: ViewState.EMP_OVERVIEW },
        { id: 'emp-payslips', label: 'Salary Slips', viewState: ViewState.EMP_PAYSLIPS, hidden: true },
        { id: 'emp-tax-planning', label: 'Tax Planning', viewState: ViewState.EMP_TAX_PLANNING },
        { id: 'emp-salary-breakdown', label: 'Payslips', viewState: ViewState.EMP_SALARY_BREAKDOWN },
        { id: 'emp-reimbursements', label: 'Reimbursements', viewState: ViewState.EMP_REIMBURSEMENTS },
        { id: 'emp-tax-documents', label: 'Tax Documents', viewState: ViewState.EMP_TAX_DOCUMENTS, hidden: true },
        { id: 'emp-loans-advances', label: 'Loans & Advances', viewState: ViewState.EMP_LOANS_ADVANCES }
      ]
    }
  ];

  const menuItems = userRole === 'SUPER_ADMIN' ? adminMenuItems : userRole === 'HR_MANAGER' ? hrMenuItems : employeeMenuItems;

  const handleItemClick = (item: MenuItem) => {
    if (item.flyout) {
      setOpenFlyoutId(prev => (prev === item.id ? null : item.id));
    } else if (item.subItems) {
      if (isCollapsed) {
        onToggleCollapse();
        if (!expandedGroups.includes(item.id)) toggleGroup(item.id);
      } else {
        toggleGroup(item.id);
      }
    } else if (item.viewState) {
      setOpenFlyoutId(null);
      onChangeView(item.viewState);
      if (window.innerWidth < 1024) setIsOpen(false);
    }
  };

  const isFlyoutLinkActive = (link: FlyoutLink): boolean => {
    if (link.configModuleId) {
      return currentView === ViewState.SETTINGS && activeConfigSubModule === link.configModuleId;
    }
    return link.viewState === currentView;
  };

  const isGroupActive = (item: MenuItem): boolean => {
    if (item.flyoutGroups) {
      return item.flyoutGroups.some(g =>
        g.items.some(link =>
          link.configModuleId
            ? currentView === ViewState.SETTINGS || currentView === ViewState.HR_SALARY_COMPONENTS
            : link.viewState === currentView
        )
      );
    }
    if (item.subItems) {
      return item.subItems.some(sub => sub.viewState === currentView || (sub.viewState === ViewState.SETTINGS && currentView === ViewState.HR_SALARY_COMPONENTS));
    }
    return false;
  };

  const sidebarWidthClass = isCollapsed ? 'w-[65px]' : 'w-[248px] 2xl:w-[270px]';
  const flyoutLeftClass = isCollapsed ? 'left-[65px]' : 'left-[248px] 2xl:left-[270px]';

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 top-[52px] 2xl:top-[60px] bg-slate-900/50 z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Left Sidebar Container (#3538CD matching CollabOne Staging) */}
      <aside
        className={`
          fixed top-[52px] 2xl:top-[60px] left-0 z-40 h-[calc(100vh-52px)] 2xl:h-[calc(100vh-60px)]
          lg:static lg:h-full lg:translate-x-0 lg:shrink-0
          bg-[#3538CD] flex flex-col justify-between transition-all duration-300 ease-in-out select-none
          ${sidebarWidthClass}
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <nav className="flex-1 min-h-0 overflow-y-auto py-3 2xl:py-4 px-2 space-y-1 2xl:space-y-1.5">
          {menuItems.filter(item => !item.hidden).map((item) => {
            const isActive = item.viewState === currentView || (item.viewState === ViewState.SETTINGS && currentView === ViewState.HR_SALARY_COMPONENTS);
            const isFlyoutOpen = !!item.flyout && openFlyoutId === item.id;
            const isExpanded = !isCollapsed && !item.flyout && expandedGroups.includes(item.id);
            const groupActive = isGroupActive(item);
            const highlighted = isActive || groupActive || isFlyoutOpen;

            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => handleItemClick(item)}
                  title={isCollapsed ? item.label : undefined}
                  className={`
                    group w-full h-10 flex items-center rounded-md text-[13px] 2xl:text-[14px] font-semibold transition-colors whitespace-nowrap
                    ${isCollapsed ? 'justify-center px-0' : 'justify-between px-2.5'}
                    ${highlighted
                      ? 'bg-[#444CE7] text-white'
                      : 'text-white hover:bg-[#444CE7]/85'}
                  `}
                >
                  <div className={`flex items-center ${isCollapsed ? '' : 'gap-x-3 min-w-0'}`}>
                    <span className={`shrink-0 flex items-center justify-center w-6 h-6 transition-colors ${highlighted ? 'text-white' : 'text-[#C7D7FE] group-hover:text-white'}`}>
                      {item.icon}
                    </span>
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!isCollapsed && (item.subItems || item.flyoutGroups) && (
                    <span className={`shrink-0 transition-colors ${isFlyoutOpen ? 'text-white' : 'text-[#9EA0F6] group-hover:text-white'}`}>
                      {item.flyout
                        ? (isFlyoutOpen ? <X size={16} /> : <ChevronRight size={16} />)
                        : (isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />)}
                    </span>
                  )}
                </button>

                {/* Inline Sub-menu Items (Super Admin & Employee views) */}
                {item.subItems && isExpanded && (
                  <div className="mt-1 ml-4 pl-3 border-l border-[#6172F3]/50 space-y-1">
                    {item.subItems.filter(subItem => !subItem.hidden).map((subItem) => {
                      const isSubActive = subItem.viewState === currentView;
                      return (
                        <button
                          key={subItem.id}
                          type="button"
                          onClick={() => handleItemClick(subItem)}
                          className={`
                            w-full flex items-center px-3 py-2 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap
                            ${isSubActive
                              ? 'bg-[#444CE7] text-white font-semibold'
                              : 'text-[#E0EAFF] hover:bg-[#444CE7]/75 hover:text-white'}
                          `}
                        >
                          <span className="truncate">{subItem.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Collapse Footer (#2D31A6) */}
        <button
          type="button"
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          className={`hidden lg:flex h-[46px] 2xl:h-12 w-full bg-[#2D31A6] hover:bg-[#26298F] text-[#C7D7FE] hover:text-white items-center transition-colors shrink-0 cursor-pointer ${
            isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-6'
          }`}
        >
          {isCollapsed ? (
            <ChevronsRight size={18} />
          ) : (
            <>
              <ChevronsLeft size={18} />
              <span className="text-[13px] 2xl:text-[14px] font-semibold">Collapse</span>
            </>
          )}
        </button>
      </aside>

      {/* Flyout Panel for Configuration & Tax Declarations */}
      {(() => {
        const flyoutItem = menuItems.find(m => m.flyout && m.id === openFlyoutId);
        if (!flyoutItem || !flyoutItem.flyoutGroups) return null;
        return (
          <>
            <div
              className={`fixed inset-0 top-[52px] 2xl:top-[60px] ${flyoutLeftClass} z-[35]`}
              onClick={() => setOpenFlyoutId(null)}
            />
            <div
              className={`fixed top-[52px] 2xl:top-[60px] ${flyoutLeftClass} bottom-0 z-40 w-[230px] bg-[#F9FAFB] border-r border-[#EAECF0] shadow-lg overflow-y-auto animate-in slide-in-from-left-2 fade-in duration-150`}
            >
              <div className="px-4 py-3.5 border-b border-[#EAECF0] flex items-center justify-between bg-[#F9FAFB] sticky top-0 z-10">
                <span className="text-sm font-semibold text-[#101828]">{flyoutItem.label}</span>
                <button
                  type="button"
                  onClick={() => setOpenFlyoutId(null)}
                  className="p-1 rounded-md text-[#667085] hover:text-[#101828] hover:bg-gray-200 transition-colors"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-3 space-y-5">
                {flyoutItem.flyoutGroups.map((group, gIdx) => (
                  <div key={gIdx} className={gIdx > 0 ? 'pt-3 border-t border-[#EAECF0]' : ''}>
                    {group.heading && (
                      <h4 className="px-2.5 mb-1.5 text-[12px] 2xl:text-[13px] font-semibold text-[#101828]">
                        {group.heading}
                      </h4>
                    )}
                    <div className="space-y-0.5">
                      {group.items.filter(s => !s.hidden).map(sub => {
                        const active = isFlyoutLinkActive(sub);
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              if (sub.configModuleId && onSelectConfigSubModule) {
                                onSelectConfigSubModule(sub.configModuleId);
                              }
                              onChangeView(sub.viewState);
                              setOpenFlyoutId(null);
                              if (window.innerWidth < 1024) setIsOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-2 rounded-md text-[13px] 2xl:text-[13.5px] transition-colors ${
                              active
                                ? 'bg-[#E5E7EB] text-[#101828] font-semibold'
                                : 'text-[#475467] font-medium hover:bg-gray-200/80 hover:text-[#101828]'
                            }`}
                          >
                            {sub.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        );
      })()}
    </>
  );
};

export default Sidebar;
