import React, { useState } from 'react';
import { useApp, NavigationTab } from '../context/AppContext';
import {
  LayoutDashboard,
  GraduationCap,
  CalendarCheck2,
  CreditCard,
  Cloud,
  MessageSquare,
  Megaphone,
  MoreHorizontal,
  X,
  LogOut,
  ChevronRight
} from 'lucide-react';

interface MobileTabItem {
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

export const MobileNav: React.FC = () => {
  const { activeTab, setActiveTab, currentUser, channels, feeItems, assignments, logout } =
    useApp();

  const [moreOpen, setMoreOpen] = useState(false);

  const unreadMessagesCount = channels.reduce((sum, ch) => sum + ch.unreadCount, 0);
  const pendingFeesCount = feeItems.filter((f) => f.status === 'pending').length;
  const pendingAssignmentsCount = assignments.filter((a) => a.status === 'pending').length;

  const primaryTabs: MobileTabItem[] =
    currentUser.role === 'faculty'
      ? [
          { id: 'dashboard', label: 'Console', icon: LayoutDashboard },
          { id: 'attendance', label: 'Attendance', icon: CalendarCheck2 },
          { id: 'grades', label: 'Marks', icon: GraduationCap },
          { id: 'cloud', label: 'Assignments', icon: Cloud }
        ]
      : [
          { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { id: 'grades', label: 'Grades', icon: GraduationCap },
          { id: 'attendance', label: 'Attendance', icon: CalendarCheck2 },
          { id: 'fees', label: 'Fees', icon: CreditCard, badgeCount: pendingFeesCount }
        ];

  const moreTabs: MobileTabItem[] =
    currentUser.role === 'faculty'
      ? [
          { id: 'announcements', label: 'Notice Board', icon: Megaphone },
          { id: 'messages', label: 'Messages', icon: MessageSquare, badgeCount: unreadMessagesCount }
        ]
      : [
          {
            id: 'cloud',
            label: 'Assignments & Vault',
            icon: Cloud,
            badgeCount: pendingAssignmentsCount
          },
          { id: 'announcements', label: 'Notice Board', icon: Megaphone },
          { id: 'messages', label: 'Messages', icon: MessageSquare, badgeCount: unreadMessagesCount }
        ];

  const isMoreActive = moreTabs.some((t) => t.id === activeTab);

  const handleSelectTab = (id: NavigationTab) => {
    setActiveTab(id);
    setMoreOpen(false);
  };

  return (
    <>
      {/* Fixed Bottom Tab Bar: 4 primary destinations + More menu */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E8E3F4] px-2 h-16"
      >
        <div className="grid grid-cols-5 h-full items-center">
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] py-1 rounded-lg transition-colors ${
                  isActive ? 'text-violet-700 font-semibold' : 'text-slate-500 font-medium'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {!!tab.badgeCount && tab.badgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 bg-violet-700 text-white text-[9px] font-mono tabular-nums font-bold px-1 rounded-full min-w-[15px] text-center">
                      {tab.badgeCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-1 truncate max-w-[60px]">{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`relative flex flex-col items-center justify-center min-h-[44px] py-1 rounded-lg transition-colors ${
              isMoreActive || moreOpen
                ? 'text-violet-700 font-semibold'
                : 'text-slate-500 font-medium'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[10px] mt-1">More</span>
          </button>
        </div>
      </nav>

      {/* More Drawer / Bottom Sheet */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-[#1E1B2E]/40 backdrop-blur-xs flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl border-t border-[#E8E3F4] p-4 pb-6 space-y-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-violet-200 rounded-full mx-auto" />

            <div className="flex items-center justify-between px-1 pb-2 border-b border-[#EFEBF8]">
              <div>
                <div className="text-sm font-display font-semibold text-[#1E1B2E]">
                  More Destinations
                </div>
                <div className="text-xs text-slate-500">
                  {currentUser.name} · {currentUser.roleTitle}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-violet-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-[#EFEBF8]">
              {moreTabs.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full min-h-[48px] px-2 py-2.5 flex items-center justify-between text-left transition-colors ${
                      isActive ? 'text-violet-700 font-semibold' : 'text-slate-700 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          isActive ? 'bg-violet-100 text-violet-700' : 'bg-[#F7F5FC] text-slate-500'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-sm">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {!!item.badgeCount && item.badgeCount > 0 && (
                        <span className="text-xs font-mono tabular-nums font-semibold text-violet-700">
                          {item.badgeCount}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  logout();
                }}
                className="w-full min-h-[48px] px-2 py-2.5 flex items-center justify-between text-left text-violet-800 font-semibold"
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center">
                    <LogOut className="w-4 h-4" />
                  </span>
                  <span className="text-sm">Sign Out</span>
                </div>
                <ChevronRight className="w-4 h-4 text-violet-400" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
