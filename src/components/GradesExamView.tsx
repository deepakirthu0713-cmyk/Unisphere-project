import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  FileCheck,
  Printer,
  CheckCircle2,
  X,
  QrCode,
  Save,
  Plus,
  Trash2
} from 'lucide-react';
import { Avatar } from './Avatar';
import { computeGradeInfo } from '../services/firestoreSeed';
import { ExamScheduleItem } from '../types';

export const GradesExamView: React.FC = () => {
  const {
    currentUser,
    dataLoading,
    subjects,
    semesterResults,
    examSchedules,
    createExamSchedule,
    deleteExamSchedule,
    gradeRecords,
    studentRoster,
    upsertGradeRecord
  } = useApp();

  const [selectedSemester, setSelectedSemester] = useState<number>(currentUser.semester || 1);
  const [showHallTicketModal, setShowHallTicketModal] = useState<boolean>(false);

  // Faculty Marks Console state
  const studentOptions = useMemo(() => {
    const map = new Map<string, { uid: string; name: string; rollNo: string }>();
    for (const r of studentRoster) {
      map.set(r.studentUid, { uid: r.studentUid, name: r.name, rollNo: r.rollNo });
    }
    for (const g of gradeRecords) {
      if (!map.has(g.studentUid)) {
        map.set(g.studentUid, { uid: g.studentUid, name: g.studentName, rollNo: g.rollNo });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.rollNo.localeCompare(b.rollNo));
  }, [studentRoster, gradeRecords]);

  const [selectedStudentUid, setSelectedStudentUid] = useState<string>('');
  const [draftMarks, setDraftMarks] = useState<
    Record<string, { internal: number; external: number }>
  >({});
  const [savingRowId, setSavingRowId] = useState<string | null>(null);
  const [gradeActionError, setGradeActionError] = useState<string | null>(null);
  const [showAddSubjectModal, setShowAddSubjectModal] = useState<boolean>(false);
  const [addingSubject, setAddingSubject] = useState<boolean>(false);
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [newSubCredits, setNewSubCredits] = useState(4);
  const [newSubInternal, setNewSubInternal] = useState(35);
  const [newSubExternal, setNewSubExternal] = useState(50);

  // Faculty Exam Schedule Modal state
  const [showExamModal, setShowExamModal] = useState<boolean>(false);
  const [creatingExam, setCreatingExam] = useState<boolean>(false);
  const [examSubCode, setExamSubCode] = useState('');
  const [examSubName, setExamSubName] = useState('');
  const [examDate, setExamDate] = useState(new Date().toISOString().split('T')[0]);
  const [examTime, setExamTime] = useState('09:30 AM - 12:30 PM');
  const [examDuration, setExamDuration] = useState('3 Hours');
  const [examHall, setExamHall] = useState('');
  const [examSeat, setExamSeat] = useState('');
  const [examType, setExamType] = useState<ExamScheduleItem['type']>('End-Semester');

  useEffect(() => {
    if (studentOptions.length > 0 && !studentOptions.some((s) => s.uid === selectedStudentUid)) {
      setSelectedStudentUid(studentOptions[0].uid);
    }
  }, [studentOptions, selectedStudentUid]);

  const studentSemesterTabs = useMemo(
    () => semesterResults.map((r) => r.semester),
    [semesterResults]
  );

  useEffect(() => {
    if (currentUser.role === 'student' && studentSemesterTabs.length > 0) {
      if (!studentSemesterTabs.includes(selectedSemester)) {
        setSelectedSemester(studentSemesterTabs[0]);
      }
    }
  }, [currentUser.role, studentSemesterTabs, selectedSemester]);

  const activeResult =
    semesterResults.find((r) => r.semester === selectedSemester) || semesterResults[0];

  const handlePrint = () => {
    window.print();
  };

  // Faculty Marks Upload & Grade Management View
  if (currentUser.role === 'faculty') {
    const selectedStudent = studentOptions.find((s) => s.uid === selectedStudentUid);
    const filteredGrades = gradeRecords
      .filter((g) => g.studentUid === selectedStudentUid && g.semester === selectedSemester)
      .sort((a, b) => a.subjectCode.localeCompare(b.subjectCode));

    const handleSaveGradeRow = async (
      recId: string,
      subjectCode: string,
      subjectName: string,
      credits: number,
      fallbackInternal: number,
      fallbackExternal: number
    ) => {
      if (!selectedStudent) return;
      setGradeActionError(null);
      const draft = draftMarks[recId];
      const internalMarks = draft ? draft.internal : fallbackInternal;
      const externalMarks = draft ? draft.external : fallbackExternal;
      setSavingRowId(recId);
      const res = await upsertGradeRecord({
        studentUid: selectedStudent.uid,
        studentName: selectedStudent.name,
        rollNo: selectedStudent.rollNo,
        semester: selectedSemester,
        subjectCode,
        subjectName,
        credits,
        internalMarks,
        externalMarks
      });
      setSavingRowId(null);
      if (!res.ok) {
        setGradeActionError(res.error || 'Failed to save marks.');
      }
    };

    const handleAddSubjectMarks = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedStudent || !newSubCode.trim() || !newSubName.trim()) return;
      setGradeActionError(null);
      setAddingSubject(true);
      const res = await upsertGradeRecord({
        studentUid: selectedStudent.uid,
        studentName: selectedStudent.name,
        rollNo: selectedStudent.rollNo,
        semester: selectedSemester,
        subjectCode: newSubCode.trim().toUpperCase(),
        subjectName: newSubName.trim(),
        credits: newSubCredits,
        internalMarks: newSubInternal,
        externalMarks: newSubExternal
      });
      setAddingSubject(false);
      if (res.ok) {
        setShowAddSubjectModal(false);
        setNewSubCode('');
        setNewSubName('');
      } else {
        setGradeActionError(res.error || 'Failed to publish subject marks.');
      }
    };

    const handleCreateExam = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!examSubCode.trim() || !examSubName.trim() || !examHall.trim()) return;
      setGradeActionError(null);
      setCreatingExam(true);
      const res = await createExamSchedule({
        subjectCode: examSubCode.trim().toUpperCase(),
        subjectName: examSubName.trim(),
        date: examDate,
        time: examTime.trim() || '09:30 AM - 12:30 PM',
        duration: examDuration.trim() || '3 Hours',
        hall: examHall.trim(),
        seatNumber: examSeat.trim() || 'TBA',
        type: examType
      });
      setCreatingExam(false);
      if (res.ok) {
        setShowExamModal(false);
        setExamSubCode('');
        setExamSubName('');
        setExamHall('');
        setExamSeat('');
      } else {
        setGradeActionError(res.error || 'Failed to publish exam schedule.');
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tracking-tight">
              Faculty Marks & Grade Upload
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Update internal and external marks. Changes sync immediately to the student&apos;s
              grade sheet and GPA.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddSubjectModal(true)}
            disabled={!selectedStudent}
            className="px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Add Subject Marks</span>
          </button>
        </div>

        {/* Student & Semester Picker */}
        <div className="bg-white rounded-2xl border border-[#E8E3F4] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select Student
            </label>
            <select
              value={selectedStudentUid}
              onChange={(e) => setSelectedStudentUid(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD8F2] text-xs sm:text-sm font-medium text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
            >
              {studentOptions.length === 0 ? (
                <option value="">No enrolled student records yet</option>
              ) : (
                studentOptions.map((st) => (
                  <option key={st.uid} value={st.uid}>
                    {st.rollNo} — {st.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="sm:w-44 shrink-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Semester
            </label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD8F2] text-xs sm:text-sm font-medium text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Editable Grade Table */}
        <div className="bg-white rounded-2xl border border-[#E8E3F4] overflow-hidden">
          {gradeActionError && (
            <div className="m-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {gradeActionError}
            </div>
          )}
          {filteredGrades.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[#1E1B2E]">
                {dataLoading && gradeRecords.length === 0
                  ? 'Loading student grade records from Cloud Firestore...'
                  : `No marks entered for Semester ${selectedSemester} for this student yet.`}
              </p>
              <p className="text-xs text-slate-500">
                Click &quot;Add Subject Marks&quot; above to publish marks directly to their grade
                card.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#FAF8FE] border-b border-[#EFEBF8] text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Subject</th>
                      <th className="px-4 py-3 text-right">Internal (0-40)</th>
                      <th className="px-4 py-3 text-right">External (0-60)</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-center">Grade</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBF8]">
                    {filteredGrades.map((rec) => {
                      const draft = draftMarks[rec.id];
                      const internal = draft ? draft.internal : rec.internalMarks;
                      const external = draft ? draft.external : rec.externalMarks;
                      const total = internal + external;
                      const preview = computeGradeInfo(total);

                      return (
                        <tr key={rec.id} className="hover:bg-[#FAF8FE] transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="font-semibold text-[#1E1B2E]">{rec.subjectName}</div>
                            <div className="text-xs font-mono text-slate-400">
                              {rec.subjectCode} · {rec.credits} credits
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <input
                              type="number"
                              min={0}
                              max={40}
                              value={internal}
                              onChange={(e) =>
                                setDraftMarks((prev) => ({
                                  ...prev,
                                  [rec.id]: {
                                    internal: Math.max(0, Math.min(40, Number(e.target.value || 0))),
                                    external
                                  }
                                }))
                              }
                              className="w-20 px-2.5 py-1.5 rounded-lg border border-[#DFD8F2] text-right font-mono tabular-nums text-xs focus:outline-none focus:border-violet-600"
                            />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <input
                              type="number"
                              min={0}
                              max={60}
                              value={external}
                              onChange={(e) =>
                                setDraftMarks((prev) => ({
                                  ...prev,
                                  [rec.id]: {
                                    internal,
                                    external: Math.max(0, Math.min(60, Number(e.target.value || 0)))
                                  }
                                }))
                              }
                              className="w-20 px-2.5 py-1.5 rounded-lg border border-[#DFD8F2] text-right font-mono tabular-nums text-xs focus:outline-none focus:border-violet-600"
                            />
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold text-[#1E1B2E]">
                            {total}
                          </td>
                          <td className="px-4 py-3.5 text-center font-mono font-bold text-violet-700">
                            {preview.grade}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              disabled={savingRowId === rec.id}
                              onClick={() =>
                                handleSaveGradeRow(
                                  rec.id,
                                  rec.subjectCode,
                                  rec.subjectName,
                                  rec.credits,
                                  rec.internalMarks,
                                  rec.externalMarks
                                )
                              }
                              className="px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>{savingRowId === rec.id ? 'Saving...' : 'Save'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Editable Cards */}
              <div className="md:hidden divide-y divide-[#EFEBF8]">
                {filteredGrades.map((rec) => {
                  const draft = draftMarks[rec.id];
                  const internal = draft ? draft.internal : rec.internalMarks;
                  const external = draft ? draft.external : rec.externalMarks;
                  const total = internal + external;
                  const preview = computeGradeInfo(total);

                  return (
                    <div key={rec.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-mono text-slate-400">
                            {rec.subjectCode} · {rec.credits} credits
                          </div>
                          <h3 className="text-sm font-semibold text-[#1E1B2E] mt-0.5">
                            {rec.subjectName}
                          </h3>
                        </div>
                        <span className="text-sm font-mono font-bold text-violet-700">
                          {preview.grade} ({total})
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="text-[11px] text-slate-500 block mb-1">
                            Internal (0-40)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={40}
                            value={internal}
                            onChange={(e) =>
                              setDraftMarks((prev) => ({
                                ...prev,
                                [rec.id]: {
                                  internal: Math.max(0, Math.min(40, Number(e.target.value || 0))),
                                  external
                                }
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] font-mono tabular-nums text-xs focus:outline-none focus:border-violet-600"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-500 block mb-1">
                            External (0-60)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={60}
                            value={external}
                            onChange={(e) =>
                              setDraftMarks((prev) => ({
                                ...prev,
                                [rec.id]: {
                                  internal,
                                  external: Math.max(0, Math.min(60, Number(e.target.value || 0)))
                                }
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] font-mono tabular-nums text-xs focus:outline-none focus:border-violet-600"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={savingRowId === rec.id}
                        onClick={() =>
                          handleSaveGradeRow(
                            rec.id,
                            rec.subjectCode,
                            rec.subjectName,
                            rec.credits,
                            rec.internalMarks,
                            rec.externalMarks
                          )
                        }
                        className="w-full min-h-[42px] rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingRowId === rec.id ? 'Saving...' : 'Save & Publish Marks'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Add Subject Marks Modal */}
        {showAddSubjectModal && (
          <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#E8E3F4] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
                <h3 className="text-base font-display font-semibold text-[#1E1B2E]">
                  Add Subject Marks ({selectedStudent?.name})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddSubjectModal(false)}
                  aria-label="Close modal"
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddSubjectMarks} className="space-y-3 text-xs">
                {subjects.length > 0 && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Select Course Subject (Optional)
                    </label>
                    <select
                      value={subjects.some((s) => s.code === newSubCode) ? newSubCode : ''}
                      onChange={(e) => {
                        const found = subjects.find((s) => s.code === e.target.value);
                        if (found) {
                          setNewSubCode(found.code);
                          setNewSubName(found.name);
                          setNewSubCredits(found.credits);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] bg-white text-[#1E1B2E] focus:outline-none focus:border-violet-600"
                    >
                      <option value="">Choose from Firestore subjects...</option>
                      {subjects.map((sub) => (
                        <option key={sub.id} value={sub.code}>
                          {sub.code} — {sub.name} ({sub.credits} cr)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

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

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Subject Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter subject title"
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Internal (0-40)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      required
                      value={newSubInternal}
                      onChange={(e) => setNewSubInternal(Number(e.target.value || 0))}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      External (0-60)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      required
                      value={newSubExternal}
                      onChange={(e) => setNewSubExternal(Number(e.target.value || 0))}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddSubjectModal(false)}
                    className="px-4 py-2 rounded-xl border border-[#DFD8F2] text-slate-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addingSubject}
                    className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold disabled:opacity-50"
                  >
                    {addingSubject ? 'Publishing...' : 'Publish Marks'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Faculty Exam Schedule Management */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-violet-600" />
                <span>Examination Schedule</span>
              </h2>
              <p className="text-xs text-slate-500">
                Publish exam dates and seating details visible to students in real time.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowExamModal(true)}
              className="px-3.5 py-2 rounded-xl bg-white border border-[#DFD8F2] hover:bg-violet-50 text-[#1E1B2E] font-semibold text-xs flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5 text-violet-700" />
              <span>Schedule Exam</span>
            </button>
          </div>

          {examSchedules.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white border border-[#E8E3F4] text-center text-xs text-slate-500">
              {dataLoading
                ? 'Loading examination schedule from Cloud Firestore...'
                : 'No examination entries published yet.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {examSchedules.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E3F4] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">
                        <span className="font-mono font-semibold text-violet-700">
                          {item.subjectCode}
                        </span>{' '}
                        · {item.type}
                      </div>
                      <h3 className="text-sm sm:text-base font-display font-semibold text-[#1E1B2E] mt-1">
                        {item.subjectName}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-xs font-semibold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg">
                        {item.seatNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => void deleteExamSchedule(item.id)}
                        title="Delete exam entry"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-[#EFEBF8]">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="flex items-center gap-1.5 tabular-nums font-medium text-[#1E1B2E]">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {item.date}
                      </span>
                      <span className="flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {item.time}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{item.hall}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Schedule Exam Modal */}
        {showExamModal && (
          <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#E8E3F4] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
                <h3 className="text-base font-display font-semibold text-[#1E1B2E]">
                  Publish Examination Schedule
                </h3>
                <button
                  type="button"
                  onClick={() => setShowExamModal(false)}
                  aria-label="Close modal"
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={(e) => void handleCreateExam(e)} className="space-y-3 text-xs">
                {subjects.length > 0 && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Select Course Subject (Optional)
                    </label>
                    <select
                      value={subjects.some((s) => s.code === examSubCode) ? examSubCode : ''}
                      onChange={(e) => {
                        const found = subjects.find((s) => s.code === e.target.value);
                        if (found) {
                          setExamSubCode(found.code);
                          setExamSubName(found.name);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] bg-white text-[#1E1B2E] focus:outline-none focus:border-violet-600"
                    >
                      <option value="">Choose from Firestore subjects...</option>
                      {subjects.map((sub) => (
                        <option key={sub.id} value={sub.code}>
                          {sub.code} — {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Subject Code</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. SUB101"
                      value={examSubCode}
                      onChange={(e) => setExamSubCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Exam Type</label>
                    <select
                      value={examType}
                      onChange={(e) => setExamType(e.target.value as ExamScheduleItem['type'])}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] bg-white focus:outline-none focus:border-violet-600"
                    >
                      <option value="End-Semester">End-Semester</option>
                      <option value="Mid-Term">Mid-Term</option>
                      <option value="Practical Viva">Practical Viva</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Subject Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter subject title"
                    value={examSubName}
                    onChange={(e) => setExamSubName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Exam Date</label>
                    <input
                      type="date"
                      required
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Time Slot</label>
                    <input
                      type="text"
                      required
                      value={examTime}
                      onChange={(e) => setExamTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Exam Hall</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Academic Block C"
                      value={examHall}
                      onChange={(e) => setExamHall(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Desk / Seat</label>
                    <input
                      type="text"
                      placeholder="e.g. Row A"
                      value={examSeat}
                      onChange={(e) => setExamSeat(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD8F2] focus:outline-none focus:border-violet-600"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowExamModal(false)}
                    className="px-4 py-2 rounded-xl border border-[#DFD8F2] text-slate-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingExam}
                    className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold disabled:opacity-50"
                  >
                    {creatingExam ? 'Publishing...' : 'Publish Exam'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Student Academic Grades & Exam Schedule View (Live Firestore)
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tracking-tight">
            Academic Performance & Exams
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Live faculty-published grade sheets, GPA calculation, and examination timetable.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHallTicketModal(true)}
          className="px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <FileCheck className="w-4 h-4" />
          <span>Official Hall Ticket</span>
        </button>
      </div>

      {/* GPA Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E3F4]">
          <span className="text-xs font-medium text-slate-500">Semester SGPA</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-2xl sm:text-3xl font-display font-bold text-violet-700 tabular-nums">
              {activeResult ? activeResult.sgpa.toFixed(2) : '—'}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">/ 10.0</span>
          </div>
          <p className="text-[11px] text-emerald-700 font-medium mt-1">
            {activeResult && activeResult.sgpa >= 8 ? 'First Class Distinction' : 'In Progress'}
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E3F4]">
          <span className="text-xs font-medium text-slate-500">Cumulative CGPA</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums">
              {activeResult ? activeResult.cgpa.toFixed(2) : '—'}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">/ 10.0</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Synced semesters</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E3F4]">
          <span className="text-xs font-medium text-slate-500">Credits Earned</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums">
              {activeResult ? activeResult.earnedCredits : 0}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">
              / {activeResult ? activeResult.totalCredits : 0}
            </span>
          </div>
          <p className="text-[11px] text-emerald-700 font-medium mt-1">Live credit ledger</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E3F4]">
          <span className="text-xs font-medium text-slate-500">Academic Status</span>
          <div className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] mt-2">
            {activeResult?.status === 'Pending' ? 'Pending Review' : 'All Clear'}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {activeResult?.status === 'Pending' ? 'Re-evaluation pending' : 'Zero active backlogs'}
          </p>
        </div>
      </div>

      {/* Semester Subject Grades */}
      <div className="bg-white rounded-2xl border border-[#E8E3F4] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#EFEBF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-display font-semibold text-[#1E1B2E]">
              Subject Grades Breakdown
            </h2>
            <p className="text-xs text-slate-500">
              Internal continuous assessment (40) · End-semester evaluation (60)
            </p>
          </div>

          {studentSemesterTabs.length > 0 && (
            <div className="flex items-center gap-1 p-1 bg-[#F3EFFB] rounded-xl self-start sm:self-auto overflow-x-auto no-scrollbar">
              {studentSemesterTabs.map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSelectedSemester(sem)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    selectedSemester === sem
                      ? 'bg-white text-violet-700 shadow-xs'
                      : 'text-slate-600 hover:text-[#1E1B2E]'
                  }`}
                >
                  Semester {sem}
                </button>
              ))}
            </div>
          )}
        </div>

        {!activeResult || activeResult.subjects.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            {dataLoading
              ? 'Syncing grade records from Cloud Firestore...'
              : 'No grade records published for your account yet.'}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#FAF8FE] border-b border-[#EFEBF8] text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-4 py-3 text-right">Credits</th>
                    <th className="px-4 py-3 text-right">Internal</th>
                    <th className="px-4 py-3 text-right">External</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-center">Grade</th>
                    <th className="px-4 py-3 text-right">Points</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBF8]">
                  {activeResult.subjects.map((sub) => (
                    <tr key={sub.code} className="hover:bg-[#FAF8FE] transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-[#1E1B2E]">{sub.name}</div>
                        <div className="text-xs font-mono text-slate-400">{sub.code}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {sub.credits}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {sub.internalMarks}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {sub.externalMarks}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold text-[#1E1B2E]">
                        {sub.total}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="font-mono font-bold text-violet-700">{sub.grade}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-slate-800">
                        {sub.gradePoint}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium ${
                            sub.status === 'Passed' ? 'text-emerald-700' : 'text-amber-600'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {sub.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-[#EFEBF8]">
              {activeResult.subjects.map((sub) => (
                <div key={sub.code} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-slate-400">
                        {sub.code} · {sub.credits} credits
                      </div>
                      <h3 className="text-sm font-semibold text-[#1E1B2E] mt-0.5">{sub.name}</h3>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-mono font-bold text-violet-700">
                        {sub.grade}
                      </span>
                      <div className="text-[11px] text-emerald-700 font-medium">{sub.status}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#F4F0FA] text-xs">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Internal</span>
                      <span className="font-mono tabular-nums font-medium text-[#1E1B2E]">
                        {sub.internalMarks}/40
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">External</span>
                      <span className="font-mono tabular-nums font-medium text-[#1E1B2E]">
                        {sub.externalMarks}/60
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Total</span>
                      <span className="font-mono tabular-nums font-bold text-[#1E1B2E]">
                        {sub.total}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-slate-400 block">GP</span>
                      <span className="font-mono tabular-nums font-semibold text-violet-700">
                        {sub.gradePoint}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Upcoming Exam Timetable */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-violet-600" />
              <span>Examination Schedule</span>
            </h2>
            <p className="text-xs text-slate-500">Verified dates, halls, and assigned seats</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
            {examSchedules.length} exams
          </span>
        </div>

        {examSchedules.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white border border-[#E8E3F4] text-center text-xs text-slate-500">
            {dataLoading
              ? 'Loading examination timetable from Cloud Firestore...'
              : 'No examination dates published yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {examSchedules.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E3F4] space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">
                      <span className="font-mono font-semibold text-violet-700">
                        {item.subjectCode}
                      </span>{' '}
                      · {item.type}
                    </div>
                    <h3 className="text-sm sm:text-base font-display font-semibold text-[#1E1B2E] mt-1">
                      {item.subjectName}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-semibold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg shrink-0">
                    {item.seatNumber}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-[#EFEBF8]">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="flex items-center gap-1.5 tabular-nums font-medium text-[#1E1B2E]">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {item.date}
                    </span>
                    <span className="flex items-center gap-1.5 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {item.time}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{item.hall}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Official Hall Ticket Modal */}
      {showHallTicketModal && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-7 shadow-xl border border-[#E8E3F4] my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFEBF8]">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-violet-700" />
                <span className="font-display font-semibold text-[#1E1B2E] text-sm sm:text-base">
                  Official Examination Admit Card
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHallTicketModal(false)}
                  aria-label="Close admit card"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-violet-50 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mt-5 border border-slate-300 rounded-xl p-4 sm:p-6 bg-[#FAF8FE]/40 space-y-5 print:border-black">
              <div className="text-center pb-4 border-b border-slate-200">
                <h3 className="text-base sm:text-lg font-display font-bold text-[#1E1B2E]">
                  Apex Institute of Technology
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Office of the Controller of Examinations · End-Semester Examinations 2026
                </p>
                <div className="text-xs font-semibold text-violet-700 mt-1">
                  Official Hall Ticket / Admit Card
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs flex-1 w-full">
                  <span className="text-slate-500">Candidate Name</span>
                  <span className="font-semibold text-[#1E1B2E]">{currentUser.name}</span>

                  <span className="text-slate-500">Registration No</span>
                  <span className="font-mono font-semibold text-[#1E1B2E]">
                    {currentUser.regNumber || 'Not assigned'}
                  </span>

                  <span className="text-slate-500">Course & Branch</span>
                  <span className="font-medium text-[#1E1B2E]">{currentUser.roleTitle}</span>

                  <span className="text-slate-500">Exam Center</span>
                  <span className="font-medium text-[#1E1B2E]">Main Campus - Academic Block C</span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <Avatar src={currentUser.avatar} name={currentUser.name} size="xl" />
                  <div className="p-2 bg-white rounded-xl border border-slate-200 flex flex-col items-center justify-center">
                    <QrCode className="w-12 h-12 text-[#1E1B2E]" />
                    <span className="text-[9px] font-mono text-slate-500 mt-0.5">VERIFIED</span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8FE] border-b border-slate-200 font-semibold text-slate-600">
                    <tr>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">Code</th>
                      <th className="p-2.5">Subject</th>
                      <th className="p-2.5">Hall</th>
                      <th className="p-2.5 text-right">Desk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {examSchedules.map((s) => (
                      <tr key={s.id}>
                        <td className="p-2.5 font-mono tabular-nums whitespace-nowrap">{s.date}</td>
                        <td className="p-2.5 font-mono font-semibold">{s.subjectCode}</td>
                        <td className="p-2.5 font-medium text-[#1E1B2E]">{s.subjectName}</td>
                        <td className="p-2.5 text-slate-600">{s.hall.split('-')[1] || s.hall}</td>
                        <td className="p-2.5 text-right font-mono font-semibold text-violet-700 whitespace-nowrap">
                          {s.seatNumber}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="text-[11px] text-slate-500 space-y-1">
                <p>1. Report to the examination hall 20 minutes prior to the scheduled start.</p>
                <p>2. Electronic devices, smartwatches, and programmable calculators are prohibited.</p>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowHallTicketModal(false)}
                className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs"
              >
                Close Admit Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
