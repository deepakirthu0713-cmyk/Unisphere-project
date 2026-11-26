import React from 'react';
import { useApp } from '../context/AppContext';
import {
  GraduationCap,
  CalendarCheck2,
  CreditCard,
  Clock,
  ChevronRight,
  Calendar,
  Bell
} from 'lucide-react';
import { StaffDashboardView } from './StaffDashboardView';

export const DashboardView: React.FC = () => {
  const {
    currentUser,
    dataLoading,
    setActiveTab,
    semesterResults,
    examSchedules,
    attendanceSubjects,
    feeItems,
    assignments,
    announcements
  } = useApp();

  if (currentUser.role === 'faculty') {
    return <StaffDashboardView />;
  }

  const currentResult = semesterResults[0];
  const pendingFees = feeItems.filter((f) => f.status === 'pending');
  const totalPendingAmount = pendingFees.reduce((sum, f) => sum + f.amount, 0);
  const pendingAssignments = assignments.filter((a) => a.status === 'pending');
  const nextExam = examSchedules[0];

  const totalClasses = attendanceSubjects.reduce((s, a) => s + a.totalClasses, 0);
  const attendedClasses = attendanceSubjects.reduce((s, a) => s + a.attendedClasses, 0);
  const overallAttendance =
    totalClasses > 0 ? ((attendedClasses / totalClasses) * 100).toFixed(1) : '0.0';
  const attendanceEligible = Number(overallAttendance) >= 75;

  return (
    <div className="space-y-6">
      {/* Simplified Welcome Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-xs text-slate-500">
            Semester {currentUser.semester || 1} · {currentUser.department || 'Academic'} ·{' '}
            <span className="font-mono text-violet-700 font-medium">
              {currentUser.regNumber || 'Not assigned'}
            </span>
          </p>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tracking-tight truncate">
            Welcome back, {currentUser.name}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('grades')}
          className="px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <GraduationCap className="w-4 h-4" />
          <span>Grades & Exam Schedule</span>
        </button>
      </div>

      {/* Primary KPI Grid: GPA, Attendance, Fees, Upcoming Exam */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('grades')}
          className="bg-white rounded-2xl border border-[#E8E3F4] hover:border-violet-300 p-4 sm:p-5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Cumulative GPA</span>
            <GraduationCap className="w-4 h-4 text-violet-600 shrink-0" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums">
              {currentResult ? currentResult.cgpa.toFixed(2) : '—'}
            </span>
            {currentResult && (
              <span className="text-xs font-medium text-emerald-700">
                SGPA {currentResult.sgpa.toFixed(2)}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {currentResult
              ? `${currentResult.earnedCredits} credits earned`
              : dataLoading
              ? 'Loading grades...'
              : 'No grades published yet'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className="bg-white rounded-2xl border border-[#E8E3F4] hover:border-violet-300 p-4 sm:p-5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Attendance</span>
            <CalendarCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums">
              {overallAttendance}%
            </span>
            <span
              className={`text-xs font-medium ${
                attendanceEligible ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {attendanceEligible ? 'Eligible' : 'Low'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {totalClasses > 0
              ? `${attendedClasses} of ${totalClasses} classes`
              : dataLoading
              ? 'Loading attendance...'
              : 'No sessions recorded'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('fees')}
          className="bg-white rounded-2xl border border-[#E8E3F4] hover:border-violet-300 p-4 sm:p-5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Pending Fees</span>
            <CreditCard className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums">
              {pendingFees.length > 0 ? `₹${totalPendingAmount.toLocaleString()}` : '₹0'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {pendingFees.length} pending · {pendingAssignments.length} assignments
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('grades')}
          className="bg-white rounded-2xl border border-[#E8E3F4] hover:border-violet-300 p-4 sm:p-5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Next Exam</span>
            <Clock className="w-4 h-4 text-violet-600 shrink-0" />
          </div>
          <div className="mt-2.5">
            <div className="text-base sm:text-lg font-display font-bold text-[#1E1B2E] truncate">
              {nextExam ? nextExam.subjectCode : 'No Exams'}
            </div>
            <div className="text-xs text-slate-500 tabular-nums truncate">
              {nextExam ? nextExam.date : dataLoading ? 'Loading schedule...' : 'Schedule pending'}
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            {nextExam ? `Desk ${nextExam.seatNumber}` : 'No upcoming exams'}
          </p>
        </button>
      </div>

      {/* Main 2-Column Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Cols: Next Examination & Key Attendance */}
        <div className="lg:col-span-2 space-y-5">
          {nextExam && (
            <div className="bg-white rounded-2xl border border-[#E8E3F4] p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
                <h2 className="text-sm font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-violet-600" />
                  <span>Next Scheduled Examination</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('grades')}
                  className="text-xs font-semibold text-violet-700 hover:text-violet-900 flex items-center gap-1"
                >
                  <span>Full Timetable</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">
                    <span className="font-mono font-semibold text-violet-700">
                      {nextExam.subjectCode}
                    </span>{' '}
                    · {nextExam.type}
                  </div>
                  <h3 className="text-base font-display font-semibold text-[#1E1B2E]">
                    {nextExam.subjectName}
                  </h3>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {nextExam.date} ({nextExam.time}) · {nextExam.hall} · Seat{' '}
                    {nextExam.seatNumber}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('grades')}
                  className="px-3.5 py-2 rounded-xl border border-[#DFD8F2] hover:border-violet-400 hover:bg-violet-50/50 text-[#1E1B2E] font-semibold text-xs shrink-0 transition-colors self-start sm:self-auto"
                >
                  Hall Ticket
                </button>
              </div>
            </div>
          )}

          {/* Concise Attendance Overview (Live Firestore) */}
          <div className="bg-white rounded-2xl border border-[#E8E3F4] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h2 className="text-sm font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-violet-600" />
                <span>Subject Attendance</span>
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('attendance')}
                className="text-xs font-semibold text-violet-700 hover:text-violet-900 flex items-center gap-1"
              >
                <span>Details</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {attendanceSubjects.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                {dataLoading
                  ? 'Syncing subject attendance from Cloud Firestore...'
                  : 'No subject attendance records synced yet.'}
              </p>
            ) : (
              <div className="space-y-3.5">
                {attendanceSubjects.slice(0, 4).map((sub) => (
                  <div key={sub.code} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#1E1B2E] truncate">
                        {sub.name}{' '}
                        <span className="text-slate-400 font-mono">({sub.code})</span>
                      </span>
                      <span
                        className={`font-mono tabular-nums font-semibold shrink-0 ${
                          sub.percentage >= 75 ? 'text-[#1E1B2E]' : 'text-rose-600'
                        }`}
                      >
                        {sub.percentage}%
                      </span>
                    </div>
                    <div className="w-full bg-[#EFEBF8] rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          sub.percentage >= 80
                            ? 'bg-violet-600'
                            : sub.percentage >= 75
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.min(100, sub.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Action Required & Notices */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E8E3F4] p-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h2 className="text-sm font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
                <Clock className="w-4 h-4 text-violet-600" />
                <span>Action Required</span>
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {pendingAssignments.length + pendingFees.length} pending
              </span>
            </div>

            <div className="divide-y divide-[#EFEBF8]">
              {pendingFees.slice(0, 1).map((fee) => (
                <div key={fee.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] text-rose-600 font-medium tabular-nums">
                      Fee Due · {fee.dueDate}
                    </div>
                    <h4 className="text-xs font-semibold text-[#1E1B2E] mt-0.5 truncate">
                      {fee.title}
                    </h4>
                    <p className="text-xs text-slate-500 tabular-nums">
                      ₹{fee.amount.toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('fees')}
                    className="px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs shrink-0 transition-colors"
                  >
                    Pay
                  </button>
                </div>
              ))}

              {pendingAssignments.slice(0, 2).map((asg) => (
                <div key={asg.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {asg.subjectCode} · Due {asg.dueDate}
                    </div>
                    <h4 className="text-xs font-semibold text-[#1E1B2E] mt-0.5 truncate">
                      {asg.title}
                    </h4>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {asg.totalMarks} Marks
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('cloud')}
                    className="px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-800 font-semibold text-xs shrink-0 transition-colors"
                  >
                    Submit
                  </button>
                </div>
              ))}

              {pendingFees.length === 0 && pendingAssignments.length === 0 && (
                <p className="py-5 text-center text-xs text-slate-500">
                  All fees and assignments are up to date.
                </p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E3F4] p-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h2 className="text-sm font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
                <Bell className="w-4 h-4 text-violet-600" />
                <span>Recent Notices</span>
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('announcements')}
                className="text-xs font-semibold text-violet-700 hover:text-violet-900"
              >
                View All
              </button>
            </div>

            <div className="divide-y divide-[#EFEBF8]">
              {announcements.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">No announcements posted yet.</p>
              ) : (
                announcements.slice(0, 3).map((ann) => (
                  <button
                    key={ann.id}
                    type="button"
                    onClick={() => setActiveTab('announcements')}
                    className="w-full py-3 text-left hover:bg-[#FAF8FE] transition-colors block"
                  >
                    <div className="text-[11px] text-slate-400">
                      <span className="text-violet-700 font-medium">{ann.category}</span> ·{' '}
                      {ann.publishedDate}
                    </div>
                    <h4 className="text-xs font-semibold text-[#1E1B2E] mt-0.5 line-clamp-1">
                      {ann.title}
                    </h4>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
