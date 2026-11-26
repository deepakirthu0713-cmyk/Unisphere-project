import React, { useState, useRef, useEffect } from 'react';
import { useApp, NavigationTab } from '../context/AppContext';
import { Bell, GraduationCap, ChevronDown, LogOut } from 'lucide-react';
import { Avatar } from './Avatar';

interface HeaderProps {
  onOpenNotifications: () => void;
}

const TAB_TITLES: Record<NavigationTab, string> = {
  dashboard: 'Overview',
  grades: 'Grades & Exams',
  attendance: 'Attendance',
  fees: 'Fee Payments',
  cloud: 'Assignments & Vault',
  messages: 'Messages',
  announcements: 'Notice Board'
};

export const Header: React.FC<HeaderProps> = ({ onOpenNotifications }) => {
  const { currentUser, activeTab, setActiveTab, pushAlerts, logout } = useApp();

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const sectionTitle =
    currentUser.role === 'faculty' && activeTab === 'grades'
      ? 'Marks & Grade Upload'
      : TAB_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-40 h-14 bg-white/95 backdrop-blur-md border-b border-[#E8E3F4] px-4 sm:px-6">
      <div className="max-w-[1440px] mx-auto h-full flex items-center justify-between gap-4">
        {/* Brand Wordmark & Contextual Section Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 rounded-lg"
          >
            <span className="w-8 h-8 rounded-lg bg-violet-700 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-[#1E1B2E]">
              UniSphere
            </span>
          </button>

          <span className="hidden sm:inline text-slate-300 text-sm select-none" aria-hidden="true">
            /
          </span>
          <span className="hidden sm:inline text-sm font-medium text-slate-500 truncate">
            {sectionTitle}
          </span>
        </div>

        {/* Notifications + Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-600 hover:text-violet-700 hover:bg-violet-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
            aria-label="Open notifications"
          >
            <Bell className="w-[18px] h-[18px]" />
            {pushAlerts.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-violet-600 rounded-full ring-2 ring-white" />
            )}
          </button>

          {/* Profile Menu */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setProfileDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2 p-1 sm:pr-2.5 rounded-lg hover:bg-violet-50/70 border border-transparent hover:border-violet-200/70 transition-colors text-left min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
              aria-expanded={profileDropdownOpen}
              aria-label="Account menu"
            >
              <Avatar src={currentUser.avatar} name={currentUser.name} size="xs" />
              <div className="hidden sm:block text-left leading-tight">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-semibold text-[#1E1B2E] truncate max-w-[120px]">
                    {currentUser.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <span className="text-[11px] capitalize text-slate-500">{currentUser.role}</span>
              </div>
            </button>

            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white border border-[#E8E3F4] shadow-lg p-3 z-50 space-y-3">
                <div className="flex items-center gap-3 pb-3 border-b border-[#EFEBF8]">
                  <Avatar src={currentUser.avatar} name={currentUser.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#1E1B2E] truncate">
                      {currentUser.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{currentUser.email}</div>
                    <div className="text-[11px] font-medium text-violet-700 mt-0.5 truncate">
                      {currentUser.roleTitle}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-500 space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span>Role</span>
                    <span className="font-semibold capitalize text-violet-700">
                      {currentUser.role}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Department</span>
                    <span className="font-medium text-slate-800 text-right truncate">
                      {currentUser.department}
                    </span>
                  </div>
                  {currentUser.regNumber && (
                    <div className="flex justify-between gap-2">
                      <span>Roll Number</span>
                      <span className="font-mono font-semibold text-violet-700 tabular-nums">
                        {currentUser.regNumber}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#EFEBF8]">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      logout();
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-800 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
