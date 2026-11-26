import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Upload,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Plus,
  X
} from 'lucide-react';
import { Avatar } from './Avatar';

export const StaffAttendanceUploadView: React.FC = () => {
  const {
    currentUser,
    dataLoading,
    subjects,
    createSubject,
    studentRoster,
    updateStudentStatus,
    markAllRoster,
    submitAttendanceSession,
    bulkUploadAttendance
  } = useApp();

  const [selectedSubject, setSelectedSubject] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [lecturePeriod, setLecturePeriod] = useState('Period 2 (09:30 AM - 10:30 AM)');
  const [rosterSearch, setRosterSearch] = useState('');
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [newSubCredits, setNewSubCredits] = useState(4);
  const [newSubSemester, setNewSubSemester] = useState(currentUser.semester || 1);
  const [creatingSubject, setCreatingSubject] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attendanceSavedToast, setAttendanceSavedToast] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (subjects.length > 0 && !subjects.some((s) => s.code === selectedSubject)) {
      setSelectedSubject(subjects[0].code);
    } else if (subjects.length === 0 && selectedSubject !== '') {
      setSelectedSubject('');
    }
  }, [subjects, selectedSubject]);

  const filteredRoster = studentRoster.filter(
    (s) =>
      s.name.toLowerCase().includes(rosterSearch.toLowerCase()) ||
      s.rollNo.toLowerCase().includes(rosterSearch.toLowerCase())
  );

  const presentCount = studentRoster.filter((s) => s.currentStatus === 'present').length;
  const absentCount = studentRoster.filter((s) => s.currentStatus === 'absent').length;
  const lateCount = studentRoster.filter((s) => s.currentStatus === 'late').length;

  const handleStatusUpdate = async (studentId: string, status: 'present' | 'absent' | 'late') => {
    setActionError(null);
    const res = await updateStudentStatus(studentId, status);
    if (!res.ok) {
      setActionError(res.error || 'Could not update student status.');
    }
  };

  const handleMarkAll = async (status: 'present' | 'absent') => {
    setActionError(null);
    const res = await markAllRoster(status);
    if (!res.ok) {
      setActionError(res.error || 'Could not update attendance roster.');
    }
  };

  const handleSaveAttendance = async () => {
    setActionError(null);
    setSaving(true);
    const res = await submitAttendanceSession(selectedSubject, sessionDate, lecturePeriod);
    setSaving(false);
    if (res.ok) {
      setAttendanceSavedToast(true);
      setTimeout(() => setAttendanceSavedToast(false), 3000);
    } else {
      setActionError(res.error || 'Failed to save attendance session.');
    }
  };

  const handleApplyCsv = async () => {
    if (!csvText.trim()) return;
    setActionError(null);
    const lines = csvText.split('\n');
    const records: { rollNo: string; status: 'present' | 'absent' | 'late' }[] = [];

    lines.forEach((line) => {
      const parts = line.split(',').map((p) => p.trim());
      if (parts.length >= 2) {
        const roll = parts[0];
        const statStr = parts[1].toLowerCase();
        let stat: 'present' | 'absent' | 'late' = 'present';
        if (statStr.includes('absent') || statStr === 'a') stat = 'absent';
        else if (statStr.includes('late') || statStr === 'l') stat = 'late';
        records.push({ rollNo: roll, status: stat });
      }
    });

    if (records.length > 0) {
      setSaving(true);
      const res = await bulkUploadAttendance(records);
      setSaving(false);
      if (res.ok) {
        setShowCsvModal(false);
        setCsvText('');
        setAttendanceSavedToast(true);
        setTimeout(() => setAttendanceSavedToast(false), 3000);
      } else {
        setActionError(res.error || 'Bulk CSV upload failed.');
      }
    }
  };

  const handleDownloadSampleCsv = () => {
    const rows =
      studentRoster.length > 0
        ? studentRoster.slice(0, 10).map((s) => `${s.rollNo},Present`).join('\n')
        : 'RollNumber,Present';
    const content = `RollNumber,Status\n${rows}`;
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'attendance_sample_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubCode.trim() || !newSubName.trim()) return;
    setActionError(null);
    setCreatingSubject(true);
    const res = await createSubject({
      code: newSubCode.trim().toUpperCase(),
      name: newSubName.trim(),
      credits: newSubCredits,
      semester: newSubSemester
    });
    setCreatingSubject(false);
    if (res.ok) {
      setSelectedSubject(newSubCode.trim().toUpperCase().replace(/\s+/g, ''));
      setShowSubjectModal(false);
      setNewSubCode('');
      setNewSubName('');
    } else {
      setActionError(res.error || 'Could not create subject.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tracking-tight">
            Faculty Attendance Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Department of {currentUser.department} · Updates sync directly to each student&apos;s
            attendance ledger in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCsvModal(true)}
            className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Bulk CSV Upload</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="px-4 py-2 rounded-xl bg-white border border-[#DFD8F2] hover:bg-violet-50 text-[#1E1B2E] font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-violet-700" />
            <span>Sample CSV</span>
          </button>
        </div>
      </div>

      {/* Session Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-[#E8E3F4]">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Subject Code
            </label>
            <button
              type="button"
              onClick={() => setShowSubjectModal(true)}
              className="text-[11px] font-semibold text-violet-700 hover:text-violet-900 inline-flex items-center gap-0.5"
            >
              <Plus className="w-3 h-3" />
              <span>Add Subject</span>
            </button>
          </div>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] text-xs sm:text-sm font-medium text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
          >
            {subjects.length === 0 ? (
              <option value="">No subjects added yet</option>
            ) : (
              subjects.map((sub) => (
                <option key={sub.id} value={sub.code}>
                  {sub.code} - {sub.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Date of Lecture
          </label>
          <input
            type="date"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] text-xs sm:text-sm font-medium text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Lecture Slot
          </label>
          <select
            value={lecturePeriod}
            onChange={(e) => setLecturePeriod(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] text-xs sm:text-sm font-medium text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
          >
            <option value="Period 1 (08:30 AM - 09:30 AM)">Period 1 (08:30 AM - 09:30 AM)</option>
            <option value="Period 2 (09:30 AM - 10:30 AM)">Period 2 (09:30 AM - 10:30 AM)</option>
            <option value="Period 3 (11:00 AM - 12:00 PM)">Period 3 (11:00 AM - 12:00 PM)</option>
            <option value="Period 4 (01:30 PM - 03:30 PM) Lab">
              Period 4 (01:30 PM - 03:30 PM) Lab
            </option>
          </select>
        </div>
      </div>

      {/* Attendance Roster Card */}
      <div className="bg-white rounded-2xl border border-[#E8E3F4] overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-[#EFEBF8] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Quick mark:</span>
            <button
              type="button"
              disabled={studentRoster.length === 0}
              onClick={() => void handleMarkAll('present')}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold text-xs transition-colors disabled:opacity-45"
            >
              All Present
            </button>
            <button
              type="button"
              disabled={studentRoster.length === 0}
              onClick={() => void handleMarkAll('absent')}
              className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-800 hover:bg-rose-100 font-semibold text-xs transition-colors disabled:opacity-45"
            >
              All Absent
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name or roll..."
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#DFD8F2] text-xs focus:outline-none focus:border-violet-600"
              />
            </div>

            <div className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
              <span className="text-emerald-700 font-semibold">{presentCount} Present</span> ·{' '}
              <span className="text-rose-600 font-semibold">{absentCount} Absent</span> ·{' '}
              <span className="text-amber-600 font-semibold">{lateCount} Late</span>
            </div>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8FE] border-b border-[#EFEBF8] text-xs font-semibold text-slate-500">
              <tr>
                <th className="py-3 px-5">Student</th>
                <th className="py-3 px-4">Roll No</th>
                <th className="py-3 px-4">Section</th>
                <th className="py-3 px-4 text-right">Attendance %</th>
                <th className="py-3 px-5 text-center">Session Mark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEBF8]">
              {filteredRoster.map((student) => (
                <tr key={student.id} className="hover:bg-[#FAF8FE] transition-colors">
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-3">
                      <Avatar src={student.avatar} name={student.name} size="sm" />
                      <span className="font-semibold text-[#1E1B2E] text-xs sm:text-sm">
                        {student.name}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-xs text-violet-700 tabular-nums">
                    {student.rollNo}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    Sem {student.semester} ({student.section})
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span
                      className={`text-xs font-mono tabular-nums font-semibold ${
                        student.attendanceRate >= 75 ? 'text-[#1E1B2E]' : 'text-rose-600'
                      }`}
                    >
                      {student.attendanceRate}%
                    </span>
                  </td>
                  <td className="py-3 px-5">
                      <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleStatusUpdate(student.id, 'present')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                          student.currentStatus === 'present'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#F7F5FC] text-slate-600 hover:bg-emerald-50'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Present</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleStatusUpdate(student.id, 'absent')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                          student.currentStatus === 'absent'
                            ? 'bg-rose-600 text-white'
                            : 'bg-[#F7F5FC] text-slate-600 hover:bg-rose-50'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Absent</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleStatusUpdate(student.id, 'late')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                          student.currentStatus === 'late'
                            ? 'bg-amber-500 text-white'
                            : 'bg-[#F7F5FC] text-slate-600 hover:bg-amber-50'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Late</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Roster */}
        <div className="md:hidden divide-y divide-[#EFEBF8]">
          {filteredRoster.map((student) => (
            <div key={student.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={student.avatar} name={student.name} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1E1B2E] truncate">
                      {student.name}
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      {student.rollNo} · {student.attendanceRate}% overall
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => void handleStatusUpdate(student.id, 'present')}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                    student.currentStatus === 'present'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#F7F5FC] text-slate-600'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Present</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusUpdate(student.id, 'absent')}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                    student.currentStatus === 'absent'
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#F7F5FC] text-slate-600'
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Absent</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusUpdate(student.id, 'late')}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                    student.currentStatus === 'late'
                      ? 'bg-amber-500 text-white'
                      : 'bg-[#F7F5FC] text-slate-600'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Late</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredRoster.length === 0 && (
          <div className="p-8 text-center text-xs text-slate-500">
            {dataLoading && studentRoster.length === 0
              ? 'Loading enrolled student roster from Cloud Firestore...'
              : studentRoster.length === 0
              ? 'No enrolled students found in the attendance roster yet.'
              : 'No students match your search query.'}
          </div>
        )}

        {/* Footer Submit Bar */}
        <div className="p-4 sm:p-5 border-t border-[#EFEBF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF8FE]/60">
          <span className="text-xs text-slate-500">
            {selectedSubject
              ? `Save and synchronize attendance for ${selectedSubject} on ${sessionDate}.`
              : 'Add a subject above before submitting session attendance.'}
          </span>

          <button
            type="button"
            onClick={() => void handleSaveAttendance()}
            disabled={saving || studentRoster.length === 0 || !selectedSubject}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors min-h-[44px] disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saving ? 'Syncing...' : 'Submit & Sync Session'}</span>
          </button>
        </div>

        {actionError && (
          <div className="mx-4 sm:mx-5 mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {attendanceSavedToast && (
          <div className="mx-4 sm:mx-5 mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Attendance records saved and synced to student dashboards.</span>
          </div>
        )}
      </div>

      {/* Bulk CSV Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-[#E8E3F4]">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h3 className="text-base font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
                <Upload className="w-4 h-4 text-violet-700" />
                <span>Bulk Attendance CSV Upload</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Paste rows formatted as{' '}
              <code className="bg-violet-50 px-1.5 py-0.5 rounded font-mono text-violet-800">
                RollNumber,Status
              </code>{' '}
              (Present, Absent, or Late):
            </p>

            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={'RollNumber,Present\nRollNumber,Absent'}
              className="w-full p-3 rounded-xl border border-[#DFD8F2] font-mono text-xs focus:outline-none focus:border-violet-600"
            />

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="text-xs font-semibold text-violet-700 hover:text-violet-900 flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Sample CSV</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCsvModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#DFD8F2] text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving || studentRoster.length === 0}
                  onClick={() => void handleApplyCsv()}
                  className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {saving ? 'Applying...' : 'Apply to Roster'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {showSubjectModal && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-[#E8E3F4]">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h3 className="text-base font-display font-semibold text-[#1E1B2E]">
                Add Course Subject
              </h3>
              <button
                type="button"
                onClick={() => setShowSubjectModal(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddSubject(e)} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Subject Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SUB101"
                    value={newSubCode}
                    onChange={(e) => setNewSubCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={newSubSemester}
                    onChange={(e) => setNewSubSemester(Number(e.target.value || 1))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="font-semibold text-slate-700 block mb-1">Subject Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter course title"
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Credits</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={newSubCredits}
                    onChange={(e) => setNewSubCredits(Number(e.target.value || 4))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#DFD8F2] text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingSubject}
                  className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold disabled:opacity-50"
                >
                  {creatingSubject ? 'Saving...' : 'Save Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
