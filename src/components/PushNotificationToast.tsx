import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  AlertTriangle,
  Calendar,
  CreditCard,
  X,
  ChevronRight
} from 'lucide-react';

export const PushNotificationToast: React.FC = () => {
  const { activeToast, dismissToast, setActiveTab } = useApp();

  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => {
      dismissToast();
    }, 6000);
    return () => clearTimeout(timer);
  }, [activeToast, dismissToast]);

  if (!activeToast) return null;

  const getIcon = () => {
    switch (activeToast.type) {
      case 'schedule_change':
        return <Calendar className="w-4 h-4 text-violet-700" />;
      case 'fee_alert':
        return <CreditCard className="w-4 h-4 text-emerald-600" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-violet-700" />;
    }
  };

  const handleClick = () => {
    if (activeToast.type === 'fee_alert') {
      setActiveTab('fees');
    } else if (activeToast.type === 'schedule_change') {
      setActiveTab('grades');
    } else {
      setActiveTab('announcements');
    }
    dismissToast();
  };

  return (
    <aside
      aria-label="Notification alert"
      className="fixed top-16 right-4 sm:right-6 z-50 max-w-sm w-[calc(100vw-32px)] sm:w-96 pointer-events-auto"
    >
      <div className="bg-white text-[#1E1B2E] p-4 rounded-xl shadow-lg border border-violet-200 flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center shrink-0">
          {getIcon()}
        </div>

        <div className="flex-1 min-w-0 cursor-pointer" onClick={handleClick}>
          <div className="text-[11px] font-medium text-slate-500">
            Alert · {activeToast.timestamp}
          </div>
          <h3 className="text-sm font-display font-semibold text-[#1E1B2E] mt-0.5 truncate">
            {activeToast.title}
          </h3>
          <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
            {activeToast.message}
          </p>
          <div className="flex items-center gap-1 text-xs text-violet-700 font-semibold mt-2">
            <span>View details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            dismissToast();
          }}
          className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-violet-50 transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
