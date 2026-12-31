import React, { useState, useEffect } from 'react';
import { Search, Bell, Menu, UserCircle, LogOut, CheckSquare, Users, Briefcase, FileText, BarChart3, ShieldCheck, Layers, IndianRupee, Check } from 'lucide-react';
import { Logo } from './Logo';
import { UserRole } from '../types';

interface HeaderProps {
  toggleSidebar: () => void;
  onAiClick: () => void;
  userRole: UserRole;
  onRoleSwitch: (role: UserRole) => void;
}

const ALL_APPS = [
  { id: 'people', name: 'People', icon: Users, active: false },
  { id: 'payroll', name: 'Payroll', icon: IndianRupee, active: true },
  { id: 'recruitment', name: 'Recruitment', icon: Briefcase, active: false },
  { id: 'crm', name: 'CRM & Invoice', icon: FileText, active: false },
  { id: 'projects', name: 'Project Management', icon: Layers, active: false },
  { id: 'reports', name: 'Reports', icon: BarChart3, active: false },
];

const Header: React.FC<HeaderProps> = ({ toggleSidebar, onAiClick, userRole, onRoleSwitch }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAppsOpen, setIsAppsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsAppsOpen(false);
        setIsProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#EAECF0] shadow-2xs h-[52px] 2xl:h-[60px] pr-4 2xl:pr-6 flex items-center justify-between shrink-0">
      {/* Left: Mobile Menu + All Apps 9-Dot Switcher + CollabOne | Payroll */}
      <div className="flex items-center h-full">
        <button
          type="button"
          onClick={toggleSidebar}
          className="lg:hidden ml-2 p-2 text-[#667085] hover:bg-slate-100 rounded-md"
          aria-label="Toggle Menu"
        >
          <Menu size={20} />
        </button>

        {/* All Apps 9-Dot Switcher (aligned with 65px collapsed sidebar) */}
        <div className="relative h-full hidden lg:flex">
          <button
            type="button"
            onClick={() => {
              setIsAppsOpen(prev => !prev);
              setIsProfileOpen(false);
            }}
            className="w-[65px] h-full flex items-center justify-center border-r border-[#EAECF0] text-[#667085] hover:bg-slate-50 hover:text-[#101828] transition-colors cursor-pointer"
            title="All Apps"
            aria-label="All Apps"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="4" cy="4" r="1.4" fill="currentColor" />
              <circle cx="10" cy="4" r="1.4" fill="currentColor" />
              <circle cx="16" cy="4" r="1.4" fill="currentColor" />
              <circle cx="4" cy="10" r="1.4" fill="currentColor" />
              <circle cx="10" cy="10" r="1.4" fill="currentColor" />
              <circle cx="16" cy="10" r="1.4" fill="currentColor" />
              <circle cx="4" cy="16" r="1.4" fill="currentColor" />
              <circle cx="10" cy="16" r="1.4" fill="currentColor" />
              <circle cx="16" cy="16" r="1.4" fill="currentColor" />
            </svg>
          </button>

          {isAppsOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsAppsOpen(false)} />
              <div className="absolute left-0 top-full w-64 bg-white rounded-br-xl rounded-bl-xl shadow-xl border border-t-0 border-[#EAECF0] z-20 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-4 pt-4 pb-3">
                  <p className="text-sm font-semibold text-[#667085]">All Apps</p>
                  <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                    Switch between multiple apps seamlessly using this menu.
                  </p>
                </div>
                <div className="px-2 pb-2 space-y-0.5">
                  {ALL_APPS.map(app => {
                    const Icon = app.icon;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => setIsAppsOpen(false)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                          app.active
                            ? 'bg-[#F2F4F7] text-[#101828] font-semibold'
                            : 'text-[#475467] font-medium hover:bg-slate-50 hover:text-[#101828]'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon size={17} className={app.active ? 'text-[#101828]' : 'text-[#667085]'} strokeWidth={1.8} />
                          {app.name}
                        </span>
                        {app.active && (
                          <Check size={16} className="text-[#3538CD]" strokeWidth={2.2} />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="border-t border-[#EAECF0] px-2 py-2">
                  <button
                    type="button"
                    onClick={() => setIsAppsOpen(false)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#475467] hover:bg-slate-50 hover:text-[#101828] transition-colors"
                  >
                    <ShieldCheck size={17} className="text-[#667085]" strokeWidth={1.8} />
                    Administration
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Brand + Vertical Divider + Module Label */}
        <div className="pl-3 lg:pl-4 flex items-center gap-3">
          <Logo className="h-[19px] 2xl:h-5 w-auto shrink-0" />
          <div className="h-5 2xl:h-6 w-px bg-[#D0D5DD]" />
          <span className="text-[14px] 2xl:text-[15px] font-medium text-[#101828]">
            Payroll
          </span>
          {userRole === 'EMPLOYEE' && (
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
              Employee
            </span>
          )}
        </div>
      </div>

      {/* Right: Search (#EEF4FF), Todo, Notifications, User Avatar */}
      <div className="flex items-center gap-3 2xl:gap-4">
        {/* Command / Search Button + Expandable Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsSearchOpen(prev => !prev)}
            title="Search (⌘K)"
            aria-label="Search"
            className="h-8 2xl:h-10 min-w-[32px] 2xl:min-w-[40px] px-2.5 2xl:px-3 rounded-lg bg-[#EEF4FF] border border-[#C7D7FE] hover:border-[#A4BCFD] text-[#3538CD] flex items-center justify-center gap-1.5 font-semibold text-xs transition-all cursor-pointer group"
          >
            <Search size={16} strokeWidth={2.2} />
            <span className="hidden group-hover:inline text-[11px] font-semibold">⌘K</span>
          </button>

          {isSearchOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsSearchOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-[#EAECF0] z-20 p-3 animate-in fade-in zoom-in-95 duration-100">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <input
                    type="text"
                    autoFocus
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={userRole === 'SUPER_ADMIN' ? 'Search companies, tax codes...' : 'Search employees, runs, settings...'}
                    className="w-full pl-9 pr-3 py-2 bg-[#F9FAFB] border border-[#EAECF0] rounded-lg text-sm text-[#101828] placeholder-[#667085] focus:outline-none focus:bg-white focus:border-[#444CE7] focus:ring-2 focus:ring-[#444CE7]/15"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Todo Icon Button */}
        <button
          type="button"
          title="Tasks"
          aria-label="Tasks"
          className="relative h-8 w-8 2xl:h-10 2xl:w-10 rounded-lg bg-white border border-[#EAECF0] hover:bg-slate-50 text-[#667085] hover:text-[#101828] flex items-center justify-center transition-colors cursor-pointer"
        >
          <CheckSquare size={17} strokeWidth={1.8} />
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#FEE4E2] flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F04438]" />
          </span>
        </button>

        {/* Notifications Icon Button */}
        <button
          type="button"
          title="Notifications"
          aria-label="Notifications"
          className="relative h-8 w-8 2xl:h-10 2xl:w-10 rounded-lg bg-white border border-[#EAECF0] hover:bg-slate-50 text-[#667085] hover:text-[#101828] flex items-center justify-center transition-colors cursor-pointer"
        >
          <Bell size={17} strokeWidth={1.8} />
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#FEE4E2] flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F04438]" />
          </span>
        </button>

        {/* Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsProfileOpen(prev => !prev);
              setIsAppsOpen(false);
            }}
            className="h-8 w-8 2xl:h-10 2xl:w-10 rounded-full border border-[#EAECF0] overflow-hidden cursor-pointer flex items-center justify-center bg-slate-100 hover:ring-2 hover:ring-[#444CE7]/25 transition-all"
            aria-label="User menu"
          >
            <img
              src={userRole === 'SUPER_ADMIN' ? "https://picsum.photos/100/100" : "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"}
              alt="User"
              className="h-full w-full object-cover"
            />
          </button>

          {isProfileOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsProfileOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-[#EAECF0] z-20 py-2 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-sm font-bold text-[#101828]">
                    {userRole === 'SUPER_ADMIN' ? 'Super Admin' : userRole === 'HR_MANAGER' ? 'Amit Verma' : 'Priya Sharma'}
                  </p>
                  <p className="text-xs text-[#667085]">
                    {userRole === 'SUPER_ADMIN' ? 'System Administrator' : userRole === 'HR_MANAGER' ? 'HR Manager' : 'Employee ID: TF00912'}
                  </p>
                </div>
                <div className="py-1">
                  <button type="button" className="w-full text-left px-4 py-2 text-sm text-[#475467] hover:bg-slate-50 flex items-center gap-2">
                    <UserCircle size={16} /> Profile Settings
                  </button>

                  {/* Role Switcher */}
                  <div className="border-t border-slate-100 my-1 pt-1">
                    <p className="px-4 py-1 text-[10px] uppercase font-bold text-slate-400">Switch Role (Demo)</p>
                    <button
                      type="button"
                      onClick={() => { onRoleSwitch('HR_MANAGER'); setIsProfileOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 ${userRole === 'HR_MANAGER' ? 'bg-[#EEF4FF] text-[#3538CD] font-semibold' : 'text-[#475467] hover:bg-slate-50'}`}
                    >
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div> HR Manager
                    </button>
                    <button
                      type="button"
                      onClick={() => { onRoleSwitch('EMPLOYEE'); setIsProfileOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 ${userRole === 'EMPLOYEE' ? 'bg-[#EEF4FF] text-[#3538CD] font-semibold' : 'text-[#475467] hover:bg-slate-50'}`}
                    >
                      <div className="w-2 h-2 rounded-full bg-purple-500"></div> Employee
                    </button>
                  </div>

                  <div className="border-t border-slate-100 my-1 pt-1">
                    <button type="button" className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2">
                      <LogOut size={16} /> Sign Out
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
