import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Download,
  CheckCircle2,
  Plus,
  X,
  Search,
  BookOpen,
  Users,
  FileCheck,
  FileText,
  Trash2,
  Upload,
  Award,
  Clock
} from 'lucide-react';
import { AssignmentSubmissionRecord } from '../types';
import { Avatar } from './Avatar';

export const CloudStorageView: React.FC = () => {
  const {
    currentUser,
    dataLoading,
    isBootstrapFaculty,
    subjects,
    studentRoster,
    cloudResources,
    uploadResource,
    deleteCloudResource,
    incrementResourceDownload,
    assignments,
    createAssignment,
    deleteAssignment,
    submitAssignment,
    gradeSubmission
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'notes' | 'assignments'>('assignments');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected assignment for detailed view / submission / grading
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>(
    assignments[0]?.id || ''
  );
  const [submissionSearch, setSubmissionSearch] = useState<string>('');
  const [submissionStatusFilter, setSubmissionStatusFilter] = useState<'all' | 'graded' | 'submitted'>('all');

  // Keep selectedAssignmentId synced once Firestore assignments load or after deletion
  useEffect(() => {
    if (assignments.length === 0) {
      setSelectedAssignmentId('');
      return;
    }
    if (!selectedAssignmentId || !assignments.some((a) => a.id === selectedAssignmentId)) {
      setSelectedAssignmentId(assignments[0].id);
    }
  }, [assignments, selectedAssignmentId]);

  // Student assignment submission state
  const [submissionFile, setSubmissionFile] = useState<{ name: string; size: string } | null>(null);
  const [customFileName, setCustomFileName] = useState<string>('');
  const [submittingAssignment, setSubmittingAssignment] = useState(false);

  // Faculty inline grading state
  const [gradeInputs, setGradeInputs] = useState<Record<string, string>>({});
  const [gradingSubmissionId, setGradingSubmissionId] = useState<string | null>(null);

  // Faculty: Create Assignment Modal
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [asgTitle, setAsgTitle] = useState('');
  const [asgSubjectCode, setAsgSubjectCode] = useState('');
  const [asgSubjectName, setAsgSubjectName] = useState('');
  const [asgDueDate, setAsgDueDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );
  const [asgTotalMarks, setAsgTotalMarks] = useState('25');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [creatingAssignment, setCreatingAssignment] = useState(false);

  // Faculty: Upload study material modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newCategory, setNewCategory] = useState<
    'Lecture Notes' | 'Reference Books' | 'Lab Manual' | 'Previous Papers'
  >('Lecture Notes');
  const [newFileType, setNewFileType] = useState<'pdf' | 'doc' | 'zip' | 'slides'>('pdf');
  const [uploadingResource, setUploadingResource] = useState(false);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [cloudActionError, setCloudActionError] = useState<string | null>(null);

  useEffect(() => {
    if (subjects.length > 0) {
      if (!asgSubjectCode) {
        setAsgSubjectCode(subjects[0].code);
        setAsgSubjectName(subjects[0].name);
      }
      if (!newSubjectCode) {
        setNewSubjectCode(subjects[0].code);
        setNewSubjectName(subjects[0].name);
      }
    }
  }, [subjects, asgSubjectCode, newSubjectCode]);

  const isFaculty = currentUser.role === 'faculty';

  // Filter notes
  const filteredNotes = cloudResources.filter((res) => {
    const matchesSubject = selectedSubject === 'all' || res.subjectCode === selectedSubject;
    const matchesSearch =
      res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.subjectCode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSubject && matchesSearch;
  });

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSubjectCode.trim()) return;
    setCloudActionError(null);
    setUploadingResource(true);
    const res = await uploadResource({
      title: newTitle.trim(),
      subjectCode: newSubjectCode.trim().toUpperCase(),
      subjectName: newSubjectName.trim() || newSubjectCode.trim().toUpperCase(),
      uploadedBy: currentUser.name,
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }),
      fileSize: '3.4 MB',
      fileType: newFileType,
      category: newCategory
    });
    setUploadingResource(false);
    if (res.ok) {
      setShowUploadModal(false);
      setNewTitle('');
    } else {
      setCloudActionError(res.error || 'Failed to upload study material.');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim() || !asgInstructions.trim() || !asgSubjectCode.trim()) return;
    setCloudActionError(null);
    setCreatingAssignment(true);
    try {
      const res = await createAssignment({
        title: asgTitle.trim(),
        subjectCode: asgSubjectCode.trim().toUpperCase(),
        subjectName: asgSubjectName.trim() || asgSubjectCode.trim().toUpperCase(),
        dueDate: asgDueDate,
        totalMarks: Math.max(1, Number(asgTotalMarks) || 25),
        instructions: asgInstructions.trim()
      });
      if (res.ok) {
        setShowAssignmentModal(false);
        setAsgTitle('');
        setAsgInstructions('');
      } else {
        setCloudActionError(res.error || 'Failed to publish assignment.');
      }
    } finally {
      setCreatingAssignment(false);
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAssignment) return;
    setCloudActionError(null);
    const fileName =
      submissionFile?.name ||
      customFileName.trim() ||
      `${currentUser.regNumber || 'Student'}_${currentAssignment.subjectCode}_Submission.pdf`;
    const fileSize = submissionFile?.size || '1.4 MB';

    setSubmittingAssignment(true);
    try {
      const res = await submitAssignment(currentAssignment.id, fileName, fileSize);
      if (res.ok) {
        setSubmissionFile(null);
        setCustomFileName('');
      } else {
        setCloudActionError(res.error || 'Failed to submit assignment.');
      }
    } finally {
      setSubmittingAssignment(false);
    }
  };

  const handleGradeSubmit = async (
    assignmentId: string,
    submission: AssignmentSubmissionRecord
  ) => {
    const raw = gradeInputs[submission.id] ?? String(submission.marksObtained ?? '');
    const numeric = Number(raw);
    if (Number.isNaN(numeric)) return;
    const bounded = Math.max(0, Math.min(submission.maxMarks, Math.round(numeric)));

    setCloudActionError(null);
    setGradingSubmissionId(submission.id);
    try {
      const res = await gradeSubmission(assignmentId, submission.id, bounded);
      if (!res.ok) {
        setCloudActionError(res.error || 'Failed to save grade.');
      }
    } finally {
      setGradingSubmissionId(null);
    }
  };

  const currentAssignment = assignments.find((a) => a.id === selectedAssignmentId) || assignments[0];

  const submittedStudentsList: AssignmentSubmissionRecord[] =
    currentAssignment?.submittedStudents || [];

  const filteredSubmittedStudents = submittedStudentsList.filter((s) => {
    const matchesSearch =
      s.studentName.toLowerCase().includes(submissionSearch.toLowerCase()) ||
      s.rollNo.toLowerCase().includes(submissionSearch.toLowerCase()) ||
      s.fileName.toLowerCase().includes(submissionSearch.toLowerCase());
    const matchesStatus =
      submissionStatusFilter === 'all' || s.status === submissionStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalCohort =
    currentAssignment?.totalStudents && currentAssignment.totalStudents > 0
      ? currentAssignment.totalStudents
      : studentRoster.length;
  const submittedCount = currentAssignment?.submittedCount || submittedStudentsList.length;
  const submissionPercent =
    totalCohort > 0 ? Math.min(100, Math.round((submittedCount / totalCohort) * 100)) : 0;
  const gradedCount = submittedStudentsList.filter((s) => s.status === 'graded').length;
  const awaitingReviewCount = submittedStudentsList.filter((s) => s.status === 'submitted').length;
  const pendingCount = Math.max(0, totalCohort - submittedCount);

  const noteFilterSubjects = [
    'all',
    ...Array.from(
      new Set(
        [...subjects.map((s) => s.code), ...cloudResources.map((r) => r.subjectCode)].filter(
          Boolean
        )
      )
    )
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tracking-tight">
            Study Vault & Assignment Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {isFaculty
              ? 'Publish assignments, evaluate student submissions, and share course study materials.'
              : 'Submit coursework, track faculty grades, and download verified lecture notes.'}
          </p>
        </div>

        {isFaculty && activeSubTab === 'notes' && (
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Material</span>
          </button>
        )}

        {isFaculty && activeSubTab === 'assignments' && (
          <button
            type="button"
            onClick={() => setShowAssignmentModal(true)}
            className="px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Create Assignment</span>
          </button>
        )}
      </div>

      {cloudActionError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium flex items-center justify-between gap-2">
          <span>{cloudActionError}</span>
          <button
            type="button"
            onClick={() => setCloudActionError(null)}
            className="text-rose-600 hover:text-rose-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Subtab Segmented Control */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFFB] rounded-xl border border-[#E8E3F4] max-w-full">
        <button
          type="button"
          onClick={() => setActiveSubTab('assignments')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap min-h-[40px] ${
            activeSubTab === 'assignments'
              ? 'bg-violet-700 text-white'
              : 'text-slate-600 hover:text-[#1E1B2E]'
          }`}
        >
          <FileCheck className="w-4 h-4 shrink-0" />
          <span>{isFaculty ? 'Assignments & Submissions' : 'Assignments'}</span>
          <span
            className={`font-mono text-[11px] tabular-nums ${
              activeSubTab === 'assignments' ? 'text-violet-200' : 'text-slate-400'
            }`}
          >
            {assignments.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('notes')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap min-h-[40px] ${
            activeSubTab === 'notes'
              ? 'bg-violet-700 text-white'
              : 'text-slate-600 hover:text-[#1E1B2E]'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>Digital Study Vault</span>
          <span
            className={`font-mono text-[11px] tabular-nums ${
              activeSubTab === 'notes' ? 'text-violet-200' : 'text-slate-400'
            }`}
          >
            {cloudResources.length}
          </span>
        </button>
      </div>

      {/* VIEW 1: ASSIGNMENTS */}
      {activeSubTab === 'assignments' && (
        <div className="space-y-6">
          {/* Assignment Selection Cards */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Select Assignment
            </h2>
            {assignments.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {assignments.map((asg) => {
                  const isSelected = asg.id === (currentAssignment?.id || selectedAssignmentId);
                  const asgSubCount = asg.submittedCount || asg.submittedStudents?.length || 0;
                  const asgTotal =
                    asg.totalStudents && asg.totalStudents > 0
                      ? asg.totalStudents
                      : studentRoster.length;
                  const asgPercent =
                    asgTotal > 0 ? Math.min(100, Math.round((asgSubCount / asgTotal) * 100)) : 0;

                  return (
                    <button
                      key={asg.id}
                      type="button"
                      onClick={() => {
                        setSelectedAssignmentId(asg.id);
                        setSubmissionSearch('');
                        setSubmissionFile(null);
                        setCustomFileName('');
                      }}
                      className={`p-4 rounded-2xl border text-left transition-colors flex flex-col justify-between ${
                        isSelected
                          ? 'bg-violet-50/70 border-violet-600 ring-1 ring-violet-600/20'
                          : 'bg-white hover:bg-[#FAF8FD] border-[#E8E3F4]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono font-semibold text-violet-700">
                            {asg.subjectCode}
                          </span>
                          <span className="text-slate-500 font-medium tabular-nums">
                            Due {asg.dueDate}
                          </span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-semibold text-[#1E1B2E] line-clamp-2 mt-1.5 leading-snug">
                          {asg.title}
                        </h3>
                      </div>

                      <div className="mt-3.5 pt-3 border-t border-[#EFEBF8]">
                        {isFaculty ? (
                          <>
                            <div className="flex items-center justify-between text-[11px] mb-1.5">
                              <span className="text-slate-500">Submitted</span>
                              <span className="font-semibold text-[#1E1B2E] tabular-nums">
                                {asgSubCount} / {asgTotal} ({asgPercent}%)
                              </span>
                            </div>
                            <div className="w-full bg-[#EFEBF8] h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-violet-700 h-full rounded-full transition-all"
                                style={{ width: `${asgPercent}%` }}
                              />
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">My Status</span>
                            {asg.status === 'graded' ? (
                              <span className="font-semibold text-emerald-700 tabular-nums">
                                Graded · {asg.obtainedMarks}/{asg.totalMarks}
                              </span>
                            ) : asg.status === 'submitted' ? (
                              <span className="font-semibold text-violet-700">Submitted</span>
                            ) : (
                              <span className="font-semibold text-amber-700">Pending</span>
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#E8E3F4] p-10 text-center text-slate-400 text-xs">
                {dataLoading
                  ? 'Syncing assignments from Cloud Firestore...'
                  : 'No assignments have been published yet.'}
              </div>
            )}
          </div>

          {/* Detailed Assignment View */}
          {currentAssignment && (
            <div className="bg-white rounded-2xl border border-[#E8E3F4] p-4 sm:p-6 space-y-6">
              {/* Assignment Info */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-[#EFEBF8]">
                <div className="space-y-1.5 min-w-0">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-violet-700">
                      {currentAssignment.subjectCode}
                    </span>
                    <span>·</span>
                    <span>{currentAssignment.subjectName}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-display font-bold text-[#1E1B2E]">
                    {currentAssignment.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
                    {currentAssignment.instructions}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF8FD] border border-[#E8E3F4] text-center min-w-[84px]">
                    <span className="text-[11px] text-slate-500 block">Max Marks</span>
                    <span className="text-base font-display font-bold text-[#1E1B2E] tabular-nums mt-0.5 block">
                      {currentAssignment.totalMarks}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF8FD] border border-[#E8E3F4] text-center min-w-[96px]">
                    <span className="text-[11px] text-slate-500 block">Due Date</span>
                    <span className="text-xs font-semibold text-rose-600 tabular-nums mt-1 block">
                      {currentAssignment.dueDate}
                    </span>
                  </div>
                  {isFaculty && (
                    <button
                      type="button"
                      onClick={() => void deleteAssignment(currentAssignment.id)}
                      title="Delete assignment"
                      className="p-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* STUDENT: My Submission Box */}
              {!isFaculty && (
                <div className="p-5 rounded-2xl bg-[#FAF8FD] border border-[#E8E3F4] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-violet-700" />
                      <span>My Submission</span>
                    </h4>
                    {currentAssignment.status === 'graded' ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold tabular-nums flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5" />
                        Graded · {currentAssignment.obtainedMarks} / {currentAssignment.totalMarks}
                      </span>
                    ) : currentAssignment.submittedFile ? (
                      <span className="px-2.5 py-1 rounded-lg bg-violet-50 border border-violet-200 text-violet-700 text-xs font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Submitted · Awaiting Evaluation
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Submission Pending
                      </span>
                    )}
                  </div>

                  {currentAssignment.submittedFile ? (
                    <div className="p-4 rounded-xl bg-white border border-[#E8E3F4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-[#1E1B2E] truncate">
                            {currentAssignment.submittedFile.name}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                            {currentAssignment.submittedFile.size} · Submitted{' '}
                            {currentAssignment.submittedFile.date}
                          </p>
                        </div>
                      </div>
                      {currentAssignment.status === 'graded' && (
                        <div className="text-left sm:text-right shrink-0">
                          <span className="text-[11px] text-slate-500 block">Marks Awarded</span>
                          <span className="text-base font-display font-bold text-emerald-700 tabular-nums">
                            {currentAssignment.obtainedMarks} / {currentAssignment.totalMarks}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleStudentSubmit} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-dashed border-violet-300 bg-white hover:bg-violet-50/40 cursor-pointer transition-colors min-h-[44px]">
                          <Upload className="w-4 h-4 text-violet-700 shrink-0" />
                          <span className="text-xs font-medium text-[#1E1B2E] truncate">
                            {submissionFile
                              ? `${submissionFile.name} (${submissionFile.size})`
                              : 'Choose PDF, ZIP, or DOC file...'}
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const kb = file.size / 1024;
                                const sizeStr =
                                  kb > 1024
                                    ? `${(kb / 1024).toFixed(1)} MB`
                                    : `${Math.max(1, Math.round(kb))} KB`;
                                setSubmissionFile({ name: file.name, size: sizeStr });
                                setCustomFileName(file.name);
                              }
                            }}
                          />
                        </label>

                        <input
                          type="text"
                          placeholder="Or enter submission filename (e.g. Lab4_Report.pdf)"
                          value={customFileName}
                          onChange={(e) => setCustomFileName(e.target.value)}
                          className="px-3.5 py-2.5 rounded-xl border border-[#E8E3F4] bg-white text-xs text-[#1E1B2E] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 min-h-[44px]"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={submittingAssignment || (!submissionFile && !customFileName.trim())}
                          className="px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs flex items-center gap-2 transition-colors disabled:opacity-45 min-h-[42px]"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {submittingAssignment ? 'Submitting...' : 'Submit Assignment'}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* FACULTY: Submission Counters & Student Roster */}
              {isFaculty && (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="p-4 rounded-xl bg-[#FAF8FD] border border-[#E8E3F4]">
                      <span className="text-xs font-medium text-slate-500 block">
                        Total Submitted
                      </span>
                      <div className="flex items-baseline gap-1 mt-1.5">
                        <span className="text-xl sm:text-2xl font-display font-bold text-violet-700 tabular-nums">
                          {submittedCount}
                        </span>
                        <span className="text-xs text-slate-400 tabular-nums">/ {totalCohort}</span>
                      </div>
                      <span className="text-[11px] text-emerald-700 font-medium mt-0.5 block tabular-nums">
                        {submissionPercent}% completion
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#FAF8FD] border border-[#E8E3F4]">
                      <span className="text-xs font-medium text-slate-500 block">Graded</span>
                      <div className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tabular-nums mt-1.5">
                        {gradedCount}
                      </div>
                      <span className="text-[11px] text-violet-700 font-medium mt-0.5 block">
                        Scores released
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#FAF8FD] border border-[#E8E3F4]">
                      <span className="text-xs font-medium text-slate-500 block">
                        Awaiting Review
                      </span>
                      <div className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tabular-nums mt-1.5">
                        {awaitingReviewCount}
                      </div>
                      <span className="text-[11px] text-amber-700 font-medium mt-0.5 block">
                        Pending evaluation
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#FAF8FD] border border-[#E8E3F4]">
                      <span className="text-xs font-medium text-slate-500 block">Not Submitted</span>
                      <div className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tabular-nums mt-1.5">
                        {pendingCount}
                      </div>
                      <span className="text-[11px] text-slate-400 mt-0.5 block">
                        Awaiting student
                      </span>
                    </div>
                  </div>

                  {/* Overall Completion Bar */}
                  <div className="p-4 rounded-xl bg-[#FAF8FD] border border-[#E8E3F4] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#1E1B2E]">
                      <span>Class Submission Completion Rate</span>
                      <span className="tabular-nums text-violet-700">
                        {submittedCount} of {totalCohort} Students ({submissionPercent}%)
                      </span>
                    </div>
                    <div className="w-full bg-[#EFEBF8] h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-violet-700 h-full rounded-full transition-all"
                        style={{ width: `${submissionPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Submitted Students Roster */}
                  <div className="space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
                          <Users className="w-4 h-4 text-violet-700 shrink-0" />
                          <span>Submitted Students ({submittedStudentsList.length})</span>
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Review submitted files and award marks directly to update student dashboards.
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <div className="relative flex-1 sm:w-56">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="Search name, roll, or file..."
                            value={submissionSearch}
                            onChange={(e) => setSubmissionSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E8E3F4] text-xs text-[#1E1B2E] bg-[#FAF8FD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 min-h-[40px]"
                          />
                        </div>

                        <select
                          value={submissionStatusFilter}
                          onChange={(e) =>
                            setSubmissionStatusFilter(
                              e.target.value as 'all' | 'graded' | 'submitted'
                            )
                          }
                          className="px-3 py-2 rounded-xl border border-[#E8E3F4] text-xs font-medium text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600 min-h-[40px]"
                        >
                          <option value="all">All Submissions</option>
                          <option value="graded">Graded</option>
                          <option value="submitted">Awaiting Review</option>
                        </select>
                      </div>
                    </div>

                    <div className="divide-y divide-[#EFEBF8] border border-[#E8E3F4] rounded-2xl overflow-hidden bg-white">
                      {filteredSubmittedStudents.length > 0 ? (
                        filteredSubmittedStudents.map((sub, index) => {
                          const canEditGrade = sub.status !== 'graded' || isBootstrapFaculty;
                          const inputVal =
                            gradeInputs[sub.id] !== undefined
                              ? gradeInputs[sub.id]
                              : sub.marksObtained !== undefined
                              ? String(sub.marksObtained)
                              : '';

                          return (
                            <div
                              key={sub.id || index}
                              className="p-4 hover:bg-[#FAF8FD] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-5 text-xs font-mono font-semibold text-slate-400 text-center shrink-0 tabular-nums">
                                  {index + 1}
                                </span>
                                <Avatar src={sub.avatar} name={sub.studentName} size="md" />
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h5 className="text-sm font-semibold text-[#1E1B2E] truncate">
                                      {sub.studentName}
                                    </h5>
                                    <span className="text-xs font-mono text-violet-700 font-medium">
                                      {sub.rollNo}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500 truncate mt-0.5">
                                    {sub.department} · Submitted {sub.submittedAt}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pl-8 lg:pl-0 shrink-0">
                                <div className="lg:text-right min-w-0">
                                  <div className="flex items-center lg:justify-end gap-1.5 text-xs font-medium text-[#1E1B2E]">
                                    <FileText className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                                    <span className="truncate max-w-[160px] sm:max-w-[200px]">
                                      {sub.fileName}
                                    </span>
                                  </div>
                                  <span className="text-[11px] text-slate-400 font-mono tabular-nums block">
                                    {sub.fileSize}
                                  </span>
                                </div>

                                {sub.status === 'graded' && !canEditGrade ? (
                                  <span className="text-xs font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                                    Graded · {sub.marksObtained}/{sub.maxMarks}
                                  </span>
                                ) : (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      min={0}
                                      max={sub.maxMarks}
                                      placeholder={`0-${sub.maxMarks}`}
                                      value={inputVal}
                                      onChange={(e) =>
                                        setGradeInputs((prev) => ({
                                          ...prev,
                                          [sub.id]: e.target.value
                                        }))
                                      }
                                      className="w-16 px-2 py-1.5 rounded-lg border border-[#E8E3F4] text-xs font-mono tabular-nums text-center focus:outline-none focus:border-violet-600"
                                    />
                                    <span className="text-[11px] text-slate-400 font-mono">
                                      /{sub.maxMarks}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={gradingSubmissionId === sub.id || !inputVal}
                                      onClick={() =>
                                        void handleGradeSubmit(currentAssignment.id, sub)
                                      }
                                      className="px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold disabled:opacity-45 transition-colors whitespace-nowrap"
                                    >
                                      {gradingSubmissionId === sub.id
                                        ? 'Saving...'
                                        : sub.status === 'graded'
                                        ? 'Update'
                                        : 'Grade'}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-8 text-center text-slate-400 text-xs">
                          No student submissions match your search query.
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: DIGITAL NOTES VAULT & STUDY MATERIALS */}
      {activeSubTab === 'notes' && (
        <div className="space-y-5">
          {/* Filter & Search Bar */}
          <div className="bg-white rounded-2xl border border-[#E8E3F4] p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#F3EFFB] rounded-xl overflow-x-auto no-scrollbar">
              {noteFilterSubjects.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubject(sub)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors min-h-[36px] ${
                    selectedSubject === sub
                      ? 'bg-violet-700 text-white'
                      : 'text-slate-600 hover:text-[#1E1B2E]'
                  }`}
                >
                  {sub === 'all' ? 'All Subjects' : sub}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search notes, topics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E8E3F4] text-xs text-[#1E1B2E] bg-[#FAF8FD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 min-h-[40px]"
              />
            </div>
          </div>

          {/* Notes Grid */}
          {filteredNotes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNotes.map((res) => (
                <div
                  key={res.id}
                  className="p-5 rounded-2xl bg-white border border-[#E8E3F4] hover:border-violet-300 transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-violet-700">
                        {res.subjectCode}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 tabular-nums">{res.date}</span>
                        {isFaculty && (
                          <button
                            type="button"
                            onClick={() => void deleteCloudResource(res.id)}
                            title="Delete material"
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <h4 className="text-sm font-display font-semibold text-[#1E1B2E] leading-snug">
                      {res.title}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {res.subjectName} · {res.category}
                    </p>
                    <p className="text-[11px] text-slate-400">By {res.uploadedBy}</p>
                  </div>

                  <div className="pt-3 border-t border-[#EFEBF8] flex items-center justify-between gap-2 text-xs">
                    <div className="text-slate-500 tabular-nums">
                      <span className="font-medium text-[#1E1B2E]">{res.fileSize}</span> ·{' '}
                      <span>{res.downloadsCount} downloads</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const content = `${res.title}\nSubject: ${res.subjectCode} - ${res.subjectName}\nCategory: ${res.category}\nUploaded By: ${res.uploadedBy}\nDate: ${res.date}\n`;
                        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = `${res.subjectCode}_${res.id}.txt`;
                        link.click();
                        URL.revokeObjectURL(url);
                        void incrementResourceDownload(res.id);
                        setDownloadedId(res.id);
                        setTimeout(() => setDownloadedId(null), 2500);
                      }}
                      className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                        downloadedId === res.id
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-[#F3EFFB] hover:bg-violet-100 text-violet-700'
                      }`}
                      title="Download Note"
                    >
                      {downloadedId === res.id ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#E8E3F4] p-10 text-center text-slate-400 text-xs">
              {dataLoading && cloudResources.length === 0
                ? 'Loading study materials from Cloud Firestore...'
                : cloudResources.length === 0
                ? 'No study materials have been uploaded yet.'
                : 'No study materials match your current filter.'}
            </div>
          )}
        </div>
      )}

      {/* Faculty Create Assignment Modal */}
      {showAssignmentModal && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-[#E8E3F4] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h3 className="text-base font-display font-bold text-[#1E1B2E]">
                Create New Assignment
              </h3>
              <button
                type="button"
                onClick={() => setShowAssignmentModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E1B2E] hover:bg-[#F3EFFB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                  Assignment Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lab 5: Distributed Consensus Protocol"
                  value={asgTitle}
                  onChange={(e) => setAsgTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#1E1B2E] block mb-1.5">Subject</label>
                  {subjects.length > 0 ? (
                    <select
                      value={asgSubjectCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        setAsgSubjectCode(code);
                        const found = subjects.find((s) => s.code === code);
                        if (found) setAsgSubjectName(found.name);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.code}>
                          {s.code}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="e.g. SUB101"
                      value={asgSubjectCode}
                      onChange={(e) => {
                        setAsgSubjectCode(e.target.value);
                        setAsgSubjectName(e.target.value);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:border-violet-600"
                    />
                  )}
                </div>

                <div>
                  <label className="font-semibold text-[#1E1B2E] block mb-1.5">Max Marks</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={asgTotalMarks}
                    onChange={(e) => setAsgTotalMarks(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:border-violet-600"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">Due Date</label>
                <input
                  type="date"
                  required
                  value={asgDueDate}
                  onChange={(e) => setAsgDueDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:border-violet-600"
                />
              </div>

              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">Instructions</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Provide deliverables, format guidelines, and evaluation rubric..."
                  value={asgInstructions}
                  onChange={(e) => setAsgInstructions(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignmentModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-[#F3EFFB] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingAssignment}
                  className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold disabled:opacity-50"
                >
                  {creatingAssignment ? 'Publishing...' : 'Publish Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Faculty Upload Study Material Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-[#E8E3F4] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h3 className="text-base font-display font-bold text-[#1E1B2E]">
                Upload Study Material
              </h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E1B2E] hover:bg-[#F3EFFB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateResource} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                  Resource Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Unit 5: Graph Neural Networks Lecture Slides"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                    Subject Code
                  </label>
                  {subjects.length > 0 ? (
                    <select
                      value={newSubjectCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        setNewSubjectCode(code);
                        const found = subjects.find((s) => s.code === code);
                        if (found) setNewSubjectName(found.name);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.code}>
                          {s.code}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="e.g. SUB101"
                      value={newSubjectCode}
                      onChange={(e) => {
                        setNewSubjectCode(e.target.value);
                        setNewSubjectName(e.target.value);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:border-violet-600"
                    />
                  )}
                </div>

                <div>
                  <label className="font-semibold text-[#1E1B2E] block mb-1.5">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as typeof newCategory)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
                  >
                    <option value="Lecture Notes">Lecture Notes</option>
                    <option value="Reference Books">Reference Books</option>
                    <option value="Lab Manual">Lab Manual</option>
                    <option value="Previous Papers">Previous Papers</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">File Format</label>
                <select
                  value={newFileType}
                  onChange={(e) => setNewFileType(e.target.value as typeof newFileType)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
                >
                  <option value="pdf">PDF Document</option>
                  <option value="slides">Lecture Slides</option>
                  <option value="doc">Word / Text Document</option>
                  <option value="zip">Source Code Archive (.zip)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-[#F3EFFB] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingResource}
                  className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold disabled:opacity-50"
                >
                  {uploadingResource ? 'Uploading...' : 'Publish Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
