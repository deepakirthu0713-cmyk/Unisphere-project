import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  CalendarCheck2,
  GraduationCap,
  Megaphone,
  CheckCircle2,
  Users,
  FileCheck,
  ChevronRight,
  UserPlus
} from 'lucide-react';

export const StaffDashboardView: React.FC = () => {
  const {
    currentUser,
    dataLoading,
    setActiveTab,
    studentRoster,
    subjects,
    attendanceSessions,
    assignments,
    gradeRecords,
    isBootstrapFaculty,
    authorizeFacultyEmail
  } = useApp();

  const [coFacultyEmail, setCoFacultyEmail] = useState('');
  const [authStatus, setAuthStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [authorizing, setAuthorizing] = useState(false);

  const totalStudents = studentRoster.length;
  const presentCount = studentRoster.filter((s) => s.currentStatus === 'present').length;
  const attendanceRate = totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;
  const totalSubmissions = assignments.reduce(
    (sum, a) => sum + Math.max(a.submittedCount || 0, a.submittedStudents?.length || 0),
    0
  );

  const handleAuthorizeFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coFacultyEmail.trim()) return;
    setAuthorizing(true);
    const res = await authorizeFacultyEmail(coFacultyEmail);
    setAuthStatus(res);
    setAuthorizing(false);
    if (res.ok) setCoFacultyEmail('');
  };

  return (
    <div className="space-y-6">
      {/* Simplified Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-500">
            Academic Management Console · {currentUser.department || 'Academic'}
          </p>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tracking-tight">
            Welcome back, {currentUser.name}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className="px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <CalendarCheck2 className="w-4 h-4" />
          <span>Mark Attendance</span>
        </button>
      </div>

      {/* 4-Column KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className="bg-white rounded-2xl border border-[#E8E3F4] hover:border-violet-300 p-4 sm:p-5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Enrolled Students</span>
            <Users className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums mt-2">
            {totalStudents}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {currentUser.department || 'Department'} · Live Roster
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className="bg-white rounded-2xl border border-[#E8E3F4] hover:border-violet-300 p-4 sm:p-5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Session Attendance</span>
            <CalendarCheck2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums mt-2">
            {attendanceRate}%
          </div>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {presentCount} present today
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cloud')}
          className="bg-white rounded-2xl border border-[#E8E3F4] hover:border-violet-300 p-4 sm:p-5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Submissions</span>
            <FileCheck className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums mt-2">
            {totalSubmissions}
          </div>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {assignments.length} active assignments
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('grades')}
          className="bg-white rounded-2xl border border-[#E8E3F4] hover:border-violet-300 p-4 sm:p-5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Published Marks</span>
            <GraduationCap className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums mt-2">
            {gradeRecords.length}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Manage student grades</p>
        </button>
      </div>

      {/* Quick Actions Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className="p-4 rounded-2xl bg-white border border-[#E8E3F4] hover:border-violet-400 text-left transition-colors group"
        >
          <CalendarCheck2 className="w-4 h-4 text-violet-700 mb-2" />
          <div className="text-xs font-semibold text-[#1E1B2E] group-hover:text-violet-700">
            Upload Attendance
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Mark or import CSV</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('grades')}
          className="p-4 rounded-2xl bg-white border border-[#E8E3F4] hover:border-violet-400 text-left transition-colors group"
        >
          <GraduationCap className="w-4 h-4 text-violet-700 mb-2" />
          <div className="text-xs font-semibold text-[#1E1B2E] group-hover:text-violet-700">
            Upload Student Marks
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Internal & final grades</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cloud')}
          className="p-4 rounded-2xl bg-white border border-[#E8E3F4] hover:border-violet-400 text-left transition-colors group"
        >
          <FileCheck className="w-4 h-4 text-violet-700 mb-2" />
          <div className="text-xs font-semibold text-[#1E1B2E] group-hover:text-violet-700">
            Assignments & Notes
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Create tasks & grade work</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('announcements')}
          className="p-4 rounded-2xl bg-white border border-[#E8E3F4] hover:border-violet-400 text-left transition-colors group"
        >
          <Megaphone className="w-4 h-4 text-violet-700 mb-2" />
          <div className="text-xs font-semibold text-[#1E1B2E] group-hover:text-violet-700">
            Publish Notice
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Campus circulars & alerts</p>
        </button>
      </div>

      {/* Lecture Schedule & Assignment Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E8E3F4] p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
            <h2 className="text-sm font-display font-semibold text-[#1E1B2E]">
              Subjects & Recent Sessions
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {subjects.length} subjects · {attendanceSessions.length} sessions
            </span>
          </div>

          <div className="divide-y divide-[#EFEBF8]">
            {attendanceSessions.length > 0 ? (
              attendanceSessions.slice(0, 4).map((sess, idx) => (
                <div key={sess.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#F3EFFB] text-violet-700 font-mono font-semibold text-xs flex items-center justify-center shrink-0">
                      S{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-[#1E1B2E] truncate">
                        {sess.subjectCode} · {sess.presentCount}/{sess.totalCount} Present
                      </h3>
                      <p className="text-[11px] text-slate-500 tabular-nums truncate">
                        {sess.date} · {sess.period}
                      </p>
                    </div>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>
              ))
            ) : subjects.length > 0 ? (
              subjects.slice(0, 4).map((sub) => (
                <div key={sub.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-2 h-8 rounded-lg bg-[#F3EFFB] text-violet-700 font-mono font-semibold text-[11px] flex items-center justify-center shrink-0">
                      {sub.code}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-[#1E1B2E] truncate">
                        {sub.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        Semester {sub.semester} · {sub.credits} credits
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('attendance')}
                    className="px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold transition-colors shrink-0"
                  >
                    Mark
                  </button>
                </div>
              ))
            ) : (
              <div className="py-6 text-center space-y-2">
                <p className="text-xs text-slate-500">
                  {dataLoading
                    ? 'Loading subjects and attendance sessions from Cloud Firestore...'
                    : 'No subjects or attendance sessions recorded yet.'}
                </p>
                {!dataLoading && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('attendance')}
                    className="px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold transition-colors"
                  >
                    Add Subject & Mark Attendance
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8E3F4] p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
            <h2 className="text-sm font-display font-semibold text-[#1E1B2E]">
              Assignment Submissions
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('cloud')}
              className="text-xs font-semibold text-violet-700 hover:text-violet-900 flex items-center gap-1"
            >
              <span>Manage All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#EFEBF8]">
            {assignments.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                No assignments created yet.
              </p>
            ) : (
              assignments.slice(0, 4).map((asg) => {
                const cohort = asg.totalStudents > 0 ? asg.totalStudents : totalStudents;
                const subCount = Math.max(
                  asg.submittedCount || 0,
                  asg.submittedStudents?.length || 0
                );
                const percent =
                  cohort > 0 ? Math.min(100, Math.round((subCount / cohort) * 100)) : 0;
                return (
                  <button
                    key={asg.id}
                    type="button"
                    onClick={() => setActiveTab('cloud')}
                    className="w-full py-3 text-left hover:bg-[#FAF8FE] transition-colors block space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-semibold text-[#1E1B2E] truncate">{asg.title}</span>
                      <span className="font-mono tabular-nums text-violet-700 font-semibold shrink-0">
                        {cohort > 0 ? `${subCount}/${cohort}` : `${subCount}`}
                      </span>
                    </div>
                    <div className="w-full bg-[#EFEBF8] rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full bg-violet-600 rounded-full"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                      <span>
                        {asg.subjectCode} · Due {asg.dueDate}
                      </span>
                      <span>{percent}%</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bootstrap Faculty Co-Faculty Authorization Card */}
      {isBootstrapFaculty && (
        <div className="bg-white rounded-2xl border border-[#E8E3F4] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-violet-700 shrink-0" />
            <h2 className="text-sm font-display font-semibold text-[#1E1B2E]">
              Authorize Additional Faculty Account
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Grant Faculty Login access to a colleague&apos;s Google email address. Unlisted emails
            can only access Student Login.
          </p>
          <form onSubmit={handleAuthorizeFaculty} className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              value={coFacultyEmail}
              onChange={(e) => setCoFacultyEmail(e.target.value)}
              placeholder="colleague@gmail.com"
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#DFD8F2] text-xs sm:text-sm focus:outline-none focus:border-violet-600"
            />
            <button
              type="submit"
              disabled={authorizing}
              className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {authorizing ? 'Authorizing...' : 'Authorize Email'}
            </button>
          </form>
          {authStatus && (
            <p
              className={`text-xs font-medium ${
                authStatus.ok ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {authStatus.message}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
