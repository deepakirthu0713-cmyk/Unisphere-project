import React from 'react';
import { useApp, NavigationTab } from '../context/AppContext';
import {
  LayoutDashboard,
  GraduationCap,
  CalendarCheck2,
  CreditCard,
  Cloud,
  MessageSquare,
  Megaphone,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { Avatar } from './Avatar';

interface SidebarProps {
  className?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavItem {
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: string | number;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  className = '',
  collapsed = false,
  onToggleCollapse
}) => {
  const { activeTab, setActiveTab, currentUser, channels, feeItems, assignments, logout } =
    useApp();

  const unreadMessagesCount = channels.reduce((sum, ch) => sum + ch.unreadCount, 0);
  const pendingFeesCount = feeItems.filter((f) => f.status === 'pending').length;
  const pendingAssignmentsCount = assignments.filter((a) => a.status === 'pending').length;

  const navGroups: NavGroup[] =
    currentUser.role === 'faculty'
      ? [
          {
            title: 'Overview',
            items: [{ id: 'dashboard', label: 'Faculty Console', icon: LayoutDashboard }]
          },
          {
            title: 'Teaching & Grading',
            items: [
              { id: 'attendance', label: 'Mark Attendance', icon: CalendarCheck2 },
              { id: 'grades', label: 'Upload Marks', icon: GraduationCap },
              { id: 'cloud', label: 'Assignments & Notes', icon: Cloud }
            ]
          },
          {
            title: 'Communication',
            items: [
              { id: 'announcements', label: 'Notice Board', icon: Megaphone },
              {
                id: 'messages',
                label: 'Messages',
                icon: MessageSquare,
                count: unreadMessagesCount > 0 ? unreadMessagesCount : undefined
              }
            ]
          }
        ]
      : [
          {
            title: 'Overview',
            items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }]
          },
          {
            title: 'Academics',
            items: [
              { id: 'grades', label: 'Grades & Exams', icon: GraduationCap },
              { id: 'attendance', label: 'Attendance', icon: CalendarCheck2 },
              {
                id: 'cloud',
                label: 'Assignments & Vault',
                icon: Cloud,
                count: pendingAssignmentsCount > 0 ? pendingAssignmentsCount : undefined
              }
            ]
          },
          {
            title: 'Campus & Services',
            items: [
              {
                id: 'fees',
                label: 'Fee Payments',
                icon: CreditCard,
                count: pendingFeesCount > 0 ? pendingFeesCount : undefined
              },
              { id: 'announcements', label: 'Notice Board', icon: Megaphone },
              {
                id: 'messages',
                label: 'Messages',
                icon: MessageSquare,
                count: unreadMessagesCount > 0 ? unreadMessagesCount : undefined
              }
            ]
          }
        ];

  return (
    <aside
      className={`bg-white border-r border-[#E8E3F4] flex flex-col justify-between shrink-0 h-[calc(100vh-56px)] sticky top-14 transition-[width] duration-200 ${
        collapsed ? 'w-[72px]' : 'w-60'
      } ${className}`}
    >
      <div className="p-3 space-y-5 overflow-y-auto no-scrollbar">
        {/* User Identity Row + Collapse Trigger */}
        <div
          className={`flex items-center ${
            collapsed ? 'justify-center flex-col gap-2' : 'justify-between gap-2'
          } pb-3 border-b border-[#EFEBF8]`}
        >
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar src={currentUser.avatar} name={currentUser.name} size="sm" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#1E1B2E] truncate">
                  {currentUser.name}
                </div>
                <div className="text-[11px] text-slate-500 truncate">{currentUser.roleTitle}</div>
              </div>
            </div>
          )}

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-2 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50 transition-colors shrink-0"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Grouped Navigation */}
        <nav aria-label="Primary navigation" className="space-y-5">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[11px] font-semibold text-slate-400">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={`w-full flex items-center ${
                      collapsed ? 'justify-center px-2' : 'justify-between px-2.5'
                    } py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-violet-50 text-violet-700 font-semibold'
                        : 'text-slate-600 hover:text-[#1E1B2E] hover:bg-violet-50/50 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-violet-700' : 'text-slate-400'
                        }`}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </div>

                    {!collapsed && item.count !== undefined && (
                      <span
                        className={`text-[11px] font-mono tabular-nums font-semibold ${
                          isActive ? 'text-violet-700' : 'text-slate-400'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Footer Action */}
      <div className="p-3 border-t border-[#EFEBF8]">
        <button
          type="button"
          onClick={logout}
          title={collapsed ? 'Sign Out' : undefined}
          className={`w-full py-2 ${
            collapsed ? 'px-2 justify-center' : 'px-3 justify-start'
          } rounded-lg text-slate-600 hover:text-violet-700 hover:bg-violet-50 font-medium text-xs flex items-center gap-2 transition-colors`}
        >
          <LogOut className="w-4 h-4 text-slate-400 shrink-0" />
          {!collapsed && <span className="whitespace-nowrap">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};
