import React, { useState } from 'react';
import { AlertTriangle, RefreshCw, WifiOff, X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { PushNotificationToast } from './components/PushNotificationToast';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { GradesExamView } from './components/GradesExamView';
import { AttendanceView } from './components/AttendanceView';
import { FeePaymentView } from './components/FeePaymentView';
import { CloudStorageView } from './components/CloudStorageView';
import { MessagingView } from './components/MessagingView';
import { AnnouncementsView } from './components/AnnouncementsView';
import { NotificationsModal } from './components/NotificationsModal';
import { ErrorBoundary } from './components/ErrorBoundary';

const AppContent: React.FC = () => {
  const {
    isAuthenticated,
    authReady,
    activeTab,
    connectionStatus,
    retryConnection,
    dataError,
    clearDataError
  } = useApp();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F5FC] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-violet-200 border-t-violet-700 animate-spin" />
          <p className="text-xs font-medium text-slate-500">Connecting to UniSphere...</p>
        </div>
      </div>
    );
  }

  // If user is not authenticated, show the Google Sign-In Portal
  if (!isAuthenticated) {
    return <LoginView />;
  }

  return (
    <div className="min-h-screen bg-[#F7F5FC] text-[#1E1B2E] flex flex-col antialiased overflow-x-hidden">
      {/* Real-time Push Alert Banner */}
      <PushNotificationToast />

      {/* Top Header */}
      <Header onOpenNotifications={() => setNotificationsOpen(true)} />

      {/* Main Layout Body */}
      <div className="flex-1 flex w-full max-w-[1440px] mx-auto">
        {/* Desktop Collapsible Sidebar */}
        <Sidebar
          className="hidden md:flex"
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        />

        {/* Dynamic Main View Area */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 md:pb-8">
          <div className="max-w-[1160px] mx-auto space-y-4">
            {connectionStatus === 'offline' && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2.5">
                  <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
                  <span>
                    <strong className="font-semibold">Firestore Offline:</strong> Unable to reach
                    Cloud Firestore. Real-time updates and writes will fail until connectivity is
                    restored.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void retryConnection()}
                  className="px-3 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {dataError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 text-xs flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="break-words">{dataError}</span>
                </div>
                <button
                  type="button"
                  onClick={clearDataError}
                  aria-label="Dismiss error"
                  className="p-1 rounded-lg text-rose-500 hover:text-rose-800 hover:bg-rose-100 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {activeTab === 'dashboard' && <DashboardView />}
            {activeTab === 'grades' && <GradesExamView />}
            {activeTab === 'attendance' && <AttendanceView />}
            {activeTab === 'fees' && <FeePaymentView />}
            {activeTab === 'cloud' && <CloudStorageView />}
            {activeTab === 'messages' && <MessagingView />}
            {activeTab === 'announcements' && <AnnouncementsView />}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation (4 primary + More sheet) */}
      <MobileNav />

      {/* Quick Notifications Drawer/Modal */}
      <NotificationsModal
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
