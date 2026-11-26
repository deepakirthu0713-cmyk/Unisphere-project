import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { AlertTriangle, CheckCircle2, Send, FileText, X } from 'lucide-react';
import { StaffAttendanceUploadView } from './StaffAttendanceUploadView';

export const AttendanceView: React.FC = () => {
  const { currentUser, dataLoading, attendanceSubjects } = useApp();

  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveSubject, setLeaveSubject] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveDates, setLeaveDates] = useState('');
  const [leaveSuccess, setLeaveSuccess] = useState(false);

  if (currentUser.role === 'faculty') {
    return <StaffAttendanceUploadView />;
  }

  const attendanceList = attendanceSubjects;
  const totalHeld = attendanceList.reduce((acc, curr) => acc + curr.totalClasses, 0);
  const totalAttended = attendanceList.reduce((acc, curr) => acc + curr.attendedClasses, 0);
  const aggregatePercentage =
    totalHeld > 0 ? Number(((totalAttended / totalHeld) * 100).toFixed(1)) : 0;
  const criticalSubjects = attendanceList.filter((s) => s.percentage < 75);

  const handleApplyLeave = (e: React.FormEvent) => {
    e.preventDefault();
    setLeaveSuccess(true);
    setTimeout(() => {
      setLeaveSuccess(false);
      setShowLeaveModal(false);
      setLeaveReason('');
      setLeaveDates('');
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tracking-tight">
            Attendance & Eligibility
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Live faculty-synced attendance logs · Minimum 75.0% required for semester examinations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setLeaveSubject(attendanceList[0]?.code || '');
            setShowLeaveModal(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <FileText className="w-4 h-4" />
          <span>Apply for Leave</span>
        </button>
      </div>

      {/* Aggregate Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-violet-900 text-white space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-violet-200">Aggregate Attendance</span>
            <span className="text-xs font-semibold text-emerald-300">
              {aggregatePercentage >= 75 ? 'Exam Eligible' : 'At Risk'}
            </span>
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="text-3xl font-display font-bold tabular-nums">
              {aggregatePercentage}%
            </span>
            <span className="text-xs text-violet-200 tabular-nums">
              {totalAttended} / {totalHeld} classes
            </span>
          </div>

          <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                aggregatePercentage >= 75 ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
              style={{ width: `${Math.min(100, aggregatePercentage)}%` }}
            />
          </div>

          <p className="text-[11px] text-violet-200">75.0% minimum required across courses</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E8E3F4] flex flex-col justify-between gap-4">
          <div>
            <span className="text-xs font-medium text-slate-500">Classes Attended</span>
            <div className="text-3xl font-display font-bold text-[#1E1B2E] tabular-nums mt-1.5">
              {totalAttended}{' '}
              <span className="text-sm font-normal text-slate-400">/ {totalHeld}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {totalHeld - totalAttended} lectures missed this semester
            </p>
          </div>
          <div className="pt-3 border-t border-[#EFEBF8] flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Synced with Faculty Register</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E8E3F4] flex flex-col justify-between gap-4">
          <div>
            <span className="text-xs font-medium text-slate-500">Subjects Below 75%</span>
            <div className="text-3xl font-display font-bold text-rose-600 tabular-nums mt-1.5">
              {criticalSubjects.length}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {criticalSubjects.length > 0
                ? `${criticalSubjects[0].name} requires attention.`
                : 'All courses are within safe thresholds.'}
            </p>
          </div>
          <div className="pt-3 border-t border-[#EFEBF8]">
            {criticalSubjects.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-rose-700 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Regularization recommended
              </span>
            ) : (
              <span className="text-xs text-emerald-700 font-medium">100% Eligible</span>
            )}
          </div>
        </div>
      </div>

      {/* Critical Alert Strip */}
      {criticalSubjects.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-950">
          <div className="flex items-start sm:items-center gap-3">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <div className="font-semibold">
                Low Attendance in {criticalSubjects[0].code} · {criticalSubjects[0].name} (
                {criticalSubjects[0].percentage}%)
              </div>
              <p className="text-rose-800 mt-0.5">
                Attend consecutive upcoming sessions or submit an approved medical/duty leave request.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setLeaveSubject(criticalSubjects[0].code);
              setShowLeaveModal(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold shrink-0 self-start sm:self-auto transition-colors"
          >
            Apply Regularization
          </button>
        </div>
      )}

      {/* Subject-Wise Breakdown */}
      <div className="space-y-4">
        <h2 className="text-base font-display font-semibold text-[#1E1B2E]">
          Subject-Wise Attendance
        </h2>

        {attendanceList.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white border border-[#E8E3F4] text-center text-xs text-slate-500">
            {dataLoading
              ? 'Syncing attendance records from Cloud Firestore...'
              : 'No attendance records recorded for your account yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {attendanceList.map((item) => {
              const neededFor75 = Math.max(
                0,
                Math.ceil((0.75 * item.totalClasses - item.attendedClasses) / 0.25)
              );
              const safeToMiss = Math.max(
                0,
                Math.floor((item.attendedClasses - 0.75 * item.totalClasses) / 0.75)
              );
              const absentCount = item.totalClasses - item.attendedClasses;

              return (
                <div
                  key={item.code}
                  className={`p-5 rounded-2xl bg-white border space-y-3.5 ${
                    item.percentage < 75 ? 'border-rose-300' : 'border-[#E8E3F4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">
                        <span className="font-mono font-semibold text-violet-700">
                          {item.code}
                        </span>{' '}
                        · {item.faculty}
                      </div>
                      <h3 className="text-sm sm:text-base font-display font-semibold text-[#1E1B2E] mt-1">
                        {item.name}
                      </h3>
                    </div>
                    <span
                      className={`text-base font-mono tabular-nums font-bold shrink-0 ${
                        item.percentage >= 75 ? 'text-[#1E1B2E]' : 'text-rose-600'
                      }`}
                    >
                      {item.percentage}%
                    </span>
                  </div>

                  <div className="w-full bg-[#EFEBF8] rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.percentage >= 80
                          ? 'bg-violet-600'
                          : item.percentage >= 75
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.min(100, item.percentage)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                    <span className="tabular-nums">
                      Attended <strong className="text-[#1E1B2E]">{item.attendedClasses}</strong> /{' '}
                      {item.totalClasses}
                    </span>
                    <span className="tabular-nums text-slate-500">
                      Absent: <strong className="text-rose-600">{absentCount}</strong>
                    </span>
                  </div>

                  <div className="text-xs pt-2.5 border-t border-[#EFEBF8] flex items-center justify-between gap-2">
                    {item.percentage < 75 ? (
                      <span className="text-rose-600 font-medium flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Attend next {neededFor75} classes to reach 75%</span>
                      </span>
                    ) : (
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Can safely miss up to {safeToMiss} classes</span>
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 shrink-0">{item.lastUpdated}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Leave Request Modal */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#E8E3F4] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h3 className="text-base font-display font-semibold text-[#1E1B2E]">
                Attendance Regularization Request
              </h3>
              <button
                type="button"
                onClick={() => setShowLeaveModal(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {leaveSuccess ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="text-base font-display font-semibold text-[#1E1B2E]">
                  Leave Request Submitted
                </h4>
                <p className="text-xs text-slate-500">
                  Forwarded to Head of Department for review.
                </p>
              </div>
            ) : (
              <form onSubmit={handleApplyLeave} className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Select Subject
                  </label>
                  <select
                    value={leaveSubject}
                    onChange={(e) => setLeaveSubject(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#DFD8F2] bg-white text-[#1E1B2E] font-medium focus:outline-none focus:border-violet-600"
                  >
                    {attendanceList.length === 0 ? (
                      <option value="">No subjects recorded yet</option>
                    ) : (
                      attendanceList.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.code} - {s.name} ({s.percentage}%)
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Dates of Absence
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sep 08, 2026 - Sep 09, 2026"
                    value={leaveDates}
                    onChange={(e) => setLeaveDates(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#DFD8F2] bg-white text-[#1E1B2E] focus:outline-none focus:border-violet-600"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Reason / Category
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Describe reason (medical leave, hackathon duty, sports)..."
                    value={leaveReason}
                    onChange={(e) => setLeaveReason(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#DFD8F2] bg-white text-[#1E1B2E] focus:outline-none focus:border-violet-600"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowLeaveModal(false)}
                    className="px-4 py-2 rounded-xl border border-[#DFD8F2] text-slate-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!leaveSubject}
                    className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Request</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
